# Dompetku — Money Tracker (PWA, offline-first)

App pencatat keuangan pribadi berbasis web dengan tampilan mobile. Bisa di-install ke Home Screen, tetap jalan saat **mode pesawat**, dan data tersinkron antara HP & laptop lewat Supabase.

## Fitur
- Catat pemasukan, pengeluaran, dan **transfer antar dompet** (Tunai, Bank, E-wallet)
- Dashboard: total saldo, ringkasan bulan ini, grafik pengeluaran per kategori
- Riwayat dengan filter bulan, tipe, dompet, dan pencarian
- **Budget bulanan per kategori** (+ salin dari bulan lalu)
- **Tips menabung/investasi rule-based** dari datamu: rasio tabungan, 50/30/20, dana darurat, kategori boros, budget hampir habis, urutan prioritas (edukasi umum, bukan nasihat berlisensi)
- Export **JSON** (backup, bisa di-import & otomatis merge) dan **CSV** (Excel/Sheets)
- Sinkronisasi otomatis + indikator status (tersinkron / antre / offline)

## Arsitektur singkat
```
UI (React) ──useLiveQuery──► IndexedDB (Dexie)  ◄── sumber data utama, jalan offline
                                  │  _dirty = 1 (antrian)
                         syncEngine (push → pull)
                                  │  HTTPS + JWT
                           Supabase Postgres (RLS)
```
- Semua tulis ke IndexedDB dulu → langsung tampil, lalu didorong ke Supabase saat online.
- Konflik diselesaikan **last-write-wins** berdasarkan `updated_at` (di client & di trigger server).
- Hapus = soft delete (`deleted_at`) supaya penghapusan ikut tersinkron ke device lain.
- Service Worker (vite-plugin-pwa) mem-precache seluruh app shell → app terbuka tanpa internet.
- Saldo dompet dihitung dari transaksi (tidak disimpan) → tidak pernah konflik.

## Setup

### 1. Supabase
1. Buat project di <https://supabase.com> (free tier cukup).
2. **SQL Editor** → tempel & jalankan isi [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), lalu [`0002_category_hidden.sql`](supabase/migrations/0002_category_hidden.sql) (berurutan).
3. **Authentication → Users → Add user** → buat akunmu (email + password, centang *Auto Confirm*).
4. **Authentication → Sign In / Providers → Email** → matikan **Allow new users to sign up** (app pribadi, tidak ada yang bisa daftar).
5. **Project Settings → API**: salin *Project URL* dan *anon public key*.

### 2. Lokal
```bash
cp .env.example .env   # isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
npm install
npm run dev            # http://localhost:5173
npm test               # unit test
npm run build && npm run preview   # uji PWA/offline (service worker hanya aktif di build)
```

### 3. Deploy ke Vercel
1. Push repo ke GitHub → **Vercel → Add New Project** → import repo (framework: Vite terdeteksi otomatis).
2. **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Deploy. `vercel.json` sudah mengatur SPA rewrite, security headers (CSP, HSTS, dll), dan cache service worker.
4. Di HP: buka URL Vercel → **Add to Home Screen** (Safari: Share → Add to Home Screen; Chrome: menu → Install app). Buka sekali saat online & login, setelah itu bisa dipakai offline.

## Keamanan
- **Anon key memang publik** (ada di bundle JS). Yang melindungi data adalah **Row Level Security**: setiap baris hanya bisa dibaca/ditulis oleh `auth.uid()` pemiliknya. Tidak ada policy DELETE; role `anon` tidak punya akses tabel.
- **Jangan pernah** memasukkan `service_role` key ke env frontend / Vercel.
- Trigger server menolak update yang lebih lama (`updated_at` lebih tua) dan melarang perubahan `user_id`.
- CSP ketat: script hanya dari origin sendiri, koneksi hanya ke `*.supabase.co`, tidak bisa di-embed iframe.
- Export CSV menetralkan formula injection (`=`, `+`, `-`, `@`).
- Logout menghapus seluruh data lokal di device (dengan peringatan jika ada perubahan yang belum tersinkron). Login akun lain di device yang sama otomatis membersihkan data akun sebelumnya.

## Catatan & batasan
- **Supabase free**: 500 MB DB (±1 juta transaksi). Project di-*pause* jika 7 hari tanpa aktivitas — data aman, tinggal *Restore* di dashboard. Free tier tidak punya backup harian → rutin **Export JSON**.
- **iOS Safari**: data website yang tidak dibuka 7 hari bisa dihapus; **install ke Home Screen** agar tidak berlaku. App juga meminta `navigator.storage.persist()`.
- Login pertama kali butuh internet. Setelah itu app tetap bisa dibuka offline walau token kedaluwarsa; sync jalan lagi saat online.
- LWW memakai jam device: jika jam HP/laptop sangat meleset, edit pada record yang sama di dua device bisa "kalah". Pastikan jam otomatis aktif.

## Struktur
```
src/
  app/        AuthProvider, Layout (header + bottom nav), hooks
  components/ UI primitives, Sheet, MonthPicker
  features/   dashboard, transactions, wallets, categories, budgets, insights, settings, auth
  lib/        db (Dexie), repo (tulis lokal), balance, money, dates, supabase, session
  sync/       syncEngine, merge (LWW), backup (JSON/CSV)
supabase/migrations/0001_init.sql
vercel.json
```
