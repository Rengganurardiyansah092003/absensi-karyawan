import type { SupabaseClient } from "@supabase/supabase-js";
import { getJakartaNowParts, getMonthRange, pad2 } from "@/lib/datetime";

export type KaryawanOption = {
  id: string;
  nama: string;
  jabatan: string;
};

export type RekapBulananRow = {
  userId: string;
  nama: string;
  jabatan: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  cuti: number;
  alpa: number;
};

// Mengambil daftar karyawan untuk dropdown filter (urut nama A-Z)
export async function getDaftarKaryawan(
  supabase: SupabaseClient
): Promise<KaryawanOption[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nama, jabatan")
    .eq("role", "karyawan")
    .order("nama", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat daftar karyawan: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    nama: row.nama || "Karyawan",
    jabatan: row.jabatan ?? "",
  }));
}

// Menghitung rekap absensi & izin bulanan per karyawan tanpa query N+1 (maksimal 3 query)
export async function getRekapBulanan(
  supabase: SupabaseClient,
  options: {
    year: number;
    month: number;
    userId?: string;
  }
): Promise<RekapBulananRow[]> {
  const { year, month, userId } = options;
  const { startStr, endStr, lastDay } = getMonthRange(year, month);

  let profilesQuery = supabase
    .from("profiles")
    .select("id, nama, jabatan")
    .eq("role", "karyawan")
    .order("nama", { ascending: true });

  let attendancesQuery = supabase
    .from("attendances")
    .select("user_id, tanggal, status")
    .gte("tanggal", startStr)
    .lte("tanggal", endStr);

  let leavesQuery = supabase
    .from("leave_requests")
    .select("user_id, jenis, tanggal_mulai, tanggal_selesai")
    .eq("status", "disetujui")
    .lte("tanggal_mulai", endStr)
    .gte("tanggal_selesai", startStr);

  if (userId) {
    profilesQuery = profilesQuery.eq("id", userId);
    attendancesQuery = attendancesQuery.eq("user_id", userId);
    leavesQuery = leavesQuery.eq("user_id", userId);
  }

  const [
    { data: profiles, error: profileErr },
    { data: attendances, error: attErr },
    { data: leaves, error: leaveErr },
  ] = await Promise.all([profilesQuery, attendancesQuery, leavesQuery]);

  if (profileErr) {
    throw new Error(`Gagal memuat data karyawan: ${profileErr.message}`);
  }
  if (attErr) {
    throw new Error(`Gagal memuat data absensi: ${attErr.message}`);
  }
  if (leaveErr) {
    throw new Error(`Gagal memuat data izin: ${leaveErr.message}`);
  }

  // Kelompokkan data absensi per user_id di memori
  const attendanceMap = new Map<
    string,
    { hadir: number; terlambat: number; dates: Set<string> }
  >();

  for (const att of attendances ?? []) {
    let entry = attendanceMap.get(att.user_id);
    if (!entry) {
      entry = { hadir: 0, terlambat: 0, dates: new Set<string>() };
      attendanceMap.set(att.user_id, entry);
    }
    entry.dates.add(att.tanggal);
    if (att.status === "terlambat") {
      entry.terlambat += 1;
    } else {
      entry.hadir += 1;
    }
  }

  // Kelompokkan tanggal izin/sakit/cuti disetujui per user_id di memori
  const leaveMap = new Map<
    string,
    {
      allDates: Set<string>;
      izinDates: Set<string>;
      sakitDates: Set<string>;
      cutiDates: Set<string>;
    }
  >();

  for (const lv of leaves ?? []) {
    let entry = leaveMap.get(lv.user_id);
    if (!entry) {
      entry = {
        allDates: new Set<string>(),
        izinDates: new Set<string>(),
        sakitDates: new Set<string>(),
        cutiDates: new Set<string>(),
      };
      leaveMap.set(lv.user_id, entry);
    }

    const mulai = lv.tanggal_mulai > startStr ? lv.tanggal_mulai : startStr;
    const selesai = lv.tanggal_selesai < endStr ? lv.tanggal_selesai : endStr;
    const startDay = Number(mulai.slice(8, 10));
    const endDay = Math.min(lastDay, Number(selesai.slice(8, 10)));

    for (let d = startDay; d <= endDay; d += 1) {
      const dateStr = `${year}-${pad2(month)}-${pad2(d)}`;
      entry.allDates.add(dateStr);
      if (lv.jenis === "sakit") {
        entry.sakitDates.add(dateStr);
      } else if (lv.jenis === "cuti") {
        entry.cutiDates.add(dateStr);
      } else {
        entry.izinDates.add(dateStr);
      }
    }
  }

  // Tentukan batas hari kerja (Senin-Jumat) yang sudah lewat pada zona waktu Asia/Jakarta
  const jakartaNow = getJakartaNowParts();
  let maxPassedDay = 0;
  if (year < jakartaNow.year || (year === jakartaNow.year && month < jakartaNow.month)) {
    maxPassedDay = lastDay;
  } else if (year === jakartaNow.year && month === jakartaNow.month) {
    maxPassedDay = jakartaNow.day - 1;
  }

  const passedWorkdays: string[] = [];
  for (let d = 1; d <= maxPassedDay; d += 1) {
    const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    if (dow >= 1 && dow <= 5) {
      passedWorkdays.push(`${year}-${pad2(month)}-${pad2(d)}`);
    }
  }

  return (profiles ?? []).map((p) => {
    const att = attendanceMap.get(p.id);
    const lv = leaveMap.get(p.id);

    let alpa = 0;
    for (const workday of passedWorkdays) {
      const hasAtt = att?.dates.has(workday) ?? false;
      const hasLeave = lv?.allDates.has(workday) ?? false;
      if (!hasAtt && !hasLeave) {
        alpa += 1;
      }
    }

    return {
      userId: p.id,
      nama: p.nama || "Karyawan",
      jabatan: p.jabatan ?? "",
      hadir: att?.hadir ?? 0,
      terlambat: att?.terlambat ?? 0,
      izin: lv?.izinDates.size ?? 0,
      sakit: lv?.sakitDates.size ?? 0,
      cuti: lv?.cutiDates.size ?? 0,
      alpa,
    };
  });
}
