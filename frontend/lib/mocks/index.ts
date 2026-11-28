/**
 * Mock implementation of the GreenGap API. Only lib/api.ts may import this.
 * Responses are cloned and delayed slightly so loading states are exercised.
 */
import type { ScoreRequest } from "../types";
import { MOCK_COUNTRIES } from "./countries";
import { getMockDetail } from "./details";
import { MOCK_META } from "./meta";
import { mockScore } from "./score";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);

export class MockNotFound extends Error {}

export const mockApi = {
  async countries() {
    await wait(350);
    return clone(MOCK_COUNTRIES);
  },
  async country(iso3: string) {
    await wait(300);
    const d = getMockDetail(iso3);
    if (!d) throw new MockNotFound(`No country with code ${iso3}`);
    return clone(d);
  },
  async score(body: ScoreRequest) {
    await wait(120);
    const d = getMockDetail(body.economy);
    if (!d) throw new MockNotFound(`No country with code ${body.economy}`);
    return mockScore(body, d.actual_access);
  },
  async meta() {
    await wait(250);
    return clone(MOCK_META);
  },
};
