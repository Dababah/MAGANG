import PDFDocument from "pdfkit";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getPdfAccessScope } from "@/lib/auth/scope";

type RouteContext = { params: Promise<{ id: string }> };

type StatementDocument = {
  noRef: string | null;
  tanggal: Date;
  businessArea: string;
  namaLengkap: string;
  nipp: string;
  jabatan: string;
  tempatKedudukan: string;
  alasan: string;
  tandaTangan: string | null;
  formVersion: {
    nomorDokumen: string;
    versi: string;
    tanggalTerbit: Date;
    teksKetentuan: string;
  };
};

function formatJakartaDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatStatementDate(date: Date) {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;
  return `Pada hari ini, tanggal ${day} bulan ${month} tahun ${year}.`;
}

function formatPlaceDate(date: Date, place: string) {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;
  return `${safePdfText(place)}, ${day} ${month} ${year}`;
}

function safePdfText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[–—−]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, "?");
}

function fitTextToHeight(
  document: PDFKit.PDFDocument,
  value: string,
  width: number,
  height: number,
  fontSize: number,
) {
  let text = safePdfText(value);
  while (
    text.length > 0 &&
    document.fontSize(fontSize).heightOfString(text, { width, lineGap: 1 }) >
      height
  ) {
    text = `${text.slice(0, Math.max(0, text.length - 24)).trimEnd()}...`;
  }
  return text;
}

function drawHeader(
  document: PDFKit.PDFDocument,
  formVersion: StatementDocument["formVersion"],
) {
  const x = 32;
  const y = 22;
  const width = 531;
  const height = 56;
  const logoColumn = 78;
  const titleColumn = 220;
  const detailsX = x + logoColumn + titleColumn;

  const detailRows = [
    ["Nomor", formVersion.nomorDokumen],
    ["Tanggal Terbit", formatJakartaDate(formVersion.tanggalTerbit)],
    ["Versi", formVersion.versi],
  ];
  const detailRowHeight = height / detailRows.length;

  document.save();
  document.lineWidth(0.55).strokeColor("#555555").fillColor("#222222");
  document.rect(x, y, width, height).stroke();
  document
    .moveTo(x + logoColumn, y)
    .lineTo(x + logoColumn, y + height)
    .stroke();
  document
    .moveTo(detailsX, y)
    .lineTo(detailsX, y + height)
    .stroke();
  document
    .moveTo(x, y + 28)
    .lineTo(detailsX, y + 28)
    .stroke();
  detailRows.forEach((_, index) => {
    if (index === 0) return;
    document
      .moveTo(detailsX, y + index * detailRowHeight)
      .lineTo(x + width, y + index * detailRowHeight)
      .stroke();
  });

  document.image(
    path.join(
      process.cwd(),
      "assets",
      "pt-kai-kereta-api-indonesia-2020-seeklogo.png",
    ),
    x + 6,
    y + 4,
    { fit: [66, 24], align: "center", valign: "center" },
  );
  document
    .lineWidth(0.45)
    .strokeColor("#c7a900")
    .rect(x + 8, y + 34, 62, 14)
    .stroke();
  document
    .font("Helvetica")
    .fontSize(6)
    .fillColor("#c7a900")
    .text("TERBATAS", x + 8, y + 37, {
      width: 62,
      align: "center",
      ellipsis: true,
    });

  document
    .font("Helvetica-Bold")
    .fontSize(7)
    .fillColor("#222222")
    .text("PT KERETA API INDONESIA", x + logoColumn, y + 4, {
      width: titleColumn,
      align: "center",
    })
    .text("(PERSERO)", x + logoColumn, y + 12, {
      width: titleColumn,
      align: "center",
    })
    .font("Helvetica")
    .text("SISTEM INFORMASI", x + logoColumn, y + 20, {
      width: titleColumn,
      align: "center",
    })
    .font("Helvetica-Bold")
    .text("FORMULIR SURAT PERNYATAAN", x + logoColumn, y + 32, {
      width: titleColumn,
      align: "center",
    })
    .text("PEKERJA", x + logoColumn, y + 42, {
      width: titleColumn,
      align: "center",
    });

  detailRows.forEach(([label, value], index) => {
    const rowY = y + index * detailRowHeight + 3;
    document.font("Helvetica").fontSize(6.5).fillColor("#222222");
    document.text(label, detailsX + 4, rowY, { width: 54 });
    document.text(`: ${safePdfText(value)}`, detailsX + 60, rowY, {
      width: 123,
      ellipsis: true,
    });
  });
  document.restore();
}

