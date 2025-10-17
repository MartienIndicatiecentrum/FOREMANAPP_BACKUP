/**
 * Test Workflow Runner
 *
 * Orchestrates the complete workflow from start to finish
 * Updated: Fixed schema alignment for timesheets (no approval columns)
 */

import { supabase } from '@/integrations/supabase/client';
import { directApiClient } from './direct-api-client';
import { generateTestTimesheetData, generateTestProject, wait } from './test-data-generator';
import { updateWorkflowState, TEST_MODE_DELAYS } from './test-mode';

interface WorkflowProgress {
  step: string;
  message: string;
  success: boolean;
}

export class TestWorkflowRunner {
  private progressCallback?: (progress: WorkflowProgress) => void;
  private timesheetId?: string;
  private projectId?: string;
  private statementId?: string;
  private workOrderId?: string;
  private currentUserId?: string;

  constructor(onProgress?: (progress: WorkflowProgress) => void) {
    this.progressCallback = onProgress;
  }

  /**
   * Get current user ID from session
   * In test mode: Uses mock user if not logged in
   */
  private async getCurrentUserId(): Promise<string> {
    if (this.currentUserId) {
      console.log('🧪 [auth] Using cached user ID:', this.currentUserId);
      return this.currentUserId;
    }

    console.log('🧪 [auth] Fetching current user...');
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      // TEST MODE: Use mock test user when not logged in
      console.warn('🧪 [auth] No user found in session - using MOCK TEST USER');
      console.log('🧪 [auth] This allows testing without login');

      // Use a well-known test user ID (create if doesn't exist)
      const mockUserId = '00000000-0000-0000-0000-000000000000'; // UUID null/system
      this.currentUserId = mockUserId;

      console.log('🧪 [auth] Mock user ID:', mockUserId);
      return mockUserId;
    }

