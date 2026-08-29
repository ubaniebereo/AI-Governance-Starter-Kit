import {
  BookText,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldAlert,
  Table2,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  description: string;
  rmf?: "Govern" | "Map" | "Measure" | "Manage";
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Governance posture at a glance",
    rmf: "Govern",
  },
  {
    href: "/inventory",
    label: "AI Inventory",
    icon: Table2,
    description: "Every AI tool and workflow in use",
    rmf: "Map",
  },
  {
    href: "/assessment",
    label: "Assessment",
    icon: ClipboardCheck,
    description: "Five-step AI use case assessment",
    rmf: "Measure",
  },
  {
    href: "/risks",
    label: "Risk Register",
    icon: ShieldAlert,
    description: "Risks, treatments and remediation",
    rmf: "Manage",
  },
  {
    href: "/controls",
    label: "Controls Library",
    icon: ListChecks,
    description: "Reusable control catalogue",
    rmf: "Manage",
  },
  {
    href: "/policies",
    label: "Policies",
    icon: BookText,
    description: "Editable policy templates",
    rmf: "Govern",
  },
  {
    href: "/reports",
    label: "Reports",
    icon: FileBarChart,
    description: "Printable governance report",
  },
  {
    href: "/settings",
    label: "Settings & Data",
    icon: Settings,
    description: "Organization, thresholds and data",
  },
];
