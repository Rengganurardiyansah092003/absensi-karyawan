import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  KaryawanManager,
  type KaryawanRow,
} from "@/components/admin/karyawan-manager";

export const metadata: Metadata = {
  title: "Kelola Karyawan | AbsensiKu",
};

const PAGE_SIZE = 10;

// Mengambil seluruh peta id -> email dari auth.users melalui Admin API
async function listAllAuthEmails() {
  const adminClient = createAdminClient();
  const emailMap = new Map<string, string>();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw new Error(`Gagal membaca data email user: ${error.message}`);
    }

    const users = data?.users ?? [];
    for (const u of users) {
      if (u.id && u.email) {
        emailMap.set(u.id, u.email);
      }
    }

    if (users.length < perPage) {
      break;
    }
    page += 1;
  }

  return { adminClient, emailMap };
}

async function KontenKaryawan({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("admin");
  const resolvedParams = await searchParams;
  const query = String(resolvedParams.q ?? "").trim();
  const parsedPage = Number.parseInt(String(resolvedParams.page ?? "1"), 10);
  const requestedPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let result:
    | {
        ok: true;
        items: KaryawanRow[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
      }
    | { ok: false; message: string };

  try {
    const { adminClient, emailMap } = await listAllAuthEmails();

    const { data: profiles, error: profileError } = await adminClient
      .from("profiles")
      .select("id, nama, jabatan, no_hp")
      .eq("role", "karyawan")
      .order("created_at", { ascending: false });

    if (profileError) {
      throw new Error(`Gagal memuat daftar profil: ${profileError.message}`);
    }

    const semuaKaryawan: KaryawanRow[] = (profiles ?? []).map((p) => ({
      id: p.id,
      nama: p.nama || "-",
      email: emailMap.get(p.id) ?? "",
      jabatan: p.jabatan ?? "",
      no_hp: p.no_hp ?? "",
    }));

    const keyword = query.toLowerCase();
    const hasilFilter = keyword
      ? semuaKaryawan.filter(
          (k) =>
            k.nama.toLowerCase().includes(keyword) ||
            k.email.toLowerCase().includes(keyword)
        )
      : semuaKaryawan;

    const totalItems = hasilFilter.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    const currentPage = Math.min(requestedPage, totalPages);
    const offset = (currentPage - 1) * PAGE_SIZE;

    result = {
      ok: true,
      items: hasilFilter.slice(offset, offset + PAGE_SIZE),
      totalItems,
      currentPage,
      totalPages,
    };
  } catch (err) {
    result = {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memuat data karyawan.",
    };
  }

  if (!result.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Kelola Karyawan</h1>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Tidak dapat memuat data karyawan</p>
          <p className="mt-1 text-sm text-rose-800">{result.message}</p>
          <p className="mt-3 text-xs text-rose-700">
            Pastikan <code className="font-mono">SUPABASE_SECRET_KEY</code> (tanpa
            prefix <code className="font-mono">NEXT_PUBLIC_</code>) sudah
            ditambahkan di <code className="font-mono">.env.local</code> dan
            server Next.js sudah di-restart.
          </p>
        </div>
      </div>
    );
  }

  return (
    <KaryawanManager
      key={query}
      items={result.items}
      totalItems={result.totalItems}
      currentPage={result.currentPage}
      totalPages={result.totalPages}
      pageSize={PAGE_SIZE}
      searchQuery={query}
    />
  );
}

export default function AdminKaryawanPage(props: PageProps<"/admin/karyawan">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat daftar karyawan...
        </div>
      }
    >
      <KontenKaryawan searchParams={props.searchParams} />
    </Suspense>
  );
}
