import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Proxy Next.js 16 (pengganti middleware) untuk menyegarkan sesi Supabase dan proteksi route berbasis role
export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // Wajib memakai getUser() agar token diverifikasi ulang ke server Supabase Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Halaman sementara tes koneksi tetap dibiarkan dapat diakses
  if (pathname.startsWith("/tes-koneksi")) {
    return supabaseResponse;
  }

  // Helper redirect yang tetap membawa cookie sesi terbaru (jika ada refresh token)
  const redirectWithCookies = (targetPath: string) => {
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  // 1. Belum login -> hanya boleh akses /login, selain itu arahkan ke /login
  if (!user) {
    if (pathname === "/login") {
      return supabaseResponse;
    }
    return redirectWithCookies("/login");
  }

  // 2. Sudah login -> baca role dari tabel profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role === "admin" ? "admin" : "karyawan";
  const homePath = role === "admin" ? "/admin" : "/dashboard";

  // Buka "/" atau "/login" saat sudah login -> arahkan ke dashboard sesuai role
  if (pathname === "/" || pathname === "/login") {
    return redirectWithCookies(homePath);
  }

  // Karyawan mencoba membuka halaman admin -> arahkan ke /dashboard
  if (role === "karyawan" && pathname.startsWith("/admin")) {
    return redirectWithCookies("/dashboard");
  }

  // Admin mencoba membuka halaman karyawan -> arahkan ke /admin
  if (role === "admin" && pathname.startsWith("/dashboard")) {
    return redirectWithCookies("/admin");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Jalankan proxy di semua route kecuali file statis Next.js dan gambar umum
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
