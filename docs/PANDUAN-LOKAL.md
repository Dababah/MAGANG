# Menjalankan Portal secara Lokal

Untuk menguji aplikasi tanpa akses data KAI, gunakan database Postgres lokal (Docker) atau project Supabase percobaan. Satu command menyiapkan empat role, relasi atasan-bawahan, dan formulir contoh. Data pegawai memakai awalan `LOCAL-`/`Contoh Lokal`; nomor formulir mengikuti revisi resmi `FR.SM/TI/018.004/10-2020`, tetapi isi formulir dan data lainnya tetap simulasi. Jangan pakai data contoh untuk kegiatan resmi.

## Setup Satu Kali

Buat database Postgres lokal (Docker) atau project Supabase percobaan:

```bash
# Opsi A: Docker Postgres lokal
docker run -d --name pernyataan-kai-local \
  -e POSTGRES_DB=pernyataan_kai_local \
  -e POSTGRES_PASSWORD=PASSWORD_ANDA \
  -p 5432:5432 postgres:16
```

Lalu di PowerShell:

```powershell
Set-Location "D:\MAGANG KAI"
$env:DATABASE_URL = "postgresql://postgres:PASSWORD_ANDA@localhost:5432/pernyataan_kai_local"
$env:NODE_ENV = "development"
npm run db:generate
npx prisma validate --schema prisma/schema.prisma
npx prisma db push --schema prisma/schema.prisma
$env:LOCAL_APP_PASSWORD = "PilihPasswordLokalYangKuat!"
npm run db:setup-local
Remove-Item Env:LOCAL_APP_PASSWORD
npm run dev
```

Atau, langsung tes dengan project Supabase percobaan (paling cepat untuk uji di perangkat lain):

1. Buat project Supabase di [supabase.com](https://supabase.com).
2. Di **Settings → Database** salin URI connection string, tambahkan `?schema=public&sslmode=require`.
3. Set `$env:DATABASE_URL` ke nilai tersebut, kemudian jalankan langkah `npm run db:generate` s.d. `npm run dev` di atas.

Password aplikasi pilihan Anda minimal 12 karakter dan dipakai oleh semua akun lokal. Jangan kirim password atau `.env` ke chat.

Command setup menolak berjalan kecuali `DATABASE_URL` menunjuk ke database percobaan. Karena URL diset hanya di sesi PowerShell ini, file `.env` tidak berubah.

Buka [http://localhost:3000/login](http://localhost:3000/login):

| Role          | NIPP lokal             |
| ------------- | ---------------------- |
| `PEKERJA`     | `LOCAL-PEKERJA-01`     |
| `ATASAN`      | `LOCAL-ATASAN-01`      |
| `ADMIN_TI`    | `LOCAL-ADMIN-TI-01`    |
| `SUPER_ADMIN` | `LOCAL-SUPER-ADMIN-01` |

Pada komputer lokal, lampiran disimpan secara privat di `.private/uploads` jika `BLOB_READ_WRITE_TOKEN` tidak diatur. Ini berlaku untuk `npm run dev` maupun `npm run start`, dan folder tersebut tidak dimasukkan ke Git. Jangan gunakan penyimpanan disk lokal untuk deployment serverless; Vercel memerlukan `BLOB_READ_WRITE_TOKEN`.

## Skenario Alur

1. Login sebagai pekerja, buat pernyataan, dan kirim untuk persetujuan.
2. Logout lalu login sebagai atasan; setujui satu pengajuan dan tolak pengajuan lain dengan catatan.
3. Login sebagai Admin TI; setujui pengajuan tahap TI. Login kembali sebagai pekerja, unduh PDF, bubuhkan tanda tangan secara fisik, lalu unggah scan PDF/foto dari daftar pernyataan.
4. Login kembali sebagai Admin TI; periksa scan dan pilih verifikasi untuk menyelesaikan arsip.
5. Login sebagai Super Admin; cek antrean, direktori pegawai, dan audit. Pastikan tidak bisa memutuskan dokumennya sendiri.
6. Uji batas akses dengan mencoba URL/API tanpa login dan memakai role yang tidak berwenang.

Teks formulir lokal sengaja menyebut `CONTOH LOKAL` dan bukan naskah resmi. Sebelum deployment untuk KAI, ganti data pegawai, role/relasi, nomor versi, teks ketentuan, serta konfigurasi database hanya melalui sumber dan proses yang disetujui.

## Setelah Selesai

Hentikan server dengan `Ctrl+C`, kemudian hapus override sementara:

```powershell
Remove-Item Env:DATABASE_URL
Remove-Item Env:NODE_ENV
```

Database contoh terpisah dari database lainnya dan tidak mengubah `.env`.
