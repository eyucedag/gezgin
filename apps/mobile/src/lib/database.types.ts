/**
 * Database types.
 *
 * HAND-WRITTEN to mirror supabase/migrations/* until the Supabase project is linked.
 * Once linked, regenerate and overwrite with:
 *   npx supabase gen types typescript --project-id <ref> > apps/mobile/src/lib/database.types.ts
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type AppRole = 'traveler' | 'verified_traveler' | 'moderator' | 'admin' | 'business_owner';
type TravelStyle =
  | 'tent'
  | 'caravan'
  | 'bicycle'
  | 'motorcycle'
  | 'car'
  | 'walking'
  | 'public_transport'
  | 'hitchhiking'
  | 'mixed';
type ConsentType = 'terms' | 'privacy_notice' | 'location' | 'cross_border_transfer' | 'marketing';
type ProfileVisibility = 'public' | 'members' | 'private';
type MessagingPolicy = 'everyone' | 'verified_only' | 'nobody';

export type Database = {
  __InternalSupabase: { PostgrestVersion: '13' };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          bio: string;
          avatar_path: string | null;
          languages: string[];
          travel_styles: TravelStyle[];
          interests: string[];
          visibility: ProfileVisibility;
          messaging_policy: MessagingPolicy;
          stats_visibility: Json;
          trust_score: number;
          is_verified: boolean;
          locale: string;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name: string;
          bio?: string;
          avatar_path?: string | null;
          languages?: string[];
          travel_styles: TravelStyle[];
          interests?: string[];
          locale?: string;
        };
        Update: {
          display_name?: string;
          bio?: string;
          avatar_path?: string | null;
          languages?: string[];
          travel_styles?: TravelStyle[];
          interests?: string[];
          visibility?: ProfileVisibility;
          messaging_policy?: MessagingPolicy;
          stats_visibility?: Json;
          locale?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: { user_id: string; role: AppRole; granted_by: string | null; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      consents: {
        Row: {
          id: number;
          user_id: string;
          consent_type: ConsentType;
          version: string;
          granted_at: string;
          revoked_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      moderation_logs: {
        Row: {
          id: number;
          actor_id: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          from_status: string | null;
          to_status: string | null;
          reason_code: string | null;
          note: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_username_available: { Args: { candidate: string }; Returns: boolean };
      assign_role: { Args: { target_user: string; new_role: AppRole }; Returns: undefined };
      revoke_role: { Args: { target_user: string; old_role: AppRole }; Returns: undefined };
      record_consent: { Args: { kind: ConsentType; doc_version: string }; Returns: undefined };
      revoke_consent: { Args: { kind: ConsentType }; Returns: undefined };
    };
    Enums: {
      app_role: AppRole;
      travel_style: TravelStyle;
      consent_type: ConsentType;
      profile_visibility: ProfileVisibility;
      messaging_policy: MessagingPolicy;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
