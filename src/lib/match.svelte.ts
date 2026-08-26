import { createContext, onMount } from 'svelte';
import { browser } from '$app/environment';
import { getMatch, type Match } from './matches';

const STORAGE_KEY = 'golf-scorecard:match';

export class MatchSession {
	current = $state.raw<Match | null>(null);
	ready = $state(false);

	constructor() {
		onMount(() => {
			void this.restore();
		});
	}

	select(match: Match) {
		this.current = match;
		if (browser) localStorage.setItem(STORAGE_KEY, match.id);
	}

	clear() {
		this.current = null;
		if (browser) localStorage.removeItem(STORAGE_KEY);
	}

	private async restore() {
		const matchId = browser ? localStorage.getItem(STORAGE_KEY) : null;
		this.ready = true;
		if (!matchId) return;

		const match = await getMatch(matchId);
		if (match?.status === 'active') this.current = match;
		else if (browser) localStorage.removeItem(STORAGE_KEY);
	}
}

export const [getMatchSession, setMatchSession] = createContext<MatchSession>();
