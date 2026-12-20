# Hitung kalori

Aplikasi web penghitung kalori untuk HP, buat yang lagi diet (turun, jaga, atau naik berat badan).

## Fitur

- **Onboarding:** isi jenis kelamin, umur, tinggi, berat, dan aktivitas untuk dapat BMI (batas Asia), kebutuhan kalori harian (Mifflin-St Jeor × faktor aktivitas), target kalori, dan target protein.
- **Tiga mode:** turunin, jaga, atau naikin berat, dengan pilihan kecepatan atau tanggal target dan perkiraan kapan target tercapai.
- **Batas aman:** defisit maksimal 25%, target minimal 1.200 kkal (perempuan) atau 1.500 kkal (laki-laki), mode turun dimatikan untuk BMI di bawah 18,5, umur di bawah 18, atau hamil/menyusui.
- **Catat makanan:** dari foto (Claude menebak kalori dan protein, bisa diedit sebelum disimpan), dari daftar menu Indonesia, atau manual.
- **Protein tanpa nimbang:** kekurangan protein ditampilkan dalam porsi lauk, misalnya "≈ 2 potong ayam".
- **Timbang mingguan:** target dihitung ulang otomatis dari berat terbaru.
- **Laporan:** total kalori per hari, total dan rata-rata per minggu, rata-rata protein, dan riwayat berat badan.

## Menjalankan

Satu file: `index.html`. Buka langsung di browser.

Fitur foto ke Claude dan penyimpanan di akun hanya jalan saat dibuka sebagai artifact di claude.ai. Di luar itu, data disimpan di `localStorage` browser dan fitur foto dinonaktifkan (input dari daftar menu dan manual tetap bisa dipakai).

## Catatan

Angka kalori dan protein adalah perkiraan, bukan pengganti saran dokter atau ahli gizi.
