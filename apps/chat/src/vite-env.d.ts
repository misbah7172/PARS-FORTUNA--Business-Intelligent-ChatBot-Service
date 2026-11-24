/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FORTUNA_API_URL?: string;
  readonly VITE_FORTUNA_API_KEY?: string;
  readonly VITE_FORTUNA_CHATBOT_ID?: string;
  readonly VITE_FORTUNA_STREAM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
