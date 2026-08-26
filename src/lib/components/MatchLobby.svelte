<script lang="ts">
	import { onMount } from 'svelte';
	import { createMatch, joinMatch, listActiveMatches, type Match } from '$lib/matches';
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';
	import { getPlayerSession } from '$lib/player.svelte';
	import { supabase } from '$lib/supabase';

	const playerSession = getPlayerSession();
	const matchSession = getMatchSession();
	const groupSession = getGroupSession();

	let matches = $state.raw<Match[]>([]);
	let loading = $state(true);
	let creating = $state(false);
	let naming = $state(false);
	let draftName = $state('');
	let nameError = $state('');
	let joiningId = $state<string | null>(null);
	let errorMessage = $state('');

	const player = $derived(playerSession.current);
	const trimmedName = $derived(draftName.trim());
	const canCreate = $derived(Boolean(player) && trimmedName.length > 0 && !creating);

	onMount(() => {
		void loadMatches();

		const channel = supabase
			.channel('matches:lobby')
			.on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () =>
				void loadMatches(false)
			)
			.on('postgres_changes', { event: '*', schema: 'public', table: 'match_players' }, () =>
				void loadMatches(false)
			)
			.subscribe();

		return () => {
			void supabase.removeChannel(channel);
		};
	});

	async function loadMatches(showLoading = true) {
		if (showLoading) loading = true;
		try {
			matches = await listActiveMatches();
		} catch {
			if (showLoading) errorMessage = 'Could not load active matches.';
		} finally {
			if (showLoading) loading = false;
		}
	}

	function startNaming() {
		naming = true;
		nameError = '';
	}

	function cancelNaming() {
		naming = false;
		draftName = '';
		nameError = '';
	}

	function focusOnMount(element: HTMLElement) {
		element.focus();
	}

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		if (!player || creating) return;
		if (!trimmedName) {
			nameError = 'Enter a match name.';
			return;
		}

		creating = true;
		errorMessage = '';
		nameError = '';
		try {
			const match = await createMatch(player.id, trimmedName);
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
</script>

<div class="flex flex-col gap-3">
	<h2 class="font-display text-2xl text-cream">Active matches</h2>

	{#if loading}
		<p class="text-sm text-cream/55">Loading matches…</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each matches as match (match.id)}
				<li>
					<button
						class="flex w-full items-center justify-between gap-3 rounded-2xl border border-cream/10 bg-cream/5 px-4 py-3 text-left transition hover:border-gold/40 hover:bg-cream/10 disabled:opacity-60"
						type="button"
						disabled={joiningId === match.id}
						onclick={() => void handleJoin(match)}
					>
						<span class="min-w-0 flex-1">
							<span class="block font-semibold text-cream">{match.name}</span>
							<span class="block text-sm text-cream/65">
								{match.players.map((entry) => entry.name).join(', ')}
							</span>
						</span>
						<span class="shrink-0 text-sm text-cream/65">
							{match.players.length} player{match.players.length === 1 ? '' : 's'}
						</span>
					</button>
				</li>
			{/each}
			<li>
				{#if naming}
					<form
						class="flex flex-col gap-3 rounded-2xl border border-dashed border-cream/15 bg-cream/[0.03] px-3 py-3"
						onsubmit={handleCreate}
					>
						<label class="flex flex-col gap-2" for="match-name">
							<span class="text-sm font-semibold tracking-wide text-cream/70 uppercase">
								Match name
							</span>
							<input
								id="match-name"
								class="w-full rounded-2xl border border-cream/15 bg-fairway-deep/60 px-4 py-3.5 text-lg text-cream outline-none placeholder:text-cream/35 focus:border-gold/70 focus:ring-2 focus:ring-gold/30"
								type="text"
								name="name"
								placeholder="Hsinchu Tournament"
								autocomplete="off"
								autocapitalize="words"
								spellcheck="false"
								{@attach focusOnMount}
								bind:value={draftName}
							/>
						</label>
						{#if nameError}
							<p class="text-sm text-red-200" role="alert">{nameError}</p>
						{/if}
						<div class="flex gap-2">
							<button
								class="flex-1 rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
								type="submit"
								disabled={!canCreate}
							>
								{creating ? 'Creating…' : 'Create'}
							</button>
							<button
								class="rounded-2xl px-4 py-3.5 text-sm font-semibold text-cream/55 transition hover:text-cream"
								type="button"
								onclick={cancelNaming}
							>
								Cancel
							</button>
						</div>
					</form>
				{:else}
					<button
						class="flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-cream/15 bg-cream/[0.03] px-3 py-2 text-left transition hover:border-cream/30 hover:bg-cream/5 disabled:cursor-not-allowed disabled:opacity-60"
						type="button"
						disabled={!player}
						onclick={startNaming}
					>
						<span
							class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cream/15 bg-cream/5 text-lg leading-none text-cream/70"
							aria-hidden="true"
						>+</span>
						<span class="text-sm font-medium text-cream/55">New match</span>
					</button>
				{/if}
			</li>
		</ul>
	{/if}

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}
</div>
