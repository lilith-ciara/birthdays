import type { StoreMigration } from '$sdk';
import type { Occasion } from '../types';

export interface PersistedState extends Record<string, unknown> {
  occasions: Occasion[];
}

export const STORE_SCHEMA_VERSION = 0;

export const STORE_MIGRATIONS: StoreMigration<PersistedState>[] = [];
