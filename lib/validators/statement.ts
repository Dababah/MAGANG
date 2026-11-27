import { z } from "zod";

const namaLengkapSchema = z
  .string()
  .trim()
  .min(3, "Nama minimal 3 karakter")
  .max(120, "Nama maksimal 120 karakter")
  .regex(
    /^[A-Za-zÀ-ÿ'.\s]+$/,
    "Nama tidak boleh berisi angka atau simbol",
  );

const nippSchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}$/, "NIPP harus berupa 1-10 digit angka");

const jabatanSchema = z
  .string()
  .trim()
  .min(2, "Jabatan minimal 2 karakter")
  .max(120, "Jabatan maksimal 120 karakter");

const tempatKedudukanSchema = z
  .string()
  .trim()
  .min(2, "Tempat kedudukan minimal 2 karakter")
  .max(120, "Tempat kedudukan maksimal 120 karakter");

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
  namaLengkap: namaLengkapSchema,
  nipp: nippSchema,
  jabatan: jabatanSchema,
  tempatKedudukan: tempatKedudukanSchema,
  tandaTanganBase64: z.string().min(10, "Tanda tangan wajib diisi"),
});

export const updateStatementSchema = z.object({
  alasan: z
    .string()
    .trim()
    .min(10, "Alasan minimal 10 karakter")
    .max(5000, "Alasan maksimal 5.000 karakter"),
  namaLengkap: namaLengkapSchema,
  nipp: nippSchema,
  jabatan: jabatanSchema,
  tempatKedudukan: tempatKedudukanSchema,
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
