<script lang="ts">
	import { onMount } from 'svelte';
	import {
		confirmGroup,
		createGroup,
		deleteGroup,
		finalizeGroup,
		isFinalized,
		listGroups,
		playerGroup,
		type Group
	} from '$lib/groups';
	import type { Match } from '$lib/matches';
	import { getGroupSession } from '$lib/group.svelte';
	import { getPlayerSession } from '$lib/player.svelte';
	import { supabase } from '$lib/supabase';

	let { match }: { match: Match } = $props();

	const playerSession = getPlayerSession();
	const groupSession = getGroupSession();

	let groups = $state.raw<Group[]>([]);
	let loading = $state(true);
	let creating = $state(false);
	let joiningId = $state<string | null>(null);
	let finalizingId = $state<string | null>(null);
	let selectedGroupId = $state<string | null>(null);
	let openMenuId = $state<string | null>(null);
	let deletingId = $state<string | null>(null);
	let errorMessage = $state('');

	const player = $derived(playerSession.current);
	const assignedGroup = $derived(player ? playerGroup(groups, player.id) : null);
	const playerFinalized = $derived(
		Boolean(assignedGroup && player && isFinalized(assignedGroup, player.id))
	);
	const resolvedSelectedId = $derived.by(() => {
		if (playerFinalized && assignedGroup) return assignedGroup.id;
		if (selectedGroupId && groups.some((group) => group.id === selectedGroupId)) {
			return selectedGroupId;
		}
		return assignedGroup?.id ?? null;
	});
	const selectedGroup = $derived(groups.find((group) => group.id === resolvedSelectedId) ?? null);
	const busy = $derived(Boolean(joiningId || finalizingId || deletingId));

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
			if (!selectedGroupId && player) {
				const assigned = playerGroup(groups, player.id);
				if (assigned) selectedGroupId = assigned.id;
			}
		} catch {
			if (showLoading) errorMessage = 'Could not load groups.';
		} finally {
			if (showLoading) loading = false;
		}
	}

	function boxNames(group: Group): string[] {
		if (!player || playerFinalized) return group.players.map((entry) => entry.name);

		const isSelected = resolvedSelectedId === group.id;
		const movedAway = Boolean(resolvedSelectedId && resolvedSelectedId !== group.id);

		const names = group.players
			.filter((entry) => !(movedAway && entry.id === player.id))
			.map((entry) => entry.name);

		if (isSelected && !group.players.some((entry) => entry.id === player.id)) {
			names.push(player.name);
		}

		return names;
	}

	function selectGroup(groupId: string) {
		if (playerFinalized) return;
		selectedGroupId = groupId;
		errorMessage = '';
	}

	function selectedAction(group: Group): 'join' | 'finalize' | 'resume' {
		if (playerFinalized && assignedGroup?.id === group.id) return 'resume';
		if (assignedGroup?.id === group.id) return 'finalize';
		return 'join';
	}

	async function handleCreate() {
		if (!player || creating || playerFinalized) return;
		creating = true;
		errorMessage = '';
		try {
			const group = await createGroup(match.id, player.id);
			if (!groups.some((entry) => entry.id === group.id)) {
				groups = [...groups, group];
			}
			selectedGroupId = group.id;
		} catch {
			errorMessage = 'Could not create a group. Try again.';
		} finally {
			creating = false;
		}
	}

	async function handleJoin() {
		if (!player || !selectedGroup || joiningId || playerFinalized) return;
		joiningId = selectedGroup.id;
		errorMessage = '';
		try {
			await confirmGroup(match.id, selectedGroup.id, player.id);
			await loadGroups(false);
		} catch {
			errorMessage = 'Could not join that group. Try again.';
		} finally {
			joiningId = null;
		}
	}

	async function handleFinalize() {
		if (!player || !assignedGroup || finalizingId) return;
		finalizingId = assignedGroup.id;
		errorMessage = '';
		try {
			const group = await finalizeGroup(assignedGroup.id, player.id);
			groupSession.select(group);
		} catch {
			errorMessage = 'Could not finalize that group. Try again.';
		} finally {
			finalizingId = null;
		}
	}

	function handleResume() {
		if (!assignedGroup) return;
		groupSession.select(assignedGroup);
	}

	function closeGroupMenu(groupId: string) {
		document.getElementById(`group-menu-${groupId}`)?.hidePopover();
	}

	function handleMenuToggle(event: ToggleEvent, groupId: string) {
		openMenuId = event.newState === 'open' ? groupId : null;
	}

	async function handleDelete(groupId: string) {
		if (deletingId) return;
		deletingId = groupId;
		errorMessage = '';
		closeGroupMenu(groupId);
		try {
			await deleteGroup(groupId);
			if (selectedGroupId === groupId) {
				selectedGroupId = null;
			}
			if (groupSession.current?.id === groupId) {
				groupSession.clear();
			}
		} catch {
			errorMessage = 'Could not delete that group. Try again.';
		} finally {
			deletingId = null;
		}
	}
</script>

