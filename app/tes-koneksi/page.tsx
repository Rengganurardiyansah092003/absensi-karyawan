import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

type ConnectionResult =
  | { ok: true }
  | { ok: false; message: string; hint?: string };

// Mengecek koneksi ke Supabase di sisi server (membutuhkan Suspense karena cacheComponents aktif)
async function checkSupabaseConnection(): Promise<ConnectionResult> {
  await connection();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!supabaseAnonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");

    return {
      ok: false,
      message: `Environment variable berikut belum terbaca: ${missing.join(", ")}.`,
      hint: "Pastikan kedua nama variabel ditulis persis (tanpa spasi di sekitar tanda =), file absensi-karyawan/.env.local sudah disimpan (Ctrl+S), dan server Next.js sudah di-restart (Ctrl+C lalu npm run dev).",
    };
  }

  try {
    const supabase = await createClient();

    // 1. Menguji koneksi ke Supabase Auth dan validitas Publishable/Anon key
    const { error: authError } = await supabase.auth.getSession();
    if (authError) {
      return {
        ok: false,
        message: `Gagal terhubung ke Supabase Auth: ${authError.message}`,
        hint: "Periksa kembali NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
      };
    }

    // 2. Menguji koneksi database sekaligus memastikan tabel profiles sudah dibuat
    const { error } = await supabase.from("profiles").select("id").limit(1);

    // Kode 42501 berarti tabel profiles sudah ada dan terlindungi dari akses anonim (belum login)
    if (error && error.code !== "42501") {
      const detailParts = [
        error.message,
        error.code ? `(kode: ${error.code})` : null,
        error.details ? `Detail: ${error.details}` : null,
      ].filter(Boolean);

      return {
        ok: false,
        message: `Gagal terhubung ke tabel profiles: ${
          detailParts.length > 0 ? detailParts.join(" ") : "Respons error kosong dari server Supabase"
        }`,
        hint:
          error.hint ||
          "Pastikan script supabase/schema.sql sudah dijalankan di SQL Editor Supabase dan NEXT_PUBLIC_SUPABASE_ANON_KEY berisi Publishable/Anon key yang benar.",
      };
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan yang tidak diketahui.";
    return {
      ok: false,
      message: `Gagal menghubungi server Supabase: ${message}`,
      hint: "Periksa kembali NEXT_PUBLIC_SUPABASE_URL dan koneksi internet Anda.",
    };
  }
}

async function HasilTesKoneksi() {
  const result = await checkSupabaseConnection();

  if (result.ok) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <p className="text-lg font-semibold">Koneksi berhasil</p>
        <p className="mt-1 text-sm text-emerald-700">
          Aplikasi Next.js berhasil terhubung ke proyek Supabase dan tabel{" "}
          <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-xs">
            profiles
          </code>{" "}
          terdeteksi.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
      <p className="text-lg font-semibold">Koneksi gagal</p>
      <p className="mt-2 text-sm text-rose-800">{result.message}</p>
      {result.hint ? (
        <p className="mt-3 rounded-lg bg-rose-100/80 p-3 text-xs text-rose-800">
          Saran: {result.hint}
        </p>
      ) : null}
    </div>
  );
}

export default function TesKoneksiPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-slate-900">
          Tes Koneksi Supabase
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Halaman sementara untuk memastikan konfigurasi Next.js dan database
          Supabase berjalan dengan baik.
        </p>

        <div className="mt-6">
          <Suspense
            fallback={
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                Sedang mengecek koneksi ke Supabase...
              </div>
            }
          >
            <HasilTesKoneksi />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
