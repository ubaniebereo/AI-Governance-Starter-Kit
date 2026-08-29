"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Pencil, Printer, RotateCcw, Save, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DisclaimerBanner } from "@/components/layout/disclaimer";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useToast } from "@/components/shared/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { renderMarkdown } from "@/lib/markdown";
import { POLICY_DISCLAIMER, SEED_POLICIES } from "@/lib/seed-policies";
import { cn, formatDateTime } from "@/lib/utils";

export default function PoliciesPage() {
  const toast = useToast();
  const { data, updatePolicy, updateSettings } = useStore();
  const [selectedId, setSelectedId] = useState(data.policies[0]?.id ?? "POL-01");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [pendingReset, setPendingReset] = useState(false);
  const [copied, setCopied] = useState(false);

  const policy = data.policies.find((p) => p.id === selectedId) ?? data.policies[0];

  const resolved = useMemo(() => {
    if (!policy) return "";
    return policy.content.replace(/\{\{ORG\}\}/g, data.settings.organizationName || "Your Organization");
  }, [policy, data.settings.organizationName]);

  if (!policy) {
    return (
      <PageHeader title="Policies" description="No policy templates are available in this browser." />
    );
  }

  const startEditing = () => {
    setDraft(policy.content);
    setEditing(true);
  };

  const saveEdits = () => {
    updatePolicy({ ...policy, content: draft, isCustomized: true });
    setEditing(false);
    toast.success(`Saved "${policy.title}".`);
  };

  const resetPolicy = () => {
    const original = SEED_POLICIES.find((p) => p.id === policy.id);
    if (!original) return;
    updatePolicy({ ...policy, content: original.content, isCustomized: false });
    setEditing(false);
    toast.success(`"${policy.title}" reset to the default template.`);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(`${resolved}\n\n---\n${POLICY_DISCLAIMER}`);
      setCopied(true);
      toast.success("Policy text copied to the clipboard.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("The browser blocked clipboard access. Select the text and copy it manually.");
    }
  };

  return (
    <>
      <PageHeader
        title="Policy templates"
        description="Editable starting points for the documents that surround AI use. Edits are stored in this browser only."
        actions={
          <>
            <Button variant="outline" onClick={copyToClipboard}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Copied" : "Copy text"}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              Print
            </Button>
            {editing ? (
              <>
                <Button variant="outline" onClick={() => setEditing(false)}>
                  <X aria-hidden="true" />
                  Cancel
                </Button>
                <Button onClick={saveEdits}>
                  <Save aria-hidden="true" />
                  Save
                </Button>
              </>
            ) : (
              <Button onClick={startEditing}>
                <Pencil aria-hidden="true" />
                Edit
              </Button>
            )}
          </>
        }
      />

      <DisclaimerBanner className="mb-6" />

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-4 print:hidden lg:col-span-1">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Templates</CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              <nav aria-label="Policy templates">
                <ul className="space-y-1">
                  {data.policies.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(p.id);
                          setEditing(false);
                        }}
                        aria-current={p.id === selectedId ? "true" : undefined}
                        className={cn(
                          "w-full rounded-md px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          p.id === selectedId
                            ? "bg-blue-50 text-blue-900"
                            : "text-slate-700 hover:bg-slate-50",
                        )}
                      >
                        <span className="block font-medium">{p.title}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-slate-500">{p.summary}</span>
                        {p.isCustomized ? (
                          <Badge variant="info" className="mt-1.5">
                            Edited
                          </Badge>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Document details</CardTitle>
              <CardDescription className="text-xs">
                These values appear wherever the template refers to your organization.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="org-name" className="text-xs">
                  Organization name
                </Label>
                <Input
                  id="org-name"
                  className="mt-1"
                  value={data.settings.organizationName}
                  onChange={(e) =>
                    updateSettings({ ...data.settings, organizationName: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="policy-owner" className="text-xs">
                  Policy owner
                </Label>
                <Input
                  id="policy-owner"
                  className="mt-1"
                  value={policy.owner || data.settings.policyOwner}
                  onChange={(e) => updatePolicy({ ...policy, owner: e.target.value })}
                  placeholder="Name and role"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setPendingReset(true)}
                disabled={!policy.isCustomized}
              >
                <RotateCcw aria-hidden="true" />
                Reset to default template
              </Button>
              <p className="text-[11px] text-slate-500">
                Last updated {formatDateTime(policy.lastUpdated)}.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card className="print-break">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{policy.title}</CardTitle>
                  <CardDescription className="mt-1">{policy.summary}</CardDescription>
                </div>
                <Badge className="border-amber-300 bg-amber-50 text-amber-900">Template</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {editing ? (
                <div>
                  <Label htmlFor="policy-editor" className="text-xs">
                    Markdown content — headings, lists, tables and <code>**bold**</code> are supported.{" "}
                    <code>{"{{ORG}}"}</code> is replaced with the organization name.
                  </Label>
                  <textarea
                    id="policy-editor"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={28}
                    spellCheck
                    className="mt-2 w-full rounded-md border border-slate-300 bg-white p-4 font-mono text-xs leading-relaxed shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button onClick={saveEdits}>
                      <Save aria-hidden="true" />
                      Save changes
                    </Button>
                    <Button variant="outline" onClick={() => setEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <article className="prose-policy max-w-none">
                  {renderMarkdown(resolved)}
                  <div className="mt-8 rounded-md border border-amber-300 bg-amber-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                      Legal disclaimer
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-amber-900">{POLICY_DISCLAIMER}</p>
                  </div>
                  {policy.owner || data.settings.policyOwner ? (
                    <p className="mt-4 text-xs text-slate-500">
                      Policy owner: {policy.owner || data.settings.policyOwner}
                    </p>
                  ) : null}
                </article>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={pendingReset}
        onOpenChange={setPendingReset}
        title={`Reset "${policy.title}"?`}
        description="Your edits to this template will be discarded and the default text restored. Other policies are unaffected."
        confirmLabel="Reset template"
        onConfirm={resetPolicy}
      />
    </>
  );
}
