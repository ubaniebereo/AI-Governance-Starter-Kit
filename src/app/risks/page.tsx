"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, Download, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { RiskBadge, StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InfoTip } from "@/components/shared/info-tip";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { buildHeatmap } from "@/lib/analytics";
import { matrixScore, scoreToLevel } from "@/lib/scoring";
import { risksToCSV } from "@/lib/csv";
import {
  REGISTER_STATUSES,
  RISK_CATEGORIES,
  RegisterStatus,
  RiskCategory,
  RiskEntry,
  TREATMENTS,
  Treatment,
} from "@/lib/types";
import { cn, downloadFile, formatDate, isOverdue, nowISO, riskSolid, todayISO, uid } from "@/lib/utils";

const ALL = "__all__";
const NONE = "__none__";

type SortKey = "riskId" | "severity" | "status" | "owner" | "dueDate";

function blankRisk(riskId: string): RiskEntry {
  return {
    id: uid("risk"),
    riskId,
    systemId: null,
    category: "Privacy and data protection",
    description: "",
    inherentLikelihood: 3,
    inherentImpact: 3,
    residualLikelihood: 3,
    residualImpact: 3,
    treatment: "Mitigate",
    owner: "",
    dueDate: "",
    status: "Open",
    notes: "",
    linkedControlIds: [],
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
}

function RisksContent() {
  const params = useSearchParams();
  const toast = useToast();
  const { data, addRisk, updateRisk, deleteRisk, nextRiskId } = useStore();

  const [status, setStatus] = useState<string>(params.get("status") ?? ALL);
  const [severity, setSeverity] = useState<string>(ALL);
  const [owner, setOwner] = useState<string>(ALL);
  const [systemFilter, setSystemFilter] = useState<string>(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("severity");
  const [sortAsc, setSortAsc] = useState(false);
  const [editing, setEditing] = useState<RiskEntry | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<RiskEntry | null>(null);

  const thresholds = data.settings.thresholds;
  const systemName = (id: string | null) =>
    id ? (data.systems.find((s) => s.id === id)?.name ?? "Unknown system") : "Organization-wide";

  const owners = Array.from(new Set(data.risks.map((r) => r.owner).filter(Boolean))).sort();

  const filtered = useMemo(() => {
    const rows = data.risks.filter((r) => {
      if (status !== ALL && r.status !== status) return false;
      if (owner !== ALL && r.owner !== owner) return false;
      if (systemFilter !== ALL) {
        if (systemFilter === NONE ? r.systemId !== null : r.systemId !== systemFilter) return false;
      }
      if (severity !== ALL) {
        const level = scoreToLevel(matrixScore(r.residualLikelihood, r.residualImpact), thresholds);
        if (level !== severity) return false;
      }
      return true;
    });

    const order: Record<string, number> = { Low: 1, Moderate: 2, High: 3, Critical: 4 };
    return [...rows].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "severity":
          cmp =
            order[scoreToLevel(matrixScore(a.residualLikelihood, a.residualImpact), thresholds)] -
            order[scoreToLevel(matrixScore(b.residualLikelihood, b.residualImpact), thresholds)];
          break;
        case "dueDate":
          cmp = (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "owner":
          cmp = a.owner.localeCompare(b.owner);
          break;
        default:
          cmp = a.riskId.localeCompare(b.riskId);
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [data.risks, status, owner, systemFilter, severity, sortKey, sortAsc, thresholds]);

  const heatmap = useMemo(
    () => buildHeatmap(data.risks.filter((r) => r.status !== "Closed")),
    [data.risks],
  );

  const openEditor = (risk: RiskEntry | null) => {
    setFormError("");
    if (risk) {
      setEditing({ ...risk });
      setIsNew(false);
    } else {
      setEditing(blankRisk(nextRiskId()));
      setIsNew(true);
    }
  };

  const saveRisk = () => {
    if (!editing) return;
    if (!editing.description.trim()) {
      setFormError("A risk description is required.");
      return;
    }
    if (isNew) {
      addRisk(editing);
      toast.success(`Risk ${editing.riskId} added to the register.`);
    } else {
      updateRisk(editing);
      toast.success(`Risk ${editing.riskId} updated.`);
    }
    setEditing(null);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const SortHeader = ({ label, keyName }: { label: string; keyName: SortKey }) => (
    <th scope="col">
      <button
        type="button"
        onClick={() => toggleSort(keyName)}
        className="inline-flex items-center gap-1 rounded text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {label}
        <ArrowDownUp
          className={cn("h-3 w-3", sortKey === keyName ? "text-blue-700" : "text-slate-400")}
          aria-hidden="true"
        />
      </button>
    </th>
  );

  const maxCell = Math.max(1, ...heatmap.map((c) => c.risks.length));

  return (
    <>
      <PageHeader
        title="Risk register"
        description="Identified AI risks with inherent and residual ratings, treatment decisions, owners and due dates."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadFile(
                  `ai-risk-register-${todayISO()}.csv`,
                  risksToCSV(filtered, systemName),
                  "text/csv;charset=utf-8",
                );
                toast.success(`Exported ${filtered.length} risk ${filtered.length === 1 ? "entry" : "entries"}.`);
              }}
              disabled={filtered.length === 0}
            >
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            <Button onClick={() => openEditor(null)}>
              <Plus aria-hidden="true" />
              Add risk
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card className="self-start lg:col-span-2">
          <CardContent className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="f-status" className="text-xs text-slate-600">
                  Status
                </Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="f-status" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All statuses</SelectItem>
                    {REGISTER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="f-sev" className="text-xs text-slate-600">
                  Severity
                </Label>
                <Select value={severity} onValueChange={setSeverity}>
                  <SelectTrigger id="f-sev" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All severities</SelectItem>
                    {["Low", "Moderate", "High", "Critical"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="f-owner" className="text-xs text-slate-600">
                  Owner
                </Label>
                <Select value={owner} onValueChange={setOwner}>
                  <SelectTrigger id="f-owner" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All owners</SelectItem>
                    {owners.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="f-system" className="text-xs text-slate-600">
                  AI system
                </Label>
                <Select value={systemFilter} onValueChange={setSystemFilter}>
                  <SelectTrigger id="f-system" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All systems</SelectItem>
                    <SelectItem value={NONE}>Organization-wide</SelectItem>
                    {data.systems.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Showing {filtered.length} of {data.risks.length} entries.{" "}
              {filtered.filter((r) => isOverdue(r.dueDate) && r.status !== "Closed").length} overdue.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CardTitle>Risk heatmap</CardTitle>
              <InfoTip text="Residual likelihood (vertical) against residual impact (horizontal) for every risk that is not closed. Numbers show how many risks sit in each cell." />
            </div>
            <CardDescription className="text-xs">Residual likelihood × impact</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <div
                className="flex shrink-0 items-center justify-center text-[10px] font-medium uppercase tracking-wide text-slate-500"
                style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
              >
                Likelihood
              </div>
              <div className="min-w-0 flex-1">
                <div className="grid grid-cols-5 gap-1">
                  {heatmap.map((cell) => {
                    const level = scoreToLevel(matrixScore(cell.likelihood, cell.impact), thresholds);
                    const count = cell.risks.length;
                    return (
                      <div
                        key={`${cell.likelihood}-${cell.impact}`}
                        title={`Likelihood ${cell.likelihood}, impact ${cell.impact}: ${count} ${count === 1 ? "risk" : "risks"} (${level})`}
                        className={cn(
                          "flex aspect-square items-center justify-center rounded text-xs font-semibold text-white",
                          riskSolid[level],
                          count === 0 && "opacity-25",
                        )}
                      >
                        {count > 0 ? count : ""}
                        <span className="sr-only">
                          Likelihood {cell.likelihood}, impact {cell.impact}: {count} risks, {level}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 grid grid-cols-5 gap-1 text-center text-[10px] text-slate-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n}>{n}</span>
                  ))}
                </div>
                <p className="mt-1 text-center text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Impact
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {data.risks.filter((r) => r.status !== "Closed").length} open entries plotted.
              {maxCell > 1 ? ` Busiest cell holds ${maxCell} risks.` : ""}
            </p>
          </CardContent>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title={data.risks.length === 0 ? "The risk register is empty" : "No risks match these filters"}
          description={
            data.risks.length === 0
              ? "Add a risk entry to start tracking treatment decisions, owners and due dates."
              : "Adjust the filters above to see more entries."
          }
          action={
            <Button size="sm" onClick={() => (data.risks.length === 0 ? openEditor(null) : setStatus(ALL))}>
              {data.risks.length === 0 ? "Add the first risk" : "Clear status filter"}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="gov-table min-w-[1400px]">
              <caption className="sr-only">AI risk register</caption>
              <thead>
                <tr>
                  <SortHeader label="Risk ID" keyName="riskId" />
                  <th scope="col">AI system</th>
                  <th scope="col">Category</th>
                  <th scope="col">Description</th>
                  <th scope="col">Inherent L×I</th>
                  <th scope="col">Residual L×I</th>
                  <SortHeader label="Severity" keyName="severity" />
                  <th scope="col">Treatment</th>
                  <SortHeader label="Owner" keyName="owner" />
                  <SortHeader label="Due" keyName="dueDate" />
                  <SortHeader label="Status" keyName="status" />
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((risk) => {
                  const inherent = matrixScore(risk.inherentLikelihood, risk.inherentImpact);
                  const residual = matrixScore(risk.residualLikelihood, risk.residualImpact);
                  const level = scoreToLevel(residual, thresholds);
                  const late = isOverdue(risk.dueDate) && risk.status !== "Closed";
                  return (
                    <tr key={risk.id} className={cn(late && "bg-red-50/40")}>
                      <td className="whitespace-nowrap font-mono text-xs">{risk.riskId}</td>
                      <td className="w-[10rem] min-w-[10rem] text-xs">{systemName(risk.systemId)}</td>
                      <td className="w-[10rem] min-w-[10rem] text-xs">{risk.category}</td>
                      <td className="w-[24rem] min-w-[24rem] text-xs">
                        <p className="line-clamp-3">{risk.description}</p>
                        {risk.notes ? (
                          <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{risk.notes}</p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums">
                        {risk.inherentLikelihood}×{risk.inherentImpact} = {inherent}
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums">
                        {risk.residualLikelihood}×{risk.residualImpact} = {residual}
                      </td>
                      <td>
                        <RiskBadge level={level} score={residual} />
                      </td>
                      <td className="whitespace-nowrap text-xs">{risk.treatment}</td>
                      <td className="whitespace-nowrap text-xs">{risk.owner || "—"}</td>
                      <td className="whitespace-nowrap text-xs">
                        <span className={cn(late && "font-semibold text-red-700")}>
                          {formatDate(risk.dueDate)}
                        </span>
                        {late ? <span className="block text-[11px] font-medium text-red-700">Overdue</span> : null}
                      </td>
                      <td>
                        <StatusBadge status={risk.status} />
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${risk.riskId}`}
                            onClick={() => openEditor(risk)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${risk.riskId}`}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => setPendingDelete(risk)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add risk" : `Edit ${editing?.riskId}`}</DialogTitle>
            <DialogDescription>
              Rate likelihood and impact from 1 to 5. Severity is calculated as likelihood × impact, scaled
              to the same 0–100 range as the system risk score.
            </DialogDescription>
          </DialogHeader>

          {editing ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="r-id">Risk ID</Label>
                  <Input
                    id="r-id"
                    className="mt-1.5"
                    value={editing.riskId}
                    onChange={(e) => setEditing({ ...editing, riskId: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="r-system">Related AI system</Label>
                  <Select
                    value={editing.systemId ?? NONE}
                    onValueChange={(v) => setEditing({ ...editing, systemId: v === NONE ? null : v })}
                  >
                    <SelectTrigger id="r-system" className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Organization-wide</SelectItem>
                      {data.systems.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="r-category">Risk category</Label>
                <Select
                  value={editing.category}
                  onValueChange={(v) => setEditing({ ...editing, category: v as RiskCategory })}
                >
                  <SelectTrigger id="r-category" className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RISK_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="r-desc">
                  Description <span className="text-red-600">*</span>
                </Label>
                <Textarea
                  id="r-desc"
                  rows={3}
                  className="mt-1.5"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  aria-invalid={Boolean(formError)}
                />
                {formError ? <p className="mt-1 text-xs font-medium text-red-700">{formError}</p> : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <fieldset className="rounded-md border border-slate-200 p-3">
                  <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Inherent
                  </legend>
                  <NumberSelect
                    id="r-il"
                    label="Likelihood"
                    value={editing.inherentLikelihood}
                    onChange={(v) => setEditing({ ...editing, inherentLikelihood: v })}
                  />
                  <NumberSelect
                    id="r-ii"
                    label="Impact"
                    value={editing.inherentImpact}
                    onChange={(v) => setEditing({ ...editing, inherentImpact: v })}
                  />
                  <p className="mt-2 text-xs text-slate-600">
                    Score {matrixScore(editing.inherentLikelihood, editing.inherentImpact)} ·{" "}
                    {scoreToLevel(matrixScore(editing.inherentLikelihood, editing.inherentImpact), thresholds)}
                  </p>
                </fieldset>

                <fieldset className="rounded-md border border-slate-200 p-3">
                  <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Residual
                  </legend>
                  <NumberSelect
                    id="r-rl"
                    label="Likelihood"
                    value={editing.residualLikelihood}
                    onChange={(v) => setEditing({ ...editing, residualLikelihood: v })}
                  />
                  <NumberSelect
                    id="r-ri"
                    label="Impact"
                    value={editing.residualImpact}
                    onChange={(v) => setEditing({ ...editing, residualImpact: v })}
                  />
                  <p className="mt-2 text-xs text-slate-600">
                    Score {matrixScore(editing.residualLikelihood, editing.residualImpact)} ·{" "}
                    {scoreToLevel(matrixScore(editing.residualLikelihood, editing.residualImpact), thresholds)}
                  </p>
                </fieldset>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="r-treatment">Treatment</Label>
                  <Select
                    value={editing.treatment}
                    onValueChange={(v) => setEditing({ ...editing, treatment: v as Treatment })}
                  >
                    <SelectTrigger id="r-treatment" className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TREATMENTS.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="r-status2">Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) => setEditing({ ...editing, status: v as RegisterStatus })}
                  >
                    <SelectTrigger id="r-status2" className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REGISTER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="r-owner2">Control owner</Label>
                  <Input
                    id="r-owner2"
                    className="mt-1.5"
                    value={editing.owner}
                    onChange={(e) => setEditing({ ...editing, owner: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="r-due">Due date</Label>
                  <Input
                    id="r-due"
                    type="date"
                    className="mt-1.5"
                    value={editing.dueDate}
                    onChange={(e) => setEditing({ ...editing, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="r-notes">Notes / evidence</Label>
                <Textarea
                  id="r-notes"
                  rows={3}
                  className="mt-1.5"
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={saveRisk}>{isNew ? "Add risk" : "Save changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete ${pendingDelete?.riskId ?? "risk"}?`}
        description="This permanently removes the risk entry from the register in this browser. This cannot be undone."
        confirmLabel="Delete risk"
        onConfirm={() => {
          if (pendingDelete) {
            deleteRisk(pendingDelete.id);
            toast.success(`Deleted ${pendingDelete.riskId}.`);
            setPendingDelete(null);
          }
        }}
      />
    </>
  );
}

function NumberSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mt-2 flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-xs font-normal">
        {label}
      </Label>
      <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger id={id} className="h-8 w-20">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[1, 2, 3, 4, 5].map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function RisksPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading risk register…</p>}>
      <RisksContent />
    </Suspense>
  );
}
