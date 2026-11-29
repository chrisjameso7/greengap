"use client";

import { getMeta, isMock } from "./api";
import { useAsync } from "./useAsync";

/**
 * True while the app shows illustrative figures: always with mocks on, and in live mode
 * while the backend reports placeholder model metrics (meta.model_metrics.is_mock).
 * The backend has no separate flag for synthetic country data yet, so is_mock stands in.
 */
export function useIllustrative(): boolean {
  const meta = useAsync("meta", getMeta);
  if (isMock) return true;
  return meta.data?.model_metrics.is_mock ?? false;
}
