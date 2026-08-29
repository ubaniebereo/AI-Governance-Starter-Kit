"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { buildSeedData, DATA_VERSION, DEFAULT_SETTINGS, emptyData } from "./seed-data";
import { clearStorage, loadData, normalize, saveData } from "./storage";
import {
  AISystem,
  ActivityEntry,
  AppData,
  Control,
  Policy,
  RiskEntry,
  Settings,
} from "./types";
import { nowISO, uid } from "./utils";

interface StoreValue {
  data: AppData;
  hydrated: boolean;
  addSystem: (system: AISystem) => void;
  updateSystem: (system: AISystem) => void;
  deleteSystem: (id: string) => void;
  duplicateSystem: (id: string) => AISystem | null;
  retireSystem: (id: string) => void;
  addRisk: (risk: RiskEntry) => void;
  updateRisk: (risk: RiskEntry) => void;
  deleteRisk: (id: string) => void;
  updateControl: (control: Control) => void;
  updatePolicy: (policy: Policy) => void;
  updateSettings: (settings: Settings) => void;
  logActivity: (action: string, entity: string, detail: string) => void;
  replaceAll: (data: AppData) => void;
  resetToDemo: () => void;
  clearAll: () => void;
  nextRiskId: () => string;
}

const StoreContext = createContext<StoreValue | null>(null);

/**
 * Deterministic placeholder used for the server render and the first client render.
 * Real data (which contains generated ids and locale-formatted dates) is loaded from
 * localStorage after mount, so server and client markup can never disagree.
 */
