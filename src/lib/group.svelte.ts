import { createContext, onMount } from 'svelte';
import { browser } from '$app/environment';
import { getGroup, type Group } from './groups';

const STORAGE_KEY = 'golf-scorecard:group';

type StoredGroup = {
	id: string;
	onScorecard: boolean;
};

export class GroupSession {
	current = $state.raw<Group | null>(null);
	onScorecard = $state(false);
	ready = $state(false);

	constructor() {
		onMount(() => {
			void this.restore();
		});
	}

	select(group: Group) {
		this.current = group;
		this.onScorecard = true;
		this.persist();
	}

	leaveScorecard() {
		this.onScorecard = false;
		this.persist();
	}

	clear() {
		this.current = null;
		this.onScorecard = false;
		if (browser) localStorage.removeItem(STORAGE_KEY);
	}

	private persist() {
		if (!browser || !this.current) return;
		const stored: StoredGroup = { id: this.current.id, onScorecard: this.onScorecard };
		localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
	}

	private async restore() {
		const stored = browser ? this.readStored() : null;
		this.ready = true;
		if (!stored) return;

		const group = await getGroup(stored.id);
		if (group) {
			this.current = group;
			this.onScorecard = stored.onScorecard;
		} else if (browser) {
			localStorage.removeItem(STORAGE_KEY);
		}
	}

	private readStored(): StoredGroup | null {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;

		try {
			const parsed = JSON.parse(raw) as StoredGroup | string;
			if (typeof parsed === 'string') return { id: parsed, onScorecard: true };
			if (typeof parsed.id === 'string') {
				return { id: parsed.id, onScorecard: parsed.onScorecard !== false };
			}
		} catch {
			return { id: raw, onScorecard: true };
		}

		return null;
	}
}

export const [getGroupSession, setGroupSession] = createContext<GroupSession>();
