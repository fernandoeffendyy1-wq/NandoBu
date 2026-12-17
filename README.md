# NandoGet

NandoGet adalah aplikasi pengelola keuangan pribadi untuk membantu mencatat pemasukan dan pengeluaran, memantau arus kas, serta mengelola tugas keuangan.

## Fitur yang sudah terhubung
- Autentikasi email dan password (daftar, masuk, keluar) melalui Supabase Auth
- Transaksi pemasukan dan pengeluaran disimpan ke database Supabase
- Daftar tugas keuangan disimpan ke database dan status selesai dapat diperbarui
- Dashboard menghitung saldo, total pemasukan, dan pengeluaran dari data akun
- Kanban tugas dan daftar aktivitas
- Row Level Security (RLS) membatasi transaksi, tugas, dan anggaran berdasarkan `auth.uid() = user_id`

## Menjalankan secara lokal
```bash
npm install
npm run dev
```

Konfigurasi proyek Supabase NandoGet sudah tersedia sebagai nilai default publik di `src/lib/supabase.js`. Jika ingin menggantinya, salin `.env.example` menjadi `.env` dan atur:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Publishable key aman digunakan di browser selama RLS aktif. Jangan pernah memasukkan Supabase secret/service-role key ke frontend.

## Build
```bash
npm run build
```

## Catatan
- Jika konfirmasi email diaktifkan pada Supabase Auth, pengguna harus membuka email konfirmasi sebelum masuk.
- Data disimpan di cloud setelah pengguna login. Jangan gunakan akun/data produksi bersama orang lain.
- Fitur anggaran, transfer, sinkronisasi realtime, ekspor laporan, dan deployment publik masih perlu dikembangkan.
