import "server-only";
import { createClient } from "@supabase/supabase-js";

// Membuat Supabase Admin client dengan Secret Key (hanya boleh berjalan di sisi server)
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl) {
    throw new Error("Environment variable NEXT_PUBLIC_SUPABASE_URL belum diatur.");
  }

  if (!supabaseSecretKey) {
    throw new Error(
      "Environment variable SUPABASE_SECRET_KEY belum diatur di .env.local (jangan gunakan prefix NEXT_PUBLIC_)."
    );
  }

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
