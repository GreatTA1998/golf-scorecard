import { createContext, onMount } from 'svelte';
import { browser } from '$app/environment';
import { coercePlayer, type Player } from './players';
import { supabase } from './supabase';

const STORAGE_KEY = 'golf-scorecard:player';

export class PlayerSession {
	current = $state.raw<Player | null>(null);
	ready = $state(false);

	constructor() {
		onMount(() => {
			void this.restore();
		});
	}

	select(player: Player) {
		this.current = player;
		if (browser) localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
	}

	clear() {
		this.current = null;
		if (browser) localStorage.removeItem(STORAGE_KEY);
	}

	private async restore() {
		const cached = this.readCached();
		if (cached) this.current = cached;
		this.ready = true;

		if (!cached) return;

		const { data, error } = await supabase
			.from('players')
			.select('id, name, handicap')
			.eq('id', cached.id)
			.maybeSingle();

		if (error) return;
		if (data) this.select(coercePlayer(data));
		else this.clear();
	}

	private readCached(): Player | null {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;

		try {
			const parsed = JSON.parse(raw) as Partial<Player>;
			if (typeof parsed.id !== 'string' || typeof parsed.name !== 'string') return null;
			return coercePlayer({
				id: parsed.id,
				name: parsed.name,
				handicap: parsed.handicap ?? 0
			});
		} catch {
			localStorage.removeItem(STORAGE_KEY);
			return null;
		}
	}
}

export const [getPlayerSession, setPlayerSession] = createContext<PlayerSession>();
