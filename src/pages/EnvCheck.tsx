// Environment Variables Debug Page
const EnvCheck = () => {
  const envVars = {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>Environment Variables Check</h1>
      <div style={{ background: '#f5f5f5', padding: '20px', borderRadius: '8px' }}>
        <h2>Loaded Environment Variables:</h2>
        <pre>{JSON.stringify(envVars, null, 2)}</pre>

        <h2>Status:</h2>
        {envVars.VITE_SUPABASE_URL ? (
          <p style={{ color: 'green' }}>✅ VITE_SUPABASE_URL is loaded</p>
        ) : (
          <p style={{ color: 'red' }}>❌ VITE_SUPABASE_URL is NOT loaded</p>
        )}

        {envVars.VITE_SUPABASE_PUBLISHABLE_KEY ? (
          <p style={{ color: 'green' }}>✅ VITE_SUPABASE_PUBLISHABLE_KEY is loaded</p>
        ) : (
          <p style={{ color: 'red' }}>❌ VITE_SUPABASE_PUBLISHABLE_KEY is NOT loaded</p>
        )}
      </div>
    </div>
  );
};

export default EnvCheck;
