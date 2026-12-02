import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Membuat Supabase client untuk Server Components, Server Actions, dan Route Handlers
export async function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Environment variable NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diatur."
    );
  }

  // Di Next.js 16, cookies() bersifat asynchronous sehingga wajib di-await
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Diabaikan jika dipanggil dari Server Component (cookie bersifat read-only saat render).
          // Penyimpanan ulang token sesi akan ditangani oleh Proxy/Middleware atau Server Actions.
        }
      },
    },
  });
}
