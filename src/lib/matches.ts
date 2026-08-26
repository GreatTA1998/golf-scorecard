import { coercePlayer, type Player } from './players';
import { supabase } from './supabase';

const UNIQUE_VIOLATION = '23505';

export type Match = {
	id: string;
	name: string;
	created_at: string;
	status: 'active' | 'completed';
	players: Player[];
};

type MatchRow = {
	id: string;
	name: string;
	created_at: string;
	status: string;
	match_players: {
		player_id: string;
		players: {
			id: string;
			name: string;
			handicap: number | string;
		} | null;
	}[];
};

function coerceMatch(row: MatchRow): Match {
	return {
		id: row.id,
		name: row.name,
		created_at: row.created_at,
		status: row.status as Match['status'],
		players: row.match_players
			.map((entry) => entry.players)
			.filter((player): player is NonNullable<typeof player> => player !== null)
			.map(coercePlayer)
	};
}

const matchSelect = `
	id,
	name,
	created_at,
	status,
	match_players (
		player_id,
		players ( id, name, handicap )
	)
`;

export async function listActiveMatches(): Promise<Match[]> {
	const { data, error } = await supabase
		.from('matches')
		.select(matchSelect)
		.eq('status', 'active')
		.order('created_at', { ascending: false })
		.limit(20);

	if (error) throw error;
	return (data ?? []).map((row) => coerceMatch(row as MatchRow));
}

export async function getMatch(id: string): Promise<Match | null> {
	const { data, error } = await supabase
		.from('matches')
		.select(matchSelect)
		.eq('id', id)
		.maybeSingle();

	if (error) throw error;
	return data ? coerceMatch(data as MatchRow) : null;
}

export async function createMatch(playerId: string, name: string): Promise<Match> {
	const trimmedName = name.trim();
	if (!trimmedName) throw new Error('Match name is required');

	const { data: match, error: matchError } = await supabase
		.from('matches')
		.insert({ created_by: playerId, name: trimmedName })
		.select('id')
		.single();

	if (matchError) throw matchError;

	const { error: joinError } = await supabase
		.from('match_players')
		.insert({ match_id: match.id, player_id: playerId });

	if (joinError) throw joinError;

	const created = await getMatch(match.id);
	if (!created) throw new Error('Match not found after creation');
	return created;
}

export async function joinMatch(matchId: string, playerId: string): Promise<Match> {
	const { error } = await supabase.from('match_players').insert({ match_id: matchId, player_id: playerId });

	if (error?.code !== UNIQUE_VIOLATION && error) throw error;

	const match = await getMatch(matchId);
	if (!match) throw new Error('Match not found');
	if (match.status !== 'active') throw new Error('Match is no longer active');
	return match;
}

export async function updateMatchName(matchId: string, name: string): Promise<Match> {
	const trimmedName = name.trim();
	if (!trimmedName) throw new Error('Match name is required');

	const { data, error } = await supabase
		.from('matches')
		.update({ name: trimmedName })
		.eq('id', matchId)
		.select('id')
		.maybeSingle();

	if (error) throw error;
	if (!data) throw new Error('Match not found or update not permitted');

	const match = await getMatch(matchId);
	if (!match) throw new Error('Match not found');
	return match;
}

export async function finishMatch(matchId: string): Promise<void> {
	const { data, error } = await supabase
		.from('matches')
		.update({ status: 'completed' })
		.eq('id', matchId)
		.select('id')
		.maybeSingle();

	if (error) throw error;
	if (!data) throw new Error('Match not found or update not permitted');
}
