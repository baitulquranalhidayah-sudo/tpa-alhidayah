#!/usr/bin/env node
/**
 * Generator halaman HTML statis untuk setiap berita di assets/js/berita.json.
 * Dijalankan otomatis oleh GitHub Actions saat berita.json diperbarui via Pages CMS.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const BERITA_JSON = path.join(ROOT, "assets", "js", "berita.json");
const BERITA_DIR = path.join(ROOT, "berita");
const SITE_URL = "https://baitulquranalhidayah-sudo.github.io/tpa-alhidayah";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatTanggal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatIsi(text) {
  if (!text) return "";
  if (/<[a-z][\s\S]*>/i.test(text)) {
    return text;
  }
  return text
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("## ")) {
        return `<h2 class="mt-8 mb-3 font-display text-2xl font-bold text-brand-900">${esc(trimmed.slice(3))}</h2>`;
      }
      const lines = trimmed.split("\n");
      if (lines.every((l) => l.trim().startsWith("- "))) {
        const items = lines
          .map((l) => `<li>${esc(l.trim().slice(2))}</li>`)
          .join("");
        return `<ul class="my-4 list-disc space-y-2 pl-6 text-brand-700">${items}</ul>`;
      }
      return `<p class="my-4 leading-relaxed text-brand-700">${esc(trimmed).replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");
}

function renderHtml(b, slug) {
  const judul = b.judul || "Berita";
  const ringkasan = b.ringkasan || b.ringkas || "";
  const kategori = b.kategori || "Informasi";
  const tanggal = formatTanggal(b.tanggal);
  const gambar = b.gambar || "";
  const canonical = `${SITE_URL}/berita/${encodeURIComponent(slug)}/`;
  const ogImage = gambar ? `${SITE_URL}/${gambar.replace(/^\/+/, "")}` : "";

  return `<!DOCTYPE html>
<html lang="id" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <base href="../../">
  <title>${esc(judul)} — Baitul Qur'an Al-Hidayah</title>
  <meta name="description" content="${esc(ringkasan)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(judul)}">
  <meta property="og:description" content="${esc(ringkasan)}">
  <meta property="og:url" content="${esc(canonical)}">
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ""}
  <link rel="icon" type="image/png" href="assets/img/logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            brand: {
              50: "#f2f7f4",
              100: "#dfece4",
              200: "#c0d9ca",
              300: "#95bfa6",
              400: "#679f7f",
              500: "#43815f",
              600: "#31674a",
              700: "#28533c",
              800: "#224332",
              900: "#1d372a",
              950: "#0f1f17",
            },
            gold: {
              300: "#f3d57a",
              400: "#ecc048",
              500: "#e2ab27",
            },
          },
          fontFamily: {
            sans: ["Inter", "system-ui", "sans-serif"],
            display: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
          },
        },
      },
    };
  </script>
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body class="flex min-h-screen flex-col bg-brand-50 font-sans text-brand-900 antialiased">
  <header class="sticky top-0 z-50 bg-brand-800/95 shadow-soft backdrop-blur">
    <div class="container-bq flex items-center justify-between gap-4 py-3">
      <a href="index.html#beranda" class="flex items-center gap-3" aria-label="Beranda Baitul Qur'an Al-Hidayah">
        <img src="assets/img/logo/logo-mark.png" alt="Logo Baitul Qur'an Al-Hidayah" width="44" height="44" class="h-11 w-11 rounded-full ring-1 ring-gold-500/40">
        <span class="leading-tight">
          <span class="block font-display text-lg font-semibold text-white sm:text-xl">Baitul Qur'an</span>
          <span class="block text-[11px] font-medium uppercase tracking-[.2em] text-gold-400">Al-Hidayah</span>
        </span>
      </a>

      <nav class="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
        <a href="index.html#beranda" class="nav-link">Beranda</a>
        <a href="index.html#profil" class="nav-link">Profil</a>
        <a href="index.html#program" class="nav-link">Program</a>
        <a href="index.html#jadwal" class="nav-link">Jadwal</a>
        <a href="index.html#galeri" class="nav-link">Galeri</a>
        <a href="berita/" class="nav-link text-gold-300">Berita</a>
        <div class="relative">
          <button id="dropdown-btn" type="button" class="nav-link flex items-center gap-1.5" aria-expanded="false" aria-haspopup="true">
            Layanan <i class="fa-solid fa-chevron-down text-[10px] opacity-70"></i>
          </button>
          <div id="dropdown-layanan" class="absolute right-0 top-full z-50 mt-2 hidden w-52 overflow-hidden rounded-xl border border-brand-100 bg-white py-1.5 shadow-card">
            <a href="index.html#pengajar" class="block px-4 py-2.5 text-sm text-brand-800 hover:bg-brand-50">Pengajar</a>
            <a href="index.html#materi" class="block px-4 py-2.5 text-sm text-brand-800 hover:bg-brand-50">Materi Belajar</a>
            <a href="index.html#absensi" class="block px-4 py-2.5 text-sm text-brand-800 hover:bg-brand-50">Cek Absensi</a>
            <a href="index.html#progres" class="block px-4 py-2.5 text-sm text-brand-800 hover:bg-brand-50">Cek Progres</a>
            <a href="index.html#live" class="block px-4 py-2.5 text-sm text-brand-800 hover:bg-brand-50">Siaran Langsung</a>
          </div>
        </div>
        <a href="index.html#pendaftaran" class="btn-gold ml-2 !px-5 !py-2.5"><i class="fa-solid fa-user-plus text-xs"></i> Daftar</a>
      </nav>

      <button id="menu-btn" type="button" class="rounded-lg p-2.5 text-2xl text-white transition hover:bg-white/10 lg:hidden" aria-expanded="false" aria-controls="mobile-panel" aria-label="Buka menu">
        <i class="fa-solid fa-bars"></i>
      </button>
    </div>

    <div id="mobile-panel" class="hidden lg:hidden">
      <div id="mobile-backdrop" class="fixed inset-0 top-0 z-40 bg-brand-950/60"></div>
      <nav class="relative z-50 max-h-[calc(100vh-70px)] overflow-y-auto border-t border-white/10 bg-brand-900 px-4 py-4" aria-label="Navigasi mobile">
        <div class="grid gap-1 text-sm">
          <a href="index.html#beranda" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Beranda</a>
          <a href="index.html#profil" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Profil</a>
          <a href="index.html#program" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Program</a>
          <a href="index.html#jadwal" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Jadwal</a>
          <a href="index.html#galeri" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Galeri</a>
          <a href="berita/" class="rounded-lg px-3 py-3 text-gold-300 hover:bg-white/10">Berita</a>
          <p class="mt-2 px-3 pt-2 text-[11px] font-semibold uppercase tracking-widest text-gold-400">Layanan</p>
          <a href="index.html#pengajar" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Pengajar</a>
          <a href="index.html#materi" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Materi Belajar</a>
          <a href="index.html#absensi" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Cek Absensi</a>
          <a href="index.html#progres" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Cek Progres</a>
          <a href="index.html#live" class="rounded-lg px-3 py-3 text-white/90 hover:bg-white/10">Siaran Langsung</a>
          <a href="index.html#pendaftaran" class="btn-gold mt-3"><i class="fa-solid fa-user-plus text-xs"></i> Daftar Santri Baru</a>
        </div>
      </nav>
    </div>
  </header>

  <main id="artikel" class="flex-grow">
    <article class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center gap-3">
        <span class="rounded-full bg-gold-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-900">${esc(kategori)}</span>
        ${tanggal ? `<span class="text-sm text-brand-400"><i class="fa-regular fa-calendar mr-1.5"></i>${esc(tanggal)}</span>` : ""}
      </div>
      <h1 class="mt-4 font-display text-3xl font-bold leading-tight text-brand-900 sm:text-4xl">${esc(judul)}</h1>
      ${
        gambar
          ? `<figure class="mt-8 overflow-hidden rounded-2xl shadow-soft"><img src="${esc(gambar)}" alt="${esc(judul)}" class="w-full object-cover"><figcaption class="bg-white px-4 py-3 text-center text-xs text-brand-400">Dokumentasi Baitul Qur'an Al-Hidayah</figcaption></figure>`
          : ""
      }
      <div class="mt-8 text-base leading-relaxed text-brand-700">
        ${formatIsi(b.isi || ringkasan)}
      </div>
    </article>
  </main>

  <footer class="mt-16 bg-brand-950 text-brand-200">
    <div class="container-bq grid gap-10 py-12 md:grid-cols-3">
      <div>
        <div class="flex items-center gap-3">
          <img src="assets/img/logo/logo-mark.png" alt="Logo" class="h-12 w-12 rounded-full ring-1 ring-gold-500/40">
          <div>
            <p class="font-display text-lg font-semibold text-white" data-site="nama"></p>
            <p class="text-xs uppercase tracking-[.18em] text-gold-500" data-site="jenis"></p>
          </div>
        </div>
        <p class="mt-4 max-w-sm text-sm leading-relaxed text-brand-300" data-site="tagline"></p>
      </div>
      <div>
        <h2 class="text-xs font-semibold uppercase tracking-[.18em] text-gold-500">Tautan</h2>
        <ul class="mt-4 grid gap-3 text-sm">
          <li><a href="index.html#profil" class="hover:text-white">Profil</a></li>
          <li><a href="index.html#program" class="hover:text-white">Program</a></li>
          <li><a href="index.html#jadwal" class="hover:text-white">Jadwal</a></li>
          <li><a href="berita/" class="hover:text-white">Berita</a></li>
          <li><a href="index.html#pendaftaran" class="hover:text-white">Pendaftaran</a></li>
        </ul>
      </div>
      <div>
        <h2 class="text-xs font-semibold uppercase tracking-[.18em] text-gold-500">Kontak</h2>
        <ul class="mt-4 space-y-3 text-sm">
          <li class="flex gap-2.5"><i class="fa-solid fa-location-dot mt-1 text-gold-600"></i><span><span data-site="alamat1"></span><br><span data-site="alamat2"></span></span></li>
          <li class="flex gap-2.5"><i class="fa-brands fa-whatsapp mt-1 text-gold-600"></i><span id="footer-wa-list"></span></li>
          <li class="flex gap-2.5"><i class="fa-regular fa-clock mt-1 text-gold-600"></i><span data-site="jam"></span></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-white/10">
      <div class="container-bq flex flex-col items-center justify-between gap-3 py-5 text-xs sm:flex-row">
        <p>© <span data-site="tahun"></span> <span data-site="nama"></span>. Seluruh hak cipta dilindungi.</p>
        <p>Desa Keluang · Kec. Kuaro · Kab. Paser · Kalimantan Timur</p>
      </div>
    </div>
  </footer>
  <script src="assets/js/data.js"></script>
  <script src="assets/js/app.js"></script>
</body>
</html>
`;
}

function main() {
  if (!fs.existsSync(BERITA_JSON)) {
    console.error("berita.json tidak ditemukan:", BERITA_JSON);
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(BERITA_JSON, "utf8"));
  const items = Array.isArray(data.items) ? data.items : [];
  let count = 0;

  for (const item of items) {
    const slug = item.slug ? slugify(item.slug) : slugify(item.judul);
    if (!slug) continue;
    const outDir = path.join(BERITA_DIR, slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), renderHtml(item, slug), "utf8");
    count++;
    console.log("Generated:", `berita/${slug}/index.html`);
  }
  console.log(`Selesai: ${count} halaman berita dibuat.`);
}

main();
