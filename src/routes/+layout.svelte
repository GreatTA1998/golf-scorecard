<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { GroupSession, setGroupSession } from '$lib/group.svelte';
	import { MatchSession, setMatchSession } from '$lib/match.svelte';
	import { PlayerSession, setPlayerSession } from '$lib/player.svelte';

	let { children } = $props();

	const playerSession = new PlayerSession();
	const matchSession = new MatchSession();
	const groupSession = new GroupSession();
	setPlayerSession(playerSession);
	setMatchSession(matchSession);
	setGroupSession(groupSession);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
	<link
		href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,600;0,9..40,700;1,9..40,400&family=Fraunces:opsz,wght@9..144,500;9..144,650&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

{@render children()}
