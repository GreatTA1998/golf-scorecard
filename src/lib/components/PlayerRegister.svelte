<script lang="ts">
	import { onDestroy } from 'svelte';
	import { createPlayer, formatHandicap, searchPlayers, type Player } from '$lib/players';
	import { getPlayerSession } from '$lib/player.svelte';

	const session = getPlayerSession();

	let name = $state('');
	let matches = $state.raw<Player[]>([]);
	let searching = $state(false);
	let submitting = $state(false);
	let errorMessage = $state('');

	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let searchGeneration = 0;

	const trimmed = $derived(name.trim());
	const visibleMatches = $derived(
		matches.filter((player) => player.name.toLowerCase().includes(trimmed.toLowerCase()))
	);
	const exactMatch = $derived(
		visibleMatches.find((player) => player.name.toLowerCase() === trimmed.toLowerCase()) ?? null
	);
	const canCreate = $derived(trimmed.length > 0 && !exactMatch && !searching && !submitting);

	onDestroy(() => {
		clearTimeout(searchTimer);
		searchGeneration += 1;
	});

	function scheduleSearch(query: string) {
		errorMessage = '';
		clearTimeout(searchTimer);
		searchGeneration += 1;

		if (!query.trim()) {
			matches = [];
			searching = false;
			return;
		}

		searching = true;
		const generation = searchGeneration;
		searchTimer = setTimeout(() => {
			void runSearch(query, generation);
		}, 250);
	}

	async function runSearch(query: string, generation: number) {
		try {
			const results = await searchPlayers(query);
			if (generation !== searchGeneration) return;
			matches = results;
		} catch {
			if (generation !== searchGeneration) return;
			errorMessage = 'Could not search players. Try again.';
			matches = [];
		} finally {
			if (generation === searchGeneration) searching = false;
		}
	}

	function usePlayer(player: Player) {
		session.select(player);
	}

	async function createNewPlayer(event: SubmitEvent) {
		event.preventDefault();
		if (!canCreate) {
			if (exactMatch) usePlayer(exactMatch);
			return;
		}

		submitting = true;
		errorMessage = '';
		try {
			const player = await createPlayer(trimmed);
			session.select(player);
		} catch {
			errorMessage = 'Could not create that profile. Try again.';
		} finally {
			submitting = false;
		}
	}
</script>

<form class="flex flex-col gap-5" onsubmit={createNewPlayer}>
	<label class="flex flex-col gap-2" for="player-name">
		<span class="text-sm font-semibold tracking-wide text-cream/70 uppercase">Your name</span>
		<input
			id="player-name"
			class="w-full rounded-2xl border border-cream/15 bg-fairway-deep/60 px-4 py-3.5 text-lg text-cream outline-none placeholder:text-cream/35 focus:border-gold/70 focus:ring-2 focus:ring-gold/30"
			type="text"
			name="name"
			placeholder="Type a name"
			autocomplete="nickname"
			autocapitalize="words"
			spellcheck="false"
			bind:value={name}
			oninput={(event) => scheduleSearch(event.currentTarget.value)}
		/>
	</label>

	{#if visibleMatches.length > 0}
		<div class="flex flex-col gap-2">
			<p class="text-sm text-cream/65">A matching player already exists — tap to use that profile.</p>
			<ul class="flex flex-col gap-2">
				{#each visibleMatches as player (player.id)}
					<li>
						<button
							class={[
								'flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition',
								player.id === exactMatch?.id
									? 'border-gold bg-gold/15'
									: 'border-cream/10 bg-cream/5 hover:border-gold/40 hover:bg-cream/10'
							]}
							type="button"
							onclick={() => usePlayer(player)}
						>
							<span class="font-semibold text-cream">{player.name}</span>
							<span class="text-sm text-cream/65">HCP {formatHandicap(player.handicap)}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{:else if searching}
		<p class="text-sm text-cream/55">Looking up players…</p>
	{/if}

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}

	{#if canCreate}
		<button
			class="rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
			type="submit"
			disabled={submitting}
		>
			{submitting ? 'Creating profile…' : `Continue as ${trimmed}`}
		</button>
		<p class="text-center text-sm text-cream/55">This will start a new profile with handicap 0.0.</p>
	{:else if exactMatch}
		<p class="text-sm text-cream/55">Choose the matching profile above to continue.</p>
	{/if}
</form>
