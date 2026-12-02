import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Riwayat Absensi | AbsensiKu",
};

export default function RiwayatPage() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Riwayat Absensi</h1>
      <p className="mt-2 text-sm text-slate-600">
        Halaman placeholder untuk melihat riwayat absensi harian Anda.
      </p>
    </section>
  );
}
