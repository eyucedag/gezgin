// GENERATED from the Supabase project — do not edit by hand.
// Regenerate: bash supabase/scripts/gen-types.sh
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
      admin_areas: {
        Row: {
          code: string
          country_code: string
          geom: unknown
          level: number
          name_tr: string
        }
        ComputedFields: never
        Insert: {
          code: string
          country_code: string
          geom: unknown
          level: number
          name_tr: string
        }
        Update: {
          code?: string
          country_code?: string
          geom?: unknown
          level?: number
          name_tr?: string
        }
        Relationships: []
      }
      admin_districts: {
        Row: {
          geom: unknown
          name_tr: string
          osm_id: number
        }
        ComputedFields: never
        Insert: {
          geom: unknown
          name_tr: string
          osm_id: number
        }
        Update: {
          geom?: unknown
          name_tr?: string
          osm_id?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      area_alerts: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          lat: number | null
          lng: number | null
          province_codes: string[] | null
          radius_km: number | null
          severity: Database["public"]["Enums"]["alert_severity"]
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          lat?: number | null
          lng?: number | null
          province_codes?: string[] | null
          radius_km?: number | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          starts_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          province_codes?: string[] | null
          radius_km?: number | null
          severity?: Database["public"]["Enums"]["alert_severity"]
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      attribute_definitions: {
        Row: {
          categories: string[]
          key: string
          max_length: number | null
          official_only_values: string[] | null
          options: string[] | null
          sort: number
          subcategories: string[]
          type: Database["public"]["Enums"]["attribute_type"]
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          key: string
          max_length?: number | null
          official_only_values?: string[] | null
          options?: string[] | null
          sort: number
          subcategories?: string[]
          type: Database["public"]["Enums"]["attribute_type"]
        }
        Update: {
          categories?: string[]
          key?: string
          max_length?: number | null
          official_only_values?: string[] | null
          options?: string[] | null
          sort?: number
          subcategories?: string[]
          type?: Database["public"]["Enums"]["attribute_type"]
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          created_at: string
          icon: string
          release_phase: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active: boolean
          created_at?: string
          icon: string
          release_phase: string
          slug: string
          sort: number
        }
        Update: {
          active?: boolean
          created_at?: string
          icon?: string
          release_phase?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      client_errors: {
        Row: {
          app_version: string | null
          created_at: string
          device_model: string | null
          fatal: boolean
          id: number
          message: string
          os_version: string | null
          platform: string | null
          screen: string | null
          source: string
          stack: string | null
          update_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          device_model?: string | null
          fatal?: boolean
          id?: never
          message: string
          os_version?: string | null
          platform?: string | null
          screen?: string | null
          source: string
          stack?: string | null
          update_id?: string | null
        }
        Update: {
          app_version?: string | null
          created_at?: string
          device_model?: string | null
          fatal?: boolean
          id?: never
          message?: string
          os_version?: string | null
          platform?: string | null
          screen?: string | null
          source?: string
          stack?: string | null
          update_id?: string | null
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          consent_type: Database["public"]["Enums"]["consent_type"]
          granted_at: string
          id: number
          replaced_at: string | null
          revoked_at: string | null
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          consent_type: Database["public"]["Enums"]["consent_type"]
          granted_at?: string
          id?: never
          replaced_at?: string | null
          revoked_at?: string | null
          user_id: string
          version: string
        }
        Update: {
          consent_type?: Database["public"]["Enums"]["consent_type"]
          granted_at?: string
          id?: never
          replaced_at?: string | null
          revoked_at?: string | null
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          action: string | null
          admin_note: string | null
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["content_report_reason"]
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          snapshot: NonNullable<Json>
          status: string
          target_id: string
          target_kind: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          admin_note?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["content_report_reason"]
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          target_id: string
          target_kind: string
          target_user_id?: string | null
        }
        Update: {
          action?: string | null
          admin_note?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["content_report_reason"]
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          target_id?: string
          target_kind?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          archived_at: string | null
          cleared_at: string | null
          conversation_id: string
          last_read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          cleared_at?: string | null
          conversation_id: string
          last_read_at?: string | null
          user_id: string
        }
        Update: {
          archived_at?: string | null
          cleared_at?: string | null
          conversation_id?: string
          last_read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          read_tick: string | null
          requested_by: string | null
          route_id: string | null
          status: string
          user_a: string | null
          user_b: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          read_tick?: string | null
          requested_by?: string | null
          route_id?: string | null
          status: string
          user_a?: string | null
          user_b?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          read_tick?: string | null
          requested_by?: string | null
          route_id?: string | null
          status?: string
          user_a?: string | null
          user_b?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: true
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      data_requests: {
        Row: {
          answer: string | null
          answered_at: string | null
          answered_by: string | null
          created_at: string
          details: string
          due_at: string
          id: string
          kind: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          details: string
          due_at?: string
          id?: string
          kind: string
          status?: string
          user_id: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          details?: string
          due_at?: string
          id?: string
          kind?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      equipment: {
        Row: {
          created_at: string
          id: string
          name: string
          next_maintenance_on: string | null
          notes: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          next_maintenance_on?: string | null
          notes?: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          next_maintenance_on?: string | null
          notes?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      equipment_maintenance: {
        Row: {
          created_at: string
          done_on: string
          equipment_id: string
          id: string
          note: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_on: string
          equipment_id: string
          id?: string
          note?: string
          owner_id?: string
        }
        Update: {
          created_at?: string
          done_on?: string
          equipment_id?: string
          id?: string
          note?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipment_maintenance_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipment_maintenance_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback_reports: {
        Row: {
          app_version: string | null
          created_at: string
          description: string
          device_model: string | null
          id: string
          kind: Database["public"]["Enums"]["feedback_kind"]
          os_version: string | null
          platform: string | null
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          screenshot_path: string | null
          status: Database["public"]["Enums"]["feedback_status"]
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          description: string
          device_model?: string | null
          id?: string
          kind: Database["public"]["Enums"]["feedback_kind"]
          os_version?: string | null
          platform?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_path?: string | null
          status?: Database["public"]["Enums"]["feedback_status"]
        }
        Update: {
          app_version?: string | null
          created_at?: string
          description?: string
          device_model?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["feedback_kind"]
          os_version?: string | null
          platform?: string | null
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_path?: string | null
          status?: Database["public"]["Enums"]["feedback_status"]
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
          status?: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_followee_id_fkey"
            columns: ["followee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journey_points: {
        Row: {
          accuracy_m: number | null
          journey_id: string
          lat: number
          lng: number
          recorded_at: string
          seq: number
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          journey_id: string
          lat: number
          lng: number
          recorded_at: string
          seq: number
        }
        Update: {
          accuracy_m?: number | null
          journey_id?: string
          lat?: number
          lng?: number
          recorded_at?: string
          seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "journey_points_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "journeys"
            referencedColumns: ["id"]
          },
        ]
      }
      journeys: {
        Row: {
          ascent_m: number
          created_at: string
          descent_m: number
          distance_m: number
          finished_at: string | null
          id: string
          keep_track: boolean
          moving_s: number
          owner_id: string
          route_id: string | null
          started_at: string
          status: string
          stops_passed: number
        }
        ComputedFields: never
        Insert: {
          ascent_m?: number
          created_at?: string
          descent_m?: number
          distance_m?: number
          finished_at?: string | null
          id: string
          keep_track?: boolean
          moving_s?: number
          owner_id: string
          route_id?: string | null
          started_at: string
          status?: string
          stops_passed?: number
        }
        Update: {
          ascent_m?: number
          created_at?: string
          descent_m?: number
          distance_m?: number
          finished_at?: string | null
          id?: string
          keep_track?: boolean
          moving_s?: number
          owner_id?: string
          route_id?: string | null
          started_at?: string
          status?: string
          stops_passed?: number
        }
        Relationships: [
          {
            foreignKeyName: "journeys_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journeys_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      last_locations: {
        Row: {
          accuracy_m: number | null
          lat: number
          lng: number
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          lat: number
          lng: number
          owner_id: string
          updated_at?: string
        }
        Update: {
          accuracy_m?: number | null
          lat?: number
          lng?: number
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "last_locations_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      location_shares: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          owner_id: string
          precision_level: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          owner_id: string
          precision_level: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          owner_id?: string
          precision_level?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_shares_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "location_shares_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          deleted_at: string | null
          id: string
          kind: string
          lat: number | null
          lng: number | null
          location_label: string | null
          photo_height: number | null
          photo_path: string | null
          photo_width: number | null
          place_id: string | null
          route_id: string | null
          route_snapshot: Json | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          id: string
          kind?: string
          lat?: number | null
          lng?: number | null
          location_label?: string | null
          photo_height?: number | null
          photo_path?: string | null
          photo_width?: number | null
          place_id?: string | null
          route_id?: string | null
          route_snapshot?: Json | null
          sender_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          lat?: number | null
          lng?: number | null
          location_label?: string | null
          photo_height?: number | null
          photo_path?: string | null
          photo_width?: number | null
          place_id?: string | null
          route_id?: string | null
          route_snapshot?: Json | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          from_status: string | null
          id: number
          metadata: NonNullable<Json>
          note: string | null
          reason_code: string | null
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          from_status?: string | null
          id?: never
          metadata?: NonNullable<Json>
          note?: string | null
          reason_code?: string | null
          to_status?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          from_status?: string | null
          id?: never
          metadata?: NonNullable<Json>
          note?: string | null
          reason_code?: string | null
          to_status?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          read_at: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      place_photos: {
        Row: {
          added_with_place: boolean
          caption: string | null
          created_at: string
          height: number
          id: string
          match_unsure: boolean
          place_id: string | null
          reject_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["photo_status"]
          stayed_declared: boolean
          storage_path: string
          submission_id: string | null
          thumb_path: string
          uploader_id: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          added_with_place?: boolean
          caption?: string | null
          created_at?: string
          height: number
          id?: string
          match_unsure?: boolean
          place_id?: string | null
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["photo_status"]
          stayed_declared: boolean
          storage_path: string
          submission_id?: string | null
          thumb_path: string
          uploader_id?: string | null
          width: number
        }
        Update: {
          added_with_place?: boolean
          caption?: string | null
          created_at?: string
          height?: number
          id?: string
          match_unsure?: boolean
          place_id?: string | null
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["photo_status"]
          stayed_declared?: boolean
          storage_path?: string
          submission_id?: string | null
          thumb_path?: string
          uploader_id?: string | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "place_photos_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_photos_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "place_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      place_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          place_id: string
          reason: Database["public"]["Enums"]["place_report_reason"]
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["place_report_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          place_id: string
          reason: Database["public"]["Enums"]["place_report_reason"]
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["place_report_status"]
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          place_id?: string
          reason?: Database["public"]["Enums"]["place_report_reason"]
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["place_report_status"]
        }
        Relationships: [
          {
            foreignKeyName: "place_reports_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_reviews: {
        Row: {
          body: string
          created_at: string
          id: string
          is_anonymous: boolean
          place_id: string
          rating: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          place_id: string
          rating: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          place_id?: string
          rating?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_reviews_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_sources: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["source_kind"]
          name: string | null
          note: string | null
          place_id: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["source_kind"]
          name?: string | null
          note?: string | null
          place_id: string
          url?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          name?: string | null
          note?: string | null
          place_id?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "place_sources_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_status_checks: {
        Row: {
          check_day: string
          created_at: string
          is_open: boolean
          place_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          check_day?: string
          created_at?: string
          is_open: boolean
          place_id: string
          user_id: string
        }
        Update: {
          check_day?: string
          created_at?: string
          is_open?: boolean
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_status_checks_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_status_checks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      place_submissions: {
        Row: {
          attributes: NonNullable<Json>
          commons_files: number | null
          created_at: string
          description: string
          extra_subcategories: string[]
          id: string
          location: unknown
          locked_by: string | null
          locked_until: string | null
          name: string
          osm_signals: number | null
          resulting_place_id: string | null
          reviewed_at: string | null
          reviewer_feedback: string | null
          reviewer_id: string | null
          sensitivity: Database["public"]["Enums"]["place_sensitivity"]
          source_kind: Database["public"]["Enums"]["source_kind"]
          source_name: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["submission_status"]
          subcategory: string
          submitter_id: string | null
          updated_at: string
          web_views: number | null
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          commons_files?: number | null
          created_at?: string
          description?: string
          extra_subcategories?: string[]
          id?: string
          location: unknown
          locked_by?: string | null
          locked_until?: string | null
          name: string
          osm_signals?: number | null
          resulting_place_id?: string | null
          reviewed_at?: string | null
          reviewer_feedback?: string | null
          reviewer_id?: string | null
          sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          source_kind?: Database["public"]["Enums"]["source_kind"]
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          subcategory: string
          submitter_id?: string | null
          updated_at?: string
          web_views?: number | null
        }
        Update: {
          attributes?: NonNullable<Json>
          commons_files?: number | null
          created_at?: string
          description?: string
          extra_subcategories?: string[]
          id?: string
          location?: unknown
          locked_by?: string | null
          locked_until?: string | null
          name?: string
          osm_signals?: number | null
          resulting_place_id?: string | null
          reviewed_at?: string | null
          reviewer_feedback?: string | null
          reviewer_id?: string | null
          sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          source_kind?: Database["public"]["Enums"]["source_kind"]
          source_name?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          subcategory?: string
          submitter_id?: string | null
          updated_at?: string
          web_views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "place_submissions_resulting_place_id_fkey"
            columns: ["resulting_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_submissions_subcategory_fkey"
            columns: ["subcategory"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["slug"]
          },
        ]
      }
      places: {
        Row: {
          address: string | null
          attributes: NonNullable<Json>
          business_id: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string
          extra_subcategories: string[]
          id: string
          info_updated_at: string | null
          last_verified_at: string | null
          location: unknown
          merged_into_id: string | null
          name: string
          opening_hours: string | null
          origin: Database["public"]["Enums"]["place_origin"]
          price_kind: Database["public"]["Enums"]["place_price_kind"] | null
          price_note: string | null
          season_months: number[] | null
          sensitivity: Database["public"]["Enums"]["place_sensitivity"]
          status: Database["public"]["Enums"]["place_status"]
          subcategory: string
          updated_at: string
          verification_level: Database["public"]["Enums"]["verification_level"]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          attributes?: NonNullable<Json>
          business_id?: string | null
          category: string
          created_at?: string
          created_by?: string | null
          description?: string
          extra_subcategories?: string[]
          id?: string
          info_updated_at?: string | null
          last_verified_at?: string | null
          location: unknown
          merged_into_id?: string | null
          name: string
          opening_hours?: string | null
          origin: Database["public"]["Enums"]["place_origin"]
          price_kind?: Database["public"]["Enums"]["place_price_kind"] | null
          price_note?: string | null
          season_months?: number[] | null
          sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          status?: Database["public"]["Enums"]["place_status"]
          subcategory: string
          updated_at?: string
          verification_level?: Database["public"]["Enums"]["verification_level"]
        }
        Update: {
          address?: string | null
          attributes?: NonNullable<Json>
          business_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          extra_subcategories?: string[]
          id?: string
          info_updated_at?: string | null
          last_verified_at?: string | null
          location?: unknown
          merged_into_id?: string | null
          name?: string
          opening_hours?: string | null
          origin?: Database["public"]["Enums"]["place_origin"]
          price_kind?: Database["public"]["Enums"]["place_price_kind"] | null
          price_note?: string | null
          season_months?: number[] | null
          sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          status?: Database["public"]["Enums"]["place_status"]
          subcategory?: string
          updated_at?: string
          verification_level?: Database["public"]["Enums"]["verification_level"]
        }
        Relationships: [
          {
            foreignKeyName: "places_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "places_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_subcategory_fkey"
            columns: ["subcategory"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["slug"]
          },
        ]
      }
      post_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          id: string
          parent_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          edited_at?: string | null
          id?: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_media: {
        Row: {
          created_at: string
          duration_ms: number | null
          height: number
          id: string
          kind: string
          owner_id: string
          post_id: string
          size_bytes: number | null
          sort: number
          storage_path: string
          thumb_path: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          height: number
          id?: string
          kind?: string
          owner_id: string
          post_id: string
          size_bytes?: number | null
          sort?: number
          storage_path: string
          thumb_path?: string | null
          width: number
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          height?: number
          id?: string
          kind?: string
          owner_id?: string
          post_id?: string
          size_bytes?: number | null
          sort?: number
          storage_path?: string
          thumb_path?: string | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_media_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_tags: {
        Row: {
          post_id: string
          tag: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          tag: string
        }
        Update: {
          post_id?: string
          tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          id: string
          reject_reason: string | null
          route_card: Json | null
          status: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          reject_reason?: string | null
          route_card?: Json | null
          status?: string
          title?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          reject_reason?: string | null
          route_card?: Json | null
          status?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_names: {
        Row: {
          first_name: string
          last_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_name: string
          last_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          first_name?: string
          last_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_names_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          accent: string
          avatar_path: string | null
          bio: string
          birth_date: string | null
          city: string | null
          cover_path: string | null
          created_at: string
          custom_skills: string[]
          deleted_at: string | null
          display_name: string
          id: string
          interests: string[]
          is_verified: boolean
          languages: string[]
          last_seen_at: string | null
          links: NonNullable<Json>
          locale: string
          messaging_policy: Database["public"]["Enums"]["messaging_policy"]
          push_prefs: NonNullable<Json>
          push_show_preview: boolean
          restricted_until: string | null
          show_age: boolean
          show_online: boolean
          show_read_receipts: boolean
          show_travel_stats: boolean
          skills: string[]
          stats_visibility: NonNullable<Json>
          suspended_at: string | null
          travel_styles: Database["public"]["Enums"]["travel_style"][]
          trust_score: number
          updated_at: string
          username: string
          username_changed_at: string | null
          visibility: Database["public"]["Enums"]["profile_visibility"]
        }
        ComputedFields: never
        Insert: {
          accent?: string
          avatar_path?: string | null
          bio?: string
          birth_date?: string | null
          city?: string | null
          cover_path?: string | null
          created_at?: string
          custom_skills?: string[]
          deleted_at?: string | null
          display_name: string
          id: string
          interests?: string[]
          is_verified?: boolean
          languages?: string[]
          last_seen_at?: string | null
          links?: NonNullable<Json>
          locale?: string
          messaging_policy?: Database["public"]["Enums"]["messaging_policy"]
          push_prefs?: NonNullable<Json>
          push_show_preview?: boolean
          restricted_until?: string | null
          show_age?: boolean
          show_online?: boolean
          show_read_receipts?: boolean
          show_travel_stats?: boolean
          skills?: string[]
          stats_visibility?: NonNullable<Json>
          suspended_at?: string | null
          travel_styles: Database["public"]["Enums"]["travel_style"][]
          trust_score?: number
          updated_at?: string
          username: string
          username_changed_at?: string | null
          visibility?: Database["public"]["Enums"]["profile_visibility"]
        }
        Update: {
          accent?: string
          avatar_path?: string | null
          bio?: string
          birth_date?: string | null
          city?: string | null
          cover_path?: string | null
          created_at?: string
          custom_skills?: string[]
          deleted_at?: string | null
          display_name?: string
          id?: string
          interests?: string[]
          is_verified?: boolean
          languages?: string[]
          last_seen_at?: string | null
          links?: NonNullable<Json>
          locale?: string
          messaging_policy?: Database["public"]["Enums"]["messaging_policy"]
          push_prefs?: NonNullable<Json>
          push_show_preview?: boolean
          restricted_until?: string | null
          show_age?: boolean
          show_online?: boolean
          show_read_receipts?: boolean
          show_travel_stats?: boolean
          skills?: string[]
          stats_visibility?: NonNullable<Json>
          suspended_at?: string | null
          travel_styles?: Database["public"]["Enums"]["travel_style"][]
          trust_score?: number
          updated_at?: string
          username?: string
          username_changed_at?: string | null
          visibility?: Database["public"]["Enums"]["profile_visibility"]
        }
        Relationships: []
      }
      push_outbox: {
        Row: {
          attempts: number
          created_at: string
          data: NonNullable<Json>
          id: number
          kind: string
          last_error: string | null
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          data?: NonNullable<Json>
          id?: never
          kind: string
          last_error?: string | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          data?: NonNullable<Json>
          id?: never
          kind?: string
          last_error?: string | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_outbox_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          locale: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          locale?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          locale?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_events: {
        Row: {
          action: string
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      route_budget_items: {
        Row: {
          amount: number
          category: Database["public"]["Enums"]["budget_category"]
          created_at: string
          id: string
          route_id: string
          stop_name: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: Database["public"]["Enums"]["budget_category"]
          created_at?: string
          id?: string
          route_id: string
          stop_name?: string | null
          title: string
        }
        Update: {
          amount?: number
          category?: Database["public"]["Enums"]["budget_category"]
          created_at?: string
          id?: string
          route_id?: string
          stop_name?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_budget_items_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      route_checklist_items: {
        Row: {
          created_at: string
          done: boolean
          id: string
          list_id: string | null
          position: number
          route_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          id?: string
          list_id?: string | null
          position?: number
          route_id: string
          text: string
        }
        Update: {
          created_at?: string
          done?: boolean
          id?: string
          list_id?: string | null
          position?: number
          route_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_checklist_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "route_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_checklist_items_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      route_checklists: {
        Row: {
          created_at: string
          id: string
          position: number
          route_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position?: number
          route_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          route_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_checklists_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      route_members: {
        Row: {
          accepted_at: string | null
          invited_at: string
          route_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          invited_at?: string
          route_id: string
          status?: string
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          invited_at?: string
          route_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_members_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      route_stops: {
        Row: {
          ends_on: string | null
          id: string
          lat: number
          lng: number
          name: string
          note: string
          place_id: string | null
          position: number
          route_id: string
          starts_on: string | null
          stop_type: Database["public"]["Enums"]["route_stop_type"]
        }
        ComputedFields: never
        Insert: {
          ends_on?: string | null
          id?: string
          lat: number
          lng: number
          name: string
          note?: string
          place_id?: string | null
          position: number
          route_id: string
          starts_on?: string | null
          stop_type?: Database["public"]["Enums"]["route_stop_type"]
        }
        Update: {
          ends_on?: string | null
          id?: string
          lat?: number
          lng?: number
          name?: string
          note?: string
          place_id?: string | null
          position?: number
          route_id?: string
          starts_on?: string | null
          stop_type?: Database["public"]["Enums"]["route_stop_type"]
        }
        Relationships: [
          {
            foreignKeyName: "route_stops_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_stops_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      route_weather_alerts: {
        Row: {
          day: string
          kind: string
          route_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          day: string
          kind: string
          route_id: string
          sent_at?: string
        }
        Update: {
          day?: string
          kind?: string
          route_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_weather_alerts_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
        ]
      }
      routes: {
        Row: {
          created_at: string
          ends_on: string | null
          id: string
          mode: Database["public"]["Enums"]["route_mode"]
          modes: Database["public"]["Enums"]["route_mode"][]
          notes: string
          owner_id: string
          people_count: number | null
          starts_on: string | null
          stops_version: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          id?: string
          mode?: Database["public"]["Enums"]["route_mode"]
          modes?: Database["public"]["Enums"]["route_mode"][]
          notes?: string
          owner_id: string
          people_count?: number | null
          starts_on?: string | null
          stops_version?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          id?: string
          mode?: Database["public"]["Enums"]["route_mode"]
          modes?: Database["public"]["Enums"]["route_mode"][]
          notes?: string
          owner_id?: string
          people_count?: number | null
          starts_on?: string | null
          stops_version?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "routes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_places: {
        Row: {
          created_at: string
          place_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          place_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_places_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          active: boolean
          category: string
          created_at: string
          dedupe_radius_m: number
          icon: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active: boolean
          category: string
          created_at?: string
          dedupe_radius_m: number
          icon: string
          slug: string
          sort: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          dedupe_radius_m?: number
          icon?: string
          slug?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      user_goals: {
        Row: {
          created_at: string
          id: string
          metric: string
          period: string
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metric: string
          period: string
          target: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          metric?: string
          period?: string
          target?: number
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      username_holds: {
        Row: {
          released_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          released_at: string
          user_id: string
          username: string
        }
        Update: {
          released_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      verification_requests: {
        Row: {
          created_at: string
          id: string
          note: string
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_note: string | null
          stats: NonNullable<Json>
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          stats?: NonNullable<Json>
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_note?: string | null
          stats?: NonNullable<Json>
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      visited_places: {
        Row: {
          created_at: string
          place_id: string
          user_id: string
          visited_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          place_id: string
          user_id: string
          visited_on?: string
        }
        Update: {
          created_at?: string
          place_id?: string
          user_id?: string
          visited_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "visited_places_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      weather_cache: {
        Row: {
          cell: string
          expires_at: string
          fetched_at: string
          last_modified: string | null
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          cell: string
          expires_at: string
          fetched_at?: string
          last_modified?: string | null
          payload: NonNullable<Json>
        }
        Update: {
          cell?: string
          expires_at?: string
          fetched_at?: string
          last_modified?: string | null
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_legal_updates: { Args: { p_versions: Json }; Returns: undefined }
      add_comment: {
        Args: { p_body: string; p_parent?: string; p_post: string }
        Returns: string
      }
      add_route_checklist: {
        Args: { p_route: string; p_title: string }
        Returns: string
      }
      add_route_checklist_item: {
        Args: { p_route: string; p_text: string }
        Returns: string
      }
      add_route_checklist_list_item: {
        Args: { p_list: string; p_text: string }
        Returns: string
      }
      add_route_stop: {
        Args: { p_place: string; p_route: string }
        Returns: undefined
      }
      admin_add_place: {
        Args: {
          p_attributes?: Json
          p_description?: string
          p_extra_subcategories?: string[]
          p_lat: number
          p_lng: number
          p_name: string
          p_photos: Json
          p_sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          p_source_kind: Database["public"]["Enums"]["source_kind"]
          p_source_url?: string
          p_subcategory: string
        }
        Returns: string
      }
      admin_answer_data_request: {
        Args: { p_answer: string; p_id: string }
        Returns: undefined
      }
      admin_archive_place: { Args: { place_id: string }; Returns: undefined }
      admin_claim_submission: {
        Args: { p_submission_id: string }
        Returns: undefined
      }
      admin_content_reports: {
        Args: { p_status?: string }
        Returns: {
          action: string
          admin_note: string
          created_at: string
          details: string
          id: string
          open_reports_on_user: number
          reason: Database["public"]["Enums"]["content_report_reason"]
          reporter_username: string
          resolved_at: string
          snapshot: Json
          status: string
          target_id: string
          target_kind: string
          target_name: string
          target_restricted_until: string
          target_suspended: boolean
          target_user_id: string
          target_username: string
        }[]
      }
      admin_create_place: {
        Args: {
          p_attributes?: Json
          p_description?: string
          p_lat: number
          p_lng: number
          p_name: string
          p_sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          p_source_kind: Database["public"]["Enums"]["source_kind"]
          p_source_name: string
          p_source_url?: string
          p_subcategory: string
        }
        Returns: string
      }
      admin_delete_places: {
        Args: { p_place_ids: string[] }
        Returns: string[]
      }
      admin_district_of: {
        Args: { p_lat: number; p_lng: number }
        Returns: string
      }
      admin_find_places: {
        Args: { p_query: string }
        Returns: {
          created_at: string
          id: string
          lat: number
          lng: number
          merged_into_id: string
          name: string
          photos: number
          reviews: number
          saves: number
          status: string
          subcategory: string
        }[]
      }
      admin_find_users: {
        Args: { p_query: string }
        Returns: {
          avatar_path: string
          created_at: string
          deleted_at: string
          display_name: string
          id: string
          is_verified: boolean
          restricted_until: string
          roles: string[]
          suspended_at: string
          username: string
        }[]
      }
      admin_merge_place: {
        Args: { p_note?: string; p_source: string; p_target: string }
        Returns: Json
      }
      admin_pending_video_posts: {
        Args: Record<PropertyKey, never>
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          author_username: string
          body: string
          comment_count: number
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          media: Json
          reject_reason: string
          route_card: Json
          status: string
          title: string
        }[]
      }
      admin_province_of: {
        Args: { p_lat: number; p_lng: number }
        Returns: string
      }
      admin_rank_places: {
        Args: { p_query: string; p_sort: string }
        Returns: {
          created_at: string
          id: string
          lat: number
          lng: number
          merged_into_id: string
          name: string
          photos: number
          rating_avg: number
          rating_count: number
          reviews: number
          saves: number
          score: number
          status: string
          subcategory: string
          visits: number
        }[]
      }
      admin_reinstate_user: { Args: { p_user: string }; Returns: undefined }
      admin_remove_submission_photos: {
        Args: { p_submission_ids: string[] }
        Returns: number
      }
      admin_resolve_report: {
        Args: {
          p_action: string
          p_days?: number
          p_id: string
          p_note?: string
        }
        Returns: undefined
      }
      admin_review_photo: {
        Args: { p_approve: boolean; p_photo_id: string; p_reason?: string }
        Returns: undefined
      }
      admin_review_submission: {
        Args: { p_action: string; p_feedback?: string; p_submission_id: string }
        Returns: string
      }
      admin_review_video_post: {
        Args: { p_approve: boolean; p_post: string; p_reason?: string }
        Returns: undefined
      }
      admin_reviews: {
        Args: { p_before?: string; p_query?: string; p_status?: string }
        Returns: {
          body: string
          id: string
          is_anonymous: boolean
          place_id: string
          place_name: string
          rating: number
          status: string
          updated_at: string
          user_id: string
          username: string
        }[]
      }
      admin_set_feedback_status: {
        Args: {
          p_feedback_id: string
          p_status: Database["public"]["Enums"]["feedback_status"]
        }
        Returns: undefined
      }
      admin_set_place_info: {
        Args: {
          p_opening_hours: string
          p_place_id: string
          p_price_kind: Database["public"]["Enums"]["place_price_kind"]
          p_price_note: string
          p_season_months: number[]
        }
        Returns: undefined
      }
      admin_set_place_report_status: {
        Args: {
          p_report_id: string
          p_status: Database["public"]["Enums"]["place_report_status"]
        }
        Returns: undefined
      }
      admin_set_post_status: {
        Args: { p_post: string; p_status: string }
        Returns: undefined
      }
      admin_set_review_status: {
        Args: { p_id: string; p_note?: string; p_status: string }
        Returns: undefined
      }
      admin_set_setting: {
        Args: { p_key: string; p_value: Json }
        Returns: undefined
      }
      admin_storage_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          bucket: string
          megabytes: number
          objects: number
        }[]
      }
      admin_update_approved_submission: {
        Args: {
          p_attributes: Json
          p_description: string
          p_extra_subcategories?: string[]
          p_name: string
          p_sensitivity: Database["public"]["Enums"]["place_sensitivity"]
          p_subcategory: string
          p_submission_id: string
        }
        Returns: undefined
      }
      admin_update_submission: {
        Args: {
          p_attributes: Json
          p_description: string
          p_extra_subcategories?: string[]
          p_name: string
          p_sensitivity: Database["public"]["Enums"]["place_sensitivity"]
          p_subcategory: string
          p_submission_id: string
        }
        Returns: undefined
      }
      admin_usernames: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          username: string
        }[]
      }
      append_journey_points: {
        Args: { p_id: string; p_points: Json }
        Returns: undefined
      }
      archive_conversation: {
        Args: { p_archive: boolean; p_conversation: string }
        Returns: undefined
      }
      area_alerts_for: {
        Args: {
          p_east?: number
          p_lat?: number
          p_lng?: number
          p_north?: number
          p_south?: number
          p_west?: number
        }
        Returns: {
          area_label: string
          at_me: boolean
          body: string
          ends_at: string
          id: string
          lat: number
          lng: number
          province_codes: string[]
          radius_km: number
          severity: Database["public"]["Enums"]["alert_severity"]
          title: string
        }[]
      }
      assign_role: {
        Args: {
          new_role: Database["public"]["Enums"]["app_role"]
          target_user: string
        }
        Returns: undefined
      }
      block_user: { Args: { p_target: string }; Returns: undefined }
      change_username: { Args: { p_new: string }; Returns: undefined }
      check_cleanup_secret: { Args: { p_secret: string }; Returns: boolean }
      clear_conversation: {
        Args: { p_conversation: string }
        Returns: undefined
      }
      confirm_place_status: {
        Args: { p_open: boolean; p_place_id: string }
        Returns: undefined
      }
      conversation_detail: {
        Args: { p_conversation: string }
        Returns: {
          archived: boolean
          can_send: boolean
          id: string
          is_request: boolean
          other_avatar: string
          other_id: string
          other_name: string
          other_read_at: string
          other_username: string
          route_id: string
          status: string
          waiting: boolean
        }[]
      }
      conversation_people: {
        Args: { p_conversation: string }
        Returns: {
          avatar_path: string
          display_name: string
          user_id: string
          username: string
        }[]
      }
      conversation_with: { Args: { p_user: string }; Returns: string }
      create_post: {
        Args: {
          p_body: string
          p_photos?: Json
          p_title?: string
          p_video?: Json
        }
        Returns: string
      }
      create_route_memory: {
        Args: {
          p_body?: string
          p_fields: string[]
          p_photos?: Json
          p_route: string
        }
        Returns: string
      }
      daily_place_candidates: {
        Args: { p_lat: number; p_limit?: number; p_lng: number; p_seed: string }
        Returns: {
          category: string
          id: string
          lat: number
          lng: number
          province: string
          subcategory: string
        }[]
      }
      delete_comment: { Args: { p_comment: string }; Returns: undefined }
      delete_journey: {
        Args: { p_id: string; p_track_only?: boolean }
        Returns: undefined
      }
      delete_message: { Args: { p_id: string }; Returns: undefined }
      delete_my_review: { Args: { p_place_id: string }; Returns: undefined }
      delete_post: { Args: { p_post: string }; Returns: string[] }
      delete_post_photo: { Args: { p_media: string }; Returns: string[] }
      delete_route: { Args: { p_route: string }; Returns: undefined }
      delete_route_budget_item: { Args: { p_id: string }; Returns: undefined }
      delete_route_checklist: { Args: { p_id: string }; Returns: undefined }
      delete_route_checklist_item: {
        Args: { p_id: string }
        Returns: undefined
      }
      edit_comment: {
        Args: { p_body: string; p_comment: string }
        Returns: undefined
      }
      edit_post: {
        Args: { p_body: string; p_post: string; p_title?: string }
        Returns: undefined
      }
      edit_route_checklist_item: {
        Args: { p_id: string; p_text: string }
        Returns: undefined
      }
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json }
      find_duplicate_candidates: {
        Args: {
          p_lat: number
          p_lng: number
          p_name?: string
          p_subcategory: string
        }
        Returns: {
          distance_m: number
          id: string
          name: string
          subcategory: string
        }[]
      }
      finish_stale_journeys: { Args: { p_keep: string[] }; Returns: number }
      follow_user: { Args: { p_target: string }; Returns: string }
      following_feed: {
        Args: { p_before?: string; p_limit?: number }
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          author_username: string
          body: string
          comment_count: number
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          media: Json
          reject_reason: string
          route_card: Json
          status: string
          title: string
        }[]
      }
      invite_to_route: {
        Args: { p_route: string; p_user: string }
        Returns: undefined
      }
      is_username_available: { Args: { candidate: string }; Returns: boolean }
      mark_conversation_read: {
        Args: { p_conversation: string }
        Returns: undefined
      }
      mark_notifications_read: { Args: { ids?: string[] }; Returns: undefined }
      message_permission: { Args: { p_user: string }; Returns: string }
      mod_delete_area_alert: { Args: { p_id: string }; Returns: undefined }
      mod_review_verification: {
        Args: { p_approve: boolean; p_id: string; p_note: string }
        Returns: undefined
      }
      mod_save_area_alert: {
        Args: {
          p_body: string
          p_hours: number
          p_id: string
          p_lat: number
          p_lng: number
          p_province_codes: string[]
          p_radius_km: number
          p_severity: Database["public"]["Enums"]["alert_severity"]
          p_title: string
        }
        Returns: string
      }
      mod_set_verified: {
        Args: { p_note: string; p_user: string; p_verified: boolean }
        Returns: undefined
      }
      mod_verification_requests: {
        Args: { p_status?: string }
        Returns: {
          created_at: string
          display_name: string
          id: string
          note: string
          reviewed_at: string
          reviewer_note: string
          stats_now: Json
          stats_then: Json
          status: string
          user_id: string
          username: string
        }[]
      }
      my_account_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          restricted_until: string
          suspended: boolean
        }[]
      }
      my_active_route_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_blocked_people: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          display_name: string
          id: string
          is_private: boolean
          username: string
        }[]
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          archived: boolean
          id: string
          is_request: boolean
          last_body: string
          last_deleted: boolean
          last_is_mine: boolean
          last_kind: string
          last_message_at: string
          other_avatar: string
          other_id: string
          other_name: string
          other_username: string
          route_id: string
          status: string
          unread: number
          waiting: boolean
        }[]
      }
      my_follow_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          display_name: string
          id: string
          is_private: boolean
          username: string
        }[]
      }
      my_goal_progress: {
        Args: Record<PropertyKey, never>
        Returns: {
          goal_id: string
          metric: string
          period: string
          progress: number
          target: number
        }[]
      }
      my_location_shares: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          display_name: string
          expires_at: string
          precision_level: string
          username: string
          viewer_id: string
        }[]
      }
      my_mutual_followers: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          display_name: string
          id: string
          username: string
        }[]
      }
      my_route_invites: {
        Args: Record<PropertyKey, never>
        Returns: {
          invited_at: string
          owner_name: string
          owner_username: string
          route_id: string
          title: string
        }[]
      }
      my_verification: { Args: Record<PropertyKey, never>; Returns: Json }
      nearby_places: {
        Args: {
          p_categories?: string[]
          p_lat: number
          p_limit?: number
          p_lng: number
        }
        Returns: {
          category: string
          distance_m: number
          id: string
          lat: number
          lng: number
          name: string
          rating_avg: number
          rating_count: number
          subcategory: string
          thumb_path: string
        }[]
      }
      orphan_feedback_screenshots: {
        Args: { p_limit?: number }
        Returns: string[]
      }
      orphan_message_photos: { Args: { p_limit?: number }; Returns: string[] }
      orphan_place_photos: { Args: { p_limit?: number }; Returns: string[] }
      place_amenities_in_view: {
        Args: {
          max_lat: number
          max_lng: number
          min_lat: number
          min_lng: number
        }
        Returns: {
          amenities: string[]
          id: string
        }[]
      }
      place_detail: { Args: { place_id: string }; Returns: Json }
      place_rating: {
        Args: { p_place_id: string }
        Returns: {
          rating_avg: number
          rating_count: number
        }[]
      }
      place_review_page: {
        Args: {
          p_before_id?: string
          p_before_ts?: string
          p_limit?: number
          p_place_id: string
        }
        Returns: {
          author: string
          body: string
          id: string
          is_mine: boolean
          rating: number
          updated_at: string
        }[]
      }
      places_by_ids: {
        Args: { p_ids: string[] }
        Returns: {
          category: string
          id: string
          lat: number
          lng: number
          name: string
          subcategory: string
        }[]
      }
      places_density: {
        Args: {
          cell_deg: number
          max_lat: number
          max_lng: number
          min_lat: number
          min_lng: number
        }
        Returns: {
          lat: number
          lng: number
          n: number
          subcategory: string
        }[]
      }
      places_in_view: {
        Args: {
          max_lat: number
          max_lng: number
          max_results?: number
          min_lat: number
          min_lng: number
        }
        Returns: {
          category: string
          extra_subcategories: string[]
          id: string
          lat: number
          lng: number
          origin: Database["public"]["Enums"]["place_origin"]
          subcategory: string
        }[]
      }
      point_area: {
        Args: { p_lat: number; p_lng: number }
        Returns: {
          district: string
          province: string
        }[]
      }
      post_comment_list: {
        Args: { p_post: string }
        Returns: {
          author_avatar: string
          author_name: string
          author_username: string
          body: string
          can_delete: boolean
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          parent_id: string
        }[]
      }
      post_detail: {
        Args: { p_post: string }
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          author_username: string
          body: string
          comment_count: number
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          media: Json
          reject_reason: string
          route_card: Json
          status: string
          title: string
        }[]
      }
      profile_badge_metrics: {
        Args: { p_user: string }
        Returns: {
          contributions: number
          distance_km: number
          journeys: number
          provinces: number
          reviews: number
          visited: number
        }[]
      }
      profile_extras: {
        Args: { p_user: string }
        Returns: {
          is_verified: boolean
          links: Json
        }[]
      }
      profile_people: {
        Args: { p_kind: string; p_user: string }
        Returns: {
          avatar_path: string
          display_name: string
          id: string
          is_private: boolean
          username: string
        }[]
      }
      profile_posts: {
        Args: { p_before?: string; p_limit?: number; p_user: string }
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          author_username: string
          body: string
          comment_count: number
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          media: Json
          reject_reason: string
          route_card: Json
          status: string
          title: string
        }[]
      }
      profile_skills: {
        Args: { p_user: string }
        Returns: {
          custom_skills: string[]
          skills: string[]
        }[]
      }
      profile_travel_stats: {
        Args: { p_user: string }
        Returns: {
          countries: Json
          place_count: number
          provinces: Json
        }[]
      }
      profile_view: {
        Args: { p_username: string }
        Returns: {
          accent: string
          age: number
          avatar_path: string
          bio: string
          blocked_by_me: boolean
          can_see: boolean
          city: string
          cover_path: string
          created_at: string
          display_name: string
          follow_status: string
          follower_count: number
          following_count: number
          follows_me: boolean
          id: string
          interests: string[]
          is_me: boolean
          is_private: boolean
          languages: string[]
          last_seen_at: string
          online: boolean
          travel_styles: string[]
          username: string
        }[]
      }
      profile_visited_places: {
        Args: { p_user: string }
        Returns: {
          category: string
          id: string
          lat: number
          lng: number
          name: string
          subcategory: string
          visited_on: string
        }[]
      }
      province_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          name_tr: string
        }[]
      }
      record_consent: {
        Args: {
          doc_version: string
          kind: Database["public"]["Enums"]["consent_type"]
        }
        Returns: undefined
      }
      record_weather_alert: {
        Args: {
          p_day: string
          p_kind: string
          p_route: string
          p_today?: string
        }
        Returns: number
      }
      register_push_token: {
        Args: { p_platform: string; p_token: string }
        Returns: undefined
      }
      remove_route_member: {
        Args: { p_route: string; p_user: string }
        Returns: undefined
      }
      rename_route_checklist: {
        Args: { p_id: string; p_title: string }
        Returns: undefined
      }
      report_client_error: {
        Args: {
          p_app_version?: string
          p_device_model?: string
          p_fatal?: boolean
          p_message: string
          p_os_version?: string
          p_platform?: string
          p_screen?: string
          p_source: string
          p_stack?: string
          p_update_id?: string
        }
        Returns: boolean
      }
      report_content: {
        Args: {
          p_details?: string
          p_id: string
          p_kind: string
          p_reason: Database["public"]["Enums"]["content_report_reason"]
        }
        Returns: undefined
      }
      report_place: {
        Args: {
          p_details?: string
          p_place_id: string
          p_reason: Database["public"]["Enums"]["place_report_reason"]
        }
        Returns: undefined
      }
      request_verification: { Args: { p_note: string }; Returns: undefined }
      respond_follow: {
        Args: { p_accept: boolean; p_follower: string }
        Returns: undefined
      }
      respond_message_request: {
        Args: { p_accept: boolean; p_conversation: string }
        Returns: undefined
      }
      respond_route_invite: {
        Args: { p_accept: boolean; p_route: string }
        Returns: undefined
      }
      resubmit_place: {
        Args: {
          p_attributes?: Json
          p_description?: string
          p_extra_subcategories?: string[]
          p_lat: number
          p_lng: number
          p_name: string
          p_sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          p_source_kind?: Database["public"]["Enums"]["source_kind"]
          p_source_url?: string
          p_subcategory: string
          p_submission_id: string
        }
        Returns: undefined
      }
      revoke_consent: {
        Args: { kind: Database["public"]["Enums"]["consent_type"] }
        Returns: undefined
      }
      revoke_role: {
        Args: {
          old_role: Database["public"]["Enums"]["app_role"]
          target_user: string
        }
        Returns: undefined
      }
      route_conversation: { Args: { p_route: string }; Returns: string }
      route_live_locations: {
        Args: { p_route: string }
        Returns: {
          avatar_path: string
          display_name: string
          lat: number
          lng: number
          updated_at: string
          user_id: string
          username: string
        }[]
      }
      route_people: {
        Args: { p_route: string }
        Returns: {
          avatar_path: string
          display_name: string
          role: string
          user_id: string
          username: string
        }[]
      }
      save_route: {
        Args: {
          p_ends_on: string
          p_id: string
          p_mode: Database["public"]["Enums"]["route_mode"]
          p_notes: string
          p_starts_on: string
          p_stops: Json
          p_title: string
        }
        Returns: string
      }
      save_route_budget_item: {
        Args: {
          p_amount: number
          p_category: Database["public"]["Enums"]["budget_category"]
          p_id: string
          p_route: string
          p_stop_name: string
          p_title: string
        }
        Returns: string
      }
      save_route_checked: {
        Args: {
          p_ends_on: string
          p_expected_version: number
          p_id: string
          p_mode: Database["public"]["Enums"]["route_mode"]
          p_notes: string
          p_starts_on: string
          p_stops: Json
          p_title: string
        }
        Returns: string
      }
      save_route_v2: {
        Args: {
          p_ends_on: string
          p_expected_version: number
          p_id: string
          p_modes: Database["public"]["Enums"]["route_mode"][]
          p_notes: string
          p_starts_on: string
          p_stops: Json
          p_title: string
        }
        Returns: string
      }
      search_people: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          avatar_path: string
          display_name: string
          id: string
          is_private: boolean
          username: string
        }[]
      }
      search_places: {
        Args: {
          p_lat?: number
          p_limit?: number
          p_lng?: number
          p_query: string
        }
        Returns: {
          category: string
          distance_m: number
          id: string
          lat: number
          lng: number
          name: string
          rating_avg: number
          rating_count: number
          subcategory: string
          thumb_path: string
        }[]
      }
      send_location_message: {
        Args: {
          p_conversation?: string
          p_id: string
          p_lat?: number
          p_lng?: number
          p_place?: string
          p_to?: string
        }
        Returns: string
      }
      send_message: {
        Args: {
          p_body: string
          p_conversation?: string
          p_id: string
          p_to?: string
        }
        Returns: string
      }
      send_photo_message: {
        Args: {
          p_caption?: string
          p_conversation?: string
          p_height: number
          p_id: string
          p_photo_path: string
          p_to?: string
          p_width: number
        }
        Returns: string
      }
      send_route_message: {
        Args: {
          p_conversation?: string
          p_id: string
          p_route: string
          p_to?: string
        }
        Returns: string
      }
      set_journey_elevation: {
        Args: { p_ascent_m: number; p_descent_m: number; p_id: string }
        Returns: undefined
      }
      set_my_name: {
        Args: { p_first: string; p_last: string }
        Returns: undefined
      }
      set_push_token_locale: {
        Args: { p_locale: string; p_token: string }
        Returns: undefined
      }
      set_route_checklist_item: {
        Args: { p_done: boolean; p_id: string }
        Returns: undefined
      }
      set_route_people: {
        Args: { p_count: number; p_route: string }
        Returns: undefined
      }
      shared_with_me: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          display_name: string
          expires_at: string
          lat: number
          lng: number
          owner_id: string
          precision_level: string
          updated_at: string
          username: string
        }[]
      }
      start_journey: {
        Args: {
          p_id: string
          p_keep_track: boolean
          p_route: string
          p_started_at: string
        }
        Returns: undefined
      }
      start_location_share: {
        Args: { p_minutes: number; p_precision: string; p_viewers: string[] }
        Returns: number
      }
      stop_location_share: { Args: { p_viewer?: string }; Returns: undefined }
      submit_data_request: {
        Args: { p_details: string; p_kind: string }
        Returns: string
      }
      submit_feedback: {
        Args: {
          p_app_version?: string
          p_description: string
          p_device_model?: string
          p_kind: Database["public"]["Enums"]["feedback_kind"]
          p_os_version?: string
          p_platform?: string
          p_screenshot_path?: string
        }
        Returns: string
      }
      submit_place_photo: {
        Args: {
          p_caption?: string
          p_height: number
          p_place_id: string
          p_stayed: boolean
          p_storage_path: string
          p_thumb_path: string
          p_width: number
        }
        Returns: string
      }
      suggest_place: {
        Args: {
          p_attributes?: Json
          p_description?: string
          p_extra_subcategories?: string[]
          p_lat: number
          p_lng: number
          p_name: string
          p_photos: Json
          p_sensitivity?: Database["public"]["Enums"]["place_sensitivity"]
          p_source_kind?: Database["public"]["Enums"]["source_kind"]
          p_source_url?: string
          p_subcategory: string
        }
        Returns: string
      }
      tag_posts: {
        Args: { p_before?: string; p_limit?: number; p_tag: string }
        Returns: {
          author_avatar: string
          author_id: string
          author_name: string
          author_username: string
          body: string
          comment_count: number
          created_at: string
          edited_at: string
          id: string
          is_mine: boolean
          like_count: number
          liked_by_me: boolean
          media: Json
          reject_reason: string
          route_card: Json
          status: string
          title: string
        }[]
      }
      toggle_comment_like: { Args: { p_comment: string }; Returns: boolean }
      toggle_post_like: { Args: { p_post: string }; Returns: boolean }
      touch_presence: { Args: Record<PropertyKey, never>; Returns: undefined }
      transfer_route_owner: {
        Args: { p_route: string; p_user: string }
        Returns: undefined
      }
      unblock_user: { Args: { p_target: string }; Returns: undefined }
      unfollow_user: { Args: { p_target: string }; Returns: undefined }
      unread_message_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      update_journey: {
        Args: {
          p_distance_m: number
          p_finished_at?: string
          p_id: string
          p_moving_s: number
          p_status: string
          p_stops_passed: number
        }
        Returns: undefined
      }
      update_my_location: {
        Args: { p_accuracy?: number; p_lat: number; p_lng: number }
        Returns: boolean
      }
      update_submission_photos: {
        Args: { p_add?: Json; p_remove?: string[]; p_submission_id: string }
        Returns: string[]
      }
      upsert_review: {
        Args: {
          p_anonymous?: boolean
          p_body?: string
          p_place_id: string
          p_rating: number
        }
        Returns: undefined
      }
      weather_alert_targets: {
        Args: { p_today?: string }
        Returns: {
          day: string
          lat: number
          lng: number
          route_id: string
          title: string
        }[]
      }
    }
    Enums: {
      alert_severity: "info" | "warning" | "danger"
      app_role:
        | "traveler"
        | "verified_traveler"
        | "moderator"
        | "admin"
        | "business_owner"
      attribute_type: "enum" | "boolean" | "text"
      budget_category:
        | "accommodation"
        | "transport"
        | "food"
        | "entry"
        | "other"
      consent_type:
        | "terms"
        | "privacy_notice"
        | "location"
        | "cross_border_transfer"
        | "marketing"
        | "age_confirmation"
      content_report_reason: "spam" | "inappropriate" | "harassment" | "other"
      feedback_kind: "bug" | "wrong_info" | "suggestion"
      feedback_status: "open" | "resolved" | "dismissed"
      messaging_policy: "everyone" | "verified_only" | "nobody"
      notification_type:
        | "submission_approved"
        | "submission_rejected"
        | "submission_changes_requested"
        | "admin_new_submission"
        | "admin_new_feedback"
        | "photo_approved"
        | "photo_rejected"
        | "admin_new_photo"
        | "admin_new_place_report"
        | "new_follower"
        | "follow_request"
        | "follow_accepted"
        | "new_comment"
        | "admin_new_video"
        | "video_approved"
        | "video_rejected"
        | "location_shared"
        | "mentioned"
        | "comment_reply"
        | "message_request"
        | "admin_new_content_report"
        | "account_warning"
        | "account_restricted"
        | "account_suspended"
        | "account_reinstated"
        | "route_invite"
        | "route_invite_accepted"
        | "verification_approved"
        | "verification_rejected"
        | "admin_new_verification"
        | "admin_place_maybe_closed"
        | "route_journey_started"
        | "route_owner_transferred"
        | "route_starts_soon"
        | "equipment_maintenance_due"
        | "route_journey_ended"
        | "account_data_request_answered"
        | "admin_new_data_request"
        | "route_weather_alert"
      photo_status: "pending" | "approved" | "rejected"
      place_origin: "official" | "open_data" | "business" | "traveler" | "staff"
      place_price_kind: "free" | "paid" | "donation"
      place_report_reason:
        | "closed_permanently"
        | "wrong_location"
        | "wrong_info"
        | "duplicate"
        | "dangerous"
        | "other"
      place_report_status: "open" | "resolved" | "dismissed"
      place_sensitivity: "public" | "approximate" | "restricted"
      place_status: "published" | "hidden" | "archived" | "merged"
      profile_visibility: "public" | "members" | "private"
      route_mode:
        | "walking"
        | "hiking"
        | "bicycle"
        | "motorcycle"
        | "car"
        | "public_transport"
        | "mixed"
        | "caravan"
        | "hitchhiking"
        | "bus"
        | "plane"
        | "ferry"
      route_stop_type: "waypoint" | "overnight" | "supply" | "sight"
      source_kind:
        | "municipality"
        | "ministry"
        | "national_park"
        | "tourism_authority"
        | "cultural_institution"
        | "public_agency"
        | "open_data"
        | "business"
        | "site_visit"
        | "traveler"
      submission_status:
        | "pending_review"
        | "in_review"
        | "changes_requested"
        | "approved"
        | "rejected"
        | "archived"
      travel_style:
        | "tent"
        | "caravan"
        | "bicycle"
        | "motorcycle"
        | "car"
        | "walking"
        | "public_transport"
        | "hitchhiking"
        | "mixed"
      verification_level: "unverified" | "community" | "moderator" | "official"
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
    Enums: {
      alert_severity: ["info", "warning", "danger"],
      app_role: [
        "traveler",
        "verified_traveler",
        "moderator",
        "admin",
        "business_owner",
      ],
      attribute_type: ["enum", "boolean", "text"],
      budget_category: ["accommodation", "transport", "food", "entry", "other"],
      consent_type: [
        "terms",
        "privacy_notice",
        "location",
        "cross_border_transfer",
        "marketing",
        "age_confirmation",
      ],
      content_report_reason: ["spam", "inappropriate", "harassment", "other"],
      feedback_kind: ["bug", "wrong_info", "suggestion"],
      feedback_status: ["open", "resolved", "dismissed"],
      messaging_policy: ["everyone", "verified_only", "nobody"],
      notification_type: [
        "submission_approved",
        "submission_rejected",
        "submission_changes_requested",
        "admin_new_submission",
        "admin_new_feedback",
        "photo_approved",
        "photo_rejected",
        "admin_new_photo",
        "admin_new_place_report",
        "new_follower",
        "follow_request",
        "follow_accepted",
        "new_comment",
        "admin_new_video",
        "video_approved",
        "video_rejected",
        "location_shared",
        "mentioned",
        "comment_reply",
        "message_request",
        "admin_new_content_report",
        "account_warning",
        "account_restricted",
        "account_suspended",
        "account_reinstated",
        "route_invite",
        "route_invite_accepted",
        "verification_approved",
        "verification_rejected",
        "admin_new_verification",
        "admin_place_maybe_closed",
        "route_journey_started",
        "route_owner_transferred",
        "route_starts_soon",
        "equipment_maintenance_due",
        "route_journey_ended",
        "account_data_request_answered",
        "admin_new_data_request",
        "route_weather_alert",
      ],
      photo_status: ["pending", "approved", "rejected"],
      place_origin: ["official", "open_data", "business", "traveler", "staff"],
      place_price_kind: ["free", "paid", "donation"],
      place_report_reason: [
        "closed_permanently",
        "wrong_location",
        "wrong_info",
        "duplicate",
        "dangerous",
        "other",
      ],
      place_report_status: ["open", "resolved", "dismissed"],
      place_sensitivity: ["public", "approximate", "restricted"],
      place_status: ["published", "hidden", "archived", "merged"],
      profile_visibility: ["public", "members", "private"],
      route_mode: [
        "walking",
        "hiking",
        "bicycle",
        "motorcycle",
        "car",
        "public_transport",
        "mixed",
        "caravan",
        "hitchhiking",
        "bus",
        "plane",
        "ferry",
      ],
      route_stop_type: ["waypoint", "overnight", "supply", "sight"],
      source_kind: [
        "municipality",
        "ministry",
        "national_park",
        "tourism_authority",
        "cultural_institution",
        "public_agency",
        "open_data",
        "business",
        "site_visit",
        "traveler",
      ],
      submission_status: [
        "pending_review",
        "in_review",
        "changes_requested",
        "approved",
        "rejected",
        "archived",
      ],
      travel_style: [
        "tent",
        "caravan",
        "bicycle",
        "motorcycle",
        "car",
        "walking",
        "public_transport",
        "hitchhiking",
        "mixed",
      ],
      verification_level: ["unverified", "community", "moderator", "official"],
    },
  },
} as const


export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
