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
	let focused = $state(false);

	let comboboxRoot: HTMLDivElement | undefined = $state();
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
	const showMatchDropdown = $derived(
		focused && trimmed.length > 0 && (searching || visibleMatches.length > 0)
	);
	const showRegister = $derived(canCreate && !searching && visibleMatches.length === 0);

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
		focused = false;
		session.select(player);
	}

	async function registerNewPlayer() {
		if (!canCreate) {
			if (exactMatch) usePlayer(exactMatch);
			return;
		}

		focused = false;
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

	async function createNewPlayer(event: SubmitEvent) {
		event.preventDefault();
		await registerNewPlayer();
	}

	function handleDocumentClick(event: MouseEvent) {
		if (focused && comboboxRoot && !comboboxRoot.contains(event.target as Node)) {
			focused = false;
		}
	}
</script>

<svelte:document onclick={handleDocumentClick} />

<form class="flex flex-col gap-5" onsubmit={createNewPlayer}>
	<label class="flex flex-col gap-2" for="player-name">
		<span class="text-sm font-semibold tracking-wide text-cream/70 uppercase">Your name</span>
		<div bind:this={comboboxRoot} class="flex flex-col gap-3">
			<div
				class={[
					'overflow-hidden rounded-2xl border bg-fairway-deep/60 transition',
					showMatchDropdown || focused
						? 'border-gold/70 ring-2 ring-gold/30'
						: 'border-cream/15 focus-within:border-gold/70 focus-within:ring-2 focus-within:ring-gold/30'
				]}
			>
				<input
					id="player-name"
					class="w-full border-0 bg-transparent px-4 py-3.5 text-lg text-cream outline-none placeholder:text-cream/35 focus:ring-0"
					type="text"
					name="name"
					placeholder="Type a name"
					autocomplete="off"
					autocapitalize="words"
					spellcheck="false"
					role="combobox"
					aria-expanded={showMatchDropdown}
					aria-controls={showMatchDropdown ? 'player-suggestions' : undefined}
					aria-autocomplete="list"
					bind:value={name}
					oninput={(event) => scheduleSearch(event.currentTarget.value)}
					onfocus={() => (focused = true)}
				/>

				{#if showMatchDropdown}
					<ul
						id="player-suggestions"
						class="border-t border-cream/10"
						role="listbox"
						aria-label="Matching players"
					>
						{#if searching}
							<li class="px-4 py-3 text-sm text-cream/55" role="presentation">Searching…</li>
						{:else}
							{#each visibleMatches as player (player.id)}
								<li
									role="presentation"
									class={player.id === exactMatch?.id ? 'bg-gold/15' : undefined}
								>
									<button
										class={[
											'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition',
											player.id === exactMatch?.id
												? 'hover:bg-gold/20'
												: 'hover:bg-cream/10'
										]}
										type="button"
										role="option"
										aria-selected={player.id === exactMatch?.id}
										onmousedown={(event) => event.preventDefault()}
										onclick={() => usePlayer(player)}
									>
										<span class="font-medium text-cream">{player.name}</span>
										<span class="shrink-0 text-sm text-cream/55">
											差點 {formatHandicap(player.handicap)}
										</span>
									</button>
								</li>
							{/each}
						{/if}
					</ul>
				{/if}
			</div>

			{#if showRegister}
				<button
					class="rounded-2xl bg-gold px-4 py-3.5 text-base font-semibold text-fairway-deep transition hover:bg-[#d4b56a] disabled:cursor-not-allowed disabled:opacity-60"
					type="button"
					disabled={submitting}
					onclick={() => void registerNewPlayer()}
				>
					{submitting ? 'Creating profile…' : `Register as ${trimmed}`}
				</button>
			{/if}
		</div>
	</label>

	{#if errorMessage}
		<p class="text-sm text-red-200" role="alert">{errorMessage}</p>
	{/if}
</form>
