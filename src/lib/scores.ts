import { supabase } from './supabase';

export type GroupScores = Record<string, Record<number, number>>;

export async function listScores(groupId: string): Promise<GroupScores> {
	const { data, error } = await supabase
		.from('scores')
		.select('player_id, hole, strokes')
		.eq('group_id', groupId);

	if (error) throw error;

	const scores: GroupScores = {};
	for (const row of data ?? []) {
		if (!scores[row.player_id]) scores[row.player_id] = {};
		scores[row.player_id][row.hole] = row.strokes;
	}
	return scores;
}

export async function saveScore(
	groupId: string,
	playerId: string,
	hole: number,
	strokes: number
): Promise<void> {
	const { error } = await supabase.from('scores').upsert(
		{
			group_id: groupId,
			player_id: playerId,
			hole,
			strokes,
			updated_at: new Date().toISOString()
		},
		{ onConflict: 'group_id,player_id,hole' }
	);

	if (error) throw error;
}
