export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "owner" | "customer";
export type CutoffType = "previous_day_time" | "hours_before";
export type PlanType = "pay_per_meal" | "weekly" | "monthly";
export type MembershipStatus = "pending" | "approved" | "rejected" | "paused" | "left";
export type MealStatus = "expected" | "skipped" | "eaten" | "no_show";
export type MealSource = "customer" | "owner" | "system";
export type LedgerEntryType = "charge" | "payment" | "credit" | "adjustment";
export type PaymentMethod = "cash" | "upi" | "system" | "other";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          active_role: UserRole;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          active_role?: UserRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          active_role?: UserRole;
          created_at?: string;
        };
      };
      messes: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          slug: string;
          join_code: string;
          address: string;
          phone: string;
          upi_id: string | null;
          upi_qr_url: string | null;
          timezone: string;
          walk_in_mode: boolean;
          allow_pause: boolean;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          slug: string;
          join_code: string;
          address: string;
          phone: string;
          upi_id?: string | null;
          upi_qr_url?: string | null;
          timezone?: string;
          walk_in_mode?: boolean;
          allow_pause?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          slug?: string;
          join_code?: string;
          address?: string;
          phone?: string;
          upi_id?: string | null;
          upi_qr_url?: string | null;
          timezone?: string;
          walk_in_mode?: boolean;
          allow_pause?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
      };
      mess_open_days: {
        Row: {
          mess_id: string;
          weekday: number;
          is_open: boolean;
        };
        Insert: {
          mess_id: string;
          weekday: number;
          is_open: boolean;
        };
        Update: {
          mess_id?: string;
          weekday?: number;
          is_open?: boolean;
        };
      };
      meal_slots: {
        Row: {
          id: string;
          mess_id: string;
          name: string;
          start_time: string;
          end_time: string;
          cutoff_type: CutoffType;
          cutoff_time: string | null;
          cutoff_hours: number | null;
          open_weekdays: number[];
          sort_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          mess_id: string;
          name: string;
          start_time: string;
          end_time: string;
          cutoff_type: CutoffType;
          cutoff_time?: string | null;
          cutoff_hours?: number | null;
          open_weekdays?: number[];
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          mess_id?: string;
          name?: string;
          start_time?: string;
          end_time?: string;
          cutoff_type?: CutoffType;
          cutoff_time?: string | null;
          cutoff_hours?: number | null;
          open_weekdays?: number[];
          sort_order?: number;
          is_active?: boolean;
        };
      };
      portion_types: {
        Row: {
          id: string;
          mess_id: string;
          slot_id: string;
          name: string;
          price_paise: number;
          is_default: boolean;
          is_custom: boolean;
        };
        Insert: {
          id?: string;
          mess_id: string;
          slot_id: string;
          name: string;
          price_paise: number;
          is_default?: boolean;
          is_custom?: boolean;
        };
        Update: {
          id?: string;
          mess_id?: string;
          slot_id?: string;
          name?: string;
          price_paise?: number;
          is_default?: boolean;
          is_custom?: boolean;
        };
      };
      plans: {
        Row: {
          id: string;
          mess_id: string;
          type: PlanType;
          name: string;
          price_paise: number | null;
          billing_rule: Json;
          skip_credit_enabled: boolean;
          skip_credit_rule: Json;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          mess_id: string;
          type: PlanType;
          name: string;
          price_paise?: number | null;
          billing_rule?: Json;
          skip_credit_enabled?: boolean;
          skip_credit_rule?: Json;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          mess_id?: string;
          type?: PlanType;
          name?: string;
          price_paise?: number | null;
          billing_rule?: Json;
          skip_credit_enabled?: boolean;
          skip_credit_rule?: Json;
          is_active?: boolean;
        };
      };
      memberships: {
        Row: {
          id: string;
          mess_id: string;
          customer_id: string;
          status: MembershipStatus;
          plan_id: string | null;
          default_portions: Json;
          join_note: string | null;
          reject_reason: string | null;
          joined_at: string;
          approved_at: string | null;
        };
        Insert: {
          id?: string;
          mess_id: string;
          customer_id: string;
          status?: MembershipStatus;
          plan_id?: string | null;
          default_portions?: Json;
          join_note?: string | null;
          reject_reason?: string | null;
          joined_at?: string;
          approved_at?: string | null;
        };
        Update: {
          id?: string;
          mess_id?: string;
          customer_id?: string;
          status?: MembershipStatus;
          plan_id?: string | null;
          default_portions?: Json;
          join_note?: string | null;
          reject_reason?: string | null;
          joined_at?: string;
          approved_at?: string | null;
        };
      };
      menus: {
        Row: {
          id: string;
          mess_id: string;
          date: string;
          slot_id: string;
          items: string[];
          is_special: boolean;
          special_label: string | null;
          special_price_paise: number | null;
          note: string | null;
          is_published: boolean;
          enabled_custom_portion_ids: string[];
        };
        Insert: {
          id?: string;
          mess_id: string;
          date: string;
          slot_id: string;
          items: string[];
          is_special?: boolean;
          special_label?: string | null;
          special_price_paise?: number | null;
          note?: string | null;
          is_published?: boolean;
          enabled_custom_portion_ids?: string[];
        };
        Update: {
          id?: string;
          mess_id?: string;
          date?: string;
          slot_id?: string;
          items?: string[];
          is_special?: boolean;
          special_label?: string | null;
          special_price_paise?: number | null;
          note?: string | null;
          is_published?: boolean;
          enabled_custom_portion_ids?: string[];
        };
      };
      meal_entries: {
        Row: {
          id: string;
          mess_id: string;
          membership_id: string | null;
          guest_name: string | null;
          date: string;
          slot_id: string;
          status: MealStatus;
          portion_type_id: string | null;
          is_special_opt_in: boolean;
          price_paise_snapshot: number;
          source: MealSource;
          override_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          mess_id: string;
          membership_id?: string | null;
          guest_name?: string | null;
          date: string;
          slot_id: string;
          status: MealStatus;
          portion_type_id?: string | null;
          is_special_opt_in?: boolean;
          price_paise_snapshot: number;
          source?: MealSource;
          override_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          mess_id?: string;
          membership_id?: string | null;
          guest_name?: string | null;
          date?: string;
          slot_id?: string;
          status?: MealStatus;
          portion_type_id?: string | null;
          is_special_opt_in?: boolean;
          price_paise_snapshot?: number;
          source?: MealSource;
          override_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      holidays: {
        Row: {
          id: string;
          mess_id: string;
          date: string;
          slot_id: string | null;
          reason: string;
        };
        Insert: {
          id?: string;
          mess_id: string;
          date: string;
          slot_id?: string | null;
          reason: string;
        };
        Update: {
          id?: string;
          mess_id?: string;
          date?: string;
          slot_id?: string | null;
          reason?: string;
        };
      };
      pauses: {
        Row: {
          id: string;
          membership_id: string;
          from_date: string;
          to_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          membership_id: string;
          from_date: string;
          to_date: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          membership_id?: string;
          from_date?: string;
          to_date?: string;
          created_at?: string;
        };
      };
      ledger_entries: {
        Row: {
          id: string;
          mess_id: string;
          membership_id: string;
          type: LedgerEntryType;
          amount_paise: number;
          date: string;
          note: string | null;
          method: PaymentMethod;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          mess_id: string;
          membership_id: string;
          type: LedgerEntryType;
          amount_paise: number;
          date: string;
          note?: string | null;
          method: PaymentMethod;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          mess_id?: string;
          membership_id?: string;
          type?: LedgerEntryType;
          amount_paise?: number;
          date?: string;
          note?: string | null;
          method?: PaymentMethod;
          created_by?: string;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          mess_id: string | null;
          type: string;
          title: string;
          body: string;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mess_id?: string | null;
          type: string;
          title: string;
          body: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          mess_id?: string | null;
          type?: string;
          title?: string;
          body?: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
      };
      support_tickets: {
        Row: {
          id: string;
          ticket_code: string;
          user_id: string | null;
          full_name: string;
          contact_email: string;
          phone: string | null;
          role: "student" | "owner" | "visitor" | null;
          mess_code: string | null;
          category: "login_otp" | "billing_khata" | "data_deletion" | "bug_report" | "other" | null;
          subject: string;
          message: string;
          status: "open" | "in_progress" | "resolved";
          created_at: string;
        };
        Insert: {
          id?: string;
          ticket_code: string;
          user_id?: string | null;
          full_name: string;
          contact_email: string;
          phone?: string | null;
          role?: "student" | "owner" | "visitor" | null;
          mess_code?: string | null;
          category?: "login_otp" | "billing_khata" | "data_deletion" | "bug_report" | "other" | null;
          subject: string;
          message: string;
          status?: "open" | "in_progress" | "resolved";
          created_at?: string;
        };
        Update: {
          id?: string;
          ticket_code?: string;
          user_id?: string | null;
          full_name?: string;
          contact_email?: string;
          phone?: string | null;
          role?: "student" | "owner" | "visitor" | null;
          mess_code?: string | null;
          category?: "login_otp" | "billing_khata" | "data_deletion" | "bug_report" | "other" | null;
          subject?: string;
          message?: string;
          status?: "open" | "in_progress" | "resolved";
          created_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
