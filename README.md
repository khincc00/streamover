# Streamover

Overlay untuk OBS dari live TikTok. Menampilkan chat, alert gift/follow/share, pembaca komentar dengan suara, lagu dan lirik dari Spotify dan YT Music, permintaan lagu dari chat, running text, soundboard, auto caption, dan papan skor (top gifter dan top tap).

Semua berjalan di komputer kamu. Server hanya mendengarkan di `127.0.0.1`, dan tidak ada data yang dikirim ke server lain selain koneksi ke TikTok dan layanan yang kamu aktifkan sendiri (Spotify, YouTube, LRCLIB, dan layanan pengenalan suara browser).

## Daftar isi

- [Persiapan](#persiapan)
- [Menu panel](#menu-panel)
- [Dashboard](#dashboard)
- [Template & Alert](#template--alert)
- [Pembaca komentar (suara)](#pembaca-komentar-suara)
- [Spotify Studio](#spotify-studio)
- [YT Music Studio](#yt-music-studio)
- [Running Text Studio](#running-text-studio)
- [Soundboard](#soundboard)
- [Auto Caption](#auto-caption)
- [Papan Skor](#papan-skor)
- [Streamer](#streamer)
- [Gamer Studio](#gamer-studio)
- [Settings dan tes overlay](#settings-dan-tes-overlay)
- [Daftar overlay dan parameter URL](#daftar-overlay-dan-parameter-url)
- [Pakai di OBS](#pakai-di-obs)
- [Akun dan overlay key](#akun-dan-overlay-key)
- [Pasang di VPS (Linux) untuk https://streamover.khincreator.com](#pasang-di-vps-linux-untuk-httpsstreamoverkhincreatorcom)
- [Menjalankan di server (host lain)](#menjalankan-di-server-host-lain)
- [Struktur](#struktur)
- [Catatan penting](#catatan-penting)

## Persiapan

- Node.js 20 atau lebih baru
- Akun TikTok yang sedang live. Tanpa live, gunakan tombol tes di panel.

```bash
npm install
cp .env.example .env   # opsional, bisa juga isi username lewat panel
npm start
```

Buka panel kontrol di http://127.0.0.1:3000. Pertama kali, daftarkan akun, lalu masuk.

## Menu panel

Menu di sisi kiri (di HP, menu ada di bagian atas):

| Menu | Isinya |
|---|---|
| **Dashboard** | Koneksi TikTok, live overview, aktivitas penonton, dan link OBS utama |
| **Template & Alert** | Template chat, pengaturan alert, pembaca komentar, dan Overlay Lab |
| **Spotify Studio** | Lagu Spotify, antrean request, template lagu, lirik, dan pilihan lirik |
| **YT Music Studio** | Mode pemutar, playlist, antrean request, daftar blokir |
| **Running Text** | Sampai 6 running text, masing-masing dengan link OBS sendiri |
| **Soundboard** | 10 slot suara |
| **Auto Caption** | Caption suara realtime |
| **Papan Skor** | Top gifter dan top tap |
| **Streamer** | Semua akun yang sudah daftar, siapa yang sedang live, dan link ke live-nya |
| **Gamer Studio** | Overlay lengkap untuk streaming game, 5 template |
| **Settings** | Akun, key YouTube API, dan tes overlay |

## Dashboard

- **Koneksi TikTok:** isi username tanpa @, lalu klik **Hubungkan**. Akun harus sedang live. Status koneksi tampil di pojok kanan atas.
- **Live overview:** jumlah penonton, chat, gift, follow, dan share sejak live dimulai.
- **Live chat dan aktivitas:** daftar aktivitas terakhir. Bisa dibersihkan dengan tombol **Bersihkan**.
- **Link untuk OBS:** link chat, alert, Spotify, YT Music, dan running text. Setiap link bisa disalin atau dibuka.

## Template & Alert

Halaman ini punya tiga tab.

### Tema global

Di Beranda ada kartu **Tema global**. Satu pilihan di sana mengatur template chat, alert, musik (Spotify dan YT Music), running teks, dan papan skor sekaligus, supaya tampilan streaming konsisten. Tema yang tersedia ada 11, sama dengan 11 gaya template chat: **Liquid Glass**, **Cyberpunk**, **Y2K**, **Kawaii**, **Minimalis Putih**, **Vaporwave**, **Grunge**, **Esports**, **Pixel 8-bit**, **Cottagecore**, dan **Komik**.

- Setelah memilih tema, setiap overlay tetap bisa diubah sendiri (custom). Kartu tema lalu menampilkan **Campuran**.
- Kalau semua overlay sudah cocok dengan satu tema, kartu menampilkan nama tema itu.

### Template chat

- **Template:** 18 gaya chat, dari yang polos sampai bergaya (liquid glass, cyberpunk, Y2K, kawaii, vaporwave, grunge, esports, pixel, cottage, comic, sinematik, dan lainnya). Pratinjau langsung di halaman.
- **Mode:** **Riwayat chat** (daftar pesan terakhir) atau **1 pesan terbaru** (hanya satu pesan, hilang setelah beberapa detik).
- **Posisi nama penonton:** di samping komentar atau di atas.
- **Animasi:** naik, pudar, geser, zoom, pantul, atau tanpa animasi, dengan durasi yang bisa diatur.
- **Warna:** pilih warna sendiri (teks, nama, latar), atau gradasi (senja, laut, hutan, malam).
- **Gambar latar:** unggah gambar (PNG, JPG, atau WebP, maks 3 MB) yang tampil di balik setiap baris chat, dengan lapisan gelap tipis. Berlaku untuk semua template, dan dipakai juga oleh alert. Kalau gambar aktif, teks dibuat putih supaya terbaca, kecuali warna sendiri dipilih.
- **Perataan:** kiri, tengah, kanan, atau rata kiri-kanan. Bawaannya kiri. Rata kiri-kanan hanya terlihat pada pesan yang turun ke baris kedua.
- **Perspektif:** miring kiri-kanan, miring atas-bawah, dan kedalaman, supaya chat terlihat 3D.

### Alert

- **Lama tampil**, **animasi**, dan **durasi animasi**.
- **Perataan:** tengah (bawaan), kiri, kanan, atau rata kiri-kanan.
- **Perspektif** alert.
- Alert muncul untuk gift (setelah satu rangkaian gift selesai), follow, dan share. Alert diputar satu per satu, jadi tidak saling tumpang tindih.
- Alert memakai template, animasi, warna, dan gambar latar yang sama dengan chat.
- **Suara notifikasi:** chat dan alert punya pengaturan suara sendiri. Pilihannya Mati, Ding, Pop, Chime, atau Suara sendiri (MP3, WAV, atau OGG, maks 1 MB), dengan volume. Chat bawaannya Mati, dan alert bawaannya Ding. Tombol **Coba suara** memutarnya di panel.

### Overlay Lab

Pratinjau semua overlay utama (chat, Spotify, YT Music) dalam kanvas 1920×1080, dengan link OBS masing-masing. Tombol **Muat ulang pratinjau** memperbarui tampilannya.

## Pembaca komentar (suara)

Panel membacakan komentar chat dan alert dengan suara. Pengaturan ada di halaman **Template & Alert** tab **Alert**, bagian **Pembaca komentar**.

- **Pembaca komentar:** membacakan setiap komentar chat.
- **Pembaca alert:** membacakan gift, follow, dan share.
- **Pembaca bergabung:** membacakan penonton yang masuk live, misalnya "Joko bergabung ke live ini". Sapaan ini hanya masuk antrean kalau antrean masih longgar, supaya tidak menghalangi komentar dan alert. Tombol **Tes bergabung** mencobanya.
- **Hanya yang diawali !tts:** kalau aktif, hanya komentar yang diawali `!tts` yang dibacakan. Berguna supaya tidak semua komentar dibacakan.
- **Kecepatan bicara:** 0,5 sampai 2 kali.
- **Suara:** pilih dari suara yang tersedia di browser. Kosong berarti otomatis, dengan suara bahasa Indonesia kalau ada.

Suara diputar oleh overlay di OBS, jadi ikut tertangkap OBS. Overlay: `http://127.0.0.1:3000/overlay/tts.html`. Parameter: `chat`, `alert`, `join`, `prefix`, `rate`, `voice`. Link lengkapnya disalin dari panel.

## Spotify Studio

Menampilkan lagu yang sedang diputar di Spotify sebagai overlay, termasuk lirik dan permintaan lagu.

1. Buat aplikasi di https://developer.spotify.com/dashboard dan pilih API **Web API**. Di bagian Redirect URI, isi persis:
   `http://127.0.0.1:3000/api/spotify/callback` (jangan pakai `localhost`).
2. Salin **Client ID** dari dashboard, tempel di kartu **Spotify** pada panel kontrol, lalu klik **Simpan**.
3. Klik **Hubungkan Spotify** dan setujui izin.

Catatan: mode development Spotify membatasi 5 pengguna per Client ID, dan pemilik aplikasi harus punya akun Spotify Premium. Tambahkan akun yang akan dipakai di bagian User Management pada dashboard. Client ID dan token disimpan di `.spotify.json` dan tidak ikut ter-commit.

Bagian di halaman ini:

- **Lagu dari Spotify:** pratinjau dan link overlay lagu. Overlay: `http://127.0.0.1:3000/overlay/nowplaying.html` (sama dengan `?source=spotify`).
- **Antrean request:** daftar permintaan dari chat, lihat di bagian permintaan lagu di bawah.
- **Template lagu:** pilih gaya tampilan lagu (klasik, retro, modern, neon, vinyl, Apple, sinematik, minimal, lirik, dan custom). Ada opsi ukuran (fit konten atau ukuran tetap, lebar, dan perataan kiri/tengah/kanan).
- **Template Custom:** unggah background sendiri (PNG, JPG, atau WebP, maks 3 MB), lalu atur warna latar, teks, aksen, dan jenis huruf. Background disimpan per akun di server, dan hanya bisa dihapus lewat panel. Template ini juga dipakai di YT Music.
- **Perspektif** lagu.

### Lirik

- **Lirik Spotify:** `http://127.0.0.1:3000/overlay/lyrics.html`. Lirik tersinkron diambil dari [LRCLIB](https://lrclib.net) setiap lagu berganti, tanpa login dan tanpa cookie Spotify. Lagu yang tidak punya lirik tersinkron hanya menampilkan pesan kosong, dan podcast tidak punya lirik.
- Untuk menggeser waktu lirik, tambahkan `&offset=<ms>` (positif = lirik muncul lebih lambat, negatif = lebih cepat). Ukuran baris aktif bisa diubah dengan `&size=<px>` (bawaan 56).
- Jenis huruf, warna teks, dan perspektif lirik bisa diatur di halaman ini.
- **Pilih lirik lagu:** kalau lirik otomatis salah atau tidak ditemukan, cari lagu yang benar lalu pilih. Pilihan disimpan untuk lagu itu. Lagu harus sedang diputar dulu. Tombol **Kembali ke lirik otomatis** menghapus pilihan.
- **Lirik YT Music:** `http://127.0.0.1:3000/overlay/lyrics.html?source=youtube`. Judul YouTube dibersihkan dulu (keterangan seperti "(Official Video)" dibuang). Kalau LRCLIB tidak menemukan lirik dan akun Spotify sudah terhubung, judul dicari lewat Spotify untuk dicocokkan ulang.

### Permintaan lagu dari chat

- Penonton menulis `!req judul lagu` di chat, atau salah satu perintah `!lagu`, `!request`, `!sr`, `!song`, `!play`, `!putar` (dengan `!`, `/`, atau `.` di depan). Link video YouTube juga bisa ditempel. Judulnya 2 sampai 100 karakter.
- Daftar memuat maksimal **5** permintaan, dan **satu permintaan per penonton** pada satu waktu.
- Lagu dihapus dari daftar saat mulai diputar.
- Dari panel, setiap permintaan bisa dijadikan lagu berikutnya, ditandai selesai, atau dihapus.
- Permintaan hanya masuk ke daftar, kecuali opsi **Masukkan otomatis ke antrean Spotify** dinyalakan. Opsi itu butuh:
  - Akun Spotify Premium, dan Spotify sedang aktif di salah satu perangkat.
  - Izin antrean. Akun yang sudah terhubung sebelum fitur ini harus klik **Hubungkan Spotify** sekali lagi.

## YT Music Studio

YT Music punya halaman sendiri, terpisah dari Spotify. Ada dua cara memutar lagu, dan bisa dipilih di kartu **YT Music**:

- **Player YouTube** (bawaan). Lagu diputar di dock bawah panel dengan player YouTube. Audionya keluar dari browser yang membuka panel. Tiap lagu di playlist perlu link YouTube. Kalau mau disiarkan, tangkap audio browser di OBS.
- **Tab YT Music (extension)**. Lagu dicari dan diputar di tab `music.youtube.com` yang terbuka di Chrome. Cukup isi judul dan artis. Pasang extension dari folder `extension/` lewat `chrome://extensions` (Mode developer, Load unpacked). Buka panel di `http://127.0.0.1:3000` sekali agar kunci tersimpan, lalu biarkan tab YT Music terbuka. Kontrolnya bergantung pada struktur halaman YT Music, jadi bisa berhenti kalau YouTube mengubah halamannya. Extension mengirim ke server utama `https://streamover.khincreator.com` secara bawaan. Buka panel di alamat itu sekali (atau tempel link overlay dari panel di halaman **Options** extension), supaya alamat dan kunci tersimpan. Kalau server dijalankan di komputer sendiri, buka panel di `127.0.0.1:3000` dan extension akan mengikuti alamat itu. Setelah update extension, muat ulang extension di `chrome://extensions`.

Bagian di halaman ini:

- **Mode putar:** pilih player YouTube atau tab YT Music (extension).
- **Urutan putar:** **Berurutan** atau **Acak**.
- **Playlist & antrian:**
  - **Import playlist:** tempel link playlist YouTube (`?list=…`) lalu klik **Import playlist**. Import memakai YouTube API.
  - Tambah, ubah nama, dan hapus playlist. Tambah atau hapus lagu di dalam playlist.
  - Masukkan satu lagu atau seluruh playlist ke antrean dari panel. Lagu dari panel tidak kena batas request chat.
- **Song Requests:** daftar permintaan dari chat, dengan status pencarian YouTube-nya.
- **Blacklists:** blokir penonton tertentu atau lagu tertentu. Request dari penonton atau lagu yang diblokir diabaikan, dan tetap tampil di aktivitas.

Request dari chat dicari di YouTube. Tanpa key, pencarian membaca halaman hasil YouTube (cara yang sama dengan AI-VTuber v2): hanya video biasa yang dipilih, bukan live dan bukan yang lebih dari 10 menit, dan hanya yang bisa diputar di luar YouTube (dicek lewat oEmbed). Dengan key, pencarian memakai YouTube API dan juga menyaring video yang dibatasi umur atau diblokir di wilayah siaran. Wilayahnya Indonesia, atau isi `YOUTUBE_REGION` (kode negara) di `.env`. Hubungkan key di halaman **Settings** panel, atau isi `YOUTUBE_API_KEY` di `.env`. Import playlist tetap butuh key. Lagu dari playlist yang memakai link tidak memerlukan key.

Overlay YT Music: `http://127.0.0.1:3000/overlay/nowplaying.html?source=youtube`. Overlay player video (kalau mode player YouTube dipakai di OBS): `http://127.0.0.1:3000/overlay/player.html`, dengan `?video=0` untuk menyembunyikan video dan hanya memakai audionya.

## Running Text Studio

Running text adalah teks yang berjalan atau bergantian kata di layar. Sampai **6** running text, masing-masing punya link OBS sendiri.

- **Nama dan kata:** daftar kata dipisah koma, misalnya `Photography,Videography,Streaming`.
- **Template:** script, classic, neon, outline, pill, sinematik, berjalan, dan default.
- **Animasi kata:** gulir (bawaan) atau geser. Berlaku untuk tiap kata saat masuk dan keluar. Tidak dipakai oleh template Berjalan.
- **Berjalan:** semua kata dijadikan satu baris yang terus bergeser ke **kiri** atau **kanan**, tanpa berkedip. Kecepatannya diatur dalam piksel per detik (20 sampai 800). Ada 5 pilihan gaya: **Berjalan** (bawaan), **Berjalan Sinematik**, **Berjalan Premium** (garis dan huruf emas), **Berjalan Neon**, dan **Berjalan Kaca**.
- **Jenis huruf:** pilih dari 10 font (Mr Dafoe, Pacifico, Lobster, Dancing Script, Bebas Neue, Anton, Bangers, Righteous, Playfair Display, Montserrat), atau huruf sesuai template.
- **Ukuran, warna, dan lama tiap kata** (`hold`, dalam detik).
- **Gambar latar:** satu gambar untuk semua running text (PNG, JPG, atau WebP, maks 3 MB). Tiap running text memilih sendiri lewat **Pakai gambar latar**, jadi bisa dipakai di sebagian overlay saja.
- **Perspektif** tiap running text.

Overlay: `http://127.0.0.1:3000/overlay/running-text.html`. Link tiap running text disalin dari halaman ini atau dari Dashboard.

## Plane Launch (game)

Game Plane Launch 3D (dari repo PLANE LAUNCH) ikut di Streamover, di `public/game/`.

- **Link:** `http://127.0.0.1:3000/game/index.html?key=<kunci overlay>`. Pakai kunci overlay dari akun Anda. Tanpa kunci, game tetap tampil tapi tidak menerima gift.
- **Gift TikTok:** dengan kunci, game menerima gift dari Streamover dan memakai preset Mode Live (gift naik dan turun sesuai jumlah koin).
- **Panel Atur Gift:** tidak ada tombol dan tidak ada link di halaman. Ketuk 5 kali di pojok kiri atas dalam 2 detik untuk membukanya. Pengaturannya tersimpan di browser tempat game dibuka.

## Soundboard

Menu **Soundboard** punya 10 slot. Tiap slot bisa diberi nama, diisi suara sendiri (MP3, WAV, atau OGG, maksimal 5 MB), dimainkan, lalu dihapus. Isi file dicek sebelum disimpan, jadi file yang bukan audio ditolak. Suara dimainkan oleh overlay soundboard di OBS (link ada di halaman Soundboard), jadi audionya ikut tertangkap OBS. Volume dan tombol **Hentikan semua** juga ada di halaman itu.

## Auto Caption

Mengubah suara streamer menjadi teks realtime di layar. Menu **Auto Caption** di panel.

- **Browser:** Google Chrome atau Microsoft Edge. Pengenalan suara memakai layanan Google (Chrome) atau Microsoft (Edge), jadi perlu internet.
- **Cara jalan:** pengenalan suara berjalan di tab panel, bukan di OBS. Biarkan tab panel terbuka selama live, dan izinkan akses mikrofon saat diminta.
- **Mikrofon:** pilih mikrofon dari daftar. Bar hijau menunjukkan mikrofon itu menangkap suara. Pilihan mikrofon tersimpan, dan kalau mikrofonnya tidak tersambung, caption memakai mikrofon default. Tombol **Muat ulang daftar** menampilkan mikrofon yang baru tersambung.
- **Bahasa:** Bahasa Indonesia (bawaan), Inggris (US dan UK), Jawa, Sunda, Melayu, Jepang, dan Korea.
- **Tampilan:** ukuran, jenis huruf, warna teks, lama tampil setelah kalimat selesai, dan kotak gelap di belakang teks. Teks yang belum final tampil sedikit lebih redup.
- **Perspektif:** tidak ada. Caption selalu datar di bawah layar supaya mudah dibaca.
- **Tes:** kolom **Kirim tes** mengirim teks ke overlay tanpa mikrofon.

Overlay: `http://127.0.0.1:3000/overlay/captions.html`, dengan parameter `size`, `font`, `color`, `hold` (ms), dan `box` (`1` atau `0`). Link lengkapnya disalin dari panel.

## Papan Skor

Dua papan peringkat untuk satu sesi live. Menu **Papan Skor** di panel.

- **Top gifter:** peringkat penonton berdasarkan total diamond gift yang dikirim.
- **Top tap:** peringkat penonton berdasarkan jumlah tap layar (event like dari TikTok).
- **Reset:** skor dimulai dari nol setiap kali live baru tersambung. Tombol **Mulai dari nol** di panel juga mereset. Skor hanya disimpan di memori server, jadi hilang kalau server dimulai ulang.
- **Tema:** **Kaca** (blur dan garis tepi), **Neon** (glow), **Emas** (bingkai emas), **Minimal** (tanpa latar), dan **Kustom**.
- **Kustom:** warna latar dan transparansinya, warna teks, warna aksen, warna judul, jenis huruf daftar, dan jenis huruf judul. Tombol **Pakai warna tema** mengembalikan warna judul ke warna bawaan tema. Tema lain juga memakai jenis huruf dan warna judul yang kamu pilih. Yang berbeda hanya bentuk kotaknya.
- **Tema Minimal** tidak punya latar, jadi warna dan transparansi latar tidak berlaku di sana.
- **Posisi** di pojok layar (kiri atas, kanan atas, kiri bawah, kanan bawah), **jumlah peringkat** (1–10), **ukuran teks**, dan **judul** masing-masing papan.
- **Perspektif** papan.
- **Pratinjau:** panel selalu menampilkan contoh di pratinjau. Papan tidak tampil di layar OBS sampai ada data pertama.
- **Kirim contoh ke overlay:** mengirim contoh ke overlay yang terbuka tanpa mengubah skor asli, jadi aman dipakai saat live.

Overlay: `http://127.0.0.1:3000/overlay/leaderboard.html?board=gifters` untuk top gifter, dan `?board=tappers` untuk top tap. Parameter lain ada di [daftar parameter](#daftar-overlay-dan-parameter-url). Link lengkapnya disalin dari panel.

## Streamer

Daftar semua akun Streamover yang sudah daftar. Menu **Streamer** di panel.

- **Sedang live:** kartu untuk tiap streamer yang sedang live, dengan tombol **Tonton live** yang membuka `tiktok.com/@username/live` di tab baru. Di menu samping ada tanda merah berisi jumlah yang sedang live.
- **Semua yang sudah daftar:** semua akun, yang live di atas. Akun yang offline punya link ke profil TikTok-nya.
- **Status live** hanya terbaca kalau streamer menghubungkan live TikTok-nya di panel Streamover. Live di TikTok tanpa menekan **Hubungkan** tetap tampil Offline.
- **Username TikTok** diambil dari yang terakhir diisi streamer di panelnya. Akun yang belum pernah mengisinya tampil dengan nama akun Streamover, tanpa link.
- Daftar diperbarui sendiri tiap 20 detik selama tab panel terbuka, atau lewat tombol **Muat ulang**.
- Hanya akun yang login yang bisa melihat daftar ini.

## Gamer Studio

Overlay untuk streaming game (`/overlay/gamer.html`). Pasang di OBS di atas tangkapan game, lalu taruh webcam di dalam bingkai kamera.

- **Format:** **Landscape 16:9** (1920×1080) atau **Portrait 9:16** (1080×1920, parameter `fmt=p`). Dipilih paling atas di halaman. Portrait punya tata letak sendiri, dan posisi hasil drag disimpan terpisah untuk tiap format.

- **Template:** Neon Arena, Tactical Ops, Retro Arcade, Battle Royale, dan Fantasy RPG. Tiap template punya bentuk, huruf, animasi, dan kata alert sendiri.
- **Bagian overlay:** bar status atas (timer live, judul, nama game, penonton, follow, diamond), bingkai kamera, killfeed, alert besar, dan bar XP. Tiap bagian bisa dimatikan.
- **Mode overlay:** **Satu overlay** (semua bagian di satu link seukuran format) atau **Terpisah per bagian** (setiap bagian ditambahkan satu per satu dan punya link OBS sendiri, dengan parameter `only=`). Di mode terpisah, setiap link seukuran bagiannya sendiri, bukan ukuran layout. Ukuran Browser Source yang pas tertulis di bawah tiap link (sudah termasuk jarak tepi 40 px untuk hiasan).
- **Kustom per bagian:** setiap bagian punya warna sendiri (aksen, aksen 2, teks, latar panel dan kepekatannya), font, pilihan **Polos** (tanpa hiasan template), gambar unggahan (PNG, JPG, WebP, atau GIF, maks 3 MB), dan semua teksnya (judul, label, judul dan teks alert, awalan level). Gambar dipakai sebagai latar bar status, bingkai di atas kamera, latar baris killfeed, gambar di atas judul alert, atau ikon bar XP. Parameter: `<bagian>_acc`, `_acc2`, `_tc`, `_bg`, `_bga`, `_font`, `_plain`, `_img`, dan teks `x_<id>`.
- **Atur posisi:** drag setiap bagian di pratinjau. Posisi menempel ke kotak 10 px (tahan Shift untuk geser halus) dan ikut di link OBS (`xy_<bagian>=x,y`). Salin ulang link setelah menggeser. **Reset posisi** mengembalikan tata letak template.
- **Bar XP:** diamond dari gift mengisi bar. Saat target per level tercapai, level naik dengan animasi besar.
- **Hitungan** follow, diamond, dan level disimpan di browser OBS dan mulai dari nol setiap live baru tersambung.
- Bunyi alert mengikuti suara notifikasi di halaman Alert.

## Settings dan tes overlay

- **Akun Streamover:** nama akun dan tombol **Keluar**.
- **Status koneksi:** TikTok, Spotify, dan YT Music.
- **YouTube API:** tempel key dari Google Cloud (YouTube Data API v3). Dipakai untuk mencari request dan mengimpor playlist. Tanpa key, request tetap dicari lewat halaman YouTube, tapi import playlist tidak bisa.
- **Tes overlay:** kirim contoh chat, gift, follow, dan share ke overlay tanpa harus live. Tombol **+ Chat Manual** dan **Trigger Gift Manual** di Dashboard juga memakai contoh ini.

## Daftar overlay dan parameter URL

Semua link disalin dari panel, karena link itu sudah berisi pengaturanmu dan kunci overlay. Daftar di bawah untuk referensi. Parameter yang tidak disebut memakai nilai bawaan.

| Overlay | File | Parameter utama |
|---|---|---|
| Chat | `overlay/chat.html` | `size`, `max`, `mode` (`history`/`latest`), `hold` (ms), `names` (`side`/`top`), `template`, `anim`, `dur`, `align` (`left`/`center`/`right`/`justify`), `custom`, `accent`, `text`, `bg`, `grad`, `bgimg`, `bgv`, `rx`, `ry`, `pd` |
| Alert | `overlay/alerts.html` | `duration` (ms), `template`, `anim`, `dur`, `align`, `custom`, `accent`, `text`, `bg`, `grad`, `bgimg`, `bgv`, `rx`, `ry`, `pd` |
| Spotify / YT Music | `overlay/nowplaying.html` | `source` (`spotify`/`youtube`), `template`, `fit`, `align`, `width`, `font`, `bgc`, `tc`, `ac`, `bgimg`, `bgv`, `rx`, `ry`, `pd` |
| Lirik | `overlay/lyrics.html` | `source`, `size`, `offset` (ms), `font`, `color`, `maxlines` (`0` semua, atau `1`/`3`/`5`/`7`/`9` baris), `rx`, `ry`, `pd` |
| Running text | `overlay/running-text.html` | `template`, `font`, `words`, `hold`, `size`, `color`, `anim` (`gulir`/`geser`), `dir` (`left`/`right`, untuk template `ticker`), `speed` (px per detik, untuk template `ticker`), `bgimg`, `bgv`, `rx`, `ry`, `pd` |
| Pembaca komentar | `overlay/tts.html` | `chat`, `alert`, `join`, `prefix`, `rate`, `voice` |
| Player YT Music | `overlay/player.html` | `video` (`0` = sembunyikan video) |
| Soundboard | `overlay/soundboard.html` | (tidak ada tampilan, hanya suara) |
| Auto caption | `overlay/captions.html` | `size`, `font`, `color`, `hold` (ms), `box` (`1`/`0`) |
| Papan skor | `overlay/leaderboard.html` | `board` (`gifters`/`tappers`), `theme` (`glass`/`neon`/`gold`/`minimal`/`custom`), `pos` (`tl`/`tr`/`bl`/`br`), `n`, `size`, `color`, `accent`, `bg`, `bga`, `font`, `titleFont`, `titleColor`, `title`, `rx`, `ry`, `pd` |

Keterangan:
- Warna di URL ditulis 6 digit heks tanpa `#`, misalnya `accent=6ee7ff`.
- `rx` dan `ry` adalah kemiringan dalam derajat (-60 sampai 60), dan `pd` adalah kedalaman perspektif (300 sampai 3000).
- Template chat: `classic`, `glass`, `modern`, `vision`, `pill`, `light`, `apple`, `cyberpunk`, `y2k`, `kawaii`, `minimalis`, `vaporwave`, `grunge`, `esports`, `pixel`, `cottage`, `comic`, `cinematic`.
- Template lagu: `classic`, `retro`, `modern`, `neon`, `vinyl`, `apple`, `cinematic`, `minimal`, `lyrics`, `custom`.
- Animasi chat: `up`, `fade`, `left`, `zoom`, `bounce`, `none`.

## Pakai di OBS

1. Di panel kontrol, isi username TikTok (tanpa @) lalu klik **Hubungkan**.
2. Di OBS, tambahkan **Browser Source** untuk tiap overlay. Salin link dari panel, lalu tempel.
3. Ukuran yang disarankan: chat 500×700, alert 1280×720, dan caption, papan skor, serta lirik 1920×1080 (sesuaikan dengan kanvas).
4. Background overlay sudah transparan. Tidak perlu Chroma Key.
5. Setiap perubahan pengaturan menghasilkan link baru. Salin ulang link dari panel lalu tempel ke Browser Source, atau klik kanan source → **Refresh** setelah link diganti.

Overlay chat dan alert tidak butuh login. Kunci overlay di link sudah cukup.

## Akun dan overlay key

- Setiap akun punya koneksi TikTok, pengaturan, Spotify, dan kunci overlay sendiri. Perubahan di satu akun tidak mengubah akun lain.
- Kunci overlay ada di setiap link dari panel. Siapa pun yang punya link itu bisa melihat overlay, tapi tidak bisa mengubah pengaturan. Kalau link bocor, daftar ulang atau minta kunci baru dari panel.
- Halaman overlay hanya membaca data. Pengecualiannya pemutar YouTube dan extension YT Music, yang melaporkan status lagu dengan kunci yang sama. Mengubah pengaturan, mengirim caption, dan mengatur papan skor hanya bisa dari panel yang sudah login.

## Pasang di VPS (Linux) untuk https://streamover.khincreator.com

Server produksi berjalan di AWS Lightsail (Ubuntu 24.04) dengan susunan berikut:

| Bagian | Isi |
|---|---|
| User | `ubuntu` (user bawaan Lightsail) |
| Folder aplikasi | `/home/ubuntu/streamover` (hasil `git clone` repo ini) |
| Node.js | 22, dipasang dari NodeSource |
| Proses | pm2, nama aplikasi `streamover` |
| HTTPS | Caddy (layanan systemd) dengan `/etc/caddy/Caddyfile`, isinya sama dengan `deploy/Caddyfile` |
| Port | Streamover di `127.0.0.1:3000`, hanya bisa diakses lewat Caddy. Port 80 dan 443 dibuka di tab Networking Lightsail |
| Data | `/home/ubuntu/streamover/data/` (akun, pengaturan, token Spotify). Tidak ikut Git |

Masuk ke server dengan kunci SSH Lightsail: `ssh -i /lokasi/kunci-lightsail.pem ubuntu@streamover.khincreator.com`. Simpan kuncinya di luar folder proyek, misalnya di `~/.ssh/`.

### Pasang dari awal

Asumsi: DNS `streamover.khincreator.com` (record A) sudah mengarah ke IP statis server.

1. Pasang Node.js 22 (NodeSource), pm2, dan Caddy:
   ```
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```
   Untuk Caddy, ikuti petunjuk resmi untuk Ubuntu (paket `caddy` dari repo Caddy).
2. Ambil aplikasi dan pasang dependency:
   ```
   cd ~
   git clone https://github.com/khincc00/streamover.git
   cd streamover
   npm ci --omit=dev
   ```
3. Buat `~/streamover/.env`, lalu batasi aksesnya (`chmod 600 ~/streamover/.env`):
   ```
   PORT=3000
   HOST=127.0.0.1
   PUBLIC_URL=https://streamover.khincreator.com
   TIKTOK_USERNAME=
   ```
4. Jalankan dengan pm2, lalu simpan supaya ikut hidup lagi setelah server reboot:
   ```
   pm2 start server.js --name streamover
   pm2 save
   pm2 startup
   ```
   `pm2 startup` mencetak satu perintah `sudo ...`. Jalankan perintah itu sekali. Tanpa langkah ini, Streamover tidak menyala sendiri setelah server di-restart.
5. Pasang config Caddy: salin `deploy/Caddyfile` ke `/etc/caddy/Caddyfile`, lalu `sudo systemctl reload caddy`. Caddy mengambil sertifikat HTTPS sendiri.
6. Cek: `pm2 ls` (status `online`) dan `pm2 logs streamover`. Lalu buka https://streamover.khincreator.com/login.
7. Di dashboard Spotify, tambahkan redirect `https://streamover.khincreator.com/api/spotify/callback`.

### Update ke versi terbaru

Setelah perubahan di-push ke `main`, jalankan di server:

```
cd ~/streamover
cp -a data ~/streamover-data-backup-$(date +%Y%m%d-%H%M%S)
git pull --ff-only origin main
npm ci --omit=dev          # hanya perlu kalau package.json atau package-lock.json berubah
pm2 restart streamover
pm2 logs streamover --lines 20 --nostream
```

Saat restart, overlay yang sedang terbuka di OBS terputus beberapa detik lalu tersambung lagi sendiri. Panel di browser mungkin perlu dimuat ulang dengan Cmd+Shift+R (Ctrl+Shift+R di Windows) supaya memakai file terbaru.

### Perintah yang sering dipakai

| Perlu | Perintah |
|---|---|
| Status aplikasi | `pm2 ls` |
| Log langsung | `pm2 logs streamover` |
| Restart | `pm2 restart streamover` |
| Status HTTPS | `systemctl status caddy` |
| Log Caddy | `journalctl -u caddy -f` |

Catatan:
- Kalau sebelumnya dijalankan di komputer lain dan ingin dibawa, salin folder `data/` ke server, lalu jaga agar akun yang sama tidak aktif di dua tempat sekaligus.
- Backup folder `data/` secara berkala. Hapus backup lama (`~/streamover-data-backup-*`) kalau sudah tidak perlu.
- Pendaftaran akun terbuka untuk siapa pun. Daftarkan akun Anda segera setelah server jalan, lalu pertimbangkan membatasi pendaftaran.
- `deploy/streamover.service` adalah alternatif pm2 untuk systemd (dengan user `streamover` dan folder `/opt/streamover`). Server produksi tidak memakainya. Pakai salah satu saja, jangan keduanya.

## Menjalankan di server (host lain)

Secara bawaan server hanya bisa diakses dari komputer itu sendiri. Untuk dijalankan di server dan dibuka dari luar:

1. Isi environment berikut di server:
   - `HOST=0.0.0.0`
   - `PORT` sesuai port yang diberikan platform
   - `PUBLIC_URL=https://alamat-anda` (alamat https yang dibuka browser)
2. Di dashboard Spotify, tambahkan redirect `https://alamat-anda/api/spotify/callback` untuk setiap aplikasi Spotify yang dipakai.
3. Buka `https://alamat-anda/login`, lalu daftar akun. Setiap orang membuat akunnya sendiri.
4. Masuk, isi Client ID Spotify (kalau dipakai), dan hubungkan akun TikTok masing-masing.
5. Di OBS, pakai link overlay dari panel. Link itu sudah membawa kunci overlay milik akun itu, jadi tidak perlu login.

Catatan:
- Pendaftaran terbuka untuk siapa pun. Setiap orang hanya boleh menyambungkan akun TikTok yang ia kelola atau yang sudah memberi izin.
- Tombol **Keluar** mencabut sesi di server, jadi sesi itu tidak bisa dipakai lagi dari perangkat mana pun.
- Pengaturan dan token setiap akun disimpan di folder `data/`. Folder itu tidak ikut di-commit.
- Satu akun TikTok hanya boleh terhubung di satu server pada satu waktu. Jangan jalankan di komputer dan di server bersamaan untuk akun yang sama.

### Contoh: https://streamover.khincreator.com dengan Caddy

Cara ini memakai Caddy, yang mengurus HTTPS dan sertifikatnya sendiri. Streamover tetap jalan di komputer atau server yang sama, dan hanya bisa diakses lewat Caddy.

1. Arahkan DNS `streamover.khincreator.com` (record A atau AAAA) ke IP komputer atau server ini. Pastikan port 80 dan 443 terbuka.
2. Isi `.env` (lihat contoh di `.env.example`): `HOST=127.0.0.1`, `PORT=3000`, `PUBLIC_URL=https://streamover.khincreator.com`.
3. Jalankan Streamover: `npm start`.
4. Di terminal lain, jalankan Caddy: `caddy run --config deploy/Caddyfile`. Caddy mengambil sertifikat otomatis saat pertama kali dijalankan.
5. Di dashboard Spotify, tambahkan redirect `https://streamover.khincreator.com/api/spotify/callback`.
6. Buka https://streamover.khincreator.com/login, lalu daftar akun.

Catatan untuk domain publik:
- Karena pendaftaran terbuka, siapa pun bisa membuat akun di server ini. Kalau hanya Anda yang memakainya, pertimbangkan membatasi pendaftaran sebelum dibuka ke internet.
- Jalankan Streamover dengan proses yang tetap hidup setelah terminal ditutup, misalnya dengan pm2 atau layanan sistem.
- Backup folder `data/` secara berkala. Di sana tersimpan akun, pengaturan, dan token Spotify.

## Struktur

```
server.js                  server Express + WebSocket, rute API
src/liveSession.js         koneksi ke live TikTok dan status koneksi
src/normalize.js           mengubah event mentah TikTok (chat, gift, like, follow, share) jadi bentuk sederhana
src/hub.js                 WebSocket yang meneruskan event ke panel dan overlay
src/leaderboard.js         papan skor top gifter dan top tap, per sesi live
src/queue.js               antrean permintaan lagu dari chat
src/library.js             playlist, blacklist, dan daftar lagu
src/lyrics.js              lirik dari LRCLIB dan pencocokan judul
src/spotify.js             koneksi dan kontrol Spotify
src/ytmusic.js             mode extension YT Music
src/youtube.js             pencarian dan import playlist YouTube
src/feed.js                riwayat aktivitas penonton
src/users.js               akun dan kunci overlay
src/samples.js             event tes
public/index.html          panel kontrol
public/panel.js            logika panel kontrol
public/overlay/*.html      halaman overlay untuk OBS
public/shared/*.js         modul yang dipakai panel dan overlay bersama (ws, chat, perspektif, font, papan)
extension/                 extension Chrome untuk mode Tab YT Music
deploy/                    Caddyfile (dipakai di server) dan contoh service systemd
```

## Catatan penting

- **Library tidak resmi.** `tiktok-live-connector` memakai API TikTok yang tidak didokumentasikan. Fitur bisa berhenti bekerja kalau TikTok mengubah sesuatu. Kalau koneksi gagal, cek dulu versi library dengan `npm update tiktok-live-connector`.
- **Lisensi.** `tiktok-live-connector` berlisensi AGPL-3.0. Jika kamu menjalankan modifikasi ini sebagai layanan jaringan atau mendistribusikannya, kamu harus memenuhi syarat AGPL, termasuk menyediakan source code. Untuk pemakaian pribadi di komputer sendiri, syarat ini tidak berlaku.
- **Gift.** Alert gift hanya muncul saat satu rangkaian gift selesai (`repeatEnd`), supaya combo tidak memunculkan puluhan alert. Skor top gifter dihitung dari diamond setiap gift. Perilaku ini belum diuji dengan live sungguhan. Jika ada gift yang tidak muncul, catat namanya dan kabari untuk diperbaiki.
- **Tap layar.** Setiap tap dihitung di papan top tap, tapi tidak dikirim satu per satu ke overlay dan tidak masuk ke aktivitas, supaya tidak membanjiri.
- **Chat lama.** Riwayat chat yang dikirim TikTok saat kamu join tidak ditampilkan (`processInitialData: false`).
- **Auto caption dan pembaca komentar** memakai kemampuan browser (pengenalan suara dan sintesis suara). Hasilnya bisa berbeda antar browser dan sistem operasi.
- **Ketentuan TikTok.** Pastikan pemakaian sesuai ketentuan layanan TikTok dan hanya untuk akun yang kamu kelola atau yang sudah memberi izin.
