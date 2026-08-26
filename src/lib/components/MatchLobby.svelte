<script lang="ts">
	import { onMount } from 'svelte';
	import { createMatch, formatMatchTime, joinMatch, listActiveMatches, type Match } from '$lib/matches';
	import { formatHandicap } from '$lib/players';
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';
	import { getPlayerSession } from '$lib/player.svelte';

	const playerSession = getPlayerSession();
	const matchSession = getMatchSession();
	const groupSession = getGroupSession();

	let matches = $state.raw<Match[]>([]);
	let loading = $state(true);
	let creating = $state(false);
	let joiningId = $state<string | null>(null);
	let errorMessage = $state('');

	const player = $derived(playerSession.current);

	onMount(() => {
		void loadMatches();
	});

	async function loadMatches() {
		loading = true;
		errorMessage = '';
		try {
			matches = await listActiveMatches();
		} catch {
			errorMessage = 'Could not load active matches.';
		} finally {
			loading = false;
		}
	}

	async function handleCreate() {
		if (!player || creating) return;
		creating = true;
		errorMessage = '';
		try {
			const match = await createMatch(player.id);
			groupSession.clear();
			matchSession.select(match);
		} catch {
			errorMessage = 'Could not create a match. Try again.';
		} finally {
			creating = false;
		}
	}

	async function handleJoin(match: Match) {
		if (!player || joiningId) return;
		joiningId = match.id;
		errorMessage = '';
		try {
			const joined = await joinMatch(match.id, player.id);
			groupSession.clear();
			matchSession.select(joined);
		} catch {
			errorMessage = 'Could not join that match. Try again.';
		} finally {
			joiningId = null;
		}
	}

	function isJoined(match: Match) {
		return player ? match.players.some((entry) => entry.id === player.id) : false;
	}
</script>

<div class="flex flex-col gap-6">
	<div class="rounded-2xl border border-cream/10 bg-cream/5 px-5 py-4">
		<p class="text-sm text-cream/65">Playing as</p>
		<p class="font-display text-2xl text-cream">{player?.name}</p>
		<p class="text-sm text-cream/65">Handicap {player ? formatHandicap(player.handicap) : '—'}</p>
	</div>

	<div class="flex flex-col gap-3">
		<div class="flex items-center justify-between gap-3">
			<h2 class="font-display text-2xl text-cream">Active matches</h2>
			<button
				class="text-sm font-semibold text-gold transition hover:text-[#d4b56a]"
				type="button"
				onclick={() => void loadMatches()}
				disabled={loading}
			>
				Refresh
			</button>
		</div>

		{#if loading}
			<p class="text-sm text-cream/55">Loading matches…</p>
		{:else if matches.length === 0}
			<p class="rounded-2xl border border-dashed border-cream/15 px-4 py-6 text-center text-sm text-cream/55">
				No active matches yet. Start one below.
			</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each matches as match (match.id)}
					<li>
						<button
							class="flex w-full flex-col gap-2 rounded-2xl border border-cream/10 bg-cream/5 px-4 py-3 text-left transition hover:border-gold/40 hover:bg-cream/10 disabled:opacity-60"
							type="button"
							disabled={joiningId === match.id}
							onclick={() => void handleJoin(match)}
						>
							<div class="flex items-center justify-between gap-3">
								<span class="font-semibold text-cream">
									Started {formatMatchTime(match.created_at)}
								</span>
								<span class="text-sm text-cream/65">
									{match.players.length} player{match.players.length === 1 ? '' : 's'}
								</span>
							</div>
							<p class="text-sm text-cream/65">
								{match.players.map((entry) => entry.name).join(', ')}
							</p>
							{#if isJoined(match)}
								<span class="text-xs font-semibold tracking-wide text-gold uppercase">You're in this match</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}

	<button
		class="rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
		type="button"
		disabled={creating || !player}
		onclick={() => void handleCreate()}
	>
		{creating ? 'Creating match…' : 'Create new match'}
	</button>
</div>
