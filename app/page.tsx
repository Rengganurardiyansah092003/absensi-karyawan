import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";

async function RedirectByAuth() {
  const profile = await getCurrentProfile();

  if (!profile) {
    return redirect("/login");
  }

  return redirect(profile.role === "admin" ? "/admin" : "/dashboard");
}

// Halaman utama "/" langsung mengarahkan user sesuai status login dan role
export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
      <Suspense fallback={<p>Mengalihkan...</p>}>
        <RedirectByAuth />
      </Suspense>
    </main>
  );
}
