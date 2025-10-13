import type { Database, Tables, Enums } from '@/integrations/supabase/types';

// Re-export commonly used types
export type AppRole = Enums<'app_role'>;
export type TimesheetStatus = Enums<'timesheet_status'>;
export type MachineUnit = Enums<'machine_unit'>;
export type FunctionCode = Enums<'function_code'>;

// Table row types
export type TimesheetRow = Tables<'timesheets'>['Row'];
export type TimesheetInsert = Tables<'timesheets'>['Insert'];
export type TimesheetUpdate = Tables<'timesheets'>['Update'];

export type StaffRow = Tables<'staff'>['Row'];
export type LocationRow = Tables<'locations'>['Row'];
export type ProjectRow = Tables<'projects'>['Row'];
export type ClientRow = Tables<'clients'>['Row'];
export type MachineRow = Tables<'machines'>['Row'];
export type FunctionRow = Tables<'functions'>['Row'];

export type TimesheetEntryRow = Tables<'timesheet_entries'>['Row'];
export type MachineUsageRow = Tables<'machine_usage'>['Row'];
export type OvertimeHoursRow = Tables<'overtime_hours'>['Row'];

// Extended types with relationships
export interface TimesheetWithDetails extends TimesheetRow {
  foreman?: StaffRow;
  location?: LocationWithProject;
  timesheet_entries?: TimesheetEntryWithDetails[];
  machine_usage?: MachineUsageWithDetails[];
}

export interface LocationWithProject extends LocationRow {
  project?: ProjectWithClient;
}

export interface ProjectWithClient extends ProjectRow {
  client?: ClientRow;
}

export interface TimesheetEntryWithDetails extends TimesheetEntryRow {
  staff?: StaffRow;
  function?: FunctionRow;
  machine_usage?: MachineUsageWithDetails[];
  overtime_hours?: OvertimeHoursRow[];
}

export interface MachineUsageWithDetails extends MachineUsageRow {
  machine?: MachineRow;
  timesheet_entry?: TimesheetEntryRow;
}

// Office view types
export interface OfficeTimesheetView {
  id: string;
  date: string;
  status: TimesheetStatus;
  foreman_name: string;
  location_name: string;
  project_name: string;
  client_name: string;
  notes?: string;
  created_at?: string;
  submitted_at?: string;
}

// API response types
export interface ApiResponse<T> {
  data: T | null;
  error: Error | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
}

// Auth types
export interface AppUser {
  id: string;
  email: string | null;
  role: AppRole | null;
  full_name?: string | null;
}

export interface RoleFlags {
  role: AppRole | null;
  isAdmin: boolean;
  isOffice: boolean;
  isForeman: boolean;
}

// Form types
export interface TimesheetFormData {
  date: string;
  location_id: string;
  notes?: string;
  entries: TimesheetEntryFormData[];
  machine_usage?: MachineUsageFormData[];
}

export interface TimesheetEntryFormData {
  staff_id: string;
  function_id: string;
  hours_decimal: number;
  break_minutes?: number;
  notes?: string;
  overtime_enabled?: boolean;
  overtime_hours?: number;
}

export interface MachineUsageFormData {
  machine_id: string;
  qty_hours?: number;
  qty_days?: number;
  notes?: string;
  timesheet_entry_id?: string;
}

// Storage types
export interface TimesheetFile {
  name: string;
  id: string;
  created_at: string;
  updated_at: string;
  size: number;
  bucket_id: string;
  path: string;
}

export interface FileUploadResult {
  path: string;
  id: string;
  fullPath: string;
}

// Dashboard statistics
export interface DashboardStats {
  pendingTimesheets: number;
  submittedTimesheets: number;
  lockedTimesheets: number;
  draftStatements: number;
  pendingZZPInvoices: number;
  totalStaff: number;
  activeProjects: number;
}

// Filter and sort options
export interface TimesheetFilters {
  status?: TimesheetStatus[];
  dateFrom?: string;
  dateTo?: string;
  foremanId?: string;
  projectId?: string;
  clientId?: string;
}

export interface SortOptions {
  field: string;
  ascending: boolean;
}

// Validation types
export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
