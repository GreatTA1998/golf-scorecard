export type Json =
	| string
	| number
	| boolean
	| null
	| { [key: string]: Json | undefined }
	| Json[];

export type Database = {
	__InternalSupabase: {
		PostgrestVersion: '14.17';
	};
	public: {
		Tables: {
			group_players: {
				Row: {
					finalized_at: string | null;
					group_id: string;
					id: string;
					joined_at: string;
					player_id: string;
				};
				Insert: {
					finalized_at?: string | null;
					group_id: string;
					id?: string;
					joined_at?: string;
					player_id: string;
				};
				Update: {
					finalized_at?: string | null;
					group_id?: string;
					id?: string;
					joined_at?: string;
					player_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'group_players_group_id_fkey';
						columns: ['group_id'];
						isOneToOne: false;
						referencedRelation: 'groups';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'group_players_player_id_fkey';
						columns: ['player_id'];
						isOneToOne: false;
						referencedRelation: 'players';
						referencedColumns: ['id'];
					}
				];
			};
			groups: {
				Row: {
					created_at: string;
					created_by: string;
					id: string;
					match_id: string;
					name: string;
				};
				Insert: {
					created_at?: string;
					created_by: string;
					id?: string;
					match_id: string;
					name: string;
				};
				Update: {
					created_at?: string;
					created_by?: string;
					id?: string;
					match_id?: string;
					name?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'groups_created_by_fkey';
						columns: ['created_by'];
						isOneToOne: false;
						referencedRelation: 'players';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'groups_match_id_fkey';
						columns: ['match_id'];
						isOneToOne: false;
						referencedRelation: 'matches';
						referencedColumns: ['id'];
					}
				];
			};
			match_players: {
				Row: {
					id: string;
					joined_at: string;
					match_id: string;
					player_id: string;
				};
				Insert: {
					id?: string;
					joined_at?: string;
					match_id: string;
					player_id: string;
				};
				Update: {
					id?: string;
					joined_at?: string;
					match_id?: string;
					player_id?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'match_players_match_id_fkey';
						columns: ['match_id'];
						isOneToOne: false;
						referencedRelation: 'matches';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'match_players_player_id_fkey';
						columns: ['player_id'];
						isOneToOne: false;
						referencedRelation: 'players';
						referencedColumns: ['id'];
					}
				];
			};
			matches: {
				Row: {
					created_at: string;
					created_by: string;
					id: string;
					name: string;
					status: string;
				};
				Insert: {
					created_at?: string;
					created_by: string;
					id?: string;
					name: string;
					status?: string;
				};
				Update: {
					created_at?: string;
					created_by?: string;
					id?: string;
					name?: string;
					status?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'matches_created_by_fkey';
						columns: ['created_by'];
						isOneToOne: false;
						referencedRelation: 'players';
						referencedColumns: ['id'];
					}
				];
			};
			players: {
				Row: {
					created_at: string;
					handicap: number;
					id: string;
					name: string;
				};
				Insert: {
					created_at?: string;
					handicap?: number;
					id?: string;
					name: string;
				};
				Update: {
					created_at?: string;
					handicap?: number;
					id?: string;
					name?: string;
				};
				Relationships: [];
			};
			scores: {
				Row: {
					created_at: string;
					group_id: string;
					hole: number;
					id: string;
					player_id: string;
					strokes: number;
					updated_at: string;
				};
				Insert: {
					created_at?: string;
					group_id: string;
					hole: number;
					id?: string;
					player_id: string;
					strokes: number;
					updated_at?: string;
				};
				Update: {
					created_at?: string;
					group_id?: string;
					hole?: number;
					id?: string;
					player_id?: string;
					strokes?: number;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'scores_group_id_fkey';
						columns: ['group_id'];
						isOneToOne: false;
						referencedRelation: 'groups';
						referencedColumns: ['id'];
					},
					{
						foreignKeyName: 'scores_player_id_fkey';
						columns: ['player_id'];
						isOneToOne: false;
						referencedRelation: 'players';
						referencedColumns: ['id'];
					}
				];
			};
		};
		Views: {
			[_ in never]: never;
		};
		Functions: {
			[_ in never]: never;
		};
		Enums: {
			[_ in never]: never;
		};
		CompositeTypes: {
			[_ in never]: never;
		};
	};
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
	DefaultSchemaTableNameOrOptions extends
		| keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
				DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
		: never = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
			DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
			Row: infer R;
		}
		? R
		: never
	: DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
		? (DefaultSchema['Tables'] &
				DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
				Row: infer R;
			}
			? R
			: never
		: never;

export type TablesInsert<
	DefaultSchemaTableNameOrOptions extends
		| keyof DefaultSchema['Tables']
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
		: never = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
			Insert: infer I;
		}
		? I
		: never
	: DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
		? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
				Insert: infer I;
			}
			? I
			: never
		: never;

export type TablesUpdate<
	DefaultSchemaTableNameOrOptions extends
		| keyof DefaultSchema['Tables']
		| { schema: keyof DatabaseWithoutInternals },
	TableName extends DefaultSchemaTableNameOrOptions extends {
		schema: keyof DatabaseWithoutInternals;
	}
		? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
		: never = never
> = DefaultSchemaTableNameOrOptions extends {
	schema: keyof DatabaseWithoutInternals;
}
	? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
			Update: infer U;
		}
		? U
		: never
	: DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
		? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
				Update: infer U;
			}
			? U
			: never
		: never;
