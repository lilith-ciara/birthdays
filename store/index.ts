import { createStore, configureStorage, agentClient, Generators, userSessionInfo } from '$sdk';
import type { Occasion, GiftIdea, OccasionInput } from '../types';
import { GiftIdeaDef } from '../types';
import { STORE_MIGRATIONS, STORE_SCHEMA_VERSION } from './migrations';

configureStorage({
  partialize: (state: { occasions: Occasion[] }) => ({
    occasions: state.occasions,
  }),
  schemaVersion: STORE_SCHEMA_VERSION,
  migrations: STORE_MIGRATIONS,
});

type UpsertResult = { saved: string[]; rejected: string[] };

interface AppStore {
  occasions: Occasion[];
  loadingIdeaId: string | null;
  error: string | null;
  upsertOccasions: (occasions: OccasionInput[]) => UpsertResult;
  removeOccasion: (id: string) => void;
  setPlan: (id: string, plan: string) => void;
  chooseIdea: (id: string, index: number) => void;
  setGiftIdeas: (id: string, ideas: GiftIdea[]) => void;
  refreshGiftIdeas: (id: string) => Promise<void>;
  orderGift: (id: string) => Promise<void>;
  askWabiForIdeas: (id: string) => Promise<void>;
}

const isoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');

export const useAppStore = createStore<AppStore>((set, get) => ({
  occasions: [],
  loadingIdeaId: null,
  error: null,

  upsertOccasions: (inputs: OccasionInput[]) => {
    const saved: string[] = [];
    const rejected: string[] = [];
    set((state) => {
      let occasions = [...state.occasions];
      for (const input of inputs) {
        const existingIndex = input.id ? occasions.findIndex((o) => o.id === input.id) : -1;
        if (existingIndex >= 0) {
          const merged: Occasion = { ...occasions[existingIndex], ...input, id: occasions[existingIndex].id };
          if (merged.date && !isoDate(merged.date)) { rejected.push(input.id as string); continue; }
          occasions = occasions.map((o, i) => (i === existingIndex ? merged : o));
          saved.push(merged.id);
        } else {
          if (!input.name || !input.date || !isoDate(input.date)) {
            rejected.push(input.id || input.name || 'unknown');
            continue;
          }
          const id = input.id || Generators.ids.random();
          const occasion: Occasion = {
            id,
            name: input.name,
            kind: input.kind || 'birthday',
            label: input.label || null,
            date: input.date,
            turning: input.turning ?? null,
            plan: input.plan || 'ideas',
            gift: input.gift || 'ideas',
            giftIdeas: input.giftIdeas || [],
            chosenFlowers: input.chosenFlowers || null,
            chosenGift: input.chosenGift || null,
            note: input.note || null,
            photo: input.photo || null,
          };
          occasions = [...occasions, occasion];
          saved.push(id);
        }
      }
      return { occasions };
    });
    return { saved, rejected };
  },

  removeOccasion: (id: string) => set((state) => ({ occasions: state.occasions.filter((o) => o.id !== id) })),

  setPlan: (id: string, plan: string) => set((state) => {
    const occasions = state.occasions.map((o) => {
      if (o.id !== id) return o;
      if (plan === 'none') return { ...o, plan: 'none', gift: 'none' as const, chosenFlowers: null, chosenGift: null };
      return { ...o, plan };
    });
    return { occasions };
  }),

  chooseIdea: (id: string, index: number) => set((state) => {
    const occasions = state.occasions.map((o) => {
      if (o.id !== id) return o;
      const idea = (o.giftIdeas || [])[index];
      if (!idea) return o;
      let next = { ...o };
      if (idea.kind === 'flowers') next.chosenFlowers = next.chosenFlowers === idea.title ? null : idea.title;
      else next.chosenGift = next.chosenGift === idea.title ? null : idea.title;
      const hasPick = Boolean(next.chosenFlowers || next.chosenGift);
      next.gift = hasPick ? 'chosen' : 'ideas';
      return next;
    });
    return { occasions };
  }),

  setGiftIdeas: (id: string, ideas: GiftIdea[]) => set((state) => ({
    occasions: state.occasions.map((o) => (o.id === id ? { ...o, giftIdeas: ideas, gift: 'ideas' as const } : o)),
  })),

  refreshGiftIdeas: async (id: string) => {
    const occasion = get().occasions.find((o) => o.id === id);
    if (!occasion) return;
    set({ loadingIdeaId: id, error: null });
    try {
      const ideas: GiftIdea[] = [];
      const kinds: Array<'flowers' | 'gift'> = ['flowers', 'gift', 'gift'];
      for (const kind of kinds) {
        const ideaId = Generators.ids.random();
        const result = await agentClient.run({
          requestId: crypto.randomUUID(),
          instructions: `Suggest one ${kind === 'flowers' ? 'flower' : 'gift'} idea for ${occasion.name}'s ${occasion.kind}. title: MAX 60 CHARACTERS. price: short price like "$25" or "৳500" or empty. why: MAX 120 CHARACTERS, short reason. kind must be ${kind}. Use web search for a real product photo.`,
          context: { name: occasion.name, kind: occasion.kind, date: occasion.date, turning: occasion.turning || 0 },
          output: GiftIdeaDef,
          data: { id: ideaId },
        });
        const idea = result as unknown as GiftIdea;
        ideas.push({ id: idea.id || ideaId, title: idea.title, price: idea.price || null, kind: idea.kind || kind, image: idea.image || null, why: idea.why || null });
      }
      get().setGiftIdeas(id, ideas);
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Gift ideas unavailable' });
    } finally {
      set({ loadingIdeaId: null });
    }
  },

  orderGift: async (id: string) => {
    const occasion = get().occasions.find((o) => o.id === id);
    if (!occasion) return;
    const picks = [occasion.chosenFlowers, occasion.chosenGift].filter(Boolean).join(' + ') || 'the picked idea';
    await agentClient.sendMessage({
      requestId: crypto.randomUUID(),
      text: `I'm ready to order ${picks} for ${occasion.name}'s ${occasion.kind}.`,
    });
    set((state) => ({
      occasions: state.occasions.map((o) => (o.id === id ? { ...o, gift: 'ordered' as const, note: `Arrives ${o.date}` } : o)),
    }));
  },

  askWabiForIdeas: async (id: string) => {
    const occasion = get().occasions.find((o) => o.id === id);
    if (!occasion) return;
    await agentClient.sendMessage({
      requestId: crypto.randomUUID(),
      text: `Help me choose what to send for ${occasion.name}'s ${occasion.kind}.`,
    });
  },
}));
