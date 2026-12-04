"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AdminIzinActionResult = {
  ok: boolean;
  message: string;
};

async function verifyAdminCaller() {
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

  if (profileError || profile?.role !== "admin") {
    return {
      ok: false as const,
      message: "Akses ditolak. Hanya admin yang dapat memproses pengajuan izin.",
    };
  }

  return { ok: true as const, supabase };
}

async function ubahStatusIzin(
  id: string,
  statusBaru: "disetujui" | "ditolak"
): Promise<AdminIzinActionResult> {
  const auth = await verifyAdminCaller();
  if (!auth.ok) {
    return { ok: false, message: auth.message };
  }

  const targetId = String(id ?? "").trim();
  if (!targetId) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const { data: existing, error: findError } = await auth.supabase
    .from("leave_requests")
    .select("id, status")
    .eq("id", targetId)
    .maybeSingle();

  if (findError) {
    return {
      ok: false,
      message: `Gagal memeriksa pengajuan: ${findError.message}`,
    };
  }

  if (!existing) {
    return { ok: false, message: "Pengajuan izin tidak ditemukan." };
  }

  if (existing.status !== "pending") {
    return {
      ok: false,
      message: "Pengajuan ini sudah diproses sebelumnya.",
    };
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from("leave_requests")
    .update({ status: statusBaru })
    .eq("id", targetId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (updateError) {
    return {
      ok: false,
      message: `Gagal memperbarui status pengajuan: ${updateError.message}`,
    };
  }

  if (!updated) {
    return {
      ok: false,
      message: "Pengajuan ini sudah diproses sebelumnya.",
    };
  }

  revalidatePath("/admin/izin");
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard/izin");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message:
      statusBaru === "disetujui"
        ? "Pengajuan izin berhasil disetujui."
        : "Pengajuan izin berhasil ditolak.",
  };
}

export async function setujuiIzin(id: string): Promise<AdminIzinActionResult> {
  return ubahStatusIzin(id, "disetujui");
}

export async function tolakIzin(id: string): Promise<AdminIzinActionResult> {
  return ubahStatusIzin(id, "ditolak");
}