{#snippet groupMenu(group: Group)}
	<div class="flex shrink-0 items-center">
		<button
			class="group-menu-trigger flex h-9 w-9 items-center justify-center rounded-xl text-lg leading-none text-cream/65 transition hover:bg-cream/10 hover:text-cream disabled:cursor-not-allowed disabled:opacity-60"
			type="button"
			popovertarget="group-menu-{group.id}"
			style="anchor-name: --group-menu-{group.id}"
			aria-label="Group options for {group.name}"
			aria-expanded={openMenuId === group.id}
			aria-haspopup="menu"
			disabled={busy}
			onclick={(event) => event.stopPropagation()}
		>
			⋮
		</button>
		<div
			id="group-menu-{group.id}"
			popover="auto"
			class="group-menu min-w-36 rounded-2xl border border-cream/15 bg-fairway-deep py-1 shadow-lg"
			style="position-anchor: --group-menu-{group.id}"
			role="menu"
			ontoggle={(event) => handleMenuToggle(event, group.id)}
		>
			<button
				class="block w-full px-4 py-2.5 text-left text-sm text-cream transition hover:bg-cream/10 disabled:cursor-not-allowed disabled:opacity-60"
				type="button"
				role="menuitem"
				disabled={deletingId === group.id}
				onclick={() => void handleDelete(group.id)}
			>
				{deletingId === group.id ? 'Deleting…' : 'Delete'}
			</button>
		</div>
	</div>
{/snippet}

<div class="flex flex-col gap-6">
	<h1 class="font-display text-4xl font-medium text-cream">Confirm group</h1>

	{#if loading}
		<p class="text-sm text-cream/55">Loading…</p>
	{:else}
		<div class="flex flex-col gap-3">
			<div class="grid grid-cols-2 gap-3">
				{#each groups as group (group.id)}
					{@const isSelected = resolvedSelectedId === group.id}
					{@const isLocked = playerFinalized && assignedGroup?.id !== group.id}
					{@const action = selectedAction(group)}
					{#if isSelected}
						<div
							class="flex min-h-28 flex-col gap-1 rounded-2xl border border-gold bg-gold/15 px-4 py-3"
						>
							<div class="flex items-start justify-between gap-2">
								<span class="text-sm font-semibold text-cream/70">{group.name}</span>
								{@render groupMenu(group)}
							</div>
							{#each boxNames(group) as name (`${group.id}-${name}`)}
								<span class="font-semibold text-cream">{name}</span>
							{/each}
							{#if action === 'resume'}
								<button
									class="mt-auto rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
									type="button"
									disabled={!player || busy}
									onclick={handleResume}
								>
									Resume
								</button>
							{:else if action === 'finalize'}
								<button
									class="mt-auto rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
									type="button"
									disabled={!player || busy}
									onclick={() => void handleFinalize()}
								>
									{finalizingId === group.id ? 'Finalizing…' : 'Finalize group'}
								</button>
							{:else}
								<button
									class="mt-auto rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
									type="button"
									disabled={!player || busy}
									onclick={() => void handleJoin()}
								>
									{joiningId === group.id ? 'Joining…' : 'Join'}
								</button>
							{/if}
						</div>
					{:else if isLocked}
						<div
							class="flex min-h-28 flex-col gap-1 rounded-2xl border border-cream/15 bg-cream/5 px-4 py-3"
						>
							<div class="flex items-start justify-between gap-2">
								<span class="text-sm font-semibold text-cream/70">{group.name}</span>
								{@render groupMenu(group)}
							</div>
							{#each boxNames(group) as name (`${group.id}-${name}`)}
								<span class="font-semibold text-cream">{name}</span>
							{/each}
						</div>
					{:else}
						<div
							class="relative flex min-h-28 flex-col rounded-2xl border border-cream/15 bg-cream/5 transition hover:border-gold/40"
						>
							<button
								class="flex min-h-28 w-full flex-1 flex-col gap-1 px-4 py-3 pr-12 text-left disabled:cursor-not-allowed disabled:opacity-60"
								type="button"
								disabled={busy}
								onclick={() => selectGroup(group.id)}
							>
								<span class="text-sm font-semibold text-cream/70">{group.name}</span>
								{#each boxNames(group) as name (`${group.id}-${name}`)}
									<span class="font-semibold text-cream">{name}</span>
								{/each}
							</button>
							<div class="absolute top-2 right-2">
								{@render groupMenu(group)}
							</div>
						</div>
					{/if}
				{/each}
			</div>

			<button
				class="flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-cream/15 bg-cream/[0.03] px-3 py-2 text-left transition hover:border-cream/30 hover:bg-cream/5 disabled:cursor-not-allowed disabled:opacity-60"
				type="button"
				disabled={creating || !player || playerFinalized}
				onclick={() => void handleCreate()}
			>
				<span class="shrink-0 text-lg leading-none text-cream/70" aria-hidden="true">+</span>
				<span class="text-sm font-medium text-cream/55">{creating ? 'Creating…' : 'New group'}</span>
			</button>
		</div>
	{/if}

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}
</div>

<style>
	.group-menu {
		margin: 0;
		inset: unset;
		position: fixed;
		top: anchor(bottom);
		right: anchor(right);
		margin-top: 0.25rem;
	}
</style>
