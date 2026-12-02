-- =============================================================================
-- Schema Database Aplikasi Absensi Karyawan
-- Jalankan seluruh script ini di SQL Editor Supabase (Dashboard -> SQL Editor)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABEL PROFILES
-- Menyimpan data profil karyawan/admin yang terhubung 1-to-1 dengan auth.users
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null default '',
  role text not null default 'karyawan' check (role in ('admin', 'karyawan')),
  jabatan text not null default '',
  no_hp text not null default '',
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. TABEL ATTENDANCES
-- Menyimpan catatan absensi harian (1 baris per user per tanggal)
-- -----------------------------------------------------------------------------
create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tanggal date not null default (now() at time zone 'Asia/Jakarta')::date,
  jam_masuk timestamptz not null default now(),
  jam_pulang timestamptz,
  status text not null check (status in ('hadir', 'terlambat')),
  created_at timestamptz not null default now(),
  unique (user_id, tanggal)
);

-- Index untuk mempercepat filter riwayat absensi per user dan tanggal
create index if not exists idx_attendances_user_tanggal
  on public.attendances (user_id, tanggal desc);

-- -----------------------------------------------------------------------------
-- 3. TABEL LEAVE_REQUESTS
-- Menyimpan pengajuan izin, sakit, atau cuti karyawan
-- -----------------------------------------------------------------------------
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tanggal_mulai date not null,
  tanggal_selesai date not null,
  jenis text not null check (jenis in ('izin', 'sakit', 'cuti')),
  alasan text not null,
  status text not null default 'pending' check (status in ('pending', 'disetujui', 'ditolak')),
  created_at timestamptz not null default now(),
  check (tanggal_selesai >= tanggal_mulai)
);

-- Index untuk mempercepat pencarian pengajuan izin per user
create index if not exists idx_leave_requests_user_id
  on public.leave_requests (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. FUNGSI HELPER (SECURITY DEFINER)
-- Mencegah rekursi tak terbatas saat policy RLS mengecek role pada tabel profiles
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Helper untuk mengambil role user saat ini tanpa memicu rekursi RLS
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- 5. TRIGGER OTOMATIS MEMBUAT PROFIL SAAT USER BARU MENDAFTAR
-- Role selalu diset 'karyawan' secara default agar aman dari manipulasi client
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, role, jabatan, no_hp)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nama'), ''), split_part(new.email, '@', 1), 'Karyawan'),
    'karyawan',
    coalesce(new.raw_user_meta_data->>'jabatan', ''),
    coalesce(new.raw_user_meta_data->>'no_hp', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger pengaman tambahan: user non-admin tidak boleh mengubah kolom role sendiri
create or replace function public.prevent_self_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() and new.role is distinct from old.role then
    raise exception 'Tidak diizinkan mengubah role sendiri';
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_before_update on public.profiles;
create trigger on_profile_before_update
  before update on public.profiles
  for each row execute function public.prevent_self_role_change();

-- -----------------------------------------------------------------------------
-- 6. AKTIFKAN ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.attendances enable row level security;
alter table public.leave_requests enable row level security;

-- -----------------------------------------------------------------------------
-- 7. POLICY RLS: PROFILES
-- -----------------------------------------------------------------------------
drop policy if exists "User baca profil sendiri atau admin baca semua" on public.profiles;
create policy "User baca profil sendiri atau admin baca semua"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Admin dapat menambah profil" on public.profiles;
create policy "Admin dapat menambah profil"
  on public.profiles
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "User ubah profil sendiri tanpa ubah role" on public.profiles;
create policy "User ubah profil sendiri tanpa ubah role"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_role());

drop policy if exists "Admin dapat mengubah semua profil" on public.profiles;
create policy "Admin dapat mengubah semua profil"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin dapat menghapus profil" on public.profiles;
create policy "Admin dapat menghapus profil"
  on public.profiles
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. POLICY RLS: ATTENDANCES
-- -----------------------------------------------------------------------------
drop policy if exists "Karyawan baca absensi sendiri atau admin baca semua" on public.attendances;
create policy "Karyawan baca absensi sendiri atau admin baca semua"
  on public.attendances
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Karyawan catat absensi miliknya sendiri" on public.attendances;
create policy "Karyawan catat absensi miliknya sendiri"
  on public.attendances
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Karyawan update absensi miliknya sendiri" on public.attendances;
create policy "Karyawan update absensi miliknya sendiri"
  on public.attendances
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 9. POLICY RLS: LEAVE_REQUESTS
-- -----------------------------------------------------------------------------
drop policy if exists "Karyawan baca izin sendiri atau admin baca semua" on public.leave_requests;
create policy "Karyawan baca izin sendiri atau admin baca semua"
  on public.leave_requests
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Karyawan ajukan izin miliknya sendiri" on public.leave_requests;
create policy "Karyawan ajukan izin miliknya sendiri"
  on public.leave_requests
  for insert
  to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admin dapat memperbarui status izin" on public.leave_requests;
create policy "Admin dapat memperbarui status izin"
  on public.leave_requests
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 10. HAK AKSES TABEL & FUNGSI UNTUK ROLE SUPABASE
-- Diperlukan agar role authenticated (sesuai RLS) dan service_role dapat mengakses tabel
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update on public.attendances to authenticated;
grant select, insert, update on public.leave_requests to authenticated;
grant all on public.profiles, public.attendances, public.leave_requests to service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.get_my_role() to authenticated, service_role;
