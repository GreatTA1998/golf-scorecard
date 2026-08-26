<script lang="ts">
	import { onMount } from 'svelte';
	import type { Group } from '$lib/groups';
	import { listScores, saveScore } from '$lib/scores';

	let { group }: { group: Group } = $props();

	const holes = Array.from({ length: 18 }, (_, index) => index + 1);
	const scoreRows = [1, 3, 5, 7];

	let selectedHole = $state(1);
	let holePickerOpen = $state(false);
	let scorePopoverFor = $state<string | null>(null);
	let scores = $state.raw<Record<string, Record<number, number>>>({});

	let holePickerRoot: HTMLDivElement | undefined = $state();

	const scoringPlayer = $derived(group.players.find((player) => player.id === scorePopoverFor) ?? null);

	onMount(() => {
		void listScores(group.id)
			.then((loaded) => {
				scores = loaded;
			})
			.catch((error) => {
				console.error('Failed to load scores', error);
			});
	});

	function playerScore(playerId: string): number | null {
		return scores[playerId]?.[selectedHole] ?? null;
	}

	function toggleHolePicker() {
		holePickerOpen = !holePickerOpen;
		scorePopoverFor = null;
	}

	function selectHole(hole: number) {
		selectedHole = hole;
		holePickerOpen = false;
		scorePopoverFor = null;
	}

	function openScoreEntry(playerId: string) {
		scorePopoverFor = playerId;
		holePickerOpen = false;
	}

	function closeScoreEntry() {
		scorePopoverFor = null;
	}

	function setScore(playerId: string, score: number) {
		const hole = selectedHole;
		const previous = scores[playerId]?.[hole] ?? null;

		scores = {
			...scores,
			[playerId]: { ...(scores[playerId] ?? {}), [hole]: score }
		};
		scorePopoverFor = null;

		void saveScore(group.id, playerId, hole, score).catch((error) => {
			console.error('Failed to save score', error);
			const playerScores = { ...(scores[playerId] ?? {}) };
			if (previous == null) delete playerScores[hole];
			else playerScores[hole] = previous;
			scores = { ...scores, [playerId]: playerScores };
		});
	}

	function scorePadRowStart(score: number | null): number {
		if (score == null || (score >= 3 && score <= 6)) return 3;
		if (score <= 2) return 1;
		return 7;
	}

	let padOverflow = $state(false);
	let padThumb = $state({ height: 40, top: 0 });

	function syncScorePadThumb(node: HTMLDivElement) {
		const { scrollTop, scrollHeight, clientHeight } = node;
		const overflow = scrollHeight > clientHeight + 1;
		padOverflow = overflow;
		if (!overflow) return;

		const height = (clientHeight / scrollHeight) * 100;
		const max = scrollHeight - clientHeight;
		padThumb = {
			height,
			top: max <= 0 ? 0 : (scrollTop / max) * (100 - height)
		};
	}

	function scrollScorePad(node: HTMLDivElement) {
		const current = scoringPlayer ? playerScore(scoringPlayer.id) : null;
		const rowStart = scorePadRowStart(current);

		function sync() {
			syncScorePadThumb(node);
		}

		requestAnimationFrame(() => {
			const row = node.querySelector(`[data-score-row="${rowStart}"]`);
			if (row instanceof HTMLElement) {
				node.scrollTop = row.offsetTop;
			}
			sync();
		});

		node.addEventListener('scroll', sync, { passive: true });
		const observer = new ResizeObserver(sync);
		observer.observe(node);

		return () => {
			node.removeEventListener('scroll', sync);
			observer.disconnect();
		};
	}

	function handleDocumentClick(event: MouseEvent) {
		if (holePickerOpen && holePickerRoot && !holePickerRoot.contains(event.target as Node)) {
			holePickerOpen = false;
		}
	}
</script>

<svelte:document onclick={handleDocumentClick} />

