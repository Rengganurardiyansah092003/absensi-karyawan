import { createBrowserClient } from "@supabase/ssr";

// Membuat Supabase client untuk Client Components (berjalan di browser)
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Environment variable NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diatur."
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
