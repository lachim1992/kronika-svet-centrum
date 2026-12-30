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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      academies: {
        Row: {
          academy_type: string
          association_id: string | null
          building_id: string | null
          city_id: string
          color_primary: string | null
          color_secondary: string | null
          corruption: number
          created_at: string
          crowd_popularity: number
          description: string | null
          elite_favor: number
          emblem_url: string | null
          fan_base: number
          founded_turn: number
          id: string
          infrastructure: number
          is_gladiatorial: boolean
          last_training_turn: number
          motto: string | null
          name: string
          nutrition: number
          people_favor: number
          player_name: string
          profile_athletics: number
          profile_brutality: number
          profile_combat: number
          profile_culture: number
          profile_strategy: number
          reputation: number
          revolt_risk: number
          session_id: string
          status: string
          total_champions: number
          total_fatalities: number
          total_graduates: number
          trainer_level: number
          training_cycle_turns: number
          training_philosophy: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academy_type?: string
          association_id?: string | null
          building_id?: string | null
          city_id: string
          color_primary?: string | null
          color_secondary?: string | null
          corruption?: number
          created_at?: string
          crowd_popularity?: number
          description?: string | null
          elite_favor?: number
          emblem_url?: string | null
          fan_base?: number
          founded_turn?: number
          id?: string
          infrastructure?: number
          is_gladiatorial?: boolean
          last_training_turn?: number
          motto?: string | null
          name?: string
          nutrition?: number
          people_favor?: number
          player_name: string
          profile_athletics?: number
          profile_brutality?: number
          profile_combat?: number
          profile_culture?: number
          profile_strategy?: number
          reputation?: number
          revolt_risk?: number
          session_id: string
          status?: string
          total_champions?: number
          total_fatalities?: number
          total_graduates?: number
          trainer_level?: number
          training_cycle_turns?: number
          training_philosophy?: string | null
          updated_at?: string
        }
        Update: {
          academy_type?: string
          association_id?: string | null
          building_id?: string | null
          city_id?: string
          color_primary?: string | null
          color_secondary?: string | null
          corruption?: number
          created_at?: string
          crowd_popularity?: number
          description?: string | null
          elite_favor?: number
          emblem_url?: string | null
          fan_base?: number
          founded_turn?: number
          id?: string
          infrastructure?: number
          is_gladiatorial?: boolean
          last_training_turn?: number
          motto?: string | null
          name?: string
          nutrition?: number
          people_favor?: number
          player_name?: string
          profile_athletics?: number
          profile_brutality?: number
          profile_combat?: number
          profile_culture?: number
          profile_strategy?: number
          reputation?: number
          revolt_risk?: number
          session_id?: string
          status?: string
          total_champions?: number
          total_fatalities?: number
          total_graduates?: number
          trainer_level?: number
          training_cycle_turns?: number
          training_philosophy?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academies_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "sports_associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academies_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academies_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academies_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_rankings: {
        Row: {
          academy_id: string
          champions: number
          created_at: string
          id: string
          international_participations: number
          prestige: number
          rank_position: number
          score: number
          session_id: string
          survivors: number
          turn_number: number
          victories: number
        }
        ComputedFields: never
        Insert: {
          academy_id: string
          champions?: number
          created_at?: string
          id?: string
          international_participations?: number
          prestige?: number
          rank_position?: number
          score?: number
          session_id: string
          survivors?: number
          turn_number?: number
          victories?: number
        }
        Update: {
          academy_id?: string
          champions?: number
          created_at?: string
          id?: string
          international_participations?: number
          prestige?: number
          rank_position?: number
          score?: number
          session_id?: string
          survivors?: number
          turn_number?: number
          victories?: number
        }
        Relationships: [
          {
            foreignKeyName: "academy_rankings_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_rankings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_students: {
        Row: {
          academy_id: string
          agility: number
          bio: string | null
          charisma: number
          created_at: string
          endurance: number
          graduate_type: string
          graduation_turn: number | null
          great_person_id: string | null
          id: string
          name: string
          player_name: string
          portrait_url: string | null
          promoted_to_participant_id: string | null
          session_id: string
          specialty: string
          status: string
          strength: number
          tactics: number
          training_started_turn: number
          traits: string[] | null
        }
        ComputedFields: never
        Insert: {
          academy_id: string
          agility?: number
          bio?: string | null
          charisma?: number
          created_at?: string
          endurance?: number
          graduate_type?: string
          graduation_turn?: number | null
          great_person_id?: string | null
          id?: string
          name: string
          player_name: string
          portrait_url?: string | null
          promoted_to_participant_id?: string | null
          session_id: string
          specialty?: string
          status?: string
          strength?: number
          tactics?: number
          training_started_turn?: number
          traits?: string[] | null
        }
        Update: {
          academy_id?: string
          agility?: number
          bio?: string | null
          charisma?: number
          created_at?: string
          endurance?: number
          graduate_type?: string
          graduation_turn?: number | null
          great_person_id?: string | null
          id?: string
          name?: string
          player_name?: string
          portrait_url?: string | null
          promoted_to_participant_id?: string | null
          session_id?: string
          specialty?: string
          status?: string
          strength?: number
          tactics?: number
          training_started_turn?: number
          traits?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "academy_students_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_students_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      action_queue: {
        Row: {
          action_data: NonNullable<Json>
          action_type: string
          completes_at: string
          created_at: string | null
          created_turn: number | null
          execute_on_turn: number | null
          id: string
          player_name: string
          session_id: string
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          action_data?: NonNullable<Json>
          action_type: string
          completes_at: string
          created_at?: string | null
          created_turn?: number | null
          execute_on_turn?: number | null
          id?: string
          player_name: string
          session_id: string
          started_at?: string | null
          status?: string
        }
        Update: {
          action_data?: NonNullable<Json>
          action_type?: string
          completes_at?: string
          created_at?: string | null
          created_turn?: number | null
          execute_on_turn?: number | null
          id?: string
          player_name?: string
          session_id?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_queue_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          created_at: string
          error: string | null
          filters: Json | null
          id: string
          ok: boolean
          payload: Json | null
          rows_affected: number | null
          session_id: string
          table_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          error?: string | null
          filters?: Json | null
          id?: string
          ok: boolean
          payload?: Json | null
          rows_affected?: number | null
          session_id: string
          table_name: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          error?: string | null
          filters?: Json | null
          id?: string
          ok?: boolean
          payload?: Json | null
          rows_affected?: number | null
          session_id?: string
          table_name?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_faction_turn_summary: {
        Row: {
          actions_executed: number | null
          actions_failed: number | null
          actions_planned: number | null
          attacks_attempted: number | null
          builds_attempted: number | null
          created_at: string
          doctrine: string | null
          faction_name: string
          failure_reasons: string[] | null
          id: string
          internal_thought: string | null
          power_delta: number | null
          recruits_attempted: number | null
          session_id: string
          turn_number: number
          war_state: string | null
          wealth_delta: number | null
        }
        ComputedFields: never
        Insert: {
          actions_executed?: number | null
          actions_failed?: number | null
          actions_planned?: number | null
          attacks_attempted?: number | null
          builds_attempted?: number | null
          created_at?: string
          doctrine?: string | null
          faction_name: string
          failure_reasons?: string[] | null
          id?: string
          internal_thought?: string | null
          power_delta?: number | null
          recruits_attempted?: number | null
          session_id: string
          turn_number: number
          war_state?: string | null
          wealth_delta?: number | null
        }
        Update: {
          actions_executed?: number | null
          actions_failed?: number | null
          actions_planned?: number | null
          attacks_attempted?: number | null
          builds_attempted?: number | null
          created_at?: string
          doctrine?: string | null
          faction_name?: string
          failure_reasons?: string[] | null
          id?: string
          internal_thought?: string | null
          power_delta?: number | null
          recruits_attempted?: number | null
          session_id?: string
          turn_number?: number
          war_state?: string | null
          wealth_delta?: number | null
        }
        Relationships: []
      }
      ai_factions: {
        Row: {
          created_at: string
          disposition: NonNullable<Json>
          faction_name: string
          goals: NonNullable<Json>
          id: string
          is_active: boolean
          personality: string
          resources_snapshot: NonNullable<Json>
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disposition?: NonNullable<Json>
          faction_name: string
          goals?: NonNullable<Json>
          id?: string
          is_active?: boolean
          personality?: string
          resources_snapshot?: NonNullable<Json>
          session_id: string
        }
        Update: {
          created_at?: string
          disposition?: NonNullable<Json>
          faction_name?: string
          goals?: NonNullable<Json>
          id?: string
          is_active?: boolean
          personality?: string
          resources_snapshot?: NonNullable<Json>
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_factions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_invocation_log: {
        Row: {
          automatic: boolean | null
          cached_tokens: number | null
          created_at: string
          estimated_cost: number | null
          function_name: string
          id: string
          input_chars: number | null
          input_tokens: number | null
          latency_ms: number | null
          lineage_names_available: string[]
          model: string | null
          output_tokens: number | null
          player_context_used: boolean
          player_name: string | null
          premise_version: number | null
          purpose: string | null
          request_id: string
          session_id: string
          success: boolean
          turn_number: number | null
        }
        ComputedFields: never
        Insert: {
          automatic?: boolean | null
          cached_tokens?: number | null
          created_at?: string
          estimated_cost?: number | null
          function_name: string
          id?: string
          input_chars?: number | null
          input_tokens?: number | null
          latency_ms?: number | null
          lineage_names_available?: string[]
          model?: string | null
          output_tokens?: number | null
          player_context_used?: boolean
          player_name?: string | null
          premise_version?: number | null
          purpose?: string | null
          request_id: string
          session_id: string
          success?: boolean
          turn_number?: number | null
        }
        Update: {
          automatic?: boolean | null
          cached_tokens?: number | null
          created_at?: string
          estimated_cost?: number | null
          function_name?: string
          id?: string
          input_chars?: number | null
          input_tokens?: number | null
          latency_ms?: number | null
          lineage_names_available?: string[]
          model?: string | null
          output_tokens?: number | null
          player_context_used?: boolean
          player_name?: string | null
          premise_version?: number | null
          purpose?: string | null
          request_id?: string
          session_id?: string
          success?: boolean
          turn_number?: number | null
        }
        Relationships: []
      }
      ai_war_plans: {
        Row: {
          created_at: string
          faction_name: string
          id: string
          session_id: string
          staging_max_turns: number
          staging_started_turn: number
          status: string
          target_city_id: string | null
          target_player: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faction_name: string
          id?: string
          session_id: string
          staging_max_turns?: number
          staging_started_turn: number
          status?: string
          target_city_id?: string | null
          target_player: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          faction_name?: string
          id?: string
          session_id?: string
          staging_max_turns?: number
          staging_started_turn?: number
          status?: string
          target_city_id?: string | null
          target_player?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_world_summaries: {
        Row: {
          created_at: string
          faction_name: string | null
          id: string
          key_facts: NonNullable<Json>
          session_id: string
          summary_text: string
          summary_type: string
          turn_range_from: number | null
          turn_range_to: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          faction_name?: string | null
          id?: string
          key_facts?: NonNullable<Json>
          session_id: string
          summary_text: string
          summary_type?: string
          turn_range_from?: number | null
          turn_range_to?: number | null
        }
        Update: {
          created_at?: string
          faction_name?: string | null
          id?: string
          key_facts?: NonNullable<Json>
          session_id?: string
          summary_text?: string
          summary_type?: string
          turn_range_from?: number | null
          turn_range_to?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_world_summaries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      basket_trade_flows: {
        Row: {
          access_level: number
          basket_key: string
          created_at: string
          fiscal_capture: number
          gross_value: number
          id: string
          path_cells: Json | null
          session_id: string
          source_city_id: string
          source_player: string
          target_city_id: string
          target_player: string
          tariff_factor: number
          trade_system_id: string | null
          transport_modes: string[]
          turn_number: number
          unit_price: number
          volume: number
        }
        ComputedFields: never
        Insert: {
          access_level?: number
          basket_key: string
          created_at?: string
          fiscal_capture?: number
          gross_value?: number
          id?: string
          path_cells?: Json | null
          session_id: string
          source_city_id: string
          source_player: string
          target_city_id: string
          target_player: string
          tariff_factor?: number
          trade_system_id?: string | null
          transport_modes?: string[]
          turn_number?: number
          unit_price?: number
          volume?: number
        }
        Update: {
          access_level?: number
          basket_key?: string
          created_at?: string
          fiscal_capture?: number
          gross_value?: number
          id?: string
          path_cells?: Json | null
          session_id?: string
          source_city_id?: string
          source_player?: string
          target_city_id?: string
          target_player?: string
          tariff_factor?: number
          trade_system_id?: string | null
          transport_modes?: string[]
          turn_number?: number
          unit_price?: number
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "basket_trade_flows_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_lobbies: {
        Row: {
          ai_responded_at: string | null
          attacker_formation: string
          attacker_intent: string
          attacker_player: string
          attacker_ready: boolean
          attacker_speech: string | null
          attacker_speech_feedback: string | null
          attacker_speech_modifier: number | null
          attacker_stack_id: string
          battle_id: string | null
          created_at: string
          defender_city_id: string | null
          defender_formation: string
          defender_player: string
          defender_ready: boolean
          defender_reinforcement_stack_ids: NonNullable<Json>
          defender_speech: string | null
          defender_speech_feedback: string | null
          defender_speech_modifier: number | null
          defender_stack_id: string | null
          id: string
          is_ai_attacker: boolean | null
          is_ai_defender: boolean | null
          resolved_at: string | null
          session_id: string
          status: string
          surrender_accepted: boolean | null
          surrender_offered_by: string | null
          surrender_terms: Json | null
          turn_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_responded_at?: string | null
          attacker_formation?: string
          attacker_intent?: string
          attacker_player: string
          attacker_ready?: boolean
          attacker_speech?: string | null
          attacker_speech_feedback?: string | null
          attacker_speech_modifier?: number | null
          attacker_stack_id: string
          battle_id?: string | null
          created_at?: string
          defender_city_id?: string | null
          defender_formation?: string
          defender_player: string
          defender_ready?: boolean
          defender_reinforcement_stack_ids?: NonNullable<Json>
          defender_speech?: string | null
          defender_speech_feedback?: string | null
          defender_speech_modifier?: number | null
          defender_stack_id?: string | null
          id?: string
          is_ai_attacker?: boolean | null
          is_ai_defender?: boolean | null
          resolved_at?: string | null
          session_id: string
          status?: string
          surrender_accepted?: boolean | null
          surrender_offered_by?: string | null
          surrender_terms?: Json | null
          turn_number?: number
          updated_at?: string
        }
        Update: {
          ai_responded_at?: string | null
          attacker_formation?: string
          attacker_intent?: string
          attacker_player?: string
          attacker_ready?: boolean
          attacker_speech?: string | null
          attacker_speech_feedback?: string | null
          attacker_speech_modifier?: number | null
          attacker_stack_id?: string
          battle_id?: string | null
          created_at?: string
          defender_city_id?: string | null
          defender_formation?: string
          defender_player?: string
          defender_ready?: boolean
          defender_reinforcement_stack_ids?: NonNullable<Json>
          defender_speech?: string | null
          defender_speech_feedback?: string | null
          defender_speech_modifier?: number | null
          defender_stack_id?: string | null
          id?: string
          is_ai_attacker?: boolean | null
          is_ai_defender?: boolean | null
          resolved_at?: string | null
          session_id?: string
          status?: string
          surrender_accepted?: boolean | null
          surrender_offered_by?: string | null
          surrender_terms?: Json | null
          turn_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_lobbies_battle_id_fkey"
            columns: ["battle_id"]
            isOneToOne: false
            referencedRelation: "battles"
            referencedColumns: ["id"]
          },
        ]
      }
      battles: {
        Row: {
          attacker_morale_snapshot: number
          attacker_stack_id: string
          attacker_strength_snapshot: number
          biome: string
          casualties_attacker: number
          casualties_defender: number
          created_at: string
          defender_city_id: string | null
          defender_morale_snapshot: number
          defender_stack_id: string | null
          defender_strength_snapshot: number
          fortification_bonus: number
          id: string
          luck_roll: number
          post_action: string | null
          resolved_at: string | null
          result: string
          seed: number
          session_id: string
          speech_morale_modifier: number
          speech_text: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          attacker_morale_snapshot?: number
          attacker_stack_id: string
          attacker_strength_snapshot?: number
          biome?: string
          casualties_attacker?: number
          casualties_defender?: number
          created_at?: string
          defender_city_id?: string | null
          defender_morale_snapshot?: number
          defender_stack_id?: string | null
          defender_strength_snapshot?: number
          fortification_bonus?: number
          id?: string
          luck_roll?: number
          post_action?: string | null
          resolved_at?: string | null
          result?: string
          seed?: number
          session_id: string
          speech_morale_modifier?: number
          speech_text?: string | null
          turn_number?: number
        }
        Update: {
          attacker_morale_snapshot?: number
          attacker_stack_id?: string
          attacker_strength_snapshot?: number
          biome?: string
          casualties_attacker?: number
          casualties_defender?: number
          created_at?: string
          defender_city_id?: string | null
          defender_morale_snapshot?: number
          defender_stack_id?: string | null
          defender_strength_snapshot?: number
          fortification_bonus?: number
          id?: string
          luck_roll?: number
          post_action?: string | null
          resolved_at?: string | null
          result?: string
          seed?: number
          session_id?: string
          speech_morale_modifier?: number
          speech_text?: string | null
          turn_number?: number
        }
        Relationships: []
      }
      building_templates: {
        Row: {
          build_turns: number
          category: string
          cost_iron: number
          cost_stone: number
          cost_wealth: number
          cost_wood: number
          created_at: string
          description: string
          effects: NonNullable<Json>
          flavor_text: string | null
          id: string
          image_prompt: string | null
          is_unique: boolean
          level_data: NonNullable<Json>
          max_level: number
          name: string
          required_settlement_level: string
        }
        ComputedFields: never
        Insert: {
          build_turns?: number
          category?: string
          cost_iron?: number
          cost_stone?: number
          cost_wealth?: number
          cost_wood?: number
          created_at?: string
          description?: string
          effects?: NonNullable<Json>
          flavor_text?: string | null
          id?: string
          image_prompt?: string | null
          is_unique?: boolean
          level_data?: NonNullable<Json>
          max_level?: number
          name: string
          required_settlement_level?: string
        }
        Update: {
          build_turns?: number
          category?: string
          cost_iron?: number
          cost_stone?: number
          cost_wealth?: number
          cost_wood?: number
          created_at?: string
          description?: string
          effects?: NonNullable<Json>
          flavor_text?: string | null
          id?: string
          image_prompt?: string | null
          is_unique?: boolean
          level_data?: NonNullable<Json>
          max_level?: number
          name?: string
          required_settlement_level?: string
        }
        Relationships: []
      }
      chronicle_entries: {
        Row: {
          created_at: string
          epoch_style: string
          event_id: string | null
          highlights: Json | null
          id: string
          referenced_event_ids: string[] | null
          references: Json | null
          session_id: string
          source_type: string
          text: string
          title: string | null
          turn_from: number | null
          turn_to: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          epoch_style?: string
          event_id?: string | null
          highlights?: Json | null
          id?: string
          referenced_event_ids?: string[] | null
          references?: Json | null
          session_id: string
          source_type?: string
          text: string
          title?: string | null
          turn_from?: number | null
          turn_to?: number | null
        }
        Update: {
          created_at?: string
          epoch_style?: string
          event_id?: string | null
          highlights?: Json | null
          id?: string
          referenced_event_ids?: string[] | null
          references?: Json | null
          session_id?: string
          source_type?: string
          text?: string
          title?: string | null
          turn_from?: number | null
          turn_to?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chronicle_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chronicle_entries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chronicle_mentions: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          entry_id: string
          id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          entry_id: string
          id?: string
          session_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          entry_id?: string
          id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chronicle_mentions_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "chronicle_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chronicle_mentions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          birth_rate: number
          city_description_cached: string | null
          city_description_last_turn: number
          city_stability: number
          created_at: string
          culture_id: string | null
          custom_layers: boolean
          death_rate: number
          devastated_round: number | null
          development_level: number
          disease_level: number
          epidemic_active: boolean
          epidemic_turn_start: number | null
          famine_consecutive_turns: number
          famine_severity: number
          famine_turn: boolean
          flavor_prompt: string | null
          founded_parcel_index: number | null
          founded_round: number
          grid_x: number | null
          grid_y: number | null
          hosting_count: number
          housing_capacity: number
          id: string
          influence_score: number
          irrigation_level: number
          is_capital: boolean | null
          labor_allocation: NonNullable<Json>
          language_id: string | null
          last_migration_in: number
          last_migration_out: number
          last_tick_at: string | null
          last_turn_grain_cons: number
          last_turn_grain_prod: number
          last_turn_iron_prod: number
          last_turn_special_prod: number
          last_turn_stone_prod: number
          last_turn_wood_prod: number
          legitimacy: number
          level: string
          liberation_deadline_turn: number | null
          local_grain_reserve: number
          local_granary_capacity: number
          local_renown: number
          market_level: number
          max_districts: number
          migration_pressure: number
          military_garrison: number
          mobility_rate: number
          name: string
          occupation_loyalty: number | null
          occupation_turn: number | null
          occupied_by: string | null
          overcrowding_ratio: number
          owner_player: string
          population_burghers: number
          population_clerics: number
          population_peasants: number
          population_total: number
          population_warriors: number | null
          province: string | null
          province_id: string | null
          province_q: number
          province_r: number
          ration_policy: string
          ruins_note: string | null
          session_id: string
          settlement_level: string
          special_resource_type: string
          status: string
          tags: string[] | null
          temple_level: number
          trade_system_id: string | null
          uprising_cooldown_until: number
          vulnerability_score: number
        }
        ComputedFields: never
        Insert: {
          birth_rate?: number
          city_description_cached?: string | null
          city_description_last_turn?: number
          city_stability?: number
          created_at?: string
          culture_id?: string | null
          custom_layers?: boolean
          death_rate?: number
          devastated_round?: number | null
          development_level?: number
          disease_level?: number
          epidemic_active?: boolean
          epidemic_turn_start?: number | null
          famine_consecutive_turns?: number
          famine_severity?: number
          famine_turn?: boolean
          flavor_prompt?: string | null
          founded_parcel_index?: number | null
          founded_round?: number
          grid_x?: number | null
          grid_y?: number | null
          hosting_count?: number
          housing_capacity?: number
          id?: string
          influence_score?: number
          irrigation_level?: number
          is_capital?: boolean | null
          labor_allocation?: NonNullable<Json>
          language_id?: string | null
          last_migration_in?: number
          last_migration_out?: number
          last_tick_at?: string | null
          last_turn_grain_cons?: number
          last_turn_grain_prod?: number
          last_turn_iron_prod?: number
          last_turn_special_prod?: number
          last_turn_stone_prod?: number
          last_turn_wood_prod?: number
          legitimacy?: number
          level?: string
          liberation_deadline_turn?: number | null
          local_grain_reserve?: number
          local_granary_capacity?: number
          local_renown?: number
          market_level?: number
          max_districts?: number
          migration_pressure?: number
          military_garrison?: number
          mobility_rate?: number
          name: string
          occupation_loyalty?: number | null
          occupation_turn?: number | null
          occupied_by?: string | null
          overcrowding_ratio?: number
          owner_player: string
          population_burghers?: number
          population_clerics?: number
          population_peasants?: number
          population_total?: number
          population_warriors?: number | null
          province?: string | null
          province_id?: string | null
          province_q?: number
          province_r?: number
          ration_policy?: string
          ruins_note?: string | null
          session_id: string
          settlement_level?: string
          special_resource_type?: string
          status?: string
          tags?: string[] | null
          temple_level?: number
          trade_system_id?: string | null
          uprising_cooldown_until?: number
          vulnerability_score?: number
        }
        Update: {
          birth_rate?: number
          city_description_cached?: string | null
          city_description_last_turn?: number
          city_stability?: number
          created_at?: string
          culture_id?: string | null
          custom_layers?: boolean
          death_rate?: number
          devastated_round?: number | null
          development_level?: number
          disease_level?: number
          epidemic_active?: boolean
          epidemic_turn_start?: number | null
          famine_consecutive_turns?: number
          famine_severity?: number
          famine_turn?: boolean
          flavor_prompt?: string | null
          founded_parcel_index?: number | null
          founded_round?: number
          grid_x?: number | null
          grid_y?: number | null
          hosting_count?: number
          housing_capacity?: number
          id?: string
          influence_score?: number
          irrigation_level?: number
          is_capital?: boolean | null
          labor_allocation?: NonNullable<Json>
          language_id?: string | null
          last_migration_in?: number
          last_migration_out?: number
          last_tick_at?: string | null
          last_turn_grain_cons?: number
          last_turn_grain_prod?: number
          last_turn_iron_prod?: number
          last_turn_special_prod?: number
          last_turn_stone_prod?: number
          last_turn_wood_prod?: number
          legitimacy?: number
          level?: string
          liberation_deadline_turn?: number | null
          local_grain_reserve?: number
          local_granary_capacity?: number
          local_renown?: number
          market_level?: number
          max_districts?: number
          migration_pressure?: number
          military_garrison?: number
          mobility_rate?: number
          name?: string
          occupation_loyalty?: number | null
          occupation_turn?: number | null
          occupied_by?: string | null
          overcrowding_ratio?: number
          owner_player?: string
          population_burghers?: number
          population_clerics?: number
          population_peasants?: number
          population_total?: number
          population_warriors?: number | null
          province?: string | null
          province_id?: string | null
          province_q?: number
          province_r?: number
          ration_policy?: string
          ruins_note?: string | null
          session_id?: string
          settlement_level?: string
          special_resource_type?: string
          status?: string
          tags?: string[] | null
          temple_level?: number
          trade_system_id?: string | null
          uprising_cooldown_until?: number
          vulnerability_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "cities_culture_id_fkey"
            columns: ["culture_id"]
            isOneToOne: false
            referencedRelation: "cultures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cities_language_id_fkey"
            columns: ["language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cities_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cities_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cities_trade_system_id_fkey"
            columns: ["trade_system_id"]
            isOneToOne: false
            referencedRelation: "trade_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      city_buildings: {
        Row: {
          architectural_style: string | null
          build_duration: number
          build_started_turn: number
          building_tags: string[] | null
          category: string
          city_id: string
          completed_turn: number | null
          cost_iron: number
          cost_stone: number
          cost_wealth: number
          cost_wood: number
          created_at: string
          current_level: number
          description: string
          effects: NonNullable<Json>
          flavor_text: string | null
          founding_myth: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          is_ai_generated: boolean
          is_arena: boolean
          is_wonder: boolean
          level_data: NonNullable<Json>
          max_level: number
          name: string
          parcel_id: string | null
          session_id: string
          status: string
          template_id: string | null
          wonder_id: string | null
        }
        ComputedFields: never
        Insert: {
          architectural_style?: string | null
          build_duration?: number
          build_started_turn?: number
          building_tags?: string[] | null
          category?: string
          city_id: string
          completed_turn?: number | null
          cost_iron?: number
          cost_stone?: number
          cost_wealth?: number
          cost_wood?: number
          created_at?: string
          current_level?: number
          description?: string
          effects?: NonNullable<Json>
          flavor_text?: string | null
          founding_myth?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_ai_generated?: boolean
          is_arena?: boolean
          is_wonder?: boolean
          level_data?: NonNullable<Json>
          max_level?: number
          name: string
          parcel_id?: string | null
          session_id: string
          status?: string
          template_id?: string | null
          wonder_id?: string | null
        }
        Update: {
          architectural_style?: string | null
          build_duration?: number
          build_started_turn?: number
          building_tags?: string[] | null
          category?: string
          city_id?: string
          completed_turn?: number | null
          cost_iron?: number
          cost_stone?: number
          cost_wealth?: number
          cost_wood?: number
          created_at?: string
          current_level?: number
          description?: string
          effects?: NonNullable<Json>
          flavor_text?: string | null
          founding_myth?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_ai_generated?: boolean
          is_arena?: boolean
          is_wonder?: boolean
          level_data?: NonNullable<Json>
          max_level?: number
          name?: string
          parcel_id?: string | null
          session_id?: string
          status?: string
          template_id?: string | null
          wonder_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "city_buildings_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_buildings_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: false
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_buildings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_buildings_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "building_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      city_capital_stock: {
        Row: {
          city_id: string
          created_at: string
          detail: NonNullable<Json>
          id: string
          last_delta: number
          last_turn: number
          session_id: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          last_delta?: number
          last_turn?: number
          session_id: string
          stock?: number
          updated_at?: string
        }
        Update: {
          city_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          last_delta?: number
          last_turn?: number
          session_id?: string
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_capital_stock_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_capital_stock_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_districts: {
        Row: {
          basket_key: string | null
          basket_output: number
          basket_quality: number
          build_cost_stone: number
          build_cost_wealth: number
          build_cost_wood: number
          build_started_turn: number
          build_turns: number
          burgher_attraction: number
          city_id: string
          cleric_attraction: number
          completed_turn: number | null
          created_at: string
          current_population: number
          demand_bonus: number
          description: string | null
          district_type: string
          grain_modifier: number
          id: string
          image_url: string | null
          influence_modifier: number
          is_staffed: boolean
          military_attraction: number
          name: string
          parcel_id: string | null
          peasant_attraction: number
          population_capacity: number
          production_modifier: number
          session_id: string
          stability_modifier: number
          status: string
          wealth_modifier: number
        }
        ComputedFields: never
        Insert: {
          basket_key?: string | null
          basket_output?: number
          basket_quality?: number
          build_cost_stone?: number
          build_cost_wealth?: number
          build_cost_wood?: number
          build_started_turn?: number
          build_turns?: number
          burgher_attraction?: number
          city_id: string
          cleric_attraction?: number
          completed_turn?: number | null
          created_at?: string
          current_population?: number
          demand_bonus?: number
          description?: string | null
          district_type?: string
          grain_modifier?: number
          id?: string
          image_url?: string | null
          influence_modifier?: number
          is_staffed?: boolean
          military_attraction?: number
          name?: string
          parcel_id?: string | null
          peasant_attraction?: number
          population_capacity?: number
          production_modifier?: number
          session_id: string
          stability_modifier?: number
          status?: string
          wealth_modifier?: number
        }
        Update: {
          basket_key?: string | null
          basket_output?: number
          basket_quality?: number
          build_cost_stone?: number
          build_cost_wealth?: number
          build_cost_wood?: number
          build_started_turn?: number
          build_turns?: number
          burgher_attraction?: number
          city_id?: string
          cleric_attraction?: number
          completed_turn?: number | null
          created_at?: string
          current_population?: number
          demand_bonus?: number
          description?: string | null
          district_type?: string
          grain_modifier?: number
          id?: string
          image_url?: string | null
          influence_modifier?: number
          is_staffed?: boolean
          military_attraction?: number
          name?: string
          parcel_id?: string | null
          peasant_attraction?: number
          population_capacity?: number
          production_modifier?: number
          session_id?: string
          stability_modifier?: number
          status?: string
          wealth_modifier?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_districts_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_districts_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: false
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_districts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_economic_role_metrics: {
        Row: {
          city_id: string
          metrics: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          metrics: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          city_id?: string
          metrics?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_economic_role_metrics_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_economic_role_metrics_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_factions: {
        Row: {
          city_id: string
          created_at: string
          current_demand: string | null
          demand_urgency: number
          description: string | null
          faction_type: string
          id: string
          is_active: boolean
          leader_appointed_turn: number | null
          leader_name: string | null
          leader_trait: string | null
          loyalty: number
          power: number
          satisfaction: number
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          current_demand?: string | null
          demand_urgency?: number
          description?: string | null
          faction_type?: string
          id?: string
          is_active?: boolean
          leader_appointed_turn?: number | null
          leader_name?: string | null
          leader_trait?: string | null
          loyalty?: number
          power?: number
          satisfaction?: number
          session_id: string
          updated_at?: string
        }
        Update: {
          city_id?: string
          created_at?: string
          current_demand?: string | null
          demand_urgency?: number
          description?: string | null
          faction_type?: string
          id?: string
          is_active?: boolean
          leader_appointed_turn?: number | null
          leader_name?: string | null
          leader_trait?: string | null
          loyalty?: number
          power?: number
          satisfaction?: number
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_factions_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_factions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_founding_transfers: {
        Row: {
          city_id: string | null
          command_id: string
          created_at: string
          owner_player: string
          request_hash: string
          session_id: string
          settlers: number
          source_cells: NonNullable<Json>
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          command_id: string
          created_at?: string
          owner_player: string
          request_hash: string
          session_id: string
          settlers: number
          source_cells?: NonNullable<Json>
          turn_number: number
        }
        Update: {
          city_id?: string | null
          command_id?: string
          created_at?: string
          owner_player?: string
          request_hash?: string
          session_id?: string
          settlers?: number
          source_cells?: NonNullable<Json>
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_founding_transfers_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: true
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_founding_transfers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_good_balances: {
        Row: {
          balance: NonNullable<Json>
          city_id: string
          good_key: string
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          balance: NonNullable<Json>
          city_id: string
          good_key: string
          session_id: string
          turn_number: number
        }
        Update: {
          balance?: NonNullable<Json>
          city_id?: string
          good_key?: string
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_good_balances_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_good_balances_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "city_good_balances_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_hinterland_assignments: {
        Row: {
          city_id: string
          good_key: string
          hub_city_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          good_key: string
          hub_city_id: string
          session_id: string
        }
        Update: {
          city_id?: string
          good_key?: string
          hub_city_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_hinterland_assignments_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_hinterland_assignments_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "city_hinterland_assignments_hub_city_id_fkey"
            columns: ["hub_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_hinterland_assignments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_market_baskets: {
        Row: {
          auto_supply: number | null
          basket_key: string
          bonus_supply: number | null
          building_bonus: number
          city_id: string
          demand_detail: Json | null
          domestic_satisfaction: number | null
          export_surplus: number | null
          id: string
          local_demand: number | null
          local_supply: number | null
          market_access: number | null
          monetization: number | null
          player_name: string
          quality_weight: number | null
          recipe_bonus: number
          session_id: string
          turn_number: number | null
          unmet_demand: number
        }
        ComputedFields: never
        Insert: {
          auto_supply?: number | null
          basket_key: string
          bonus_supply?: number | null
          building_bonus?: number
          city_id: string
          demand_detail?: Json | null
          domestic_satisfaction?: number | null
          export_surplus?: number | null
          id?: string
          local_demand?: number | null
          local_supply?: number | null
          market_access?: number | null
          monetization?: number | null
          player_name: string
          quality_weight?: number | null
          recipe_bonus?: number
          session_id: string
          turn_number?: number | null
          unmet_demand?: number
        }
        Update: {
          auto_supply?: number | null
          basket_key?: string
          bonus_supply?: number | null
          building_bonus?: number
          city_id?: string
          demand_detail?: Json | null
          domestic_satisfaction?: number | null
          export_surplus?: number | null
          id?: string
          local_demand?: number | null
          local_supply?: number | null
          market_access?: number | null
          monetization?: number | null
          player_name?: string
          quality_weight?: number | null
          recipe_bonus?: number
          session_id?: string
          turn_number?: number | null
          unmet_demand?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_market_baskets_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_market_baskets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_market_summary: {
        Row: {
          avg_quality: number
          city_node_id: string
          demand_volume: number
          domestic_share: number
          good_key: string
          id: string
          import_share: number
          price_band: number
          price_numeric: number
          session_id: string
          supply_volume: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          avg_quality?: number
          city_node_id: string
          demand_volume?: number
          domestic_share?: number
          good_key: string
          id?: string
          import_share?: number
          price_band?: number
          price_numeric?: number
          session_id: string
          supply_volume?: number
          turn_number?: number
        }
        Update: {
          avg_quality?: number
          city_node_id?: string
          demand_volume?: number
          domestic_share?: number
          good_key?: string
          id?: string
          import_share?: number
          price_band?: number
          price_numeric?: number
          session_id?: string
          supply_volume?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_market_summary_city_node_id_fkey"
            columns: ["city_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_market_summary_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "city_market_summary_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_policies: {
        Row: {
          city_id: string
          created_at: string
          description: string | null
          enacted_by: string
          enacted_turn: number
          faction_impact: NonNullable<Json>
          grain_effect: number
          id: string
          is_active: boolean
          legitimacy_effect: number
          policy_category: string
          policy_key: string
          policy_value: string
          production_effect: number
          session_id: string
          stability_effect: number
          wealth_effect: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          description?: string | null
          enacted_by?: string
          enacted_turn?: number
          faction_impact?: NonNullable<Json>
          grain_effect?: number
          id?: string
          is_active?: boolean
          legitimacy_effect?: number
          policy_category?: string
          policy_key?: string
          policy_value?: string
          production_effect?: number
          session_id: string
          stability_effect?: number
          wealth_effect?: number
        }
        Update: {
          city_id?: string
          created_at?: string
          description?: string | null
          enacted_by?: string
          enacted_turn?: number
          faction_impact?: NonNullable<Json>
          grain_effect?: number
          id?: string
          is_active?: boolean
          legitimacy_effect?: number
          policy_category?: string
          policy_key?: string
          policy_value?: string
          production_effect?: number
          session_id?: string
          stability_effect?: number
          wealth_effect?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_policies_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_policies_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_population_ledger: {
        Row: {
          births: number
          city_id: string
          created_at: string
          deaths: number
          emigration: number
          extraordinary_losses: number
          id: string
          intercity_immigration: number
          local_immigration: number
          population_after: number
          population_before: number
          session_id: string
          turn_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          births?: number
          city_id: string
          created_at?: string
          deaths?: number
          emigration?: number
          extraordinary_losses?: number
          id?: string
          intercity_immigration?: number
          local_immigration?: number
          population_after?: number
          population_before?: number
          session_id: string
          turn_number: number
          updated_at?: string
        }
        Update: {
          births?: number
          city_id?: string
          created_at?: string
          deaths?: number
          emigration?: number
          extraordinary_losses?: number
          id?: string
          intercity_immigration?: number
          local_immigration?: number
          population_after?: number
          population_before?: number
          session_id?: string
          turn_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_population_ledger_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_population_ledger_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_rumors: {
        Row: {
          city_id: string
          city_name: string
          created_at: string
          created_by: string
          draft_expires_turn: number | null
          entity_refs: Json | null
          id: string
          is_draft: boolean
          related_event_id: string | null
          related_world_event_id: string | null
          session_id: string
          text: string
          tone_tag: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          city_name: string
          created_at?: string
          created_by?: string
          draft_expires_turn?: number | null
          entity_refs?: Json | null
          id?: string
          is_draft?: boolean
          related_event_id?: string | null
          related_world_event_id?: string | null
          session_id: string
          text: string
          tone_tag?: string
          turn_number?: number
        }
        Update: {
          city_id?: string
          city_name?: string
          created_at?: string
          created_by?: string
          draft_expires_turn?: number | null
          entity_refs?: Json | null
          id?: string
          is_draft?: boolean
          related_event_id?: string | null
          related_world_event_id?: string | null
          session_id?: string
          text?: string
          tone_tag?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "city_rumors_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_rumors_related_event_id_fkey"
            columns: ["related_event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_rumors_related_world_event_id_fkey"
            columns: ["related_world_event_id"]
            isOneToOne: false
            referencedRelation: "world_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_rumors_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_states: {
        Row: {
          created_at: string
          id: string
          influence_p1: number
          influence_p2: number
          mood: string
          name: string
          session_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          influence_p1?: number
          influence_p2?: number
          mood?: string
          name: string
          session_id: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          influence_p1?: number
          influence_p2?: number
          mood?: string
          name?: string
          session_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_states_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      city_uprisings: {
        Row: {
          advisor_analysis: string | null
          chosen_concession: string | null
          city_id: string
          created_at: string
          crowd_text: string | null
          demands: NonNullable<Json>
          effects_applied: Json | null
          escalation_level: number
          id: string
          player_name: string
          player_response_text: string | null
          resolved_turn: number | null
          session_id: string
          status: string
          turn_triggered: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisor_analysis?: string | null
          chosen_concession?: string | null
          city_id: string
          created_at?: string
          crowd_text?: string | null
          demands?: NonNullable<Json>
          effects_applied?: Json | null
          escalation_level?: number
          id?: string
          player_name: string
          player_response_text?: string | null
          resolved_turn?: number | null
          session_id: string
          status?: string
          turn_triggered?: number
          updated_at?: string
        }
        Update: {
          advisor_analysis?: string | null
          chosen_concession?: string | null
          city_id?: string
          created_at?: string
          crowd_text?: string | null
          demands?: NonNullable<Json>
          effects_applied?: Json | null
          escalation_level?: number
          id?: string
          player_name?: string
          player_response_text?: string | null
          resolved_turn?: number | null
          session_id?: string
          status?: string
          turn_triggered?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_uprisings_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_uprisings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      civ_identity: {
        Row: {
          building_tags: string[]
          cavalry_bonus: number
          created_at: string
          culture_tags: string[]
          diplomacy_modifier: number
          display_name: string | null
          economic_focus: string
          extracted_at: string
          extraction_model: string | null
          flavor_summary: string | null
          fortification_bonus: number
          grain_modifier: number
          id: string
          initial_burgher_ratio: number
          initial_cleric_ratio: number
          iron_modifier: number
          military_doctrine: string
          militia_unit_desc: string | null
          militia_unit_name: string | null
          mobilization_speed: number
          morale_modifier: number
          player_name: string
          pop_growth_modifier: number
          production_modifier: number
          professional_unit_desc: string | null
          professional_unit_name: string | null
          research_modifier: number
          session_id: string
          society_structure: string
          source_description: string | null
          special_buildings: NonNullable<Json>
          stability_modifier: number
          stone_modifier: number
          trade_modifier: number
          updated_at: string
          urban_style: string
          wealth_modifier: number
          wood_modifier: number
        }
        ComputedFields: never
        Insert: {
          building_tags?: string[]
          cavalry_bonus?: number
          created_at?: string
          culture_tags?: string[]
          diplomacy_modifier?: number
          display_name?: string | null
          economic_focus?: string
          extracted_at?: string
          extraction_model?: string | null
          flavor_summary?: string | null
          fortification_bonus?: number
          grain_modifier?: number
          id?: string
          initial_burgher_ratio?: number
          initial_cleric_ratio?: number
          iron_modifier?: number
          military_doctrine?: string
          militia_unit_desc?: string | null
          militia_unit_name?: string | null
          mobilization_speed?: number
          morale_modifier?: number
          player_name: string
          pop_growth_modifier?: number
          production_modifier?: number
          professional_unit_desc?: string | null
          professional_unit_name?: string | null
          research_modifier?: number
          session_id: string
          society_structure?: string
          source_description?: string | null
          special_buildings?: NonNullable<Json>
          stability_modifier?: number
          stone_modifier?: number
          trade_modifier?: number
          updated_at?: string
          urban_style?: string
          wealth_modifier?: number
          wood_modifier?: number
        }
        Update: {
          building_tags?: string[]
          cavalry_bonus?: number
          created_at?: string
          culture_tags?: string[]
          diplomacy_modifier?: number
          display_name?: string | null
          economic_focus?: string
          extracted_at?: string
          extraction_model?: string | null
          flavor_summary?: string | null
          fortification_bonus?: number
          grain_modifier?: number
          id?: string
          initial_burgher_ratio?: number
          initial_cleric_ratio?: number
          iron_modifier?: number
          military_doctrine?: string
          militia_unit_desc?: string | null
          militia_unit_name?: string | null
          mobilization_speed?: number
          morale_modifier?: number
          player_name?: string
          pop_growth_modifier?: number
          production_modifier?: number
          professional_unit_desc?: string | null
          professional_unit_name?: string | null
          research_modifier?: number
          session_id?: string
          society_structure?: string
          source_description?: string | null
          special_buildings?: NonNullable<Json>
          stability_modifier?: number
          stone_modifier?: number
          trade_modifier?: number
          updated_at?: string
          urban_style?: string
          wealth_modifier?: number
          wood_modifier?: number
        }
        Relationships: [
          {
            foreignKeyName: "civ_identity_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      civ_influence: {
        Row: {
          created_at: string
          cultural_score: number | null
          diplomatic_score: number
          id: string
          law_stability_score: number
          military_score: number
          player_name: string
          reputation_score: number
          session_id: string
          territorial_score: number
          total_influence: number
          trade_score: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cultural_score?: number | null
          diplomatic_score?: number
          id?: string
          law_stability_score?: number
          military_score?: number
          player_name: string
          reputation_score?: number
          session_id: string
          territorial_score?: number
          total_influence?: number
          trade_score?: number
          turn_number?: number
        }
        Update: {
          created_at?: string
          cultural_score?: number | null
          diplomatic_score?: number
          id?: string
          law_stability_score?: number
          military_score?: number
          player_name?: string
          reputation_score?: number
          session_id?: string
          territorial_score?: number
          total_influence?: number
          trade_score?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "civ_influence_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      civ_tensions: {
        Row: {
          border_proximity: number
          broken_treaties: number
          conflicting_alliances: number
          created_at: string
          crisis_triggered: boolean
          id: string
          military_diff: number
          player_a: string
          player_b: string
          prestige_reduction: number
          session_id: string
          total_tension: number
          trade_embargo: number
          turn_number: number
          war_roll_result: number | null
          war_roll_triggered: boolean
        }
        ComputedFields: never
        Insert: {
          border_proximity?: number
          broken_treaties?: number
          conflicting_alliances?: number
          created_at?: string
          crisis_triggered?: boolean
          id?: string
          military_diff?: number
          player_a: string
          player_b: string
          prestige_reduction?: number
          session_id: string
          total_tension?: number
          trade_embargo?: number
          turn_number?: number
          war_roll_result?: number | null
          war_roll_triggered?: boolean
        }
        Update: {
          border_proximity?: number
          broken_treaties?: number
          conflicting_alliances?: number
          created_at?: string
          crisis_triggered?: boolean
          id?: string
          military_diff?: number
          player_a?: string
          player_b?: string
          prestige_reduction?: number
          session_id?: string
          total_tension?: number
          trade_embargo?: number
          turn_number?: number
          war_roll_result?: number | null
          war_roll_triggered?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "civ_tensions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      civilizations: {
        Row: {
          ai_personality: string | null
          architectural_style: string | null
          civ_bonuses: NonNullable<Json>
          civ_name: string
          core_myth: string | null
          created_at: string
          cultural_quirk: string | null
          id: string
          is_ai: boolean
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          ai_personality?: string | null
          architectural_style?: string | null
          civ_bonuses?: NonNullable<Json>
          civ_name?: string
          core_myth?: string | null
          created_at?: string
          cultural_quirk?: string | null
          id?: string
          is_ai?: boolean
          player_name: string
          session_id: string
        }
        Update: {
          ai_personality?: string | null
          architectural_style?: string | null
          civ_bonuses?: NonNullable<Json>
          civ_name?: string
          core_myth?: string | null
          created_at?: string
          cultural_quirk?: string | null
          id?: string
          is_ai?: boolean
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "civilizations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      construction_allocations: {
        Row: {
          building_id: string | null
          city_id: string
          command_id: string
          created_at: string
          draws: NonNullable<Json>
          gold_paid: number
          id: string
          player_name: string
          production_paid: number
          requirement: NonNullable<Json>
          session_id: string
          status: string
          turn_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          building_id?: string | null
          city_id: string
          command_id: string
          created_at?: string
          draws: NonNullable<Json>
          gold_paid: number
          id?: string
          player_name: string
          production_paid: number
          requirement: NonNullable<Json>
          session_id: string
          status?: string
          turn_number: number
          updated_at?: string
        }
        Update: {
          building_id?: string | null
          city_id?: string
          command_id?: string
          created_at?: string
          draws?: NonNullable<Json>
          gold_paid?: number
          id?: string
          player_name?: string
          production_paid?: number
          requirement?: NonNullable<Json>
          session_id?: string
          status?: string
          turn_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "construction_allocations_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "construction_allocations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      council_evaluations: {
        Row: {
          created_at: string
          id: string
          minister_diplomacy: string | null
          minister_interior: string | null
          minister_trade: string | null
          minister_war: string | null
          player_name: string
          round_number: number
          round_summary: string
          session_id: string
          strategic_outlook: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          minister_diplomacy?: string | null
          minister_interior?: string | null
          minister_trade?: string | null
          minister_war?: string | null
          player_name: string
          round_number: number
          round_summary: string
          session_id: string
          strategic_outlook?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          minister_diplomacy?: string | null
          minister_interior?: string | null
          minister_trade?: string | null
          minister_war?: string | null
          player_name?: string
          round_number?: number
          round_summary?: string
          session_id?: string
          strategic_outlook?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "council_evaluations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          ai_description: string | null
          created_at: string
          description: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          name: string
          ruler_player: string | null
          session_id: string
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_description?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          name: string
          ruler_player?: string | null
          session_id: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          ai_description?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          name?: string
          ruler_player?: string | null
          session_id?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "countries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      crop_plantings: {
        Row: {
          created_at: string
          id: string
          kind: string
          micro_x: number
          micro_y: number
          owner_player: string
          parcel_id: string
          planted_turn: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          micro_x: number
          micro_y: number
          owner_player: string
          parcel_id: string
          planted_turn: number
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          micro_x?: number
          micro_y?: number
          owner_player?: string
          parcel_id?: string
          planted_turn?: number
          session_id?: string
        }
        Relationships: []
      }
      cultures: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          session_id: string
          values_text: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          session_id: string
          values_text?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          session_id?: string
          values_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cultures_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      declarations: {
        Row: {
          ai_generated: boolean
          created_at: string
          declaration_type: string
          effects: Json | null
          epic_text: string | null
          id: string
          original_text: string
          player_name: string
          session_id: string
          source_notes: string | null
          status: string
          target_city_ids: string[] | null
          target_empire_ids: string[] | null
          title: string | null
          tone: string
          turn_number: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          ai_generated?: boolean
          created_at?: string
          declaration_type?: string
          effects?: Json | null
          epic_text?: string | null
          id?: string
          original_text: string
          player_name: string
          session_id: string
          source_notes?: string | null
          status?: string
          target_city_ids?: string[] | null
          target_empire_ids?: string[] | null
          title?: string | null
          tone?: string
          turn_number?: number
          visibility?: string
        }
        Update: {
          ai_generated?: boolean
          created_at?: string
          declaration_type?: string
          effects?: Json | null
          epic_text?: string | null
          id?: string
          original_text?: string
          player_name?: string
          session_id?: string
          source_notes?: string | null
          status?: string
          target_city_ids?: string[] | null
          target_empire_ids?: string[] | null
          title?: string | null
          tone?: string
          turn_number?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "declarations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      demand_baskets: {
        Row: {
          basket_key: string
          city_id: string
          fulfillment_type: string
          id: string
          min_quality: number
          preferred_quality: number
          quantity_fulfilled: number
          quantity_needed: number
          satisfaction_score: number
          session_id: string
          tier: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          basket_key: string
          city_id: string
          fulfillment_type?: string
          id?: string
          min_quality?: number
          preferred_quality?: number
          quantity_fulfilled?: number
          quantity_needed?: number
          satisfaction_score?: number
          session_id: string
          tier?: number
          turn_number?: number
        }
        Update: {
          basket_key?: string
          city_id?: string
          fulfillment_type?: string
          id?: string
          min_quality?: number
          preferred_quality?: number
          quantity_fulfilled?: number
          quantity_needed?: number
          satisfaction_score?: number
          session_id?: string
          tier?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "demand_baskets_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_baskets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomacy_messages: {
        Row: {
          action_tag: string | null
          created_at: string
          id: string
          leak_chance: number
          message_tag: string | null
          message_text: string
          processed_for_memory_turn: number | null
          room_id: string
          secrecy: string
          sender: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          action_tag?: string | null
          created_at?: string
          id?: string
          leak_chance?: number
          message_tag?: string | null
          message_text: string
          processed_for_memory_turn?: number | null
          room_id: string
          secrecy?: string
          sender: string
          sender_type?: string
        }
        Update: {
          action_tag?: string | null
          created_at?: string
          id?: string
          leak_chance?: number
          message_tag?: string | null
          message_text?: string
          processed_for_memory_turn?: number | null
          room_id?: string
          secrecy?: string
          sender?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "diplomacy_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "diplomacy_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomacy_rooms: {
        Row: {
          created_at: string
          id: string
          npc_city_state_id: string | null
          participant_a: string
          participant_b: string
          room_type: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          npc_city_state_id?: string | null
          participant_a: string
          participant_b: string
          room_type?: string
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          npc_city_state_id?: string | null
          participant_a?: string
          participant_b?: string
          room_type?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diplomacy_rooms_npc_city_state_id_fkey"
            columns: ["npc_city_state_id"]
            isOneToOne: false
            referencedRelation: "city_states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diplomacy_rooms_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomatic_memory: {
        Row: {
          created_at: string
          decay_rate: number
          detail: string
          faction_a: string
          faction_b: string
          id: string
          importance: number
          is_active: boolean
          memory_type: string
          session_id: string
          source_event_id: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decay_rate?: number
          detail?: string
          faction_a: string
          faction_b: string
          id?: string
          importance?: number
          is_active?: boolean
          memory_type?: string
          session_id: string
          source_event_id?: string | null
          turn_number?: number
        }
        Update: {
          created_at?: string
          decay_rate?: number
          detail?: string
          faction_a?: string
          faction_b?: string
          id?: string
          importance?: number
          is_active?: boolean
          memory_type?: string
          session_id?: string
          source_event_id?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "diplomatic_memory_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diplomatic_memory_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomatic_pacts: {
        Row: {
          accepted_turn: number | null
          ai_narrative: string | null
          created_at: string
          effects: NonNullable<Json>
          ended_turn: number | null
          expires_turn: number | null
          id: string
          pact_type: string
          party_a: string
          party_b: string
          proclamation_text: string | null
          proposed_by: string
          proposed_turn: number
          session_id: string
          status: string
          target_party: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_turn?: number | null
          ai_narrative?: string | null
          created_at?: string
          effects?: NonNullable<Json>
          ended_turn?: number | null
          expires_turn?: number | null
          id?: string
          pact_type?: string
          party_a: string
          party_b: string
          proclamation_text?: string | null
          proposed_by: string
          proposed_turn?: number
          session_id: string
          status?: string
          target_party?: string | null
          updated_at?: string
        }
        Update: {
          accepted_turn?: number | null
          ai_narrative?: string | null
          created_at?: string
          effects?: NonNullable<Json>
          ended_turn?: number | null
          expires_turn?: number | null
          id?: string
          pact_type?: string
          party_a?: string
          party_b?: string
          proclamation_text?: string | null
          proposed_by?: string
          proposed_turn?: number
          session_id?: string
          status?: string
          target_party?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diplomatic_pacts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomatic_relations: {
        Row: {
          betrayal_score: number
          cooperation_score: number
          created_at: string
          dependency: number
          faction_a: string
          faction_b: string
          fear: number
          grievance: number
          id: string
          ideological_alignment: number
          last_updated_turn: number
          overall_disposition: number
          session_id: string
          trust: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          betrayal_score?: number
          cooperation_score?: number
          created_at?: string
          dependency?: number
          faction_a: string
          faction_b: string
          fear?: number
          grievance?: number
          id?: string
          ideological_alignment?: number
          last_updated_turn?: number
          overall_disposition?: number
          session_id: string
          trust?: number
          updated_at?: string
        }
        Update: {
          betrayal_score?: number
          cooperation_score?: number
          created_at?: string
          dependency?: number
          faction_a?: string
          faction_b?: string
          fear?: number
          grievance?: number
          id?: string
          ideological_alignment?: number
          last_updated_turn?: number
          overall_disposition?: number
          session_id?: string
          trust?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diplomatic_relations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      diplomatic_treaties: {
        Row: {
          cancelled_turn: number | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          player_a: string
          player_b: string
          session_id: string
          signed_turn: number | null
          status: string
          treaty_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_turn?: number | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          player_a: string
          player_b: string
          session_id: string
          signed_turn?: number | null
          status?: string
          treaty_type: string
          updated_at?: string
        }
        Update: {
          cancelled_turn?: number | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          player_a?: string
          player_b?: string
          session_id?: string
          signed_turn?: number | null
          status?: string
          treaty_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      discoveries: {
        Row: {
          discovered_at: string
          entity_id: string
          entity_type: string
          id: string
          player_name: string
          session_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          discovered_at?: string
          entity_id: string
          entity_type: string
          id?: string
          player_name: string
          session_id: string
          source?: string
        }
        Update: {
          discovered_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          player_name?: string
          session_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "discoveries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_management_reports: {
        Row: {
          player_name: string
          report: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          player_name: string
          report: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          player_name?: string
          report?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "economy_management_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_overrides: {
        Row: {
          created_at: string
          description: string | null
          id: string
          override_key: string
          override_value: NonNullable<Json>
          session_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          override_key: string
          override_value?: NonNullable<Json>
          session_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          override_key?: string
          override_value?: NonNullable<Json>
          session_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "economy_overrides_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_recompute_locks: {
        Row: {
          created_at: string
          locked_at: string
          locked_by: string | null
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          locked_at?: string
          locked_by?: string | null
          session_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          locked_at?: string
          locked_by?: string | null
          session_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      economy_turn_ledgers: {
        Row: {
          committed: boolean
          committed_result: Json | null
          created_at: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          committed?: boolean
          committed_result?: Json | null
          created_at?: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          committed?: boolean
          committed_result?: Json | null
          created_at?: string
          result?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "economy_turn_ledgers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      editor_batches: {
        Row: {
          created_at: string
          id: string
          plan: NonNullable<Json>
          request_id: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan: NonNullable<Json>
          request_id: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          plan?: NonNullable<Json>
          request_id?: string
          result?: NonNullable<Json>
          session_id?: string
          turn_number?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editor_batches_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      encyclopedia_images: {
        Row: {
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
          id: string
          image_prompt: string | null
          image_url: string
          image_version: number
          is_primary: boolean
          kind: string
          model_meta: Json | null
          session_id: string
          source_turn: number | null
          storage_path: string | null
          style_preset: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          entity_id: string
          entity_type: string
          id?: string
          image_prompt?: string | null
          image_url: string
          image_version?: number
          is_primary?: boolean
          kind?: string
          model_meta?: Json | null
          session_id: string
          source_turn?: number | null
          storage_path?: string | null
          style_preset?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          entity_id?: string
          entity_type?: string
          id?: string
          image_prompt?: string | null
          image_url?: string
          image_version?: number
          is_primary?: boolean
          kind?: string
          model_meta?: Json | null
          session_id?: string
          source_turn?: number | null
          storage_path?: string | null
          style_preset?: string
        }
        Relationships: [
          {
            foreignKeyName: "encyclopedia_images_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_contributions: {
        Row: {
          accepted_at: string | null
          ai_expanded_text: string | null
          author_player: string
          content_text: string
          content_type: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          image_prompt: string | null
          image_url: string | null
          session_id: string
          status: string
          title: string | null
          updated_at: string
          vote_threshold: number
          votes_no: string[] | null
          votes_yes: string[] | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          ai_expanded_text?: string | null
          author_player: string
          content_text: string
          content_type?: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          session_id: string
          status?: string
          title?: string | null
          updated_at?: string
          vote_threshold?: number
          votes_no?: string[] | null
          votes_yes?: string[] | null
        }
        Update: {
          accepted_at?: string | null
          ai_expanded_text?: string | null
          author_player?: string
          content_text?: string
          content_type?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          session_id?: string
          status?: string
          title?: string | null
          updated_at?: string
          vote_threshold?: number
          votes_no?: string[] | null
          votes_yes?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_contributions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_links: {
        Row: {
          created_at: string
          from_entity_id: string
          from_entity_type: string
          id: string
          label: string | null
          link_type: string
          session_id: string
          to_entity_id: string
          to_entity_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_entity_id: string
          from_entity_type: string
          id?: string
          label?: string | null
          link_type?: string
          session_id: string
          to_entity_id: string
          to_entity_type: string
        }
        Update: {
          created_at?: string
          from_entity_id?: string
          from_entity_type?: string
          id?: string
          label?: string | null
          link_type?: string
          session_id?: string
          to_entity_id?: string
          to_entity_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_links_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_stats: {
        Row: {
          entity_id: string
          entity_type: string
          id: string
          session_id: string
          source_turn: number
          stat_key: string
          stat_unit: string | null
          stat_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          entity_id: string
          entity_type: string
          id?: string
          session_id: string
          source_turn?: number
          stat_key: string
          stat_unit?: string | null
          stat_value?: string
          updated_at?: string
        }
        Update: {
          entity_id?: string
          entity_type?: string
          id?: string
          session_id?: string
          source_turn?: number
          stat_key?: string
          stat_unit?: string | null
          stat_value?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_stats_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_traits: {
        Row: {
          created_at: string
          description: string | null
          entity_id: string | null
          entity_name: string
          entity_type: string
          id: string
          intensity: number
          is_active: boolean
          session_id: string
          source_event_id: string | null
          source_id: string | null
          source_turn: number
          source_type: string | null
          trait_category: string
          trait_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_name: string
          entity_type: string
          id?: string
          intensity?: number
          is_active?: boolean
          session_id: string
          source_event_id?: string | null
          source_id?: string | null
          source_turn?: number
          source_type?: string | null
          trait_category: string
          trait_text: string
        }
        Update: {
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_name?: string
          entity_type?: string
          id?: string
          intensity?: number
          is_active?: boolean
          session_id?: string
          source_event_id?: string | null
          source_id?: string | null
          source_turn?: number
          source_type?: string | null
          trait_category?: string
          trait_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_traits_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_traits_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_annotations: {
        Row: {
          author: string
          created_at: string
          event_id: string
          id: string
          note_text: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          event_id: string
          id?: string
          note_text: string
          visibility?: string
        }
        Update: {
          author?: string
          created_at?: string
          event_id?: string
          id?: string
          note_text?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_annotations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_entity_links: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          event_id: string
          id: string
          link_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          event_id: string
          id?: string
          link_type?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          event_id?: string
          id?: string
          link_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_entity_links_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "world_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_narratives: {
        Row: {
          created_at: string
          epoch_style: string
          event_id: string
          id: string
          is_canon: boolean
          key_quotes: string[] | null
          narrative_text: string
          references: Json | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          epoch_style?: string
          event_id: string
          id?: string
          is_canon?: boolean
          key_quotes?: string[] | null
          narrative_text: string
          references?: Json | null
          version?: number
        }
        Update: {
          created_at?: string
          epoch_style?: string
          event_id?: string
          id?: string
          is_canon?: boolean
          key_quotes?: string[] | null
          narrative_text?: string
          references?: Json | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_narratives_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_responses: {
        Row: {
          created_at: string
          event_id: string
          id: string
          note: string
          player: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          note: string
          player: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          note?: string
          player?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_responses_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
        ]
      }
      expeditions: {
        Row: {
          created_at: string
          expedition_type: string
          id: string
          launched_turn: number
          narrative: string | null
          player_name: string
          resolved_turn: number | null
          result_region_id: string | null
          session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expedition_type?: string
          id?: string
          launched_turn: number
          narrative?: string | null
          player_name: string
          resolved_turn?: number | null
          result_region_id?: string | null
          session_id: string
          status?: string
        }
        Update: {
          created_at?: string
          expedition_type?: string
          id?: string
          launched_turn?: number
          narrative?: string | null
          player_name?: string
          resolved_turn?: number | null
          result_region_id?: string | null
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "expeditions_result_region_id_fkey"
            columns: ["result_region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expeditions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_intents: {
        Row: {
          created_at: string
          created_turn: number
          faction_name: string
          id: string
          intent_type: string
          priority: number
          reasoning: string | null
          resolved_turn: number | null
          session_id: string
          status: string
          target_faction: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_turn?: number
          faction_name: string
          id?: string
          intent_type: string
          priority?: number
          reasoning?: string | null
          resolved_turn?: number | null
          session_id: string
          status?: string
          target_faction?: string | null
        }
        Update: {
          created_at?: string
          created_turn?: number
          faction_name?: string
          id?: string
          intent_type?: string
          priority?: number
          reasoning?: string | null
          resolved_turn?: number | null
          session_id?: string
          status?: string
          target_faction?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "faction_intents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      famous_good_history: {
        Row: {
          city_id: string
          good_key: string
          reputation: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          good_key: string
          reputation: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          city_id?: string
          good_key?: string
          reputation?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "famous_good_history_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "famous_good_history_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "famous_good_history_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      famous_goods: {
        Row: {
          city_id: string
          good_key: string
          reputation: NonNullable<Json>
          session_id: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          good_key: string
          reputation: NonNullable<Json>
          session_id: string
        }
        Update: {
          city_id?: string
          good_key?: string
          reputation?: NonNullable<Json>
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "famous_goods_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "famous_goods_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "famous_goods_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      farm_fields: {
        Row: {
          created_at: string
          created_turn: number
          farm_parcel_id: string
          field_parcel_id: string
          id: string
          owner_player: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_turn?: number
          farm_parcel_id: string
          field_parcel_id: string
          id?: string
          owner_player: string
          session_id: string
        }
        Update: {
          created_at?: string
          created_turn?: number
          farm_parcel_id?: string
          field_parcel_id?: string
          id?: string
          owner_player?: string
          session_id?: string
        }
        Relationships: []
      }
      feed_comments: {
        Row: {
          comment_text: string
          created_at: string
          id: string
          player_name: string
          session_id: string
          target_id: string
          target_type: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          comment_text: string
          created_at?: string
          id?: string
          player_name: string
          session_id: string
          target_id: string
          target_type?: string
          turn_number?: number
        }
        Update: {
          comment_text?: string
          created_at?: string
          id?: string
          player_name?: string
          session_id?: string
          target_id?: string
          target_type?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "feed_comments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          player_name: string
          session_id: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          player_name: string
          session_id: string
          target_id: string
          target_type?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          player_name?: string
          session_id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reactions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      field_battles: {
        Row: {
          attacker_player: string
          attacker_stack_id: string
          battlefield: NonNullable<Json>
          created_at: string
          defender_player: string
          defender_stack_id: string
          finished_at: string | null
          id: string
          last_report: Json | null
          meta: NonNullable<Json>
          orders: NonNullable<Json>
          ready: NonNullable<Json>
          rev: number
          round: number
          session_id: string
          started_turn: number
          status: string
          units: Json | null
        }
        ComputedFields: never
        Insert: {
          attacker_player: string
          attacker_stack_id: string
          battlefield: NonNullable<Json>
          created_at?: string
          defender_player: string
          defender_stack_id: string
          finished_at?: string | null
          id?: string
          last_report?: Json | null
          meta?: NonNullable<Json>
          orders?: NonNullable<Json>
          ready?: NonNullable<Json>
          rev?: number
          round?: number
          session_id: string
          started_turn: number
          status?: string
          units?: Json | null
        }
        Update: {
          attacker_player?: string
          attacker_stack_id?: string
          battlefield?: NonNullable<Json>
          created_at?: string
          defender_player?: string
          defender_stack_id?: string
          finished_at?: string | null
          id?: string
          last_report?: Json | null
          meta?: NonNullable<Json>
          orders?: NonNullable<Json>
          ready?: NonNullable<Json>
          rev?: number
          round?: number
          session_id?: string
          started_turn?: number
          status?: string
          units?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "field_battles_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_accounts: {
        Row: {
          balance: number
          city_group: boolean
          city_id: string | null
          controller_user_id: string
          created_at: string
          id: string
          label: string
          organization_kind: string | null
          owner_kind: string
          sector: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          city_group?: boolean
          city_id?: string | null
          controller_user_id: string
          created_at?: string
          id?: string
          label: string
          organization_kind?: string | null
          owner_kind: string
          sector: string
          session_id: string
        }
        Update: {
          balance?: number
          city_group?: boolean
          city_id?: string | null
          controller_user_id?: string
          created_at?: string
          id?: string
          label?: string
          organization_kind?: string | null
          owner_kind?: string
          sector?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_accounts_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_accounts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_cash_tax_flows: {
        Row: {
          assessed: number
          city_id: string
          created_at: string
          payer_account_id: string | null
          pillar: string
          session_id: string
          settled: number
          state_transfer_id: string | null
          status: string
          turn_number: number
          unpaid: number
        }
        ComputedFields: never
        Insert: {
          assessed: number
          city_id: string
          created_at?: string
          payer_account_id?: string | null
          pillar: string
          session_id: string
          settled: number
          state_transfer_id?: string | null
          status: string
          turn_number: number
          unpaid: number
        }
        Update: {
          assessed?: number
          city_id?: string
          created_at?: string
          payer_account_id?: string | null
          pillar?: string
          session_id?: string
          settled?: number
          state_transfer_id?: string | null
          status?: string
          turn_number?: number
          unpaid?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_cash_tax_flows_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_cash_tax_flows_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_cash_tax_flows_session_id_payer_account_id_fkey"
            columns: ["session_id", "payer_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["session_id", "id"]
          },
          {
            foreignKeyName: "financial_cash_tax_flows_state_transfer_id_fkey"
            columns: ["state_transfer_id"]
            isOneToOne: false
            referencedRelation: "financial_state_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_commands: {
        Row: {
          actor_user_id: string
          arguments: NonNullable<Json>
          command_id: string
          command_type: string
          result: NonNullable<Json>
          session_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id: string
          arguments: NonNullable<Json>
          command_id: string
          command_type: string
          result: NonNullable<Json>
          session_id: string
        }
        Update: {
          actor_user_id?: string
          arguments?: NonNullable<Json>
          command_id?: string
          command_type?: string
          result?: NonNullable<Json>
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_commands_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_entries: {
        Row: {
          account_id: string
          balance_after: number
          delta: number
          session_id: string
          transfer_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          balance_after: number
          delta: number
          session_id: string
          transfer_id: string
        }
        Update: {
          account_id?: string
          balance_after?: number
          delta?: number
          session_id?: string
          transfer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_entries_session_id_account_id_fkey"
            columns: ["session_id", "account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["session_id", "id"]
          },
          {
            foreignKeyName: "financial_entries_session_id_transfer_id_fkey"
            columns: ["session_id", "transfer_id"]
            isOneToOne: false
            referencedRelation: "financial_transfers"
            referencedColumns: ["session_id", "id"]
          },
        ]
      }
      financial_purchase_flows: {
        Row: {
          bill: number
          city_id: string
          consumed: number
          created_at: string
          good_key: string
          seller_city_id: string | null
          session_id: string
          settled: number
          status: string
          transfer_id: string | null
          turn_number: number
          unit_price: number | null
          unpaid: number
        }
        ComputedFields: never
        Insert: {
          bill: number
          city_id: string
          consumed: number
          created_at?: string
          good_key: string
          seller_city_id?: string | null
          session_id: string
          settled: number
          status: string
          transfer_id?: string | null
          turn_number: number
          unit_price?: number | null
          unpaid: number
        }
        Update: {
          bill?: number
          city_id?: string
          consumed?: number
          created_at?: string
          good_key?: string
          seller_city_id?: string | null
          session_id?: string
          settled?: number
          status?: string
          transfer_id?: string | null
          turn_number?: number
          unit_price?: number | null
          unpaid?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_purchase_flows_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_purchase_flows_seller_city_id_fkey"
            columns: ["seller_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_purchase_flows_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_purchase_flows_session_id_transfer_id_fkey"
            columns: ["session_id", "transfer_id"]
            isOneToOne: false
            referencedRelation: "financial_transfers"
            referencedColumns: ["session_id", "id"]
          },
        ]
      }
      financial_state_transfers: {
        Row: {
          account_balance_after: number
          account_id: string
          actor_user_id: string
          amount: number
          command_id: string
          created_at: string
          direction: string
          id: string
          purpose: string | null
          realm_id: string
          session_id: string
          state_gold_after: number
          state_gold_before: number
        }
        ComputedFields: never
        Insert: {
          account_balance_after: number
          account_id: string
          actor_user_id: string
          amount: number
          command_id: string
          created_at?: string
          direction: string
          id?: string
          purpose?: string | null
          realm_id: string
          session_id: string
          state_gold_after: number
          state_gold_before: number
        }
        Update: {
          account_balance_after?: number
          account_id?: string
          actor_user_id?: string
          amount?: number
          command_id?: string
          created_at?: string
          direction?: string
          id?: string
          purpose?: string | null
          realm_id?: string
          session_id?: string
          state_gold_after?: number
          state_gold_before?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_state_transfers_realm_id_fkey"
            columns: ["realm_id"]
            isOneToOne: false
            referencedRelation: "realm_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_state_transfers_session_id_account_id_fkey"
            columns: ["session_id", "account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["session_id", "id"]
          },
          {
            foreignKeyName: "financial_state_transfers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transfers: {
        Row: {
          actor_user_id: string
          amount: number
          command_id: string
          created_at: string
          destination_account_id: string
          id: string
          session_id: string
          source_account_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id: string
          amount: number
          command_id: string
          created_at?: string
          destination_account_id: string
          id?: string
          session_id: string
          source_account_id: string
        }
        Update: {
          actor_user_id?: string
          amount?: number
          command_id?: string
          created_at?: string
          destination_account_id?: string
          id?: string
          session_id?: string
          source_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transfers_session_id_destination_account_id_fkey"
            columns: ["session_id", "destination_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["session_id", "id"]
          },
          {
            foreignKeyName: "financial_transfers_session_id_source_account_id_fkey"
            columns: ["session_id", "source_account_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["session_id", "id"]
          },
        ]
      }
      financial_turn_flows: {
        Row: {
          city_id: string
          created_at: string
          flow_type: string
          requested: number
          session_id: string
          settled: number
          status: string
          transfer_id: string | null
          turn_number: number
          unpaid: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          flow_type: string
          requested: number
          session_id: string
          settled: number
          status: string
          transfer_id?: string | null
          turn_number: number
          unpaid: number
        }
        Update: {
          city_id?: string
          created_at?: string
          flow_type?: string
          requested?: number
          session_id?: string
          settled?: number
          status?: string
          transfer_id?: string | null
          turn_number?: number
          unpaid?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_turn_flows_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_turn_flows_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_turn_flows_session_id_transfer_id_fkey"
            columns: ["session_id", "transfer_id"]
            isOneToOne: false
            referencedRelation: "financial_transfers"
            referencedColumns: ["session_id", "id"]
          },
        ]
      }
      flow_paths: {
        Row: {
          bottleneck_cost: number | null
          bottleneck_hex: Json | null
          computed_turn: number
          created_at: string
          flow_type: string
          hex_path: NonNullable<Json>
          id: string
          is_dirty: boolean
          node_a: string
          node_b: string
          path_cells: Json | null
          path_length: number
          route_id: string | null
          session_id: string
          total_cost: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bottleneck_cost?: number | null
          bottleneck_hex?: Json | null
          computed_turn?: number
          created_at?: string
          flow_type?: string
          hex_path?: NonNullable<Json>
          id?: string
          is_dirty?: boolean
          node_a: string
          node_b: string
          path_cells?: Json | null
          path_length?: number
          route_id?: string | null
          session_id: string
          total_cost?: number
          updated_at?: string
        }
        Update: {
          bottleneck_cost?: number | null
          bottleneck_hex?: Json | null
          computed_turn?: number
          created_at?: string
          flow_type?: string
          hex_path?: NonNullable<Json>
          id?: string
          is_dirty?: boolean
          node_a?: string
          node_b?: string
          path_cells?: Json | null
          path_length?: number
          route_id?: string | null
          session_id?: string
          total_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flow_paths_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "province_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flow_paths_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "v_route_with_state"
            referencedColumns: ["route_id"]
          },
          {
            foreignKeyName: "flow_paths_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      food_specializations: {
        Row: {
          chosen_turn: number
          owner_player: string
          resource_key: string
          session_id: string
          site_parcel_id: string
          source_micro_x: number
          source_micro_y: number
          stock_cost: number
          stock_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chosen_turn: number
          owner_player: string
          resource_key: string
          session_id: string
          site_parcel_id: string
          source_micro_x: number
          source_micro_y: number
          stock_cost?: number
          stock_mode?: string
          updated_at?: string
        }
        Update: {
          chosen_turn?: number
          owner_player?: string
          resource_key?: string
          session_id?: string
          site_parcel_id?: string
          source_micro_x?: number
          source_micro_y?: number
          stock_cost?: number
          stock_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      game_chat: {
        Row: {
          channel: string
          created_at: string
          id: string
          message: string
          player_name: string
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          message: string
          player_name: string
          session_id: string
          turn_number?: number
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          message?: string
          player_name?: string
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_chat_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_events: {
        Row: {
          actor_type: string
          armies_involved: string[] | null
          attacker_city_id: string | null
          casualties: string | null
          caused_by_event_id: string | null
          city_id: string | null
          command_id: string | null
          confirmed: boolean
          created_at: string
          defender_city_id: string | null
          devastation_duration: number | null
          event_type: string
          id: string
          importance: string
          location: string | null
          note: string | null
          player: string
          processed_at: string | null
          processing_started_at: string | null
          reference: NonNullable<Json>
          result: string | null
          secondary_city_id: string | null
          session_id: string
          terms_summary: string | null
          treaty_type: string | null
          truth_state: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          actor_type?: string
          armies_involved?: string[] | null
          attacker_city_id?: string | null
          casualties?: string | null
          caused_by_event_id?: string | null
          city_id?: string | null
          command_id?: string | null
          confirmed?: boolean
          created_at?: string
          defender_city_id?: string | null
          devastation_duration?: number | null
          event_type: string
          id?: string
          importance?: string
          location?: string | null
          note?: string | null
          player: string
          processed_at?: string | null
          processing_started_at?: string | null
          reference?: NonNullable<Json>
          result?: string | null
          secondary_city_id?: string | null
          session_id: string
          terms_summary?: string | null
          treaty_type?: string | null
          truth_state?: string
          turn_number?: number
        }
        Update: {
          actor_type?: string
          armies_involved?: string[] | null
          attacker_city_id?: string | null
          casualties?: string | null
          caused_by_event_id?: string | null
          city_id?: string | null
          command_id?: string | null
          confirmed?: boolean
          created_at?: string
          defender_city_id?: string | null
          devastation_duration?: number | null
          event_type?: string
          id?: string
          importance?: string
          location?: string | null
          note?: string | null
          player?: string
          processed_at?: string | null
          processing_started_at?: string | null
          reference?: NonNullable<Json>
          result?: string | null
          secondary_city_id?: string | null
          session_id?: string
          terms_summary?: string | null
          treaty_type?: string | null
          truth_state?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_events_attacker_city_id_fkey"
            columns: ["attacker_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_events_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_events_defender_city_id_fkey"
            columns: ["defender_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_events_secondary_city_id_fkey"
            columns: ["secondary_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_memberships: {
        Row: {
          id: string
          joined_at: string
          player_name: string
          role: string
          session_id: string
          setup_status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          player_name: string
          role?: string
          session_id: string
          setup_status?: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          player_name?: string
          role?: string
          session_id?: string
          setup_status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_memberships_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_players: {
        Row: {
          created_at: string
          id: string
          player_name: string
          player_number: number
          session_id: string
          turn_closed: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          player_name: string
          player_number: number
          session_id: string
          turn_closed?: boolean
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          player_name?: string
          player_number?: number
          session_id?: string
          turn_closed?: boolean
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_players_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_records: {
        Row: {
          battle_id: string | null
          category: string
          created_at: string
          description: string
          discipline_id: string | null
          discipline_name: string | null
          entity_id: string | null
          entity_name: string
          entity_type: string
          festival_id: string | null
          festival_name: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          margin: number | null
          player_name: string
          portrait_url: string | null
          previous_record: number | null
          record_type: string
          score: number | null
          session_id: string
          title: string
          turn_number: number
          wiki_entry_id: string | null
          world_event_id: string | null
        }
        ComputedFields: never
        Insert: {
          battle_id?: string | null
          category?: string
          created_at?: string
          description: string
          discipline_id?: string | null
          discipline_name?: string | null
          entity_id?: string | null
          entity_name: string
          entity_type?: string
          festival_id?: string | null
          festival_name?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          margin?: number | null
          player_name: string
          portrait_url?: string | null
          previous_record?: number | null
          record_type?: string
          score?: number | null
          session_id: string
          title: string
          turn_number?: number
          wiki_entry_id?: string | null
          world_event_id?: string | null
        }
        Update: {
          battle_id?: string | null
          category?: string
          created_at?: string
          description?: string
          discipline_id?: string | null
          discipline_name?: string | null
          entity_id?: string | null
          entity_name?: string
          entity_type?: string
          festival_id?: string | null
          festival_name?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          margin?: number | null
          player_name?: string
          portrait_url?: string | null
          previous_record?: number | null
          record_type?: string
          score?: number | null
          session_id?: string
          title?: string
          turn_number?: number
          wiki_entry_id?: string | null
          world_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_records_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      game_sessions: {
        Row: {
          created_at: string
          created_by: string | null
          current_era: string
          current_turn: number
          epoch_style: string
          game_mode: string
          id: string
          init_status: string
          init_step: string | null
          max_players: number
          parcel_economy_version: number
          player1_name: string
          player2_name: string
          private_cash_version: number
          resolving_turn: number | null
          room_code: string
          tier: string
          turn_closed_p1: boolean
          turn_closed_p2: boolean
          victory_data: Json | null
          victory_status: string | null
          victory_winner: string | null
          world_seed: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          current_era?: string
          current_turn?: number
          epoch_style?: string
          game_mode?: string
          id?: string
          init_status?: string
          init_step?: string | null
          max_players?: number
          parcel_economy_version?: number
          player1_name?: string
          player2_name?: string
          private_cash_version?: number
          resolving_turn?: number | null
          room_code: string
          tier?: string
          turn_closed_p1?: boolean
          turn_closed_p2?: boolean
          victory_data?: Json | null
          victory_status?: string | null
          victory_winner?: string | null
          world_seed?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          current_era?: string
          current_turn?: number
          epoch_style?: string
          game_mode?: string
          id?: string
          init_status?: string
          init_step?: string | null
          max_players?: number
          parcel_economy_version?: number
          player1_name?: string
          player2_name?: string
          private_cash_version?: number
          resolving_turn?: number | null
          room_code?: string
          tier?: string
          turn_closed_p1?: boolean
          turn_closed_p2?: boolean
          victory_data?: Json | null
          victory_status?: string | null
          victory_winner?: string | null
          world_seed?: string | null
        }
        Relationships: []
      }
      game_style_settings: {
        Row: {
          default_style_preset: string
          id: string
          lore_bible: string | null
          prompt_rules: string | null
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          default_style_preset?: string
          id?: string
          lore_bible?: string | null
          prompt_rules?: string | null
          session_id: string
          updated_at?: string
        }
        Update: {
          default_style_preset?: string
          id?: string
          lore_bible?: string | null
          prompt_rules?: string | null
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_style_settings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_bids: {
        Row: {
          city_id: string
          created_at: string
          cultural_score: number
          diplomatic_support: NonNullable<Json>
          festival_id: string
          gold_invested: number
          hosting_legacy_bonus: number
          id: string
          influence_invested: number
          is_winner: boolean
          logistics_score: number
          pitch_text: string | null
          player_name: string
          session_id: string
          stability_score: number
          total_bid_score: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          cultural_score?: number
          diplomatic_support?: NonNullable<Json>
          festival_id: string
          gold_invested?: number
          hosting_legacy_bonus?: number
          id?: string
          influence_invested?: number
          is_winner?: boolean
          logistics_score?: number
          pitch_text?: string | null
          player_name: string
          session_id: string
          stability_score?: number
          total_bid_score?: number
        }
        Update: {
          city_id?: string
          created_at?: string
          cultural_score?: number
          diplomatic_support?: NonNullable<Json>
          festival_id?: string
          gold_invested?: number
          hosting_legacy_bonus?: number
          id?: string
          influence_invested?: number
          is_winner?: boolean
          logistics_score?: number
          pitch_text?: string | null
          player_name?: string
          session_id?: string
          stability_score?: number
          total_bid_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_bids_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_bids_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_bids_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_comments: {
        Row: {
          created_at: string
          festival_id: string
          id: string
          message: string
          player_name: string
          reply_to_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          festival_id: string
          id?: string
          message: string
          player_name: string
          reply_to_id?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          festival_id?: string
          id?: string
          message?: string
          player_name?: string
          reply_to_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_comments_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_comments_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "games_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_comments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_discipline_reveals: {
        Row: {
          created_at: string
          crowd_reactions: Json | null
          discipline_id: string
          festival_id: string
          id: string
          medal_snapshot: Json | null
          resolved_at: string | null
          reveal_script: Json | null
          session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crowd_reactions?: Json | null
          discipline_id: string
          festival_id: string
          id?: string
          medal_snapshot?: Json | null
          resolved_at?: string | null
          reveal_script?: Json | null
          session_id: string
          status?: string
        }
        Update: {
          created_at?: string
          crowd_reactions?: Json | null
          discipline_id?: string
          festival_id?: string
          id?: string
          medal_snapshot?: Json | null
          resolved_at?: string | null
          reveal_script?: Json | null
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_discipline_reveals_discipline_id_fkey"
            columns: ["discipline_id"]
            isOneToOne: false
            referencedRelation: "games_disciplines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_discipline_reveals_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_discipline_reveals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_disciplines: {
        Row: {
          category: string
          description: string | null
          icon_emoji: string
          id: string
          key: string
          name: string
          prestige_weight: number
          primary_stat: string
          reveal_order: number | null
          secondary_stat: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          description?: string | null
          icon_emoji?: string
          id?: string
          key: string
          name: string
          prestige_weight?: number
          primary_stat?: string
          reveal_order?: number | null
          secondary_stat?: string | null
        }
        Update: {
          category?: string
          description?: string | null
          icon_emoji?: string
          id?: string
          key?: string
          name?: string
          prestige_weight?: number
          primary_stat?: string
          reveal_order?: number | null
          secondary_stat?: string | null
        }
        Relationships: []
      }
      games_festivals: {
        Row: {
          announced_turn: number
          arena_building_id: string | null
          best_athlete_id: string | null
          candidacy_deadline_turn: number | null
          concluded_turn: number | null
          created_at: string
          description: string | null
          effects_applied: boolean
          festival_results: Json | null
          festival_type: string
          finals_turn: number | null
          host_city_id: string | null
          host_economic_result: Json | null
          host_effects_applied: boolean
          host_player: string | null
          host_selection_method: string
          id: string
          incident_chance: number
          is_global: boolean
          most_popular_id: string | null
          name: string
          newspaper_report: string | null
          prestige_pool: number
          reveal_phase: string | null
          reveal_script: Json | null
          session_id: string
          status: string
          total_investment_gold: number
        }
        ComputedFields: never
        Insert: {
          announced_turn?: number
          arena_building_id?: string | null
          best_athlete_id?: string | null
          candidacy_deadline_turn?: number | null
          concluded_turn?: number | null
          created_at?: string
          description?: string | null
          effects_applied?: boolean
          festival_results?: Json | null
          festival_type?: string
          finals_turn?: number | null
          host_city_id?: string | null
          host_economic_result?: Json | null
          host_effects_applied?: boolean
          host_player?: string | null
          host_selection_method?: string
          id?: string
          incident_chance?: number
          is_global?: boolean
          most_popular_id?: string | null
          name: string
          newspaper_report?: string | null
          prestige_pool?: number
          reveal_phase?: string | null
          reveal_script?: Json | null
          session_id: string
          status?: string
          total_investment_gold?: number
        }
        Update: {
          announced_turn?: number
          arena_building_id?: string | null
          best_athlete_id?: string | null
          candidacy_deadline_turn?: number | null
          concluded_turn?: number | null
          created_at?: string
          description?: string | null
          effects_applied?: boolean
          festival_results?: Json | null
          festival_type?: string
          finals_turn?: number | null
          host_city_id?: string | null
          host_economic_result?: Json | null
          host_effects_applied?: boolean
          host_player?: string | null
          host_selection_method?: string
          id?: string
          incident_chance?: number
          is_global?: boolean
          most_popular_id?: string | null
          name?: string
          newspaper_report?: string | null
          prestige_pool?: number
          reveal_phase?: string | null
          reveal_script?: Json | null
          session_id?: string
          status?: string
          total_investment_gold?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_festivals_arena_building_id_fkey"
            columns: ["arena_building_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_festivals_best_athlete_id_fkey"
            columns: ["best_athlete_id"]
            isOneToOne: false
            referencedRelation: "games_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_festivals_host_city_id_fkey"
            columns: ["host_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_festivals_most_popular_id_fkey"
            columns: ["most_popular_id"]
            isOneToOne: false
            referencedRelation: "games_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_festivals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_incidents: {
        Row: {
          created_at: string
          description: string
          effects: NonNullable<Json>
          festival_id: string
          id: string
          incident_type: string
          instigator_player: string | null
          session_id: string
          severity: string
          target_participant_id: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          effects?: NonNullable<Json>
          festival_id: string
          id?: string
          incident_type: string
          instigator_player?: string | null
          session_id: string
          severity?: string
          target_participant_id?: string | null
          turn_number?: number
        }
        Update: {
          created_at?: string
          description?: string
          effects?: NonNullable<Json>
          festival_id?: string
          id?: string
          incident_type?: string
          instigator_player?: string | null
          session_id?: string
          severity?: string
          target_participant_id?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_incidents_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_incidents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_incidents_target_participant_id_fkey"
            columns: ["target_participant_id"]
            isOneToOne: false
            referencedRelation: "games_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      games_intrigues: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          discovered: boolean
          effects: NonNullable<Json>
          festival_id: string
          gold_spent: number
          id: string
          player_name: string
          session_id: string
          success: boolean | null
          target_participant_id: string | null
          target_player: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          discovered?: boolean
          effects?: NonNullable<Json>
          festival_id: string
          gold_spent?: number
          id?: string
          player_name: string
          session_id: string
          success?: boolean | null
          target_participant_id?: string | null
          target_player?: string | null
          turn_number?: number
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          discovered?: boolean
          effects?: NonNullable<Json>
          festival_id?: string
          gold_spent?: number
          id?: string
          player_name?: string
          session_id?: string
          success?: boolean | null
          target_participant_id?: string | null
          target_player?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_intrigues_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_intrigues_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_intrigues_target_participant_id_fkey"
            columns: ["target_participant_id"]
            isOneToOne: false
            referencedRelation: "games_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      games_live_feed: {
        Row: {
          created_at: string
          discipline_id: string | null
          drama_level: number
          feed_type: string
          festival_id: string
          id: string
          participant_id: string | null
          roll_value: number | null
          sequence_num: number
          session_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discipline_id?: string | null
          drama_level?: number
          feed_type?: string
          festival_id: string
          id?: string
          participant_id?: string | null
          roll_value?: number | null
          sequence_num?: number
          session_id: string
          text: string
        }
        Update: {
          created_at?: string
          discipline_id?: string | null
          drama_level?: number
          feed_type?: string
          festival_id?: string
          id?: string
          participant_id?: string | null
          roll_value?: number | null
          sequence_num?: number
          session_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_live_feed_discipline_id_fkey"
            columns: ["discipline_id"]
            isOneToOne: false
            referencedRelation: "games_disciplines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_live_feed_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_live_feed_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      games_participants: {
        Row: {
          agility: number
          athlete_name: string
          background: string | null
          charisma: number
          city_id: string | null
          city_infrastructure_bonus: number
          civ_modifier: number
          created_at: string
          crowd_popularity: number
          endurance: number
          festival_id: string
          form: string
          great_person_id: string | null
          id: string
          is_legend: boolean
          morale_modifier: number
          player_name: string
          session_id: string
          sponsor_player: string | null
          strength: number
          student_id: string | null
          tactics: number
          total_medals: number
          training_bonus: number
          traits: string[]
        }
        ComputedFields: never
        Insert: {
          agility?: number
          athlete_name: string
          background?: string | null
          charisma?: number
          city_id?: string | null
          city_infrastructure_bonus?: number
          civ_modifier?: number
          created_at?: string
          crowd_popularity?: number
          endurance?: number
          festival_id: string
          form?: string
          great_person_id?: string | null
          id?: string
          is_legend?: boolean
          morale_modifier?: number
          player_name: string
          session_id: string
          sponsor_player?: string | null
          strength?: number
          student_id?: string | null
          tactics?: number
          total_medals?: number
          training_bonus?: number
          traits?: string[]
        }
        Update: {
          agility?: number
          athlete_name?: string
          background?: string | null
          charisma?: number
          city_id?: string | null
          city_infrastructure_bonus?: number
          civ_modifier?: number
          created_at?: string
          crowd_popularity?: number
          endurance?: number
          festival_id?: string
          form?: string
          great_person_id?: string | null
          id?: string
          is_legend?: boolean
          morale_modifier?: number
          player_name?: string
          session_id?: string
          sponsor_player?: string | null
          strength?: number
          student_id?: string | null
          tactics?: number
          total_medals?: number
          training_bonus?: number
          traits?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "games_participants_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_participants_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_participants_great_person_id_fkey"
            columns: ["great_person_id"]
            isOneToOne: false
            referencedRelation: "great_persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "academy_students"
            referencedColumns: ["id"]
          },
        ]
      }
      games_qualifications: {
        Row: {
          created_at: string
          discipline_key: string
          festival_id: string
          id: string
          player_name: string
          rank: number
          score: number
          selected: boolean
          session_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discipline_key: string
          festival_id: string
          id?: string
          player_name: string
          rank?: number
          score?: number
          selected?: boolean
          session_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          discipline_key?: string
          festival_id?: string
          id?: string
          player_name?: string
          rank?: number
          score?: number
          selected?: boolean
          session_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_qualifications_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_qualifications_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_qualifications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "academy_students"
            referencedColumns: ["id"]
          },
        ]
      }
      games_results: {
        Row: {
          base_score: number
          bonus_score: number
          created_at: string
          discipline_id: string
          festival_id: string
          id: string
          medal: string | null
          participant_id: string
          performance_description: string | null
          rank: number | null
          session_id: string
          total_score: number
          variance_score: number
        }
        ComputedFields: never
        Insert: {
          base_score?: number
          bonus_score?: number
          created_at?: string
          discipline_id: string
          festival_id: string
          id?: string
          medal?: string | null
          participant_id: string
          performance_description?: string | null
          rank?: number | null
          session_id: string
          total_score?: number
          variance_score?: number
        }
        Update: {
          base_score?: number
          bonus_score?: number
          created_at?: string
          discipline_id?: string
          festival_id?: string
          id?: string
          medal?: string | null
          participant_id?: string
          performance_description?: string | null
          rank?: number | null
          session_id?: string
          total_score?: number
          variance_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "games_results_discipline_id_fkey"
            columns: ["discipline_id"]
            isOneToOne: false
            referencedRelation: "games_disciplines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_results_festival_id_fkey"
            columns: ["festival_id"]
            isOneToOne: false
            referencedRelation: "games_festivals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_results_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "games_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "games_results_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      generals: {
        Row: {
          bio: string | null
          created_at: string
          flavor_trait: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          name: string
          player_name: string
          session_id: string
          skill: number
          traits: Json | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          flavor_trait?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          name: string
          player_name: string
          session_id: string
          skill?: number
          traits?: Json | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          flavor_trait?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          name?: string
          player_name?: string
          session_id?: string
          skill?: number
          traits?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "generals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      geology_seeds: {
        Row: {
          created_at: string
          salt: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          salt?: string
          session_id: string
        }
        Update: {
          created_at?: string
          salt?: string
          session_id?: string
        }
        Relationships: []
      }
      gladiator_records: {
        Row: {
          academy_id: string
          cause_of_death: string | null
          created_at: string
          crowd_favor: number
          died_turn: number | null
          fights: number
          id: string
          injuries: number
          is_icon: boolean
          kills: number
          session_id: string
          status: string
          student_id: string
          victories: number
        }
        ComputedFields: never
        Insert: {
          academy_id: string
          cause_of_death?: string | null
          created_at?: string
          crowd_favor?: number
          died_turn?: number | null
          fights?: number
          id?: string
          injuries?: number
          is_icon?: boolean
          kills?: number
          session_id: string
          status?: string
          student_id: string
          victories?: number
        }
        Update: {
          academy_id?: string
          cause_of_death?: string | null
          created_at?: string
          crowd_favor?: number
          died_turn?: number | null
          fights?: number
          id?: string
          injuries?: number
          is_icon?: boolean
          kills?: number
          session_id?: string
          status?: string
          student_id?: string
          victories?: number
        }
        Relationships: [
          {
            foreignKeyName: "gladiator_records_academy_id_fkey"
            columns: ["academy_id"]
            isOneToOne: false
            referencedRelation: "academies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gladiator_records_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gladiator_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "academy_students"
            referencedColumns: ["id"]
          },
        ]
      }
      good_variants: {
        Row: {
          created_at: string
          cultural_origin: string | null
          description: string | null
          display_name: string
          id: string
          parent_good_key: string
          prestige_modifier: number
          quality_modifier: number
          variant_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cultural_origin?: string | null
          description?: string | null
          display_name?: string
          id?: string
          parent_good_key: string
          prestige_modifier?: number
          quality_modifier?: number
          variant_key: string
        }
        Update: {
          created_at?: string
          cultural_origin?: string | null
          description?: string | null
          display_name?: string
          id?: string
          parent_good_key?: string
          prestige_modifier?: number
          quality_modifier?: number
          variant_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "good_variants_parent_good_key_fkey"
            columns: ["parent_good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
        ]
      }
      goods: {
        Row: {
          base_price_band: number
          base_price_numeric: number
          category: string
          created_at: string
          demand_basket: string | null
          description: string | null
          display_name: string
          friction_profile: NonNullable<Json>
          icon: string | null
          id: string
          key: string
          market_tier: string
          production_stage: string
          storable: boolean
          substitution_map: Json | null
        }
        ComputedFields: never
        Insert: {
          base_price_band?: number
          base_price_numeric?: number
          category?: string
          created_at?: string
          demand_basket?: string | null
          description?: string | null
          display_name?: string
          friction_profile?: NonNullable<Json>
          icon?: string | null
          id?: string
          key: string
          market_tier?: string
          production_stage?: string
          storable?: boolean
          substitution_map?: Json | null
        }
        Update: {
          base_price_band?: number
          base_price_numeric?: number
          category?: string
          created_at?: string
          demand_basket?: string | null
          description?: string | null
          display_name?: string
          friction_profile?: NonNullable<Json>
          icon?: string | null
          id?: string
          key?: string
          market_tier?: string
          production_stage?: string
          storable?: boolean
          substitution_map?: Json | null
        }
        Relationships: []
      }
      great_persons: {
        Row: {
          bio: string | null
          born_round: number
          city_id: string | null
          created_at: string
          died_round: number | null
          exceptional_prompt: string | null
          flavor_trait: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          is_alive: boolean
          name: string
          person_type: string
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          born_round?: number
          city_id?: string | null
          created_at?: string
          died_round?: number | null
          exceptional_prompt?: string | null
          flavor_trait?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_alive?: boolean
          name: string
          person_type?: string
          player_name: string
          session_id: string
        }
        Update: {
          bio?: string | null
          born_round?: number
          city_id?: string | null
          created_at?: string
          died_round?: number | null
          exceptional_prompt?: string | null
          flavor_trait?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_alive?: boolean
          name?: string
          person_type?: string
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "great_persons_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "great_persons_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      heritage_effects: {
        Row: {
          created_at: string
          description: string | null
          effect_target: string | null
          effect_type: string
          effect_value: number
          id: string
          lineage_id: string
          lineage_label: string
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          effect_target?: string | null
          effect_type: string
          effect_value: number
          id?: string
          lineage_id: string
          lineage_label: string
          player_name: string
          session_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          effect_target?: string | null
          effect_type?: string
          effect_value?: number
          id?: string
          lineage_id?: string
          lineage_label?: string
          player_name?: string
          session_id?: string
        }
        Relationships: []
      }
      hex_population: {
        Row: {
          carrying_capacity: number
          created_at: string
          id: string
          last_resolved_turn: number
          mobile_population: number
          q: number
          r: number
          rural_population: number
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carrying_capacity?: number
          created_at?: string
          id?: string
          last_resolved_turn?: number
          mobile_population?: number
          q: number
          r: number
          rural_population?: number
          session_id: string
          updated_at?: string
        }
        Update: {
          carrying_capacity?: number
          created_at?: string
          id?: string
          last_resolved_turn?: number
          mobile_population?: number
          q?: number
          r?: number
          rural_population?: number
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hex_population_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      import_sources: {
        Row: {
          created_at: string
          created_by_user_id: string | null
          id: string
          parsed_chronicles_count: number | null
          parsed_events_count: number | null
          raw_text: string
          session_id: string
          source_type: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          parsed_chronicles_count?: number | null
          parsed_events_count?: number | null
          raw_text: string
          session_id: string
          source_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          parsed_chronicles_count?: number | null
          parsed_events_count?: number | null
          raw_text?: string
          session_id?: string
          source_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_sources_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_reports: {
        Row: {
          created_at: string
          created_round: number
          id: string
          is_rumor_public: boolean
          report_text: string
          secrecy_level: string
          session_id: string
          source_type: string
          target_entity: string
          visible_to: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_round?: number
          id?: string
          is_rumor_public?: boolean
          report_text: string
          secrecy_level?: string
          session_id: string
          source_type?: string
          target_entity: string
          visible_to: string
        }
        Update: {
          created_at?: string
          created_round?: number
          id?: string
          is_rumor_public?: boolean
          report_text?: string
          secrecy_level?: string
          session_id?: string
          source_type?: string
          target_entity?: string
          visible_to?: string
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      languages: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          phonetics: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          phonetics?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          phonetics?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "languages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      laws: {
        Row: {
          ai_epic_text: string | null
          created_at: string
          enacted_turn: number
          full_text: string
          id: string
          is_active: boolean
          law_name: string
          player_name: string
          repealed_turn: number | null
          session_id: string
          structured_effects: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          ai_epic_text?: string | null
          created_at?: string
          enacted_turn?: number
          full_text: string
          id?: string
          is_active?: boolean
          law_name: string
          player_name: string
          repealed_turn?: number | null
          session_id: string
          structured_effects?: NonNullable<Json>
        }
        Update: {
          ai_epic_text?: string | null
          created_at?: string
          enacted_turn?: number
          full_text?: string
          id?: string
          is_active?: boolean
          law_name?: string
          player_name?: string
          repealed_turn?: number | null
          session_id?: string
          structured_effects?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "laws_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      league_matches: {
        Row: {
          attendance: number | null
          away_score: number | null
          away_team_id: string
          created_at: string
          highlight_text: string | null
          home_score: number | null
          home_team_id: string
          id: string
          match_events: Json | null
          played_turn: number | null
          round_number: number
          season_id: string
          session_id: string
          status: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          attendance?: number | null
          away_score?: number | null
          away_team_id: string
          created_at?: string
          highlight_text?: string | null
          home_score?: number | null
          home_team_id: string
          id?: string
          match_events?: Json | null
          played_turn?: number | null
          round_number: number
          season_id: string
          session_id: string
          status?: string
          turn_number: number
        }
        Update: {
          attendance?: number | null
          away_score?: number | null
          away_team_id?: string
          created_at?: string
          highlight_text?: string | null
          home_score?: number | null
          home_team_id?: string
          id?: string
          match_events?: Json | null
          played_turn?: number | null
          round_number?: number
          season_id?: string
          session_id?: string
          status?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "league_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_matches_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      league_players: {
        Row: {
          age: number
          aggression: number | null
          assists: number | null
          association_id: string | null
          bio: string | null
          birth_turn: number
          condition: number
          created_at: string
          death_cause: string | null
          death_turn: number | null
          form: number
          goals: number
          goals_scored: number | null
          id: string
          injury_severity: string
          injury_turns: number
          is_captain: boolean | null
          is_dead: boolean
          is_injured: boolean | null
          leadership: number | null
          matches_played: number | null
          name: string
          overall_rating: number
          peak_age: number
          portrait_url: string | null
          position: string
          red_cards: number | null
          season_rating_avg: number
          session_id: string
          speed: number | null
          stamina: number | null
          strength: number | null
          talent_potential: number
          team_id: string
          technique: number | null
          yellow_cards: number | null
        }
        ComputedFields: never
        Insert: {
          age?: number
          aggression?: number | null
          assists?: number | null
          association_id?: string | null
          bio?: string | null
          birth_turn?: number
          condition?: number
          created_at?: string
          death_cause?: string | null
          death_turn?: number | null
          form?: number
          goals?: number
          goals_scored?: number | null
          id?: string
          injury_severity?: string
          injury_turns?: number
          is_captain?: boolean | null
          is_dead?: boolean
          is_injured?: boolean | null
          leadership?: number | null
          matches_played?: number | null
          name: string
          overall_rating?: number
          peak_age?: number
          portrait_url?: string | null
          position?: string
          red_cards?: number | null
          season_rating_avg?: number
          session_id: string
          speed?: number | null
          stamina?: number | null
          strength?: number | null
          talent_potential?: number
          team_id: string
          technique?: number | null
          yellow_cards?: number | null
        }
        Update: {
          age?: number
          aggression?: number | null
          assists?: number | null
          association_id?: string | null
          bio?: string | null
          birth_turn?: number
          condition?: number
          created_at?: string
          death_cause?: string | null
          death_turn?: number | null
          form?: number
          goals?: number
          goals_scored?: number | null
          id?: string
          injury_severity?: string
          injury_turns?: number
          is_captain?: boolean | null
          is_dead?: boolean
          is_injured?: boolean | null
          leadership?: number | null
          matches_played?: number | null
          name?: string
          overall_rating?: number
          peak_age?: number
          portrait_url?: string | null
          position?: string
          red_cards?: number | null
          season_rating_avg?: number
          session_id?: string
          speed?: number | null
          stamina?: number | null
          strength?: number | null
          talent_potential?: number
          team_id?: string
          technique?: number | null
          yellow_cards?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "league_players_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "sports_associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_players_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      league_seasons: {
        Row: {
          best_defense_team_id: string | null
          champion_team_id: string | null
          created_at: string
          current_round: number
          ended_turn: number | null
          id: string
          league_tier: number
          matches_per_round: number
          playoff_bracket: Json | null
          playoff_status: string
          promotion_count: number
          relegation_count: number
          season_number: number
          session_id: string
          started_turn: number
          status: string
          top_scorer_player_id: string | null
          total_rounds: number
        }
        ComputedFields: never
        Insert: {
          best_defense_team_id?: string | null
          champion_team_id?: string | null
          created_at?: string
          current_round?: number
          ended_turn?: number | null
          id?: string
          league_tier?: number
          matches_per_round?: number
          playoff_bracket?: Json | null
          playoff_status?: string
          promotion_count?: number
          relegation_count?: number
          season_number?: number
          session_id: string
          started_turn: number
          status?: string
          top_scorer_player_id?: string | null
          total_rounds?: number
        }
        Update: {
          best_defense_team_id?: string | null
          champion_team_id?: string | null
          created_at?: string
          current_round?: number
          ended_turn?: number | null
          id?: string
          league_tier?: number
          matches_per_round?: number
          playoff_bracket?: Json | null
          playoff_status?: string
          promotion_count?: number
          relegation_count?: number
          season_number?: number
          session_id?: string
          started_turn?: number
          status?: string
          top_scorer_player_id?: string | null
          total_rounds?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_seasons_best_defense_team_id_fkey"
            columns: ["best_defense_team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_seasons_champion_team_id_fkey"
            columns: ["champion_team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_seasons_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_seasons_top_scorer_player_id_fkey"
            columns: ["top_scorer_player_id"]
            isOneToOne: false
            referencedRelation: "league_players"
            referencedColumns: ["id"]
          },
        ]
      }
      league_standings: {
        Row: {
          draws: number | null
          form: string | null
          goals_against: number | null
          goals_for: number | null
          id: string
          losses: number | null
          played: number | null
          points: number | null
          position: number | null
          season_id: string
          session_id: string
          team_id: string
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          draws?: number | null
          form?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          losses?: number | null
          played?: number | null
          points?: number | null
          position?: number | null
          season_id: string
          session_id: string
          team_id: string
          wins?: number | null
        }
        Update: {
          draws?: number | null
          form?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          losses?: number | null
          played?: number | null
          points?: number | null
          position?: number | null
          season_id?: string
          session_id?: string
          team_id?: string
          wins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "league_standings_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "league_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_standings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_standings_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      league_teams: {
        Row: {
          association_id: string | null
          attack_rating: number | null
          city_id: string
          color_primary: string | null
          color_secondary: string | null
          created_at: string
          defense_rating: number | null
          discipline_rating: number | null
          fan_base: number | null
          id: string
          is_active: boolean | null
          league_tier: number
          motto: string | null
          player_name: string
          popularity: number | null
          seasons_played: number | null
          session_id: string
          stadium_building_id: string | null
          tactical_preset: string
          tactics_rating: number | null
          team_name: string
          titles_won: number | null
          total_draws: number | null
          total_goals_against: number | null
          total_goals_for: number | null
          total_losses: number | null
          total_wins: number | null
          training_focus: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          association_id?: string | null
          attack_rating?: number | null
          city_id: string
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          defense_rating?: number | null
          discipline_rating?: number | null
          fan_base?: number | null
          id?: string
          is_active?: boolean | null
          league_tier?: number
          motto?: string | null
          player_name: string
          popularity?: number | null
          seasons_played?: number | null
          session_id: string
          stadium_building_id?: string | null
          tactical_preset?: string
          tactics_rating?: number | null
          team_name: string
          titles_won?: number | null
          total_draws?: number | null
          total_goals_against?: number | null
          total_goals_for?: number | null
          total_losses?: number | null
          total_wins?: number | null
          training_focus?: string
          updated_at?: string
        }
        Update: {
          association_id?: string | null
          attack_rating?: number | null
          city_id?: string
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          defense_rating?: number | null
          discipline_rating?: number | null
          fan_base?: number | null
          id?: string
          is_active?: boolean | null
          league_tier?: number
          motto?: string | null
          player_name?: string
          popularity?: number | null
          seasons_played?: number | null
          session_id?: string
          stadium_building_id?: string | null
          tactical_preset?: string
          tactics_rating?: number | null
          team_name?: string
          titles_won?: number | null
          total_draws?: number | null
          total_goals_against?: number | null
          total_goals_for?: number | null
          total_losses?: number | null
          total_wins?: number | null
          training_focus?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_teams_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "sports_associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_teams_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_teams_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_teams_stadium_building_id_fkey"
            columns: ["stadium_building_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_military_map: {
        Row: {
          id: string
          legacy_id: string
          migrated_at: string
          stack_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          legacy_id: string
          migrated_at?: string
          stack_id: string
        }
        Update: {
          id?: string
          legacy_id?: string
          migrated_at?: string
          stack_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "legacy_military_map_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "military_stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      macro_deposits: {
        Row: {
          deposits: NonNullable<Json>
          generated_at: string
          grid_x: number
          grid_y: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          deposits?: NonNullable<Json>
          generated_at?: string
          grid_x: number
          grid_y: number
          session_id: string
        }
        Update: {
          deposits?: NonNullable<Json>
          generated_at?: string
          grid_x?: number
          grid_y?: number
          session_id?: string
        }
        Relationships: []
      }
      macro_regions: {
        Row: {
          climate_band: number
          created_at: string
          elevation_band: number
          id: string
          moisture_band: number
          name: string
          region_key: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          climate_band?: number
          created_at?: string
          elevation_band?: number
          id?: string
          moisture_band?: number
          name: string
          region_key: string
          session_id: string
        }
        Update: {
          climate_band?: number
          created_at?: string
          elevation_band?: number
          id?: string
          moisture_band?: number
          name?: string
          region_key?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "macro_regions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      macro_surveys: {
        Row: {
          findings: NonNullable<Json>
          grid_x: number
          grid_y: number
          id: string
          landmark_name: string | null
          level: number
          player_name: string
          session_id: string
          surveyed_turn: number
        }
        ComputedFields: never
        Insert: {
          findings?: NonNullable<Json>
          grid_x: number
          grid_y: number
          id?: string
          landmark_name?: string | null
          level?: number
          player_name: string
          session_id: string
          surveyed_turn?: number
        }
        Update: {
          findings?: NonNullable<Json>
          grid_x?: number
          grid_y?: number
          id?: string
          landmark_name?: string | null
          level?: number
          player_name?: string
          session_id?: string
          surveyed_turn?: number
        }
        Relationships: []
      }
      map_gen_feedback: {
        Row: {
          created_at: string
          disliked_aspects: string[] | null
          feedback_type: string
          id: string
          liked_aspects: string[] | null
          map_snapshot: Json | null
          notes: string | null
          patch_request: string | null
          patch_result: Json | null
          rating: number | null
          session_id: string
          style_key: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disliked_aspects?: string[] | null
          feedback_type?: string
          id?: string
          liked_aspects?: string[] | null
          map_snapshot?: Json | null
          notes?: string | null
          patch_request?: string | null
          patch_result?: Json | null
          rating?: number | null
          session_id: string
          style_key?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          disliked_aspects?: string[] | null
          feedback_type?: string
          id?: string
          liked_aspects?: string[] | null
          map_snapshot?: Json | null
          notes?: string | null
          patch_request?: string | null
          patch_result?: Json | null
          rating?: number | null
          session_id?: string
          style_key?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_gen_feedback_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      map_gen_preferences: {
        Row: {
          avg_rating: number | null
          id: string
          preferred_biome_weights: Json | null
          preferred_coastal_richness: number | null
          preferred_continent_count: number | null
          preferred_land_ratio: number | null
          preferred_mountain_density: number | null
          style_key: string
          style_notes: string[] | null
          total_ratings: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avg_rating?: number | null
          id?: string
          preferred_biome_weights?: Json | null
          preferred_coastal_richness?: number | null
          preferred_continent_count?: number | null
          preferred_land_ratio?: number | null
          preferred_mountain_density?: number | null
          style_key?: string
          style_notes?: string[] | null
          total_ratings?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_rating?: number | null
          id?: string
          preferred_biome_weights?: Json | null
          preferred_coastal_richness?: number | null
          preferred_continent_count?: number | null
          preferred_land_ratio?: number | null
          preferred_mountain_density?: number | null
          style_key?: string
          style_notes?: string[] | null
          total_ratings?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      map_visibility: {
        Row: {
          discovered_by: string | null
          first_seen_at: string | null
          last_seen_at: string | null
          player_name: string
          session_id: string
          tile_q: number
          tile_r: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          discovered_by?: string | null
          first_seen_at?: string | null
          last_seen_at?: string | null
          player_name: string
          session_id: string
          tile_q: number
          tile_r: number
          visibility?: string
        }
        Update: {
          discovered_by?: string | null
          first_seen_at?: string | null
          last_seen_at?: string | null
          player_name?: string
          session_id?: string
          tile_q?: number
          tile_r?: number
          visibility?: string
        }
        Relationships: []
      }
      market_shares: {
        Row: {
          auto_production: number | null
          basket_key: string
          bonus_production: number | null
          created_at: string | null
          domestic_satisfaction: number | null
          effective_export: number | null
          global_demand: number | null
          global_export: number | null
          id: string
          market_share: number | null
          player_name: string
          quality_weight: number | null
          session_id: string
          turn_number: number | null
          wealth_generated: number | null
        }
        ComputedFields: never
        Insert: {
          auto_production?: number | null
          basket_key: string
          bonus_production?: number | null
          created_at?: string | null
          domestic_satisfaction?: number | null
          effective_export?: number | null
          global_demand?: number | null
          global_export?: number | null
          id?: string
          market_share?: number | null
          player_name: string
          quality_weight?: number | null
          session_id: string
          turn_number?: number | null
          wealth_generated?: number | null
        }
        Update: {
          auto_production?: number | null
          basket_key?: string
          bonus_production?: number | null
          created_at?: string | null
          domestic_satisfaction?: number | null
          effective_export?: number | null
          global_demand?: number | null
          global_export?: number | null
          id?: string
          market_share?: number | null
          player_name?: string
          quality_weight?: number | null
          session_id?: string
          turn_number?: number | null
          wealth_generated?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "market_shares_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_surveys: {
        Row: {
          created_at: string
          findings: NonNullable<Json>
          id: string
          micro_x: number
          micro_y: number
          player_name: string
          session_id: string
          surveyed_turn: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          findings?: NonNullable<Json>
          id?: string
          micro_x: number
          micro_y: number
          player_name: string
          session_id: string
          surveyed_turn?: number
        }
        Update: {
          created_at?: string
          findings?: NonNullable<Json>
          id?: string
          micro_x?: number
          micro_y?: number
          player_name?: string
          session_id?: string
          surveyed_turn?: number
        }
        Relationships: [
          {
            foreignKeyName: "micro_surveys_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      military_capacity: {
        Row: {
          army_name: string
          army_type: string
          created_at: string
          id: string
          iron_cost: number
          migrated: boolean
          player_name: string
          session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          army_name: string
          army_type?: string
          created_at?: string
          id?: string
          iron_cost?: number
          migrated?: boolean
          player_name: string
          session_id: string
          status?: string
        }
        Update: {
          army_name?: string
          army_type?: string
          created_at?: string
          id?: string
          iron_cost?: number
          migrated?: boolean
          player_name?: string
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "military_capacity_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      military_stack_composition: {
        Row: {
          created_at: string
          equipment_level: number
          id: string
          manpower: number
          quality: number
          stack_id: string
          unit_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipment_level?: number
          id?: string
          manpower?: number
          quality?: number
          stack_id: string
          unit_type?: string
        }
        Update: {
          created_at?: string
          equipment_level?: number
          id?: string
          manpower?: number
          quality?: number
          stack_id?: string
          unit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "military_stack_composition_stack_id_fkey"
            columns: ["stack_id"]
            isOneToOne: false
            referencedRelation: "military_stacks"
            referencedColumns: ["id"]
          },
        ]
      }
      military_stacks: {
        Row: {
          assigned_route_id: string | null
          assignment: string
          battle_context: string | null
          battle_formation: string
          blockading_route_id: string | null
          construction_progress: number
          controller_player: string | null
          created_at: string
          current_node_id: string | null
          demobilized_turn: number | null
          formation_type: string
          general_id: string | null
          grid_x: number | null
          grid_y: number | null
          hex_q: number
          hex_r: number
          id: string
          image_confirmed: boolean
          image_prompt: string | null
          image_url: string | null
          is_active: boolean
          is_deployed: boolean
          legacy_military_id: string | null
          morale: number
          moved_this_turn: boolean
          name: string
          owner_player: string | null
          parcel_index: number | null
          player_name: string
          power: number
          province_id: string | null
          remobilize_ready_turn: number | null
          session_id: string
          sigil_confirmed: boolean
          sigil_prompt: string | null
          sigil_url: string | null
          soldiers: number
          stance: string
          travel_departed_turn: number | null
          travel_progress: number | null
          travel_route_id: string | null
          travel_target_node_id: string | null
          unit_count: number
          upkeep_food: number
          upkeep_gold: number
        }
        ComputedFields: never
        Insert: {
          assigned_route_id?: string | null
          assignment?: string
          battle_context?: string | null
          battle_formation?: string
          blockading_route_id?: string | null
          construction_progress?: number
          controller_player?: string | null
          created_at?: string
          current_node_id?: string | null
          demobilized_turn?: number | null
          formation_type?: string
          general_id?: string | null
          grid_x?: number | null
          grid_y?: number | null
          hex_q?: number
          hex_r?: number
          id?: string
          image_confirmed?: boolean
          image_prompt?: string | null
          image_url?: string | null
          is_active?: boolean
          is_deployed?: boolean
          legacy_military_id?: string | null
          morale?: number
          moved_this_turn?: boolean
          name: string
          owner_player?: string | null
          parcel_index?: number | null
          player_name: string
          power?: number
          province_id?: string | null
          remobilize_ready_turn?: number | null
          session_id: string
          sigil_confirmed?: boolean
          sigil_prompt?: string | null
          sigil_url?: string | null
          soldiers?: number
          stance?: string
          travel_departed_turn?: number | null
          travel_progress?: number | null
          travel_route_id?: string | null
          travel_target_node_id?: string | null
          unit_count?: number
          upkeep_food?: number
          upkeep_gold?: number
        }
        Update: {
          assigned_route_id?: string | null
          assignment?: string
          battle_context?: string | null
          battle_formation?: string
          blockading_route_id?: string | null
          construction_progress?: number
          controller_player?: string | null
          created_at?: string
          current_node_id?: string | null
          demobilized_turn?: number | null
          formation_type?: string
          general_id?: string | null
          grid_x?: number | null
          grid_y?: number | null
          hex_q?: number
          hex_r?: number
          id?: string
          image_confirmed?: boolean
          image_prompt?: string | null
          image_url?: string | null
          is_active?: boolean
          is_deployed?: boolean
          legacy_military_id?: string | null
          morale?: number
          moved_this_turn?: boolean
          name?: string
          owner_player?: string | null
          parcel_index?: number | null
          player_name?: string
          power?: number
          province_id?: string | null
          remobilize_ready_turn?: number | null
          session_id?: string
          sigil_confirmed?: boolean
          sigil_prompt?: string | null
          sigil_url?: string | null
          soldiers?: number
          stance?: string
          travel_departed_turn?: number | null
          travel_progress?: number | null
          travel_route_id?: string | null
          travel_target_node_id?: string | null
          unit_count?: number
          upkeep_food?: number
          upkeep_gold?: number
        }
        Relationships: [
          {
            foreignKeyName: "military_stacks_blockading_route_id_fkey"
            columns: ["blockading_route_id"]
            isOneToOne: false
            referencedRelation: "province_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_blockading_route_id_fkey"
            columns: ["blockading_route_id"]
            isOneToOne: false
            referencedRelation: "v_route_with_state"
            referencedColumns: ["route_id"]
          },
          {
            foreignKeyName: "military_stacks_current_node_id_fkey"
            columns: ["current_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_general_id_fkey"
            columns: ["general_id"]
            isOneToOne: false
            referencedRelation: "generals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_travel_route_id_fkey"
            columns: ["travel_route_id"]
            isOneToOne: false
            referencedRelation: "province_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "military_stacks_travel_route_id_fkey"
            columns: ["travel_route_id"]
            isOneToOne: false
            referencedRelation: "v_route_with_state"
            referencedColumns: ["route_id"]
          },
          {
            foreignKeyName: "military_stacks_travel_target_node_id_fkey"
            columns: ["travel_target_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      neutral_city_decisions: {
        Row: {
          city_id: string
          created_at: string
          decision: string
          reason: NonNullable<Json>
          recipe_key: string | null
          session_id: string
          structure_id: string
          target_good_key: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          decision: string
          reason?: NonNullable<Json>
          recipe_key?: string | null
          session_id: string
          structure_id: string
          target_good_key?: string | null
          turn_number: number
        }
        Update: {
          city_id?: string
          created_at?: string
          decision?: string
          reason?: NonNullable<Json>
          recipe_key?: string | null
          session_id?: string
          structure_id?: string
          target_good_key?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "neutral_city_decisions_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_decisions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_decisions_structure_id_fkey"
            columns: ["structure_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
        ]
      }
      neutral_city_expansion_plans: {
        Row: {
          city_id: string
          command_id_claim: string
          command_id_survey: string
          created_at: string
          grid_x: number
          grid_y: number
          owner_player: string
          quote_gold: number
          reason: NonNullable<Json>
          session_id: string
          status: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          city_id: string
          command_id_claim: string
          command_id_survey: string
          created_at?: string
          grid_x: number
          grid_y: number
          owner_player: string
          quote_gold: number
          reason?: NonNullable<Json>
          session_id: string
          status: string
          turn_number: number
        }
        Update: {
          city_id?: string
          command_id_claim?: string
          command_id_survey?: string
          created_at?: string
          grid_x?: number
          grid_y?: number
          owner_player?: string
          quote_gold?: number
          reason?: NonNullable<Json>
          session_id?: string
          status?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "neutral_city_expansion_plans_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_expansion_plans_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      neutral_city_investment_plans: {
        Row: {
          action: string
          city_id: string
          command_id_build: string | null
          command_id_claim: string | null
          created_at: string
          owner_player: string
          parcel_id: string
          quote_gold: number
          quote_production: number
          reason: NonNullable<Json>
          requires_claim: boolean
          session_id: string
          status: string
          template_id: string
          turn_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          city_id: string
          command_id_build?: string | null
          command_id_claim?: string | null
          created_at?: string
          owner_player: string
          parcel_id: string
          quote_gold: number
          quote_production: number
          reason?: NonNullable<Json>
          requires_claim: boolean
          session_id: string
          status: string
          template_id: string
          turn_number: number
          updated_at?: string
        }
        Update: {
          action?: string
          city_id?: string
          command_id_build?: string | null
          command_id_claim?: string | null
          created_at?: string
          owner_player?: string
          parcel_id?: string
          quote_gold?: number
          quote_production?: number
          reason?: NonNullable<Json>
          requires_claim?: boolean
          session_id?: string
          status?: string
          template_id?: string
          turn_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "neutral_city_investment_plans_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_investment_plans_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: false
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_investment_plans_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neutral_city_investment_plans_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "building_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      neutral_city_relations: {
        Row: {
          disposition: string
          faction_a: string
          faction_b: string
          last_decision_turn: number
          observed_trade: number
          rationale: NonNullable<Json>
          rivalry: number
          session_id: string
          trust: number
        }
        ComputedFields: never
        Insert: {
          disposition: string
          faction_a: string
          faction_b: string
          last_decision_turn: number
          observed_trade?: number
          rationale?: NonNullable<Json>
          rivalry?: number
          session_id: string
          trust?: number
        }
        Update: {
          disposition?: string
          faction_a?: string
          faction_b?: string
          last_decision_turn?: number
          observed_trade?: number
          rationale?: NonNullable<Json>
          rivalry?: number
          session_id?: string
          trust?: number
        }
        Relationships: [
          {
            foreignKeyName: "neutral_city_relations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      neutral_trade_pacts: {
        Row: {
          created_at: string
          id: string
          metadata: Json | null
          neutral_node_id: string
          player_name: string
          session_id: string
          signed_turn: number
          status: string
          tribute_paid: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metadata?: Json | null
          neutral_node_id: string
          player_name: string
          session_id: string
          signed_turn?: number
          status?: string
          tribute_paid?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json | null
          neutral_node_id?: string
          player_name?: string
          session_id?: string
          signed_turn?: number
          status?: string
          tribute_paid?: number
          updated_at?: string
        }
        Relationships: []
      }
      node_blockades: {
        Row: {
          blocked_by_player: string
          blocked_until_turn: number
          created_at: string
          id: string
          node_id: string
          reason: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_by_player: string
          blocked_until_turn: number
          created_at?: string
          id?: string
          node_id: string
          reason?: string | null
          session_id: string
        }
        Update: {
          blocked_by_player?: string
          blocked_until_turn?: number
          created_at?: string
          id?: string
          node_id?: string
          reason?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_blockades_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      node_economy_history: {
        Row: {
          capacity_score: number
          connectivity_score: number
          created_at: string
          id: string
          importance_score: number
          incoming_production: number
          isolation_penalty: number
          node_id: string
          production_output: number
          session_id: string
          turn_number: number
          wealth_output: number
        }
        ComputedFields: never
        Insert: {
          capacity_score?: number
          connectivity_score?: number
          created_at?: string
          id?: string
          importance_score?: number
          incoming_production?: number
          isolation_penalty?: number
          node_id: string
          production_output?: number
          session_id: string
          turn_number?: number
          wealth_output?: number
        }
        Update: {
          capacity_score?: number
          connectivity_score?: number
          created_at?: string
          id?: string
          importance_score?: number
          incoming_production?: number
          isolation_penalty?: number
          node_id?: string
          production_output?: number
          session_id?: string
          turn_number?: number
          wealth_output?: number
        }
        Relationships: [
          {
            foreignKeyName: "node_economy_history_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_economy_history_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      node_flow_state: {
        Row: {
          civilian_flow: number | null
          congestion_score: number | null
          created_at: string | null
          grain_production: number | null
          id: string
          incoming_supply: number | null
          incoming_trade: number | null
          iron_production: number | null
          isolation_penalty: number | null
          military_flow: number | null
          node_id: string
          outgoing_supply: number | null
          outgoing_trade: number | null
          prosperity_score: number | null
          session_id: string
          stone_production: number | null
          throughput_score: number | null
          turn_number: number
          wealth_production: number | null
          wood_production: number | null
        }
        ComputedFields: never
        Insert: {
          civilian_flow?: number | null
          congestion_score?: number | null
          created_at?: string | null
          grain_production?: number | null
          id?: string
          incoming_supply?: number | null
          incoming_trade?: number | null
          iron_production?: number | null
          isolation_penalty?: number | null
          military_flow?: number | null
          node_id: string
          outgoing_supply?: number | null
          outgoing_trade?: number | null
          prosperity_score?: number | null
          session_id: string
          stone_production?: number | null
          throughput_score?: number | null
          turn_number?: number
          wealth_production?: number | null
          wood_production?: number | null
        }
        Update: {
          civilian_flow?: number | null
          congestion_score?: number | null
          created_at?: string | null
          grain_production?: number | null
          id?: string
          incoming_supply?: number | null
          incoming_trade?: number | null
          iron_production?: number | null
          isolation_penalty?: number | null
          military_flow?: number | null
          node_id?: string
          outgoing_supply?: number | null
          outgoing_trade?: number | null
          prosperity_score?: number | null
          session_id?: string
          stone_production?: number | null
          throughput_score?: number | null
          turn_number?: number
          wealth_production?: number | null
          wood_production?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "node_flow_state_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_flow_state_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      node_influence: {
        Row: {
          economic_influence: number
          integration_progress: number
          military_pressure: number
          node_id: string
          player_name: string
          political_influence: number
          resistance: number
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          economic_influence?: number
          integration_progress?: number
          military_pressure?: number
          node_id: string
          player_name: string
          political_influence?: number
          resistance?: number
          session_id: string
          updated_at?: string
        }
        Update: {
          economic_influence?: number
          integration_progress?: number
          military_pressure?: number
          node_id?: string
          player_name?: string
          political_influence?: number
          resistance?: number
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_influence_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      node_inventory: {
        Row: {
          good_key: string
          id: string
          node_id: string
          quality_band: number
          quantity: number
        }
        ComputedFields: never
        Insert: {
          good_key: string
          id?: string
          node_id: string
          quality_band?: number
          quantity?: number
        }
        Update: {
          good_key?: string
          id?: string
          node_id?: string
          quality_band?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "node_inventory_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "node_inventory_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      node_migrations: {
        Row: {
          created_at: string
          from_node: string | null
          id: string
          population_delta: number
          reason: string
          route_id: string | null
          session_id: string
          to_node: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_node?: string | null
          id?: string
          population_delta: number
          reason: string
          route_id?: string | null
          session_id: string
          to_node: string
          turn_number: number
        }
        Update: {
          created_at?: string
          from_node?: string | null
          id?: string
          population_delta?: number
          reason?: string
          route_id?: string | null
          session_id?: string
          to_node?: string
          turn_number?: number
        }
        Relationships: []
      }
      node_production_orders: {
        Row: {
          created_at: string
          id: string
          last_status: string | null
          last_status_reason: string | null
          mode: string
          node_id: string
          player_name: string
          session_id: string
          target_basket_key: string
          target_good_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_status?: string | null
          last_status_reason?: string | null
          mode?: string
          node_id: string
          player_name: string
          session_id: string
          target_basket_key: string
          target_good_key?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_status?: string | null
          last_status_reason?: string | null
          mode?: string
          node_id?: string
          player_name?: string
          session_id?: string
          target_basket_key?: string
          target_good_key?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      node_projects: {
        Row: {
          completed_turn: number | null
          cost_gold: number
          cost_iron: number
          cost_stone: number
          cost_wood: number
          created_at: string
          created_turn: number
          description: string | null
          id: string
          initiated_by: string
          name: string
          node_id: string | null
          progress: number
          project_type: string
          province_id: string | null
          result_payload: Json | null
          route_id: string | null
          session_id: string
          status: string
          target_node_id: string | null
          total_turns: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_turn?: number | null
          cost_gold?: number
          cost_iron?: number
          cost_stone?: number
          cost_wood?: number
          created_at?: string
          created_turn?: number
          description?: string | null
          id?: string
          initiated_by: string
          name?: string
          node_id?: string | null
          progress?: number
          project_type?: string
          province_id?: string | null
          result_payload?: Json | null
          route_id?: string | null
          session_id: string
          status?: string
          target_node_id?: string | null
          total_turns?: number
          updated_at?: string
        }
        Update: {
          completed_turn?: number | null
          cost_gold?: number
          cost_iron?: number
          cost_stone?: number
          cost_wood?: number
          created_at?: string
          created_turn?: number
          description?: string | null
          id?: string
          initiated_by?: string
          name?: string
          node_id?: string | null
          progress?: number
          project_type?: string
          province_id?: string | null
          result_payload?: Json | null
          route_id?: string | null
          session_id?: string
          status?: string
          target_node_id?: string | null
          total_turns?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_projects_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_projects_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_projects_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "province_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_projects_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "v_route_with_state"
            referencedColumns: ["route_id"]
          },
          {
            foreignKeyName: "node_projects_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_projects_target_node_id_fkey"
            columns: ["target_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      node_trade_links: {
        Row: {
          export_access: number | null
          link_status: string
          node_id: string
          player_name: string
          route_distance: number | null
          route_safety: number
          session_id: string
          trade_level: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          export_access?: number | null
          link_status?: string
          node_id: string
          player_name: string
          route_distance?: number | null
          route_safety?: number
          session_id: string
          trade_level?: number
          updated_at?: string
        }
        Update: {
          export_access?: number | null
          link_status?: string
          node_id?: string
          player_name?: string
          route_distance?: number | null
          route_safety?: number
          session_id?: string
          trade_level?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_trade_links_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      parcel_economy_rollouts: {
        Row: {
          applied_at: string
          session_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          session_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          applied_at?: string
          session_id?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "parcel_economy_rollouts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      player_activity: {
        Row: {
          created_at: string | null
          delegated_to: string | null
          delegation_style: string | null
          id: string
          is_delegated: boolean
          last_action_at: string | null
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          delegated_to?: string | null
          delegation_style?: string | null
          id?: string
          is_delegated?: boolean
          last_action_at?: string | null
          player_name: string
          session_id: string
        }
        Update: {
          created_at?: string | null
          delegated_to?: string | null
          delegation_style?: string | null
          id?: string
          is_delegated?: boolean
          last_action_at?: string | null
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_activity_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      player_chronicle_chapters: {
        Row: {
          chapter_text: string
          chapter_title: string
          created_at: string
          epoch_style: string
          from_turn: number
          id: string
          player_name: string
          references: Json | null
          session_id: string
          to_turn: number
        }
        ComputedFields: never
        Insert: {
          chapter_text: string
          chapter_title: string
          created_at?: string
          epoch_style?: string
          from_turn?: number
          id?: string
          player_name: string
          references?: Json | null
          session_id: string
          to_turn?: number
        }
        Update: {
          chapter_text?: string
          chapter_title?: string
          created_at?: string
          epoch_style?: string
          from_turn?: number
          id?: string
          player_name?: string
          references?: Json | null
          session_id?: string
          to_turn?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_chronicle_chapters_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      player_civ_configs: {
        Row: {
          civ_description: string
          created_at: string
          culture_name: string
          dominant_faith: string | null
          faith_attitude: string | null
          founding_legend: string | null
          government_form: string | null
          heraldry: Json | null
          homeland_biome: string
          homeland_desc: string
          homeland_name: string
          id: string
          language_name: string
          lineage_ids: string[] | null
          people_name: string
          player_name: string
          realm_name: string
          ruler_archetype: string | null
          ruler_bio: string | null
          ruler_name: string | null
          ruler_title: string | null
          secret_objective_archetype: string | null
          session_id: string
          settlement_name: string
          spawn_preference: string | null
          trade_ideology: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          civ_description?: string
          created_at?: string
          culture_name?: string
          dominant_faith?: string | null
          faith_attitude?: string | null
          founding_legend?: string | null
          government_form?: string | null
          heraldry?: Json | null
          homeland_biome?: string
          homeland_desc?: string
          homeland_name?: string
          id?: string
          language_name?: string
          lineage_ids?: string[] | null
          people_name?: string
          player_name: string
          realm_name?: string
          ruler_archetype?: string | null
          ruler_bio?: string | null
          ruler_name?: string | null
          ruler_title?: string | null
          secret_objective_archetype?: string | null
          session_id: string
          settlement_name?: string
          spawn_preference?: string | null
          trade_ideology?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          civ_description?: string
          created_at?: string
          culture_name?: string
          dominant_faith?: string | null
          faith_attitude?: string | null
          founding_legend?: string | null
          government_form?: string | null
          heraldry?: Json | null
          homeland_biome?: string
          homeland_desc?: string
          homeland_name?: string
          id?: string
          language_name?: string
          lineage_ids?: string[] | null
          people_name?: string
          player_name?: string
          realm_name?: string
          ruler_archetype?: string | null
          ruler_bio?: string | null
          ruler_name?: string | null
          ruler_title?: string | null
          secret_objective_archetype?: string | null
          session_id?: string
          settlement_name?: string
          spawn_preference?: string | null
          trade_ideology?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_civ_configs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      player_resources: {
        Row: {
          created_at: string
          id: string
          income: number
          last_applied_turn: number
          player_name: string
          resource_type: string
          session_id: string
          stockpile: number
          updated_at: string
          upkeep: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          income?: number
          last_applied_turn?: number
          player_name: string
          resource_type: string
          session_id: string
          stockpile?: number
          updated_at?: string
          upkeep?: number
        }
        Update: {
          created_at?: string
          id?: string
          income?: number
          last_applied_turn?: number
          player_name?: string
          resource_type?: string
          session_id?: string
          stockpile?: number
          updated_at?: string
          upkeep?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_resources_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      player_trade_system_access: {
        Row: {
          access_level: string
          access_source: string | null
          computed_at: string
          player_name: string
          session_id: string
          tariff_factor: number
          trade_system_id: string
        }
        ComputedFields: never
        Insert: {
          access_level: string
          access_source?: string | null
          computed_at?: string
          player_name: string
          session_id: string
          tariff_factor?: number
          trade_system_id: string
        }
        Update: {
          access_level?: string
          access_source?: string | null
          computed_at?: string
          player_name?: string
          session_id?: string
          tariff_factor?: number
          trade_system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_trade_system_access_trade_system_id_fkey"
            columns: ["trade_system_id"]
            isOneToOne: false
            referencedRelation: "trade_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      player_watches: {
        Row: {
          created_at: string
          entity_id: string
          entity_name: string
          entity_type: string
          id: string
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_name: string
          entity_type: string
          id?: string
          player_name: string
          session_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_name?: string
          entity_type?: string
          id?: string
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_watches_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      production_recipes: {
        Row: {
          created_at: string
          description: string | null
          id: string
          input_items: NonNullable<Json>
          labor_cost: number
          min_quality_input: number
          output_good_key: string
          output_quantity: number
          quality_output_bonus: number
          recipe_key: string
          required_role: string
          required_tags: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          input_items?: NonNullable<Json>
          labor_cost?: number
          min_quality_input?: number
          output_good_key: string
          output_quantity?: number
          quality_output_bonus?: number
          recipe_key: string
          required_role?: string
          required_tags?: string[]
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          input_items?: NonNullable<Json>
          labor_cost?: number
          min_quality_input?: number
          output_good_key?: string
          output_quantity?: number
          quality_output_bonus?: number
          recipe_key?: string
          required_role?: string
          required_tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "production_recipes_output_good_key_fkey"
            columns: ["output_good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          id: string
          is_premium: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id: string
          is_premium?: boolean
          updated_at?: string
          username?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          is_premium?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      province_adjacency: {
        Row: {
          border_length: number
          border_terrain: Json | null
          created_at: string
          id: string
          is_contested: boolean
          province_a: string
          province_b: string
          session_id: string
          strategic_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          border_length?: number
          border_terrain?: Json | null
          created_at?: string
          id?: string
          is_contested?: boolean
          province_a: string
          province_b: string
          session_id: string
          strategic_notes?: string | null
          updated_at?: string
        }
        Update: {
          border_length?: number
          border_terrain?: Json | null
          created_at?: string
          id?: string
          is_contested?: boolean
          province_a?: string
          province_b?: string
          session_id?: string
          strategic_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "province_adjacency_province_a_fkey"
            columns: ["province_a"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_adjacency_province_b_fkey"
            columns: ["province_b"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_adjacency_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      province_control_snapshots: {
        Row: {
          contested: boolean
          control_player: string | null
          control_scores: NonNullable<Json>
          controlled_node_count: number
          created_at: string
          dominance: number
          id: string
          node_count: number
          province_id: string
          route_access_score: number
          session_id: string
          supply_health: number
          total_strategic_value: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          contested?: boolean
          control_player?: string | null
          control_scores?: NonNullable<Json>
          controlled_node_count?: number
          created_at?: string
          dominance?: number
          id?: string
          node_count?: number
          province_id: string
          route_access_score?: number
          session_id: string
          supply_health?: number
          total_strategic_value?: number
          turn_number?: number
        }
        Update: {
          contested?: boolean
          control_player?: string | null
          control_scores?: NonNullable<Json>
          controlled_node_count?: number
          created_at?: string
          dominance?: number
          id?: string
          node_count?: number
          province_id?: string
          route_access_score?: number
          session_id?: string
          supply_health?: number
          total_strategic_value?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "province_control_snapshots_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_control_snapshots_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      province_hexes: {
        Row: {
          access_score: number | null
          biome_family: string
          coastal: boolean
          created_at: string
          forest_density: number | null
          geology_type: string | null
          grid_x: number | null
          grid_y: number | null
          has_bridge: boolean
          has_river: boolean
          id: string
          is_passable: boolean
          macro_region_id: string | null
          mean_height: number
          moisture_band: number
          movement_cost: number
          owner_player: string | null
          province_id: string | null
          q: number
          r: number
          resource_deposits: Json | null
          river_direction: string | null
          seed: string
          session_id: string
          temp_band: number
        }
        ComputedFields: never
        Insert: {
          access_score?: number | null
          biome_family?: string
          coastal?: boolean
          created_at?: string
          forest_density?: number | null
          geology_type?: string | null
          grid_x?: number | null
          grid_y?: number | null
          has_bridge?: boolean
          has_river?: boolean
          id?: string
          is_passable?: boolean
          macro_region_id?: string | null
          mean_height?: number
          moisture_band?: number
          movement_cost?: number
          owner_player?: string | null
          province_id?: string | null
          q: number
          r: number
          resource_deposits?: Json | null
          river_direction?: string | null
          seed: string
          session_id: string
          temp_band?: number
        }
        Update: {
          access_score?: number | null
          biome_family?: string
          coastal?: boolean
          created_at?: string
          forest_density?: number | null
          geology_type?: string | null
          grid_x?: number | null
          grid_y?: number | null
          has_bridge?: boolean
          has_river?: boolean
          id?: string
          is_passable?: boolean
          macro_region_id?: string | null
          mean_height?: number
          moisture_band?: number
          movement_cost?: number
          owner_player?: string | null
          province_id?: string | null
          q?: number
          r?: number
          resource_deposits?: Json | null
          river_direction?: string | null
          seed?: string
          session_id?: string
          temp_band?: number
        }
        Relationships: [
          {
            foreignKeyName: "province_hexes_macro_region_id_fkey"
            columns: ["macro_region_id"]
            isOneToOne: false
            referencedRelation: "macro_regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_hexes_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_hexes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      province_nodes: {
        Row: {
          active_recipes: Json | null
          autonomy_score: number | null
          besieged_by: string | null
          besieging_stack_id: string | null
          biome_at_build: string | null
          built_by: string | null
          built_turn: number | null
          capability_tags: string[] | null
          capacity_score: number
          city_id: string | null
          collapse_severity: number
          connectivity_score: number
          controlled_by: string | null
          created_at: string
          culture_key: string | null
          cumulative_trade_flow: number
          defense_value: number
          development_level: number
          discovered: boolean
          discovered_at: string | null
          discovered_by: string | null
          economic_value: number
          faith_output: number
          faith_pressure: number
          flow_centrality: number
          flow_role: string
          flow_target_node_id: string | null
          food_value: number
          fortification_level: number
          founding_era: string
          garrison_strength: number | null
          grid_x: number | null
          grid_y: number | null
          growth_rate: number
          guild_level: number | null
          heritage_lineage_id: string | null
          hex_q: number
          hex_r: number
          hinterland_level: number
          id: string
          importance_score: number
          incoming_production: number
          infrastructure_level: number
          is_active: boolean
          is_major: boolean
          is_neutral: boolean
          isolation_penalty: number
          max_upgrade_level: number
          metadata: Json | null
          mobility_relevance: number
          mythic_tag: string | null
          name: string
          net_balance: number | null
          node_class: string
          node_score: number
          node_subtype: string | null
          node_tier: string
          node_type: string
          parcel_index: number | null
          parent_node_id: string | null
          population: number
          production_base: number
          production_output: number
          production_role: string | null
          profile_key: string | null
          province_id: string | null
          resource_output: NonNullable<Json>
          route_access_factor: number
          sacred_influence: number
          session_id: string
          siege_turn_start: number | null
          spawned_strategic_resource: string | null
          specialization_last_turn: number | null
          specialization_scores: Json | null
          stability_factor: number
          strategic_resource_tier: number
          strategic_resource_type: string | null
          strategic_value: number
          supply_relevance: number
          throughput_military: number
          toll_rate: number
          trade_efficiency: number
          trade_system_id: string | null
          updated_at: string
          upgrade_level: number
          upkeep_supplies: number | null
          upkeep_wealth: number | null
          urbanization_score: number
          wealth_output: number
        }
        ComputedFields: never
        Insert: {
          active_recipes?: Json | null
          autonomy_score?: number | null
          besieged_by?: string | null
          besieging_stack_id?: string | null
          biome_at_build?: string | null
          built_by?: string | null
          built_turn?: number | null
          capability_tags?: string[] | null
          capacity_score?: number
          city_id?: string | null
          collapse_severity?: number
          connectivity_score?: number
          controlled_by?: string | null
          created_at?: string
          culture_key?: string | null
          cumulative_trade_flow?: number
          defense_value?: number
          development_level?: number
          discovered?: boolean
          discovered_at?: string | null
          discovered_by?: string | null
          economic_value?: number
          faith_output?: number
          faith_pressure?: number
          flow_centrality?: number
          flow_role?: string
          flow_target_node_id?: string | null
          food_value?: number
          fortification_level?: number
          founding_era?: string
          garrison_strength?: number | null
          grid_x?: number | null
          grid_y?: number | null
          growth_rate?: number
          guild_level?: number | null
          heritage_lineage_id?: string | null
          hex_q?: number
          hex_r?: number
          hinterland_level?: number
          id?: string
          importance_score?: number
          incoming_production?: number
          infrastructure_level?: number
          is_active?: boolean
          is_major?: boolean
          is_neutral?: boolean
          isolation_penalty?: number
          max_upgrade_level?: number
          metadata?: Json | null
          mobility_relevance?: number
          mythic_tag?: string | null
          name?: string
          net_balance?: number | null
          node_class?: string
          node_score?: number
          node_subtype?: string | null
          node_tier?: string
          node_type?: string
          parcel_index?: number | null
          parent_node_id?: string | null
          population?: number
          production_base?: number
          production_output?: number
          production_role?: string | null
          profile_key?: string | null
          province_id?: string | null
          resource_output?: NonNullable<Json>
          route_access_factor?: number
          sacred_influence?: number
          session_id: string
          siege_turn_start?: number | null
          spawned_strategic_resource?: string | null
          specialization_last_turn?: number | null
          specialization_scores?: Json | null
          stability_factor?: number
          strategic_resource_tier?: number
          strategic_resource_type?: string | null
          strategic_value?: number
          supply_relevance?: number
          throughput_military?: number
          toll_rate?: number
          trade_efficiency?: number
          trade_system_id?: string | null
          updated_at?: string
          upgrade_level?: number
          upkeep_supplies?: number | null
          upkeep_wealth?: number | null
          urbanization_score?: number
          wealth_output?: number
        }
        Update: {
          active_recipes?: Json | null
          autonomy_score?: number | null
          besieged_by?: string | null
          besieging_stack_id?: string | null
          biome_at_build?: string | null
          built_by?: string | null
          built_turn?: number | null
          capability_tags?: string[] | null
          capacity_score?: number
          city_id?: string | null
          collapse_severity?: number
          connectivity_score?: number
          controlled_by?: string | null
          created_at?: string
          culture_key?: string | null
          cumulative_trade_flow?: number
          defense_value?: number
          development_level?: number
          discovered?: boolean
          discovered_at?: string | null
          discovered_by?: string | null
          economic_value?: number
          faith_output?: number
          faith_pressure?: number
          flow_centrality?: number
          flow_role?: string
          flow_target_node_id?: string | null
          food_value?: number
          fortification_level?: number
          founding_era?: string
          garrison_strength?: number | null
          grid_x?: number | null
          grid_y?: number | null
          growth_rate?: number
          guild_level?: number | null
          heritage_lineage_id?: string | null
          hex_q?: number
          hex_r?: number
          hinterland_level?: number
          id?: string
          importance_score?: number
          incoming_production?: number
          infrastructure_level?: number
          is_active?: boolean
          is_major?: boolean
          is_neutral?: boolean
          isolation_penalty?: number
          max_upgrade_level?: number
          metadata?: Json | null
          mobility_relevance?: number
          mythic_tag?: string | null
          name?: string
          net_balance?: number | null
          node_class?: string
          node_score?: number
          node_subtype?: string | null
          node_tier?: string
          node_type?: string
          parcel_index?: number | null
          parent_node_id?: string | null
          population?: number
          production_base?: number
          production_output?: number
          production_role?: string | null
          profile_key?: string | null
          province_id?: string | null
          resource_output?: NonNullable<Json>
          route_access_factor?: number
          sacred_influence?: number
          session_id?: string
          siege_turn_start?: number | null
          spawned_strategic_resource?: string | null
          specialization_last_turn?: number | null
          specialization_scores?: Json | null
          stability_factor?: number
          strategic_resource_tier?: number
          strategic_resource_type?: string | null
          strategic_value?: number
          supply_relevance?: number
          throughput_military?: number
          toll_rate?: number
          trade_efficiency?: number
          trade_system_id?: string | null
          updated_at?: string
          upgrade_level?: number
          upkeep_supplies?: number | null
          upkeep_wealth?: number | null
          urbanization_score?: number
          wealth_output?: number
        }
        Relationships: [
          {
            foreignKeyName: "province_nodes_besieging_stack_id_fkey"
            columns: ["besieging_stack_id"]
            isOneToOne: false
            referencedRelation: "military_stacks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_nodes_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_nodes_flow_target_node_id_fkey"
            columns: ["flow_target_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_nodes_parent_node_id_fkey"
            columns: ["parent_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_nodes_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_nodes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      province_routes: {
        Row: {
          ambush_stack_id: string | null
          blocked_by: string[] | null
          build_cost: number
          capacity_value: number
          completed_at: string | null
          construction_generation: number
          construction_state: string
          control_state: string
          controlled_by: string | null
          created_at: string
          damage_level: number | null
          economic_relevance: number
          hex_bottleneck_q: number | null
          hex_bottleneck_r: number | null
          hex_path_cost: number | null
          hex_path_length: number | null
          id: string
          is_cross_province: boolean
          last_path_turn: number | null
          metadata: NonNullable<Json>
          military_relevance: number
          name: string | null
          node_a: string
          node_b: string
          path_dirty: boolean | null
          planned_hex_path: Json | null
          planned_path_cells: Json | null
          route_origin: string
          route_type: string
          safety_value: number
          session_id: string
          speed_value: number
          upgrade_level: number
          vulnerability_score: number
          waypoints: Json | null
        }
        ComputedFields: never
        Insert: {
          ambush_stack_id?: string | null
          blocked_by?: string[] | null
          build_cost?: number
          capacity_value?: number
          completed_at?: string | null
          construction_generation?: number
          construction_state?: string
          control_state?: string
          controlled_by?: string | null
          created_at?: string
          damage_level?: number | null
          economic_relevance?: number
          hex_bottleneck_q?: number | null
          hex_bottleneck_r?: number | null
          hex_path_cost?: number | null
          hex_path_length?: number | null
          id?: string
          is_cross_province?: boolean
          last_path_turn?: number | null
          metadata?: NonNullable<Json>
          military_relevance?: number
          name?: string | null
          node_a: string
          node_b: string
          path_dirty?: boolean | null
          planned_hex_path?: Json | null
          planned_path_cells?: Json | null
          route_origin?: string
          route_type?: string
          safety_value?: number
          session_id: string
          speed_value?: number
          upgrade_level?: number
          vulnerability_score?: number
          waypoints?: Json | null
        }
        Update: {
          ambush_stack_id?: string | null
          blocked_by?: string[] | null
          build_cost?: number
          capacity_value?: number
          completed_at?: string | null
          construction_generation?: number
          construction_state?: string
          control_state?: string
          controlled_by?: string | null
          created_at?: string
          damage_level?: number | null
          economic_relevance?: number
          hex_bottleneck_q?: number | null
          hex_bottleneck_r?: number | null
          hex_path_cost?: number | null
          hex_path_length?: number | null
          id?: string
          is_cross_province?: boolean
          last_path_turn?: number | null
          metadata?: NonNullable<Json>
          military_relevance?: number
          name?: string | null
          node_a?: string
          node_b?: string
          path_dirty?: boolean | null
          planned_hex_path?: Json | null
          planned_path_cells?: Json | null
          route_origin?: string
          route_type?: string
          safety_value?: number
          session_id?: string
          speed_value?: number
          upgrade_level?: number
          vulnerability_score?: number
          waypoints?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "province_routes_ambush_stack_id_fkey"
            columns: ["ambush_stack_id"]
            isOneToOne: false
            referencedRelation: "military_stacks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_routes_node_a_fkey"
            columns: ["node_a"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_routes_node_b_fkey"
            columns: ["node_b"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_routes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      provinces: {
        Row: {
          adjacency_computed_at: string | null
          ai_description: string | null
          capital_city_id: string | null
          center_q: number | null
          center_r: number | null
          center_x: number | null
          center_y: number | null
          color_index: number | null
          control_player: string | null
          control_scores: Json | null
          control_state: string
          created_at: string
          defense_value: number
          description: string | null
          economic_profile: Json | null
          economic_value: number
          hex_count: number | null
          id: string
          image_prompt: string | null
          image_url: string | null
          is_neutral: boolean | null
          name: string
          npc_city_state_id: string | null
          owner_player: string
          primary_node_id: string | null
          region_id: string | null
          session_id: string
          strategic_value: number | null
          tags: string[] | null
          terrain_profile: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          adjacency_computed_at?: string | null
          ai_description?: string | null
          capital_city_id?: string | null
          center_q?: number | null
          center_r?: number | null
          center_x?: number | null
          center_y?: number | null
          color_index?: number | null
          control_player?: string | null
          control_scores?: Json | null
          control_state?: string
          created_at?: string
          defense_value?: number
          description?: string | null
          economic_profile?: Json | null
          economic_value?: number
          hex_count?: number | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_neutral?: boolean | null
          name: string
          npc_city_state_id?: string | null
          owner_player: string
          primary_node_id?: string | null
          region_id?: string | null
          session_id: string
          strategic_value?: number | null
          tags?: string[] | null
          terrain_profile?: Json | null
          updated_at?: string | null
        }
        Update: {
          adjacency_computed_at?: string | null
          ai_description?: string | null
          capital_city_id?: string | null
          center_q?: number | null
          center_r?: number | null
          center_x?: number | null
          center_y?: number | null
          color_index?: number | null
          control_player?: string | null
          control_scores?: Json | null
          control_state?: string
          created_at?: string
          defense_value?: number
          description?: string | null
          economic_profile?: Json | null
          economic_value?: number
          hex_count?: number | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_neutral?: boolean | null
          name?: string
          npc_city_state_id?: string | null
          owner_player?: string
          primary_node_id?: string | null
          region_id?: string | null
          session_id?: string
          strategic_value?: number | null
          tags?: string[] | null
          terrain_profile?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provinces_capital_city_id_fkey"
            columns: ["capital_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provinces_npc_city_state_id_fkey"
            columns: ["npc_city_state_id"]
            isOneToOne: false
            referencedRelation: "city_states"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provinces_primary_node_id_fkey"
            columns: ["primary_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provinces_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provinces_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      realm_heritage: {
        Row: {
          created_at: string
          cultural_anchor: string | null
          description: string | null
          id: string
          lineage_id: string
          lineage_name: string
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cultural_anchor?: string | null
          description?: string | null
          id?: string
          lineage_id: string
          lineage_name: string
          player_name: string
          session_id: string
        }
        Update: {
          created_at?: string
          cultural_anchor?: string | null
          description?: string | null
          id?: string
          lineage_id?: string
          lineage_name?: string
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "realm_heritage_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      realm_infrastructure: {
        Row: {
          created_at: string
          granaries_count: number
          granary_level: number
          id: string
          notes: Json | null
          player_name: string
          session_id: string
          slavery_factor: number
          stables_count: number
          stables_level: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granaries_count?: number
          granary_level?: number
          id?: string
          notes?: Json | null
          player_name: string
          session_id: string
          slavery_factor?: number
          stables_count?: number
          stables_level?: number
        }
        Update: {
          created_at?: string
          granaries_count?: number
          granary_level?: number
          id?: string
          notes?: Json | null
          player_name?: string
          session_id?: string
          slavery_factor?: number
          stables_count?: number
          stables_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "realm_infrastructure_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      realm_resources: {
        Row: {
          army_sigil_confirmed: boolean
          army_sigil_prompt: string | null
          army_sigil_url: string | null
          commercial_capture: number | null
          commercial_retention: number | null
          computed_modifiers: Json | null
          connected_nodes: number | null
          construction_available_for_capex: number
          construction_reserve_composition: NonNullable<Json>
          created_at: string
          cultural_prestige: number
          economic_prestige: number
          economy_detail: NonNullable<Json>
          economy_version: number | null
          export_gross_value: number
          faith: number | null
          faith_growth: number | null
          famine_city_count: number
          geopolitical_prestige: number
          gold_reserve: number
          goods_domestic_consumption_value: number
          goods_extraction_value: number
          goods_production_value: number | null
          goods_supply_volume: number | null
          goods_value_detail: NonNullable<Json>
          goods_wealth_fiscal: number | null
          grain_reserve: number
          granary_capacity: number
          horses_reserve: number
          id: string
          iron_reserve: number
          isolation_penalty: number | null
          knowledge: number
          labor_reserve: number
          last_processed_turn: number
          last_turn_faith_delta: number | null
          last_turn_gdp_domestic: number
          last_turn_gdp_extraction: number
          last_turn_gdp_market: number
          last_turn_gdp_transit: number
          last_turn_grain_cons: number
          last_turn_grain_net: number
          last_turn_grain_prod: number
          last_turn_iron_prod: number
          last_turn_laffer_loss: number
          last_turn_stone_prod: number
          last_turn_tax_legitimacy_delta: number
          last_turn_wood_prod: number
          legitimacy: number
          logistic_capacity: number
          manpower_available: number
          manpower_committed: number
          manpower_mobilized: number
          manpower_pool: number
          military_food_upkeep: number
          military_gold_upkeep: number
          military_prestige: number
          mobilization_production_penalty: number | null
          mobilization_rate: number
          mobilization_wealth_penalty: number | null
          over_mobilized: boolean
          player_name: string
          prestige: number
          production_reserve: number
          realm_report_cached: string | null
          realm_report_last_turn: number
          session_id: string
          sport_funding_pct: number
          sport_prestige: number
          stability: number
          stables_capacity: number
          stone_reserve: number
          strategic_copper_tier: number
          strategic_gems_tier: number
          strategic_gold_tier: number
          strategic_horses_tier: number
          strategic_incense_tier: number
          strategic_iron_tier: number
          strategic_marble_tier: number
          strategic_obsidian_tier: number
          strategic_salt_tier: number
          strategic_silk_tier: number
          strategic_timber_tier: number
          supply_strain: number | null
          tax_extraction: number | null
          tax_market: number | null
          tax_population: number | null
          tax_rate_domestic: number
          tax_rate_extraction: number
          tax_rate_market: number
          tax_rate_poll: number
          tax_rate_transit: number
          tax_transit: number | null
          technological_prestige: number
          total_capacity: number
          total_gdp: number
          total_importance: number
          total_nodes: number | null
          total_production: number
          total_production_capacity: number
          total_supplies: number | null
          total_wealth: number
          trade_ideology: string | null
          updated_at: string
          value_added_gdp: number
          warrior_ratio: number | null
          wealth_domestic_component: number | null
          wealth_domestic_market: number | null
          wealth_market_share: number | null
          wealth_pop_tax: number | null
          wealth_route_commerce: number | null
          wood_reserve: number
        }
        ComputedFields: never
        Insert: {
          army_sigil_confirmed?: boolean
          army_sigil_prompt?: string | null
          army_sigil_url?: string | null
          commercial_capture?: number | null
          commercial_retention?: number | null
          computed_modifiers?: Json | null
          connected_nodes?: number | null
          construction_available_for_capex?: number
          construction_reserve_composition?: NonNullable<Json>
          created_at?: string
          cultural_prestige?: number
          economic_prestige?: number
          economy_detail?: NonNullable<Json>
          economy_version?: number | null
          export_gross_value?: number
          faith?: number | null
          faith_growth?: number | null
          famine_city_count?: number
          geopolitical_prestige?: number
          gold_reserve?: number
          goods_domestic_consumption_value?: number
          goods_extraction_value?: number
          goods_production_value?: number | null
          goods_supply_volume?: number | null
          goods_value_detail?: NonNullable<Json>
          goods_wealth_fiscal?: number | null
          grain_reserve?: number
          granary_capacity?: number
          horses_reserve?: number
          id?: string
          iron_reserve?: number
          isolation_penalty?: number | null
          knowledge?: number
          labor_reserve?: number
          last_processed_turn?: number
          last_turn_faith_delta?: number | null
          last_turn_gdp_domestic?: number
          last_turn_gdp_extraction?: number
          last_turn_gdp_market?: number
          last_turn_gdp_transit?: number
          last_turn_grain_cons?: number
          last_turn_grain_net?: number
          last_turn_grain_prod?: number
          last_turn_iron_prod?: number
          last_turn_laffer_loss?: number
          last_turn_stone_prod?: number
          last_turn_tax_legitimacy_delta?: number
          last_turn_wood_prod?: number
          legitimacy?: number
          logistic_capacity?: number
          manpower_available?: number
          manpower_committed?: number
          manpower_mobilized?: number
          manpower_pool?: number
          military_food_upkeep?: number
          military_gold_upkeep?: number
          military_prestige?: number
          mobilization_production_penalty?: number | null
          mobilization_rate?: number
          mobilization_wealth_penalty?: number | null
          over_mobilized?: boolean
          player_name: string
          prestige?: number
          production_reserve?: number
          realm_report_cached?: string | null
          realm_report_last_turn?: number
          session_id: string
          sport_funding_pct?: number
          sport_prestige?: number
          stability?: number
          stables_capacity?: number
          stone_reserve?: number
          strategic_copper_tier?: number
          strategic_gems_tier?: number
          strategic_gold_tier?: number
          strategic_horses_tier?: number
          strategic_incense_tier?: number
          strategic_iron_tier?: number
          strategic_marble_tier?: number
          strategic_obsidian_tier?: number
          strategic_salt_tier?: number
          strategic_silk_tier?: number
          strategic_timber_tier?: number
          supply_strain?: number | null
          tax_extraction?: number | null
          tax_market?: number | null
          tax_population?: number | null
          tax_rate_domestic?: number
          tax_rate_extraction?: number
          tax_rate_market?: number
          tax_rate_poll?: number
          tax_rate_transit?: number
          tax_transit?: number | null
          technological_prestige?: number
          total_capacity?: number
          total_gdp?: number
          total_importance?: number
          total_nodes?: number | null
          total_production?: number
          total_production_capacity?: number
          total_supplies?: number | null
          total_wealth?: number
          trade_ideology?: string | null
          updated_at?: string
          value_added_gdp?: number
          warrior_ratio?: number | null
          wealth_domestic_component?: number | null
          wealth_domestic_market?: number | null
          wealth_market_share?: number | null
          wealth_pop_tax?: number | null
          wealth_route_commerce?: number | null
          wood_reserve?: number
        }
        Update: {
          army_sigil_confirmed?: boolean
          army_sigil_prompt?: string | null
          army_sigil_url?: string | null
          commercial_capture?: number | null
          commercial_retention?: number | null
          computed_modifiers?: Json | null
          connected_nodes?: number | null
          construction_available_for_capex?: number
          construction_reserve_composition?: NonNullable<Json>
          created_at?: string
          cultural_prestige?: number
          economic_prestige?: number
          economy_detail?: NonNullable<Json>
          economy_version?: number | null
          export_gross_value?: number
          faith?: number | null
          faith_growth?: number | null
          famine_city_count?: number
          geopolitical_prestige?: number
          gold_reserve?: number
          goods_domestic_consumption_value?: number
          goods_extraction_value?: number
          goods_production_value?: number | null
          goods_supply_volume?: number | null
          goods_value_detail?: NonNullable<Json>
          goods_wealth_fiscal?: number | null
          grain_reserve?: number
          granary_capacity?: number
          horses_reserve?: number
          id?: string
          iron_reserve?: number
          isolation_penalty?: number | null
          knowledge?: number
          labor_reserve?: number
          last_processed_turn?: number
          last_turn_faith_delta?: number | null
          last_turn_gdp_domestic?: number
          last_turn_gdp_extraction?: number
          last_turn_gdp_market?: number
          last_turn_gdp_transit?: number
          last_turn_grain_cons?: number
          last_turn_grain_net?: number
          last_turn_grain_prod?: number
          last_turn_iron_prod?: number
          last_turn_laffer_loss?: number
          last_turn_stone_prod?: number
          last_turn_tax_legitimacy_delta?: number
          last_turn_wood_prod?: number
          legitimacy?: number
          logistic_capacity?: number
          manpower_available?: number
          manpower_committed?: number
          manpower_mobilized?: number
          manpower_pool?: number
          military_food_upkeep?: number
          military_gold_upkeep?: number
          military_prestige?: number
          mobilization_production_penalty?: number | null
          mobilization_rate?: number
          mobilization_wealth_penalty?: number | null
          over_mobilized?: boolean
          player_name?: string
          prestige?: number
          production_reserve?: number
          realm_report_cached?: string | null
          realm_report_last_turn?: number
          session_id?: string
          sport_funding_pct?: number
          sport_prestige?: number
          stability?: number
          stables_capacity?: number
          stone_reserve?: number
          strategic_copper_tier?: number
          strategic_gems_tier?: number
          strategic_gold_tier?: number
          strategic_horses_tier?: number
          strategic_incense_tier?: number
          strategic_iron_tier?: number
          strategic_marble_tier?: number
          strategic_obsidian_tier?: number
          strategic_salt_tier?: number
          strategic_silk_tier?: number
          strategic_timber_tier?: number
          supply_strain?: number | null
          tax_extraction?: number | null
          tax_market?: number | null
          tax_population?: number | null
          tax_rate_domestic?: number
          tax_rate_extraction?: number
          tax_rate_market?: number
          tax_rate_poll?: number
          tax_rate_transit?: number
          tax_transit?: number | null
          technological_prestige?: number
          total_capacity?: number
          total_gdp?: number
          total_importance?: number
          total_nodes?: number | null
          total_production?: number
          total_production_capacity?: number
          total_supplies?: number | null
          total_wealth?: number
          trade_ideology?: string | null
          updated_at?: string
          value_added_gdp?: number
          warrior_ratio?: number | null
          wealth_domestic_component?: number | null
          wealth_domestic_market?: number | null
          wealth_market_share?: number | null
          wealth_pop_tax?: number | null
          wealth_route_commerce?: number | null
          wood_reserve?: number
        }
        Relationships: [
          {
            foreignKeyName: "realm_resources_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          ai_description: string | null
          biome: string | null
          country_id: string | null
          created_at: string
          description: string | null
          discovered_by: string | null
          discovered_turn: number | null
          id: string
          image_prompt: string | null
          image_url: string | null
          is_homeland: boolean | null
          name: string
          owner_player: string | null
          session_id: string
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_description?: string | null
          biome?: string | null
          country_id?: string | null
          created_at?: string
          description?: string | null
          discovered_by?: string | null
          discovered_turn?: number | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_homeland?: boolean | null
          name: string
          owner_player?: string | null
          session_id: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          ai_description?: string | null
          biome?: string | null
          country_id?: string | null
          created_at?: string
          description?: string | null
          discovered_by?: string | null
          discovered_turn?: number | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_homeland?: boolean | null
          name?: string
          owner_player?: string | null
          session_id?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regions_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_types: {
        Row: {
          base_quality_band: number
          category: string
          created_at: string
          description: string | null
          display_name: string
          icon: string | null
          id: string
          key: string
          replicable: boolean
          spawn_biomes: string[] | null
          storable: boolean
          strategic_weight: string
        }
        ComputedFields: never
        Insert: {
          base_quality_band?: number
          category?: string
          created_at?: string
          description?: string | null
          display_name?: string
          icon?: string | null
          id?: string
          key: string
          replicable?: boolean
          spawn_biomes?: string[] | null
          storable?: boolean
          strategic_weight?: string
        }
        Update: {
          base_quality_band?: number
          category?: string
          created_at?: string
          description?: string | null
          display_name?: string
          icon?: string | null
          id?: string
          key?: string
          replicable?: boolean
          spawn_biomes?: string[] | null
          storable?: boolean
          strategic_weight?: string
        }
        Relationships: []
      }
      road_projects: {
        Row: {
          bridge_count: number
          completed_turn: number | null
          cost_gold: number
          cost_production: number
          created_at: string
          id: string
          last_progress_turn: number | null
          level: number
          owner_player: string
          path_cells: NonNullable<Json>
          progress: number
          session_id: string
          started_turn: number
          status: string
          sub_path_cells: NonNullable<Json>
          total_work: number
          updated_at: string
          work_done: number
        }
        ComputedFields: never
        Insert: {
          bridge_count?: number
          completed_turn?: number | null
          cost_gold?: number
          cost_production?: number
          created_at?: string
          id?: string
          last_progress_turn?: number | null
          level: number
          owner_player: string
          path_cells?: NonNullable<Json>
          progress?: number
          session_id: string
          started_turn: number
          status?: string
          sub_path_cells?: NonNullable<Json>
          total_work?: number
          updated_at?: string
          work_done?: number
        }
        Update: {
          bridge_count?: number
          completed_turn?: number | null
          cost_gold?: number
          cost_production?: number
          created_at?: string
          id?: string
          last_progress_turn?: number | null
          level?: number
          owner_player?: string
          path_cells?: NonNullable<Json>
          progress?: number
          session_id?: string
          started_turn?: number
          status?: string
          sub_path_cells?: NonNullable<Json>
          total_work?: number
          updated_at?: string
          work_done?: number
        }
        Relationships: [
          {
            foreignKeyName: "road_projects_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      road_segments: {
        Row: {
          bridge_count: number
          capacity: number
          created_at: string
          friction: number
          from_x: number
          from_y: number
          id: string
          level: number
          maintenance: number
          owner_player: string
          path_cells: NonNullable<Json>
          progress: number
          project_id: string | null
          session_id: string
          speed: number
          status: string
          sub_path_cells: NonNullable<Json>
          to_x: number
          to_y: number
          updated_at: string
          utilization: number
        }
        ComputedFields: never
        Insert: {
          bridge_count?: number
          capacity?: number
          created_at?: string
          friction?: number
          from_x: number
          from_y: number
          id?: string
          level: number
          maintenance?: number
          owner_player: string
          path_cells?: NonNullable<Json>
          progress?: number
          project_id?: string | null
          session_id: string
          speed?: number
          status?: string
          sub_path_cells?: NonNullable<Json>
          to_x: number
          to_y: number
          updated_at?: string
          utilization?: number
        }
        Update: {
          bridge_count?: number
          capacity?: number
          created_at?: string
          friction?: number
          from_x?: number
          from_y?: number
          id?: string
          level?: number
          maintenance?: number
          owner_player?: string
          path_cells?: NonNullable<Json>
          progress?: number
          project_id?: string | null
          session_id?: string
          speed?: number
          status?: string
          sub_path_cells?: NonNullable<Json>
          to_x?: number
          to_y?: number
          updated_at?: string
          utilization?: number
        }
        Relationships: [
          {
            foreignKeyName: "road_segments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "road_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "road_segments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      route_state: {
        Row: {
          last_maintained_turn: number
          lifecycle_state: string
          maintenance_level: number
          player_invested_gold: number
          quality_level: number
          route_id: string
          session_id: string
          turns_unpaid: number
          updated_at: string
          upkeep_cost: number
        }
        ComputedFields: never
        Insert: {
          last_maintained_turn?: number
          lifecycle_state?: string
          maintenance_level?: number
          player_invested_gold?: number
          quality_level?: number
          route_id: string
          session_id: string
          turns_unpaid?: number
          updated_at?: string
          upkeep_cost?: number
        }
        Update: {
          last_maintained_turn?: number
          lifecycle_state?: string
          maintenance_level?: number
          player_invested_gold?: number
          quality_level?: number
          route_id?: string
          session_id?: string
          turns_unpaid?: number
          updated_at?: string
          upkeep_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "route_state_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: true
            referencedRelation: "province_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_state_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: true
            referencedRelation: "v_route_with_state"
            referencedColumns: ["route_id"]
          },
          {
            foreignKeyName: "route_state_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      rumor_generation_log: {
        Row: {
          created_at: string
          id: string
          rumors_generated: number
          session_id: string
          source_events_count: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          rumors_generated?: number
          session_id: string
          source_events_count?: number
          turn_number: number
        }
        Update: {
          created_at?: string
          id?: string
          rumors_generated?: number
          session_id?: string
          source_events_count?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "rumor_generation_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      rumors: {
        Row: {
          bias: string
          category: string
          confidence: number
          created_at: string
          entity_refs: NonNullable<Json>
          expanded_text: string | null
          id: string
          is_reminder: boolean
          reminder_of_turn: number | null
          scope: string
          session_id: string
          short_text: string
          source_hash: string
          tone: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          bias?: string
          category?: string
          confidence?: number
          created_at?: string
          entity_refs?: NonNullable<Json>
          expanded_text?: string | null
          id?: string
          is_reminder?: boolean
          reminder_of_turn?: number | null
          scope?: string
          session_id: string
          short_text: string
          source_hash: string
          tone?: string
          turn_number?: number
        }
        Update: {
          bias?: string
          category?: string
          confidence?: number
          created_at?: string
          entity_refs?: NonNullable<Json>
          expanded_text?: string | null
          id?: string
          is_reminder?: boolean
          reminder_of_turn?: number | null
          scope?: string
          session_id?: string
          short_text?: string
          source_hash?: string
          tone?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "rumors_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      rural_settlement_upgrades: {
        Row: {
          command_id: string
          cost_paid: number
          created_at: string
          from_level: number
          id: string
          owner_player: string
          session_id: string
          settlement_id: string
          to_level: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          command_id: string
          cost_paid: number
          created_at?: string
          from_level: number
          id?: string
          owner_player: string
          session_id: string
          settlement_id: string
          to_level: number
          turn_number: number
        }
        Update: {
          command_id?: string
          cost_paid?: number
          created_at?: string
          from_level?: number
          id?: string
          owner_player?: string
          session_id?: string
          settlement_id?: string
          to_level?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "rural_settlement_upgrades_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rural_settlement_upgrades_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "rural_settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      rural_settlements: {
        Row: {
          city_id: string
          command_id: string
          cost_paid: number
          created_at: string
          founded_turn: number
          grid_x: number
          grid_y: number
          id: string
          level: number
          name: string
          owner_player: string
          parcel_id: string
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          command_id: string
          cost_paid?: number
          created_at?: string
          founded_turn?: number
          grid_x: number
          grid_y: number
          id?: string
          level?: number
          name: string
          owner_player: string
          parcel_id: string
          session_id: string
          updated_at?: string
        }
        Update: {
          city_id?: string
          command_id?: string
          cost_paid?: number
          created_at?: string
          founded_turn?: number
          grid_x?: number
          grid_y?: number
          id?: string
          level?: number
          name?: string
          owner_player?: string
          parcel_id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rural_settlements_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rural_settlements_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: true
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rural_settlements_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      saga_versions: {
        Row: {
          author_player: string
          book_title: string | null
          chronicler_name: string | null
          created_at: string
          entity_id: string
          entity_type: string
          history_text: string | null
          id: string
          is_ai_generated: boolean
          published_as_book: boolean | null
          saga_text: string
          session_id: string
          source_summary: Json | null
          source_turn: number
          version: number
        }
        ComputedFields: never
        Insert: {
          author_player?: string
          book_title?: string | null
          chronicler_name?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          history_text?: string | null
          id?: string
          is_ai_generated?: boolean
          published_as_book?: boolean | null
          saga_text: string
          session_id: string
          source_summary?: Json | null
          source_turn?: number
          version?: number
        }
        Update: {
          author_player?: string
          book_title?: string | null
          chronicler_name?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          history_text?: string | null
          id?: string
          is_ai_generated?: boolean
          published_as_book?: boolean | null
          saga_text?: string
          session_id?: string
          source_summary?: Json | null
          source_turn?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "saga_versions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_objectives: {
        Row: {
          created_at: string
          fulfilled: boolean
          fulfilled_round: number | null
          id: string
          objective_text: string
          player_name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fulfilled?: boolean
          fulfilled_round?: number | null
          id?: string
          objective_text: string
          player_name: string
          session_id: string
        }
        Update: {
          created_at?: string
          fulfilled?: boolean
          fulfilled_round?: number | null
          id?: string
          objective_text?: string
          player_name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secret_objectives_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      server_config: {
        Row: {
          admin_user_id: string | null
          created_at: string | null
          delegation_enabled: boolean
          economic_params: NonNullable<Json>
          id: string
          inactivity_threshold_hours: number
          max_players: number
          session_id: string
          tick_interval_seconds: number
          time_scale: number
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          created_at?: string | null
          delegation_enabled?: boolean
          economic_params?: NonNullable<Json>
          id?: string
          inactivity_threshold_hours?: number
          max_players?: number
          session_id: string
          tick_interval_seconds?: number
          time_scale?: number
        }
        Update: {
          admin_user_id?: string | null
          created_at?: string | null
          delegation_enabled?: boolean
          economic_params?: NonNullable<Json>
          id?: string
          inactivity_threshold_hours?: number
          max_players?: number
          session_id?: string
          tick_interval_seconds?: number
          time_scale?: number
        }
        Relationships: [
          {
            foreignKeyName: "server_config_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      settlement_resource_profiles: {
        Row: {
          base_grain: number
          base_special: number
          base_wood: number
          city_id: string
          created_at: string
          founded_seed: string | null
          id: string
          produces_grain: boolean
          produces_wood: boolean
          special_resource_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_grain?: number
          base_special?: number
          base_wood?: number
          city_id: string
          created_at?: string
          founded_seed?: string | null
          id?: string
          produces_grain?: boolean
          produces_wood?: boolean
          special_resource_type?: string
          updated_at?: string
        }
        Update: {
          base_grain?: number
          base_special?: number
          base_wood?: number
          city_id?: string
          created_at?: string
          founded_seed?: string | null
          id?: string
          produces_grain?: boolean
          produces_wood?: boolean
          special_resource_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlement_resource_profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: true
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      siege_orders: {
        Row: {
          created_at: string
          issued_by: string
          seq: number
          session_id: string
          side: string
          siege_id: string
          target: NonNullable<Json>
          turn_number: number
          unit_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          issued_by: string
          seq?: number
          session_id: string
          side: string
          siege_id: string
          target: NonNullable<Json>
          turn_number: number
          unit_key: string
        }
        Update: {
          created_at?: string
          issued_by?: string
          seq?: number
          session_id?: string
          side?: string
          siege_id?: string
          target?: NonNullable<Json>
          turn_number?: number
          unit_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "siege_orders_siege_id_fkey"
            columns: ["siege_id"]
            isOneToOne: false
            referencedRelation: "sieges"
            referencedColumns: ["id"]
          },
        ]
      }
      sieges: {
        Row: {
          attacker_player: string
          attacker_stack_id: string
          city_id: string
          created_at: string
          defender_player: string
          id: string
          last_report: Json | null
          last_resolved_turn: number | null
          session_id: string
          started_turn: number
          status: string
          walls: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attacker_player: string
          attacker_stack_id: string
          city_id: string
          created_at?: string
          defender_player: string
          id?: string
          last_report?: Json | null
          last_resolved_turn?: number | null
          session_id: string
          started_turn: number
          status?: string
          walls?: NonNullable<Json>
        }
        Update: {
          attacker_player?: string
          attacker_stack_id?: string
          city_id?: string
          created_at?: string
          defender_player?: string
          id?: string
          last_report?: Json | null
          last_resolved_turn?: number | null
          session_id?: string
          started_turn?: number
          status?: string
          walls?: NonNullable<Json>
        }
        Relationships: []
      }
      simulation_log: {
        Row: {
          created_at: string
          events_generated: number
          id: string
          scope: string
          session_id: string
          triggered_by: string
          year_end: number
          year_start: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          events_generated?: number
          id?: string
          scope?: string
          session_id: string
          triggered_by?: string
          year_end: number
          year_start: number
        }
        Update: {
          created_at?: string
          events_generated?: number
          id?: string
          scope?: string
          session_id?: string
          triggered_by?: string
          year_end?: number
          year_start?: number
        }
        Relationships: [
          {
            foreignKeyName: "simulation_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sphaera_feed_items: {
        Row: {
          ai_comment: string | null
          ai_comment_author: string | null
          body: string
          category: string
          city_id: string | null
          city_name: string | null
          created_at: string
          entity_refs: Json | null
          headline: string
          icon: string
          id: string
          importance: number
          match_id: string | null
          player_id: string | null
          player_name_ref: string | null
          round_number: number
          season_id: string | null
          session_id: string
          team_id: string | null
          team_name: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          ai_comment?: string | null
          ai_comment_author?: string | null
          body?: string
          category?: string
          city_id?: string | null
          city_name?: string | null
          created_at?: string
          entity_refs?: Json | null
          headline: string
          icon?: string
          id?: string
          importance?: number
          match_id?: string | null
          player_id?: string | null
          player_name_ref?: string | null
          round_number?: number
          season_id?: string | null
          session_id: string
          team_id?: string | null
          team_name?: string | null
          turn_number?: number
        }
        Update: {
          ai_comment?: string | null
          ai_comment_author?: string | null
          body?: string
          category?: string
          city_id?: string | null
          city_name?: string | null
          created_at?: string
          entity_refs?: Json | null
          headline?: string
          icon?: string
          id?: string
          importance?: number
          match_id?: string | null
          player_id?: string | null
          player_name_ref?: string | null
          round_number?: number
          season_id?: string | null
          session_id?: string
          team_id?: string | null
          team_name?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "sphaera_feed_items_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sphaera_feed_items_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "league_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sphaera_feed_items_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "league_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sphaera_feed_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sphaera_feed_items_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "league_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_associations: {
        Row: {
          association_type: string
          budget: number
          building_id: string | null
          city_id: string
          color_primary: string | null
          color_secondary: string | null
          created_at: string
          description: string | null
          emblem_url: string | null
          fan_base: number
          founded_turn: number
          id: string
          intake_cycle_turns: number
          last_intake_turn: number
          motto: string | null
          name: string
          player_name: string
          reputation: number
          scouting_level: number
          session_id: string
          status: string
          training_quality: number
          updated_at: string
          youth_development: number
        }
        ComputedFields: never
        Insert: {
          association_type?: string
          budget?: number
          building_id?: string | null
          city_id: string
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          description?: string | null
          emblem_url?: string | null
          fan_base?: number
          founded_turn?: number
          id?: string
          intake_cycle_turns?: number
          last_intake_turn?: number
          motto?: string | null
          name?: string
          player_name: string
          reputation?: number
          scouting_level?: number
          session_id: string
          status?: string
          training_quality?: number
          updated_at?: string
          youth_development?: number
        }
        Update: {
          association_type?: string
          budget?: number
          building_id?: string | null
          city_id?: string
          color_primary?: string | null
          color_secondary?: string | null
          created_at?: string
          description?: string | null
          emblem_url?: string | null
          fan_base?: number
          founded_turn?: number
          id?: string
          intake_cycle_turns?: number
          last_intake_turn?: number
          motto?: string | null
          name?: string
          player_name?: string
          reputation?: number
          scouting_level?: number
          session_id?: string
          status?: string
          training_quality?: number
          updated_at?: string
          youth_development?: number
        }
        Relationships: [
          {
            foreignKeyName: "sports_associations_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_associations_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sports_associations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      state_import_purchases: {
        Row: {
          amount: number
          command_id: string
          counterparty: string
          created_at: string
          id: string
          player_name: string
          purpose: string
          realm_id: string
          resource_key: string
          session_id: string
          site_parcel_id: string
          state_gold_after: number
          state_gold_before: number
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          command_id: string
          counterparty?: string
          created_at?: string
          id?: string
          player_name: string
          purpose: string
          realm_id: string
          resource_key: string
          session_id: string
          site_parcel_id: string
          state_gold_after: number
          state_gold_before: number
          turn_number: number
        }
        Update: {
          amount?: number
          command_id?: string
          counterparty?: string
          created_at?: string
          id?: string
          player_name?: string
          purpose?: string
          realm_id?: string
          resource_key?: string
          session_id?: string
          site_parcel_id?: string
          state_gold_after?: number
          state_gold_before?: number
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "state_import_purchases_realm_id_fkey"
            columns: ["realm_id"]
            isOneToOne: false
            referencedRelation: "realm_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "state_import_purchases_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      structure_production_orders: {
        Row: {
          created_at: string
          id: string
          mode: string
          session_id: string
          structure_id: string
          structure_type: string
          target_basket_key: string | null
          target_good_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode?: string
          session_id: string
          structure_id: string
          structure_type: string
          target_basket_key?: string | null
          target_good_key?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          session_id?: string
          structure_id?: string
          structure_type?: string
          target_basket_key?: string | null
          target_good_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "structure_production_orders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      supply_chain_state: {
        Row: {
          connected_to_capital: boolean
          created_at: string
          hop_distance: number
          id: string
          isolation_turns: number
          morale_modifier: number
          node_id: string
          production_modifier: number
          route_quality: number
          session_id: string
          stability_modifier: number
          supply_level: number
          supply_source_node_id: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          connected_to_capital?: boolean
          created_at?: string
          hop_distance?: number
          id?: string
          isolation_turns?: number
          morale_modifier?: number
          node_id: string
          production_modifier?: number
          route_quality?: number
          session_id: string
          stability_modifier?: number
          supply_level?: number
          supply_source_node_id?: string | null
          turn_number?: number
        }
        Update: {
          connected_to_capital?: boolean
          created_at?: string
          hop_distance?: number
          id?: string
          isolation_turns?: number
          morale_modifier?: number
          node_id?: string
          production_modifier?: number
          route_quality?: number
          session_id?: string
          stability_modifier?: number
          supply_level?: number
          supply_source_node_id?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "supply_chain_state_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      territory_district_parcels: {
        Row: {
          district_id: string
          parcel_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          district_id: string
          parcel_id: string
          session_id: string
        }
        Update: {
          district_id?: string
          parcel_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "territory_district_parcels_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "territory_districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_district_parcels_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: true
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
        ]
      }
      territory_districts: {
        Row: {
          city_id: string
          created_at: string
          created_turn: number
          id: string
          kind: string
          name: string
          owner_player: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          created_turn?: number
          id?: string
          kind?: string
          name: string
          owner_player: string
          session_id: string
        }
        Update: {
          city_id?: string
          created_at?: string
          created_turn?: number
          id?: string
          kind?: string
          name?: string
          owner_player?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "territory_districts_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_districts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tile_infrastructure: {
        Row: {
          completed_turn: number | null
          created_at: string
          grid_x: number
          grid_y: number
          id: string
          last_progress_turn: number | null
          level: number
          owner_player: string
          progress: number
          session_id: string
          started_turn: number | null
          status: string
          target_level: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_turn?: number | null
          created_at?: string
          grid_x: number
          grid_y: number
          id?: string
          last_progress_turn?: number | null
          level?: number
          owner_player: string
          progress?: number
          session_id: string
          started_turn?: number | null
          status?: string
          target_level?: number | null
          updated_at?: string
        }
        Update: {
          completed_turn?: number | null
          created_at?: string
          grid_x?: number
          grid_y?: number
          id?: string
          last_progress_turn?: number | null
          level?: number
          owner_player?: string
          progress?: number
          session_id?: string
          started_turn?: number | null
          status?: string
          target_level?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tile_infrastructure_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tile_parcel_contents: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          parcel_id: string
          session_id: string
          slots_used: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          parcel_id: string
          session_id: string
          slots_used?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          parcel_id?: string
          session_id?: string
          slots_used?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tile_parcel_contents_parcel_id_fkey"
            columns: ["parcel_id"]
            isOneToOne: false
            referencedRelation: "tile_parcels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tile_parcel_contents_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tile_parcels: {
        Row: {
          build_cost_multiplier: number
          buildable: boolean
          building_id: string | null
          capacity_slots: number
          city_id: string | null
          claim_kind: string | null
          claimed_turn: number | null
          created_at: string
          district_id: string | null
          elevation: number
          grid_x: number
          grid_y: number
          id: string
          land_use: string
          owner_player: string | null
          parcel_index: number
          parcel_x: number
          parcel_y: number
          region_name: string | null
          session_id: string
          status: string
          sub_biome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          build_cost_multiplier?: number
          buildable?: boolean
          building_id?: string | null
          capacity_slots?: number
          city_id?: string | null
          claim_kind?: string | null
          claimed_turn?: number | null
          created_at?: string
          district_id?: string | null
          elevation?: number
          grid_x: number
          grid_y: number
          id?: string
          land_use?: string
          owner_player?: string | null
          parcel_index: number
          parcel_x: number
          parcel_y: number
          region_name?: string | null
          session_id: string
          status?: string
          sub_biome?: string
          updated_at?: string
        }
        Update: {
          build_cost_multiplier?: number
          buildable?: boolean
          building_id?: string | null
          capacity_slots?: number
          city_id?: string | null
          claim_kind?: string | null
          claimed_turn?: number | null
          created_at?: string
          district_id?: string | null
          elevation?: number
          grid_x?: number
          grid_y?: number
          id?: string
          land_use?: string
          owner_player?: string | null
          parcel_index?: number
          parcel_x?: number
          parcel_y?: number
          region_name?: string | null
          session_id?: string
          status?: string
          sub_biome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tile_parcels_building_id_fkey"
            columns: ["building_id"]
            isOneToOne: false
            referencedRelation: "city_buildings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tile_parcels_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tile_parcels_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "city_districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tile_parcels_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      time_pools: {
        Row: {
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          pool_name: string
          resets_at: string | null
          session_id: string
          total_minutes: number
          used_minutes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          pool_name: string
          resets_at?: string | null
          session_id: string
          total_minutes?: number
          used_minutes?: number
        }
        Update: {
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          pool_name?: string
          resets_at?: string | null
          session_id?: string
          total_minutes?: number
          used_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "time_pools_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_flows: {
        Row: {
          created_at: string
          effective_price: number
          flow_type: string
          friction_score: number
          good_key: string
          id: string
          maturity: number
          path_cells: Json | null
          price_band: number
          provenance: NonNullable<Json>
          quality_band: number
          route_path_id: string | null
          session_id: string
          source_city_id: string
          source_node_id: string | null
          source_player: string | null
          status: string
          target_city_id: string
          target_node_id: string | null
          target_player: string | null
          trade_pressure: number
          transport_modes: string[]
          turn_created: number
          volume_per_turn: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_price?: number
          flow_type?: string
          friction_score?: number
          good_key: string
          id?: string
          maturity?: number
          path_cells?: Json | null
          price_band?: number
          provenance?: NonNullable<Json>
          quality_band?: number
          route_path_id?: string | null
          session_id: string
          source_city_id: string
          source_node_id?: string | null
          source_player?: string | null
          status?: string
          target_city_id: string
          target_node_id?: string | null
          target_player?: string | null
          trade_pressure?: number
          transport_modes?: string[]
          turn_created?: number
          volume_per_turn?: number
        }
        Update: {
          created_at?: string
          effective_price?: number
          flow_type?: string
          friction_score?: number
          good_key?: string
          id?: string
          maturity?: number
          path_cells?: Json | null
          price_band?: number
          provenance?: NonNullable<Json>
          quality_band?: number
          route_path_id?: string | null
          session_id?: string
          source_city_id?: string
          source_node_id?: string | null
          source_player?: string | null
          status?: string
          target_city_id?: string
          target_node_id?: string | null
          target_player?: string | null
          trade_pressure?: number
          transport_modes?: string[]
          turn_created?: number
          volume_per_turn?: number
        }
        Relationships: [
          {
            foreignKeyName: "trade_flows_good_key_fkey"
            columns: ["good_key"]
            isOneToOne: false
            referencedRelation: "goods"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "trade_flows_route_path_id_fkey"
            columns: ["route_path_id"]
            isOneToOne: false
            referencedRelation: "flow_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_flows_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_log: {
        Row: {
          amount: number
          created_at: string
          from_player: string
          id: string
          note: string | null
          resource_type: string
          session_id: string
          to_player: string
          trade_type: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          from_player: string
          id?: string
          note?: string | null
          resource_type: string
          session_id: string
          to_player: string
          trade_type?: string
          turn_number?: number
        }
        Update: {
          amount?: number
          created_at?: string
          from_player?: string
          id?: string
          note?: string | null
          resource_type?: string
          session_id?: string
          to_player?: string
          trade_type?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "trade_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_offers: {
        Row: {
          created_at: string
          duration_turns: number | null
          from_city_id: string
          from_player: string
          id: string
          message: string | null
          offer_resources: NonNullable<Json>
          request_resources: NonNullable<Json>
          responded_at: string | null
          session_id: string
          status: string
          to_city_id: string
          to_player: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_turns?: number | null
          from_city_id: string
          from_player: string
          id?: string
          message?: string | null
          offer_resources?: NonNullable<Json>
          request_resources?: NonNullable<Json>
          responded_at?: string | null
          session_id: string
          status?: string
          to_city_id: string
          to_player: string
          turn_number?: number
        }
        Update: {
          created_at?: string
          duration_turns?: number | null
          from_city_id?: string
          from_player?: string
          id?: string
          message?: string | null
          offer_resources?: NonNullable<Json>
          request_resources?: NonNullable<Json>
          responded_at?: string | null
          session_id?: string
          status?: string
          to_city_id?: string
          to_player?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "trade_offers_from_city_id_fkey"
            columns: ["from_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_offers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_offers_to_city_id_fkey"
            columns: ["to_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_routes: {
        Row: {
          amount_per_turn: number
          created_at: string
          duration_turns: number | null
          end_node_id: string | null
          expires_turn: number | null
          from_city_id: string
          from_player: string
          gold_per_turn: number | null
          id: string
          narrative: string | null
          resource_type: string
          return_amount: number | null
          return_resource_type: string | null
          route_safety: number
          session_id: string
          start_node_id: string | null
          started_turn: number
          status: string
          to_city_id: string
          to_player: string
        }
        ComputedFields: never
        Insert: {
          amount_per_turn?: number
          created_at?: string
          duration_turns?: number | null
          end_node_id?: string | null
          expires_turn?: number | null
          from_city_id: string
          from_player: string
          gold_per_turn?: number | null
          id?: string
          narrative?: string | null
          resource_type?: string
          return_amount?: number | null
          return_resource_type?: string | null
          route_safety?: number
          session_id: string
          start_node_id?: string | null
          started_turn?: number
          status?: string
          to_city_id: string
          to_player: string
        }
        Update: {
          amount_per_turn?: number
          created_at?: string
          duration_turns?: number | null
          end_node_id?: string | null
          expires_turn?: number | null
          from_city_id?: string
          from_player?: string
          gold_per_turn?: number | null
          id?: string
          narrative?: string | null
          resource_type?: string
          return_amount?: number | null
          return_resource_type?: string | null
          route_safety?: number
          session_id?: string
          start_node_id?: string | null
          started_turn?: number
          status?: string
          to_city_id?: string
          to_player?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_routes_end_node_id_fkey"
            columns: ["end_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_routes_from_city_id_fkey"
            columns: ["from_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_routes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_routes_start_node_id_fkey"
            columns: ["start_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_routes_to_city_id_fkey"
            columns: ["to_city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_system_basket_supply: {
        Row: {
          avg_quality: number
          basket_key: string
          computed_at: string
          price_index: number
          session_id: string
          shortage: number
          surplus: number
          total_demand: number
          total_supply: number
          trade_system_id: string
        }
        ComputedFields: never
        Insert: {
          avg_quality?: number
          basket_key: string
          computed_at?: string
          price_index?: number
          session_id: string
          shortage?: number
          surplus?: number
          total_demand?: number
          total_supply?: number
          trade_system_id: string
        }
        Update: {
          avg_quality?: number
          basket_key?: string
          computed_at?: string
          price_index?: number
          session_id?: string
          shortage?: number
          surplus?: number
          total_demand?: number
          total_supply?: number
          trade_system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_system_basket_supply_trade_system_id_fkey"
            columns: ["trade_system_id"]
            isOneToOne: false
            referencedRelation: "trade_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_system_node_snapshot: {
        Row: {
          node_id: string
          session_id: string
          snapshot_at: string
          snapshot_turn: number | null
          system_key: string | null
          trade_system_id: string | null
        }
        ComputedFields: never
        Insert: {
          node_id: string
          session_id: string
          snapshot_at?: string
          snapshot_turn?: number | null
          system_key?: string | null
          trade_system_id?: string | null
        }
        Update: {
          node_id?: string
          session_id?: string
          snapshot_at?: string
          snapshot_turn?: number | null
          system_key?: string | null
          trade_system_id?: string | null
        }
        Relationships: []
      }
      trade_systems: {
        Row: {
          computed_turn: number | null
          created_at: string
          id: string
          member_players: string[]
          node_count: number
          route_count: number
          session_id: string
          spur_connected_nodes: number
          system_key: string
          total_capacity: number
          total_importance: number
          total_production_capacity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          computed_turn?: number | null
          created_at?: string
          id?: string
          member_players?: string[]
          node_count?: number
          route_count?: number
          session_id: string
          spur_connected_nodes?: number
          system_key: string
          total_capacity?: number
          total_importance?: number
          total_production_capacity?: number
          updated_at?: string
        }
        Update: {
          computed_turn?: number | null
          created_at?: string
          id?: string
          member_players?: string[]
          node_count?: number
          route_count?: number
          session_id?: string
          spur_connected_nodes?: number
          system_key?: string
          total_capacity?: number
          total_importance?: number
          total_production_capacity?: number
          updated_at?: string
        }
        Relationships: []
      }
      travel_orders: {
        Row: {
          arrives_at: string
          created_at: string | null
          departed_at: string | null
          entity_id: string | null
          entity_type: string
          from_province_id: string | null
          id: string
          player_name: string
          session_id: string
          status: string
          to_province_id: string | null
        }
        ComputedFields: never
        Insert: {
          arrives_at: string
          created_at?: string | null
          departed_at?: string | null
          entity_id?: string | null
          entity_type?: string
          from_province_id?: string | null
          id?: string
          player_name: string
          session_id: string
          status?: string
          to_province_id?: string | null
        }
        Update: {
          arrives_at?: string
          created_at?: string | null
          departed_at?: string | null
          entity_id?: string | null
          entity_type?: string
          from_province_id?: string | null
          id?: string
          player_name?: string
          session_id?: string
          status?: string
          to_province_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "travel_orders_from_province_id_fkey"
            columns: ["from_province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_orders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_orders_to_province_id_fkey"
            columns: ["to_province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_routes: {
        Row: {
          created_at: string | null
          distance_minutes: number
          from_province_id: string | null
          id: string
          is_active: boolean
          session_id: string
          terrain_modifier: number
          to_province_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          distance_minutes?: number
          from_province_id?: string | null
          id?: string
          is_active?: boolean
          session_id: string
          terrain_modifier?: number
          to_province_id?: string | null
        }
        Update: {
          created_at?: string | null
          distance_minutes?: number
          from_province_id?: string | null
          id?: string
          is_active?: boolean
          session_id?: string
          terrain_modifier?: number
          to_province_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "travel_routes_from_province_id_fkey"
            columns: ["from_province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_routes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_routes_to_province_id_fkey"
            columns: ["to_province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
        ]
      }
      turn_briefings: {
        Row: {
          briefing_text: string
          created_at: string
          data_summary: Json | null
          id: string
          player_name: string
          session_id: string
          turn_number: number
          watched_reports: Json | null
        }
        ComputedFields: never
        Insert: {
          briefing_text: string
          created_at?: string
          data_summary?: Json | null
          id?: string
          player_name: string
          session_id: string
          turn_number: number
          watched_reports?: Json | null
        }
        Update: {
          briefing_text?: string
          created_at?: string
          data_summary?: Json | null
          id?: string
          player_name?: string
          session_id?: string
          turn_number?: number
          watched_reports?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "turn_briefings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      turn_digests: {
        Row: {
          created_at: string
          digest: NonNullable<Json>
          id: string
          importance: number
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          digest?: NonNullable<Json>
          id?: string
          importance?: number
          session_id: string
          turn_number: number
        }
        Update: {
          created_at?: string
          digest?: NonNullable<Json>
          id?: string
          importance?: number
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "turn_digests_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      turn_execution_guards: {
        Row: {
          error: string | null
          execution_token: string | null
          finished_at: string | null
          report: NonNullable<Json>
          resumable: boolean
          session_id: string
          started_at: string
          status: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          execution_token?: string | null
          finished_at?: string | null
          report?: NonNullable<Json>
          resumable?: boolean
          session_id: string
          started_at?: string
          status: string
          turn_number: number
        }
        Update: {
          error?: string | null
          execution_token?: string | null
          finished_at?: string | null
          report?: NonNullable<Json>
          resumable?: boolean
          session_id?: string
          started_at?: string
          status?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "turn_execution_guards_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      turn_phase_journal: {
        Row: {
          completed_at: string
          phase: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          phase: string
          result?: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          completed_at?: string
          phase?: string
          result?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "turn_phase_journal_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      turn_summaries: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string
          id: string
          session_id: string
          status: string
          summary_text: string | null
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          session_id: string
          status?: string
          summary_text?: string | null
          turn_number: number
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          session_id?: string
          status?: string
          summary_text?: string | null
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "turn_summaries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_type_visuals: {
        Row: {
          created_at: string
          id: string
          image_prompt: string | null
          image_url: string | null
          player_name: string
          session_id: string
          unit_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          player_name: string
          session_id: string
          unit_type: string
        }
        Update: {
          created_at?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          player_name?: string
          session_id?: string
          unit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_type_visuals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      war_declarations: {
        Row: {
          created_at: string
          declared_turn: number
          declaring_player: string
          diplomatic_effects: Json | null
          ended_turn: number | null
          epic_text: string | null
          id: string
          manifest_text: string | null
          peace_conditions: Json | null
          peace_offer_text: string | null
          peace_offered_by: string | null
          session_id: string
          stability_penalty_applied: boolean
          status: string
          surprise_war: boolean
          target_player: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          declared_turn?: number
          declaring_player: string
          diplomatic_effects?: Json | null
          ended_turn?: number | null
          epic_text?: string | null
          id?: string
          manifest_text?: string | null
          peace_conditions?: Json | null
          peace_offer_text?: string | null
          peace_offered_by?: string | null
          session_id: string
          stability_penalty_applied?: boolean
          status?: string
          surprise_war?: boolean
          target_player: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          declared_turn?: number
          declaring_player?: string
          diplomatic_effects?: Json | null
          ended_turn?: number | null
          epic_text?: string | null
          id?: string
          manifest_text?: string | null
          peace_conditions?: Json | null
          peace_offer_text?: string | null
          peace_offered_by?: string | null
          session_id?: string
          stability_penalty_applied?: boolean
          status?: string
          surprise_war?: boolean
          target_player?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "war_declarations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      wiki_entries: {
        Row: {
          ai_description: string | null
          body_md: string | null
          content_locked: boolean
          created_at: string
          entity_id: string | null
          entity_name: string
          entity_type: string
          generating_lock: string | null
          generation_status: string
          generation_version: number
          history_cache: Json | null
          id: string
          image_generation_status: string
          image_locked: boolean
          image_prompt: string | null
          image_url: string | null
          last_enriched_turn: number | null
          last_generated_at: string | null
          needs_enrichment: boolean
          owner_player: string
          references: Json | null
          saga_cache: Json | null
          session_id: string
          static_identity: Json | null
          summary: string | null
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_description?: string | null
          body_md?: string | null
          content_locked?: boolean
          created_at?: string
          entity_id?: string | null
          entity_name: string
          entity_type?: string
          generating_lock?: string | null
          generation_status?: string
          generation_version?: number
          history_cache?: Json | null
          id?: string
          image_generation_status?: string
          image_locked?: boolean
          image_prompt?: string | null
          image_url?: string | null
          last_enriched_turn?: number | null
          last_generated_at?: string | null
          needs_enrichment?: boolean
          owner_player: string
          references?: Json | null
          saga_cache?: Json | null
          session_id: string
          static_identity?: Json | null
          summary?: string | null
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          ai_description?: string | null
          body_md?: string | null
          content_locked?: boolean
          created_at?: string
          entity_id?: string | null
          entity_name?: string
          entity_type?: string
          generating_lock?: string | null
          generation_status?: string
          generation_version?: number
          history_cache?: Json | null
          id?: string
          image_generation_status?: string
          image_locked?: boolean
          image_prompt?: string | null
          image_url?: string | null
          last_enriched_turn?: number | null
          last_generated_at?: string | null
          needs_enrichment?: boolean
          owner_player?: string
          references?: Json | null
          saga_cache?: Json | null
          session_id?: string
          static_identity?: Json | null
          summary?: string | null
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wiki_entries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      wiki_entry_versions: {
        Row: {
          change_reason: string | null
          changed_by: string
          created_at: string
          field_changed: string
          id: string
          image_custom_prompt: string | null
          new_image_url: string | null
          new_value: string | null
          old_image_url: string | null
          old_value: string | null
          session_id: string
          version_number: number
          wiki_entry_id: string
        }
        ComputedFields: never
        Insert: {
          change_reason?: string | null
          changed_by?: string
          created_at?: string
          field_changed?: string
          id?: string
          image_custom_prompt?: string | null
          new_image_url?: string | null
          new_value?: string | null
          old_image_url?: string | null
          old_value?: string | null
          session_id: string
          version_number?: number
          wiki_entry_id: string
        }
        Update: {
          change_reason?: string | null
          changed_by?: string
          created_at?: string
          field_changed?: string
          id?: string
          image_custom_prompt?: string | null
          new_image_url?: string | null
          new_value?: string | null
          old_image_url?: string | null
          old_value?: string | null
          session_id?: string
          version_number?: number
          wiki_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wiki_entry_versions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      wiki_event_refs: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          impact_score: number
          meta: Json | null
          ref_id: string
          ref_label: string
          ref_type: string
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          impact_score?: number
          meta?: Json | null
          ref_id: string
          ref_label?: string
          ref_type?: string
          session_id: string
          turn_number?: number
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          impact_score?: number
          meta?: Json | null
          ref_id?: string
          ref_label?: string
          ref_type?: string
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "wiki_event_refs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      wonder_draft_images: {
        Row: {
          created_at: string
          id: string
          image_prompt: string | null
          image_url: string
          wonder_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_prompt?: string | null
          image_url: string
          wonder_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_prompt?: string | null
          image_url?: string
          wonder_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonder_draft_images_wonder_id_fkey"
            columns: ["wonder_id"]
            isOneToOne: false
            referencedRelation: "wonders"
            referencedColumns: ["id"]
          },
        ]
      }
      wonders: {
        Row: {
          bonus: string | null
          city_name: string | null
          created_at: string
          description: string | null
          era: string
          id: string
          image_prompt: string | null
          image_url: string | null
          memory_fact: string | null
          name: string
          owner_player: string
          session_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus?: string | null
          city_name?: string | null
          created_at?: string
          description?: string | null
          era?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          memory_fact?: string | null
          name: string
          owner_player: string
          session_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          bonus?: string | null
          city_name?: string | null
          created_at?: string
          description?: string | null
          era?: string
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          memory_fact?: string | null
          name?: string
          owner_player?: string
          session_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wonders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_action_log: {
        Row: {
          action_type: string
          created_at: string
          description: string
          id: string
          metadata: Json | null
          player_name: string
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description: string
          id?: string
          metadata?: Json | null
          player_name: string
          session_id: string
          turn_number: number
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string
          id?: string
          metadata?: Json | null
          player_name?: string
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_action_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_crises: {
        Row: {
          affected_cities: string[] | null
          created_at: string
          crisis_type: string
          description: string
          id: string
          resolved: boolean
          resolved_round: number | null
          session_id: string
          title: string
          trigger_round: number
        }
        ComputedFields: never
        Insert: {
          affected_cities?: string[] | null
          created_at?: string
          crisis_type?: string
          description: string
          id?: string
          resolved?: boolean
          resolved_round?: number | null
          session_id: string
          title: string
          trigger_round?: number
        }
        Update: {
          affected_cities?: string[] | null
          created_at?: string
          crisis_type?: string
          description?: string
          id?: string
          resolved?: boolean
          resolved_round?: number | null
          session_id?: string
          title?: string
          trigger_round?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_crises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_events: {
        Row: {
          affected_players: string[] | null
          ai_image_prompt: string | null
          ai_image_url: string | null
          auto_publish_after_turns: number | null
          created_at: string
          created_by_type: string
          created_by_user_id: string | null
          created_turn: number | null
          date: string | null
          date_precision: string
          description: string | null
          event_category: string
          id: string
          location_id: string | null
          participants: NonNullable<Json>
          player_edited: boolean
          references: Json | null
          related_event_ids: string[] | null
          session_id: string
          slug: string
          status: string
          summary: string | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_players?: string[] | null
          ai_image_prompt?: string | null
          ai_image_url?: string | null
          auto_publish_after_turns?: number | null
          created_at?: string
          created_by_type?: string
          created_by_user_id?: string | null
          created_turn?: number | null
          date?: string | null
          date_precision?: string
          description?: string | null
          event_category?: string
          id?: string
          location_id?: string | null
          participants?: NonNullable<Json>
          player_edited?: boolean
          references?: Json | null
          related_event_ids?: string[] | null
          session_id: string
          slug: string
          status?: string
          summary?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          affected_players?: string[] | null
          ai_image_prompt?: string | null
          ai_image_url?: string | null
          auto_publish_after_turns?: number | null
          created_at?: string
          created_by_type?: string
          created_by_user_id?: string | null
          created_turn?: number | null
          date?: string | null
          date_precision?: string
          description?: string | null
          event_category?: string
          id?: string
          location_id?: string | null
          participants?: NonNullable<Json>
          player_edited?: boolean
          references?: Json | null
          related_event_ids?: string[] | null
          session_id?: string
          slug?: string
          status?: string
          summary?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "world_events_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_feed_items: {
        Row: {
          content: string
          created_at: string
          feed_type: string
          id: string
          importance: string
          linked_city: string | null
          linked_event_id: string | null
          references: Json | null
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          feed_type?: string
          id?: string
          importance?: string
          linked_city?: string | null
          linked_event_id?: string | null
          references?: Json | null
          session_id: string
          turn_number: number
        }
        Update: {
          content?: string
          created_at?: string
          feed_type?: string
          id?: string
          importance?: string
          linked_city?: string | null
          linked_event_id?: string | null
          references?: Json | null
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_feed_items_linked_event_id_fkey"
            columns: ["linked_event_id"]
            isOneToOne: false
            referencedRelation: "game_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_feed_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_foundations: {
        Row: {
          bootstrap_error: string | null
          bootstrap_status: string | null
          created_at: string
          created_by: string | null
          grid_kind: string
          grid_version: number
          id: string
          initial_factions: string[] | null
          map_height: number | null
          map_width: number | null
          npc_count: number | null
          npc_placement: string | null
          pre_world_premise: string | null
          premise: string
          present_premise: string | null
          session_id: string
          tone: string
          victory_style: string
          world_name: string
          worldgen_spec: Json | null
          worldgen_version: number | null
        }
        ComputedFields: never
        Insert: {
          bootstrap_error?: string | null
          bootstrap_status?: string | null
          created_at?: string
          created_by?: string | null
          grid_kind?: string
          grid_version?: number
          id?: string
          initial_factions?: string[] | null
          map_height?: number | null
          map_width?: number | null
          npc_count?: number | null
          npc_placement?: string | null
          pre_world_premise?: string | null
          premise: string
          present_premise?: string | null
          session_id: string
          tone?: string
          victory_style?: string
          world_name: string
          worldgen_spec?: Json | null
          worldgen_version?: number | null
        }
        Update: {
          bootstrap_error?: string | null
          bootstrap_status?: string | null
          created_at?: string
          created_by?: string | null
          grid_kind?: string
          grid_version?: number
          id?: string
          initial_factions?: string[] | null
          map_height?: number | null
          map_width?: number | null
          npc_count?: number | null
          npc_placement?: string | null
          pre_world_premise?: string | null
          premise?: string
          present_premise?: string | null
          session_id?: string
          tone?: string
          victory_style?: string
          world_name?: string
          worldgen_spec?: Json | null
          worldgen_version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "world_foundations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_history_chapters: {
        Row: {
          chapter_text: string
          chapter_title: string
          created_at: string
          epoch_style: string
          from_turn: number
          id: string
          references: Json | null
          session_id: string
          to_turn: number
        }
        ComputedFields: never
        Insert: {
          chapter_text: string
          chapter_title: string
          created_at?: string
          epoch_style?: string
          from_turn?: number
          id?: string
          references?: Json | null
          session_id: string
          to_turn?: number
        }
        Update: {
          chapter_text?: string
          chapter_title?: string
          created_at?: string
          epoch_style?: string
          from_turn?: number
          id?: string
          references?: Json | null
          session_id?: string
          to_turn?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_history_chapters_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_layer_tick_guards: {
        Row: {
          created_at: string
          result: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          result?: NonNullable<Json>
          session_id: string
          turn_number: number
        }
        Update: {
          created_at?: string
          result?: NonNullable<Json>
          session_id?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_layer_tick_guards_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_memories: {
        Row: {
          approved: boolean
          category: string
          city_id: string | null
          created_at: string
          created_round: number
          id: string
          province_id: string | null
          session_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          category?: string
          city_id?: string | null
          created_at?: string
          created_round?: number
          id?: string
          province_id?: string | null
          session_id: string
          text: string
        }
        Update: {
          approved?: boolean
          category?: string
          city_id?: string | null
          created_at?: string
          created_round?: number
          id?: string
          province_id?: string | null
          session_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "world_memories_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_memories_province_id_fkey"
            columns: ["province_id"]
            isOneToOne: false
            referencedRelation: "provinces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_memories_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_node_outputs: {
        Row: {
          basket_key: string
          created_at: string
          exportable_ratio: number
          good_key: string | null
          id: string
          node_id: string
          quality: number
          quantity: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          basket_key: string
          created_at?: string
          exportable_ratio?: number
          good_key?: string | null
          id?: string
          node_id: string
          quality?: number
          quantity?: number
          session_id: string
        }
        Update: {
          basket_key?: string
          created_at?: string
          exportable_ratio?: number
          good_key?: string | null
          id?: string
          node_id?: string
          quality?: number
          quantity?: number
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "world_node_outputs_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      world_premise: {
        Row: {
          constraints: string | null
          cosmology: string | null
          created_at: string
          economic_bias: string | null
          epoch_style: string
          geography_blueprint: Json | null
          id: string
          is_active: boolean
          lore_bible: string | null
          narrative_rules: NonNullable<Json>
          seed: string | null
          session_id: string
          updated_at: string
          version: number
          war_bias: string | null
          world_vibe: string | null
          writing_style: string | null
        }
        ComputedFields: never
        Insert: {
          constraints?: string | null
          cosmology?: string | null
          created_at?: string
          economic_bias?: string | null
          epoch_style?: string
          geography_blueprint?: Json | null
          id?: string
          is_active?: boolean
          lore_bible?: string | null
          narrative_rules?: NonNullable<Json>
          seed?: string | null
          session_id: string
          updated_at?: string
          version?: number
          war_bias?: string | null
          world_vibe?: string | null
          writing_style?: string | null
        }
        Update: {
          constraints?: string | null
          cosmology?: string | null
          created_at?: string
          economic_bias?: string | null
          epoch_style?: string
          geography_blueprint?: Json | null
          id?: string
          is_active?: boolean
          lore_bible?: string | null
          narrative_rules?: NonNullable<Json>
          seed?: string | null
          session_id?: string
          updated_at?: string
          version?: number
          war_bias?: string | null
          world_vibe?: string | null
          writing_style?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "world_premise_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      world_routes: {
        Row: {
          capacity_value: number | null
          control_state: string | null
          controlled_by: string | null
          created_at: string | null
          economic_value: number | null
          end_node_id: string | null
          id: string
          metadata: Json | null
          military_value: number | null
          name: string
          route_kind: string
          route_path: Json | null
          session_id: string
          start_node_id: string | null
          strategic_value: number | null
          updated_at: string | null
          waypoint_node_ids: string[] | null
        }
        ComputedFields: never
        Insert: {
          capacity_value?: number | null
          control_state?: string | null
          controlled_by?: string | null
          created_at?: string | null
          economic_value?: number | null
          end_node_id?: string | null
          id?: string
          metadata?: Json | null
          military_value?: number | null
          name: string
          route_kind?: string
          route_path?: Json | null
          session_id: string
          start_node_id?: string | null
          strategic_value?: number | null
          updated_at?: string | null
          waypoint_node_ids?: string[] | null
        }
        Update: {
          capacity_value?: number | null
          control_state?: string | null
          controlled_by?: string | null
          created_at?: string | null
          economic_value?: number | null
          end_node_id?: string | null
          id?: string
          metadata?: Json | null
          military_value?: number | null
          name?: string
          route_kind?: string
          route_path?: Json | null
          session_id?: string
          start_node_id?: string | null
          strategic_value?: number | null
          updated_at?: string | null
          waypoint_node_ids?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "world_routes_end_node_id_fkey"
            columns: ["end_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_routes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "world_routes_start_node_id_fkey"
            columns: ["start_node_id"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      world_tick_log: {
        Row: {
          created_at: string
          finished_at: string | null
          id: string
          results: NonNullable<Json>
          session_id: string
          started_at: string
          status: string
          turn_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished_at?: string | null
          id?: string
          results?: NonNullable<Json>
          session_id: string
          started_at?: string
          status?: string
          turn_number: number
        }
        Update: {
          created_at?: string
          finished_at?: string | null
          id?: string
          results?: NonNullable<Json>
          session_id?: string
          started_at?: string
          status?: string
          turn_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "world_tick_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      chronicle_source: {
        Row: {
          affected_player: string | null
          ai_image_prompt: string | null
          ai_image_url: string | null
          city_id: string | null
          confirmed: boolean | null
          created_at: string | null
          description: string | null
          event_category: string | null
          event_type: string | null
          id: string | null
          importance: string | null
          location: string | null
          participants: Json | null
          reference: Json | null
          session_id: string | null
          source_table: string | null
          summary: string | null
          tags: string[] | null
          title: string | null
          turn_number: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_route_with_state: {
        Row: {
          last_maintained_turn: number | null
          lifecycle_state: string | null
          maintenance_level: number | null
          node_a: string | null
          node_b: string | null
          player_invested_gold: number | null
          route_control_cache: string | null
          route_id: string | null
          route_type: string | null
          session_id: string | null
          turns_unpaid: number | null
          upkeep_cost: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "province_routes_node_a_fkey"
            columns: ["node_a"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_routes_node_b_fkey"
            columns: ["node_b"]
            isOneToOne: false
            referencedRelation: "province_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "province_routes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      acquire_economy_refresh_lock: {
        Args: { p_session: string }
        Returns: boolean
      }
      acquire_turn_execution: {
        Args: { p_session: string; p_turn: number }
        Returns: boolean
      }
      add_farm_field: {
        Args: {
          p_cost: number
          p_farm: string
          p_field: string
          p_max: number
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      add_parcel_to_district: {
        Args: {
          p_district: string
          p_parcel: string
          p_player: string
          p_session: string
        }
        Returns: Json
      }
      allocate_construction_reserve: {
        Args: {
          p_city: string
          p_command: string
          p_gold: number
          p_iron: number
          p_player: string
          p_session: string
          p_stone: number
          p_turn: number
          p_wood: number
        }
        Returns: Json
      }
      apply_atomic_turn_phase: {
        Args: {
          p_phase: string
          p_result: Json
          p_session: string
          p_token: string
          p_turn: number
          p_writes: Json
        }
        Returns: Json
      }
      apply_editor_batch: {
        Args: {
          p_expected_turn: number
          p_plan: Json
          p_request: string
          p_session: string
          p_user: string
        }
        Returns: Json
      }
      apply_goods_fiscal_plan: {
        Args: {
          p_capex_delta: number
          p_gold_delta: number
          p_patch: Json
          p_player: string
          p_session: string
          p_turn: number
          p_writes: Json
        }
        Returns: boolean
      }
      apply_goods_fiscal_turn: {
        Args: {
          p_capex_delta: number
          p_gold_delta: number
          p_patch: Json
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: boolean
      }
      apply_parcel_economy_rollout: {
        Args: {
          p_parcels: Json
          p_seats: Json
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      apply_siege_turn: {
        Args: {
          p_captured: boolean
          p_losses: Json
          p_report: Json
          p_siege: string
          p_turn: number
          p_walls: Json
        }
        Returns: Json
      }
      apply_turn_write_batch: {
        Args: { p_session: string; p_writes: Json }
        Returns: undefined
      }
      apply_world_layer_plan: {
        Args: {
          p_result: Json
          p_session: string
          p_turn: number
          p_writes: Json
        }
        Returns: Json
      }
      assign_general_to_stack: {
        Args: {
          p_actor: string
          p_general: string
          p_session: string
          p_stack: string
        }
        Returns: Json
      }
      assign_macro_province: {
        Args: {
          p_player: string
          p_province: string
          p_session: string
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      begin_turn_resolution: {
        Args: { p_session: string; p_turn: number }
        Returns: string
      }
      build_subnode_atomic: {
        Args: {
          p_city: string
          p_cost_gold: number
          p_cost_production: number
          p_def: Json
          p_name: string
          p_parcel: string
          p_player: string
          p_province: string
          p_session: string
          p_subtype: string
          p_turn: number
        }
        Returns: Json
      }
      buy_city_parcel: {
        Args: {
          p_city: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      claim_macro_tile: {
        Args: {
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      claim_worked_parcel: {
        Args: {
          p_city: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      cleanup_route_events: {
        Args: { p_current_turn: number; p_session_id: string }
        Returns: undefined
      }
      commit_construction_allocation: {
        Args: { p_building: string; p_command: string; p_session: string }
        Returns: Json
      }
      commit_goods_economy_ledger: {
        Args: { p_session: string; p_turn: number }
        Returns: undefined
      }
      complete_turn_phase: {
        Args: {
          p_phase: string
          p_result: Json
          p_session: string
          p_token: string
          p_turn: number
        }
        Returns: undefined
      }
      construction_composition_normalize: {
        Args: { p_comp: Json; p_reserve: number }
        Returns: Json
      }
      create_rural_settlement: {
        Args: {
          p_command: string
          p_cost: number
          p_name: string
          p_parcel: string
          p_player: string
          p_reach: number
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      create_territory_district: {
        Args: {
          p_kind: string
          p_name: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: Json
      }
      district_parcel_check: {
        Args: { p_parcel: string; p_player: string; p_session: string }
        Returns: {
          build_cost_multiplier: number
          buildable: boolean
          building_id: string | null
          capacity_slots: number
          city_id: string | null
          claim_kind: string | null
          claimed_turn: number | null
          created_at: string
          district_id: string | null
          elevation: number
          grid_x: number
          grid_y: number
          id: string
          land_use: string
          owner_player: string | null
          parcel_index: number
          parcel_x: number
          parcel_y: number
          region_name: string | null
          session_id: string
          status: string
          sub_biome: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tile_parcels"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      editor_owner_exists: {
        Args: { p_owner: string; p_session: string }
        Returns: boolean
      }
      end_story_session: { Args: { p_session: string }; Returns: Json }
      execute_financial_command: {
        Args: {
          p_actor: string
          p_args: Json
          p_command: string
          p_session: string
          p_type: string
        }
        Returns: Json
      }
      find_session_by_room_code: {
        Args: { p_code: string }
        Returns: {
          id: string
          max_players: number
          player_count: number
        }[]
      }
      finish_turn_resolution: {
        Args: {
          p_player: string
          p_report: Json
          p_session: string
          p_token: string
          p_turn: number
        }
        Returns: undefined
      }
      found_city_with_rural_settlers: {
        Args: {
          p_city_name: string
          p_command_id: string
          p_flavor_prompt: string
          p_founded_parcel_index: number
          p_owner_player: string
          p_province: string
          p_province_id: string
          p_q: number
          p_r: number
          p_session_id: string
          p_settlers?: number
          p_tags: string[]
          p_turn_number: number
        }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_session_member: {
        Args: { _session_id: string; _user_id?: string }
        Returns: boolean
      }
      occupy_city_parcel_atomic: {
        Args: {
          p_entity: string
          p_kind: string
          p_land_use: string
          p_parcel: string
          p_player: string
          p_session: string
          p_worked?: boolean
        }
        Returns: Json
      }
      plan_neutral_city_expansion: {
        Args: { p_session: string; p_turn: number }
        Returns: Json
      }
      plan_neutral_city_investments: {
        Args: { p_session: string; p_turn: number }
        Returns: Json
      }
      plan_neutral_city_production: {
        Args: { p_session: string; p_turn: number }
        Returns: Json
      }
      plant_crop: {
        Args: {
          p_cost: number
          p_kind: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      publish_goods_projection: {
        Args: { p_payload: Json; p_session: string; p_turn: number }
        Returns: undefined
      }
      read_economy_management: {
        Args: { p_player: string; p_session: string; p_turn: number }
        Returns: Json
      }
      read_financial_capital: {
        Args: { p_session: string }
        Returns: {
          city_id: string
          city_name: string
          last_turn: number
          stock: number
        }[]
      }
      record_macro_survey: {
        Args: {
          p_cost: number
          p_findings: Json
          p_level: number
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      record_micro_survey: {
        Args: {
          p_cost: number
          p_findings: Json
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      release_construction_allocation: {
        Args: { p_command: string; p_session: string }
        Returns: Json
      }
      rename_province: {
        Args: {
          p_name: string
          p_player: string
          p_province: string
          p_session: string
        }
        Returns: Json
      }
      rename_territory_district: {
        Args: {
          p_district: string
          p_name: string
          p_player: string
          p_session: string
        }
        Returns: Json
      }
      replace_goods_economy_projection: {
        Args: { p_payload: Json; p_session: string; p_turn: number }
        Returns: undefined
      }
      resolve_neutral_city_diplomacy: {
        Args: { p_session: string; p_turn: number }
        Returns: Json
      }
      set_food_specialization: {
        Args: {
          p_key: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      set_food_specialization_v2: {
        Args: {
          p_cost: number
          p_key: string
          p_mode: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      set_food_specialization_v3: {
        Args: {
          p_command: string
          p_cost: number
          p_key: string
          p_mode: string
          p_parcel: string
          p_player: string
          p_session: string
          p_turn: number
          p_x: number
          p_y: number
        }
        Returns: Json
      }
      set_session_generation_status: {
        Args: { p_session: string; p_status: string }
        Returns: undefined
      }
      settle_cash_taxes: {
        Args: {
          p_claims: Json
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: undefined
      }
      settle_field_battle: {
        Args: {
          p_battle: string
          p_comps: Json
          p_patch: Json
          p_rev: number
          p_stacks: Json
        }
        Returns: boolean
      }
      settle_household_purchases: {
        Args: {
          p_cands: Json
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: undefined
      }
      settle_private_cash_turn: {
        Args: {
          p_flows: Json
          p_player: string
          p_session: string
          p_turn: number
        }
        Returns: undefined
      }
      sync_session_player_names: {
        Args: { p_session: string }
        Returns: undefined
      }
      update_goods_management_reports: {
        Args: { p_reports: Json; p_session: string; p_turn: number }
        Returns: undefined
      }
      update_session_lobby: {
        Args: {
          p_epoch_style?: string
          p_max_players?: number
          p_session: string
        }
        Returns: undefined
      }
      upgrade_rural_settlement: {
        Args: {
          p_command: string
          p_cost: number
          p_player: string
          p_session: string
          p_settlement: string
          p_target_level: number
          p_turn: number
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
