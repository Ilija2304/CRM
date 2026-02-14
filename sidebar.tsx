"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { BarChart3, KanbanSquare, Users, Building2 } from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/pipeline", label: "Pipeline", icon: KanbanSquare },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/companies", label: "Companies", icon: Building2 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-r border-zinc-200 bg-white min-h-screen p-4">
      <div className="px-2 py-2">
        <div className="text-lg font-semibold">CRM Starter</div>
        <div className="text-xs text-zinc-500">Pipedrive-like MVP</div>
      </div>

      <nav className="mt-4 space-y-1">
        {nav.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-700 hover:bg-zinc-100"
              )}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 px-2 text-xs text-zinc-500">
        Tip: Drag deals between columns in Pipeline.
      </div>
    </aside>
  );
}
