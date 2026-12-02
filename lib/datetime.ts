// Helper tanggal dan waktu dengan zona waktu server Asia/Jakarta (WIB)

export type JakartaDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateStr: string; // Format YYYY-MM-DD
};

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

// Mengambil komponen tanggal & jam saat ini dalam zona waktu Asia/Jakarta
export function getJakartaNowParts(date: Date = new Date()): JakartaDateParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const getNum = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");

  const year = getNum("year");
  const month = getNum("month");
  const day = getNum("day");
  const hour = getNum("hour");
  const minute = getNum("minute");
  const second = getNum("second");

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateStr: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

// Menentukan status absen masuk: <= 08:00 WIB -> "hadir", setelah 08:00 WIB -> "terlambat"
export function tentukanStatusMasuk(parts: JakartaDateParts): "hadir" | "terlambat" {
  if (parts.hour < 8 || (parts.hour === 8 && parts.minute === 0)) {
    return "hadir";
  }
  return "terlambat";
}

// Memformat timestamp ISO menjadi HH:mm (WIB)
export function formatWaktuWIB(isoString: string | null | undefined): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

// Memformat string YYYY-MM-DD menjadi tanggal lengkap bahasa Indonesia
export function formatTanggalIndo(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;

  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(utcDate);
}

// Menghitung rentang YYYY-MM-DD awal dan akhir untuk bulan & tahun tertentu
export function getMonthRange(year: number, month: number) {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startStr: `${year}-${pad2(month)}-01`,
    endStr: `${year}-${pad2(month)}-${pad2(lastDay)}`,
    lastDay,
  };
}

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
