"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Menghapus sesi login Supabase dan mengarahkan kembali ke halaman /login
export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