function drawMetadata(
  document: PDFKit.PDFDocument,
  statement: StatementDocument,
) {
  const x = 38;
  const y = 92;
  const width = 180;
  const rowHeight = 13;
  const labelWidth = 72;
  const fields = [
    ["No. Ref", statement.noRef ?? "-"],
    ["Tanggal", formatJakartaDate(statement.tanggal)],
    ["Business Area", statement.businessArea],
  ];

  document.save().lineWidth(0.45).strokeColor("#666666");
  document.rect(x, y, width, rowHeight * fields.length).stroke();
  document
    .moveTo(x + labelWidth, y)
    .lineTo(x + labelWidth, y + rowHeight * fields.length)
    .stroke();
  for (let index = 1; index < fields.length; index += 1) {
    document
      .moveTo(x, y + rowHeight * index)
      .lineTo(x + width, y + rowHeight * index)
      .stroke();
  }
  fields.forEach(([label, value], index) => {
    const textY = y + index * rowHeight + 3.5;
    document.font("Helvetica").fontSize(7).fillColor("#222222");
    document.text(label, x + 4, textY, { width: labelWidth - 8 });
    document.text(`: ${safePdfText(value)}`, x + labelWidth + 4, textY, {
      width: width - labelWidth - 8,
      ellipsis: true,
    });
  });
  document.restore();
}

function drawTermsBox(document: PDFKit.PDFDocument) {
  const x = 38;
  const y = 475;
  const width = 519;
  const height = 335;
  const innerX = x + 12;
  const termsWidth = width - 24;
  const officialTerms = [
    "Semua perangkat keras yang digunakan dalam rangka dinas bagi pekerja di PT Kereta Api Indonesia (Persero) merupakan milik Perusahaan dan harus terinstall perangkat lunak yang berlisensi milik Perusahaan.",
    "Pekerja DILARANG melakukan instalasi perangkat lunak tidak berlisensi atau bajakan pada perangkat keras Perusahaan, instalasi perangkat lunak berlisensi milik Perusahaan dapat menghubungi unit Sistem Informasi di Daop/Divre/Balai Yasa atau unit IT Operation untuk unit kerja kantor pusat.",
    "Penggunaan perangkat lunak tidak berlisensi atau bajakan dapat membawa virus atau malware yang menimbulkan risiko keamanan dan memberikan citra negatif bagi Perusahaan.",
    "Pelanggaran terhadap penggunaan perangkat lunak tidak berlisensi atau bajakan dapat berakibat sanksi mulai dari denda hingga berisiko tuntutan hukum sesuai dengan peraturan perundang-undangan yang berlaku terkait Hak Cipta.",
  ];

  document.save().lineWidth(0.55).strokeColor("#333333");
  document.rect(x, y, width, height).stroke();
  document.font("Helvetica-Bold").fontSize(8).fillColor("#111111");
  document.text(
    "Ketentuan Perusahaan dan Peraturan Perundang-undangan:",
    innerX,
    y + 10,
    {
      width: termsWidth,
    },
  );

  let itemY = y + 28;
  const itemGap = 6;
  officialTerms.forEach((term, index) => {
    const bottom = y + height - 10;
    const text = `${String.fromCharCode(97 + index)}. ${term}`;
    const remaining = bottom - itemY;
    const wrapped =
      document
        .font("Helvetica")
        .fontSize(7)
        .heightOfString(safePdfText(text), { width: termsWidth, lineGap: 2 }) >
      remaining
        ? fitTextToHeight(document, text, termsWidth, remaining, 7)
        : text;
    document.font("Helvetica").fontSize(7).fillColor("#111111");
    document.text(safePdfText(wrapped), innerX, itemY, {
      width: termsWidth,
      lineGap: 2,
    });
    itemY = document.y + itemGap;
  });
  document.restore();
}

