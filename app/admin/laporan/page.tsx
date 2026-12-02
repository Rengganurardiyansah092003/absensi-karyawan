import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Laporan Absensi | AbsensiKu",
};

export default function AdminLaporanPage() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Laporan Absensi</h1>
      <p className="mt-2 text-sm text-slate-600">
        Halaman placeholder untuk melihat dan mengekspor laporan absensi.
      </p>
    </section>
  );
}
