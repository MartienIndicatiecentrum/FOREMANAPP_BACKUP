/**
 * Direct API Client - Bypasses Supabase JS client
 *
 * This is a workaround for the Supabase client timeout issue.
 * Uses direct fetch() calls which work perfectly (tested with curl: 323ms response time)
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing Supabase environment variables');
}

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
}

/**
 * Direct fetch to Supabase REST API
 * Bypasses the Supabase JS client which has timeout issues
 */
async function directFetch(endpoint: string, options: FetchOptions = {}) {
  const { method = 'GET', body, headers = {} } = options;

  const url = `${SUPABASE_URL}/rest/v1${endpoint}`;

  console.log(`🔗 [DirectAPI] ${method} ${endpoint}`);
  console.log(`🔗 [DirectAPI] URL: ${url}`);
  const startTime = Date.now();

  try {
    // Use auth token if available (from test mode), otherwise use anon key
    const authToken = localStorage.getItem('test_auth_token') || SUPABASE_ANON_KEY;
    const isAuthenticated = !!localStorage.getItem('test_auth_token');

    if (isAuthenticated) {
      console.log(`🔗 [DirectAPI] Using authenticated user token`);
    }

    // Add more browser-compatible headers
    const fetchHeaders: Record<string, string> = {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${authToken}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...headers
    };

    console.log(`🔗 [DirectAPI] Headers:`, Object.keys(fetchHeaders));

    const response = await fetch(url, {
      method,
      mode: 'cors', // Explicitly set CORS mode
      credentials: 'omit', // Don't send cookies
      headers: fetchHeaders,
      body: body ? JSON.stringify(body) : undefined
    });

    const elapsed = Date.now() - startTime;
    console.log(`✅ [DirectAPI] Response in ${elapsed}ms, status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ [DirectAPI] Error response:`, errorText);
      throw new Error(`API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return { data, error: null };
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`❌ [DirectAPI] Failed after ${elapsed}ms:`, error);
    console.error(`❌ [DirectAPI] Error name:`, (error as any)?.name);
    console.error(`❌ [DirectAPI] Error message:`, (error as any)?.message);

    // Check if it's a network error
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      console.error(`❌ [DirectAPI] This is a NETWORK/CORS error`);
      console.error(`❌ [DirectAPI] Possible causes:`);
      console.error(`   1. CORS not properly configured on Supabase`);
      console.error(`   2. Browser extension blocking request`);
      console.error(`   3. Network/Firewall blocking Supabase`);
      console.error(`   4. URL incorrect: ${url}`);
    }

    return { data: null, error };
  }
}

/**
 * Direct API Client - Mirrors Supabase client API
 */
export const directApiClient = {
  from: (table: string) => {
    let query = `/${table}`;
    let queryParams: string[] = [];

    const buildQuery = () => {
      return queryParams.length > 0 ? `${query}?${queryParams.join('&')}` : query;
    };

    const selectBuilder = (columns: string = '*') => {
      queryParams.push(`select=${columns}`);

      // Create a chainable builder that can also be awaited
      const createChainableBuilder = (): any => {
        const builder = {
          eq: (column: string, value: any) => {
            queryParams.push(`${column}=eq.${value}`);
            return createChainableBuilder();
          },
          ilike: (column: string, pattern: string) => {
            queryParams.push(`${column}=ilike.${pattern}`);
            return createChainableBuilder();
          },
          limit: (count: number) => {
            queryParams.push(`limit=${count}`);
            return createChainableBuilder();
          },
          single: async () => {
            queryParams.push('limit=1');
            const result = await directFetch(buildQuery());
            if (result.data && Array.isArray(result.data) && result.data.length > 0) {
              return { data: result.data[0], error: null };
            }
            return { data: null, error: new Error('No rows found') };
          },
          // Make it awaitable (Thenable)
          then: (resolve: any, reject: any) => {
            return directFetch(buildQuery()).then(resolve, reject);
          },
          catch: (reject: any) => {
            return directFetch(buildQuery()).catch(reject);
          }
        };

        return builder;
      };

      return createChainableBuilder();
    };

    return {
      select: selectBuilder,
      insert: (values: any) => ({
        select: (columns: string = '*') => ({
          single: async () => {
            const result = await directFetch(`${query}?select=${columns}`, {
              method: 'POST',
              body: values
            });
            if (result.data && Array.isArray(result.data) && result.data.length > 0) {
              return { data: result.data[0], error: null };
            }
            return result;
          }
        })
      }),
      update: (values: any) => ({
        eq: (column: string, value: any) =>
          directFetch(`${query}?${column}=eq.${value}`, {
            method: 'PATCH',
            body: values
          })
      }),
      delete: () => ({
        eq: (column: string, value: any) =>
          directFetch(`${query}?${column}=eq.${value}`, {
            method: 'DELETE'
          })
      })
    };
  }
};

/**
 * Test function to verify direct API works
 */
export async function testDirectApi() {
  console.log('🧪 Testing Direct API Client...');

  // Test SELECT
  const { data, error } = await directApiClient
    .from('projects')
    .select('id,name')
    .limit(1);

  if (error) {
    console.error('❌ Direct API test failed:', error);
    return false;
  }

  console.log('✅ Direct API test succeeded:', data);
  return true;
}
