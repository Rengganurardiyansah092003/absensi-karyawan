"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";

const MENU_KARYAWAN = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/riwayat", label: "Riwayat" },
  { href: "/dashboard/izin", label: "Izin" },
];

export function KaryawanNavbar({ nama }: { nama: string }) {
  const pathname = usePathname();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const isAktif = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo & Menu Desktop */}
        <div className="flex items-center gap-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
              AK
            </span>
            <span>AbsensiKu</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Menu Karyawan">
            {MENU_KARYAWAN.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isAktif(item.href)
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Nama User & Tombol Logout Desktop */}
        <div className="hidden items-center gap-4 md:flex">
          <span className="text-sm font-medium text-slate-700">{nama}</span>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-rose-600"
            >
              Logout
            </button>
          </form>
        </div>

        {/* Tombol Menu Mobile */}
        <button
          type="button"
          onClick={() => setMenuTerbuka((prev) => !prev)}
          aria-expanded={menuTerbuka}
          aria-label="Buka menu navigasi"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            {menuTerbuka ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Dropdown Menu Mobile */}
      {menuTerbuka ? (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Menu Mobile Karyawan">
            {MENU_KARYAWAN.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuTerbuka(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isAktif(item.href)
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-sm font-medium text-slate-700">{nama}</span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </header>
  );
}
