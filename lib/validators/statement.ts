import { z } from "zod";

export const createStatementSchema = z.object({
  alasan: z
    .string()
    .trim()
    .min(10, "Alasan minimal 10 karakter")
    .max(5000, "Alasan maksimal 5.000 karakter"),
  noRef: z
    .string()
    .trim()
    .regex(/^PST-\d{4}-\d{2}-\d{4}$/, "Format No. Ref tidak valid: PST-YYYY-MM-NNNN")
    .optional(),
  formVersionId: z.number().int().positive(),
  namaLengkap: z.string().trim().min(1, "Nama lengkap wajib"),
  nipp: z.string().trim().min(1, "NIPP wajib"),
  jabatan: z.string().trim().min(1, "Jabatan wajib"),
  tempatKedudukan: z.string().trim().min(1, "Tempat kedudukan wajib"),
  tandaTanganBase64: z.string().min(10, "Tanda tangan wajib diisi"),
});

export const updateStatementSchema = z.object({
  alasan: z
    .string()
    .trim()
    .min(10, "Alasan minimal 10 karakter")
    .max(5000, "Alasan maksimal 5.000 karakter"),
  namaLengkap: z.string().trim().min(1, "Nama lengkap wajib"),
  nipp: z.string().trim().min(1, "NIPP wajib"),
  jabatan: z.string().trim().min(1, "Jabatan wajib"),
  tempatKedudukan: z.string().trim().min(1, "Tempat kedudukan wajib"),
  tandaTanganBase64: z.string().min(10, "Tanda tangan wajib diisi"),
});

export const statementStatusSchema = z.enum([
  "DRAFT",
  "DIAJUKAN",
  "DISETUJUI_ATASAN",
  "DISETUJUI_TI",
  "SELESAI",
  "DITOLAK",
]);
