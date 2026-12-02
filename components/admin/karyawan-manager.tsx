"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createKaryawan,
  deleteKaryawan,
  updateKaryawan,
  type ActionResult,
} from "@/app/admin/karyawan/actions";

export type KaryawanRow = {
  id: string;
  nama: string;
  email: string;
  jabatan: string;
  no_hp: string;
};

type KaryawanManagerProps = {
  items: KaryawanRow[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  searchQuery: string;
};

export function KaryawanManager({
  items,
  totalItems,
  currentPage,
  totalPages,
  pageSize,
  searchQuery,
}: KaryawanManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [cariInput, setCariInput] = useState(searchQuery);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);

  // State modal Tambah
  const [modalTambahBuka, setModalTambahBuka] = useState(false);
  const [tambahError, setTambahError] = useState<string | null>(null);

  // State modal Edit
  const [karyawanEdit, setKaryawanEdit] = useState<KaryawanRow | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // State dialog konfirmasi Hapus
  const [karyawanHapus, setKaryawanHapus] = useState<KaryawanRow | null>(null);
  const [hapusError, setHapusError] = useState<string | null>(null);

  const buatUrlHalaman = (page: number, q: string) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/admin/karyawan?${qs}` : "/admin/karyawan";
  };

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    router.push(buatUrlHalaman(1, cariInput));
  }

  function handleResetSearch() {
    setCariInput("");
    router.push("/admin/karyawan");
  }

  function handleCreateSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTambahError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createKaryawan(formData);
      if (!result.ok) {
        setTambahError(result.message);
        return;
      }
      setModalTambahBuka(false);
      setFeedback(result);
      router.refresh();
    });
  }

  function handleUpdateSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEditError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await updateKaryawan(formData);
      if (!result.ok) {
        setEditError(result.message);
        return;
      }
      setKaryawanEdit(null);
      setFeedback(result);
      router.refresh();
    });
  }

  function handleConfirmDelete() {
    if (!karyawanHapus) return;
    setHapusError(null);

    startTransition(async () => {
      const result = await deleteKaryawan(karyawanHapus.id);
      if (!result.ok) {
        setHapusError(result.message);
        return;
      }
      setKaryawanHapus(null);
      setFeedback(result);
      router.refresh();
    });
  }

  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Karyawan</h1>
          <p className="mt-1 text-sm text-slate-600">
            Total {totalItems} karyawan terdaftar
            {searchQuery ? ` untuk pencarian "${searchQuery}"` : ""}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTambahError(null);
            setModalTambahBuka(true);
          }}
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          + Tambah Karyawan
        </button>
      </div>

      {/* Notifikasi Sukses / Error */}
      {feedback ? (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Form Pencarian */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
      >
        <input
          type="search"
          value={cariInput}
          onChange={(e) => setCariInput(e.target.value)}
          placeholder="Cari nama atau email karyawan..."
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Cari
          </button>
          {searchQuery ? (
            <button
              type="button"
              onClick={handleResetSearch}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Reset
            </button>
          ) : null}
        </div>
      </form>

      {/* Tabel Data Karyawan */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {items.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              {searchQuery
                ? "Karyawan tidak ditemukan"
                : "Belum ada data karyawan"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {searchQuery
                ? `Tidak ada karyawan yang cocok dengan kata kunci "${searchQuery}".`
                : 'Klik tombol "+ Tambah Karyawan" untuk menambahkan akun karyawan pertama.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3.5 sm:px-6">Nama</th>
                  <th className="px-4 py-3.5 sm:px-6">Email</th>
                  <th className="px-4 py-3.5 sm:px-6">Jabatan</th>
                  <th className="px-4 py-3.5 sm:px-6">No. HP</th>
                  <th className="px-4 py-3.5 text-right sm:px-6">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {items.map((karyawan) => (
                  <tr key={karyawan.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 sm:px-6">
                      {karyawan.nama}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600 sm:px-6">
                      {karyawan.email || "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600 sm:px-6">
                      {karyawan.jabatan || "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600 sm:px-6">
                      {karyawan.no_hp || "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditError(null);
                            setKaryawanEdit(karyawan);
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHapusError(null);
                            setKaryawanHapus(karyawan);
                          }}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalItems > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:px-6">
            <p>
              Menampilkan <span className="font-medium text-slate-900">{startIndex}</span>–
              <span className="font-medium text-slate-900">{endIndex}</span> dari{" "}
              <span className="font-medium text-slate-900">{totalItems}</span> karyawan
            </p>

            <div className="flex items-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={buatUrlHalaman(currentPage - 1, searchQuery)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sebelumnya
                </Link>
              ) : (
                <span className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                  Sebelumnya
                </span>
              )}

              <span className="px-2 text-xs font-medium text-slate-700">
                Halaman {currentPage} / {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={buatUrlHalaman(currentPage + 1, searchQuery)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Berikutnya
                </Link>
              ) : (
                <span className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                  Berikutnya
                </span>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Modal Tambah Karyawan */}
      {modalTambahBuka ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-modal-tambah"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="judul-modal-tambah" className="text-lg font-bold text-slate-900">
              Tambah Karyawan Baru
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Akun login karyawan akan dibuat aktif dan dapat langsung digunakan.
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {tambahError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {tambahError}
                </div>
              ) : null}

              <div>
                <label htmlFor="tambah-nama" className="block text-sm font-medium text-slate-700">
                  Nama Lengkap <span className="text-rose-600">*</span>
                </label>
                <input
                  id="tambah-nama"
                  name="nama"
                  type="text"
                  required
                  disabled={isPending}
                  placeholder="Contoh: Budi Santoso"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="tambah-email" className="block text-sm font-medium text-slate-700">
                  Email <span className="text-rose-600">*</span>
                </label>
                <input
                  id="tambah-email"
                  name="email"
                  type="email"
                  required
                  disabled={isPending}
                  placeholder="budi@perusahaan.com"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="tambah-password" className="block text-sm font-medium text-slate-700">
                  Password Awal <span className="text-rose-600">*</span>
                </label>
                <input
                  id="tambah-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  disabled={isPending}
                  placeholder="Minimal 8 karakter"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="tambah-jabatan" className="block text-sm font-medium text-slate-700">
                  Jabatan
                </label>
                <input
                  id="tambah-jabatan"
                  name="jabatan"
                  type="text"
                  disabled={isPending}
                  placeholder="Contoh: Staff Operasional"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="tambah-no-hp" className="block text-sm font-medium text-slate-700">
                  No. HP
                </label>
                <input
                  id="tambah-no-hp"
                  name="no_hp"
                  type="tel"
                  disabled={isPending}
                  placeholder="Contoh: 081234567890"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setModalTambahBuka(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-400"
                >
                  {isPending ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Edit Karyawan */}
      {karyawanEdit ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-modal-edit"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="judul-modal-edit" className="text-lg font-bold text-slate-900">
              Edit Data Karyawan
            </h2>

            <form
              key={karyawanEdit.id}
              onSubmit={handleUpdateSubmit}
              className="mt-4 space-y-4"
            >
              <input type="hidden" name="id" value={karyawanEdit.id} />

              {editError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {editError}
                </div>
              ) : null}

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  value={karyawanEdit.email}
                  disabled
                  className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
                />
                <p className="mt-1 text-xs text-slate-400">
                  Email tidak dapat diubah.
                </p>
              </div>

              <div>
                <label htmlFor="edit-nama" className="block text-sm font-medium text-slate-700">
                  Nama Lengkap <span className="text-rose-600">*</span>
                </label>
                <input
                  id="edit-nama"
                  name="nama"
                  type="text"
                  required
                  defaultValue={karyawanEdit.nama}
                  disabled={isPending}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="edit-jabatan" className="block text-sm font-medium text-slate-700">
                  Jabatan
                </label>
                <input
                  id="edit-jabatan"
                  name="jabatan"
                  type="text"
                  defaultValue={karyawanEdit.jabatan}
                  disabled={isPending}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="edit-no-hp" className="block text-sm font-medium text-slate-700">
                  No. HP
                </label>
                <input
                  id="edit-no-hp"
                  name="no_hp"
                  type="tel"
                  defaultValue={karyawanEdit.no_hp}
                  disabled={isPending}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label htmlFor="edit-password" className="block text-sm font-medium text-slate-700">
                  Reset Password (Opsional)
                </label>
                <input
                  id="edit-password"
                  name="password"
                  type="password"
                  minLength={8}
                  disabled={isPending}
                  placeholder="Kosongkan jika tidak ingin mengganti password"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setKaryawanEdit(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-400"
                >
                  {isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Dialog Konfirmasi Hapus */}
      {karyawanHapus ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-modal-hapus"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="judul-modal-hapus" className="text-lg font-bold text-slate-900">
              Hapus Karyawan?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Anda yakin ingin menghapus{" "}
              <span className="font-semibold text-slate-900">
                {karyawanHapus.nama}
              </span>{" "}
              ({karyawanHapus.email || "tanpa email"})? Akun login, profil, dan
              seluruh data absensi/izin karyawan ini akan ikut terhapus permanen.
            </p>

            {hapusError ? (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {hapusError}
              </div>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setKaryawanHapus(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:bg-rose-400"
              >
                {isPending ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
