"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";

const MENU_ADMIN = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/karyawan", label: "Karyawan" },
  { href: "/admin/absensi", label: "Absensi" },
  { href: "/admin/izin", label: "Izin" },
  { href: "/admin/laporan", label: "Laporan" },
];

export function AdminSidebar({
  nama,
  pendingIzinCount = 0,
}: {
  nama: string;
  pendingIzinCount?: number;
}) {
  const pathname = usePathname();
  const [sidebarTerbuka, setSidebarTerbuka] = useState(false);

  const isAktif = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const isiNavigasi = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
            AK
          </span>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">
              AbsensiKu
            </p>
            <p className="text-xs font-medium text-blue-600">Panel Admin</p>
          </div>
        </div>

        <nav className="space-y-1 p-3" aria-label="Menu Admin">
          {MENU_ADMIN.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarTerbuka(false)}
              className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isAktif(item.href)
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span>{item.label}</span>
              {item.href === "/admin/izin" && pendingIzinCount > 0 ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {pendingIzinCount}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4">
        <p className="truncate text-sm font-semibold text-slate-800">{nama}</p>
        <p className="text-xs text-slate-500">Administrator</p>
        <form action={logout} className="mt-3">
          <button
            type="submit"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
          >
            Logout
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Topbar Mobile untuk membuka Sidebar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Link
          href="/admin"
          className="flex items-center gap-2 text-base font-bold text-slate-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
            AK
          </span>
          <span>AbsensiKu Admin</span>
        </Link>

        <button
          type="button"
          onClick={() => setSidebarTerbuka((prev) => !prev)}
          aria-expanded={sidebarTerbuka}
          aria-label="Buka menu admin"
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            {sidebarTerbuka ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </header>

      {/* Overlay Mobile */}
      {sidebarTerbuka ? (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarTerbuka(false)}
        />
      ) : null}

      {/* Sidebar Mobile (Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white transition-transform duration-200 lg:hidden ${
          sidebarTerbuka ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {isiNavigasi}
      </aside>

      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{isiNavigasi}</div>
      </aside>
    </>
  );
}
