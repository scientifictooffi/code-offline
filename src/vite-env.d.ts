/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL веб-приложения Google Apps Script. Не задан — локальный режим. */
  readonly VITE_DATA_URL?: string;
  /** Общий ключ: совпадает с DATA_KEY в Script Properties. Он же открывает /data. */
  readonly VITE_DATA_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
