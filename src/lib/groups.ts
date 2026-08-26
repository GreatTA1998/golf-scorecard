import { coercePlayer, type Player } from './players';
import { supabase } from './supabase';

const UNIQUE_VIOLATION = '23505';

export type Group = {
	id: string;
	match_id: string;
	name: string;
	created_at: string;
	players: Player[];
	finalizedPlayerIds: string[];
};

type GroupRow = {
	id: string;
	match_id: string;
	name: string;
	created_at: string;
	group_players: {
		player_id: string;
		finalized_at: string | null;
		players: {
			id: string;
			name: string;
			handicap: number | string;
		} | null;
	}[];
};

function coerceGroup(row: GroupRow): Group {
	return {
		id: row.id,
		match_id: row.match_id,
		name: row.name,
		created_at: row.created_at,
		players: row.group_players
			.map((entry) => entry.players)
			.filter((player): player is NonNullable<typeof player> => player !== null)
			.map(coercePlayer),
		finalizedPlayerIds: row.group_players
			.filter((entry) => entry.finalized_at)
			.map((entry) => entry.player_id)
	};
}

const groupSelect = `
	id,
	match_id,
	name,
	created_at,
	group_players (
		player_id,
		finalized_at,
		players ( id, name, handicap )
	)
`;

export async function listGroups(matchId: string): Promise<Group[]> {
	const { data, error } = await supabase
		.from('groups')
		.select(groupSelect)
		.eq('match_id', matchId)
		.order('created_at', { ascending: true });

	if (error) throw error;
	return (data ?? []).map((row) => coerceGroup(row as GroupRow));
}

export async function getGroup(id: string): Promise<Group | null> {
	const { data, error } = await supabase
		.from('groups')
		.select(groupSelect)
		.eq('id', id)
		.maybeSingle();

	if (error) throw error;
	return data ? coerceGroup(data as GroupRow) : null;
}

export async function createGroup(matchId: string, createdBy: string): Promise<Group> {
	const existing = await listGroups(matchId);
	const name = `Group ${existing.length + 1}`;

	const { data: group, error: groupError } = await supabase
		.from('groups')
		.insert({ match_id: matchId, name, created_by: createdBy })
		.select('id')
		.single();

	if (groupError) throw groupError;

	const created = await getGroup(group.id);
	if (!created) throw new Error('Group not found after creation');
	return created;
}

export async function joinGroup(groupId: string, playerId: string): Promise<Group> {
	const { error } = await supabase
		.from('group_players')
		.insert({ group_id: groupId, player_id: playerId });

	if (error?.code !== UNIQUE_VIOLATION && error) throw error;

	const group = await getGroup(groupId);
	if (!group) throw new Error('Group not found');
	return group;
}

export function playerGroup(groups: Group[], playerId: string): Group | null {
	return groups.find((group) => group.players.some((player) => player.id === playerId)) ?? null;
}

export function isFinalized(group: Group, playerId: string): boolean {
	return group.finalizedPlayerIds.includes(playerId);
}

export async function confirmGroup(matchId: string, groupId: string, playerId: string): Promise<Group> {
	const groups = await listGroups(matchId);
	const current = playerGroup(groups, playerId);
	if (current && isFinalized(current, playerId)) {
		throw new Error('Group is already finalized');
	}

	const otherGroupIds = groups.filter((group) => group.id !== groupId).map((group) => group.id);

	if (otherGroupIds.length > 0) {
		const { error: leaveError } = await supabase
			.from('group_players')
			.delete()
			.eq('player_id', playerId)
			.in('group_id', otherGroupIds)
			.is('finalized_at', null);

		if (leaveError) throw leaveError;
	}

	return joinGroup(groupId, playerId);
}

export async function finalizeGroup(groupId: string, playerId: string): Promise<Group> {
	const { error } = await supabase
		.from('group_players')
		.update({ finalized_at: new Date().toISOString() })
		.eq('group_id', groupId)
		.eq('player_id', playerId);

	if (error) throw error;

	const group = await getGroup(groupId);
	if (!group) throw new Error('Group not found');
	return group;
}

export async function deleteGroup(groupId: string): Promise<void> {
	const { error } = await supabase.from('groups').delete().eq('id', groupId);

	if (error) throw error;
}
