# Panduan Cloudflare dan Strava

Panduan langkah demi langkah untuk:

1. [Persiapan sekali saja](#1-persiapan-sekali-saja)
2. [Deploy pertama ke Cloudflare](#2-deploy-pertama-ke-cloudflare)
3. [Update aplikasi setelah ada perubahan di GitHub](#3-update-aplikasi-setelah-ada-perubahan-di-github)
4. [Sambungkan Strava (untuk pemilik aplikasi)](#4-sambungkan-strava-untuk-pemilik-aplikasi)
5. [Cara user menyambungkan Strava dan Garmin](#5-cara-user-menyambungkan-strava-dan-garmin)
6. [Kalau ada masalah](#6-kalau-ada-masalah)

Semua perintah dijalankan di terminal (PowerShell, Terminal di Mac, atau terminal di VS Code), dari dalam folder `hitung-kalori`.

---

## 1. Persiapan sekali saja

Yang dibutuhkan:

- **Node.js versi 22.19 atau lebih baru.** Cek dengan `node --version`. Kalau versinya lebih rendah, install versi LTS terbaru dari [nodejs.org](https://nodejs.org).
- **Git.** Cek dengan `git --version`.
- **Akun Cloudflare** (gratis cukup).
- **API key Claude** dari [platform.claude.com](https://platform.claude.com). Akunnya terpisah dari claude.ai.
  - Isi saldo di menu **Billing**.
  - Pasang **batas pengeluaran bulanan**, supaya tagihan nggak bisa membengkak.
  - Simpan key-nya baik-baik dan jangan dikirim lewat chat. Key cuma ditampilkan sekali.

---

## 2. Deploy pertama ke Cloudflare

1. Ambil kodenya:
   ```
   git clone https://github.com/nabilapa/hitung-kalori.git
   cd hitung-kalori
   npm install
   ```
2. Login ke Cloudflare. Browser akan terbuka; klik **Allow**.
   ```
   npx wrangler login
   ```
3. Simpan API key Claude sebagai secret. Saat diminta, tempel key-nya lalu Enter.
   ```
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   Kalau ini pertama kali, Wrangler mungkin bertanya apakah mau membuat Worker baru. Jawab **Y**.
4. Deploy:
   ```
   npx wrangler deploy
   ```
   Di akhir, Wrangler menampilkan alamat aplikasinya, misalnya `https://hitung-kalori.<nama-akun>.workers.dev`. Buka alamat itu di HP.

Opsional: pasang domain sendiri di dashboard Cloudflare → **Workers & Pages** → `hitung-kalori` → **Settings** → **Domains & Routes**.

---

## 3. Update aplikasi setelah ada perubahan di GitHub

Setiap kali ada versi baru di GitHub:

```
cd hitung-kalori
git pull
npm install
npx wrangler deploy
```

Catatan:

- **Secret nggak perlu diisi ulang.** `ANTHROPIC_API_KEY` dan secret Strava tetap tersimpan di Cloudflare.
- **Data user aman.** Catatan makanan tersimpan di browser HP masing-masing, jadi nggak hilang saat update.
- User cukup **refresh** halamannya untuk dapat versi baru.
- Mau balik ke versi sebelumnya? Buka dashboard Cloudflare → `hitung-kalori` → **Deployments**, lalu pilih versi lama dan klik **Rollback**.

### Opsional: deploy otomatis setiap ada push

Supaya nggak perlu menjalankan perintah di atas setiap kali:

1. Dashboard Cloudflare → **Workers & Pages** → `hitung-kalori` → **Settings** → **Build**.
2. **Connect** ke repository GitHub `nabilapa/hitung-kalori`, branch `main`.
3. Deploy command: `npx wrangler deploy`.

Setelah itu, setiap push ke `main` otomatis dideploy. Secret tetap diatur di Cloudflare, bukan di GitHub.

---

## 4. Sambungkan Strava (untuk pemilik aplikasi)

Langkah ini opsional. Kalau dilewati, kotak Strava nggak muncul dan fitur lain tetap jalan.

### a. Bikin aplikasi API di Strava

1. Login ke Strava, lalu buka [strava.com/settings/api](https://www.strava.com/settings/api).
2. Isi formulirnya:
   - **Application Name:** misalnya `Hitung Kalori`
   - **Category:** misalnya `Training`
   - **Website:** alamat aplikasi, misalnya `https://hitung-kalori.<nama-akun>.workers.dev`
   - **Authorization Callback Domain:** domainnya saja, **tanpa** `https://` dan tanpa garis miring. Contoh: `hitung-kalori.<nama-akun>.workers.dev`. Kalau pakai domain sendiri, isi domain itu.
3. Upload ikon (wajib), lalu simpan.
4. Catat **Client ID** (angka) dan **Client Secret** (klik *show*).

### b. Simpan ke Cloudflare

```
npx wrangler secret put STRAVA_CLIENT_ID
npx wrangler secret put STRAVA_CLIENT_SECRET
npx wrangler deploy
```

### c. Cek

Buka aplikasi di HP → tab **Catat** → scroll ke **Olahraga hari ini**. Harus muncul kotak oranye **"Sambungkan Strava"**.

### Batasan dari Strava yang perlu diketahui

- **Jumlah user.** Aplikasi Strava baru awalnya cuma bisa disambungkan oleh sedikit akun (biasanya hanya pemiliknya). Supaya bisa dipakai banyak orang, ajukan peningkatan kapasitas lewat halaman developer Strava. Cek syarat terbarunya di sana.
- **Batas panggilan API.** Ada batas per 15 menit dan per hari untuk satu aplikasi, dibagi ke semua user. Aplikasi ini sinkron otomatis maksimal sekali per 30 menit per hari yang dibuka, jadi pemakaiannya hemat.
- **Panduan merek.** Strava minta tombol resmi "Connect with Strava" dan logo "Powered by Strava". Tombol di aplikasi ini masih berupa teks biasa, jadi ganti dengan aset resmi sebelum diajukan atau dipakai ramai.

### Privasi

Token Strava tiap user disimpan terenkripsi di cookie browser user itu sendiri, bukan di server. Data aktivitas cuma lewat Worker ke browser dan nggak disimpan di Cloudflare. Kalau `STRAVA_CLIENT_SECRET` diganti, semua user perlu menyambungkan ulang.

---

## 5. Cara user menyambungkan Strava dan Garmin

### Sambungkan Strava ke aplikasi

1. Buka aplikasi → tab **Catat** → scroll ke **Olahraga hari ini**.
2. Ketuk **Sambungkan Strava**, lalu login ke Strava.
3. Biarkan izin **"View data about your private activities"** tetap dicentang, lalu ketuk **Authorize**.
4. Aplikasi kembali terbuka dan muncul tulisan **"Strava tersambung!"**.

Setelah itu:

- Olahraga hari ini **masuk otomatis** setiap aplikasi dibuka.
- Untuk hari lain, pindah ke hari itu (panah ‹ ›) lalu ketuk **Ambil dari Strava**.
- 50% kalori olahraga ditambahkan ke jatah makan hari itu.
- Olahraga yang dihapus di aplikasi nggak akan masuk lagi saat sinkron ulang.
- Untuk berhenti, ketuk **Putuskan**. Olahraga yang sudah masuk tetap ada.

### Jam Garmin (atau jam lain)

Aplikasi ini nggak tersambung langsung ke Garmin. Olahraga dari Garmin masuk **lewat Strava**:

1. Buka aplikasi **Garmin Connect** di HP.
2. **More** (☰) → **Settings** → **Connected Apps** → **Strava** → login dan izinkan.
3. Setiap olahraga yang tersinkron ke Garmin Connect akan otomatis masuk ke Strava, lalu ke aplikasi ini.

Jam lain (Coros, Suunto, Polar, Apple Watch lewat aplikasi pihak ketiga, dan lain-lain) biasanya juga bisa dihubungkan ke Strava dengan cara serupa.

Kalau olahraga punya data kalori dari jam, angka itu yang dipakai. Kalau tidak ada, kalori diperkirakan dari jenis olahraga, durasi, dan berat badan.

---

## 6. Kalau ada masalah

| Masalah | Penyebab dan solusi |
|---|---|
| `Wrangler requires at least Node.js v22.19.0` | Versi Node terlalu lama. Install versi LTS terbaru dari nodejs.org, tutup lalu buka lagi terminalnya. |
| Foto atau "Hitung pakai Claude" bilang *belum tersedia* | `ANTHROPIC_API_KEY` belum diisi. Jalankan `npx wrangler secret put ANTHROPIC_API_KEY` lalu deploy ulang. |
| Foto bilang *gagal menghitung* | Cek saldo dan batas pengeluaran di platform.claude.com. Detail error ada di dashboard Cloudflare → `hitung-kalori` → **Observability** / **Logs**. |
| Kotak Strava nggak muncul | `STRAVA_CLIENT_ID` atau `STRAVA_CLIENT_SECRET` belum diisi, atau belum deploy ulang. Aplikasi juga harus dibuka dari alamat Cloudflare, bukan dari claude.ai. |
| Strava bilang **"Bad Request" / redirect_uri invalid** | **Authorization Callback Domain** di Strava nggak sama dengan domain aplikasi. Isi domainnya saja, tanpa `https://`. |
| Setelah login Strava muncul *"Strava belum tersambung"* | Izin aktivitas nggak dicentang saat Authorize, atau batas jumlah user aplikasi Strava sudah penuh. Coba sambungkan lagi dan centang semua izin. |
| *"Strava lagi sibuk"* | Batas panggilan API Strava sedang habis. Tunggu sekitar 15 menit. |
| Mau ganti ke model yang lebih murah | Ubah `MODEL` di `wrangler.jsonc` jadi `claude-haiku-5-5`, lalu `npx wrangler deploy`. |

Untuk coba di komputer sendiri sebelum deploy: buat file `.dev.vars` (sudah di-`.gitignore`) berisi:

```
ANTHROPIC_API_KEY=...
STRAVA_CLIENT_ID=...
STRAVA_CLIENT_SECRET=...
```

Lalu jalankan `npm run dev`. Untuk tes Strava di komputer, isi Authorization Callback Domain di Strava dengan `localhost`.
