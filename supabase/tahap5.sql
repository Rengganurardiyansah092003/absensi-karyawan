-- =============================================================================
-- Migrasi Tahap 5: Izin Pembatalan (DELETE) Pengajuan Izin oleh Karyawan
-- Jalankan script ini di SQL Editor Supabase (Dashboard -> SQL Editor)
-- =============================================================================

-- Berikan hak DELETE pada tabel leave_requests untuk user yang sudah login
grant delete on public.leave_requests to authenticated;

-- Policy RLS: karyawan hanya boleh menghapus pengajuan miliknya sendiri selama statusnya masih 'pending'
drop policy if exists "Karyawan batalkan izin pending miliknya sendiri" on public.leave_requests;
create policy "Karyawan batalkan izin pending miliknya sendiri"
  on public.leave_requests
  for delete
  to authenticated
  using (auth.uid() = user_id and status = 'pending');
