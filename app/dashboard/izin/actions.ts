"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  getJakartaNowParts,
  pad2,
} from "@/lib/datetime";

export type IzinActionResult = {
  ok: boolean;
  message: string;
};

const JENIS_VALID = new Set(["izin", "sakit", "cuti"]);

function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function getMinAllowedDateWIB(): string {
  const jakartaNow = getJakartaNowParts();
  const minDate = new Date(
    Date.UTC(jakartaNow.year, jakartaNow.month - 1, jakartaNow.day - 7)
  );
  return `${minDate.getUTCFullYear()}-${pad2(
    minDate.getUTCMonth() + 1
  )}-${pad2(minDate.getUTCDate())}`;
}

async function verifyKaryawanCaller() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false as const,
      message: "Sesi login Anda tidak valid. Silakan masuk kembali.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "karyawan") {
    return {
      ok: false as const,
      message: "Hanya akun karyawan yang dapat mengajukan izin di halaman ini.",
    };
  }

  return { ok: true as const, supabase, userId: user.id };
}

// Mengajukan izin/sakit/cuti baru (status awal selalu 'pending')
export async function ajukanIzin(formData: FormData): Promise<IzinActionResult> {
  const auth = await verifyKaryawanCaller();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const jenis = String(formData.get("jenis") ?? "").trim();
  const tanggalMulai = String(formData.get("tanggal_mulai") ?? "").trim();
  const tanggalSelesai = String(formData.get("tanggal_selesai") ?? "").trim();
  const alasan = String(formData.get("alasan") ?? "").trim();

  if (!JENIS_VALID.has(jenis)) {
    return { ok: false, message: "Jenis pengajuan tidak valid." };
  }

  if (!isValidDateString(tanggalMulai) || !isValidDateString(tanggalSelesai)) {
    return {
      ok: false,
      message: "Tanggal mulai dan tanggal selesai wajib diisi dengan format yang benar.",
    };
  }

  if (tanggalSelesai < tanggalMulai) {
    return {
      ok: false,
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    };
  }

  const minAllowedDate = getMinAllowedDateWIB();
  if (tanggalMulai < minAllowedDate) {
    return {
      ok: false,
      message:
        "Tanggal mulai tidak boleh di masa lalu lebih dari 7 hari.",
    };
  }

  if (alasan.length < 10) {
    return {
      ok: false,
      message: "Alasan wajib diisi minimal 10 karakter.",
    };
  }

  // Cek bentrok rentang tanggal dengan pengajuan lain yang masih pending atau sudah disetujui
  const { data: conflicts, error: conflictError } = await auth.supabase
    .from("leave_requests")
    .select("id, tanggal_mulai, tanggal_selesai, status")
    .eq("user_id", auth.userId)
    .in("status", ["pending", "disetujui"])
    .lte("tanggal_mulai", tanggalSelesai)
    .gte("tanggal_selesai", tanggalMulai)
    .limit(1);

  if (conflictError) {
    return {
      ok: false,
      message: `Gagal memeriksa jadwal pengajuan: ${conflictError.message}`,
    };
  }

  if (conflicts && conflicts.length > 0) {
    const c = conflicts[0];
    const rentang =
      c.tanggal_mulai === c.tanggal_selesai
        ? formatTanggalIndo(c.tanggal_mulai)
        : `${formatTanggalIndo(c.tanggal_mulai)} s.d. ${formatTanggalIndo(c.tanggal_selesai)}`;
    return {
      ok: false,
      message: `Rentang tanggal bertabrakan dengan pengajuan Anda yang berstatus ${c.status} (${rentang}).`,
    };
  }

  const { error: insertError } = await auth.supabase
    .from("leave_requests")
    .insert({
      user_id: auth.userId,
      jenis,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
      alasan,
      status: "pending",
    });

  if (insertError) {
    return {
      ok: false,
      message: `Gagal mengirim pengajuan: ${insertError.message}`,
    };
  }

  revalidatePath("/dashboard/izin");
  revalidatePath("/admin/izin");
  revalidatePath("/admin", "layout");

  return {
    ok: true,
    message: "Pengajuan izin berhasil dikirim dan menunggu persetujuan admin.",
  };
}

// Membatalkan (menghapus) pengajuan milik sendiri selama statusnya masih 'pending'
export async function batalkanIzin(id: string): Promise<IzinActionResult> {
  const auth = await verifyKaryawanCaller();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const targetId = String(id ?? "").trim();
  if (!targetId) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const { data: existing, error: checkError } = await auth.supabase
    .from("leave_requests")
    .select("id, status")
    .eq("id", targetId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (checkError) {
    return {
      ok: false,
      message: `Gagal memeriksa pengajuan: ${checkError.message}`,
    };
  }

  if (!existing) {
    return { ok: false, message: "Data pengajuan tidak ditemukan." };
  }

  if (existing.status !== "pending") {
    return {
      ok: false,
      message: "Hanya pengajuan yang masih pending yang dapat dibatalkan.",
    };
  }

  const { data: deleted, error: deleteError } = await auth.supabase
    .from("leave_requests")
    .delete()
    .eq("id", targetId)
    .eq("user_id", auth.userId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (deleteError) {
    return {
      ok: false,
      message: `Gagal membatalkan pengajuan: ${deleteError.message}`,
    };
  }

  if (!deleted) {
    return {
      ok: false,
      message:
        "Pengajuan tidak dapat dibatalkan (mungkin sudah diproses admin atau policy DELETE belum dijalankan).",
    };
  }

  revalidatePath("/dashboard/izin");
  revalidatePath("/admin/izin");
  revalidatePath("/admin", "layout");

  return {
    ok: true,
    message: "Pengajuan izin berhasil dibatalkan.",
  };
}
