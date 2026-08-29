"use client";

import { useState } from "react";
import { Database, Download, RotateCcw, Save, Shield, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InfoTip } from "@/components/shared/info-tip";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { STORAGE_KEY } from "@/lib/storage";
import { AppData, REVIEW_INTERVALS, RISK_LEVELS, ReviewInterval, Settings } from "@/lib/types";
import { downloadFile, todayISO } from "@/lib/utils";

export default function SettingsPage() {
  const toast = useToast();
  const { data, updateSettings, replaceAll, resetToDemo, clearAll } = useStore();
  const [draft, setDraft] = useState<Settings>(data.settings);
  const [dirty, setDirty] = useState(false);
  const [thresholdError, setThresholdError] = useState("");
  const [confirm, setConfirm] = useState<null | "clear" | "reset" | "import">(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [importError, setImportError] = useState("");

  const patch = (next: Partial<Settings>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    setDirty(true);
  };

  const saveSettings = () => {
    const { low, moderate, high } = draft.thresholds;
    if (!(low < moderate && moderate < high && high < 100 && low > 0)) {
      setThresholdError(
        "Thresholds must increase in order and stay between 1 and 99, for example 25, 50 and 75.",
      );
      return;
    }
    setThresholdError("");
    updateSettings(draft);
    setDirty(false);
    toast.success("Settings saved.");
  };

  const exportJson = () => {
    downloadFile(
      `ai-governance-data-${todayISO()}.json`,
      JSON.stringify(data, null, 2),
      "application/json",
    );
    toast.success("All application data exported as JSON.");
  };

  const handleFile = async (file: File) => {
    setImportError("");
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.systems)) {
        setImportError("That file does not look like an export from this application.");
        return;
      }
      setPendingImport(parsed);
      setConfirm("import");
    } catch {
      setImportError("The file could not be read as JSON. Check that it is an unmodified export.");
    }
  };

  return (
    <>
      <PageHeader
        title="Settings & data management"
        description="Organization details, scoring thresholds, review cadences, and control over the data held in this browser."
        actions={
          <Button onClick={saveSettings} disabled={!dirty}>
            <Save aria-hidden="true" />
            Save settings
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>
              Used across the dashboard, policy templates and generated reports.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="org">Organization name</Label>
              <Input
                id="org"
                className="mt-1.5"
                value={draft.organizationName}
                onChange={(e) => patch({ organizationName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="owner">Policy owner</Label>
              <Input
                id="owner"
                className="mt-1.5"
                value={draft.policyOwner}
                onChange={(e) => patch({ policyOwner: e.target.value })}
                placeholder="Name and role"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>Risk thresholds</CardTitle>
              <InfoTip text="Scores run from 0 to 100. These values set the upper bound of each band; anything above the High bound is Critical." />
            </div>
            <CardDescription>
              Applied to system risk scores and to likelihood × impact scores in the risk register.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                { key: "low", label: "Low up to" },
                { key: "moderate", label: "Moderate up to" },
                { key: "high", label: "High up to" },
              ] as const).map(({ key, label }) => (
                <div key={key}>
                  <Label htmlFor={`t-${key}`} className="text-xs">
                    {label}
                  </Label>
                  <Input
                    id={`t-${key}`}
                    type="number"
                    min={1}
                    max={99}
                    className="mt-1"
                    value={draft.thresholds[key]}
                    onChange={(e) =>
                      patch({
                        thresholds: { ...draft.thresholds, [key]: Number(e.target.value) },
                      })
                    }
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Current bands: Low 0–{draft.thresholds.low}, Moderate {draft.thresholds.low + 1}–
              {draft.thresholds.moderate}, High {draft.thresholds.moderate + 1}–{draft.thresholds.high},
              Critical {draft.thresholds.high + 1}–100.
            </p>
            {thresholdError ? (
              <p className="text-xs font-medium text-red-700">{thresholdError}</p>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => patch({ thresholds: { low: 25, moderate: 50, high: 75 } })}
            >
              <RotateCcw aria-hidden="true" />
              Restore default bands
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Default review intervals</CardTitle>
            <CardDescription>
              The cadence recommended by the assessment wizard for each residual risk level.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {RISK_LEVELS.map((level) => (
              <div key={level} className="flex items-center justify-between gap-3">
                <Label htmlFor={`ri-${level}`} className="text-sm font-normal">
                  {level} risk
                </Label>
                <Select
                  value={draft.reviewIntervals[level]}
                  onValueChange={(v) =>
                    patch({
                      reviewIntervals: { ...draft.reviewIntervals, [level]: v as ReviewInterval },
                    })
                  }
                >
                  <SelectTrigger id={`ri-${level}`} className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REVIEW_INTERVALS.map((interval) => (
                      <SelectItem key={interval} value={interval}>
                        {interval}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Changing an interval affects future assessments and the recommendation shown on existing
              records. It does not silently rewrite review dates already scheduled.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <CardTitle>Data privacy statement</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-slate-700">
            <p>
              Version 1 of this application stores every record — systems, assessments, risks, controls,
              policies, settings and the activity log — in your own browser using{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">localStorage</code>{" "}
              under the key{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">{STORAGE_KEY}</code>.
            </p>
            <p>
              Nothing is sent to a server, no account is required, and no analytics or third-party
              services are used. Data does not sync between browsers, devices or profiles, and clearing
              site data removes it permanently.
            </p>
            <p>
              Because the data stays in one browser, treat the JSON export as your backup. Do not record
              credentials, personal health information or other restricted data in free-text fields.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <CardTitle>Data management</CardTitle>
          </div>
          <CardDescription>
            Export a backup, restore from one, return to the demo dataset, or wipe everything.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-800">Export all data</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Downloads a JSON file containing every record. Keep it as your backup.
              </p>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={exportJson}>
                <Download aria-hidden="true" />
                Export JSON
              </Button>
            </div>

            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-800">Import data</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Replaces everything currently stored with the contents of a JSON export.
              </p>
              <Label htmlFor="import-json" className="sr-only">
                Choose a JSON export to import
              </Label>
              <Input
                id="import-json"
                type="file"
                accept="application/json,.json"
                className="mt-3 cursor-pointer text-xs file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                  e.target.value = "";
                }}
              />
              {importError ? (
                <p className="mt-2 text-xs font-medium text-red-700">{importError}</p>
              ) : null}
            </div>

            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-800">Reset to demo data</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Restores the five sample AI systems, risks, controls and policies.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setConfirm("reset")}
              >
                <RotateCcw aria-hidden="true" />
                Restore demo data
              </Button>
            </div>

            <div className="rounded-md border border-red-200 bg-red-50/40 p-4">
              <p className="text-sm font-medium text-red-900">Clear all data</p>
              <p className="mt-1 text-xs leading-relaxed text-red-800">
                Deletes every system, risk and activity entry from this browser. Controls and policies
                return to their catalogue defaults.
              </p>
              <Button
                variant="destructive"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setConfirm("clear")}
              >
                <Trash2 aria-hidden="true" />
                Clear all data
              </Button>
            </div>
          </div>

          <div className="mt-4 rounded-md bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <p>
              Current dataset: {data.systems.length} systems · {data.risks.length} risks ·{" "}
              {data.controls.length} controls · {data.policies.length} policies ·{" "}
              {data.activity.length} activity entries.
            </p>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirm === "clear"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Clear all data?"
        description="Every AI system, assessment, risk entry and activity record stored in this browser will be permanently deleted. Controls and policies reset to their defaults. Export a backup first if you may need this data again."
        confirmLabel="Delete everything"
        onConfirm={() => {
          clearAll();
          toast.success("All data cleared from this browser.");
        }}
      />

      <ConfirmDialog
        open={confirm === "reset"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Restore the demo dataset?"
        description="This replaces all current records with the built-in sample organization, including its systems, risks, controls and policies. Any work you have entered will be lost."
        confirmLabel="Restore demo data"
        onConfirm={() => {
          resetToDemo();
          setDraft(data.settings);
          toast.success("Demo dataset restored.");
        }}
      />

      <ConfirmDialog
        open={confirm === "import"}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            setPendingImport(null);
          }
        }}
        title="Replace all data with this import?"
        description={
          pendingImport
            ? `The file contains ${pendingImport.systems?.length ?? 0} systems and ${pendingImport.risks?.length ?? 0} risk entries. Importing replaces everything currently stored in this browser.`
            : ""
        }
        confirmLabel="Import and replace"
        onConfirm={() => {
          if (pendingImport) {
            replaceAll(pendingImport);
            setDraft(pendingImport.settings ?? data.settings);
            toast.success("Data imported successfully.");
          }
          setPendingImport(null);
        }}
      />
    </>
  );
}
