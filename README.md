# Sebingkai — Beda Kota, Tetap Sebingkai

**Sebingkai** adalah **web photobooth interaktif** berbasis browser yang dirancang untuk menghubungkan pengguna dalam satu bingkai foto strip—baik secara mandiri (**Solo**) maupun berdua dari kota yang berbeda (**Duo / LDR**)—tanpa perlu mengunduh atau menginstal aplikasi tambahan.

Mengusung pendekatan desain *Organic-Modern Editorial* yang hangat, Sebingkai menggabungkan pemrosesan kamera dan grafis secara *client-side* dengan ruang kreasi tata letak (**Studio**) serta mini-game interaktif berbasis deteksi ekspresi wajah (**Arena**).

---

## Daftar Isi

1. [Latar Belakang & Konsep](#latar-belakang--konsep)
2. [Fitur Utama Web](#fitur-utama-web)
3. [Arsitektur Halaman & Rute](#arsitektur-halaman--rute)
4. [Sistem Desain & Identitas Visual](#sistem-desain--identitas-visual)
5. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
6. [Struktur Direktori Proyek](#struktur-direktori-proyek)
7. [Cara Menjalankan Proyek Secara Lokal](#cara-menjalankan-proyek-secara-lokal)
8. [Deployment & Konfigurasi SPA](#deployment--konfigurasi-spa)
9. [Pengembang](#pengembang)

---

## Latar Belakang & Konsep

Jarak sering kali membuat momen sederhana seperti berfoto di bilik *photobooth* bersama pasangan, sahabat, atau keluarga menjadi sulit dilakukan. **Sebingkai** (*"Beda kota, tetap sebingkai."*) hadir sebagai solusi berbasis web yang langsung dapat diakses melalui peramban (browser) perangkat desktop maupun ponsel:

* **Tanpa Instalasi:** Pengguna cukup membuka tautan web, mengizinkan akses kamera, dan langsung memulai sesi foto.
* **Privasi Terjaga:** Seluruh tangkapan kamera dan penggabungan bingkai dirender secara lokal di browser menggunakan HTML5 Canvas tanpa mengunggah foto mentah ke server pihak ketiga.
* **Pengalaman Lengkap:** Tidak sekadar mengambil foto, web ini menyatukan bilik foto (*Booths*), meja kurasi bingkai (*Studio*), dan hiburan interaktif (*Arena*) dalam satu ekosistem.

---

## Fitur Utama Web

### 1. Bilik Foto Interaktif (*Booths*)
* **Mode Solo (`/solo`):** Sesi foto mandiri dengan hitung mundur otomatis, pratinjau langsung (*live mirror*), dan opsi pengambilan ulang (*retake*) per bingkai.
* **Mode Duo (`/duo-demo`):** Simulasi dan bilik foto dua sisi untuk mengabadikan momen berdua lintas jarak ke dalam satu susunan strip yang menyatu.
* **Pilihan Layout Multi-Format:** Mendukung berbagai rasio dan tata letak populer seperti **Strip 3**, **Strip 4**, **Polaroid**, dan **Grid 2x2**.

### 2. Ruang Kreasi & Kustomisasi (*Studio* & *Template*)
* **Editor Strip Real-Time (`/studio`):** Mengatur warna latar bingkai, tipografi keterangan waktu/lokasi, filter warna foto, serta dekorasi visual sebelum mengunduh hasil akhir dalam resolusi tinggi.
* **Galeri Preset (`/template`):** Kumpulan templat bingkai terkurasi dengan beragam tema warna dan suasana yang siap langsung digunakan.

### 3. Mini-Game Interaktif (*Arena*)
* **Face-Controlled Endless Runner:** Permainan rintangan bergaya *endless-runner* di browser yang dikendalikan langsung menggunakan ekspresi atau gerakan wajah pengguna melalui kamera sebagai alternatif hiburan sambil menunggu atau bersantai.

---

## Arsitektur Halaman & Rute

| Rute URL | Halaman | Deskripsi Fungsional |
| :--- | :--- | :--- |
| `/` | **Beranda (Landing Page)** | Pengenalan narasi Sebingkai, hero interaktif, pratinjau hasil strip, statistik web, serta navigasi cepat ke seluruh fitur. |
| `/booths` | **Pemilihan Bilik** | Pusat pemilihan mode sesi foto antara bilik **Solo** dan bilik **Duo**. |
| `/solo` | **Solo Booth** | Antarmuka kamera interaktif untuk pengambilan rangkaian foto mandiri dengan kontrol hitung mundur. |
| `/duo-demo` | **Duo Booth** | Pengalaman sesi foto berdua secara sinkron dalam satu bingkai terpadu. |
| `/studio` | **Creative Studio** | Meja penyuntingan pasca-foto untuk kustomisasi bingkai, warna, stiker, dan ekspor file gambar. |
| `/template` | **Katalog Template** | Etalase pilihan desain bingkai dan variasi tata letak strip foto. |

---

## Sistem Desain & Identitas Visual

Sebingkai meninggalkan gaya visual kaku dan beralih ke estetika **Editorial Organic-Modern** yang bersih, hangat, dan ekspresif:

* **Palet Warna Utama:**
  * **Butter Cream (`#F4EAD5`):** Latar utama bernuansa kertas cetak hangat yang nyaman di mata.
  * **Forest Green (`#1E3B2F`):** Warna primer untuk tipografi utama, kontras tinggi, dan elemen struktural.
  * **Hot Pink (`#FF3EA5`):** Warna aksen interaktif untuk tombol aksi (*CTA*), sorotan fitur, dan detail ekspresif.
* **Tipografi:**
  * **Heading:** *Fraunces* (Serif editorial dengan karakter organik dan hangat).
  * **Body & UI:** *Plus Jakarta Sans* (Sans-serif modern dengan keterbacaan tinggi di berbagai ukuran layar).

---

## Teknologi yang Digunakan

* **Core Framework:** React + TypeScript
* **Build Tool & Dev Server:** Vite
* **Styling & Komponen UI:** Tailwind CSS & Shadcn/UI
* **Pemrosesan Grafis & Kamera:** HTML5 Canvas API & Web MediaDevices (`getUserMedia`)
* **Routing:** React Router (Single-Page Application)
* **Hosting & CI/CD:** Vercel (Auto-deploy terintegrasi dengan GitHub)

---

## Struktur Direktori Proyek

```text
sebingkai/
├── public/                 # Aset statis publik (favicon, manifest, ikon)
├── src/
│   ├── assets/             # Aset gambar, logo Sebingkai, dan ilustrasi
│   ├── components/         # Komponen UI reusable (Navbar, Footer, Hero, dll.)
│   ├── pages/              # Halaman utama setiap rute (Booths, Solo, Duo, Studio, Arena)
│   ├── hooks/              # Custom React hooks (kamera, deteksi wajah, canvas)
│   ├── lib/                # Utilitas pemrosesan gambar & konfigurasi helper
│   ├── App.tsx             # Konfigurasi routing utama SPA
│   └── main.tsx            # Entry point aplikasi React
├── index.html              # Dokumen HTML utama & pemuatan font Google Fonts
├── package.json            # Daftar dependensi dan skrip build proyek
├── tailwind.config.ts      # Konfigurasi tema, warna, dan font Tailwind CSS
├── tsconfig.json           # Konfigurasi kompiler TypeScript
├── vite.config.ts          # Konfigurasi bundler Vite
└── vercel.json             # Aturan rewrite SPA agar rute tidak 404 saat di-refresh
```

---

## Cara Menjalankan Proyek Secara Lokal

Pastikan perangkat sudah terpasang **Node.js** (disarankan versi 18 ke atas) dan **Git**.

1. **Clone repositori ini ke komputer lokal:**
   ```bash
   git clone https://github.com/dethaneymartsiahaan/sebingkai-booth.git
   cd sebingkai-booth
   ```

2. **Instal seluruh paket dependensi:**
   ```bash
   npm install
   ```
   *(Jika muncul peringatan pemblokiran skrip `esbuild` pada npm versi terbaru, jalankan `npm install-scripts approve esbuild` lalu `npm rebuild esbuild`.)*

3. **Jalankan server pengembangan lokal:**
   ```bash
   npm run dev
   ```

4. **Akses web melalui browser:**
   Buka alamat lokal yang ditampilkan di terminal (umumnya `http://localhost:8080` atau `http://localhost:5173`) dan izinkan akses kamera saat diminta oleh browser.

---

## Deployment & Konfigurasi SPA

Proyek ini dikonfigurasi untuk **auto-deploy melalui Vercel** yang terhubung langsung ke cabang `main` pada repositori GitHub ini.

Untuk memastikan seluruh rute *Single-Page Application* (`/booths`, `/solo`, `/duo-demo`, `/studio`, `/template`) dapat diakses langsung maupun dimuat ulang (*refresh*) tanpa menghasilkan halaman `404 Not Found` di server produksi, proyek menyertakan berkas `vercel.json` di direktori akar:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## Pengembang

Dikembangkan oleh **Dethan Eymart Siahaan**  
Mahasiswa Sistem Informasi — Universitas Sriwijaya