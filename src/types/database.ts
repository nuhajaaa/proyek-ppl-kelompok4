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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          avatar_url: string
          created_at: string
          display_name: string
          email: string
          role_title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          email: string
          role_title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string
          created_at?: string
          display_name?: string
          email?: string
          role_title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          is_published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          is_published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          brand_name: string
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          project_details: string
          service_label: string
          service_needed: string
          source_page: string
          status: string
          updated_at: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          brand_name?: string
          created_at?: string
          email: string
          first_name: string
          id?: string
          last_name?: string
          project_details?: string
          service_label?: string
          service_needed?: string
          source_page?: string
          status?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          brand_name?: string
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          project_details?: string
          service_label?: string
          service_needed?: string
          source_page?: string
          status?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          brand_name: string | null
          brief_notes: string | null
          created_at: string | null
          customer_name: string
          customer_phone: string
          deadline: string | null
          discount: number | null
          dp_amount: number
          drive_link: string
          id: string
          items: NonNullable<Json>
          order_code: string | null
          reference_link: string | null
          service_summary: string
          status: string | null
          status_label: string | null
          subtotal: number | null
          total: number | null
          updated_at: string
          whatsapp_message: string
          workflow_stage: string
        }
        ComputedFields: never
        Insert: {
          brand_name?: string | null
          brief_notes?: string | null
          created_at?: string | null
          customer_name: string
          customer_phone: string
          deadline?: string | null
          discount?: number | null
          dp_amount?: number
          drive_link?: string
          id: string
          items?: NonNullable<Json>
          order_code?: string | null
          reference_link?: string | null
          service_summary?: string
          status?: string | null
          status_label?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string
          whatsapp_message?: string
          workflow_stage?: string
        }
        Update: {
          brand_name?: string | null
          brief_notes?: string | null
          created_at?: string | null
          customer_name?: string
          customer_phone?: string
          deadline?: string | null
          discount?: number | null
          dp_amount?: number
          drive_link?: string
          id?: string
          items?: NonNullable<Json>
          order_code?: string | null
          reference_link?: string | null
          service_summary?: string
          status?: string | null
          status_label?: string | null
          subtotal?: number | null
          total?: number | null
          updated_at?: string
          whatsapp_message?: string
          workflow_stage?: string
        }
        Relationships: []
      }
      portfolio: {
        Row: {
          badge: string | null
          category: string
          category_slug: string
          client: string | null
          created_at: string | null
          description: string
          gradient: string | null
          id: string
          is_featured_home: boolean
          is_published: boolean
          media_url: string | null
          metric_1_label: string
          metric_1_value: string
          metric_2_label: string
          metric_2_value: string
          sort_order: number | null
          title: string
          updated_at: string
          year: string | null
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          category: string
          category_slug?: string
          client?: string | null
          created_at?: string | null
          description?: string
          gradient?: string | null
          id: string
          is_featured_home?: boolean
          is_published?: boolean
          media_url?: string | null
          metric_1_label?: string
          metric_1_value?: string
          metric_2_label?: string
          metric_2_value?: string
          sort_order?: number | null
          title: string
          updated_at?: string
          year?: string | null
        }
        Update: {
          badge?: string | null
          category?: string
          category_slug?: string
          client?: string | null
          created_at?: string | null
          description?: string
          gradient?: string | null
          id?: string
          is_featured_home?: boolean
          is_published?: boolean
          media_url?: string | null
          metric_1_label?: string
          metric_1_value?: string
          metric_2_label?: string
          metric_2_value?: string
          sort_order?: number | null
          title?: string
          updated_at?: string
          year?: string | null
        }
        Relationships: []
      }
      public_studio_stats: {
        Row: {
          completed_orders_count: number
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_orders_count?: number
          id: string
          updated_at?: string
        }
        Update: {
          completed_orders_count?: number
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          category: string
          category_label: string
          created_at: string | null
          cta_label: string
          estimate: string | null
          features: NonNullable<Json>
          gradient: string | null
          icon: string | null
          id: string
          is_active: boolean
          is_discount_highlight: boolean
          is_popular: boolean
          media_url: string | null
          original_price: number | null
          package: string | null
          price: number
          price_label: string | null
          promo_badge: string
          service_type: string
          short_desc: string | null
          sort_order: number | null
          subtitle: string
          title: string
          unit_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          category_label?: string
          created_at?: string | null
          cta_label?: string
          estimate?: string | null
          features?: NonNullable<Json>
          gradient?: string | null
          icon?: string | null
          id: string
          is_active?: boolean
          is_discount_highlight?: boolean
          is_popular?: boolean
          media_url?: string | null
          original_price?: number | null
          package?: string | null
          price?: number
          price_label?: string | null
          promo_badge?: string
          service_type?: string
          short_desc?: string | null
          sort_order?: number | null
          subtitle?: string
          title: string
          unit_label?: string
          updated_at?: string
        }
        Update: {
          category?: string
          category_label?: string
          created_at?: string | null
          cta_label?: string
          estimate?: string | null
          features?: NonNullable<Json>
          gradient?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          is_discount_highlight?: boolean
          is_popular?: boolean
          media_url?: string | null
          original_price?: number | null
          package?: string | null
          price?: number
          price_label?: string | null
          promo_badge?: string
          service_type?: string
          short_desc?: string | null
          sort_order?: number | null
          subtitle?: string
          title?: string
          unit_label?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          data: NonNullable<Json>
          id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id: string
          updated_at?: string | null
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar_url: string
          company: string
          created_at: string | null
          id: string
          is_published: boolean
          name: string
          quote: string
          rating: number | null
          role: string | null
          sort_order: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string
          company?: string
          created_at?: string | null
          id: string
          is_published?: boolean
          name: string
          quote: string
          rating?: number | null
          role?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string
          company?: string
          created_at?: string | null
          id?: string
          is_published?: boolean
          name?: string
          quote?: string
          rating?: number | null
          role?: string | null
          sort_order?: number | null
          updated_at?: string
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
