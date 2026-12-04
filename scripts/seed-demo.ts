import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// Memuat variabel dari .env.local secara aman tanpa menampilkan isinya
function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getJakartaTodayParts() {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hourCycle: "h23",
  });
  const parts = formatter.formatToParts(new Date());
  const getNum = (t: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === t)?.value ?? "0");

  return {
    year: getNum("year"),
    month: getNum("month"),
    day: getNum("day"),
  };
}

function addDaysUTC(
  year: number,
  month: number,
  day: number,
  offset: number
): { dateStr: string; dow: number } {
  const dt = new Date(Date.UTC(year, month - 1, day + offset));
  const y = dt.getUTCFullYear();
  const m = dt.getUTCMonth() + 1;
  const d = dt.getUTCDate();
  return {
    dateStr: `${y}-${pad2(m)}-${pad2(d)}`,
    dow: dt.getUTCDay(),
  };
}

const DEMO_PASSWORD = "DemoKaryawan123!";

const DEMO_KARYAWAN = [
  {
    nama: "Andi Pratama",
    email: "andi.pratama@absensi.test",
    jabatan: "Software Engineer",
    no_hp: "081234560001",
  },
  {
    nama: "Siti Rahma",
    email: "siti.rahma@absensi.test",
    jabatan: "UI/UX Designer",
    no_hp: "081234560002",
  },
  {
    nama: "Budi Santoso",
    email: "budi.santoso@absensi.test",
    jabatan: "Staff HR",
    no_hp: "081234560003",
  },
  {
    nama: "Dewi Lestari",
    email: "dewi.lestari@absensi.test",
    jabatan: "Finance & Accounting",
    no_hp: "081234560004",
  },
  {
    nama: "Rizky Fauzan",
    email: "rizky.fauzan@absensi.test",
    jabatan: "Digital Marketing",
    no_hp: "081234560005",
  },
  {
    nama: "Nadia Putri",
    email: "nadia.putri@absensi.test",
    jabatan: "QA Engineer",
    no_hp: "081234560006",
  },
  {
    nama: "Hendra Wijaya",
    email: "hendra.wijaya@absensi.test",
    jabatan: "IT Support",
    no_hp: "081234560007",
  },
  {
    nama: "Putri Amalia",
    email: "putri.amalia@absensi.test",
    jabatan: "Customer Success",
    no_hp: "081234560008",
  },
];

