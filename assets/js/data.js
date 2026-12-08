/* ==========================================================================
   DATA KONTEN — edit di sini untuk memperbarui isi website.
   ========================================================================== */

window.DATA = {
  /* --- Pengajar --------------------------------------------------------
     Tambah/hapus kartu sesuai kebutuhan. `inisial` dipakai jika foto kosong.
     Klik foto kartu untuk membuka biodata. Isi `bio`, `pendidikan`, dan
     `pengalaman` bila tersedia — kosongkan bila belum ada informasi.
  -------------------------------------------------------------------- */
  pengajar: [
    {
      nama: "Nur Hidayat",
      peran: "Pengajar",
      bidang: "Bimbingan membaca Al-Qur'an",
      foto: "assets/img/pengajar/nur-hidayat.webp",
      inisial: "NH",
      pendidikan: "Universitas Terbuka — Ilmu Hukum, Semester 7\nPernah menempuh pendidikan di Ponpes Almadaniyah Jaro",
      pengalaman: "",
      bio: "",
    },
    {
      nama: "Fatimah",
      peran: "Pengajar",
      bidang: "Bimbingan Iqra & hafalan",
      foto: "assets/img/pengajar/fatimah.webp",
      inisial: "F",
      pendidikan: "",
      pengalaman: "",
      bio: "",
    },
  ],

  /* --- Jadwal ----------------------------------------------------------
     Jadwal sementara di bawah ini dapat diubah kapan saja.
  -------------------------------------------------------------------- */
  jadwal: [
    { hari: "Senin – Rabu", waktu: "Maghrib – Isya", kegiatan: "Belajar Iqra & Al-Qur'an (wajib)", kelas: "Semua kelas" },
    { hari: "Kamis – Ahad", waktu: "—", kegiatan: "Libur", kelas: "—" },
  ],

  /* --- Materi unduhan --------------------------------------------------
     Letakkan file di assets/dokumen/ lalu tulis namanya di `file`.
     Kosongkan `file` untuk menandai "segera hadir".
  -------------------------------------------------------------------- */
  materi: [
    {
      judul: "Buku Prestasi Iqra",
      deskripsi: "Lembar catatan capaian belajar Iqra untuk santri.",
      file: "assets/dokumen/Buku Prestasi Iqra - Baitul Quran Al Hidayah.docx",
      tipe: "DOCX",
    },
    {
      judul: "Buku Prestasi Al-Qur'an",
      deskripsi: "Lembar catatan capaian bacaan Al-Qur'an untuk santri.",
      file: "assets/dokumen/Buku Prestasi Al-Qur'an - Baitul Quran Al Hidayah.docx",
      tipe: "DOCX",
    },
    {
      judul: "Buku Setoran Juz Amma",
      deskripsi: "Lembar setoran hafalan 37 surah Juz Amma dan surah tambahan.",
      file: "assets/dokumen/Buku Setoran Juz Amma - Baitul Quran Al Hidayah.docx",
      tipe: "DOCX",
    },
    {
      judul: "Panduan Makhorijul Huruf",
      deskripsi: "Ringkasan tempat keluarnya huruf hijaiyah.",
      file: "",
      tipe: "PDF",
    },
  ],

  /* --- Berita / pengumuman --------------------------------------------
     Tambah objek baru di urutan paling atas agar tampil pertama.
  -------------------------------------------------------------------- */
  berita: [],

  /* --- Galeri ----------------------------------------------------------
     Sengaja dikosongkan dulu: halaman menampilkan "Galeri segera hadir".
     Nanti cukup isi array ini; foto diletakkan di assets/img/kegiatan/.
     Klik foto untuk membuka versi besar di modal.
  -------------------------------------------------------------------- */
  galeri: [],

  /* --- Data santri ------------------------------------------------------
     Cadangan bila Google Sheets / Firebase belum aktif atau gagal dimuat.
     Sumber utama diatur di site.config.js → sumber.

     NIS memakai nomor urut 01–15. Nama & kelas di bawah ini diselaraskan
     dengan tab "Santri" pada spreadsheet. Saat Sheets aktif, situs selalu
     memakai nama terbaru dari spreadsheet, bukan daftar ini.
  -------------------------------------------------------------------- */
  santri: [
    { nis: "01", nama: "Galih Pambudy", kelas: "SD Kelas 6" },
    { nis: "02", nama: "Ahmad Azzam Putra", kelas: "SD Kelas 6" },
    { nis: "03", nama: "Sayyid Ammar Susanto", kelas: "SD Kelas 4" },
    { nis: "04", nama: "Adam", kelas: "TK Nol Kecil" },
    { nis: "05", nama: "Afkar Gilang Sanjaya", kelas: "SMP/MTs Kelas 1" },
    { nis: "06", nama: "Fauzan", kelas: "SMA/SMK/MA Kelas 1" },
    { nis: "07", nama: "Tole", kelas: "SD Kelas 2" },
    { nis: "08", nama: "Fatih", kelas: "TK Nol Kecil" },
    { nis: "09", nama: "Rafael", kelas: "SD Kelas 5" },
    { nis: "10", nama: "Arsaka", kelas: "TK Nol Kecil" },
    { nis: "11", nama: "Aca", kelas: "TK Nol Kecil" },
    { nis: "12", nama: "Aisyah farisa Sanjaya", kelas: "SD Kelas 1" },
    { nis: "13", nama: "Alya", kelas: "SD Kelas 3" },
    { nis: "14", nama: "Alma", kelas: "Belum Sekolah" },
    { nis: "15", nama: "Soraya", kelas: "SD Kelas 1" },
  ],
};
