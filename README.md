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
  - **Cari menu:** paling atas ada makanan yang terakhir dan paling sering lo makan, lalu Makanan Tersimpan, lalu menu populer. Ada tombol *Jelajahi semua menu* (sekitar 260 makanan Indonesia dalam 12 kategori) dan pencarian. Kalau makanan nggak ketemu, Claude yang menghitung dari nama makanannya.
  - **Manual.** Hasil input manual dan hasil hitungan Claude bisa disimpan ke **Makanan Tersimpan**, jadi muncul lagi di pencarian.
- **Salin dari hari lain:** "Sama kayak kemarin" per waktu makan atau sehari penuh, dari 14 hari terakhir.
- **Edit item:** ketuk makanan yang sudah dicatat untuk ubah nama, porsi (0,5× sampai 3×), kalori, protein, atau waktu makan. Hapus dan ubah bisa dibatalkan.
- **Olahraga:** catat jenis dan durasi, kalori dihitung dari MET dan berat badan. 50% kalori olahraga ditambahkan ke jatah makan hari itu (perkiraan jam dan aplikasi biasanya kebesaran). Begitu olahraga dicatat, aktivitas dasar otomatis dihitung maksimal "Sedikit aktif" supaya nggak dihitung dua kali.
- **Strava** (versi Cloudflare saja): olahraga dari Strava, termasuk dari jam Garmin yang tersambung ke Strava, masuk otomatis.
- **Streak:** jumlah hari beruntun nyatet.
- **Protein tanpa nimbang:** kekurangan protein ditampilkan dalam porsi lauk, misalnya "≈ 2 potong ayam".
- **Timbang mingguan:** target dihitung dari rata-rata berat 7 hari terakhir, jadi naik-turun harian (air, isi perut) nggak bikin target loncat. Kalau 7 hari terakhir belum ada timbangan, dipakai berat terakhir.
- **Laporan:** total kalori per hari, total dan rata-rata per minggu, rata-rata protein, olahraga, dan grafik berat badan (1, 3, 6 bulan, atau semua) dengan garis target. Riwayat 400 hari terakhir bisa dibuka; data lama nggak dihapus.

## Struktur

```
public/index.html   aplikasinya (satu file)
src/index.js        Cloudflare Worker: endpoint POST /api/estimate yang memanggil Claude API
src/strava.js       sambungan Strava (OAuth dan ambil aktivitas)
wrangler.jsonc      konfigurasi Worker (static assets, rate limit, model)
PANDUAN.md          panduan deploy, update, dan Strava
```

Halaman yang sama jalan di dua tempat:

- **Artifact claude.ai:** hitungan pakai Claude milik orang yang lagi buka, dan data tersimpan di akun claude.ai masing-masing.
- **Cloudflare:** hitungan lewat Worker ini, dibayar dari API key pemilik. Data tersimpan di browser HP masing-masing (`localStorage`).

## Deploy ke Cloudflare

> Panduan lengkap langkah demi langkah (deploy pertama, update, sambung Strava dan Garmin, dan solusi masalah) ada di [PANDUAN.md](PANDUAN.md).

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

### Sambungkan Strava (opsional)

Kalau langkah ini dilewati, kotak Strava nggak muncul dan fitur lain tetap jalan.

1. Bikin aplikasi API di [strava.com/settings/api](https://www.strava.com/settings/api). Isi **Authorization Callback Domain** dengan domain aplikasi lo tanpa `https://`, misalnya `hitung-kalori.<akun>.workers.dev`.
2. Simpan Client ID dan Client Secret-nya sebagai secret:
   ```
   npx wrangler secret put STRAVA_CLIENT_ID
   npx wrangler secret put STRAVA_CLIENT_SECRET
   ```
3. Deploy ulang: `npx wrangler deploy`.

Cara kerjanya:
- Token Strava tiap user disimpan di cookie terenkripsi di browser user, bukan di server. Aktivitas cuma lewat Worker ke browser dan nggak disimpan.
- Aplikasi Strava baru hanya boleh dipakai sedikit orang (biasanya 1 akun, yaitu pemiliknya) sampai diajukan ke Strava untuk dipakai lebih banyak orang. Cek syarat terbaru di halaman developer Strava.
- Strava membatasi jumlah panggilan API per aplikasi per 15 menit dan per hari, dibagi semua user. Aplikasi sinkron otomatis maksimal sekali per 30 menit per hari yang dibuka.
- Panduan merek Strava minta tombol resmi "Connect with Strava" dan logo "Powered by Strava". Tombol di aplikasi ini masih teks biasa; ganti dengan aset resmi sebelum dipakai ramai.

Untuk coba di komputer sendiri: bikin file `.dev.vars` berisi `ANTHROPIC_API_KEY=...` (file ini sudah di-`.gitignore`), lalu jalankan `npm run dev`. Untuk Strava, tambahkan juga `STRAVA_CLIENT_ID` dan `STRAVA_CLIENT_SECRET` di file yang sama, dan set Callback Domain ke `localhost`.

## Biaya dan pengaturan

- **Model:** diatur di `wrangler.jsonc` lewat variabel `MODEL`. Defaultnya `claude-opus-5-5`, yang paling akurat. Kalau mau jauh lebih murah, ganti ke `claude-haiku-5-5`, lalu deploy ulang.
- **Batas pemakaian:** tiap pengunjung (per IP) maksimal 10 hitungan per menit. Ubah di bagian `ratelimits` di `wrangler.jsonc`.
- **Kalau Claude menolak permintaan:** Worker pakai fallback bawaan Claude API (`fallbacks: "default"`), jadi permintaan dicoba ulang otomatis di model lain.
- **Rate limit Strava:** permintaan aktivitas juga kena batas 10 per menit per IP.
- Foto nggak disimpan di mana pun. Foto cuma dikirim ke Claude API untuk dihitung.

## Catatan

Angka kalori dan protein adalah perkiraan, bukan pengganti saran dokter atau ahli gizi.
