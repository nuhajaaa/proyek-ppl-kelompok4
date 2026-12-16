# ANINDITA Creative Studio — Panduan Menjalankan & Login Admin

Aplikasi web full-stack **ANINDITA Creative Studio** menggunakan **Next.js (App Router + TypeScript)**, **Tailwind CSS**, dan **Supabase** (Database PostgreSQL, Auth, & Storage).

---

## 1. Prasyarat

- **Node.js** versi 20 atau lebih baru (`node -v`)
- **npm** (`npm -v`)
- Koneksi internet (untuk terhubung ke database, autentikasi, dan storage Supabase)

---

## 2. Konfigurasi Lingkungan (`.env.local`)

File `.env.local` di root proyek sudah dikonfigurasi untuk proyek Supabase `xcnhaxqlfxvmtbirmxvj`. Jika memindahkan proyek ke perangkat lain, pastikan file `.env.local` berisi:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xcnhaxqlfxvmtbirmxvj.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key-dari-supabase>
```

> Lihat contoh templat pada file `.env.example`.

---

## 3. Cara Running Aplikasi

### A. Mode Development (Disarankan saat mengembangkan)

1. Buka terminal (PowerShell / Command Prompt / Terminal VS Code) di folder proyek:
   ```powershell
   cd "d:\Kuliah Guweh\PENGEMBANGAN PERANGKAT LUNAK\Anindita rev"
   ```
2. *(Opsional — hanya jika folder `node_modules` belum ada)* Install dependensi:
   ```powershell
   npm install
   ```
3. Jalankan server development:
   ```powershell
   npm run dev
   ```
4. Tunggu hingga muncul keterangan `Ready` lalu buka di browser: **http://localhost:3000**

### B. Mode Production (Build Optimal)

```powershell
npm run build
npm run start
```

Untuk menghentikan server kapan saja, tekan **`Ctrl + C`** di terminal.

---

## 4. Daftar Halaman & Cek Koneksi

| Halaman / Endpoint | URL Lokal | Keterangan |
|---|---|---|
| Beranda | `http://localhost:3000` | Landing page studio, 6 layanan, showcase 3D, portofolio & formulir kolaborasi |
| Paket & Harga | `http://localhost:3000/paket-harga` | 3 paket bundling, 6 layanan satuan, filter kategori & FAQ |
| Portofolio & Testimoni | `http://localhost:3000/portofolio` | Metrik dampak, studi kasus terfilter & testimoni klien |
| Keranjang & Checkout WA | `http://localhost:3000/checkout` | Tambah layanan, hitung DP 50%, simpan order ke Supabase & kirim ke WhatsApp |
| Login Admin | `http://localhost:3000/admin/login` | Halaman masuk khusus admin |
| Admin Dashboard | `http://localhost:3000/admin` | Panel CMS lengkap (dilindungi Supabase Auth) |
| Cek Koneksi Supabase | `http://localhost:3000/api/health` | Mengembalikan `{"ok":true,"supabase":"connected"}` jika koneksi normal |

---

## 5. Cara Login Admin Dashboard

1. Pastikan server sudah berjalan (`npm run dev`).
2. Buka **http://localhost:3000/admin** (atau langsung ke **http://localhost:3000/admin/login**).
3. Masukkan kredensial akun admin yang terdaftar di Supabase Auth:
   - **Email Admin:** `aninditaspace05@gmail.com`
   - **Kata Sandi:** Kata sandi akun Supabase Auth Anda
4. Klik tombol **Masuk Dashboard**.

### Jika Lupa Kata Sandi Admin
1. Buka **Supabase Dashboard** → pilih proyek `nuhajaa` (`xcnhaxqlfxvmtbirmxvj`).
2. Masuk ke menu **Authentication** → **Users**.
3. Cari user `aninditaspace05@gmail.com`, lalu pilih **Send password recovery** atau ubah kata sandi dari menu aksi user.

### Cara Menambah Akun Admin Baru
1. Buat user baru di **Supabase Dashboard → Authentication → Users → Add user**.
2. Daftarkan user tersebut ke tabel `public.admin_users` melalui **SQL Editor** Supabase:
   ```sql
   insert into public.admin_users (user_id, email, display_name, role_title)
   select id, email, 'Nama Admin', 'Studio Manager'
   from auth.users
   where email = 'email-admin-baru@domain.com'
   on conflict (user_id) do nothing;
   ```
   *(Hanya akun yang terdaftar di tabel `public.admin_users` yang memiliki izin membuka `/admin` dan mengubah data melalui RLS Supabase).*

---

## 6. Fitur di Admin Dashboard (`/admin`)

- **Ringkasan:** Statistik KPI realtime (Pesanan Aktif, Total Omzet, Menunggu Revisi, Pesan Kolaborasi) dan grafik permintaan layanan.
- **Pesanan Masuk:** Cari pesanan, filter status, ubah tahapan (`Menunggu DP`, `Proses Produksi`, `Revisi`, `Selesai`, `Dibatalkan`), buka link Google Drive klien, dan follow-up langsung ke WhatsApp.
- **Paket & Harga:** Tambah, edit (judul, subjudul, deskripsi, harga, estimasi, daftar fitur), hapus, serta aktifkan/nonaktifkan paket bundling maupun layanan satuan.
- **Portofolio & Testimoni:** Tambah, edit, dan hapus studi kasus & testimoni termasuk unggah/ganti foto proyek dan avatar klien langsung ke Supabase Storage (`media`), serta pilih karya yang tampil di Beranda.
- **Pesan Kolaborasi:** Kelola pesan dari formulir footer *"Halo, mari berkolaborasi."* dan balas langsung via WhatsApp.
- **Konten & Tampilan Web (All-in-One Asset Editor):**
  - **Foto & Aset Media:** Ganti/unggah logo utama beserta ukurannya dan seluruh 6 foto utama Beranda (Latar Hero, Seksi Edit Video & Feed, Seksi 3D Animasi, Seksi Videografi & Fotografi, Banner Pendekatan Kreatif, dan Seksi Tentang ANINDITA) langsung ke Supabase Storage.
  - **Teks Website Utama:** Sunting seluruh teks di setiap seksi halaman utama (Header CTA, Hero, Daftar Software, Edit Video & Feed, Intro Layanan, 3D Animasi, Videografi & Fotografi, Banner, Tentang ANINDITA, Intro Portofolio, dan Footer).
  - **Sub-Halaman & Metrik:** Sunting 3 angka metrik dampak (`140+`, `4.9 / 5`, `3.2x`) serta teks hero halaman Paket & Harga, Portofolio, dan Checkout.
  - **Identitas & Tema:** Ubah nomor WhatsApp checkout, email, media sosial, palet warna, pasangan font, gaya sudut tombol/kartu, kapasitas studio, dan visibilitas seksi.

---

## 7. Daftar Tabel Supabase (`public`)

Skema migrasi tersimpan di folder `supabase/migrations/`:
- `admin_users` — Daftar user dengan hak akses admin
- `site_content` — Konfigurasi konten, kontak, dan tema website
- `services` — Katalog paket bundling dan layanan satuan
- `portfolio` — Data portofolio dan studi kasus
- `testimonials` — Ulasan klien
- `faqs` — Pertanyaan yang sering diajukan
- `orders` — Pesanan masuk dari halaman Checkout WhatsApp
- `inquiries` — Pesan masuk dari formulir kolaborasi footer
