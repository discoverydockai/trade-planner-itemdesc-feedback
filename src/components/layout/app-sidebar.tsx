"use client";

import { useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  FilePlus,
  Calculator,
  Truck,
  ShoppingCart,
  PackageCheck,
  Users,
  BarChart3,
  ClipboardCheck,
  Boxes,
  Code2,
  Package,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type IconType = ComponentType<{ className?: string }>;

interface NavLeaf {
  label: string;
  icon: IconType;
  href?: string; // omitted → decorative (demo convention: most links don't navigate)
  external?: boolean;
}
interface NavGroup {
  label: string;
  icon: IconType;
  children: NavLeaf[];
}
type NavEntry = NavLeaf | NavGroup;

const isGroup = (e: NavEntry): e is NavGroup =>
  (e as NavGroup).children !== undefined;

// Demo nav model. The Duty & Tax estimator lives under "Quotes". Items without
// an `href` are decorative (matches the existing header convention).
const PRIMARY: NavEntry[] = [
  { label: "Home", icon: Home },
  {
    label: "Quotes",
    icon: FileText,
    children: [
      { label: "Create a quote", icon: FilePlus },
      { label: "Calculate duty & tax", icon: Calculator, href: "/estimate" },
    ],
  },
  { label: "Shipments", icon: Truck },
  { label: "Orders", icon: ShoppingCart },
  { label: "Pickups", icon: PackageCheck },
  { label: "Collaboration", icon: Users },
];

const SECONDARY: NavEntry[] = [
  { label: "Insights", icon: BarChart3 },
  { label: "Claims", icon: ClipboardCheck, external: true },
  { label: "Supplies", icon: Boxes, external: true },
  { label: "Developer tools", icon: Code2, external: true },
];

const rowBase =
  "group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors";

function LeafRow({
  leaf,
  active,
  onNavigate,
}: {
  leaf: NavLeaf;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = leaf.icon;
  const inner = (
    <>
      <Icon
        className={cn(
          "h-[18px] w-[18px] shrink-0",
          active ? "text-fedex-purple" : "text-text-secondary"
        )}
      />
      <span className="flex-1 truncate text-left">{leaf.label}</span>
      {leaf.external && (
        <ExternalLink className="h-3.5 w-3.5 text-text-muted" />
      )}
    </>
  );

  const className = cn(
    rowBase,
    active
      ? "bg-gray-2 font-semibold text-fedex-purple"
      : "text-text-primary hover:bg-gray-1"
  );

  if (leaf.href) {
    return (
      <Link href={leaf.href} onClick={onNavigate} className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={className}>
      {inner}
    </button>
  );
}

function GroupRow({
  group,
  onNavigate,
}: {
  group: NavGroup;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const childActive = group.children.some(
    (c) => c.href && pathname === c.href
  );
  const [open, setOpen] = useState(childActive);
  const Icon = group.icon;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={cn(
          rowBase,
          "text-text-primary hover:bg-gray-1",
          childActive && !open && "font-semibold text-fedex-purple"
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-text-secondary" />
        <span className="flex-1 truncate text-left">{group.label}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-text-muted transition-transform",
            open && "rotate-180"
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-1 space-y-1 border-l border-surface-border pl-3 ml-4">
          {group.children.map((child) => (
            <LeafRow
              key={child.label}
              leaf={child}
              active={!!child.href && pathname === child.href}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * The left-nav content for authenticated app pages. Rendered both in a static
 * aside (desktop) and inside an off-canvas Sheet (mobile). Pass `onNavigate` so
 * selecting a real link closes the mobile drawer.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  const renderEntry = (entry: NavEntry) =>
    isGroup(entry) ? (
      <GroupRow key={entry.label} group={entry} onNavigate={onNavigate} />
    ) : (
      <LeafRow
        key={entry.label}
        leaf={entry}
        active={!!entry.href && pathname === entry.href}
        onNavigate={onNavigate}
      />
    );

  return (
    <nav className="flex h-full flex-col p-3" aria-label="Main">
      {/* Create shipment — primary action pill */}
      <button
        type="button"
        className="mb-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-surface-border bg-white px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:border-fedex-purple hover:text-fedex-purple"
      >
        <Package className="h-[18px] w-[18px]" />
        Create shipment
      </button>

      <div className="space-y-1">{PRIMARY.map(renderEntry)}</div>

      <Separator className="my-3" />

      <div className="space-y-1">{SECONDARY.map(renderEntry)}</div>
    </nav>
  );
}
