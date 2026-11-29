"use client";

import { getMeta, isMock } from "./api";
import { useAsync } from "./useAsync";

/**
 * True while the app shows illustrative country figures: always with mocks on, and in live
 * mode while the backend reports meta.data_status = "synthetic". (Older APIs without
 * data_status fall back to model_metrics.is_mock.) Model status is shown separately.
 */
export function useIllustrative(): boolean {
  const meta = useAsync("meta", getMeta);
  if (isMock) return true;
  const m = meta.data;
  if (!m) return false;
  return m.data_status ? m.data_status === "synthetic" : m.model_metrics.is_mock;
}
