import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "admin" | "karyawan";

export type UserProfile = {
  id: string;
  nama: string;
  role: UserRole;
  jabatan: string;
  no_hp: string;
};

// Mengambil data user yang sedang login beserta profilnya dari tabel profiles
export async function getCurrentProfile(): Promise<UserProfile | null> {
  // Pastikan auth & query Supabase hanya berjalan saat request nyata (bukan saat prerender Cache Components)
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, nama, role, jabatan, no_hp")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return {
      id: user.id,
      nama: user.email?.split("@")[0] ?? "Pengguna",
      role: "karyawan",
      jabatan: "",
      no_hp: "",
    };
  }

  return {
    id: profile.id,
    nama: profile.nama || user.email?.split("@")[0] || "Pengguna",
    role: profile.role === "admin" ? "admin" : "karyawan",
    jabatan: profile.jabatan ?? "",
    no_hp: profile.no_hp ?? "",
  };
}

// Memastikan user sudah login dan memiliki role yang sesuai untuk halaman yang diakses
export async function requireRole(allowedRole: UserRole): Promise<UserProfile> {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  if (profile.role !== allowedRole) {
    redirect(profile.role === "admin" ? "/admin" : "/dashboard");
  }

  return profile;
}
