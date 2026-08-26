import { createContext, onMount } from 'svelte';
import { browser } from '$app/environment';
import { getGroup, type Group } from './groups';

const STORAGE_KEY = 'golf-scorecard:group';

export class GroupSession {
	current = $state.raw<Group | null>(null);
	ready = $state(false);

	constructor() {
		onMount(() => {
			void this.restore();
		});
	}

	select(group: Group) {
		this.current = group;
		if (browser) localStorage.setItem(STORAGE_KEY, group.id);
	}

	clear() {
		this.current = null;
		if (browser) localStorage.removeItem(STORAGE_KEY);
	}

	private async restore() {
		const groupId = browser ? localStorage.getItem(STORAGE_KEY) : null;
		this.ready = true;
		if (!groupId) return;

		const group = await getGroup(groupId);
		if (group) this.current = group;
		else if (browser) localStorage.removeItem(STORAGE_KEY);
	}
}

export const [getGroupSession, setGroupSession] = createContext<GroupSession>();
