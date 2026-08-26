<script lang="ts">
	import { onMount } from 'svelte';
	import type { Group } from '$lib/groups';
	import { getGroupSession } from '$lib/group.svelte';

	let { group }: { group: Group } = $props();

	const groupSession = getGroupSession();
	const holes = Array.from({ length: 18 }, (_, index) => index + 1);
	const scoreRows = [1, 3, 5, 7, 9];

	let selectedHole = $state(1);
	let holePickerOpen = $state(false);
	let scorePopoverFor = $state<{ playerId: string; hole: number } | null>(null);
	let scores = $state.raw<Record<string, Record<number, number>>>({});

	let holePickerRoot: HTMLDivElement | undefined = $state();
	let scroller: HTMLDivElement | undefined = $state();

	let ignoreObserver = false;
	let jumpTimer: ReturnType<typeof setTimeout> | undefined;
	let scrollEndHandler: (() => void) | undefined;

	const scoringPlayer = $derived(
		group.players.find((player) => player.id === scorePopoverFor?.playerId) ?? null
	);
	const scoringHole = $derived(scorePopoverFor?.hole ?? selectedHole);

	function playerScore(playerId: string, hole: number): number | null {
		return scores[playerId]?.[hole] ?? null;
	}

	function toggleHolePicker() {
		holePickerOpen = !holePickerOpen;
		scorePopoverFor = null;
	}

	function endJump() {
		ignoreObserver = false;
		if (jumpTimer !== undefined) {
			clearTimeout(jumpTimer);
			jumpTimer = undefined;
		}
		if (scroller && scrollEndHandler) {
			scroller.removeEventListener('scrollend', scrollEndHandler);
			scrollEndHandler = undefined;
		}
	}

	function selectHole(hole: number) {
		selectedHole = hole;
		holePickerOpen = false;
		scorePopoverFor = null;
		endJump();
		ignoreObserver = true;

		const section = scroller?.querySelector(`[data-hole="${hole}"]`);
		section?.scrollIntoView({ behavior: 'smooth', block: 'start' });

		scrollEndHandler = () => endJump();
		scroller?.addEventListener('scrollend', scrollEndHandler);
		jumpTimer = setTimeout(endJump, 400);
	}

	function openScoreEntry(playerId: string, hole: number) {
		scorePopoverFor = { playerId, hole };
		holePickerOpen = false;
	}

	function closeScoreEntry() {
		scorePopoverFor = null;
	}

	function setScore(playerId: string, hole: number, score: number) {
		scores = {
			...scores,
			[playerId]: { ...(scores[playerId] ?? {}), [hole]: score }
		};
		scorePopoverFor = null;
	}

	function scorePadRowStart(score: number | null): number {
		if (score == null || (score >= 3 && score <= 6)) return 3;
		if (score <= 2) return 1;
		if (score <= 8) return 7;
		return 9;
	}

	function scrollScorePad(node: HTMLDivElement) {
		const current = scoringPlayer ? playerScore(scoringPlayer.id, scoringHole) : null;
		const rowStart = scorePadRowStart(current);

		requestAnimationFrame(() => {
			const row = node.querySelector(`[data-score-row="${rowStart}"]`);
			if (row instanceof HTMLElement) {
				node.scrollTop = row.offsetTop;
			}
		});
	}

	function handleDocumentClick(event: MouseEvent) {
		if (holePickerOpen && holePickerRoot && !holePickerRoot.contains(event.target as Node)) {
			holePickerOpen = false;
		}
	}

	onMount(() => {
		let observer: IntersectionObserver | undefined;
		const intersecting: Record<number, IntersectionObserverEntry> = {};

		function attachObserver(root: HTMLElement) {
			observer = new IntersectionObserver(
				(entries) => {
					if (ignoreObserver) return;

					for (const entry of entries) {
						const hole = Number((entry.target as HTMLElement).dataset.hole);
						if (!Number.isFinite(hole)) continue;
						if (entry.isIntersecting) intersecting[hole] = entry;
						else delete intersecting[hole];
					}

					let topHole: number | undefined;
					let topY = Infinity;
					for (const holeKey in intersecting) {
						const hole = Number(holeKey);
						const entry = intersecting[hole];
						if (!entry) continue;
						if (entry.boundingClientRect.top < topY) {
							topY = entry.boundingClientRect.top;
							topHole = hole;
						}
					}
					if (topHole != null) selectedHole = topHole;
				},
				{
					root,
					rootMargin: '0px 0px -65% 0px',
					threshold: [0, 0.1, 0.25, 0.5, 1]
				}
			);

			for (const el of root.querySelectorAll('[data-hole]')) {
				observer.observe(el);
			}
		}

		function setup() {
			if (!scroller) return;
			attachObserver(scroller);
		}

		if (scroller) setup();
		else queueMicrotask(setup);

		return () => {
			observer?.disconnect();
			endJump();
		};
	});
</script>

<svelte:document onclick={handleDocumentClick} />

<div class="flex min-h-0 flex-1 flex-col">
	<div bind:this={holePickerRoot} class="relative z-20 shrink-0 pb-2">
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

	<div bind:this={scroller} class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
		{#each holes as hole (hole)}
			{#if hole === 10}
				<div class="flex items-center gap-3 py-3">
					<div class="h-px flex-1 bg-gold/35"></div>
					<p class="text-[10px] font-semibold tracking-[0.22em] text-gold/70 uppercase">
						Back nine
					</p>
					<div class="h-px flex-1 bg-cream/20"></div>
				</div>
			{/if}

			<section class="scroll-mt-2 py-3" data-hole={hole}>
				<h2
					class="font-display mb-1 inline-block border-b-2 border-gold pb-0.5 text-2xl font-medium text-cream"
				>
					Hole {hole}
				</h2>

				<ul class="flex flex-col">
					{#each group.players as player, index (player.id)}
						{@const score = playerScore(player.id, hole)}
						<li
							class={[
								'flex items-center justify-between gap-6 py-2',
								index > 0 && 'border-t border-cream/10'
							]}
						>
							<span class="shrink-0 font-semibold text-cream">{player.name}</span>

							<button
								class={[
									'font-display shrink-0 border-b-2 pb-1 font-medium transition hover:border-[#d4b56a]',
									score !== null
										? 'border-gold text-2xl text-cream'
										: 'border-gold/70 text-base text-cream'
								]}
								type="button"
								aria-expanded={scorePopoverFor?.playerId === player.id &&
									scorePopoverFor?.hole === hole}
								aria-haspopup="dialog"
								aria-label={score !== null ? `Score ${score}, tap to change` : 'Enter score'}
								onclick={() => openScoreEntry(player.id, hole)}
							>
								{score ?? 'Enter score'}
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>

	<button
		class="mt-3 shrink-0 self-start text-sm font-semibold text-cream/55 transition hover:text-cream"
		type="button"
		onclick={() => groupSession.clear()}
	>
		Back to groups
	</button>
</div>

{#if scoringPlayer}
	{@const score = playerScore(scoringPlayer.id, scoringHole)}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-6"
		role="dialog"
		aria-modal="true"
		aria-label="Enter score for hole {scoringHole}"
	>
		<button
			class="absolute inset-0 bg-black/75"
			type="button"
			aria-label="Close"
			onclick={closeScoreEntry}
		></button>

		<div
			class="relative z-10 h-56 w-56 snap-y snap-mandatory overflow-y-auto overscroll-contain sm:h-64 sm:w-64"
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
								onclick={() => setScore(scoringPlayer.id, scoringHole, option)}
							>
								{option}
							</button>
						{/each}
					</div>
				{/each}
			</div>
		</div>
	</div>
{/if}
