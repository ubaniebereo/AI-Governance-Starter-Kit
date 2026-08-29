import { buildSeedData, DATA_VERSION, DEFAULT_SETTINGS } from "./seed-data";
import { SEED_CONTROLS } from "./seed-controls";
import { SEED_POLICIES } from "./seed-policies";
import { AppData } from "./types";
import { nowISO } from "./utils";

export const STORAGE_KEY = "ai-governance-starter-kit:v1";

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Fill in anything a stored or imported payload is missing, so old exports keep working. */
export function normalize(input: Partial<AppData> | null | undefined): AppData {
  const seed = buildSeedData();
  const data: AppData = {
    version: DATA_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(input?.settings ?? {}),
      thresholds: { ...DEFAULT_SETTINGS.thresholds, ...(input?.settings?.thresholds ?? {}) },
      reviewIntervals: {
        ...DEFAULT_SETTINGS.reviewIntervals,
        ...(input?.settings?.reviewIntervals ?? {}),
      },
    },
    systems: Array.isArray(input?.systems) ? input!.systems : seed.systems,
    risks: Array.isArray(input?.risks) ? input!.risks : seed.risks,
    controls: Array.isArray(input?.controls) && input!.controls.length
      ? input!.controls
      : SEED_CONTROLS.map((c) => ({ ...c })),
    policies: Array.isArray(input?.policies) && input!.policies.length
      ? input!.policies
      : SEED_POLICIES.map((p) => ({ ...p, lastUpdated: nowISO() })),
    activity: Array.isArray(input?.activity) ? input!.activity : [],
  };
  return data;
}

export function loadData(): AppData {
  if (!isBrowser()) return buildSeedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedData();
      saveData(seeded);
      return seeded;
    }
    return normalize(JSON.parse(raw) as Partial<AppData>);
  } catch {
    // Corrupt payload: fall back to a fresh demo dataset rather than crashing.
    const seeded = buildSeedData();
    saveData(seeded);
    return seeded;
  }
}

export function saveData(data: AppData): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked — the in-memory state stays usable.
  }
}

export function clearStorage(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEY);
}
