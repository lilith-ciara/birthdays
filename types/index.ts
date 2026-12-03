import { defineType, Generators } from '$sdk';

export interface GiftIdea {
  id: string;
  title: string;
  price?: string | null;
  kind: 'flowers' | 'gift';
  image?: string | null;
  why?: string | null;
}

export const GiftIdeaDef = defineType<GiftIdea>({
  typeName: 'GiftIdea',
  fields: {
    id: { type: 'string', runtimeManaged: true },
    title: { type: 'string', isPreview: true },
    price: { type: 'string', isPreview: true },
    kind: { type: 'string', literalValues: ['flowers', 'gift'] as const, isPreview: true },
    image: { type: 'string', isPreview: true },
    why: { type: 'string', isPreview: true },
  },
});

export type OccasionKind = 'birthday' | 'anniversary' | 'other';
export type GiftStatus = 'none' | 'ideas' | 'chosen' | 'ordered' | 'delivered' | 'skip';

export interface Occasion {
  id: string;
  name: string;
  kind: OccasionKind;
  label?: string | null;
  date: string; // NEXT occurrence YYYY-MM-DD
  turning?: number | null;
  plan?: string | null;
  gift: GiftStatus;
  giftIdeas: GiftIdea[];
  chosenFlowers?: string | null;
  chosenGift?: string | null;
  note?: string | null;
  photo?: string | null;
}

export const OccasionDef = defineType<Occasion>({
  typeName: 'Occasion',
  fields: {
    id: { type: 'string', runtimeManaged: true },
    name: { type: 'string', isPreview: true },
    kind: { type: 'string', literalValues: ['birthday', 'anniversary', 'other'] as const, isPreview: true },
    label: { type: 'string', isPreview: true },
    date: { type: 'string', isPreview: true },
    turning: { type: 'number', isPreview: true },
    plan: { type: 'string', isPreview: true },
    gift: { type: 'string', literalValues: ['none', 'ideas', 'chosen', 'ordered', 'delivered', 'skip'] as const, isPreview: true },
    giftIdeas: { type: 'array', arrayItemType: 'object', relatedType: 'GiftIdea', isPreview: true },
    chosenFlowers: { type: 'string', isPreview: true },
    chosenGift: { type: 'string', isPreview: true },
    note: { type: 'string', isPreview: true },
    photo: { type: 'string', isPreview: true },
  },
});

export type OccasionInput = Partial<Occasion> & { name?: string; date?: string };
