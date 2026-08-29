"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownUp,
  Copy,
  Download,
  Eye,
  FileUp,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  Table2,
  Archive,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { RiskBadge, StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { csvToSystems, SAMPLE_IMPORT_CSV, systemsToCSV } from "@/lib/csv";
import { uniqueValues } from "@/lib/analytics";
import {
  APPROVAL_STATUSES,
  AISystem,
  DATA_SENSITIVITIES,
  DEPLOYMENT_TYPES,
  RISK_LEVELS,
} from "@/lib/types";
import { cn, downloadFile, formatDate, isOverdue, todayISO } from "@/lib/utils";

type SortKey = "name" | "vendor" | "owner" | "department" | "risk" | "status" | "nextReviewDate";

const ALL = "__all__";
const RISK_ORDER: Record<string, number> = { Low: 1, Moderate: 2, High: 3, Critical: 4 };

function InventoryContent() {
  const params = useSearchParams();
  const toast = useToast();
  const { data, deleteSystem, duplicateSystem, retireSystem } = useStore();

  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState<string>(params.get("risk") ?? ALL);
  const [status, setStatus] = useState<string>(params.get("status") ?? ALL);
  const [deployment, setDeployment] = useState<string>(ALL);
  const [sensitivity, setSensitivity] = useState<string>(ALL);
  const [department, setDepartment] = useState<string>(ALL);
  const [vendor, setVendor] = useState<string>(ALL);
  const [dueFilter, setDueFilter] = useState<string>(params.get("due") ?? ALL);
  const [sortKey, setSortKey] = useState<SortKey>("risk");
  const [sortAsc, setSortAsc] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<AISystem | null>(null);
  const [pendingRetire, setPendingRetire] = useState<AISystem | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const departments = uniqueValues(data.systems, "department");
  const vendors = uniqueValues(data.systems, "vendor");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = data.systems.filter((s) => {
      if (term) {
        const haystack = [s.name, s.vendor, s.owner, s.department, s.purpose, s.notes]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (risk !== ALL && s.residualLevel !== risk) return false;
      if (status !== ALL && s.approvalStatus !== status) return false;
      if (deployment !== ALL && s.deploymentType !== deployment) return false;
      if (sensitivity !== ALL && s.dataSensitivity !== sensitivity) return false;
      if (department !== ALL && s.department !== department) return false;
      if (vendor !== ALL && s.vendor !== vendor) return false;
      if (dueFilter === "overdue" && !isOverdue(s.nextReviewDate)) return false;
      if (dueFilter === "30days") {
        const due = new Date(s.nextReviewDate + "T00:00:00").getTime();
        const now = Date.now();
        if (!(due >= now && due - now <= 30 * 86_400_000)) return false;
      }
      return true;
    });

    const sorted = [...rows].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "risk":
          cmp = (RISK_ORDER[a.residualLevel] ?? 0) - (RISK_ORDER[b.residualLevel] ?? 0);
          if (cmp === 0) cmp = a.residualScore - b.residualScore;
          break;
        case "status":
          cmp = a.approvalStatus.localeCompare(b.approvalStatus);
          break;
        case "nextReviewDate":
          cmp = (a.nextReviewDate || "9999").localeCompare(b.nextReviewDate || "9999");
          break;
        default:
          cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      }
      return sortAsc ? cmp : -cmp;
    });
    return sorted;
  }, [data.systems, search, risk, status, deployment, sensitivity, department, vendor, dueFilter, sortKey, sortAsc]);

  const activeFilterCount = [risk, status, deployment, sensitivity, department, vendor, dueFilter].filter(
    (v) => v !== ALL,
  ).length;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setRisk(ALL);
    setStatus(ALL);
    setDeployment(ALL);
    setSensitivity(ALL);
    setDepartment(ALL);
    setVendor(ALL);
    setDueFilter(ALL);
  };

  const handleExport = () => {
    downloadFile(`ai-inventory-${todayISO()}.csv`, systemsToCSV(filtered), "text/csv;charset=utf-8");
    toast.success(`Exported ${filtered.length} inventory ${filtered.length === 1 ? "record" : "records"} as CSV.`);
  };

  const { addSystem } = useStore();

  const handleImport = () => {
    setImportErrors([]);
    const result = csvToSystems(importText, data.settings.thresholds);
    if (result.imported === 0) {
      setImportErrors(result.errors.length ? result.errors : ["No rows could be imported."]);
      return;
    }
    result.systems.forEach((s) => addSystem(s));
    setImportOpen(false);
    setImportText("");
    toast.success(
      `Imported ${result.imported} ${result.imported === 1 ? "record" : "records"}${
        result.skipped ? `, skipped ${result.skipped}` : ""
      }. Complete an assessment for each to score risk.`,
    );
  };

  const SortHeader = ({ label, keyName }: { label: string; keyName: SortKey }) => (
    <th scope="col">
      <button
        type="button"
        onClick={() => toggleSort(keyName)}
        className="inline-flex items-center gap-1 rounded text-xs font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Sort by ${label}`}
      >
        {label}
        <ArrowDownUp
          className={cn("h-3 w-3", sortKey === keyName ? "text-blue-700" : "text-slate-400")}
          aria-hidden="true"
        />
      </button>
    </th>
  );

  return (
    <>
      <PageHeader
        title="AI systems inventory"
        description="Every AI tool, assistant and automation used for business work, with its owner, classification, risk level and review schedule."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileUp aria-hidden="true" />
              Import CSV
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={filtered.length === 0}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            <Button asChild>
              <Link href="/assessment">
                <Plus aria-hidden="true" />
                Add AI use case
              </Link>
            </Button>
          </>
        }
      />

      <Card className="mb-5">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, vendor, owner, department or purpose"
                  aria-label="Search the AI inventory"
                  className="pl-9"
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span className="tabular-nums">
                  {filtered.length} of {data.systems.length}
                </span>
                {activeFilterCount > 0 ? (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              <FilterSelect label="Risk level" value={risk} onChange={setRisk} options={[...RISK_LEVELS]} />
              <FilterSelect label="Status" value={status} onChange={setStatus} options={[...APPROVAL_STATUSES]} />
              <FilterSelect
                label="Deployment"
                value={deployment}
                onChange={setDeployment}
                options={[...DEPLOYMENT_TYPES]}
              />
              <FilterSelect
                label="Sensitivity"
                value={sensitivity}
                onChange={setSensitivity}
                options={[...DATA_SENSITIVITIES]}
              />
              <FilterSelect label="Department" value={department} onChange={setDepartment} options={departments} />
              <FilterSelect label="Vendor" value={vendor} onChange={setVendor} options={vendors} />
              <FilterSelect
                label="Review due"
                value={dueFilter}
                onChange={setDueFilter}
                options={["overdue", "30days"]}
                labels={{ overdue: "Overdue", "30days": "Next 30 days" }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Table2 className="h-6 w-6" />}
          title={data.systems.length === 0 ? "The inventory is empty" : "No systems match these filters"}
          description={
            data.systems.length === 0
              ? "Start an assessment to register your first AI use case, or import records from a CSV file."
              : "Adjust or clear the filters to see more records."
          }
          action={
            data.systems.length === 0 ? (
              <Button asChild size="sm">
                <Link href="/assessment">Start an assessment</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="gov-table min-w-[1240px]">
              <caption className="sr-only">
                AI systems inventory, sortable by column and filtered by the controls above.
              </caption>
              <thead>
                <tr>
                  <SortHeader label="System" keyName="name" />
                  <SortHeader label="Vendor" keyName="vendor" />
                  <SortHeader label="Owner" keyName="owner" />
                  <SortHeader label="Department" keyName="department" />
                  <th scope="col">Deployment</th>
                  <th scope="col">Sensitivity</th>
                  <SortHeader label="Residual risk" keyName="risk" />
                  <SortHeader label="Status" keyName="status" />
                  <th scope="col">Last review</th>
                  <SortHeader label="Next review" keyName="nextReviewDate" />
                  <th scope="col">
                    <span className="sr-only">Actions</span>Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((system) => (
                  <tr key={system.id}>
                    <td className="w-[17rem] min-w-[17rem]">
                      <Link
                        href={`/inventory/${system.id}`}
                        className="font-medium text-slate-900 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {system.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{system.purpose}</p>
                    </td>
                    <td className="w-[10rem] min-w-[10rem] whitespace-normal text-xs">{system.vendor}</td>
                    <td className="whitespace-nowrap text-xs">{system.owner}</td>
                    <td className="whitespace-nowrap text-xs">{system.department}</td>
                    <td className="whitespace-nowrap text-xs">{system.deploymentType}</td>
                    <td className="whitespace-nowrap text-xs">{system.dataSensitivity}</td>
                    <td>
                      <RiskBadge level={system.residualLevel} score={system.residualScore} />
                    </td>
                    <td>
                      <StatusBadge status={system.approvalStatus} />
                    </td>
                    <td className="whitespace-nowrap text-xs">{formatDate(system.lastReviewDate)}</td>
                    <td className="whitespace-nowrap text-xs">
                      <span className={cn(isOverdue(system.nextReviewDate) && system.approvalStatus !== "Retired" && "font-semibold text-red-700")}>
                        {formatDate(system.nextReviewDate)}
                      </span>
                      {isOverdue(system.nextReviewDate) && system.approvalStatus !== "Retired" ? (
                        <span className="block text-[11px] font-medium text-red-700">Overdue</span>
                      ) : null}
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <Button asChild variant="ghost" size="icon" title="View details">
                          <Link href={`/inventory/${system.id}`} aria-label={`View ${system.name}`}>
                            <Eye />
                          </Link>
                        </Button>
                        <Button asChild variant="ghost" size="icon" title="Edit assessment">
                          <Link href={`/assessment?id=${system.id}`} aria-label={`Edit ${system.name}`}>
                            <Pencil />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Duplicate"
                          aria-label={`Duplicate ${system.name}`}
                          onClick={() => {
                            const copy = duplicateSystem(system.id);
                            if (copy) toast.success(`Created "${copy.name}" as a draft record.`);
                          }}
                        >
                          <Copy />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Retire"
                          aria-label={`Retire ${system.name}`}
                          disabled={system.approvalStatus === "Retired"}
                          onClick={() => setPendingRetire(system)}
                        >
                          <Archive />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete"
                          aria-label={`Delete ${system.name}`}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setPendingDelete(system)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete "${pendingDelete?.name ?? ""}"?`}
        description="This permanently removes the inventory record and its assessment from this browser. Linked risk register entries are kept but lose their system link. This cannot be undone."
        confirmLabel="Delete record"
        onConfirm={() => {
          if (pendingDelete) {
            deleteSystem(pendingDelete.id);
            toast.success(`Deleted "${pendingDelete.name}".`);
            setPendingDelete(null);
          }
        }}
      />

      <ConfirmDialog
        open={pendingRetire !== null}
        onOpenChange={(open) => !open && setPendingRetire(null)}
        title={`Retire "${pendingRetire?.name ?? ""}"?`}
        description="Retiring keeps the record and its history but removes it from active governance metrics and review scheduling. You can change the status again later from the assessment wizard."
        confirmLabel="Retire system"
        destructive={false}
        onConfirm={() => {
          if (pendingRetire) {
            retireSystem(pendingRetire.id);
            toast.success(`"${pendingRetire.name}" is now retired.`);
            setPendingRetire(null);
          }
        }}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import inventory from CSV</DialogTitle>
            <DialogDescription>
              Paste CSV rows or choose a file. Required column: <code className="font-mono">Name</code>.
              Optional columns: Vendor, Owner, Department, Purpose, Deployment Type, Data Sensitivity,
              Approval Status, Approver, Decision Date, Last Review Date, Next Review Date, Intended
              Users, People Affected, Notes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadFile("ai-inventory-sample.csv", SAMPLE_IMPORT_CSV, "text/csv;charset=utf-8")
                }
              >
                <Download aria-hidden="true" />
                Download sample CSV
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setImportText(SAMPLE_IMPORT_CSV)}>
                Fill with sample rows
              </Button>
            </div>

            <div>
              <Label htmlFor="csv-file">Choose a CSV file</Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv,text/csv"
                className="mt-1.5 cursor-pointer file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setImportText(await file.text());
                  setImportErrors([]);
                }}
              />
            </div>

            <div>
              <Label htmlFor="csv-text">Or paste CSV content</Label>
              <textarea
                id="csv-text"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={8}
                spellCheck={false}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white p-3 font-mono text-xs shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder='"Name","Vendor","Owner",...'
              />
            </div>

            {importErrors.length > 0 ? (
              <ul className="rounded-md border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                {importErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            ) : null}

            <p className="rounded-md bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              Imported records are created with neutral 2-of-5 category ratings and no data or impact
              answers, so their scores are provisional. Run each one through the assessment wizard to
              produce a meaningful risk score.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={!importText.trim()}>
              Import records
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  labels,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  labels?: Record<string, string>;
}) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div>
      <Label htmlFor={id} className="text-xs text-slate-600">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="mt-1" aria-label={`Filter by ${label}`}>
          <SelectValue placeholder={`All ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {labels?.[option] ?? option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading inventory…</p>}>
      <InventoryContent />
    </Suspense>
  );
}
