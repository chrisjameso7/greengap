/**
 * Runtime configuration. NEXT_PUBLIC_* values are inlined at build time,
 * so they must be referenced literally (no dynamic process.env lookups).
 */

const rawUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");

/** Base URL of the FastAPI backend, e.g. "https://api.greengap.app". Empty = not configured. */
export const API_URL = rawUrl;

/** True when the app serves lib/mocks instead of calling the API. */
export const USE_MOCKS = rawUrl === "" || process.env.NEXT_PUBLIC_USE_MOCKS === "true";
