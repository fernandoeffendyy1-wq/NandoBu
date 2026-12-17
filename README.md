# NandoGet

NandoGet adalah aplikasi pengelola keuangan pribadi untuk membantu mencatat pemasukan dan pengeluaran, memantau arus kas, mengatur target, dan merencanakan aktivitas finansial.

## Fitur saat ini
- Dashboard ringkasan saldo, pemasukan, pengeluaran, dan target tabungan
- Pencatatan transaksi pemasukan dan pengeluaran
- Riwayat transaksi
- To-do list dengan tambah tugas dan penanda selesai
- Papan Kanban awal
- Kalender aktivitas keuangan
- Ringkasan analisis dasar
- Penyimpanan transaksi dan tugas di browser menggunakan localStorage

## Menjalankan secara lokal
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Catatan data dan keamanan
Versi ini masih berjalan tanpa akun dan database cloud. Data disimpan pada browser/perangkat yang digunakan, sehingga belum tersinkron antarperangkat dan dapat hilang jika data situs/browser dihapus. Jangan gunakan data keuangan sensitif sebagai data produksi sampai autentikasi, database, backup, dan kebijakan keamanan diterapkan.
