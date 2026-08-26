import { supabase } from './supabase';
import type { Tables } from './database.types';

export type Player = Pick<Tables<'players'>, 'id' | 'name' | 'handicap'>;

const UNIQUE_VIOLATION = '23505';

export function coercePlayer(row: {
	id: string;
	name: string;
	handicap: number | string;
}): Player {
	return {
		id: row.id,
		name: row.name,
		handicap: typeof row.handicap === 'string' ? Number(row.handicap) : row.handicap
	};
}

export function formatHandicap(value: number): string {
	if (Number.isNaN(value)) return '—';
	if (value < 0) return `+${Math.abs(value).toFixed(1)}`;
	return value.toFixed(1);
}

function escapeIlike(value: string): string {
	return value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

export async function searchPlayers(query: string): Promise<Player[]> {
	const trimmed = query.trim();
	if (!trimmed) return [];

	const { data, error } = await supabase
		.from('players')
		.select('id, name, handicap')
		.ilike('name', `%${escapeIlike(trimmed)}%`)
		.order('name')
		.limit(8);

	if (error) throw error;
	return (data ?? []).map(coercePlayer);
}

export async function findPlayerByName(name: string): Promise<Player | null> {
	const { data, error } = await supabase
		.from('players')
		.select('id, name, handicap')
		.ilike('name', escapeIlike(name.trim()))
		.maybeSingle();

	if (error) throw error;
	return data ? coercePlayer(data) : null;
}

export async function createPlayer(name: string): Promise<Player> {
	const trimmed = name.trim();
	const { data, error } = await supabase
		.from('players')
		.insert({ name: trimmed, handicap: 0 })
		.select('id, name, handicap')
		.single();

	if (error?.code === UNIQUE_VIOLATION) {
		const existing = await findPlayerByName(trimmed);
		if (existing) return existing;
	}

	if (error) throw error;
	return coercePlayer(data);
}