const EMPTY_SHELL: AppData = {
  version: DATA_VERSION,
  settings: DEFAULT_SETTINGS,
  systems: [],
  risks: [],
  controls: [],
  policies: [],
  activity: [],
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY_SHELL);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setData(loadData());
    setHydrated(true);
  }, []);

  const commit = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        const next = updater(prev);
        saveData(next);
        return next;
      });
    },
    [],
  );

  const pushActivity = (prev: AppData, action: string, entity: string, detail: string): ActivityEntry[] => {
    const entry: ActivityEntry = {
      id: uid("act"),
      timestamp: nowISO(),
      action,
      entity,
      detail,
    };
    return [entry, ...prev.activity].slice(0, 120);
  };

  const value = useMemo<StoreValue>(() => {
    return {
      data,
      hydrated,

      addSystem: (system) =>
        commit((prev) => ({
          ...prev,
          systems: [system, ...prev.systems],
          activity: pushActivity(
            prev,
            "System added",
            system.name,
            `Registered with ${system.approvalStatus} status and ${system.residualLevel} residual risk.`,
          ),
        })),

      updateSystem: (system) =>
        commit((prev) => ({
          ...prev,
          systems: prev.systems.map((s) =>
            s.id === system.id ? { ...system, updatedAt: nowISO() } : s,
          ),
          activity: pushActivity(
            prev,
            "System updated",
            system.name,
            `Status ${system.approvalStatus}; residual risk ${system.residualScore}/100 (${system.residualLevel}).`,
          ),
        })),

      deleteSystem: (id) =>
        commit((prev) => {
          const target = prev.systems.find((s) => s.id === id);
          return {
            ...prev,
            systems: prev.systems.filter((s) => s.id !== id),
            risks: prev.risks.map((r) => (r.systemId === id ? { ...r, systemId: null } : r)),
            activity: pushActivity(
              prev,
              "System deleted",
              target?.name ?? "Unknown system",
              "Record removed from the inventory. Linked risks were retained without a system link.",
            ),
          };
        }),

      duplicateSystem: (id) => {
        const source = data.systems.find((s) => s.id === id);
        if (!source) return null;
        const copy: AISystem = {
          ...source,
          id: uid("sys"),
          name: `${source.name} (Copy)`,
          approvalStatus: "Draft",
          approver: "",
          decisionDate: "",
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        commit((prev) => ({
          ...prev,
          systems: [copy, ...prev.systems],
          activity: pushActivity(
            prev,
            "System duplicated",
            copy.name,
            `Copied from ${source.name} as a Draft record.`,
          ),
        }));
        return copy;
      },

      retireSystem: (id) =>
        commit((prev) => {
          const target = prev.systems.find((s) => s.id === id);
          return {
            ...prev,
            systems: prev.systems.map((s) =>
              s.id === id
                ? { ...s, approvalStatus: "Retired" as const, updatedAt: nowISO() }
                : s,
            ),
            activity: pushActivity(
              prev,
              "System retired",
              target?.name ?? "Unknown system",
              "Marked as retired. The record is kept for the governance history.",
            ),
          };
        }),

      addRisk: (risk) =>
        commit((prev) => ({
          ...prev,
          risks: [risk, ...prev.risks],
          activity: pushActivity(
            prev,
            "Risk added",
            `${risk.riskId} · ${risk.category}`,
            risk.description.slice(0, 160),
          ),
        })),

      updateRisk: (risk) =>
        commit((prev) => ({
          ...prev,
          risks: prev.risks.map((r) => (r.id === risk.id ? { ...risk, updatedAt: nowISO() } : r)),
          activity: pushActivity(
            prev,
            "Risk updated",
            `${risk.riskId} · ${risk.category}`,
            `Status ${risk.status}; owner ${risk.owner || "unassigned"}; due ${risk.dueDate || "not set"}.`,
          ),
        })),

      deleteRisk: (id) =>
        commit((prev) => {
          const target = prev.risks.find((r) => r.id === id);
          return {
            ...prev,
            risks: prev.risks.filter((r) => r.id !== id),
            activity: pushActivity(
              prev,
              "Risk deleted",
              target?.riskId ?? "Unknown risk",
              "Entry removed from the risk register.",
            ),
          };
        }),

      updateControl: (control) =>
        commit((prev) => ({
          ...prev,
          controls: prev.controls.map((c) => (c.id === control.id ? control : c)),
          activity: pushActivity(
            prev,
            "Control updated",
            `${control.id} · ${control.name}`,
            `Status set to ${control.status}.`,
          ),
        })),

      updatePolicy: (policy) =>
        commit((prev) => ({
          ...prev,
          policies: prev.policies.map((p) =>
            p.id === policy.id ? { ...policy, lastUpdated: nowISO() } : p,
          ),
          activity: pushActivity(
            prev,
            policy.isCustomized ? "Policy updated" : "Policy reset",
            policy.title,
            policy.isCustomized
              ? "Template edited and saved in the browser."
              : "Reset to the default template.",
          ),
        })),

      updateSettings: (settings) =>
        commit((prev) => ({
          ...prev,
          settings,
          activity: pushActivity(
            prev,
            "Settings updated",
            settings.organizationName,
            `Thresholds Low ≤ ${settings.thresholds.low}, Moderate ≤ ${settings.thresholds.moderate}, High ≤ ${settings.thresholds.high}.`,
          ),
        })),

      logActivity: (action, entity, detail) =>
        commit((prev) => ({ ...prev, activity: pushActivity(prev, action, entity, detail) })),

      replaceAll: (next) =>
        commit(() => {
          const normalized = normalize(next);
          return {
            ...normalized,
            activity: [
              {
                id: uid("act"),
                timestamp: nowISO(),
                action: "Data imported",
                entity: normalized.settings.organizationName,
                detail: `Imported ${normalized.systems.length} systems, ${normalized.risks.length} risks and ${normalized.controls.length} controls from a JSON file.`,
              },
              ...normalized.activity,
            ].slice(0, 120),
          };
        }),

      resetToDemo: () =>
        commit(() => {
          const fresh = buildSeedData();
          return {
            ...fresh,
            settings: fresh.settings,
            activity: [
              {
                id: uid("act"),
                timestamp: nowISO(),
                action: "Demo data restored",
                entity: fresh.settings.organizationName,
                detail: "All records were replaced with the built-in demo dataset.",
              },
              ...fresh.activity,
            ],
          };
        }),

      clearAll: () =>
        commit((prev) => {
          clearStorage();
          const blank = emptyData(prev.settings);
          return {
            ...blank,
            activity: [
              {
                id: uid("act"),
                timestamp: nowISO(),
                action: "Data cleared",
                entity: prev.settings.organizationName,
                detail: "All systems, risks and activity were deleted from this browser.",
              },
            ],
          };
        }),

      nextRiskId: () => {
        const numbers = data.risks
          .map((r) => Number.parseInt(r.riskId.replace(/\D/g, ""), 10))
          .filter((n) => Number.isFinite(n));
        const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
        return `R-${String(next).padStart(3, "0")}`;
      },
    };
  }, [data, hydrated, commit]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
