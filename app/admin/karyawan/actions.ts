"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type ActionResult = {
  ok: boolean;
  message: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Memverifikasi di server bahwa pemanggil Server Action benar-benar login sebagai admin
async function verifyAdminCaller(): Promise<
  { ok: true; adminId: string } | { ok: false; message: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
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
      ok: false,
      message: "Akses ditolak. Hanya admin yang dapat melakukan tindakan ini.",
    };
  }

  return { ok: true, adminId: user.id };
}

function terjemahkanErrorAuthAdmin(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already") && (lower.includes("registered") || lower.includes("exists"))) {
    return "Email tersebut sudah terdaftar. Gunakan alamat email lain.";
  }
  if (lower.includes("password")) {
    return "Password tidak memenuhi syarat keamanan (minimal 8 karakter).";
  }
  if (lower.includes("invalid api key") || lower.includes("unauthorized")) {
    return "Konfigurasi SUPABASE_SECRET_KEY tidak valid.";
  }
  return message;
}

// Menambah akun karyawan baru lewat Supabase Auth Admin API + menyimpan profil
export async function createKaryawan(formData: FormData): Promise<ActionResult> {
  const authCheck = await verifyAdminCaller();
  if (!authCheck.ok) {
    return { ok: false, message: authCheck.message };
  }

  const nama = String(formData.get("nama") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const jabatan = String(formData.get("jabatan") ?? "").trim();
  const noHp = String(formData.get("no_hp") ?? "").trim();

  if (!nama) {
    return { ok: false, message: "Nama karyawan wajib diisi." };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, message: "Format email tidak valid." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Password awal minimal harus 8 karakter." };
  }

  try {
    const adminClient = createAdminClient();

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          nama,
          jabatan,
          no_hp: noHp,
        },
      });

    if (createError || !created.user) {
      return {
        ok: false,
        message: `Gagal membuat akun karyawan: ${terjemahkanErrorAuthAdmin(
          createError?.message ?? "Terjadi kesalahan."
        )}`,
      };
    }

    // Pastikan baris profiles terisi lengkap dan ber-role 'karyawan'
    const { error: upsertError } = await adminClient.from("profiles").upsert({
      id: created.user.id,
      nama,
      role: "karyawan",
      jabatan,
      no_hp: noHp,
    });

    if (upsertError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      return {
        ok: false,
        message: `Gagal menyimpan profil karyawan: ${upsertError.message}`,
      };
    }

    revalidatePath("/admin/karyawan");
    return {
      ok: true,
      message: `Karyawan "${nama}" berhasil ditambahkan.`,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
    return { ok: false, message: msg };
  }
}

// Mengubah data profil karyawan (tanpa mengubah email) dan opsional reset password
export async function updateKaryawan(formData: FormData): Promise<ActionResult> {
  const authCheck = await verifyAdminCaller();
  if (!authCheck.ok) {
    return { ok: false, message: authCheck.message };
  }

  const id = String(formData.get("id") ?? "").trim();
  const nama = String(formData.get("nama") ?? "").trim();
  const jabatan = String(formData.get("jabatan") ?? "").trim();
  const noHp = String(formData.get("no_hp") ?? "").trim();
  const newPassword = String(formData.get("password") ?? "");

  if (!id) {
    return { ok: false, message: "ID karyawan tidak valid." };
  }
  if (!nama) {
    return { ok: false, message: "Nama karyawan wajib diisi." };
  }
  if (newPassword && newPassword.length < 8) {
    return {
      ok: false,
      message: "Password baru minimal harus 8 karakter.",
    };
  }

  try {
    const adminClient = createAdminClient();

    const { data: updatedProfile, error: updateError } = await adminClient
      .from("profiles")
      .update({
        nama,
        jabatan,
        no_hp: noHp,
      })
      .eq("id", id)
      .eq("role", "karyawan")
      .select("id")
      .maybeSingle();

    if (updateError) {
      return {
        ok: false,
        message: `Gagal memperbarui data karyawan: ${updateError.message}`,
      };
    }
    if (!updatedProfile) {
      return {
        ok: false,
        message: "Data karyawan tidak ditemukan.",
      };
    }

    if (newPassword) {
      const { error: passError } =
        await adminClient.auth.admin.updateUserById(id, {
          password: newPassword,
        });

      if (passError) {
        return {
          ok: false,
          message: `Profil diperbarui, tetapi gagal mereset password: ${terjemahkanErrorAuthAdmin(
            passError.message
          )}`,
        };
      }
    }

    revalidatePath("/admin/karyawan");
    return {
      ok: true,
      message: newPassword
        ? `Data karyawan "${nama}" dan password baru berhasil disimpan.`
        : `Data karyawan "${nama}" berhasil diperbarui.`,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
    return { ok: false, message: msg };
  }
}

// Menghapus akun karyawan lewat Supabase Auth Admin API (profiles & absensi ikut terhapus cascade)
export async function deleteKaryawan(id: string): Promise<ActionResult> {
  const authCheck = await verifyAdminCaller();
  if (!authCheck.ok) {
    return { ok: false, message: authCheck.message };
  }

  const targetId = String(id ?? "").trim();
  if (!targetId) {
    return { ok: false, message: "ID karyawan tidak valid." };
  }

  // Admin tidak boleh menghapus dirinya sendiri
  if (targetId === authCheck.adminId) {
    return {
      ok: false,
      message: "Anda tidak diperbolehkan menghapus akun Anda sendiri.",
    };
  }

  try {
    const adminClient = createAdminClient();

    const { data: targetProfile, error: findError } = await adminClient
      .from("profiles")
      .select("id, nama, role")
      .eq("id", targetId)
      .maybeSingle();

    if (findError || !targetProfile) {
      return {
        ok: false,
        message: "Data karyawan tidak ditemukan.",
      };
    }

    if (targetProfile.role === "admin") {
      return {
        ok: false,
        message: "Akun dengan role admin tidak dapat dihapus dari menu ini.",
      };
    }

    const { error: deleteError } =
      await adminClient.auth.admin.deleteUser(targetId);

    if (deleteError) {
      return {
        ok: false,
        message: `Gagal menghapus karyawan: ${terjemahkanErrorAuthAdmin(
          deleteError.message
        )}`,
      };
    }

    revalidatePath("/admin/karyawan");
    return {
      ok: true,
      message: `Karyawan "${targetProfile.nama}" berhasil dihapus.`,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Terjadi kesalahan pada server.";
    return { ok: false, message: msg };
  }
}
