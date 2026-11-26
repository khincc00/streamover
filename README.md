# Streamover

Overlay untuk OBS yang menampilkan chat, alert gift/follow/share, lagu Spotify, lirik, soundboard, auto caption, dan papan skor (top gifter dan top tap) dari live TikTok.

Semua berjalan di komputer kamu. Server hanya mendengarkan di `127.0.0.1`, dan tidak ada data yang dikirim ke server lain selain koneksi ke TikTok.

## Persiapan

- Node.js 20 atau lebih baru
- Akun TikTok yang sedang live (atau gunakan tombol "Tes" di panel tanpa live)

```bash
npm install
cp .env.example .env   # opsional, bisa juga isi username lewat panel
npm start
```

Buka panel kontrol di http://127.0.0.1:3000

## Spotify (opsional)

Menampilkan lagu yang sedang diputar di Spotify sebagai overlay.

1. Buat aplikasi di https://developer.spotify.com/dashboard dan pilih API **Web API**. Di bagian Redirect URI, isi persis:
   `http://127.0.0.1:3000/api/spotify/callback` (jangan pakai `localhost`).
2. Salin **Client ID** dari dashboard, tempel di kartu **Spotify** pada panel kontrol, lalu klik **Simpan**.
3. Klik **Hubungkan Spotify** dan setujui izin.

Catatan: mode development Spotify membatasi 5 pengguna per Client ID, dan pemilik aplikasi harus punya akun Spotify Premium. Tambahkan akun yang akan dipakai di bagian User Management pada dashboard. Client ID dan token disimpan di `.spotify.json` dan tidak ikut ter-commit.

Overlay: `http://127.0.0.1:3000/overlay/nowplaying.html` (sama dengan `?source=spotify`)

Template **Custom** (di Spotify Studio, dipakai juga untuk YT Music): unggah background sendiri (PNG, JPG, atau WebP, maks 3 MB), lalu atur warna latar, teks, dan aksen, serta jenis huruf. Background disimpan per akun di server, dan hanya bisa dihapus lewat panel.

