import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { riskStyles, statusStyles } from "@/lib/utils";
import { RiskLevel } from "@/lib/types";

export function RiskBadge({
  level,
  score,
  className,
}: {
  level: RiskLevel;
  score?: number;
  className?: string;
}) {
  return (
    <Badge className={cn(riskStyles[level], "border", className)}>
      {level}
      {typeof score === "number" ? ` · ${score}` : ""}
    </Badge>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge className={cn(statusStyles[status] ?? "border-slate-300 bg-slate-100 text-slate-700", "border", className)}>
      {status}
    </Badge>
  );
}
