<script lang="ts">
	import { onMount } from 'svelte';
	import {
		createMatch,
		finishMatch,
		joinMatch,
		listActiveMatches,
		updateMatchName,
		type Match
	} from '$lib/matches';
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
	let openMenuId = $state<string | null>(null);
	let editingId = $state<string | null>(null);
	let editDraftName = $state('');
	let editNameError = $state('');
	let savingId = $state<string | null>(null);
	let finishingId = $state<string | null>(null);

	const player = $derived(playerSession.current);
	const trimmedName = $derived(draftName.trim());
	const trimmedEditName = $derived(editDraftName.trim());
	const canCreate = $derived(Boolean(player) && trimmedName.length > 0 && !creating);
	const canSaveEdit = $derived(trimmedEditName.length > 0 && !savingId);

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

	function closeMatchMenu(matchId: string) {
		document.getElementById(`match-menu-${matchId}`)?.hidePopover();
	}

	function handleMenuToggle(event: ToggleEvent, matchId: string) {
		openMenuId = event.newState === 'open' ? matchId : null;
	}

	function startEditName(match: Match) {
		editingId = match.id;
		editDraftName = match.name;
		editNameError = '';
		closeMatchMenu(match.id);
	}

	function cancelEdit() {
		editingId = null;
		editDraftName = '';
		editNameError = '';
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

	async function handleSaveRename(matchId: string, event: SubmitEvent) {
		event.preventDefault();
		if (savingId) return;
		if (!trimmedEditName) {
			editNameError = 'Enter a match name.';
			return;
		}

		savingId = matchId;
		editNameError = '';
		try {
			const updated = await updateMatchName(matchId, trimmedEditName);
			matches = matches.map((match) => (match.id === matchId ? updated : match));
			if (matchSession.current?.id === matchId) {
				matchSession.select(updated);
			}
			cancelEdit();
		} catch {
			editNameError = 'Could not save match name. Try again.';
		} finally {
			savingId = null;
		}
	}

	async function handleFinish(matchId: string) {
		if (finishingId) return;
		finishingId = matchId;
		errorMessage = '';
		closeMatchMenu(matchId);
		try {
			await finishMatch(matchId);
			if (matchSession.current?.id === matchId) {
				matchSession.clear();
			}
		} catch {
			errorMessage = 'Could not finish that match. Try again.';
		} finally {
			finishingId = null;
		}
	}
</script>

<div class="flex flex-col gap-3">
	<h1 class="font-display text-4xl font-medium text-cream">Join match</h1>

	{#if loading}
		<p class="text-sm text-cream/55">Loading matches…</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each matches as match (match.id)}
				<li>
					{#if editingId === match.id}
						<form
							class="flex flex-col gap-3 rounded-2xl border border-dashed border-cream/15 bg-cream/[0.03] px-3 py-3"
							onsubmit={(event) => void handleSaveRename(match.id, event)}
						>
							<label class="flex flex-col gap-2" for="edit-match-name-{match.id}">
								<span class="text-sm font-semibold tracking-wide text-cream/70 uppercase">
									Match name
								</span>
								<input
									id="edit-match-name-{match.id}"
									class="w-full rounded-2xl border border-cream/15 bg-fairway-deep/60 px-4 py-3.5 text-lg text-cream outline-none placeholder:text-cream/35 focus:border-gold/70 focus:ring-2 focus:ring-gold/30"
									type="text"
									name="name"
									placeholder="Hsinchu Tournament"
									autocomplete="off"
									autocapitalize="words"
									spellcheck="false"
									{@attach focusOnMount}
									bind:value={editDraftName}
								/>
							</label>
							{#if editNameError}
								<p class="text-sm text-red-200" role="alert">{editNameError}</p>
							{/if}
							<div class="flex gap-2">
								<button
									class="flex-1 rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
									type="submit"
									disabled={!canSaveEdit}
								>
									{savingId === match.id ? 'Saving…' : 'Save'}
								</button>
								<button
									class="rounded-2xl px-4 py-3.5 text-sm font-semibold text-cream/55 transition hover:text-cream disabled:cursor-not-allowed disabled:opacity-60"
									type="button"
									disabled={savingId === match.id}
									onclick={cancelEdit}
								>
									Cancel
								</button>
							</div>
						</form>
					{:else}
						<div
							class="relative rounded-2xl border border-cream/10 bg-cream/5 transition hover:border-gold/40 hover:bg-cream/10"
						>
							<button
								class="flex min-h-24 w-full flex-col gap-3 px-4 py-3.5 pr-12 text-left disabled:opacity-60"
								type="button"
								disabled={joiningId === match.id || finishingId === match.id}
								onclick={() => void handleJoin(match)}
							>
								<span class="font-semibold text-cream">{match.name}</span>
								<span
									class="mt-auto flex items-center gap-1 text-sm tabular-nums text-cream/65"
									aria-label="{match.players.length} player{match.players.length === 1 ? '' : 's'}"
								>
									<svg
										class="h-4 w-4"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="1.75"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
										<circle cx="9" cy="7" r="4" />
										<path d="M22 21v-2a4 4 0 0 0-3-3.87" />
										<path d="M16 3.13a4 4 0 0 1 0 7.75" />
									</svg>
									{match.players.length}
								</span>
							</button>
							<div class="absolute top-2 right-2">
								<button
									class="match-menu-trigger flex h-9 w-9 items-center justify-center rounded-xl text-lg leading-none text-cream/65 transition hover:bg-cream/10 hover:text-cream disabled:cursor-not-allowed disabled:opacity-60"
									type="button"
									popovertarget="match-menu-{match.id}"
									style="anchor-name: --match-menu-{match.id}"
									aria-label="Match options for {match.name}"
									aria-expanded={openMenuId === match.id}
									aria-haspopup="menu"
									disabled={joiningId === match.id || finishingId === match.id}
								>
									⋮
								</button>
								<div
									id="match-menu-{match.id}"
									popover="auto"
									class="match-menu min-w-36 rounded-2xl border border-cream/15 bg-fairway-deep py-1 shadow-lg"
									style="position-anchor: --match-menu-{match.id}"
									role="menu"
									ontoggle={(event) => handleMenuToggle(event, match.id)}
								>
									<button
										class="block w-full px-4 py-2.5 text-left text-sm text-cream transition hover:bg-cream/10"
										type="button"
										role="menuitem"
										onclick={() => startEditName(match)}
									>
										Edit name
									</button>
									<button
										class="block w-full px-4 py-2.5 text-left text-sm text-cream transition hover:bg-cream/10 disabled:cursor-not-allowed disabled:opacity-60"
										type="button"
										role="menuitem"
										disabled={finishingId === match.id}
										onclick={() => void handleFinish(match.id)}
									>
										{finishingId === match.id ? 'Finishing…' : 'Finish match'}
									</button>
								</div>
							</div>
						</div>
					{/if}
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
						<span class="shrink-0 text-lg leading-none text-cream/70" aria-hidden="true">+</span>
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

<style>
	.match-menu {
		margin: 0;
		inset: unset;
		position: fixed;
		top: anchor(bottom);
		right: anchor(right);
		margin-top: 0.25rem;
	}
</style>
