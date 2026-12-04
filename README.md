# AbsensiKu — Aplikasi Absensi Karyawan

Aplikasi web manajemen absensi karyawan berbasis **Next.js (App Router)**, **Tailwind CSS**, dan **Supabase** (Auth, PostgreSQL, serta Row Level Security). Proyek ini dirancang rapi, responsif, dan aman untuk mendukung operasional absensi harian karyawan serta pemantauan oleh admin/HR.

---

## Fitur Utama per Peran

### 1. Karyawan (`/dashboard`)
- **Login & Proteksi Sesi:** Autentikasi email/password melalui Supabase Auth.
- **Absen Masuk & Pulang:** Waktu dan tanggal otomatis dihitung dari server dengan zona waktu `Asia/Jakarta` (WIB). Masuk lewat dari `08:00 WIB` otomatis tercatat berstatus **Terlambat**; sebelum/tepat `08:00 WIB` berstatus **Hadir**. Satu kali absen masuk per hari, absen pulang hanya setelah absen masuk.
- **Ringkasan Bulanan:** Kartu jumlah **Hadir**, **Terlambat**, **Izin** (berdasarkan pengajuan disetujui), dan **Alpa** (hari kerja Senin–Jumat yang sudah lewat tanpa absensi dan tanpa izin disetujui).
- **Riwayat Absensi (`/dashboard/riwayat`):** Tabel riwayat kehadiran dengan filter bulan dan tahun (format jam WIB `HH:mm`).
- **Pengajuan Izin/Sakit/Cuti (`/dashboard/izin`):** Form pengajuan dengan validasi tanggal, minimal alasan 10 karakter, anti-bentrok tanggal, serta pembatalan pengajuan yang masih berstatus `pending`.

### 2. Admin (`/admin`)
- **Dashboard Admin (`/admin`):** Ringkasan hari ini (total karyawan, hadir, terlambat, izin/sakit/cuti disetujui, belum absen), grafik batang kehadiran 7 hari terakhir, daftar pengajuan izin pending, dan tabel absensi hari ini.
- **Kelola Data Karyawan (`/admin/karyawan`):** Daftar karyawan dengan pencarian (nama/email) dan pagination (10 per halaman), tambah karyawan baru, edit profil + reset password opsional, serta hapus akun karyawan (dengan proteksi agar admin tidak dapat menghapus dirinya sendiri).
- **Data Absensi (`/admin/absensi`):** Tabel seluruh catatan absensi dengan filter tanggal dan karyawan, pagination 15 per halaman.
- **Persetujuan Izin (`/admin/izin`):** Filter status (`Semua`, `Pending`, `Disetujui`, `Ditolak`), badge jumlah pending di sidebar, dan tombol **Setujui** / **Tolak** dengan dialog konfirmasi.
- **Laporan Bulanan & Export (`/admin/laporan`):** Rekap hadir, terlambat, izin, sakit, cuti, dan alpa per karyawan dengan filter bulan, tahun, dan karyawan, serta tombol **Export Excel** (`.xlsx`) dan **Export PDF** (`.pdf`).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, React 19, TypeScript)
- **Styling:** Tailwind CSS v4
- **Backend & Database:** Supabase (Auth, PostgreSQL, Row Level Security)
- **Library Tambahan:** `@supabase/ssr`, `@supabase/supabase-js`, `recharts`, `exceljs`, `jspdf`, `jspdf-autotable`
- **Target Deploy:** Vercel

---

## Struktur Folder Singkat

Project ini **tidak menggunakan folder `src/`** — seluruh direktori berada langsung di root project:

```text
absensi-karyawan/
├── app/
│   ├── actions/            # Server Actions umum (logout)
│   ├── admin/              # Halaman & layout khusus admin (/admin/*)
│   ├── api/laporan/export/ # Route Handler export Excel (.xlsx)
│   ├── dashboard/          # Halaman & layout karyawan (/dashboard/*)
│   ├── login/              # Halaman login (/login)
│   ├── error.tsx           # Halaman error global
│   ├── icon.svg            # Favicon aplikasi
│   ├── not-found.tsx       # Halaman 404
│   └── page.tsx            # Redirect halaman utama sesuai login & role
├── components/             # Komponen UI client & navigasi
├── lib/
│   ├── supabase/           # Helper client.ts, server.ts, dan admin.ts (server-only)
│   ├── auth.ts             # Helper verifikasi user & role di server
│   ├── datetime.ts         # Helper tanggal & jam zona waktu Asia/Jakarta (WIB)
│   └── laporan.ts          # Query & perhitungan rekap bulanan (bebas N+1)
├── scripts/
│   └── seed-demo.ts        # Script pengisi data dummy demo (lokal)
├── supabase/
│   ├── schema.sql          # Skema tabel, trigger, fungsi helper, dan RLS dasar
│   └── tahap5.sql          # Migrasi policy DELETE pengajuan pending karyawan
├── proxy.ts                # Proteksi route Next.js 16 berbasis sesi & role
└── .env.example            # Contoh variabel environment
```

