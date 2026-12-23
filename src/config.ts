const DEFAULT_API_URL = "https://skypdvmz.bluesparkmz.com";
const DEFAULT_ACCOUNTS_URL = "https://accounts.bluesparkmz.com";
const DEFAULT_PRODUCT_CODE = "skypdv";
const DEFAULT_HARDWARE_PLUGIN_URL = "https://storage.bluesparkmz.com/plugin_skypdv.zip";
const LOCAL_API_URL = "http://127.0.0.1:8000";

type NeutralinoWindow = Window & {
  NL_MODE?: unknown;
  NL_OS?: unknown;
  NL_PORT?: unknown;
  NL_TOKEN?: unknown;
};

const neutralinoRuntime = typeof window !== "undefined"
  ? (window as NeutralinoWindow)
  : undefined;

export const IS_NEUTRALINO_APP = Boolean(
  neutralinoRuntime?.NL_MODE &&
  neutralinoRuntime?.NL_OS &&
  neutralinoRuntime?.NL_PORT &&
  neutralinoRuntime?.NL_TOKEN,
);

export const IS_LOCAL_APP =
  IS_NEUTRALINO_APP ||
  import.meta.env.MODE === "neutralino" ||
  import.meta.env.VITE_SKYPDV_RUNTIME === "local" ||
  (typeof window !== "undefined" && (Boolean((window as Window & { NL_OS?: unknown }).NL_OS) || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"));

function normalize(url: string | undefined): string {
  if (!url) return DEFAULT_API_URL;
  const trimmed = url.replace(/\/+$/, "");
  // Migração automática: se alguém ainda deixou api.skyvenda.com em variáveis de ambiente,
  // redirecionamos para o novo backend standalone.
  if (trimmed.includes("api.skyvenda.com")) {
    return DEFAULT_API_URL;
  }
  return trimmed;
}

export const API_URL = normalize(import.meta.env.VITE_SKYPDV_API_URL || (IS_LOCAL_APP ? LOCAL_API_URL : DEFAULT_API_URL));
export const ACCOUNTS_URL = (import.meta.env.VITE_BLUESPARK_ACCOUNTS_URL || (IS_LOCAL_APP ? LOCAL_API_URL : DEFAULT_ACCOUNTS_URL)).replace(/\/+$/, "");
export const PRODUCT_CODE = import.meta.env.VITE_BLUESPARK_PRODUCT_CODE || DEFAULT_PRODUCT_CODE;
export const HARDWARE_PLUGIN_URL = (import.meta.env.VITE_SKYPDV_HARDWARE_PLUGIN_URL || DEFAULT_HARDWARE_PLUGIN_URL).trim();

export function buildWsUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (API_URL.startsWith("https://")) {
    return `wss://${API_URL.slice("https://".length)}${normalizedPath}`;
  }
  if (API_URL.startsWith("http://")) {
    return `ws://${API_URL.slice("http://".length)}${normalizedPath}`;
  }
  return `ws://${API_URL}${normalizedPath}`;
}
