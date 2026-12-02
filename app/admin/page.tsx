import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard Admin | AbsensiKu",
};

async function KontenDashboardAdmin() {
  const profile = await requireRole("admin");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Halo, {profile.nama}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Selamat datang di Panel Admin AbsensiKu.
        </p>
      </section>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
        Halaman placeholder Dashboard Admin. Ringkasan kehadiran dan kontrol
        admin akan ditambahkan pada tahap berikutnya.
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat data admin...
        </div>
      }
    >
      <KontenDashboardAdmin />
    </Suspense>
  );
}
