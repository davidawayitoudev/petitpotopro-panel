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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      admin_contact_settings: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          updated_by: string | null
          whatsapp_number: string
        }
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          whatsapp_number?: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          whatsapp_number?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          admin_user_id: string
          created_at: string
          details: Json | null
          id: string
        }
        Insert: {
          action: string
          admin_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
        }
        Update: {
          action?: string
          admin_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
        }
        Relationships: []
      }
      auth_rate_limits: {
        Row: {
          attempt_type: string
          attempts: number | null
          blocked_until: string | null
          created_at: string | null
          id: string
          identifier: string
          last_attempt: string | null
        }
        Insert: {
          attempt_type: string
          attempts?: number | null
          blocked_until?: string | null
          created_at?: string | null
          id?: string
          identifier: string
          last_attempt?: string | null
        }
        Update: {
          attempt_type?: string
          attempts?: number | null
          blocked_until?: string | null
          created_at?: string | null
          id?: string
          identifier?: string
          last_attempt?: string | null
        }
        Relationships: []
      }
      bet_selections: {
        Row: {
          coupon_id: string
          created_at: string
          id: string
          match_id: string | null
          odds: number
          prediction: string
          status: string
        }
        Insert: {
          coupon_id: string
          created_at?: string
          id?: string
          match_id?: string | null
          odds: number
          prediction: string
          status?: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          id?: string
          match_id?: string | null
          odds?: number
          prediction?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bet_selections_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupon"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bet_selections_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupon_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      bets: {
        Row: {
          amount: number
          auto_validated: boolean | null
          created_at: string
          id: string
          match_id: string
          odds: number
          prediction: string
          result: string | null
          user_id: string
          validated_at: string | null
        }
        Insert: {
          amount: number
          auto_validated?: boolean | null
          created_at?: string
          id?: string
          match_id: string
          odds: number
          prediction: string
          result?: string | null
          user_id: string
          validated_at?: string | null
        }
        Update: {
          amount?: number
          auto_validated?: boolean | null
          created_at?: string
          id?: string
          match_id?: string
          odds?: number
          prediction?: string
          result?: string | null
          user_id?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      combo_bet_lines: {
        Row: {
          combo_bet_id: string
          created_at: string
          id: string
          match_id: string
          odds: number
          prediction: string
          result: string
        }
        Insert: {
          combo_bet_id: string
          created_at?: string
          id?: string
          match_id: string
          odds: number
          prediction: string
          result?: string
        }
        Update: {
          combo_bet_id?: string
          created_at?: string
          id?: string
          match_id?: string
          odds?: number
          prediction?: string
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "combo_bet_lines_combo_bet_id_fkey"
            columns: ["combo_bet_id"]
            isOneToOne: false
            referencedRelation: "combo_bets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "combo_bet_lines_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      combo_bets: {
        Row: {
          amount: number
          created_at: string
          id: string
          potential_win: number
          status: string
          total_odds: number
          user_id: string
          validated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          potential_win: number
          status?: string
          total_odds: number
          user_id: string
          validated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          potential_win?: number
          status?: string
          total_odds?: number
          user_id?: string
          validated_at?: string | null
        }
        Relationships: []
      }
      coupon: {
        Row: {
          amount: number
          created_at: string
          id: string
          settled_at: string | null
          status: string
          total_odds: number
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          settled_at?: string | null
          status?: string
          total_odds: number
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          settled_at?: string | null
          status?: string
          total_odds?: number
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      favorite_matches: {
        Row: {
          created_at: string
          id: string
          match_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          user_id?: string
        }
        Relationships: []
      }
      informations: {
        Row: {
          content: string | null
          created_at: string
          id: string
          image_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      match_events: {
        Row: {
          created_at: string | null
          details: Json | null
          id: string
          match_id: string
          minute: number | null
          player_id: string | null
          team_id: string
          type: string
        }
        Insert: {
          created_at?: string | null
          details?: Json | null
          id?: string
          match_id: string
          minute?: number | null
          player_id?: string | null
          team_id: string
          type: string
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          id?: string
          match_id?: string
          minute?: number | null
          player_id?: string | null
          team_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      match_votes: {
        Row: {
          created_at: string | null
          id: string
          match_id: string
          player_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          match_id: string
          player_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          match_id?: string
          player_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_votes_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_votes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          away_penaltykick: number | null
          away_score: number | null
          away_team: string
          away_team_id: string | null
          created_at: string
          home_penaltykick: number | null
          home_score: number | null
          home_team: string
          home_team_id: string | null
          id: string
          ispenaltykick: boolean | null
          league_name: string | null
          minute: number | null
          odds_away: number | null
          odds_draw: number | null
          odds_home: number | null
          start_time: string
          status: string
        }
        Insert: {
          away_penaltykick?: number | null
          away_score?: number | null
          away_team: string
          away_team_id?: string | null
          created_at?: string
          home_penaltykick?: number | null
          home_score?: number | null
          home_team: string
          home_team_id?: string | null
          id?: string
          ispenaltykick?: boolean | null
          league_name?: string | null
          minute?: number | null
          odds_away?: number | null
          odds_draw?: number | null
          odds_home?: number | null
          start_time: string
          status?: string
        }
        Update: {
          away_penaltykick?: number | null
          away_score?: number | null
          away_team?: string
          away_team_id?: string | null
          created_at?: string
          home_penaltykick?: number | null
          home_score?: number | null
          home_team?: string
          home_team_id?: string | null
          id?: string
          ispenaltykick?: boolean | null
          league_name?: string | null
          minute?: number | null
          odds_away?: number | null
          odds_draw?: number | null
          odds_home?: number | null
          start_time?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          match_id: string | null
          message: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          match_id?: string | null
          message: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          match_id?: string | null
          message?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      phone_otps: {
        Row: {
          attempts: number
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          phone_number: string
          updated_at: string
          verified: boolean
        }
        Insert: {
          attempts?: number
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          phone_number: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          attempts?: number
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          phone_number?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: []
      }
      players: {
        Row: {
          created_at: string | null
          first_name: string
          id: string
          jersey_number: number | null
          last_name: string | null
          position: string | null
          team_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          first_name: string
          id?: string
          jersey_number?: number | null
          last_name?: string | null
          position?: string | null
          team_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          first_name?: string
          id?: string
          jersey_number?: number | null
          last_name?: string | null
          position?: string | null
          team_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string
          age: number
          created_at: string
          first_name: string
          id: string
          last_name: string
          phone_number: string
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          address: string
          age: number
          created_at?: string
          first_name: string
          id?: string
          last_name: string
          phone_number: string
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          address?: string
          age?: number
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          phone_number?: string
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      teams: {
        Row: {
          coach_name: string | null
          created_at: string
          id: string
          logo_url: string | null
          name: string
          updated_at: string
        }
        Insert: {
          coach_name?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          coach_name?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          match_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          match_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          match_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          created_at: string
          failed_login_attempts: number
          id: string
          is_admin: boolean
          is_locked: boolean
          last_login_at: string | null
          lock_reason: string | null
          locked_at: string | null
          locked_by: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          failed_login_attempts?: number
          id?: string
          is_admin?: boolean
          is_locked?: boolean
          last_login_at?: string | null
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          failed_login_attempts?: number
          id?: string
          is_admin?: boolean
          is_locked?: boolean
          last_login_at?: string | null
          lock_reason?: string | null
          locked_at?: string | null
          locked_by?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          id: string
          updated_at: string
        }
        Insert: {
          balance?: number
          id: string
          updated_at?: string
        }
        Update: {
          balance?: number
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      coupon_summary: {
        Row: {
          amount: number | null
          created_at: string | null
          id: string | null
          lost_selections: number | null
          pending_selections: number | null
          potential_payout: number | null
          selections_count: number | null
          settled_at: string | null
          status: string | null
          total_odds: number | null
          type: string | null
          user_id: string | null
          won_selections: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_wallet_funds: {
        Args: { p_amount: number; p_type?: string }
        Returns: Json
      }
      admin_delete_user: {
        Args: { p_user_id: string }
        Returns: Json
      }
      admin_reset_user_password: {
        Args: { p_email: string }
        Returns: Json
      }
      calculate_coupon_total_odds: {
        Args: { coupon_uuid: string }
        Returns: number
      }
      check_rate_limit: {
        Args: {
          p_attempt_type: string
          p_identifier: string
          p_max_attempts?: number
          p_window_minutes?: number
        }
        Returns: Json
      }
      create_missing_profiles: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      create_notification: {
        Args: {
          p_match_id?: string
          p_message: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      create_profile_for_user: {
        Args: { p_user_id: string }
        Returns: Json
      }
      find_user_for_login: {
        Args: { p_phone_number: string }
        Returns: {
          auth_user_id: string
          email: string
          phone_number: string
        }[]
      }
      get_all_users_with_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          age: number
          auth_user_id: string
          confirmed_at: string
          created_at: string
          email: string
          failed_login_attempts: number
          first_name: string
          is_admin: boolean
          is_locked: boolean
          last_login_at: string
          last_name: string
          last_sign_in_at: string
          lock_reason: string
          locked_at: string
          locked_by: string
          phone: string
          phone_number: string
          profile_created_at: string
          profile_id: string
          username: string
        }[]
      }
      get_betting_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_combo_platform_financial_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_platform_financial_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_users_financial_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          combo_lost_bets_count: number
          combo_net_profit_loss: number
          combo_pending_bets_amount: number
          combo_pending_bets_count: number
          combo_total_bet_amount: number
          combo_total_bets_count: number
          combo_total_losses: number
          combo_total_winnings: number
          combo_won_bets_count: number
          current_balance: number
          email: string
          first_name: string
          last_activity: string
          last_name: string
          lost_bets_count: number
          net_profit_loss: number
          pending_bets_amount: number
          pending_bets_count: number
          phone_number: string
          registration_date: string
          total_bet_amount: number
          total_bets_count: number
          total_deposited: number
          total_losses: number
          total_winnings: number
          user_id: string
          won_bets_count: number
        }[]
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      log_admin_action: {
        Args: { action_text: string; details_json?: Json }
        Returns: undefined
      }
      place_bet: {
        Args: {
          p_amount: number
          p_match_id: string
          p_odds: number
          p_prediction: string
        }
        Returns: Json
      }
      place_combo_bet: {
        Args: { p_amount: number; p_selections: Json }
        Returns: Json
      }
      toggle_user_lock: {
        Args: { p_is_locked: boolean; p_reason?: string; p_user_id: string }
        Returns: undefined
      }
      update_coupon_status: {
        Args: { coupon_uuid: string }
        Returns: undefined
      }
      validate_combo_bet_results: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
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
  public: {
    Enums: {},
  },
} as const