<div class="flex flex-col gap-8">
	<div bind:this={holePickerRoot} class="relative">
		<button
			class="font-display flex items-center gap-2 border-b-2 border-gold pb-1 text-4xl font-medium text-cream transition hover:border-[#d4b56a]"
			type="button"
			aria-expanded={holePickerOpen}
			aria-haspopup="listbox"
			onclick={(event) => {
				event.stopPropagation();
				toggleHolePicker();
			}}
		>
			Hole {selectedHole}
			<span class="text-sm text-gold">{holePickerOpen ? '▴' : '▾'}</span>
		</button>

		{#if holePickerOpen}
			<div
				class="absolute top-full right-0 left-0 z-20 mt-3 grid grid-cols-6 gap-2 rounded-2xl bg-fairway-deep p-3 shadow-lg shadow-black/30"
				role="listbox"
				aria-label="Select hole"
			>
				{#each holes as hole (hole)}
					<button
						class={[
							'rounded-lg px-1 py-2 text-sm font-semibold transition',
							selectedHole === hole
								? 'bg-gold text-fairway-deep'
								: 'text-cream/80 hover:bg-cream/10 hover:text-cream'
						]}
						type="button"
						role="option"
						aria-selected={selectedHole === hole}
						onclick={(event) => {
							event.stopPropagation();
							selectHole(hole);
						}}
					>
						{hole}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<ul class="flex flex-col">
		{#each group.players as player, index (player.id)}
			{@const score = playerScore(player.id)}
			<li
				class={[
					'flex items-center justify-between gap-6 py-3',
					index > 0 && 'border-t border-cream/10'
				]}
			>
				<span class="shrink-0 font-semibold text-cream">{player.name}</span>

				<button
					class={[
						'font-display shrink-0 border-b-2 pb-1 font-medium transition hover:border-[#d4b56a]',
						score !== null
							? 'border-gold text-3xl text-cream'
							: 'border-gold/70 text-lg text-cream'
					]}
					type="button"
					aria-expanded={scorePopoverFor === player.id}
					aria-haspopup="dialog"
					aria-label={score !== null ? `Score ${score}, tap to change` : 'Enter score'}
					onclick={() => openScoreEntry(player.id)}
				>
					{score ?? 'Enter score'}
				</button>
			</li>
		{/each}
	</ul>
</div>

{#if scoringPlayer}
	{@const score = playerScore(scoringPlayer.id)}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-6"
		role="dialog"
		aria-modal="true"
		aria-label="Enter score for hole {selectedHole}"
	>
		<button
			class="absolute inset-0 bg-black/75"
			type="button"
			aria-label="Close"
			onclick={closeScoreEntry}
		></button>

		<div
			class="relative z-10 rounded-[2rem] border border-cream/10 bg-fairway/95 p-5 shadow-2xl shadow-black/40 backdrop-blur-md"
		>
			<div
				class="score-pad-scroll h-56 w-56 snap-y snap-mandatory overflow-y-auto overscroll-contain sm:h-64 sm:w-64"
				{@attach scrollScorePad}
			>
				<div class="flex flex-col gap-8">
					{#each scoreRows as start (start)}
						<div class="flex snap-start gap-8" data-score-row={start}>
							{#each [start, start + 1] as option (option)}
								<button
									class={[
										'font-display flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-4xl font-medium shadow-lg transition active:scale-95 sm:h-28 sm:w-28 sm:text-5xl',
										score === option
											? 'bg-gold text-fairway-deep'
											: 'bg-cream/20 text-cream hover:bg-cream/30'
									]}
									type="button"
									onclick={() => setScore(scoringPlayer.id, option)}
								>
									{option}
								</button>
							{/each}
						</div>
					{/each}
				</div>
			</div>

			{#if padOverflow}
				<div
					class="pointer-events-none absolute inset-y-6 right-2.5 flex w-2 justify-center"
					aria-hidden="true"
				>
					<div class="relative h-full w-[2px] rounded-full bg-cream/[0.12]">
						<div
							class="absolute left-1/2 w-[5px] -translate-x-1/2 rounded-full bg-linear-to-b from-cream/75 via-gold/70 to-gold/45 shadow-[0_1px_6px_rgb(0_0_0/0.35)]"
							style="height: {padThumb.height}%; top: {padThumb.top}%"
						></div>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.score-pad-scroll {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.score-pad-scroll::-webkit-scrollbar {
		display: none;
	}
</style>
