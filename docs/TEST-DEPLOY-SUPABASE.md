# Test di Perangkat Lain via Vercel + Supabase

Panduan singkat untuk deploy portal ke Vercel dengan database Postgres (Supabase) tanpa instalasi di perangkat.

## 1. Buat Project Supabase

1. Daftar/login di <https://supabase.com>.
2. **Create new project** → pilih region terdekat dengan perangkat tes (Asia Tenggara → `Singapore`).
3. Setelah ready, buka **Project Settings → Database → Connection string (URI)** → salin.
4. Jika belum ada, tambahkan parameter query `?schema=public&sslmode=require` di akhir string.

## 2. Push Skema ke Supabase

Dari komputer yang punya kredensial:

```powershell
# Opsi A: langsung dari .env yang menunjuk Supabase
$env:DATABASE_URL = "postgresql://postgres:PASSWORD@db.<project-ref>.supabase.co:5432/postgres?schema=public&sslmode=require"
npm run db:generate
npx prisma db push --schema prisma/schema.prisma
npm run db:setup-local  # opsional, buat 4 akun contoh untuk tes
```

## 3. Deploy ke Vercel

1. Push repository ke GitHub (perhatikan `docs/DEPLOY-VERCEL-POSTGRES.md` langkah 1–2 sebelum commit; jangan commit `.env`).
2. Import repo ke <https://vercel.com/new>.
3. Vercel auto-detek `next` + `vercel.json`.
4. Di **Project Settings → Environment Variables** set:
   - `DATABASE_URL` → connection string Supabase (scope **Production + Preview**).
   - `BLOB_READ_WRITE_TOKEN` → token dari **Vercel → Storage → Blob** (bukan Supabase Storage).
5. Deploy.

## 4. Test di Perangkat Lain

Buka URL Vercel (mis. `https://magang-kai.vercel.app`) di HP/laptop lain. Login dengan NIPP + password dari `db:setup-local` (atau akun yang kamu provision secara resmi).

## Perhatian Penting

- **Vercel Blob ≠ Supabase Storage**. Jangan aktifkan Supabase Storage untuk lampiran; kode aplikasi sudah memakai `@vercel/blob`.
- Jangan set `NEXT_PUBLIC_SUPABASE_*` — tidak dipakai aplikasi ini.
- Prisma engine query di serverless: pastikan Vercel region-nya dekat Supabase (Singapore) agar latensi rendah.
- Untuk production, pisah project Supabase (Preview vs Production) dan jangan salin data KAI ke project percobaan.
