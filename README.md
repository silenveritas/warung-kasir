# WarungKasir

Kasir berbasis browser untuk pemilik warung: catat penjualan tunai, antrekan pembayaran QRIS, stok barang, dan tutup kas dalam satu aplikasi. Antarmuka tersedia dalam Bahasa Indonesia dan Inggris.

![Tampilan kasir WarungKasir dengan menu contoh bawaan](docs/preview.png)

*Screenshot aplikasi lokal dengan menu contoh bawaan. Data pada gambar bukan transaksi usaha nyata.*

## Fitur

- Keranjang belanja, barang dengan nominal khusus, uang diterima, dan perhitungan kembalian.
- Antrean QRIS yang dipisahkan dari pembayaran terverifikasi.
- Penjualan satuan dan paket seperti sachet atau renceng, dengan pengurangan stok berdasarkan jumlah unit.
- Pengelolaan menu, restock, dan perhitungan biaya modal rata-rata tertimbang.
- Ringkasan penjualan, biaya modal, laba kotor, serta riwayat tutup kas.
- Pratinjau struk dan pencetakan melalui dialog print browser.

Verifikasi QRIS dilakukan **secara manual oleh kasir** setelah memeriksa pembayaran. Aplikasi belum terhubung ke bank, penyedia QRIS, atau payment gateway.

## Jalankan lokal

Gunakan Node.js 22.12+ atau Node.js 24 dan npm.

```sh
git clone https://github.com/silenveritas/warung-kasir.git
cd warung-kasir
npm ci
npm run dev
```

Buka `http://localhost:3000`. Pilih bahasa pada panduan awal, sesuaikan menu dan harga, lalu coba transaksi dengan data contoh sebelum memakai data usaha.

Kode aplikasi saat ini tidak memanggil Gemini API; API key tidak diperlukan untuk alur kasir yang tersedia.

## Build dan pemeriksaan

```sh
npm run lint
npm run build
npm run preview
```

`lint` menjalankan pemeriksaan TypeScript. Hasil build tersedia di `dist/`; `preview` melayani hasil tersebut secara lokal. Untuk hosting, unggah isi `dist/` ke layanan static hosting.

## Penyimpanan data

Menu, pesanan, dan riwayat tutup kas disimpan di `localStorage` browser pada perangkat dan origin yang digunakan. Transaksi tidak memerlukan panggilan API, tetapi versi ini belum menyediakan service worker untuk menjamin aplikasi dapat dibuka ulang tanpa koneksi.

Menghapus data situs, memakai mode privat, atau berpindah browser/origin dapat membuat data tidak tersedia. Belum ada sinkronisasi server maupun ekspor cadangan data. Simpan pencatatan usaha terpisah sebelum mengandalkan aplikasi ini untuk operasional.

## Struktur

| Lokasi | Isi |
| --- | --- |
| `src/components/` | Kasir, antrean QRIS, pembukuan, menu, restock, dan struk. |
| `src/hooks/useWarungStore.ts` | State, penyimpanan lokal, transaksi, stok, dan tutup kas. |
| `src/data/defaultMenu.ts` | Menu contoh dan teks antarmuka dua bahasa. |
| `src/types/pos.ts` | Tipe data menu, pesanan, dan laporan. |

Pertanyaan atau laporan masalah dapat diajukan melalui [Issues](https://github.com/silenveritas/warung-kasir/issues). Sertakan langkah reproduksi dan data contoh, tanpa informasi pelanggan.
