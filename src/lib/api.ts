import { supabase } from './supabaseClient'
import type {
  AppRole,
  TimesheetWithDetails,
  TimesheetRow,
  TimesheetStatus,
  TimesheetFilters,
  SortOptions,
  FileUploadResult,
  TimesheetFile,
  DashboardStats,
  OfficeTimesheetView,
} from './types'

// ============================================================================
// TIMESHEET QUERIES
// ============================================================================

/**
 * Ophalen van kantooroverzicht – gebruikt de view v_timesheets
 * RLS policy: alleen OFFICE/ADMIN hebben toegang
 */
export async function fetchOfficeOverview(limit = 100): Promise<OfficeTimesheetView[]> {
  const { data, error } = await supabase
    .from('v_timesheets')
    .select('*')
    .order('date', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data as OfficeTimesheetView[]
}

/**
 * Foreman: alleen eigen timesheets met volledige details
 * RLS zorgt automatisch dat alleen eigen rows terugkomen
 */
export async function fetchForemanTimesheets(limit = 100): Promise<TimesheetWithDetails[]> {
  const { data, error } = await supabase
    .from('timesheets')
    .select(`
      *,
      foreman:staff(id, full_name, email),
      location:locations(
        id,
        name,
        project:projects(
          id,
          name,
          code,
          client:clients(id, name)
        )
      ),
      timesheet_entries(
        *,
        staff:staff(id, full_name),
        function:functions(id, label, code)
      ),
      machine_usage(
        *,
        machine:machines(id, name, unit)
      )
    `)
    .order('date', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data as TimesheetWithDetails[]
}

/**
 * Haal één timesheet op met volledige details
 * RLS: FOREMAN ziet alleen eigen, OFFICE/ADMIN zien alles
 */
export async function getTimesheetDetail(timesheetId: string): Promise<TimesheetWithDetails> {
  const { data, error } = await supabase
    .from('timesheets')
    .select(`
      *,
      foreman:staff(id, full_name, email, phone),
      location:locations(
        id,
        name,
        address,
        project:projects(
          id,
          name,
          code,
          description,
          client:clients(id, name, kvk)
        )
      ),
      timesheet_entries(
        *,
        staff:staff(id, full_name, email, phone),
        function:functions(id, label, code),
        machine_usage(
          *,
          machine:machines(id, name, unit, license_plate)
        ),
        overtime_hours(*)
      ),
      machine_usage(
        *,
        machine:machines(id, name, unit, license_plate)
      )
    `)
    .eq('id', timesheetId)
    .single()

  if (error) throw error
  return data as TimesheetWithDetails
}

/**
 * Zoek timesheets met filters
 */
export async function searchTimesheets(
  filters: TimesheetFilters,
  sort?: SortOptions,
  limit = 100
): Promise<TimesheetWithDetails[]> {
  let query = supabase
    .from('timesheets')
    .select(`
      *,
      foreman:staff(id, full_name),
      location:locations(
        id,
        name,
        project:projects(id, name, client:clients(id, name))
      )
    `)

  // Apply filters
  if (filters.status?.length) {
    query = query.in('status', filters.status)
  }
  if (filters.dateFrom) {
    query = query.gte('date', filters.dateFrom)
  }
  if (filters.dateTo) {
    query = query.lte('date', filters.dateTo)
  }
  if (filters.foremanId) {
    query = query.eq('foreman_id', filters.foremanId)
  }

  // Apply sorting
  if (sort) {
    query = query.order(sort.field, { ascending: sort.ascending })
  } else {
    query = query.order('date', { ascending: false })
  }

  query = query.limit(limit)

  const { data, error } = await query
  if (error) throw error
  return data as TimesheetWithDetails[]
}

// ============================================================================
// TIMESHEET MUTATIONS
// ============================================================================

/**
 * Update timesheet status met optimistic updates
 * RLS: OFFICE/ADMIN voor alle statussen, FOREMAN alleen voor DRAFT/SUBMITTED
 */
export async function updateTimesheetStatus(
  timesheetId: string,
  status: TimesheetStatus
): Promise<TimesheetRow> {
  const updates: any = { status, updated_at: new Date().toISOString() }

  if (status === 'SUBMITTED') {
    updates.submitted_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from('timesheets')
    .update(updates)
    .eq('id', timesheetId)
    .select()
    .single()

  if (error) throw error
  return data as TimesheetRow
}

/**
 * Verwijder timesheet (alleen DRAFT status)
 * RLS: FOREMAN alleen eigen DRAFT, OFFICE/ADMIN alles
 */
export async function deleteTimesheet(timesheetId: string): Promise<void> {
  const { error } = await supabase
    .from('timesheets')
    .delete()
    .eq('id', timesheetId)

  if (error) throw error
}

/**
 * Routeer automatisch op basis van rol
 */
export async function fetchTimesheetsByRole(role: AppRole | null): Promise<any[]> {
  if (role === 'OFFICE' || role === 'ADMIN') {
    return fetchOfficeOverview()
  }
  return fetchForemanTimesheets()
}

// ============================================================================
// STORAGE OPERATIONS
// ============================================================================

/**
 * Genereer storage pad volgens policy: timesheet_<uuid>/filename
 */
export function storagePathForTimesheet(timesheetId: string, filename: string): string {
  return `timesheet_${timesheetId}/${filename}`
}

/**
 * Upload bijlage naar timesheets bucket
 * Policy: toegang op basis van rol + eigenaarschap
 */
export async function uploadTimesheetFile(
  timesheetId: string,
  file: File
): Promise<FileUploadResult> {
  const path = storagePathForTimesheet(timesheetId, file.name)
  const { data, error } = await supabase.storage
    .from('timesheets')
    .upload(path, file, {
      upsert: true,
      contentType: file.type,
    })

  if (error) throw error
  return data as FileUploadResult
}

/**
 * Lijst bestanden voor een timesheet
 */
export async function listFiles(timesheetId: string): Promise<TimesheetFile[]> {
  const path = `timesheet_${timesheetId}`
  const { data, error } = await supabase.storage
    .from('timesheets')
    .list(path)

  if (error) throw error
  return data as TimesheetFile[]
}

/**
 * Verwijder bestand
 */
export async function removeFile(timesheetId: string, filename: string): Promise<void> {
  const path = storagePathForTimesheet(timesheetId, filename)
  const { error } = await supabase.storage
    .from('timesheets')
    .remove([path])

  if (error) throw error
}

/**
 * Download signed URL voor een timesheet-bestand
 */
export async function getSignedUrl(
  timesheetId: string,
  filename: string,
  seconds = 3600
): Promise<string> {
  const path = storagePathForTimesheet(timesheetId, filename)
  const { data, error } = await supabase.storage
    .from('timesheets')
    .createSignedUrl(path, seconds)

  if (error) throw error
  if (!data?.signedUrl) throw new Error('No signed URL returned')
  return data.signedUrl
}

/**
 * Download bestand direct
 */
export async function downloadFile(timesheetId: string, filename: string): Promise<Blob> {
  const path = storagePathForTimesheet(timesheetId, filename)
  const { data, error } = await supabase.storage
    .from('timesheets')
    .download(path)

  if (error) throw error
  if (!data) throw new Error('No file data returned')
  return data
}

// ============================================================================
// DASHBOARD STATISTICS
// ============================================================================

/**
 * Haal dashboard statistieken op
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  // Parallel queries voor betere performance
  const [
    submittedResult,
    draftResult,
    lockedResult,
    staffResult,
    projectsResult,
  ] = await Promise.all([
    supabase.from('timesheets').select('*', { count: 'exact', head: true }).eq('status', 'SUBMITTED'),
    supabase.from('timesheets').select('*', { count: 'exact', head: true }).eq('status', 'DRAFT'),
    supabase.from('timesheets').select('*', { count: 'exact', head: true }).eq('status', 'LOCKED'),
    supabase.from('staff').select('*', { count: 'exact', head: true }).eq('active', true),
    supabase.from('projects').select('*', { count: 'exact', head: true }).eq('active', true),
  ])

  return {
    submittedTimesheets: submittedResult.count || 0,
    pendingTimesheets: draftResult.count || 0,
    lockedTimesheets: lockedResult.count || 0,
    draftStatements: 0, // TODO: Implement when statements table exists
    pendingZZPInvoices: 0, // TODO: Implement when ZZP invoices table exists
    totalStaff: staffResult.count || 0,
    activeProjects: projectsResult.count || 0,
  }
}

// ============================================================================
// WORK ORDER OPERATIONS
// ============================================================================

export interface GenerateWorkOrderParams {
  weeklyStatementId: string
}

export interface GenerateWorkOrderResult {
  workOrderId: string
  workOrderNumber: string
  success: boolean
}

/**
 * Generate a work order from an approved weekly statement
 *
 * This function:
 * 1. Fetches the weekly statement with client_id
 * 2. Checks if a work order already exists for this statement
 * 3. Generates a unique work order number
 * 4. Creates the work order with auto-filled data
 *
 * @throws Error if statement not found, already has work order, or creation fails
 */
export async function generateWorkOrderFromWeeklyStatement(
  params: GenerateWorkOrderParams
): Promise<GenerateWorkOrderResult> {
  const { weeklyStatementId } = params

  console.log('[API] Generating work order for weekly statement:', weeklyStatementId)

  // Step 1: Fetch weekly statement with client_id
  console.log('[API] Step 1: Fetching weekly statement with client_id...')
  const { data: statementData, error: fetchError } = await supabase
    .from('weekly_statements')
    .select(`
      id,
      project_id,
      total_costs,
      btw_percentage,
      btw_amount,
      total_including_btw,
      status,
      projects!inner(
        client_id
      )
    `)
    .eq('id', weeklyStatementId)
    .single()

  if (fetchError || !statementData) {
    throw new Error(fetchError?.message || 'Kon afrekenstaat niet ophalen')
  }

  // Validate statement is approved
  if (statementData.status !== 'APPROVED') {
    throw new Error('Afrekenstaat moet goedgekeurd zijn voordat een opdrachtbon kan worden gegenereerd')
  }

  // Extract client_id from nested projects object
  const clientId = (statementData.projects as any)?.client_id
  if (!clientId) {
    throw new Error('Geen klant gekoppeld aan dit project')
  }
  console.log('[API] Step 1: ✓ Weekly statement fetched successfully, client_id:', clientId)

  // Step 2: Check if work order already exists
  console.log('[API] Step 2: Checking for existing work order...')
  const { data: existingWorkOrder, error: checkError } = await supabase
    .from('work_orders')
    .select('id, work_order_number')
    .eq('weekly_statement_id', weeklyStatementId)
    .maybeSingle()

  if (checkError && checkError.code !== 'PGRST116') {
    throw new Error(checkError.message)
  }

  if (existingWorkOrder) {
    throw new Error(
      `Er bestaat al een opdrachtbon (${existingWorkOrder.work_order_number}) voor deze afrekenstaat`
    )
  }
  console.log('[API] Step 2: ✓ No existing work order found')

  // Step 3: Generate work order number
  console.log('[API] Step 3: Generating work order number via RPC...')
  const { data: woNumber, error: numberError } = await supabase
    .rpc('generate_work_order_number')

  if (numberError || !woNumber) {
    throw new Error(numberError?.message || 'Kon opdrachtbon nummer niet genereren')
  }
  console.log('[API] Step 3: ✓ Work order number generated:', woNumber)

  // Step 4: Create work order
  console.log('[API] Step 4: Inserting work order into database...')
  const { data: newWorkOrder, error: insertError } = await supabase
    .from('work_orders')
    .insert({
      weekly_statement_id: weeklyStatementId,
      work_order_number: woNumber,
      status: 'DRAFT',
      project_id: statementData.project_id,
      client_id: clientId,
      total_costs: statementData.total_costs,
      btw_percentage: statementData.btw_percentage,
      btw_amount: statementData.btw_amount,
      total_including_btw: statementData.total_including_btw,
    })
    .select('id')
    .single()

  if (insertError || !newWorkOrder) {
    throw new Error(insertError?.message || 'Kon opdrachtbon niet aanmaken')
  }
  console.log('[API] Step 4: ✓ Work order inserted successfully, id:', newWorkOrder.id)

  return {
    workOrderId: newWorkOrder.id,
    workOrderNumber: woNumber,
    success: true,
  }
}

/**
 * Check if a work order already exists for a weekly statement
 */
export async function checkWorkOrderExists(weeklyStatementId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('work_orders')
    .select('id')
    .eq('weekly_statement_id', weeklyStatementId)
    .maybeSingle()

  if (error && error.code !== 'PGRST116') {
    throw new Error(error.message)
  }

  return !!data
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Valideer environment variabelen
 */
export function validateEnvironment(): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!import.meta.env.VITE_SUPABASE_URL) {
    errors.push('VITE_SUPABASE_URL is niet ingesteld')
  }

  if (!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY && !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    errors.push('VITE_SUPABASE_PUBLISHABLE_KEY of VITE_SUPABASE_ANON_KEY is niet ingesteld')
  }

  // Waarschuwing: service role key mag NIET in frontend
  if (import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('⚠️ WARNING: VITE_SUPABASE_SERVICE_ROLE_KEY gevonden in client. Dit is een beveiligingsrisico!')
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
