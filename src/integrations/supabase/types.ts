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
  public: {
    Tables: {
      client_access: {
        Row: {
          access_level: string | null
          client_id: string
          created_at: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          access_level?: string | null
          client_id: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          access_level?: string | null
          client_id?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "client_portal_users"
            referencedColumns: ["id"]
          },
        ]
      }
      client_portal_users: {
        Row: {
          company_name: string | null
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          active: boolean | null
          address: string | null
          billing_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          kvk: string | null
          name: string
          phone: string | null
          updated_at: string | null
          vat_number: string | null
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          billing_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          kvk?: string | null
          name: string
          phone?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          billing_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          kvk?: string | null
          name?: string
          phone?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Relationships: []
      }
      functions: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          label: string | null
          name: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      locations: {
        Row: {
          active: boolean | null
          address: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          project_id: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          project_id?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          project_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "locations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      machine_usage: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          hours: number | null
          id: string
          machine_id: string
          minutes: number | null
          notes: string | null
          qty: number | null
          qty_days: number | null
          qty_hours: number | null
          quantity: number | null
          timesheet_entry_id: string | null
          timesheet_id: string
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          hours?: number | null
          id?: string
          machine_id: string
          minutes?: number | null
          notes?: string | null
          qty?: number | null
          qty_days?: number | null
          qty_hours?: number | null
          quantity?: number | null
          timesheet_entry_id?: string | null
          timesheet_id: string
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          hours?: number | null
          id?: string
          machine_id?: string
          minutes?: number | null
          notes?: string | null
          qty?: number | null
          qty_days?: number | null
          qty_hours?: number | null
          quantity?: number | null
          timesheet_entry_id?: string | null
          timesheet_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mu_entry"
            columns: ["timesheet_entry_id"]
            isOneToOne: false
            referencedRelation: "timesheet_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mu_timesheet"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "machine_usage_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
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
        ]
      }
      machines: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      overtime_hours: {
        Row: {
          confirmed: boolean | null
          created_at: string | null
          day: string | null
          hours: number
          id: string
          minutes: number | null
          notes: string | null
          overtime_type: string
          percentage: number
          qty_days: number | null
          qty_hours: number | null
          timesheet_entry_id: string
          timesheet_id: string
          updated_at: string | null
        }
        Insert: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number
          id?: string
          minutes?: number | null
          notes?: string | null
          overtime_type: string
          percentage?: number
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id: string
          timesheet_id: string
          updated_at?: string | null
        }
        Update: {
          confirmed?: boolean | null
          created_at?: string | null
          day?: string | null
          hours?: number
          id?: string
          minutes?: number | null
          notes?: string | null
          overtime_type?: string
          percentage?: number
          qty_days?: number | null
          qty_hours?: number | null
          timesheet_entry_id?: string
          timesheet_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_overtime_entry"
            columns: ["timesheet_entry_id"]
            isOneToOne: false
            referencedRelation: "timesheet_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_overtime_timesheet"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "overtime_hours_timesheet_entry_id_fkey"
            columns: ["timesheet_entry_id"]
            isOneToOne: false
            referencedRelation: "timesheet_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      pdf_configuration: {
        Row: {
          company_address: string | null
          company_email: string | null
          company_kvk: string | null
          company_name: string | null
          company_phone: string | null
          created_at: string | null
          footer_text: string | null
          header_text: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          updated_at: string | null
        }
        Insert: {
          company_address?: string | null
          company_email?: string | null
          company_kvk?: string | null
          company_name?: string | null
          company_phone?: string | null
          created_at?: string | null
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          updated_at?: string | null
        }
        Update: {
          company_address?: string | null
          company_email?: string | null
          company_kvk?: string | null
          company_name?: string | null
          company_phone?: string | null
          created_at?: string | null
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          client_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_cards: {
        Row: {
          client_id: string | null
          created_at: string | null
          function_id: string | null
          id: string
          is_active: boolean | null
          machine_id: string | null
          project_id: string | null
          rate: number
          scope: string | null
          updated_at: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          function_id?: string | null
          id?: string
          is_active?: boolean | null
          machine_id?: string | null
          project_id?: string | null
          rate: number
          scope?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          function_id?: string | null
          id?: string
          is_active?: boolean | null
          machine_id?: string | null
          project_id?: string | null
          rate?: number
          scope?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rate_cards_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rate_cards_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rate_cards_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rate_cards_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_emails: {
        Row: {
          body: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          subject: string | null
          template_name: string
          updated_at: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          subject?: string | null
          template_name: string
          updated_at?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          subject?: string | null
          template_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          active: boolean | null
          created_at: string | null
          email: string | null
          full_name: string | null
          functie: string | null
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
          user_id: string | null
          zzp: boolean | null
          zzp_company_name: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          functie?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
          user_id?: string | null
          zzp?: boolean | null
          zzp_company_name?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          functie?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
          user_id?: string | null
          zzp?: boolean | null
          zzp_company_name?: string | null
        }
        Relationships: []
      }
      timesheet_entries: {
        Row: {
          created_at: string | null
          function_id: string | null
          hours_decimal: number | null
          id: string
          notes: string | null
          overtime_hours: number | null
          regular_hours: number | null
          staff_id: string
          timesheet_id: string
          updated_at: string | null
          zzp: boolean | null
        }
        Insert: {
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          regular_hours?: number | null
          staff_id: string
          timesheet_id: string
          updated_at?: string | null
          zzp?: boolean | null
        }
        Update: {
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          regular_hours?: number | null
          staff_id?: string
          timesheet_id?: string
          updated_at?: string | null
          zzp?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "timesheet_entries_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "functions"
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
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          date: string
          foreman_id: string | null
          id: string
          location_id: string | null
          notes: string | null
          project_id: string | null
          status: string | null
          submitted_at: string | null
          updated_at: string | null
          week_number: number
          year: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          date: string
          foreman_id?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string | null
          week_number: number
          year: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          date?: string
          foreman_id?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string | null
          week_number?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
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
            foreignKeyName: "timesheets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_client_access: {
        Row: {
          can_approve: boolean | null
          can_reject: boolean | null
          can_view_history: boolean | null
          client_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          can_approve?: boolean | null
          can_reject?: boolean | null
          can_view_history?: boolean | null
          client_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          can_approve?: boolean | null
          can_reject?: boolean | null
          can_view_history?: boolean | null
          client_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_client_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_statements: {
        Row: {
          btw_amount: number | null
          created_at: string | null
          id: string
          location_id: string | null
          notes: string | null
          project_id: string | null
          status: string | null
          total_cost: number | null
          total_costs: number | null
          total_hours: number | null
          total_including_btw: number | null
          total_machine_costs: number | null
          total_overtime_costs: number | null
          total_staff_costs: number | null
          updated_at: string | null
          week_end: string | null
          week_number: number
          week_start: string | null
          year: number
        }
        Insert: {
          btw_amount?: number | null
          created_at?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          total_cost?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number: number
          week_start?: string | null
          year: number
        }
        Update: {
          btw_amount?: number | null
          created_at?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          total_cost?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          total_machine_costs?: number | null
          total_overtime_costs?: number | null
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number
          week_start?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_statements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_statements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_signatures: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown
          signature_data: string
          signed_at: string | null
          signed_by_email: string | null
          signed_by_name: string | null
          work_order_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: unknown
          signature_data: string
          signed_at?: string | null
          signed_by_email?: string | null
          signed_by_name?: string | null
          work_order_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown
          signature_data?: string
          signed_at?: string | null
          signed_by_email?: string | null
          signed_by_name?: string | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_signatures_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          approved_at: string | null
          approved_by_client_user_id: string | null
          btw_amount: number | null
          btw_percentage: number | null
          client_id: string | null
          created_at: string | null
          description: string | null
          expiry_date: string | null
          id: string
          invoice_number: string | null
          invoice_sent_at: string | null
          invoice_sent_to_email: string | null
          project_id: string | null
          rejected_at: string | null
          rejection_reason: string | null
          sent_at: string | null
          signature_metadata: Json | null
          signature_url: string | null
          status: string | null
          timesheet_id: string | null
          total_amount: number | null
          total_costs: number | null
          total_hours: number | null
          total_including_btw: number | null
          updated_at: string | null
          verification_code: string | null
          verification_code_expires_at: string | null
          weekly_statement_id: string | null
          work_order_number: string
        }
        Insert: {
          approved_at?: string | null
          approved_by_client_user_id?: string | null
          btw_amount?: number | null
          btw_percentage?: number | null
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          expiry_date?: string | null
          id?: string
          invoice_number?: string | null
          invoice_sent_at?: string | null
          invoice_sent_to_email?: string | null
          project_id?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sent_at?: string | null
          signature_metadata?: Json | null
          signature_url?: string | null
          status?: string | null
          timesheet_id?: string | null
          total_amount?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          updated_at?: string | null
          verification_code?: string | null
          verification_code_expires_at?: string | null
          weekly_statement_id?: string | null
          work_order_number: string
        }
        Update: {
          approved_at?: string | null
          approved_by_client_user_id?: string | null
          btw_amount?: number | null
          btw_percentage?: number | null
          client_id?: string | null
          created_at?: string | null
          description?: string | null
          expiry_date?: string | null
          id?: string
          invoice_number?: string | null
          invoice_sent_at?: string | null
          invoice_sent_to_email?: string | null
          project_id?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          sent_at?: string | null
          signature_metadata?: Json | null
          signature_url?: string | null
          status?: string | null
          timesheet_id?: string | null
          total_amount?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          updated_at?: string | null
          verification_code?: string | null
          verification_code_expires_at?: string | null
          weekly_statement_id?: string | null
          work_order_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_weekly_statement_id_fkey"
            columns: ["weekly_statement_id"]
            isOneToOne: false
            referencedRelation: "weekly_statements"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_saved_emails: {
        Row: {
          body: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          subject: string | null
          template_name: string | null
          updated_at: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          subject?: string | null
          template_name?: string | null
          updated_at?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          subject?: string | null
          template_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_access_schema: { Args: { p_schema_name: string }; Returns: boolean }
      current_user_has_role: { Args: { role_name: string }; Returns: boolean }
      get_user_portals: {
        Args: { p_user_id: string }
        Returns: {
          display_name: string
          icon: string
          portal: string
          route: string
        }[]
      }
      has_any_role: {
        Args: { roles: string[]; user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: { role_name: string; user_id: string }
        Returns: boolean
      }
      is_client_for: { Args: { p_client_id: string }; Returns: boolean }
    }
    Enums: {
      user_role: "ADMIN" | "OFFICE" | "FOREMAN" | "CLIENT"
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
  public: {
    Enums: {
      user_role: ["ADMIN", "OFFICE", "FOREMAN", "CLIENT"],
    },
  },
} as const