async function main() {
  loadLocalEnv();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diisi di .env.local sebelum menjalankan seed."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log("Memulai seed data demo AbsensiKu...");

  // 1. Ambil daftar user yang sudah ada agar idempotent
  const existingEmailMap = new Map<string, string>();
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) {
      throw new Error(`Gagal membaca auth.users: ${error.message}`);
    }
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email && u.id) {
        existingEmailMap.set(u.email.toLowerCase(), u.id);
      }
    }
    if (users.length < 1000) break;
    page += 1;
  }

  // 2. Buat atau perbarui 8 karyawan dummy
  const userIds: string[] = [];
  let createdCount = 0;

  for (const k of DEMO_KARYAWAN) {
    let uid = existingEmailMap.get(k.email.toLowerCase());

    if (!uid) {
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: k.email,
          password: DEMO_PASSWORD,
          email_confirm: true,
          user_metadata: {
            nama: k.nama,
            jabatan: k.jabatan,
            no_hp: k.no_hp,
          },
        });

      if (createErr || !created.user) {
        throw new Error(`Gagal membuat ${k.email}: ${createErr?.message}`);
      }
      uid = created.user.id;
      createdCount += 1;
    }

    const { error: upsertErr } = await supabase.from("profiles").upsert({
      id: uid,
      nama: k.nama,
      role: "karyawan",
      jabatan: k.jabatan,
      no_hp: k.no_hp,
    });

    if (upsertErr) {
      throw new Error(`Gagal menyimpan profil ${k.nama}: ${upsertErr.message}`);
    }

    userIds.push(uid);
  }

  console.log(
    `Karyawan dummy siap: ${userIds.length} total (${createdCount} baru dibuat).`
  );

  // 3. Kumpulkan hari kerja (Senin-Jumat) selama 30 hari terakhir (sampai kemarin WIB)
  const today = getJakartaTodayParts();
  const pastWorkdays: string[] = [];
  for (let offset = -30; offset <= -1; offset += 1) {
    const { dateStr, dow } = addDaysUTC(
      today.year,
      today.month,
      today.day,
      offset
    );
    if (dow >= 1 && dow <= 5) {
      pastWorkdays.push(dateStr);
    }
  }

  const upcomingWorkdays: string[] = [];
  for (let offset = 1; offset <= 10; offset += 1) {
    const { dateStr, dow } = addDaysUTC(
      today.year,
      today.month,
      today.day,
      offset
    );
    if (dow >= 1 && dow <= 5) {
      upcomingWorkdays.push(dateStr);
    }
  }

  // 4. Siapkan pengajuan izin/sakit/cuti dummy (disetujui + pending) secara idempotent
  type SeedLeave = {
    userIndex: number;
    tanggal_mulai: string;
    tanggal_selesai: string;
    jenis: "izin" | "sakit" | "cuti";
    alasan: string;
    status: "disetujui" | "pending";
  };

  const demoLeaves: SeedLeave[] = [];
  if (pastWorkdays.length >= 12) {
    demoLeaves.push(
      {
        userIndex: 1,
        tanggal_mulai: pastWorkdays[3],
        tanggal_selesai: pastWorkdays[4],
        jenis: "sakit",
        alasan: "Demam tinggi dan disarankan dokter untuk istirahat dua hari.",
        status: "disetujui",
      },
      {
        userIndex: 3,
        tanggal_mulai: pastWorkdays[7],
        tanggal_selesai: pastWorkdays[7],
        jenis: "izin",
        alasan: "Mengurus perpanjangan dokumen kependudukan di kantor kelurahan.",
        status: "disetujui",
      },
      {
        userIndex: 5,
        tanggal_mulai: pastWorkdays[10],
        tanggal_selesai: pastWorkdays[11],
        jenis: "cuti",
        alasan: "Cuti tahunan untuk menghadiri acara keluarga di luar kota.",
        status: "disetujui",
      }
    );
  }

  if (upcomingWorkdays.length >= 4) {
    demoLeaves.push(
      {
        userIndex: 0,
        tanggal_mulai: upcomingWorkdays[0],
        tanggal_selesai: upcomingWorkdays[0],
        jenis: "izin",
        alasan: "Keperluan keluarga mendadak pada pagi hingga siang hari.",
        status: "pending",
      },
      {
        userIndex: 2,
        tanggal_mulai: upcomingWorkdays[1],
        tanggal_selesai: upcomingWorkdays[2],
        jenis: "cuti",
        alasan: "Mengajukan cuti tahunan untuk keperluan pribadi di kampung halaman.",
        status: "pending",
      },
      {
        userIndex: 6,
        tanggal_mulai: upcomingWorkdays[3],
        tanggal_selesai: upcomingWorkdays[3],
        jenis: "sakit",
        alasan: "Jadwal kontrol kesehatan rutin di rumah sakit pada pagi hari.",
        status: "pending",
      }
    );
  }

  // Ambil leave_requests yang sudah ada milik user demo agar tidak duplikat
  const { data: existingLeaves, error: fetchLeavesErr } = await supabase
    .from("leave_requests")
    .select("user_id, tanggal_mulai, tanggal_selesai")
    .in("user_id", userIds);

  if (fetchLeavesErr) {
    throw new Error(`Gagal memeriksa pengajuan izin: ${fetchLeavesErr.message}`);
  }

  const existingLeaveKeys = new Set(
    (existingLeaves ?? []).map(
      (l) => `${l.user_id}|${l.tanggal_mulai}|${l.tanggal_selesai}`
    )
  );

  const leavesToInsert = demoLeaves
    .map((item) => ({
      user_id: userIds[item.userIndex],
      tanggal_mulai: item.tanggal_mulai,
      tanggal_selesai: item.tanggal_selesai,
      jenis: item.jenis,
      alasan: item.alasan,
      status: item.status,
    }))
    .filter(
      (row) =>
        !existingLeaveKeys.has(
          `${row.user_id}|${row.tanggal_mulai}|${row.tanggal_selesai}`
        )
    );

  if (leavesToInsert.length > 0) {
    const { error: insertLeaveErr } = await supabase
      .from("leave_requests")
      .insert(leavesToInsert);
    if (insertLeaveErr) {
      throw new Error(`Gagal menyimpan izin demo: ${insertLeaveErr.message}`);
    }
  }

  // Kumpulkan tanggal izin disetujui per user agar tidak diisi absensi
  const approvedDatesByUser = new Map<string, Set<string>>();
  for (const lv of demoLeaves.filter((l) => l.status === "disetujui")) {
    const uid = userIds[lv.userIndex];
    let set = approvedDatesByUser.get(uid);
    if (!set) {
      set = new Set<string>();
      approvedDatesByUser.set(uid, set);
    }
    const startIdx = pastWorkdays.indexOf(lv.tanggal_mulai);
    const endIdx = pastWorkdays.indexOf(lv.tanggal_selesai);
    if (startIdx >= 0 && endIdx >= startIdx) {
      for (let i = startIdx; i <= endIdx; i += 1) {
        set.add(pastWorkdays[i]);
      }
    }
  }

  // 5. Bangun data absensi 1 bulan terakhir (deterministik & realistis)
  const attendanceRows: Array<{
    user_id: string;
    tanggal: string;
    jam_masuk: string;
    jam_pulang: string;
    status: "hadir" | "terlambat";
  }> = [];

  userIds.forEach((uid, userIdx) => {
    const approvedSet = approvedDatesByUser.get(uid);

    pastWorkdays.forEach((dateStr, dayIdx) => {
      if (approvedSet?.has(dateStr)) return;

      // Sisakan 1-2 hari tanpa keterangan (alpa) untuk variasi laporan
      if ((userIdx === 4 && dayIdx === 5) || (userIdx === 7 && dayIdx === 9)) {
        return;
      }

      const seed = (userIdx * 17 + dayIdx * 13) % 20;
      const isTerlambat = seed >= 17; // ~15% terlambat, ~85% hadir tepat waktu

      let jamMasukHour = 7;
      let jamMasukMinute = 25 + ((userIdx * 7 + dayIdx * 5) % 34); // 07:25 - 07:58
      let status: "hadir" | "terlambat" = "hadir";

      if (isTerlambat) {
        jamMasukHour = 8;
        jamMasukMinute = 5 + ((userIdx * 11 + dayIdx * 3) % 36); // 08:05 - 08:40
        status = "terlambat";
      }

      const jamPulangMinute = (userIdx * 9 + dayIdx * 7) % 38; // 17:00 - 17:37

      attendanceRows.push({
        user_id: uid,
        tanggal: dateStr,
        jam_masuk: `${dateStr}T${pad2(jamMasukHour)}:${pad2(jamMasukMinute)}:00+07:00`,
        jam_pulang: `${dateStr}T17:${pad2(jamPulangMinute)}:00+07:00`,
        status,
      });
    });
  });

  const { error: attUpsertErr } = await supabase
    .from("attendances")
    .upsert(attendanceRows, {
      onConflict: "user_id,tanggal",
      ignoreDuplicates: true,
    });

  if (attUpsertErr) {
    throw new Error(`Gagal menyimpan absensi demo: ${attUpsertErr.message}`);
  }

  console.log(
    `Seed selesai! ${attendanceRows.length} catatan absensi diproses (duplikat otomatis dilewati) dan ${leavesToInsert.length} pengajuan izin baru ditambahkan.`
  );
}

main().catch((err) => {
  console.error("Seed gagal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
