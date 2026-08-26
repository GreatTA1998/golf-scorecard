<script lang="ts">
	import { getGroupSession } from '$lib/group.svelte';
	import { getMatchSession } from '$lib/match.svelte';

	const matchSession = getMatchSession();
	const groupSession = getGroupSession();

	const match = $derived(matchSession.current);
	const group = $derived(groupSession.onScorecard ? groupSession.current : null);

	const iconLinkClass =
		'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cream/55 transition hover:bg-cream/10 hover:text-cream';
	const iconCurrentClass =
		'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cream';
	const linkClass =
		'block max-w-[9rem] truncate text-sm font-semibold text-cream/55 transition hover:text-cream sm:max-w-[11rem]';
	const currentClass =
		'block max-w-[9rem] truncate text-sm font-semibold text-cream sm:max-w-[11rem]';

	function goHome() {
		groupSession.clear();
		matchSession.clear();
	}

	function goToGroupLobby() {
		groupSession.leaveScorecard();
	}
</script>

<nav aria-label="Breadcrumb" class="min-w-0 flex-1 text-sm">
	<ol class="flex min-w-0 items-center gap-x-1.5">
		<li class="shrink-0">
			{#if match}
				<button type="button" class={iconLinkClass} aria-label="Home" onclick={goHome}>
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
						<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
						<path
							d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
						/>
					</svg>
				</button>
			{:else}
				<span class={iconCurrentClass} aria-current="page" aria-label="Home">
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
						<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
						<path
							d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
						/>
					</svg>
				</span>
			{/if}
		</li>
		{#if match}
			<li class="shrink-0 text-cream/30" aria-hidden="true">›</li>
			<li class="min-w-0">
				{#if group}
					<button type="button" class={linkClass} onclick={goToGroupLobby}>{match.name}</button>
				{:else}
					<span class={currentClass} aria-current="page">{match.name}</span>
				{/if}
			</li>
		{/if}
		{#if group}
			<li class="shrink-0 text-cream/30" aria-hidden="true">›</li>
			<li class="min-w-0">
				<span class={currentClass} aria-current="page">{group.name}</span>
			</li>
		{/if}
	</ol>
</nav>