Lirik: `http://127.0.0.1:3000/overlay/lyrics.html`. Lirik tersinkron diambil dari [LRCLIB](https://lrclib.net) setiap lagu berganti, tanpa login dan tanpa cookie Spotify. Lagu yang tidak punya lirik tersinkron di LRCLIB hanya menampilkan pesan kosong, dan podcast tidak punya lirik. Untuk menggeser waktu lirik, tambahkan `&offset=<ms>` (positif = lirik muncul lebih lambat, negatif = lebih cepat). Ukuran baris aktif bisa diubah dengan `&size=<px>` (bawaan 56).

Lirik YT Music: `http://127.0.0.1:3000/overlay/lyrics.html?source=youtube`. Judul YouTube dibersihkan dulu (keterangan seperti "(Official Video)" dibuang). Kalau LRCLIB tidak menemukan lirik dan akun Spotify sudah terhubung, judul dicari lewat Spotify untuk dicocokkan ulang. Kalau masih salah, pilih lirik yang benar di kartu **Pilih lirik lagu** di Spotify Studio. Pilihan itu disimpan per lagu. Untuk mode extension, posisi lagu dikirim oleh extension, jadi extension perlu di-reload di `chrome://extensions` setelah update ini.

Permintaan lagu dari chat (`!req judul lagu`) masuk ke daftar, maksimal 5 permintaan dengan satu permintaan per penonton. Lagu dihapus dari daftar saat mulai diputar. Permintaan hanya masuk ke daftar kecuali opsi **Masukkan otomatis ke antrean Spotify** dinyalakan. Opsi itu butuh:
- Akun Spotify yang Premium, dan Spotify sedang aktif di salah satu perangkat.
- Izin antrean. Akun yang sudah terhubung sebelum fitur ini harus klik **Hubungkan Spotify** sekali lagi.

## YT Music (opsional)

YT Music punya halaman sendiri, **YT Music Studio**, terpisah dari Spotify. Ada dua cara memutar lagu, dan bisa dipilih di kartu **YT Music**:

- **Player YouTube** (bawaan). Lagu diputar di dock bawah panel dengan player YouTube. Audionya keluar dari browser yang membuka panel. Tiap lagu di playlist perlu link YouTube. Kalau mau disiarkan, tangkap audio browser di OBS.
- **Tab YT Music (extension)**. Lagu dicari dan diputar di tab `music.youtube.com` yang terbuka di Chrome. Cukup isi judul dan artis. Pasang extension dari folder `extension/` lewat `chrome://extensions` (Mode developer, Load unpacked). Buka panel di `http://127.0.0.1:3000` sekali agar kunci tersimpan, lalu biarkan tab YT Music terbuka. Kontrolnya bergantung pada struktur halaman YT Music, jadi bisa berhenti kalau YouTube mengubah halamannya. Extension mengirim ke server utama `https://streamover.khincreator.com` secara bawaan. Buka panel di alamat itu sekali (atau tempel link overlay dari panel di halaman **Options** extension), supaya alamat dan kunci tersimpan. Kalau server dijalankan di komputer sendiri, buka panel di `127.0.0.1:3000` dan extension akan mengikuti alamat itu. Setelah update extension, muat ulang extension di `chrome://extensions`.

Request dari chat (`!req judul lagu`) dicari di YouTube, dan import playlist juga memakai YouTube API. Hubungkan key di halaman **Settings** panel, atau isi `YOUTUBE_API_KEY` di `.env`. Video yang dibatasi umur atau diblokir di wilayah siaran tidak dipilih; wilayahnya Indonesia, atau isi `YOUTUBE_REGION` (kode negara) di `.env`. Tanpa key, request tetap masuk ke daftar, tapi tidak bisa diputar otomatis. Lagu dari playlist tidak memerlukan key.

## Apple Music (opsional)

Apple Music membutuhkan akun **Apple Developer** berbayar dan kunci MusicKit. Tanpa itu, fitur ini mati dan server tetap jalan seperti biasa.

1. Di https://developer.apple.com, buat **MusicKit key** (Certificates, Identifiers & Profiles → Keys). Simpan file `.p8`, lalu catat **Key ID** dan **Team ID**.
2. Isi di `.env`: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, dan `APPLE_PRIVATE_KEY_FILE` (path ke file `.p8`). Kunci itu tidak pernah dikirim ke panel.
3. Login ke panel, lalu buka `/applemusic.html` di browser yang sama. Login ke Apple Music, dan putar lagu di tab itu. Biarkan tab terbuka selama siaran.
4. Lirik Apple Music: `http://127.0.0.1:3000/overlay/lyrics.html?source=applemusic`, atau dari kartu lirik di Spotify Studio.

Catatan: Apple Music tidak punya API resmi untuk lagu yang sedang diputar, jadi data lagu datang dari halaman di browser, mirip mode extension YT Music. Lirik tetap dari LRCLIB. Cara ini belum diuji dengan akun Apple Music sungguhan.

## Soundboard

Menu **Soundboard** punya 10 slot. Tiap slot bisa diberi nama, diisi suara sendiri (MP3, WAV, atau OGG, maksimal 5 MB), dimainkan, lalu dihapus. Isi file dicek sebelum disimpan, jadi file yang bukan audio ditolak. Suara dimainkan oleh overlay soundboard di OBS (link ada di halaman Soundboard), jadi audionya ikut tertangkap OBS. Volume dan tombol **Hentikan semua** juga ada di halaman itu.

## Auto caption

Mengubah suara streamer menjadi teks realtime di layar. Menu **Auto Caption** di panel.

- **Browser:** Google Chrome atau Microsoft Edge. Pengenalan suara memakai layanan Google (Chrome) atau Microsoft (Edge), jadi perlu internet.
- **Cara jalan:** pengenalan suara berjalan di tab panel, bukan di OBS. Biarkan tab panel terbuka selama live, dan izinkan akses mikrofon saat diminta.
- **Mikrofon:** pilih mikrofon dari daftar. Bar hijau menunjukkan mikrofon itu menangkap suara. Pilihan mikrofon tersimpan, dan kalau mikrofonnya tidak tersambung, caption memakai mikrofon default.
- **Bahasa:** Bahasa Indonesia (bawaan), Inggris, Jawa, Sunda, Melayu, Jepang, dan Korea.
- **Tampilan:** ukuran, jenis huruf, warna teks, lama tampil setelah kalimat selesai, dan kotak gelap di belakang teks. Teks yang belum final tampil sedikit lebih redup.
- **Tes:** kolom **Kirim tes** mengirim teks ke overlay tanpa mikrofon.

Overlay: `http://127.0.0.1:3000/overlay/captions.html`, dengan parameter `size`, `font`, `color`, `hold` (ms), dan `box` (`1` atau `0`). Link lengkapnya disalin dari panel.

## Papan skor

Dua papan peringkat untuk satu sesi live. Menu **Papan Skor** di panel.

- **Top gifter:** peringkat penonton berdasarkan total diamond gift yang dikirim.
- **Top tap:** peringkat penonton berdasarkan jumlah tap layar (event like dari TikTok).
- **Reset:** skor dimulai dari nol setiap kali live baru tersambung. Tombol **Mulai dari nol** di panel juga mereset. Skor hanya disimpan di memori server, jadi hilang kalau server dimulai ulang.
- **Tampilan:** tema **Kaca** (blur), **Neon** (glow), **Emas** (bingkai emas), **Minimal** (tanpa latar), dan **Kustom**. Tema Kustom memakai warna latar, warna teks, warna judul, dan jenis huruf yang kamu pilih. Tema lain juga bisa mengubah jenis huruf dan warna judul.
- **Posisi, jumlah baris (1–10), ukuran teks, dan judul** masing-masing papan bisa diubah. Papan tidak tampil di layar sampai ada data pertama.
- **Pratinjau:** panel selalu menampilkan contoh di pratinjau. Tombol **Kirim contoh ke overlay** mengirim contoh ke overlay yang terbuka tanpa mengubah skor asli, jadi aman dipakai saat live.

Overlay: `http://127.0.0.1:3000/overlay/leaderboard.html?board=gifters` untuk top gifter, dan `?board=tappers` untuk top tap. Parameter lain: `theme`, `pos` (`tl`, `tr`, `bl`, `br`), `n`, `size`, `color`, `accent`, `bg`, `bga`, `font`, `titleFont`, `titleColor`, dan `title`. Link lengkapnya disalin dari panel.

## Perataan chat dan alert

Teks chat dan alert bisa dibuat rata kiri, tengah, kanan, atau rata kiri-kanan (**Rata kiri-kanan**). Pilihannya ada di halaman Template chat untuk chat, dan di halaman Alert untuk alert. Parameter URL: `align=left|center|right|justify`. Bawaan chat rata kiri, dan alert di tengah.

Catatan: rata kiri-kanan hanya terlihat pada pesan yang turun ke baris kedua. Pesan satu baris tampak sama dengan rata kiri.

## Pakai di OBS

1. Di panel kontrol, isi username TikTok (tanpa @) lalu klik **Hubungkan**.
2. Di OBS, tambahkan **Browser Source** untuk tiap overlay:
   - Chat: `http://127.0.0.1:3000/overlay/chat.html?size=22&max=15&template=classic&anim=up&dur=250&align=left` (template: `classic`, `glass`, `modern`, `vision`, `pill`, `light`; animasi: `up`, `fade`, `left`, `zoom`, `bounce`, `none`; perataan: `left`, `center`, `right`, `justify`; semua bisa diatur di panel kontrol)
   - Warna sendiri (opsional, tambahkan `custom=1` lalu `accent`, `text`, `bg` berisi 6 digit heks tanpa `#`, misalnya `accent=6ee7ff`)
   - Alert: `http://127.0.0.1:3000/overlay/alerts.html?duration=4000&align=center` (follow, share, dan gift; memakai template, animasi, dan warna yang sama dengan chat)
   - Lirik, soundboard, auto caption, dan papan skor: salin link masing-masing dari panel. Link itu sudah berisi semua pengaturan dan kunci overlay.
   - Spotify dan YT Music: link `nowplaying.html` dengan `?source=spotify` atau `?source=youtube`, masing-masing dari kartu di YT Music Studio atau Spotify Studio
3. Ukuran yang disarankan: chat 500×700, alert 1280×720, caption dan papan skor 1920×1080 (sesuaikan dengan kanvas).
   Setiap perubahan pengaturan menghasilkan link baru. Salin ulang link dari panel lalu tempel ke Browser Source, atau klik kanan source → **Refresh** setelah link diganti.
4. Background overlay sudah transparan. Tidak perlu Chroma Key.

Link juga bisa disalin langsung dari panel kontrol.

## Pasang di VPS (Linux) untuk https://streamover.khincreator.com

Cara ini untuk server sendiri, bukan komputer lokal. Asumsi: Ubuntu/Debian dengan akses sudo, dan DNS `streamover.khincreator.com` sudah mengarah ke IP server.

1. Pasang Node.js 20 atau lebih baru, dan Caddy (ikuti dokumentasi resmi masing-masing untuk distro Anda).
2. Buat user dan folder aplikasi:
   ```
   sudo useradd --system --create-home --shell /usr/sbin/nologin streamover
   sudo git clone https://github.com/khincc00/streamover.git /opt/streamover
   sudo chown -R streamover:streamover /opt/streamover
   ```
3. Pasang dependency sebagai user itu: `cd /opt/streamover && sudo -u streamover npm ci --omit=dev`.
4. Buat `/opt/streamover/.env` dengan isi berikut, lalu batasi aksesnya (`sudo chmod 600 /opt/streamover/.env`):
   ```
   PORT=3000
   HOST=127.0.0.1
   PUBLIC_URL=https://streamover.khincreator.com
   ```
5. Pasang service: salin `deploy/streamover.service` ke `/etc/systemd/system/`, sesuaikan lokasi `node` (cek dengan `which node`), lalu jalankan `sudo systemctl daemon-reload && sudo systemctl enable --now streamover`.
6. Pasang Caddy dengan config `deploy/Caddyfile`: salin ke `/etc/caddy/Caddyfile`, lalu `sudo systemctl reload caddy`. Caddy mengambil sertifikat HTTPS sendiri.
7. Cek: `systemctl status streamover` dan `journalctl -u streamover -f`. Lalu buka https://streamover.khincreator.com/login.
8. Di dashboard Spotify, tambahkan redirect `https://streamover.khincreator.com/api/spotify/callback`.

Catatan:
- Data akun, pengaturan, dan token Spotify ada di `/opt/streamover/data/`. Kalau sebelumnya dijalankan di komputer lain dan ingin dibawa, salin folder `data/` itu ke server, lalu jaga agar akun yang sama tidak aktif di dua tempat sekaligus.
- Update aplikasi: `cd /opt/streamover && sudo -u streamover git pull && sudo -u streamover npm ci --omit=dev && sudo systemctl restart streamover`.
- Pendaftaran akun terbuka untuk siapa pun. Daftarkan akun Anda segera setelah server jalan, lalu pertimbangkan membatasi pendaftaran.

## Menjalankan di server (Botkeep atau host lain)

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
- Setiap akun punya koneksi TikTok, pengaturan, Spotify, dan kunci overlay sendiri. Perubahan di satu akun tidak mengubah akun lain.
- Pendaftaran terbuka untuk siapa pun. Setiap orang hanya boleh menyambungkan akun TikTok yang ia kelola atau yang sudah memberi izin.
- Tombol **Keluar** mencabut sesi di server, jadi sesi itu tidak bisa dipakai lagi dari perangkat mana pun.
- Pengaturan dan token setiap akun disimpan di folder `data/`. Folder itu tidak ikut di-commit.
- Satu akun TikTok hanya boleh terhubung di satu server pada satu waktu. Jangan jalankan di komputer dan di server bersamaan untuk akun yang sama.

### Contoh: https://streamover.khincreator.com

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
server.js              server Express + WebSocket, rute API
src/liveSession.js     koneksi ke live TikTok dan status koneksi
src/normalize.js       mengubah event mentah TikTok jadi bentuk sederhana
src/hub.js             WebSocket yang meneruskan event ke panel dan overlay
src/leaderboard.js     papan skor top gifter dan top tap, per sesi live
src/samples.js         event tes
public/index.html      panel kontrol
public/overlay/*.html  halaman overlay untuk OBS (chat, alert, lirik, caption, papan skor, dll.)
public/shared/*.js     modul yang dipakai panel dan overlay bersama (ws, chat, perspektif, font)
```

## Catatan penting

- **Library tidak resmi.** `tiktok-live-connector` memakai API TikTok yang tidak didokumentasikan. Fitur bisa berhenti bekerja kalau TikTok mengubah sesuatu. Kalau koneksi gagal, cek dulu versi library dengan `npm update tiktok-live-connector`.
- **Lisensi.** `tiktok-live-connector` berlisensi AGPL-3.0. Jika kamu menjalankan modifikasi ini sebagai layanan jaringan atau mendistribusikannya, kamu harus memenuhi syarat AGPL, termasuk menyediakan source code. Untuk pemakaian pribadi di komputer sendiri, syarat ini tidak berlaku.
- **Gift.** Alert gift hanya muncul saat satu rangkaian gift selesai (`repeatEnd`), supaya combo tidak memunculkan puluhan alert. Perilaku ini belum diuji dengan live sungguhan. Jika ada gift yang tidak muncul, catat namanya dan kabari untuk diperbaiki.
- **Chat lama.** Riwayat chat yang dikirim TikTok saat kamu join tidak ditampilkan (`processInitialData: false`).
- **Ketentuan TikTok.** Pastikan pemakaian sesuai ketentuan layanan TikTok dan hanya untuk akun yang kamu kelola atau yang sudah memberi izin.
