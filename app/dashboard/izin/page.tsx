import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pengajuan Izin | AbsensiKu",
};

export default function IzinPage() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Pengajuan Izin</h1>
      <p className="mt-2 text-sm text-slate-600">
        Halaman placeholder untuk mengajukan izin, sakit, atau cuti.
      </p>
    </section>
  );
}