---

## Cara Instalasi Lokal

1. **Clone repositori & masuk ke folder proyek:**
   ```bash
   git clone <url-repositori-anda>
   cd absensi-karyawan
   ```

2. **Pasang dependensi:**
   ```bash
   npm install
   ```

3. **Buat proyek di Supabase:**
   - Masuk ke [Supabase Dashboard](https://supabase.com/dashboard) dan buat proyek baru.

4. **Jalankan SQL Schema & Migrasi secara berurutan:**
   - Buka **SQL Editor → New query** di Supabase Dashboard.
   - Salin dan jalankan isi file `supabase/schema.sql`.
   - Selanjutnya, salin dan jalankan isi file `supabase/tahap5.sql`.

5. **Siapkan file `.env.local`:**
   - Salin `.env.example` menjadi `.env.local`:
     ```bash
     cp .env.example .env.local
     ```
   - Isi nilai dari **Supabase Dashboard → Project Settings → API Keys**:
     - `NEXT_PUBLIC_SUPABASE_URL` → URL proyek Supabase Anda
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → **Publishable key** (`sb_publishable_...`) atau `anon public` key
     - `SUPABASE_SECRET_KEY` → **Secret key** (`sb_secret_...`) — *khusus server, jangan pernah memakai prefix `NEXT_PUBLIC_`*

6. **Buat akun Admin pertama:**
   - Buka **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
   - Masukkan email dan password untuk admin (centang **Auto Confirm User**).
   - Buka **Table Editor → `profiles`**, cari baris akun tersebut, isi kolom `nama`, lalu ubah kolom `role` dari `karyawan` menjadi `admin`.

7. **Jalankan script seed data demo (opsional untuk demo/portofolio):**
   ```bash
   npx tsx scripts/seed-demo.ts
   ```
   Script ini bersifat *idempotent* (aman dijalankan ulang tanpa menggandakan data) dan hanya untuk dijalankan di lingkungan lokal.

8. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Akun Demo

- **Admin:** Gunakan akun admin yang Anda buat pada langkah instalasi di atas (misalnya `admin@perusahaan.com` / `<password-admin-anda>`).
- **Karyawan (hasil `scripts/seed-demo.ts`):**
  - Email: `andi.pratama@absensi.test` *(atau `siti.rahma@absensi.test`, `budi.santoso@absensi.test`, `dewi.lestari@absensi.test`, `rizky.fauzan@absensi.test`, `nadia.putri@absensi.test`, `hendra.wijaya@absensi.test`, `putri.amalia@absensi.test`)*
  - Password: `DemoKaryawan123!`

---

## Screenshot & Link Demo

- **Link Demo (Live):** _Belum tersedia — isi dengan URL Vercel setelah deploy (mis. `https://absensiku-demo.vercel.app`)_
- **Screenshot Aplikasi:**
  - _[Tambahkan screenshot halaman Login]_
  - _[Tambahkan screenshot Dashboard Karyawan]_
  - _[Tambahkan screenshot Dashboard Admin & Laporan]_

---

## Catatan Keamanan

- **Row Level Security (RLS):** Aktif di tabel `profiles`, `attendances`, dan `leave_requests`. Karyawan hanya dapat membaca dan mengelola datanya sendiri, sedangkan admin memiliki akses pengelolaan sesuai kebijakan RLS.
- **Verifikasi Ganda di Server:** Proteksi route dilakukan di `proxy.ts` menggunakan `supabase.auth.getUser()`, dan setiap Server Action, Server Component, serta Route Handler (`/api/laporan/export`) tetap memverifikasi ulang identitas dan `role` user dari tabel `profiles`.
- **Kunci Rahasia Server:** `SUPABASE_SECRET_KEY` hanya digunakan di server (`lib/supabase/admin.ts` dengan `import "server-only"`) dan script seed lokal, tidak pernah diekspos ke bundle client.

---

## Persiapan Deploy ke Vercel

1. Push kode proyek ke GitHub/GitLab (pastikan `.env.local` **tidak** ikut ter-commit; sudah diabaikan oleh `.gitignore`).
2. Import repositori di [Vercel](https://vercel.com), dan pastikan **Root Directory** diarahkan ke folder proyek (`absensi-karyawan` jika berada di dalam monorepo).
3. Tambahkan **Environment Variables** berikut di **Vercel → Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SECRET_KEY`
4. Klik **Deploy**.
