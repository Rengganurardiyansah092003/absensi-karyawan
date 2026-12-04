"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <span className="text-xl font-bold">!</span>
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Terjadi Kesalahan
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Maaf, terjadi gangguan saat memuat halaman ini. Silakan coba beberapa
          saat lagi.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Ke Beranda
          </Link>
        </div>
      </section>
    </main>
  );
}
