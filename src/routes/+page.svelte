<script lang="ts">
	import GroupLobby from '$lib/components/GroupLobby.svelte';
	import MatchBreadcrumb from '$lib/components/MatchBreadcrumb.svelte';
	import MatchLobby from '$lib/components/MatchLobby.svelte';
	import PlayerRegister from '$lib/components/PlayerRegister.svelte';
	import ScorecardView from '$lib/components/ScorecardView.svelte';
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';
	import { formatHandicap } from '$lib/players';
	import { getPlayerSession } from '$lib/player.svelte';

	const playerSession = getPlayerSession();
	const matchSession = getMatchSession();
	const groupSession = getGroupSession();

	function switchPlayer() {
		groupSession.clear();
		matchSession.clear();
		playerSession.clear();
	}
</script>

<svelte:head>
	<title>Golf Scorecard</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10">
	<section
		class="rounded-[2rem] border border-cream/10 bg-fairway/80 p-6 shadow-2xl shadow-black/20 backdrop-blur-sm sm:p-8"
	>
		{#if !playerSession.ready || !matchSession.ready || !groupSession.ready}
			<p class="mt-6 text-cream/70">Loading…</p>
		{:else if playerSession.current}
			<div class="mt-3 flex flex-col gap-6">
				<header class="flex items-center justify-between gap-4">
					<MatchBreadcrumb />
					<button
						class="shrink-0 text-right text-sm text-cream/55 transition hover:text-cream/75"
						type="button"
						onclick={switchPlayer}
					>
						<span class="font-medium text-cream">{playerSession.current.name}</span>
						<span class="text-cream/30" aria-hidden="true"> · </span>
						差點 {formatHandicap(playerSession.current.handicap)}
					</button>
				</header>
				{#if matchSession.current}
					{#if groupSession.current && groupSession.onScorecard}
						<ScorecardView group={groupSession.current} />
					{:else}
						<GroupLobby match={matchSession.current} />
					{/if}
				{:else}
					<MatchLobby />
				{/if}
			</div>
		{:else}
			<h1 class="font-display mt-3 mb-8 text-4xl font-medium text-cream">Who's playing?</h1>
			<PlayerRegister />
		{/if}
	</section>
</main>
