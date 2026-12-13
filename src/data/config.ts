export interface DataConfig {
  /** URL веб-приложения Apps Script; пусто — локальный режим без сервера. */
  url: string | null;
  key: string;
}

export function readDataConfig(env: ImportMetaEnv = import.meta.env): DataConfig {
  const url = (env.VITE_DATA_URL ?? '').trim();
  return { url: url === '' ? null : url, key: (env.VITE_DATA_KEY ?? '').trim() };
}
