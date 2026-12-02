"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  formatWaktuWIB,
  getJakartaNowParts,
  tentukanStatusMasuk,
} from "@/lib/datetime";

export type AbsensiActionResult = {
  ok: boolean;
  message: string;
};

// Memverifikasi user login dan memastikan role-nya karyawan menggunakan RLS client biasa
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
      message: "Hanya akun karyawan yang dapat melakukan absensi di halaman ini.",
    };
  }

  return { ok: true as const, supabase, userId: user.id };
}

// Mencatat absen masuk berdasarkan waktu server (Asia/Jakarta)
export async function absenMasuk(): Promise<AbsensiActionResult> {
  const auth = await verifyKaryawanCaller();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const serverNow = new Date();
  const jakartaNow = getJakartaNowParts(serverNow);
  const status = tentukanStatusMasuk(jakartaNow);
  const jamMasukIso = serverNow.toISOString();

  // Cek apakah sudah pernah absen masuk hari ini
  const { data: existing, error: checkError } = await auth.supabase
    .from("attendances")
    .select("id")
    .eq("user_id", auth.userId)
    .eq("tanggal", jakartaNow.dateStr)
    .maybeSingle();

  if (checkError) {
    return {
      ok: false,
      message: `Gagal memeriksa status absensi: ${checkError.message}`,
    };
  }

  if (existing) {
    return {
      ok: false,
      message: "Kamu sudah absen masuk hari ini.",
    };
  }

  const { error: insertError } = await auth.supabase
    .from("attendances")
    .insert({
      user_id: auth.userId,
      tanggal: jakartaNow.dateStr,
      jam_masuk: jamMasukIso,
      status,
    });

  if (insertError) {
    // Kode 23505 = pelanggaran unique(user_id, tanggal) jika klik ganda bersamaan
    if (insertError.code === "23505") {
      return {
        ok: false,
        message: "Kamu sudah absen masuk hari ini.",
      };
    }
    return {
      ok: false,
      message: `Gagal mencatat absen masuk: ${insertError.message}`,
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/riwayat");

  const waktuLabel = formatWaktuWIB(jamMasukIso);
  const statusLabel = status === "terlambat" ? "Terlambat" : "Hadir";
  return {
    ok: true,
    message: `Absen masuk berhasil pukul ${waktuLabel} WIB (${statusLabel}).`,
  };
}

// Mencatat absen pulang berdasarkan waktu server (Asia/Jakarta)
export async function absenPulang(): Promise<AbsensiActionResult> {
  const auth = await verifyKaryawanCaller();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const serverNow = new Date();
  const jakartaNow = getJakartaNowParts(serverNow);
  const jamPulangIso = serverNow.toISOString();

  const { data: existing, error: checkError } = await auth.supabase
    .from("attendances")
    .select("id, jam_pulang")
    .eq("user_id", auth.userId)
    .eq("tanggal", jakartaNow.dateStr)
    .maybeSingle();

  if (checkError) {
    return {
      ok: false,
      message: `Gagal memeriksa status absensi: ${checkError.message}`,
    };
  }

  if (!existing) {
    return {
      ok: false,
      message: "Kamu belum absen masuk hari ini.",
    };
  }

  if (existing.jam_pulang) {
    return {
      ok: false,
      message: "Kamu sudah absen pulang hari ini.",
    };
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from("attendances")
    .update({ jam_pulang: jamPulangIso })
    .eq("id", existing.id)
    .eq("user_id", auth.userId)
    .is("jam_pulang", null)
    .select("id")
    .maybeSingle();

  if (updateError) {
    return {
      ok: false,
      message: `Gagal mencatat absen pulang: ${updateError.message}`,
    };
  }

  if (!updated) {
    return {
      ok: false,
      message: "Kamu sudah absen pulang hari ini.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/riwayat");

  const waktuLabel = formatWaktuWIB(jamPulangIso);
  return {
    ok: true,
    message: `Absen pulang berhasil dicatat pukul ${waktuLabel} WIB.`,
  };
}
