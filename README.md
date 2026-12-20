# Hitung kalori

Aplikasi web penghitung kalori untuk HP, buat yang lagi diet (turun, jaga, atau naik berat badan).

## Fitur

- **Onboarding:** isi jenis kelamin, umur, tinggi, berat, dan aktivitas. Aplikasi menghitung BMI (batas Asia), kebutuhan kalori harian (Mifflin-St Jeor × faktor aktivitas), target kalori, dan target protein.
- **Tiga mode:** turunin, jaga, atau naikin berat. Pilih kecepatan atau tanggal target, lalu aplikasi kasih perkiraan kapan target tercapai.
- **Batas aman:**
  - Defisit maksimal 25% dari kebutuhan.
  - Target minimal 1.200 kkal (perempuan) atau 1.500 kkal (laki-laki).
  - Mode turun dimatikan untuk BMI di bawah 18,5, umur di bawah 18, atau hamil/menyusui.
- **Catat makanan dengan tiga cara:**
  - **Foto:** Claude menebak kalori dan protein. Hasilnya bisa diedit sebelum disimpan.
  - **Cari menu:** 8 menu yang sering dicari, tombol *Jelajahi semua menu* (sekitar 260 makanan Indonesia dalam 12 kategori), dan pencarian. Kalau makanan nggak ketemu, Claude yang menghitung dari nama makanannya.
  - **Manual.**
- **Protein tanpa nimbang:** kekurangan protein ditampilkan dalam porsi lauk, misalnya "≈ 2 potong ayam".
- **Timbang mingguan:** target dihitung ulang otomatis dari berat terbaru.
- **Laporan:** total kalori per hari, total dan rata-rata per minggu, rata-rata protein, dan riwayat berat badan.

## Struktur

```
public/index.html   aplikasinya (satu file)
src/index.js        Cloudflare Worker: endpoint POST /api/estimate yang memanggil Claude API
wrangler.jsonc      konfigurasi Worker (static assets, rate limit, model)
```

Halaman yang sama jalan di dua tempat:

- **Artifact claude.ai:** hitungan pakai Claude milik orang yang lagi buka, dan data tersimpan di akun claude.ai masing-masing.
- **Cloudflare:** hitungan lewat Worker ini, dibayar dari API key pemilik. Data tersimpan di browser HP masing-masing (`localStorage`).

## Deploy ke Cloudflare

Butuh Node.js 22.19 atau lebih baru, akun Cloudflare, dan API key Claude.

1. **Bikin API key Claude** di [platform.claude.com](https://platform.claude.com) (Console, akunnya terpisah dari claude.ai). Isi saldo di menu Billing. Disarankan pasang batas pengeluaran bulanan juga, supaya tagihan nggak bisa membengkak.
2. Clone repo ini lalu install dependensinya:
   ```
   git clone https://github.com/nabilapa/hitung-kalori.git
   cd hitung-kalori
   npm install
   ```
3. Login ke Cloudflare:
   ```
   npx wrangler login
   ```
4. Simpan API key sebagai secret. Key ini nggak masuk ke kode atau repo.
   ```
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
5. Deploy:
   ```
   npx wrangler deploy
   ```
   Wrangler bakal nampilin alamatnya, misalnya `https://hitung-kalori.<akun>.workers.dev`. Bisa juga dipasang di domain sendiri lewat dashboard Cloudflare.

Untuk coba di komputer sendiri: bikin file `.dev.vars` berisi `ANTHROPIC_API_KEY=...` (file ini sudah di-`.gitignore`), lalu jalankan `npm run dev`.

## Biaya dan pengaturan

- **Model:** diatur di `wrangler.jsonc` lewat variabel `MODEL`. Defaultnya `claude-opus-5-5`, yang paling akurat. Kalau mau jauh lebih murah, ganti ke `claude-haiku-5-5`, lalu deploy ulang.
- **Batas pemakaian:** tiap pengunjung (per IP) maksimal 10 hitungan per menit. Ubah di bagian `ratelimits` di `wrangler.jsonc`.
- **Kalau Claude menolak permintaan:** Worker pakai fallback bawaan Claude API (`fallbacks: "default"`), jadi permintaan dicoba ulang otomatis di model lain.
- Foto nggak disimpan di mana pun. Foto cuma dikirim ke Claude API untuk dihitung.

## Catatan

Angka kalori dan protein adalah perkiraan, bukan pengganti saran dokter atau ahli gizi.
