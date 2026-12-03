import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import type { EventBus, Film, FilmStore } from '@/engine';
import type { Session } from '@/analytics';
import type { Scenario, Variant } from '@/scenario/types';

export interface FilmContextValue {
  film: FilmStore;
  bus: EventBus;
  variant: Variant;
  session: Session;
  scenario: Scenario;
}

export const FilmContext = createContext<FilmContextValue | null>(null);

export function useFilmContext(): FilmContextValue {
  const value = useContext(FilmContext);
  if (!value) throw new Error('useFilmContext: нет FilmContext.Provider');
  return value;
}

/** Чтение состояния фильма через zustand. Селектор должен возвращать примитив или стабильную ссылку. */
export function useFilm<T>(selector: (state: Film) => T): T {
  return useStore(useFilmContext().film, selector);
}
