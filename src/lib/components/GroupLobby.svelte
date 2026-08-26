<script lang="ts">
	import { onMount } from 'svelte';
	import { confirmGroup, createGroup, listGroups, type Group } from '$lib/groups';
	import type { Match } from '$lib/matches';
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';
	import { getPlayerSession } from '$lib/player.svelte';
	import { supabase } from '$lib/supabase';

	let { match }: { match: Match } = $props();

	const playerSession = getPlayerSession();
	const matchSession = getMatchSession();
	const groupSession = getGroupSession();

	let groups = $state.raw<Group[]>([]);
	let loading = $state(true);
	let creating = $state(false);
	let confirming = $state(false);
	let selectedGroupId = $state<string | null>(null);
	let errorMessage = $state('');

	const player = $derived(playerSession.current);
	const selectedGroup = $derived(groups.find((group) => group.id === selectedGroupId) ?? null);

	onMount(() => {
		void loadGroups();

		const channel = supabase
			.channel(`groups:${match.id}`)
			.on(
				'postgres_changes',
				{ event: '*', schema: 'public', table: 'groups', filter: `match_id=eq.${match.id}` },
				() => void loadGroups(false)
			)
			.on('postgres_changes', { event: '*', schema: 'public', table: 'group_players' }, () =>
				void loadGroups(false)
			)
			.subscribe();

		return () => {
			void supabase.removeChannel(channel);
		};
	});

	async function loadGroups(showLoading = true) {
		if (showLoading) loading = true;
		try {
			groups = await listGroups(match.id);
			if (selectedGroupId && !groups.some((group) => group.id === selectedGroupId)) {
				selectedGroupId = null;
			}
		} catch {
			if (showLoading) errorMessage = 'Could not load groups.';
		} finally {
			if (showLoading) loading = false;
		}
	}

	function boxNames(group: Group): string[] {
		if (!player) return group.players.map((entry) => entry.name);

		const isSelected = selectedGroupId === group.id;
		const movedAway = Boolean(selectedGroupId && selectedGroupId !== group.id);

		const names = group.players
			.filter((entry) => !(movedAway && entry.id === player.id))
			.map((entry) => entry.name);

		if (isSelected && !group.players.some((entry) => entry.id === player.id)) {
			names.push(player.name);
		}

		return names;
	}

	function selectGroup(groupId: string) {
		selectedGroupId = groupId;
		errorMessage = '';
	}

	async function handleCreate() {
		if (!player || creating) return;
		creating = true;
		errorMessage = '';
		try {
			const group = await createGroup(match.id, player.id);
			selectedGroupId = group.id;
		} catch {
			errorMessage = 'Could not create a group. Try again.';
		} finally {
			creating = false;
		}
	}

	async function handleConfirm() {
		if (!player || !selectedGroup || confirming) return;
		confirming = true;
		errorMessage = '';
		try {
			const group = await confirmGroup(match.id, selectedGroup.id, player.id);
			groupSession.select(group);
		} catch {
			errorMessage = 'Could not confirm that group. Try again.';
		} finally {
			confirming = false;
		}
	}

	function leaveMatch() {
		groupSession.clear();
		matchSession.clear();
	}
</script>

<div class="flex flex-col gap-6">
	<h1 class="font-display text-4xl font-medium text-cream">Pick a group</h1>

	{#if loading}
		<p class="text-sm text-cream/55">Loading…</p>
	{:else}
		<div class="grid grid-cols-2 gap-x-3 gap-y-4">
			{#each groups as group (group.id)}
				<div class="flex flex-col gap-1.5">
					<span class="text-sm font-semibold text-cream/70">{group.name}</span>
					<button
						class={[
							'flex min-h-28 flex-col rounded-2xl border px-4 py-3 text-left transition',
							selectedGroupId === group.id
								? 'border-gold bg-gold/15'
								: 'border-cream/15 bg-cream/5 hover:border-gold/40'
						]}
						type="button"
						onclick={() => selectGroup(group.id)}
					>
						{#each boxNames(group) as name (`${group.id}-${name}`)}
							<span class="font-semibold text-cream">{name}</span>
						{:else}
							<span class="text-sm text-cream/35">Empty</span>
						{/each}
					</button>
				</div>
			{/each}

			<div class="flex flex-col gap-1.5">
				<button
					class="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-cream/25 bg-cream/5 px-4 py-3 text-cream/55 transition hover:border-gold/40 hover:bg-cream/10 hover:text-cream/80 disabled:cursor-not-allowed disabled:opacity-60"
					type="button"
					disabled={creating || !player}
					onclick={() => void handleCreate()}
				>
					<span class="text-3xl leading-none">+</span>
					<span class="mt-1 text-sm font-semibold">{creating ? 'Creating…' : 'New group'}</span>
				</button>
			</div>
		</div>
	{/if}

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}

	<button
		class="rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
		type="button"
		disabled={!selectedGroup || confirming || !player}
		onclick={() => void handleConfirm()}
	>
		{confirming ? 'Confirming…' : 'Confirm group'}
	</button>

	<button
		class="text-sm font-semibold text-cream/55 transition hover:text-cream"
		type="button"
		onclick={leaveMatch}
	>
		Back to match list
	</button>
</div>
