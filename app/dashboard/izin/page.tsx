import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  getJakartaNowParts,
  pad2,
} from "@/lib/datetime";
import {
  IzinManager,
  type IzinKaryawanRow,
} from "@/components/karyawan/izin-manager";

export const metadata: Metadata = {
  title: "Pengajuan Izin | AbsensiKu",
};

async function KontenIzinKaryawan() {
  const profile = await requireRole("karyawan");
  const supabase = await createClient();

  const jakartaNow = getJakartaNowParts();
  const minDate = new Date(
    Date.UTC(jakartaNow.year, jakartaNow.month - 1, jakartaNow.day - 7)
  );
  const minAllowedDateStr = `${minDate.getUTCFullYear()}-${pad2(
    minDate.getUTCMonth() + 1
  )}-${pad2(minDate.getUTCDate())}`;

  const { data: rows, error } = await supabase
    .from("leave_requests")
    .select("id, jenis, tanggal_mulai, tanggal_selesai, alasan, status")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat daftar pengajuan izin: {error.message}
      </div>
    );
  }

  const items: IzinKaryawanRow[] = (rows ?? []).map((r) => ({
    id: r.id,
    jenis:
      r.jenis === "sakit" || r.jenis === "cuti" ? r.jenis : "izin",
    tanggalMulaiLabel: formatTanggalIndo(r.tanggal_mulai),
    tanggalSelesaiLabel: formatTanggalIndo(r.tanggal_selesai),
    isSameDay: r.tanggal_mulai === r.tanggal_selesai,
    alasan: r.alasan,
    status:
      r.status === "disetujui" || r.status === "ditolak"
        ? r.status
        : "pending",
  }));

  return (
    <IzinManager
      items={items}
      todayStr={jakartaNow.dateStr}
      minAllowedDateStr={minAllowedDateStr}
    />
  );
}

export default function IzinPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat halaman pengajuan izin...
        </div>
      }
    >
      <KontenIzinKaryawan />
    </Suspense>
  );
}
