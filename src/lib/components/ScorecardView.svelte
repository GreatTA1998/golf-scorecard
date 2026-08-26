<script lang="ts">
	import type { Group } from '$lib/groups';
	import { getGroupSession } from '$lib/group.svelte';

	let { group }: { group: Group } = $props();

	const groupSession = getGroupSession();
	const holes = Array.from({ length: 18 }, (_, index) => index + 1);
	const scoreOptions = [3, 4, 5, 6];

	let selectedHole = $state(1);
	let holePickerOpen = $state(false);
	let scorePopoverFor = $state<string | null>(null);
	let scores = $state.raw<Record<string, Record<number, number>>>({});

	let holePickerRoot: HTMLDivElement | undefined = $state();

	const scoringPlayer = $derived(group.players.find((player) => player.id === scorePopoverFor) ?? null);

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
		scores = {
			...scores,
			[playerId]: { ...(scores[playerId] ?? {}), [selectedHole]: score }
		};
		scorePopoverFor = null;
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

	<button
		class="self-start text-sm font-semibold text-cream/55 transition hover:text-cream"
		type="button"
		onclick={() => groupSession.clear()}
	>
		Back to groups
	</button>
</div>

{#if scoringPlayer}
	{@const score = playerScore(scoringPlayer.id)}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-6"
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

		<div class="relative grid grid-cols-2 gap-8">
			{#each scoreOptions as option (option)}
				<button
					class={[
						'font-display flex h-24 w-24 items-center justify-center rounded-full text-4xl font-medium shadow-lg transition active:scale-95 sm:h-28 sm:w-28 sm:text-5xl',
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
	</div>
{/if}
