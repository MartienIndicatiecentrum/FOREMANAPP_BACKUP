Connecting to db 5432
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
          address: string | null
          billing_email: string | null
          contact_phone: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          kvk: string | null
          name: string
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          billing_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          kvk?: string | null
          name: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          billing_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          kvk?: string | null
          name?: string
          updated_at?: string | null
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
          name: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      locations: {
        Row: {
          address: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          project_id: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          project_id?: string | null
          updated_at?: string | null
        }
        Update: {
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
      rates: {
        Row: {
          created_at: string | null
          effective_date: string | null
          function_id: string | null
          hourly_rate: number
          id: string
          is_active: boolean | null
          staff_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          effective_date?: string | null
          function_id?: string | null
          hourly_rate: number
          id?: string
          is_active?: boolean | null
          staff_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          effective_date?: string | null
          function_id?: string | null
          hourly_rate?: number
          id?: string
          is_active?: boolean | null
          staff_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rates_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "functions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rates_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          created_at: string | null
          email: string | null
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
          user_id: string | null
          zzp: boolean | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
          user_id?: string | null
          zzp?: boolean | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
          user_id?: string | null
          zzp?: boolean | null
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
          staff_id: string | null
          timesheet_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          regular_hours?: number | null
          staff_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          function_id?: string | null
          hours_decimal?: number | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          regular_hours?: number | null
          staff_id?: string | null
          timesheet_id?: string | null
          updated_at?: string | null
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
          date: string | null
          foreman_id: string | null
          id: string
          location_id: string | null
          notes: string | null
          project_id: string | null
          status: string | null
          submitted_at: string | null
          updated_at: string | null
          week_number: number | null
          year: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          date?: string | null
          foreman_id?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string | null
          week_number?: number | null
          year?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          date?: string | null
          foreman_id?: string | null
          id?: string
          location_id?: string | null
          notes?: string | null
          project_id?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string | null
          week_number?: number | null
          year?: number | null
        }
        Relationships: [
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
      weekly_statements: {
        Row: {
          approved_at: string | null
          btw_amount: number | null
          btw_percentage: number | null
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
          total_staff_costs: number | null
          updated_at: string | null
          week_end: string | null
          week_number: number | null
          week_start: string | null
          year: number | null
        }
        Insert: {
          approved_at?: string | null
          btw_amount?: number | null
          btw_percentage?: number | null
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
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
        }
        Update: {
          approved_at?: string | null
          btw_amount?: number | null
          btw_percentage?: number | null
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
          total_staff_costs?: number | null
          updated_at?: string | null
          week_end?: string | null
          week_number?: number | null
          week_start?: string | null
          year?: number | null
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
      work_orders: {
        Row: {
          approved_at: string | null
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
          sent_at: string | null
          status: string | null
          timesheet_id: string | null
          total_amount: number | null
          total_costs: number | null
          total_hours: number | null
          total_including_btw: number | null
          updated_at: string | null
          verification_code: string | null
          weekly_statement_id: string | null
          work_order_number: string
        }
        Insert: {
          approved_at?: string | null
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
          sent_at?: string | null
          status?: string | null
          timesheet_id?: string | null
          total_amount?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          updated_at?: string | null
          verification_code?: string | null
          weekly_statement_id?: string | null
          work_order_number: string
        }
        Update: {
          approved_at?: string | null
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
          sent_at?: string | null
          status?: string | null
          timesheet_id?: string | null
          total_amount?: number | null
          total_costs?: number | null
          total_hours?: number | null
          total_including_btw?: number | null
          updated_at?: string | null
          verification_code?: string | null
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
      [_ in never]: never
    }
    Functions: {
      generate_work_order_number: { Args: never; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

