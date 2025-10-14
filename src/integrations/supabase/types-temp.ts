Initialising login role...
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      clients: {
        Row: {
          active: boolean | null
          address: string | null
          billing_email: string | null
          contact_phone: string | null
          created_at: string | null
          id: string
          kvk: string | null
          name: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          billing_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          kvk?: string | null
          name: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          billing_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          kvk?: string | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      foreman_locations: {
        Row: {
          address: string | null
          created_at: string | null
          foreman_id: string
          id: string
          name: string
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          foreman_id: string
          id?: string
          name: string
        }
        Update: {
          address?: string | null
          created_at?: string | null
          foreman_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "foreman_locations_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foreman_locations_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      foreman_workers: {
        Row: {
          active: boolean | null
          created_at: string | null
          foreman_id: string
          full_name: string
          id: string
          phone: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          foreman_id: string
          full_name: string
          id?: string
          phone?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          foreman_id?: string
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "foreman_workers_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "foreman_workers_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
        ]
      }
      functions: {
        Row: {
          code: Database["public"]["Enums"]["function_code"]
          created_at: string | null
          description: string | null
          id: string
          label: string
        }
        Insert: {
          code: Database["public"]["Enums"]["function_code"]
          created_at?: string | null
          description?: string | null
          id?: string
          label: string
        }
        Update: {
          code?: Database["public"]["Enums"]["function_code"]
          created_at?: string | null
          description?: string | null
          id?: string
          label?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          active: boolean | null
          address: string | null
          created_at: string | null
          id: string
          name: string
          project_id: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          created_at?: string | null
          id?: string
          name: string
          project_id: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          created_at?: string | null
          id?: string
          name?: string
          project_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_locations_project"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_locations_project"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["project_id"]
          },
        ]
      }
      machine_usage: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          id: string
          machine_id: string
          notes: string | null
          qty_days: number | null
          qty_hours: number | null
          timesheet_entry_id: string | null
          timesheet_id: string
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          id?: string
          machine_id: string
          notes?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id: string
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          id?: string
          machine_id?: string
          notes?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "machine_usage_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_usage_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "v_machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_usage_timesheet_entry_id_fkey"
            columns: ["timesheet_entry_id"]
            isOneToOne: false
            referencedRelation: "timesheet_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_usage_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_usage_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mu_timesheet_fk"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mu_timesheet_fk"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      machines: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string | null
          id: string
          license_plate: string | null
          name: string
          unit: Database["public"]["Enums"]["machine_unit"]
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          id?: string
          license_plate?: string | null
          name: string
          unit?: Database["public"]["Enums"]["machine_unit"]
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          id?: string
          license_plate?: string | null
          name?: string
          unit?: Database["public"]["Enums"]["machine_unit"]
          updated_at?: string | null
        }
        Relationships: []
      }
      overtime_hours: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          day: string | null
          hours: number | null
          id: string
          minutes: number | null
          notes: string | null
          overtime_type: string
          qty_days: number | null
          qty_hours: number | null
          timesheet_entry_id: string | null
          timesheet_id: string
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number | null
          id?: string
          minutes?: number | null
          notes?: string | null
          overtime_type: string
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id: string
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number | null
          id?: string
          minutes?: number | null
          notes?: string | null
          overtime_type?: string
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "overtime_hours_timesheet_entry_id_fkey"
            columns: ["timesheet_entry_id"]
            isOneToOne: false
            referencedRelation: "timesheet_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_hours_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_hours_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          full_name: string
          id: string
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          active: boolean | null
          client_id: string
          code: string
          created_at: string | null
          description: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          client_id: string
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          client_id?: string
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_projects_client"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_projects_client"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["client_id"]
          },
        ]
      }
      rate_cards: {
        Row: {
          created_at: string | null
          currency: string | null
          function_id: string | null
          id: string
          machine_id: string | null
          rate_day: number | null
          rate_hour: number | null
          scope: Database["public"]["Enums"]["rate_scope"]
          scope_id: string | null
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          function_id?: string | null
          id?: string
          machine_id?: string | null
          rate_day?: number | null
          rate_hour?: number | null
          scope?: Database["public"]["Enums"]["rate_scope"]
          scope_id?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          function_id?: string | null
          id?: string
          machine_id?: string | null
          rate_day?: number | null
          rate_hour?: number | null
          scope?: Database["public"]["Enums"]["rate_scope"]
          scope_id?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_rate_cards_function"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_rate_cards_function"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "v_functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_rate_cards_machine"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_rate_cards_machine"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "v_machines"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_emails: {
        Row: {
          created_at: string | null
          email: string
          id: string
          label: string | null
          updated_at: string | null
          usage_count: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          label?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          label?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          active: boolean | null
          created_at: string | null
          email: string | null
          employee_number: string | null
          external: boolean | null
          full_name: string
          functie: string | null
          id: string
          phone: string | null
          updated_at: string | null
          user_id: string | null
          zzp: string | null
          zzp_btw: string | null
          zzp_company_name: string | null
          zzp_kvk: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          employee_number?: string | null
          external?: boolean | null
          full_name: string
          functie?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string | null
          zzp?: string | null
          zzp_btw?: string | null
          zzp_company_name?: string | null
          zzp_kvk?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          employee_number?: string | null
          external?: boolean | null
          full_name?: string
          functie?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
          user_id?: string | null
          zzp?: string | null
          zzp_btw?: string | null
          zzp_company_name?: string | null
          zzp_kvk?: string | null
        }
        Relationships: []
      }
      timesheet_entries: {
        Row: {
          break_minutes: number | null
          created_at: string | null
          function_id: string
          hours_decimal: number | null
          id: string
          notes: string | null
          overtime_day: Database["public"]["Enums"]["day_of_week"] | null
          overtime_enabled: boolean | null
          overtime_hours: number | null
          staff_id: string
          timesheet_id: string
          updated_at: string | null
        }
        Insert: {
          break_minutes?: number | null
          created_at?: string | null
          function_id: string
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_day?: Database["public"]["Enums"]["day_of_week"] | null
          overtime_enabled?: boolean | null
          overtime_hours?: number | null
          staff_id: string
          timesheet_id: string
          updated_at?: string | null
        }
        Update: {
          break_minutes?: number | null
          created_at?: string | null
          function_id?: string
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_day?: Database["public"]["Enums"]["day_of_week"] | null
          overtime_enabled?: boolean | null
          overtime_hours?: number | null
          staff_id?: string
          timesheet_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "te_timesheet_fk"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "te_timesheet_fk"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "v_functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "v_timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          created_at: string | null
          date: string
          foreman_id: string
          id: string
          location_id: string
          notes: string | null
          status: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          date: string
          foreman_id: string
          id?: string
          location_id: string
          notes?: string | null
          status?: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          foreman_id?: string
          id?: string
          location_id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_foreman_fk"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_fk"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets_orphaned_backup: {
        Row: {
          archived_at: string | null
          created_at: string | null
          date: string
          foreman_id: string
          id: string
          location_id: string
          notes: string | null
          reason: string | null
          status: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at: string | null
          updated_at: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string | null
          date: string
          foreman_id: string
          id?: string
          location_id: string
          notes?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string | null
          date?: string
          foreman_id?: string
          id?: string
          location_id?: string
          notes?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      Voorman: {
        Row: {
          created_at: string
          Email: string | null
          id: number
          Naam: string | null
          Wachtwoord: string | null
        }
        Insert: {
          created_at?: string
          Email?: string | null
          id?: number
          Naam?: string | null
          Wachtwoord?: string | null
        }
        Update: {
          created_at?: string
          Email?: string | null
          id?: number
          Naam?: string | null
          Wachtwoord?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      me: {
        Row: {
          email: string | null
          full_name: string | null
          id: string | null
          phone: string | null
          roles: Database["public"]["Enums"]["app_role"][] | null
        }
        Insert: {
          email?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          roles?: never
        }
        Update: {
          email?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          roles?: never
        }
        Relationships: []
      }
      v_foreman_locations: {
        Row: {
          address: string | null
          created_at: string | null
          foreman_id: string | null
          id: string | null
          name: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          foreman_id?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          foreman_id?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      v_foreman_workers: {
        Row: {
          active: boolean | null
          created_at: string | null
          foreman_id: string | null
          full_name: string | null
          id: string | null
          phone: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          foreman_id?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          foreman_id?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      v_functions: {
        Row: {
          code: Database["public"]["Enums"]["function_code"] | null
          id: string | null
          label: string | null
        }
        Insert: {
          code?: Database["public"]["Enums"]["function_code"] | null
          id?: string | null
          label?: string | null
        }
        Update: {
          code?: Database["public"]["Enums"]["function_code"] | null
          id?: string | null
          label?: string | null
        }
        Relationships: []
      }
      v_machine_usage: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          id: string | null
          machine_id: string | null
          notes: string | null
          qty_days: number | null
          qty_hours: number | null
          timesheet_entry_id: string | null
          timesheet_id: string | null
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          id?: string | null
          machine_id?: string | null
          notes?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          id?: string | null
          machine_id?: string | null
          notes?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      v_machines: {
        Row: {
          active: boolean | null
          id: string | null
          name: string | null
          unit: Database["public"]["Enums"]["machine_unit"] | null
        }
        Insert: {
          active?: boolean | null
          id?: string | null
          name?: string | null
          unit?: Database["public"]["Enums"]["machine_unit"] | null
        }
        Update: {
          active?: boolean | null
          id?: string | null
          name?: string | null
          unit?: Database["public"]["Enums"]["machine_unit"] | null
        }
        Relationships: []
      }
      v_overtime_hours: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          day: string | null
          hours: number | null
          id: string | null
          minutes: number | null
          notes: string | null
          overtime_type: string | null
          qty_days: number | null
          qty_hours: number | null
          timesheet_entry_id: string | null
          timesheet_id: string | null
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number | null
          id?: string | null
          minutes?: number | null
          notes?: string | null
          overtime_type?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number | null
          id?: string | null
          minutes?: number | null
          notes?: string | null
          overtime_type?: string | null
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      v_rate_cards: {
        Row: {
          created_at: string | null
          currency: string | null
          function_id: string | null
          id: string | null
          machine_id: string | null
          rate_day: number | null
          rate_hour: number | null
          scope: string | null
          scope_id: string | null
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          function_id?: string | null
          id?: string | null
          machine_id?: string | null
          rate_day?: number | null
          rate_hour?: number | null
          scope?: string | null
          scope_id?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          function_id?: string | null
          id?: string | null
          machine_id?: string | null
          rate_day?: number | null
          rate_hour?: number | null
          scope?: string | null
          scope_id?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      v_saved_emails: {
        Row: {
          created_at: string | null
          email: string | null
          id: string | null
          label: string | null
          updated_at: string | null
          usage_count: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string | null
          label?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string | null
          label?: string | null
          updated_at?: string | null
          usage_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      v_staff: {
        Row: {
          active: boolean | null
          email: string | null
          full_name: string | null
          id: string | null
          phone: string | null
          zzp: string | null
        }
        Insert: {
          active?: boolean | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          zzp?: string | null
        }
        Update: {
          active?: boolean | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          phone?: string | null
          zzp?: string | null
        }
        Relationships: []
      }
      v_timesheet_entries: {
        Row: {
          break_minutes: number | null
          created_at: string | null
          function_id: string | null
          hours_decimal: number | null
          id: string | null
          notes: string | null
          overtime_day: string | null
          overtime_enabled: boolean | null
          overtime_hours: number | null
          staff_id: string | null
          timesheet_id: string | null
          updated_at: string | null
        }
        Insert: {
          break_minutes?: number | null
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string | null
          notes?: string | null
          overtime_day?: string | null
          overtime_enabled?: boolean | null
          overtime_hours?: number | null
          staff_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Update: {
          break_minutes?: number | null
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string | null
          notes?: string | null
          overtime_day?: string | null
          overtime_enabled?: boolean | null
          overtime_hours?: number | null
          staff_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      v_timesheets: {
        Row: {
          client_id: string | null
          client_kvk: string | null
          client_name: string | null
          created_at: string | null
          date: string | null
          entry_count: number | null
          foreman_email: string | null
          foreman_id: string | null
          foreman_name: string | null
          id: string | null
          location_address: string | null
          location_id: string | null
          location_name: string | null
          machine_count: number | null
          notes: string | null
          project_code: string | null
          project_id: string | null
          project_name: string | null
          status: Database["public"]["Enums"]["timesheet_status"] | null
          submitted_at: string | null
          total_hours: number | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_foreman_fk"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_fk"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_foreman_id_fkey"
            columns: ["foreman_id"]
            isOneToOne: false
            referencedRelation: "v_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_weekly_statement_lines: {
        Row: {
          created_at: string | null
          date: string | null
          description: string | null
          function_name: string | null
          hourly_rate: number | null
          hours: number | null
          id: string | null
          line_total: number | null
          machine_cost: number | null
          overtime_cost: number | null
          overtime_hours: number | null
          staff_cost: number | null
          staff_name: string | null
          statement_id: string | null
          timesheet_id: string | null
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          function_name?: string | null
          hourly_rate?: number | null
          hours?: number | null
          id?: string | null
          line_total?: number | null
          machine_cost?: number | null
          overtime_cost?: number | null
          overtime_hours?: number | null
          staff_cost?: number | null
          staff_name?: string | null
          statement_id?: string | null
          timesheet_id?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          function_name?: string | null
          hourly_rate?: number | null
          hours?: number | null
          id?: string | null
          line_total?: number | null
          machine_cost?: number | null
          overtime_cost?: number | null
          overtime_hours?: number | null
          staff_cost?: number | null
          staff_name?: string | null
          statement_id?: string | null
          timesheet_id?: string | null
        }
        Relationships: []
      }
      v_weekly_statements: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          btw_amount: number | null
          btw_percentage: number | null
          created_at: string | null
          created_by: string | null
          id: string | null
          internal_notes: string | null
          notes: string | null
          payment_date: string | null
          payment_reference: string | null
          project_id: string | null
          status: string | null
          total_costs: number | null
          total_hours: number | null
          total_including_btw: number | null
          total_machine_costs: number | null
          total_overtime_costs: number | null
          total_staff_costs: number | null
          updated_at: string | null
          week_end: string | null
          week_number: number | null
          week_start: string | null
          year: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          internal_notes?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          project_id?: string | null
          status?: string | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          internal_notes?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          project_id?: string | null
          status?: string | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
        }
        Relationships: []
      }
      v_zzp_invoices: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          btw_amount: number | null
          btw_percentage: number | null
          created_at: string | null
          created_by: string | null
          due_date: string | null
          id: string | null
          internal_notes: string | null
          invoice_date: string | null
          invoice_number: string | null
          line_items: Json | null
          notes: string | null
          payment_date: string | null
          payment_method: string | null
          payment_reference: string | null
          period_end: string | null
          period_start: string | null
          sent_at: string | null
          staff_id: string | null
          staff_snapshot: Json | null
          status: string | null
          subtotal: number | null
          total: number | null
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          due_date?: string | null
          id?: string | null
          internal_notes?: string | null
          invoice_date?: string | null
          invoice_number?: string | null
          line_items?: Json | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          period_end?: string | null
          period_start?: string | null
          sent_at?: string | null
          staff_id?: string | null
          staff_snapshot?: Json | null
          status?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          due_date?: string | null
          id?: string | null
          internal_notes?: string | null
          invoice_date?: string | null
          invoice_number?: string | null
          line_items?: Json | null
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          period_end?: string | null
          period_start?: string | null
          sent_at?: string | null
          staff_id?: string | null
          staff_snapshot?: Json | null
          status?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      weekly_statement_lines: {
        Row: {
          created_at: string | null
          date: string | null
          description: string | null
          function_name: string | null
          hourly_rate: number | null
          hours: number | null
          id: string | null
          line_total: number | null
          machine_cost: number | null
          overtime_cost: number | null
          overtime_hours: number | null
          staff_cost: number | null
          staff_name: string | null
          statement_id: string | null
          timesheet_id: string | null
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          function_name?: string | null
          hourly_rate?: number | null
          hours?: number | null
          id?: string | null
          line_total?: number | null
          machine_cost?: number | null
          overtime_cost?: number | null
          overtime_hours?: number | null
          staff_cost?: number | null
          staff_name?: string | null
          statement_id?: string | null
          timesheet_id?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string | null
          description?: string | null
          function_name?: string | null
          hourly_rate?: number | null
          hours?: number | null
          id?: string | null
          line_total?: number | null
          machine_cost?: number | null
          overtime_cost?: number | null
          overtime_hours?: number | null
          staff_cost?: number | null
          staff_name?: string | null
          statement_id?: string | null
          timesheet_id?: string | null
        }
        Relationships: []
      }
      weekly_statements: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          btw_amount: number | null
          btw_percentage: number | null
          created_at: string | null
          created_by: string | null
          id: string | null
          internal_notes: string | null
          notes: string | null
          payment_date: string | null
          payment_reference: string | null
          project_id: string | null
          status: string | null
          total_costs: number | null
          total_hours: number | null
          total_including_btw: number | null
          total_machine_costs: number | null
          total_overtime_costs: number | null
          total_staff_costs: number | null
          updated_at: string | null
          week_end: string | null
          week_number: number | null
          week_start: string | null
          year: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          internal_notes?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          project_id?: string | null
          status?: string | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          btw_amount?: number | null
          btw_percentage?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          internal_notes?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          project_id?: string | null
          status?: string | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_access_schema: {
        Args: { schema_name: string }
        Returns: boolean
      }
      get_my_staff_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_roles: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      has_role: {
        Args:
          | { _email: string; _role: Database["public"]["Enums"]["app_role"] }
          | { _role: Database["public"]["Enums"]["app_role"]; _user_id: string }
        Returns: boolean
      }
      is_admin_or_office: {
        Args: { uid: string }
        Returns: boolean
      }
      link_staff_to_user: {
        Args: { auth_user_email: string; staff_email: string }
        Returns: {
          message: string
          staff_id: string
          success: boolean
          user_id: string
        }[]
      }
      lock_timesheet: {
        Args: { _locked: boolean; _timesheet_id: string }
        Returns: {
          id: string
          status: Database["public"]["Enums"]["timesheet_status"]
          updated_at: string
        }[]
      }
      submit_timesheet: {
        Args: { _timesheet_id: string }
        Returns: {
          id: string
          status: Database["public"]["Enums"]["timesheet_status"]
          updated_at: string
        }[]
      }
    }
    Enums: {
      app_role: "ADMIN" | "OFFICE" | "FOREMAN" | "CLIENT"
      day_of_week:
        | "MONDAY"
        | "TUESDAY"
        | "WEDNESDAY"
        | "THURSDAY"
        | "FRIDAY"
        | "SATURDAY"
        | "SUNDAY"
      function_code: "VOORMAN" | "MACHINIST" | "GRONDWERKER" | "STRATENMAKER"
      machine_unit: "HOUR" | "DAY"
      overtime_type: "weekdag" | "zaterdag" | "zondag" | "feestdag"
      rate_scope: "GLOBAL" | "CLIENT" | "PROJECT"
      timesheet_status: "DRAFT" | "SUBMITTED" | "LOCKED"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["ADMIN", "OFFICE", "FOREMAN", "CLIENT"],
      day_of_week: [
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY",
      ],
      function_code: ["VOORMAN", "MACHINIST", "GRONDWERKER", "STRATENMAKER"],
      machine_unit: ["HOUR", "DAY"],
      overtime_type: ["weekdag", "zaterdag", "zondag", "feestdag"],
      rate_scope: ["GLOBAL", "CLIENT", "PROJECT"],
      timesheet_status: ["DRAFT", "SUBMITTED", "LOCKED"],
    },
  },
} as const
