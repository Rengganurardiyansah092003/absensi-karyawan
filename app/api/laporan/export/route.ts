import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  formatTanggalIndo,
  formatWaktuWIB,
  getJakartaNowParts,
  NAMA_BULAN,
  pad2,
} from "@/lib/datetime";
import { getRekapBulanan } from "@/lib/laporan";

// Route Handler khusus admin untuk mengekspor rekap bulanan ke file Excel (.xlsx)
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya admin yang dapat mengekspor laporan." },
      { status: 403 }
    );
  }

  const jakartaNow = getJakartaNowParts();
  const { searchParams } = request.nextUrl;

  const parsedBulan = Number.parseInt(searchParams.get("bulan") ?? "", 10);
  const parsedTahun = Number.parseInt(searchParams.get("tahun") ?? "", 10);
  const userId = String(searchParams.get("userId") ?? "").trim() || undefined;

  const month =
    Number.isFinite(parsedBulan) && parsedBulan >= 1 && parsedBulan <= 12
      ? parsedBulan
      : jakartaNow.month;
  const year =
    Number.isFinite(parsedTahun) && parsedTahun >= 2000 && parsedTahun <= 2100
      ? parsedTahun
      : jakartaNow.year;

  try {
    const rows = await getRekapBulanan(supabase, { year, month, userId });
    const periodeLabel = `${NAMA_BULAN[month - 1]} ${year}`;
    const tanggalCetak = `${formatTanggalIndo(jakartaNow.dateStr)} pukul ${formatWaktuWIB(
      new Date().toISOString()
    )} WIB`;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "AbsensiKu";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Rekap Absensi");

    // Judul Laporan & Tanggal Cetak
    sheet.mergeCells("A1:I1");
    const titleCell = sheet.getCell("A1");
    titleCell.value = `Laporan Absensi Karyawan - ${periodeLabel}`;
    titleCell.font = { size: 14, bold: true, color: { argb: "FF0F172A" } };
    titleCell.alignment = { vertical: "middle", horizontal: "left" };
    sheet.getRow(1).height = 24;

    sheet.mergeCells("A2:I2");
    const dateCell = sheet.getCell("A2");
    dateCell.value = `Tanggal Cetak: ${tanggalCetak}`;
    dateCell.font = { size: 10, italic: true, color: { argb: "FF475569" } };
    sheet.getRow(2).height = 18;

    sheet.addRow([]);

    // Header Tabel
    const headerRow = sheet.addRow([
      "No",
      "Nama Karyawan",
      "Jabatan",
      "Hadir",
      "Terlambat",
      "Izin",
      "Sakit",
      "Cuti",
      "Alpa",
    ]);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E293B" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin", color: { argb: "FFCBD5E1" } },
        bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
        left: { style: "thin", color: { argb: "FFCBD5E1" } },
        right: { style: "thin", color: { argb: "FFCBD5E1" } },
      };
    });

    // Data Karyawan
    let totalHadir = 0;
    let totalTerlambat = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    let totalCuti = 0;
    let totalAlpa = 0;

    rows.forEach((row, index) => {
      totalHadir += row.hadir;
      totalTerlambat += row.terlambat;
      totalIzin += row.izin;
      totalSakit += row.sakit;
      totalCuti += row.cuti;
      totalAlpa += row.alpa;

      const dataRow = sheet.addRow([
        index + 1,
        row.nama,
        row.jabatan || "-",
        row.hadir,
        row.terlambat,
        row.izin,
        row.sakit,
        row.cuti,
        row.alpa,
      ]);

      dataRow.eachCell((cell, colNumber) => {
        cell.alignment = {
          vertical: "middle",
          horizontal: colNumber === 2 || colNumber === 3 ? "left" : "center",
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FFE2E8F0" } },
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
      });
    });

    // Baris Total
    if (rows.length > 0) {
      const totalRow = sheet.addRow([
        "",
        "Total",
        "",
        totalHadir,
        totalTerlambat,
        totalIzin,
        totalSakit,
        totalCuti,
        totalAlpa,
      ]);
      totalRow.eachCell((cell, colNumber) => {
        cell.font = { bold: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF1F5F9" },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: colNumber === 2 ? "left" : "center",
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FFCBD5E1" } },
          bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
          left: { style: "thin", color: { argb: "FFCBD5E1" } },
          right: { style: "thin", color: { argb: "FFCBD5E1" } },
        };
      });
    }

    sheet.columns = [
      { width: 6 },
      { width: 28 },
      { width: 22 },
      { width: 10 },
      { width: 12 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `laporan-absensi-${year}-${pad2(month)}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat file Excel.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