function drawFirstPage(
  document: PDFKit.PDFDocument,
  statement: StatementDocument,
) {
  const x = 38;
  const right = 557;
  drawHeader(document, statement.formVersion);
  drawMetadata(document, statement);

  let y = 150;
  const writeLine = (text: string, size = 8, width = right - x) => {
    document
      .font("Helvetica")
      .fontSize(size)
      .fillColor("#111111")
      .text(safePdfText(text), x, y, { width, lineGap: 1 });
    y = document.y;
  };

  writeLine(formatStatementDate(statement.tanggal));
  y += 10;
  writeLine("Dengan ini, saya yang bertandatangan di bawah ini:");
  const identity = [
    ["Nama Lengkap", statement.namaLengkap],
    ["NIPP", statement.nipp],
    ["Jabatan", statement.jabatan],
    ["Lokasi", statement.tempatKedudukan],
  ];
  identity.forEach(([label, value]) => {
    document.font("Helvetica").fontSize(7.5).fillColor("#111111");
    document.text(label, x, y, { width: 90 });
    document.text(`: ${safePdfText(value)}`, x + 92, y, { width: 390 });
    y += 11;
  });
  y += 2;
  writeLine(
    "menyatakan tidak bersedia dilaksanakan install/uninstall perangkat lunak dan bersedia menanggung segala konsekuensinya baik secara finansial maupun hukum sesuai peraturan perundangan yang berlaku.",
    7.5,
  );
  y += 10;
  writeLine("Alasan :");

  const reasonTop = y + 2;
  const reasonBottom = 335;
  document.save();
  document.font("Helvetica").fontSize(7.5).fillColor("#111111");
  const reasonWidth = right - x;
  const reasonHeight = reasonBottom - reasonTop - 2;
  const reasonText = fitTextToHeight(
    document,
    statement.alasan.replace(/\s*\n\s*/g, " "),
    reasonWidth,
    reasonHeight,
    7.5,
  );
  document.lineWidth(0.3).strokeColor("#555555");
  for (let lineY = reasonTop + 13; lineY < reasonBottom; lineY += 13) {
    document.moveTo(x, lineY).lineTo(right, lineY).stroke();
  }
  document.font("Helvetica").fontSize(7.5).fillColor("#111111");
  document.text(reasonText, x, reasonTop, {
    width: reasonWidth,
    lineGap: 2,
  });
  document.restore();

  document
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#111111")
    .text("Demikian, surat pernyataan ini dibuat.", x, 341, {
      width: right - x,
    });
  document
    .font("Helvetica")
    .fontSize(7.5)
    .text(
      formatPlaceDate(statement.tanggal, statement.tempatKedudukan),
      x + 230,
      350,
      { width: right - x - 230, align: "right" },
    );

  const signatureX = x + 24;
  const signatureY = 365;
  const signatureWidth = right - x - 48;
  const signatureHeight = 82;
  const center = signatureX + signatureWidth / 2;
  document.save().lineWidth(0.4).strokeColor("#666666");
  document
    .rect(signatureX, signatureY, signatureWidth, signatureHeight)
    .stroke();
  document
    .moveTo(center, signatureY)
    .lineTo(center, signatureY + signatureHeight)
    .stroke();
  document
    .moveTo(signatureX, signatureY + 12)
    .lineTo(signatureX + signatureWidth, signatureY + 12)
    .stroke();
  document
    .moveTo(signatureX, signatureY + 54)
    .lineTo(signatureX + signatureWidth, signatureY + 54)
    .stroke();
  document.font("Helvetica").fontSize(7).fillColor("#111111");
  document.text("Pekerja", center, signatureY + 2, {
    width: signatureWidth / 2,
    align: "center",
  });
  if (statement.tandaTangan) {
    try {
      const base64 = statement.tandaTangan.replace(
        /^data:image\/\w+;base64,/,
        "",
      );
      const signatureBuffer = Buffer.from(base64, "base64");
      document.image(signatureBuffer, center + 10, signatureY + 14, {
        fit: [signatureWidth / 2 - 20, 38],
        align: "center",
        valign: "center",
      });
    } catch {
      // Ignore invalid signature image
    }
  }
  document
    .font("Helvetica-Bold")
    .fontSize(7)
    .text(safePdfText(statement.namaLengkap), center, signatureY + 57, {
      width: signatureWidth / 2,
      align: "center",
      ellipsis: true,
    });
  document
    .font("Helvetica")
    .fontSize(7)
    .text("NIPP", center, signatureY + 67, {
      width: signatureWidth / 2,
      align: "center",
    });
  document
    .font("Helvetica-Bold")
    .fontSize(7)
    .text(safePdfText(statement.nipp), center, signatureY + 75, {
      width: signatureWidth / 2,
      align: "center",
    });
  document.restore();

  drawTermsBox(document);
}

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk untuk melanjutkan" },
      { status: 401 },
    );
  }

  const { id: rawId } = await params;
  const statementId = Number(rawId);
  if (!Number.isSafeInteger(statementId) || statementId < 1) {
    return NextResponse.json(
      { error: "Nomor pernyataan tidak valid" },
      { status: 400 },
    );
  }

  const scope = getPdfAccessScope(user);
  const statement = await prisma.statement.findFirst({
    where: { id: statementId, ...scope },
    include: {
      formVersion: true,
    },
  });

  if (!statement || statement.status === "DRAFT") {
    return NextResponse.json(
      { error: "Dokumen tidak ditemukan" },
      { status: 404 },
    );
  }

  const statementDocument: StatementDocument = {
    noRef: statement.noRef,
    tanggal: statement.submittedAt ?? statement.tanggal,
    businessArea: statement.businessArea,
    namaLengkap: statement.namaLengkap,
    nipp: statement.nipp,
    jabatan: statement.jabatan,
    tempatKedudukan: statement.tempatKedudukan,
    alasan: statement.alasan,
    tandaTangan: statement.tandaTangan,
    formVersion: {
      nomorDokumen: statement.formVersion.nomorDokumen,
      versi: statement.formVersion.versi,
      tanggalTerbit: statement.formVersion.tanggalTerbit,
      teksKetentuan: statement.formVersion.teksKetentuan,
    },
  };

  const document = new PDFDocument({
    size: "A4",
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    info: {
      Title: `Pernyataan ${statement.noRef}`,
      Subject: "Salinan UJI/operasional surat pernyataan pekerja",
      Author: "Portal Pernyataan KAI",
    },
  });
  const chunks: Buffer[] = [];
  const pdfBuffer = new Promise<Buffer>((resolve, reject) => {
    document.on("data", (chunk: Buffer) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);
  });

  drawFirstPage(document, statementDocument);
  document.end();

  const buffer = await pdfBuffer;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${statement.noRef}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
