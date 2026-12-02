import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk | AbsensiKu",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-sm">
            AK
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AbsensiKu
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Masuk ke akun Anda untuk mencatat absensi atau mengelola data
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
