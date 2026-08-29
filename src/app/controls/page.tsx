"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, ListChecks, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { InfoTip } from "@/components/shared/info-tip";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { computeMetrics } from "@/lib/analytics";
import { CONTROL_CATEGORIES, CONTROL_STATUSES, ControlStatus } from "@/lib/types";
import { downloadFile, toCSV, todayISO } from "@/lib/utils";

const ALL = "__all__";

export default function ControlsPage() {
  const toast = useToast();
  const { data, updateControl } = useStore();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [expanded, setExpanded] = useState<string | null>(null);

  const metrics = computeMetrics(data);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.controls.filter((c) => {
      if (category !== ALL && c.category !== category) return false;
      if (status !== ALL && c.status !== status) return false;
      if (term) {
        const haystack = [c.id, c.name, c.description, c.applicability, c.owner].join(" ").toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [data.controls, search, category, status]);

  const grouped = useMemo(() => {
    return CONTROL_CATEGORIES.map((cat) => ({
      category: cat,
      controls: filtered.filter((c) => c.category === cat),
    })).filter((g) => g.controls.length > 0);
  }, [filtered]);

  const linkedSystems = (controlId: string) =>
    data.systems.filter((s) => s.linkedControlIds.includes(controlId));
  const linkedRisks = (controlId: string) =>
    data.risks.filter((r) => r.linkedControlIds.includes(controlId));

  const exportControls = () => {
    const csv = toCSV(
      ["Control ID", "Name", "Category", "Description", "Applicability", "Status", "Owner", "Evidence Notes", "Linked Systems", "Linked Risks"],
      data.controls.map((c) => [
        c.id,
        c.name,
        c.category,
        c.description,
        c.applicability,
        c.status,
        c.owner,
        c.evidenceNotes,
        linkedSystems(c.id).map((s) => s.name).join("; "),
        linkedRisks(c.id).map((r) => r.riskId).join("; "),
      ]),
    );
    downloadFile(`ai-controls-${todayISO()}.csv`, csv, "text/csv;charset=utf-8");
    toast.success(`Exported ${data.controls.length} controls as CSV.`);
  };

  return (
    <>
      <PageHeader
        title="Controls library"
        description="A reusable catalogue of practical AI controls. Set an implementation status, record evidence, and see which systems and risks each control supports."
        actions={
          <Button variant="outline" onClick={exportControls}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <Card className="mb-5">
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <Label htmlFor="c-search" className="text-xs text-slate-600">
                Search
              </Label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="c-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search controls by name, ID or description"
                  className="pl-9"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="c-category" className="text-xs text-slate-600">
                Category
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="c-category" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All categories</SelectItem>
                  {CONTROL_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="c-status" className="text-xs text-slate-600">
                Status
              </Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="c-status" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {CONTROL_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Implementation progress
              </p>
              <p className="text-xs text-slate-600">
                Showing {filtered.length} of {data.controls.length} controls
              </p>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Progress value={metrics.controlProgress.percent} className="h-2.5" />
              <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">
                {metrics.controlProgress.percent}%
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {metrics.controlProgress.implemented} implemented · {metrics.controlProgress.partial} partial ·{" "}
              {metrics.controlProgress.planned} planned · {metrics.controlProgress.notImplemented} not
              implemented · {metrics.controlProgress.notApplicable} not applicable
            </p>
          </div>
        </CardContent>
      </Card>

      {grouped.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-6 w-6" />}
          title="No controls match these filters"
          description="Adjust the search or filters to see more of the catalogue."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory(ALL);
                setStatus(ALL);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.category} aria-labelledby={`group-${group.category.replace(/\W+/g, "")}`}>
              <div className="mb-3 flex items-center gap-2">
                <h2
                  id={`group-${group.category.replace(/\W+/g, "")}`}
                  className="text-sm font-semibold uppercase tracking-wide text-slate-700"
                >
                  {group.category}
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {group.controls.length}
                </span>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                {group.controls.map((control) => {
                  const systems = linkedSystems(control.id);
                  const risks = linkedRisks(control.id);
                  const isOpen = expanded === control.id;
                  return (
                    <Card key={control.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <CardTitle className="text-sm">
                              <span className="font-mono text-xs text-slate-500">{control.id}</span>{" "}
                              {control.name}
                            </CardTitle>
                            <CardDescription className="mt-1.5 text-xs leading-relaxed">
                              {control.description}
                            </CardDescription>
                          </div>
                          <StatusBadge status={control.status} />
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3 pt-0">
                        <p className="text-xs text-slate-500">
                          <span className="font-medium text-slate-600">Applies to:</span>{" "}
                          {control.applicability}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {systems.map((s) => (
                            <Link
                              key={s.id}
                              href={`/inventory/${s.id}`}
                              className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] text-blue-800 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {s.name}
                            </Link>
                          ))}
                          {risks.map((r) => (
                            <span
                              key={r.id}
                              className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                            >
                              {r.riskId}
                            </span>
                          ))}
                          {systems.length === 0 && risks.length === 0 ? (
                            <span className="text-[11px] text-slate-400">No linked systems or risks</span>
                          ) : null}
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <Label htmlFor={`status-${control.id}`} className="text-xs text-slate-600">
                              Implementation status
                            </Label>
                            <Select
                              value={control.status}
                              onValueChange={(v) => {
                                updateControl({ ...control, status: v as ControlStatus });
                                toast.success(`${control.id} set to ${v}.`);
                              }}
                            >
                              <SelectTrigger id={`status-${control.id}`} className="mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CONTROL_STATUSES.map((s) => (
                                  <SelectItem key={s} value={s}>
                                    {s}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setExpanded(isOpen ? null : control.id)}
                            aria-expanded={isOpen}
                          >
                            {isOpen ? "Close" : "Evidence"}
                          </Button>
                        </div>

                        {isOpen ? (
                          <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                            <div>
                              <Label htmlFor={`owner-${control.id}`} className="text-xs">
                                Control owner
                              </Label>
                              <Input
                                id={`owner-${control.id}`}
                                className="mt-1 bg-white"
                                value={control.owner}
                                onChange={(e) => updateControl({ ...control, owner: e.target.value })}
                              />
                            </div>
                            <div>
                              <Label htmlFor={`evidence-${control.id}`} className="text-xs">
                                Evidence notes
                              </Label>
                              <Textarea
                                id={`evidence-${control.id}`}
                                rows={3}
                                className="mt-1 bg-white"
                                value={control.evidenceNotes}
                                onChange={(e) =>
                                  updateControl({ ...control, evidenceNotes: e.target.value })
                                }
                                placeholder="Where is the supporting evidence held, and when was it last checked?"
                              />
                            </div>
                            <p className="text-[11px] text-slate-500">Changes save automatically.</p>
                          </div>
                        ) : control.evidenceNotes ? (
                          <p className="text-xs italic text-slate-500">{control.evidenceNotes}</p>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="mt-6 flex items-start gap-2 rounded-md bg-slate-100 p-3 text-xs leading-relaxed text-slate-600">
        <span className="mt-0.5">
          <InfoTip term="Control" />
        </span>
        These controls are practical starting points for small and midsize businesses. They are not a
        certification checklist and are not mapped to any specific standard&apos;s control identifiers.
      </p>
    </>
  );
}
