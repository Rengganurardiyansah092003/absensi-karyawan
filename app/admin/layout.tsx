import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin-sidebar";

async function SidebarDenganProfil() {
  const profile = await requireRole("admin");
  const supabase = await createClient();

  const { count } = await supabase
    .from("leave_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  return <AdminSidebar nama={profile.nama} pendingIzinCount={count ?? 0} />;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      <Suspense
        fallback={
          <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block" />
        }
      >
        <SidebarDenganProfil />
      </Suspense>

      <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
