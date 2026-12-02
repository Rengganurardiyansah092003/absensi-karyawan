import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { KaryawanNavbar } from "@/components/karyawan-navbar";

async function NavbarDenganProfil() {
  const profile = await requireRole("karyawan");
  return <KaryawanNavbar nama={profile.nama} />;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Suspense
        fallback={
          <header className="h-16 border-b border-slate-200 bg-white" />
        }
      >
        <NavbarDenganProfil />
      </Suspense>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
