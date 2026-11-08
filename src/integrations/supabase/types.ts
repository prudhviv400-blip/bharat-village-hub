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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      products: {
        Row: {
          category: string
          contact: string
          created_at: string
          description: string
          id: string
          is_sold: boolean
          name: string
          photo_url: string | null
          price: number
          quantity: string
          unit: string
          updated_at: string
          user_id: string
          village: string
        }
        Insert: {
          category: string
          contact?: string
          created_at?: string
          description?: string
          id?: string
          is_sold?: boolean
          name: string
          photo_url?: string | null
          price?: number
          quantity?: string
          unit?: string
          updated_at?: string
          user_id: string
          village?: string
        }
        Update: {
          category?: string
          contact?: string
          created_at?: string
          description?: string
          id?: string
          is_sold?: boolean
          name?: string
          photo_url?: string | null
          price?: number
          quantity?: string
          unit?: string
          updated_at?: string
          user_id?: string
          village?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          district: string
          full_name: string
          id: string
          phone: string
          preferred_language: string
          state: string
          updated_at: string
          village: string
        }
        Insert: {
          created_at?: string
          district?: string
          full_name?: string
          id: string
          phone?: string
          preferred_language?: string
          state?: string
          updated_at?: string
          village?: string
        }
        Update: {
          created_at?: string
          district?: string
          full_name?: string
          id?: string
          phone?: string
          preferred_language?: string
          state?: string
          updated_at?: string
          village?: string
        }
        Relationships: []
      }
      schemes: {
        Row: {
          benefits: string
          category: string
          created_at: string
          description: string
          eligibility_notes: string
          eligibility_states: string[]
          eligible_categories: string[]
          eligible_occupations: string[]
          how_to_apply: string[]
          id: string
          max_land_acres: number | null
          name: string
          official_url: string
          short_name: string
        }
        Insert: {
          benefits?: string
          category: string
          created_at?: string
          description: string
          eligibility_notes?: string
          eligibility_states?: string[]
          eligible_categories?: string[]
          eligible_occupations?: string[]
          how_to_apply?: string[]
          id?: string
          max_land_acres?: number | null
          name: string
          official_url?: string
          short_name?: string
        }
        Update: {
          benefits?: string
          category?: string
          created_at?: string
          description?: string
          eligibility_notes?: string
          eligibility_states?: string[]
          eligible_categories?: string[]
          eligible_occupations?: string[]
          how_to_apply?: string[]
          id?: string
          max_land_acres?: number | null
          name?: string
          official_url?: string
          short_name?: string
        }
        Relationships: []
      }
      ui_translations: {
        Row: {
          cache_key: string
          created_at: string
          id: string
          language: string
          strings: Json
        }
        Insert: {
          cache_key: string
          created_at?: string
          id?: string
          language: string
          strings?: Json
        }
        Update: {
          cache_key?: string
          created_at?: string
          id?: string
          language?: string
          strings?: Json
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