    console.log('🧪 [auth] User found:', { id: user.id, email: user.email });
    this.currentUserId = user.id;
    return this.currentUserId;
  }

  private log(step: string, message: string, success: boolean = true) {
    console.log(`🧪 [${step}] ${message}`);
    this.progressCallback?.({ step, message, success });
  }

  /**
   * Authenticate test user for workflow
   * Uses direct fetch and stores auth token for directApiClient
   */
  private async authenticateTestUser(): Promise<void> {
    console.log('🧪 [auth] Authenticating test user...');

    // Try to sign in with existing test user using DIRECT FETCH
    const testEmail = 'test@voormanapp.dev';
    const testPassword = 'Test123!';

    console.log('🧪 [auth] Signing in as test user:', testEmail);
    console.log('🧪 [auth] Using DIRECT AUTH API (bypass Supabase client completely)');

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

    try {
      const response = await Promise.race([
        fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testEmail,
            password: testPassword,
          }),
        }),
        new Promise<Response>((_, reject) =>
          setTimeout(() => reject(new Error('Auth timeout after 10 seconds')), 10000)
        ),
      ]);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('🧪 [auth] ❌ Sign in failed:', errorData);
        throw new Error(`Auth failed: ${errorData.error_description || errorData.message}`);
      }

      const authData = await response.json();
      this.currentUserId = authData.user.id;

      // Store auth token in localStorage for directApiClient to use
      localStorage.setItem('test_auth_token', authData.access_token);

      console.log('🧪 [auth] ✅ Authenticated as test user:', authData.user.id);
      console.log('🧪 [auth] Auth token stored for API requests');
    } catch (error) {
      console.error('🧪 [auth] ❌ Authentication error:', error);
      throw new Error(`Test user authentication failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Run the complete workflow
   */
  async run(): Promise<void> {
    console.log('🧪 ====================================');
    console.log('🧪 Starting Complete Test Workflow');
    console.log('🧪 ====================================');

    try {
      // Step 0: Authenticate test user
      console.log('🧪 [Step 0/6] Authenticating test user...');
      await this.authenticateTestUser();
      console.log('🧪 [Step 0/6] ✅ Test user authenticated');

      this.log('init', 'Starting test workflow...', true);
      updateWorkflowState({ currentStep: 'timesheet', autoProgress: true });

      // Step 1: Create test project if needed
      console.log('🧪 [Step 1/6] Ensuring test project...');
      await this.ensureTestProject();
      console.log('🧪 [Step 1/6] ✅ Test project ready');

      // Step 2: Create and submit timesheet (Foreman)
      console.log('🧪 [Step 2/6] Creating timesheet...');
      await this.createTimesheet();
      console.log('🧪 [Step 2/6] ✅ Timesheet created and submitted');
      await wait(TEST_MODE_DELAYS.statusCheck);

      // Step 3: Approve timesheet (Office)
      console.log('🧪 [Step 3/4] Approving timesheet...');
      await this.approveTimesheet();
      console.log('🧪 [Step 3/4] ✅ Timesheet approved (LOCKED)');
      await wait(TEST_MODE_DELAYS.statusCheck);

      // ⚠️ SCHEMA NOTE: weekly_statements and work_orders tables don't exist yet
      // The workflow ends here with successful timesheet approval
      console.log('🧪 [Step 4/4] Workflow complete - timesheet approved!');
      console.log('🧪 Note: weekly_statements and work_orders tables not in schema yet');

      // Complete!
      updateWorkflowState({ currentStep: 'complete' });
      this.log('complete', '🎉 Workflow compleet! (Dagstaat goedgekeurd)', true);
      console.log('🧪 ====================================');
      console.log('🧪 ✅ Workflow Completed Successfully!');
      console.log('🧪 Complete flow: Auth → Project → Timesheet → Approval');
      console.log('🧪 ====================================');
    } catch (error) {
      console.error('🧪 ====================================');
      console.error('🧪 ❌ WORKFLOW FAILED');
      console.error('🧪 ====================================');
      console.error('🧪 Error type:', typeof error);
      console.error('🧪 Error instanceof Error:', error instanceof Error);
      console.error('🧪 Full error object:', error);

      if (error instanceof Error) {
        console.error('🧪 Error message:', error.message);
        console.error('🧪 Error stack:', error.stack);
      }

      this.log('error', `Workflow mislukt: ${error instanceof Error ? error.message : String(error)}`, false);
      throw error;
    }
  }

  /**
   * Ensure we have a test client
   */
  private async ensureTestClient(): Promise<string> {
    console.log('🧪 [client] Ensuring test client exists...');

    // Search for existing test client
    const { data: clients, error: searchError } = await directApiClient
      .from('clients')
      .select('id,name')
      .ilike('name', '%Test Klant%')
      .limit(1);

    if (!searchError && clients && clients.length > 0) {
      console.log('🧪 [client] ✅ Found existing test client:', clients[0].id);
      return clients[0].id;
    }

    // Create new test client
    console.log('🧪 [client] Creating new test client...');
    const { data: client, error: insertError } = await directApiClient
      .from('clients')
      .insert({
        name: 'Test Klant BV',
        billing_email: 'test.client@voormanapp.test',
        contact_phone: '06-12345678',
        active: true
      })
      .select()
      .single();

    if (insertError) {
      console.error('🧪 [client] Error creating client:', insertError);
      // Fallback: use any existing client
      const { data: anyClient } = await directApiClient
        .from('clients')
        .select('id')
        .limit(1);

      if (!anyClient || anyClient.length === 0) {
        throw new Error('Cannot create or find client');
      }
      console.log('🧪 [client] Using existing client:', anyClient[0].id);
      return anyClient[0].id;
    }

    console.log('🧪 [client] ✅ Created test client:', client.id);
    return client.id;
  }

  /**
   * Ensure we have a test project
   */
  private async ensureTestProject(): Promise<void> {
    this.log('project', 'Controleren test project...', true);

    // First ensure we have a client
    const clientId = await this.ensureTestClient();

    console.log('🧪 [project] Searching for existing test project...');
    console.log('🧪 [project] Starting SELECT query at:', new Date().toISOString());

    // SOLUTION 3: Use direct API client (bypasses Supabase JS client)
    // Curl test showed API works perfectly in 323ms, but Supabase client times out
    console.log('🧪 [project] Using DIRECT API (bypass Supabase client)');
    const searchPromise = directApiClient
      .from('projects')
      .select('id,name')
      .ilike('name', '%Test Project%')
      .limit(1);

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Search timeout after 15 seconds')), 15000)
    );

    try {
      console.log('🧪 [project] Waiting for database response (15s timeout)...');
      const startTime = Date.now();

      const { data: projects, error: searchError } = await Promise.race([
        searchPromise,
        timeoutPromise
      ]) as any;

      const elapsed = Date.now() - startTime;
      console.log('🧪 [project] Query completed in', elapsed, 'ms');

      if (searchError) {
        console.error('🧪 [project] ❌ Supabase error:', {
          message: searchError.message,
          code: searchError.code,
          details: searchError.details,
          hint: searchError.hint,
          statusCode: (searchError as any).statusCode,
        });
        console.log('🧪 [project] Proceeding to create new project...');
        // Don't throw, just proceed to create
      } else if (projects && projects.length > 0) {
        this.projectId = projects[0].id;
        console.log('🧪 [project] ✅ Found existing test project:', this.projectId, projects[0].name);
        this.log('project', 'Bestaand test project gevonden', true);
        return;
      } else {
        console.log('🧪 [project] No existing test project found, will create new one');
      }
    } catch (timeoutError) {
      console.error('🧪 [project] ⏱️ TIMEOUT: Query did not complete within 15 seconds');
      console.error('🧪 [project] This indicates PostgREST API or network issue');
      console.error('🧪 [project] Database diagnostics showed table is accessible');
      console.warn('🧪 [project] Attempting to create new project...');
    }

    // Create new test project
    console.log('🧪 [project] Creating new test project...');
    const testProject = generateTestProject();
    console.log('🧪 [project] Generated test project data:', testProject);

    console.log('🧪 [project] Starting INSERT query at:', new Date().toISOString());
    console.log('🧪 [project] Using DIRECT API for INSERT (bypass Supabase client)');

    const insertPromise = directApiClient
      .from('projects')
      .insert({
        name: testProject.name,
        code: testProject.code,
        description: testProject.description,
        client_id: clientId,
        active: true
      })
      .select()
      .single();

    const insertTimeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Insert timeout after 15 seconds')), 15000)
    );

    try {
      console.log('🧪 [project] Waiting for INSERT response (15s timeout)...');
      const startTime = Date.now();

      const { data, error } = await Promise.race([
        insertPromise,
        insertTimeoutPromise
      ]) as any;

      const elapsed = Date.now() - startTime;
      console.log('🧪 [project] INSERT completed in', elapsed, 'ms');

      if (error) {
        console.error('🧪 [project] ❌ INSERT error:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
          statusCode: (error as any).statusCode,
        });
        console.log('🧪 [project] Falling back to use any existing project...');

        // Fallback: Use any existing project (with 15s timeout)
        console.log('🧪 [project] Attempting fallback SELECT with DIRECT API...');
        const fallbackStart = Date.now();

        const fallbackPromise = directApiClient
          .from('projects')
          .select('id,name')
          .limit(1);

        const fallbackTimeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Fallback timeout after 15s')), 15000)
        );

        try {
          const { data: anyProjects, error: fallbackError } = await Promise.race([
            fallbackPromise,
            fallbackTimeoutPromise
          ]) as any;

          const fallbackElapsed = Date.now() - fallbackStart;
          console.log('🧪 [project] Fallback completed in', fallbackElapsed, 'ms');

          if (fallbackError) {
            console.error('🧪 [project] Fallback error:', fallbackError);
            throw new Error(`Cannot create or find project: ${error.message}`);
          }

          if (!anyProjects || anyProjects.length === 0) {
            throw new Error('No projects found in database');
          }

          this.projectId = anyProjects[0].id;
          console.log('🧪 [project] ✅ Using existing project:', this.projectId, anyProjects[0].name);
          this.log('project', `Bestaand project gebruikt: ${anyProjects[0].name}`, true);
          return;
        } catch (fallbackTimeoutError) {
          console.error('🧪 [project] ⏱️ Fallback SELECT also timed out');
          throw new Error('Cannot access projects table - all queries timing out');
        }
      }

      this.projectId = data.id;
      console.log('🧪 [project] ✅ Created new test project:', this.projectId);
      this.log('project', 'Nieuw test project aangemaakt', true);
    } catch (timeoutError) {
      console.error('🧪 [project] ⏱️ INSERT timed out after 15 seconds');
      console.error('🧪 [project] Full error:', timeoutError);
      throw timeoutError;
    }
  }

  /**
   * Ensure we have a staff record for the current user
   * Returns staff.id (NOT user_id) which is needed for foreman_id
   */
  private async ensureStaffRecord(): Promise<string> {
    console.log('🧪 [staff] Ensuring staff record exists for user...');

    if (!this.currentUserId) {
      throw new Error('No user ID available');
    }

    // Search for existing staff record linked to this user_id
    const { data: staffRecords, error: searchError } = await directApiClient
      .from('staff')
      .select('id,full_name')
      .eq('user_id', this.currentUserId)
      .limit(1);

    if (!searchError && staffRecords && staffRecords.length > 0) {
      console.log('🧪 [staff] ✅ Found existing staff record:', staffRecords[0].id);
      return staffRecords[0].id;
    }

    // Create new staff record for the test user
    console.log('🧪 [staff] Creating new staff record for user...');
    const { data: staff, error: insertError } = await directApiClient
      .from('staff')
      .insert({
        user_id: this.currentUserId,
        full_name: 'Test Voorman',
        email: 'test@voormanapp.dev',
        functie: 'VOORMAN',
        active: true
      })
      .select()
      .single();

    if (insertError) {
      console.error('🧪 [staff] Error creating staff:', insertError);
      throw new Error(`Cannot create staff record: ${insertError.message}`);
    }

    console.log('🧪 [staff] ✅ Created staff record:', staff.id);
    return staff.id;
  }

  /**
   * Ensure we have a location for the project
   */
  private async ensureProjectLocation(): Promise<string> {
    console.log('🧪 [location] Ensuring location exists for project...');

    if (!this.projectId) {
      throw new Error('No project ID available');
    }

    // Search for existing location linked to this project
    const { data: locations, error: searchError } = await directApiClient
      .from('locations')
      .select('id,name')
      .eq('project_id', this.projectId)
      .limit(1);

    if (!searchError && locations && locations.length > 0) {
      console.log('🧪 [location] ✅ Found existing location:', locations[0].id);
      return locations[0].id;
    }

    // Create new location for the project
    console.log('🧪 [location] Creating new location for project...');
    const { data: location, error: insertError } = await directApiClient
      .from('locations')
      .insert({
        project_id: this.projectId,
        name: 'Test Locatie',
        address: 'Test Straat 1, Amsterdam'
      })
      .select()
      .single();

    if (insertError) {
      console.error('🧪 [location] Error creating location:', insertError);
      throw new Error(`Cannot create location: ${insertError.message}`);
    }

    console.log('🧪 [location] ✅ Created location:', location.id);
    return location.id;
  }

  /**
   * Create and submit timesheet
   */
  private async createTimesheet(): Promise<void> {
    this.log('timesheet', 'Dagstaat aanmaken...', true);

    if (!this.projectId) {
      console.error('🧪 [timesheet] No project ID available');
      throw new Error('No project ID');
    }

    // First ensure we have a staff record (foreman_id must be staff.id, not user_id)
    console.log('🧪 [timesheet] Getting staff record...');
    const staffId = await this.ensureStaffRecord();
    console.log('🧪 [timesheet] Staff ID (for foreman_id):', staffId);

    // Then ensure we have a location (timesheets require location_id, not project_id)
    const locationId = await this.ensureProjectLocation();

    console.log('🧪 [timesheet] Generating test data...');
    const testData = generateTestTimesheetData();
    console.log('🧪 [timesheet] Test data generated:', {
      date: testData.date,
      entriesCount: testData.entries.length,
      materialsCount: testData.materials.length
    });

    // Create timesheet using DIRECT API with location_id (NOT project_id)
    console.log('🧪 [timesheet] Inserting timesheet record...');
    const timesheetInsert = {
      location_id: locationId,  // Schema uses location_id, not project_id
      foreman_id: staffId,      // MUST use staff.id, not user_id
      date: testData.date,
      status: 'DRAFT',
      notes: testData.notes
    };
    console.log('🧪 [timesheet] Timesheet data:', timesheetInsert);
    console.log('🧪 [timesheet] Using DIRECT API (bypass Supabase client)');

    const { data: timesheet, error: timesheetError } = await directApiClient
      .from('timesheets')
      .insert(timesheetInsert)
      .select()
      .single();

    if (timesheetError) {
      console.error('🧪 [timesheet] Error creating timesheet:', timesheetError);
      throw new Error(`Database error creating timesheet: ${timesheetError.message} (${timesheetError.code})`);
    }

    this.timesheetId = timesheet.id;
    console.log('🧪 [timesheet] Timesheet created:', this.timesheetId);

    // Add entries using DIRECT API
    console.log('🧪 [timesheet] Adding entries using DIRECT API...');
    for (const entry of testData.entries) {
      const { error: entryError } = await directApiClient
        .from('timesheet_entries')
        .insert({
          timesheet_id: this.timesheetId,
          employee_name: entry.employee_name,
          function: entry.function,
          hours: entry.hours,
          regular_hours: entry.regular_hours,
          overtime_hours: entry.overtime_hours
        });

      if (entryError) throw entryError;
    }

    // Add materials using DIRECT API
    console.log('🧪 [timesheet] Adding materials using DIRECT API...');
    for (const material of testData.materials) {
      const { error: materialError } = await directApiClient
        .from('timesheet_materials')
        .insert({
          timesheet_id: this.timesheetId,
          material_name: material.name,
          quantity: material.quantity,
          unit: material.unit
        });

      if (materialError) throw materialError;
    }

    // Submit timesheet using DIRECT API
    console.log('🧪 [timesheet] Submitting timesheet using DIRECT API...');
    const { error: submitError } = await directApiClient
      .from('timesheets')
      .update({ status: 'SUBMITTED' })
      .eq('id', this.timesheetId);

    if (submitError) throw submitError;

    this.log('timesheet', 'Dagstaat ingediend', true);
    updateWorkflowState({ currentStep: 'office-approval', timesheetId: this.timesheetId });
  }

  /**
   * Approve timesheet (Office)
   * Schema note: timesheets has no approved_at/approved_by columns
   * Approval = changing status from SUBMITTED to LOCKED
   */
  private async approveTimesheet(): Promise<void> {
    this.log('approval', 'Dagstaat goedkeuren...', true);

    if (!this.timesheetId) throw new Error('No timesheet ID');

    console.log('🧪 [approval] Using DIRECT API for approval...');
    console.log('🧪 [approval] Changing status from SUBMITTED to LOCKED (= approved)');

    // Schema only has status field, no approved_at/approved_by
    // LOCKED status means the timesheet is approved and locked
    const { error } = await directApiClient
      .from('timesheets')
      .update({
        status: 'LOCKED'  // LOCKED = approved by office
      })
      .eq('id', this.timesheetId);

    if (error) {
      console.error('🧪 [approval] Error updating timesheet status:', error);
      throw error;
    }

    console.log('🧪 [approval] ✅ Timesheet status changed to LOCKED (approved)');
    this.log('approval', 'Dagstaat goedgekeurd', true);
    updateWorkflowState({ currentStep: 'statement' });
  }

  /**
   * Generate weekly statement
   */
  private async generateStatement(): Promise<void> {
    this.log('statement', 'Afrekenstaat genereren...', true);

    if (!this.projectId) throw new Error('No project ID');

    const userId = await this.getCurrentUserId();

    // Get week info from timesheet using DIRECT API
    console.log('🧪 [statement] Getting timesheet info using DIRECT API...');
    const { data: timesheet } = await directApiClient
      .from('timesheets')
      .select('date')
      .eq('id', this.timesheetId)
      .single();

    if (!timesheet) throw new Error('Timesheet not found');

    const date = new Date(timesheet.date);
    const year = date.getFullYear();
    const weekNumber = this.getWeekNumber(date);

    // Create statement using DIRECT API
    console.log('🧪 [statement] Creating statement using DIRECT API...');
    const { data: statement, error } = await directApiClient
      .from('weekly_statements')
      .insert({
        project_id: this.projectId,
        year,
        week_number: weekNumber,
        created_by: userId,
        status: 'DRAFT'
      })
      .select()
      .single();

    if (error) throw error;
    this.statementId = statement.id;

    this.log('statement', 'Afrekenstaat gegenereerd', true);
    updateWorkflowState({ currentStep: 'workorder', statementId: this.statementId });
  }

  /**
   * Create and send work order
   */
  private async createWorkOrder(): Promise<void> {
    this.log('workorder', 'Opdrachtbon maken...', true);

    if (!this.statementId) throw new Error('No statement ID');

    const userId = await this.getCurrentUserId();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    console.log('🧪 [workorder] Creating work order using DIRECT API...');
    const { data: workOrder, error } = await directApiClient
      .from('work_orders')
      .insert({
        statement_id: this.statementId,
        client_email: 'test.client@voormanapp.test',
        status: 'SENT',
        due_date: dueDate.toISOString(),
        created_by: userId
      })
      .select()
      .single();

    if (error) throw error;
    this.workOrderId = workOrder.id;

    this.log('workorder', 'Opdrachtbon verzonden', true);
    updateWorkflowState({ currentStep: 'client-approval', workOrderId: this.workOrderId });
  }

  /**
   * Approve work order (Client)
   */
  private async approveWorkOrder(): Promise<void> {
    this.log('client', 'Opdrachtbon goedkeuren...', true);

    if (!this.workOrderId) throw new Error('No work order ID');

    console.log('🧪 [client] Approving work order using DIRECT API...');
    const { error } = await directApiClient
      .from('work_orders')
      .update({
        status: 'APPROVED',
        approved_at: new Date().toISOString(),
        signature_data: 'data:image/svg+xml,<svg></svg>' // Mock signature
      })
      .eq('id', this.workOrderId);

    if (error) throw error;

    this.log('client', 'Opdrachtbon goedgekeurd', true);
    updateWorkflowState({ currentStep: 'complete' });
  }

  /**
   * Get ISO week number
   */
  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }
}

/**
 * Quick run helper
 */
export const runTestWorkflow = async (
  onProgress?: (progress: WorkflowProgress) => void
): Promise<void> => {
  const runner = new TestWorkflowRunner(onProgress);
  await runner.run();
};
