<script lang="ts">
	import GroupLobby from '$lib/components/GroupLobby.svelte';
	import MatchLobby from '$lib/components/MatchLobby.svelte';
	import PlayerRegister from '$lib/components/PlayerRegister.svelte';
	import ScorecardView from '$lib/components/ScorecardView.svelte';
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';
	import { getPlayerSession } from '$lib/player.svelte';

	const playerSession = getPlayerSession();
	const matchSession = getMatchSession();
	const groupSession = getGroupSession();
</script>

<svelte:head>
	<title>Golf Scorecard</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10">
	<section class="rounded-[2rem] border border-cream/10 bg-fairway/80 p-6 shadow-2xl shadow-black/20 backdrop-blur-sm sm:p-8">
		{#if !matchSession.current && !groupSession.current}
			<p class="text-sm font-semibold tracking-[0.2em] text-gold uppercase">Golf scorecard</p>
		{/if}

		{#if !playerSession.ready || !matchSession.ready || !groupSession.ready}
			<p class="mt-6 text-cream/70">Loading…</p>
		{:else if groupSession.current}
			<div class="mt-3">
				<ScorecardView group={groupSession.current} />
			</div>
		{:else if matchSession.current}
			<div class="mt-3">
				<GroupLobby match={matchSession.current} />
			</div>
		{:else if playerSession.current}
			<h1 class="font-display mt-3 text-4xl font-medium text-cream">Pick a match</h1>
			<p class="mt-2 mb-8 text-cream/70">Join one that's already going, or start a new round.</p>
			<MatchLobby />
		{:else}
			<h1 class="font-display mt-3 text-4xl font-medium text-cream">Who's playing?</h1>
			<p class="mt-2 mb-8 text-cream/70">
				Type your name. If it's already in the book, tap that profile. Otherwise we'll start a new one.
			</p>
			<PlayerRegister />
		{/if}
	</section>
</main>
