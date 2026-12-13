import type { Beat, EpisodeNo } from '../types';
import { EPISODE1 } from './episode1';
import { EPISODE2 } from './episode2';

export const SCRIPTS: Record<EpisodeNo, Beat[]> = { 1: EPISODE1, 2: EPISODE2 };
