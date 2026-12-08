/* ==========================================================================
   SUMBER DATA PENDATAAN SANTRI
   --------------------------------------------------------------------------
   Satu pintu untuk mengambil data absensi & progres. Urutan yang dipakai:
     1. Firebase Firestore  (bila SITE.firebase.enabled = true)
     2. Google Sheets       (bila SITE.sumber.mode = "sheets" dan ID terisi)
     3. Data identitas lokal (assets/js/data.js)

   Bentuk tab yang didukung:
     • Tab log     : nis | tanggal | status | keterangan
                     nis | tanggal | bacaan | catatan
                     nis | nama | tanggal | bacaan | catatan
                     nis | nama | jenis kelamin | kelas | tanggal | kehadiran
     • Tab matriks : tanggal | 01 | 02 | 03 | …   (isi H/I/S/A)
                     (baris berisi nama di bawah header diabaikan otomatis)
     • Tab live    : status | judul | link | keterangan
                     status = "aktif" untuk siaran yang sedang berjalan

   Sumber tampilan:
     • Tabel absensi = baris pada tab Kehadiran (tanggal pertemuan terbaru).
     • Cek progres  = baris pada tab Progres.
   Tab Santri hanya dipakai sebagai cadangan nama/kelas dan identitas saat
   pencarian; tidak menambah baris ke tabel.

   Kolom "kehadiran" dibaca sebagai status. Nilai Hadir/Sakit/Izin/Alpa
   diterima apa adanya; H/I/S/A juga dikenal. Baris tanpa tanggal diabaikan.

   Google Sheets dibaca lewat endpoint "gviz" (CSV) sehingga spreadsheet
   cukup dibagikan "Anyone with the link → Viewer" (tanpa server, tanpa API key).
   ========================================================================== */
window.SUMBER = (function () {
  "use strict";

  const SITE = window.SITE || {};
  const cfg = SITE.sumber || {};
  const sc = cfg.sheets || {};

  const MODE = cfg.mode || "lokal";
  const ID = idSpreadsheet(sc.id);
  const TAB = {
    santri: (sc.tab && sc.tab.santri) || "Santri",
    absensi: (sc.tab && sc.tab.absensi) || "Kehadiran",
    progres: (sc.tab && sc.tab.progres) || "Progres",
    live: (sc.tab && sc.tab.live) || "Live",
  };
  const CACHE_MENIT = Number(sc.cacheMenit) >= 0 ? Number(sc.cacheMenit) : 5;

  /* --- Util ----------------------------------------------------------- */

  /** Ambil ID dari URL spreadsheet lengkap bila pengguna menempel URL. */
  function idSpreadsheet(v) {
    const s = String(v || "").trim();
    if (!s) return "";
    const m = s.match(/\/d\/([a-zA-Z0-9-_]{20,})/);
    return m ? m[1] : s;
  }

  /** Parser CSV RFC 4180 sederhana (mendukung tanda kutip & koma di dalam sel). */
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let dalamKutip = false;
    const s = String(text || "").replace(/^\uFEFF/, "");

    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (dalamKutip) {
        if (c === '"') {
          if (s[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            dalamKutip = false;
          }
        } else {
          field += c;
        }
      } else if (c === '"') {
        dalamKutip = true;
      } else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (c !== "\r") {
        field += c;
      }
    }
    if (field !== "" || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter((r) => r.some((v) => String(v).trim() !== ""));
  }

  /** "No Induk" → "no induk" agar nama kolom tidak sensitif format. */
  function kunci(v) {
    return String(v == null ? "" : v)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  const ALIAS = {
    nis: ["nis", "no induk", "nomor induk", "no induk santri", "nomor induk santri", "kode", "kode santri", "id"],
    nama: ["nama", "nama santri", "nama lengkap"],
    kelas: ["kelas", "level", "kelas level"],
    aktif: ["aktif", "status aktif"],
    tanggal: ["tanggal", "tgl", "hari tanggal", "waktu"],
    status: ["status", "kehadiran", "status kehadiran"],
    keterangan: ["keterangan", "ket", "alasan"],
    bacaan: ["bacaan", "capaian bacaan", "materi bacaan"],
    catatan: ["catatan", "catatan pengajar", "note", "keterangan"],
  };

  function ambilKolom(obj, nama) {
    const daftar = ALIAS[nama] || [nama];
    for (const a of daftar) {
      const k = kunci(a);
      if (Object.prototype.hasOwnProperty.call(obj, k) && String(obj[k]).trim() !== "") return obj[k];
    }
    return "";
  }

  /** Terima 2026-11-22, 22/11/2026, 22-11-2026, atau teks tanggal lain. */
  function parseTanggal(v) {
    const s = String(v || "").trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    if (m) {
      let a = +m[1];
      let b = +m[2];
      let y = +m[3];
      if (y < 100) y += 2000;
      // Indonesia memakai hari/bulan/tahun. Jika angka kedua > 12, berarti
      // formatnya bulan/hari/tahun (mis. 11/22/2026).
      let hari = a;
      let bulan = b;
      if (b > 12 && a <= 12) {
        hari = b;
        bulan = a;
      }
      return new Date(y, bulan - 1, hari);
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function isoTanggal(d) {
    if (!d) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  /** "01" dan "1" dianggap NIS yang sama; kode non-angka tidak diubah. */
  function normalNis(v) {
    return String(v == null ? "" : v)
      .trim()
      .toLowerCase()
      .replace(/^0+(?=\d)/, "");
  }

  /** Header matriks boleh berupa "01" atau "01 - Galih". */
  function nisDariHeader(v) {
    const s = String(v || "").trim();
    const m = s.match(/^0*(\d+)/);
    return m ? normalNis(m[1]) : normalNis(s);
  }

  const STATUS_KODE = {
    h: "Hadir",
    hadir: "Hadir",
    i: "Izin",
    izin: "Izin",
    s: "Sakit",
    sakit: "Sakit",
    a: "Alfa",
    alfa: "Alfa",
    alpha: "Alfa",
    alpa: "Alpa", // tanpa kabar — ejaan yang dipakai di template
  };

  function statusDari(v) {
    const asli = String(v == null ? "" : v).trim();
    if (!asli) return "";
    return STATUS_KODE[asli.toLowerCase()] || asli;
  }

  /* --- Cache ---------------------------------------------------------- */

  function kunciCache(tab) {
    return `sumber:${ID}:${tab}`;
  }

  function bacaCache(tab) {
    try {
      const raw = sessionStorage.getItem(kunciCache(tab));
      if (!raw) return null;
      const isi = JSON.parse(raw);
      if (!isi || typeof isi.waktu !== "number") return null;
      if (Date.now() - isi.waktu > CACHE_MENIT * 60000) return null;
      return isi;
    } catch (err) {
      return null;
    }
  }

  function tulisCache(tab, data) {
    try {
      sessionStorage.setItem(kunciCache(tab), JSON.stringify(data));
    } catch (err) {
      /* mode privat / kuota penuh — abaikan, cukup pakai memori */
    }
  }

  const memori = new Map();

  /** Cache memori ikut kedaluwarsa sesuai cacheMenit (dulu tidak pernah). */
  function masihSegar(data) {
    return !!data && typeof data.waktu === "number" && Date.now() - data.waktu < CACHE_MENIT * 60000;
  }

  /** Bersihkan cache supaya pencarian berikutnya benar-benar mengambil data baru. */
  function hapusCache() {
    memori.clear();
    try {
      const awalan = `sumber:${ID}:`;
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith(awalan))
        .forEach((k) => sessionStorage.removeItem(k));
    } catch (err) {
      /* sessionStorage tidak tersedia — cache memori sudah ikut dibersihkan */
    }
  }

  /* --- Ambil satu tab (tabel mentah) ---------------------------------- */

  function urlTab(tab) {
    return (
      "https://docs.google.com/spreadsheets/d/" +
      encodeURIComponent(ID) +
      "/gviz/tq?tqx=out:csv&headers=1&sheet=" +
      encodeURIComponent(tab) +
      // Penanda unik untuk menghindari cache perantara. Response gviz sendiri
      // sudah no-store, tetapi ini membuat setiap permintaan benar-benar baru.
      "&_=" +
      Date.now()
    );
  }

  async function muatTabel(tab, paksa) {
    if (!paksa) {
      const m = memori.get(tab);
      if (masihSegar(m)) return m;

      const cache = bacaCache(tab);
      if (cache) {
        memori.set(tab, cache);
        return cache;
      }
    }

    const res = await fetch(urlTab(tab), { cache: "no-store", credentials: "omit" });
    if (!res.ok) throw new Error(`Sheets "${tab}" tidak dapat dibaca (HTTP ${res.status}).`);

    const teks = await res.text();
    if (/^\s*<(!doctype|html)/i.test(teks)) {
      throw new Error(`Sheets "${tab}" belum dibagikan untuk publik.`);
    }

    const data = { waktu: Date.now(), rows: parseCsv(teks) };
    memori.set(tab, data);
    tulisCache(tab, data);
    return data;
  }

  /** Ubah tabel berheader menjadi objek per baris (format log). */
  function keObjek(rows) {
    if (!rows.length) return [];
    const header = rows[0].map(kunci);
    return rows.slice(1).map((r, i) => {
      const obj = {};
      header.forEach((h, j) => {
        if (h) obj[h] = String(r[j] == null ? "" : r[j]).trim();
      });
      const d = parseTanggal(ambilKolom(obj, "tanggal"));
      return {
        _i: i,
        _ms: d ? d.getTime() : 0,
        nis: ambilKolom(obj, "nis"),
        nama: ambilKolom(obj, "nama"),
        kelas: ambilKolom(obj, "kelas"),
        aktif: ambilKolom(obj, "aktif"),
        tanggal: isoTanggal(d),
        status: statusDari(ambilKolom(obj, "status")),
        keterangan: ambilKolom(obj, "keterangan"),
        bacaan: ambilKolom(obj, "bacaan"),
        catatan: ambilKolom(obj, "catatan"),
      };
    });
  }

  /** Tab absensi boleh berbentuk log (kolom nis) atau matriks (kolom NIS).
   *  Tab seperti "Rekab Absen" kadang hanya punya kolom nama + tanggal +
   *  kehadiran (tanpa NIS); bentuk itu tetap dianggap log. */
  function apakahLog(rows) {
    if (!rows || !rows.length) return true;
    const h = rows[0].map(kunci);
    return (
      h.includes("nis") ||
      (h.includes("nama") &&
        h.includes("tanggal") &&
        (h.includes("kehadiran") || h.includes("status")))
    );
  }

  /** Ubah tabel matriks (tanggal × santri) menjadi baris log per santri. */
  function keMatriks(rows) {
    if (rows.length < 2) return [];
    const header = rows[0].map((v) => String(v == null ? "" : v).trim());
    const kolom = [];
    header.forEach((h, j) => {
      if (j === 0) return; // kolom pertama = tanggal
      const nis = nisDariHeader(h);
      if (nis) kolom.push({ j, nis });
    });

    const hasil = [];
    let urut = 0;
    rows.slice(1).forEach((r) => {
      const d = parseTanggal(r[0]);
      if (!d) return; // baris nama / baris kosong
      const tanggal = isoTanggal(d);
      kolom.forEach(({ j, nis }) => {
        const status = statusDari(r[j]);
        if (!status) return; // sel kosong = belum dicatat
        hasil.push({
          _i: urut++,
          _ms: d.getTime(),
          nis,
          nama: "",
          kelas: "",
          aktif: "Ya",
          tanggal,
          status,
          keterangan: "",
          bacaan: "",
          catatan: "",
        });
      });
    });
    return hasil;
  }

  /**
   * Isi NIS dari nama bila tab log tidak punya kolom NIS (mis. tab lama
   * "Rekab Absen" memakai kolom "no" + nama). Nilai dari sheet tetap dipakai.
   */
  function lengkapiNis(baris, master) {
    const peta = new Map();
    master.forEach((m) => {
      if (m.nama) peta.set(kunci(m.nama), m.nis);
    });
    return baris.map((r) => {
      if (!r.nis && r.nama) r.nis = peta.get(kunci(r.nama)) || "";
      return r;
    });
  }

  /** Tab master santri; opsional — bila belum ada, situs tetap jalan. */
  async function muatSantri(paksa) {
    const peta = new Map();
    let data;
    try {
      data = await muatTabel(TAB.santri, paksa);
    } catch (err) {
      console.warn("[sumber] Tab santri tidak terbaca:", err.message);
      return peta;
    }
    keObjek(data.rows).forEach((r) => {
      const nis = String(r.nis || "").trim();
      if (!nis) return;
      // Status aktif tidak dipakai untuk menyembunyikan santri: semua yang
      // terdaftar tetap bisa dicari dan dipakai sebagai cadangan identitas.
      peta.set(normalNis(nis), { nis, nama: r.nama || "", kelas: r.kelas || "" });
    });
    return peta;
  }

  /* --- Siaran langsung (vdo.ninja) ------------------------------------ */

  // Hanya parameter penonton yang dibawa ke halaman. Parameter "push",
  // "director", "password", dan sejenisnya sengaja dibuang: link itu memberi
  // orang lain kendali atas siaran dan tidak boleh dipublikasikan.
  const PARAM_LIVE = new Set(["view", "room"]);

  /** Terima URL penonton vdo.ninja / kode room, hasilkan URL bersih. */
  function urlVdoNinja(nilai) {
    const s = String(nilai || "").trim();
    if (!s) return "";

    let u;
    try {
      if (/^https?:\/\//i.test(s)) u = new URL(s);
      else if (/^(www\.)?vdo\.ninja\//i.test(s)) u = new URL("https://" + s);
      else if (s.charAt(0) === "?") u = new URL("https://vdo.ninja/" + s);
      else u = new URL("https://vdo.ninja/?view=" + encodeURIComponent(s));
    } catch (err) {
      return "";
    }
    if (!/^(www\.)?vdo\.ninja$/i.test(u.hostname)) return "";
    u.protocol = "https:";

    const param = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      const nama = k.toLowerCase();
      const bersih = String(v || "").trim();
      if (PARAM_LIVE.has(nama) && bersih) param.set(nama, bersih);
    });

    // Bentuk pendek: vdo.ninja/KODE (tanpa tanda "?").
    if (!param.has("view")) {
      const ruas = u.pathname.split("/").filter(Boolean);
      if (ruas.length && /^[a-z0-9_-]{3,64}$/i.test(ruas[0])) param.set("view", ruas[0]);
    }

    const query = param.toString();
    // Link "push"/director saja tidak menghasilkan view/room → ditolak.
    return query ? "https://vdo.ninja/?" + query : "";
  }

  /** Terima URL Twitch (channel atau video), hasilkan URL embed & URL asli. */
  function urlTwitch(nilai) {
    const s = String(nilai || "").trim();
    if (!s) return null;

    let u;
    try {
      if (/^https?:\/\//i.test(s)) u = new URL(s);
      else if (/^(www\.|player\.)?twitch\.tv\//i.test(s)) u = new URL("https://" + s);
      else return null;
    } catch (err) {
      return null;
    }
    if (!/^(www\.|player\.)?twitch\.tv$/i.test(u.hostname)) return null;

    const parent = (typeof window !== "undefined" && window.location && window.location.hostname) || "localhost";
    const param = new URLSearchParams();
    param.set("parent", parent);
    param.set("autoplay", "false");

    let linkAsli = "";
    if (/^player\.twitch\.tv$/i.test(u.hostname)) {
      const ch = u.searchParams.get("channel");
      const vid = u.searchParams.get("video");
      if (ch && /^[a-z0-9_]{2,32}$/i.test(ch)) {
        param.set("channel", ch);
        linkAsli = "https://www.twitch.tv/" + ch;
      } else if (vid && /^[a-z0-9]+$/i.test(vid)) {
        param.set("video", vid);
        linkAsli = "https://www.twitch.tv/videos/" + vid.replace(/^v/i, "");
      } else {
        return null;
      }
    } else {
      const ruas = u.pathname.split("/").filter(Boolean);
      if (ruas.length >= 2 && ruas[0].toLowerCase() === "videos" && /^\d+$/.test(ruas[1])) {
        param.set("video", ruas[1]);
        linkAsli = "https://www.twitch.tv/videos/" + ruas[1];
      } else if (ruas.length >= 1 && /^[a-z0-9_]{2,32}$/i.test(ruas[0])) {
        param.set("channel", ruas[0]);
        linkAsli = "https://www.twitch.tv/" + ruas[0];
      } else {
        return null;
      }
    }

    return {
      embed: "https://player.twitch.tv/?" + param.toString(),
      link: linkAsli,
    };
  }

  function barisLive(rows) {
    if (!rows || rows.length < 2) return [];
    const header = rows[0].map(kunci);
    return rows
      .slice(1)
      .map((r, i) => {
        const obj = {};
        header.forEach((h, j) => {
          if (h) obj[h] = String(r[j] == null ? "" : r[j]).trim();
        });
        return {
          _i: i,
          aktif: ambilKolom(obj, "aktif") || ambilKolom(obj, "status"),
          judul: ambilKolom(obj, "judul") || ambilKolom(obj, "nama"),
          link: ambilKolom(obj, "link") || ambilKolom(obj, "url"),
          keterangan: ambilKolom(obj, "keterangan") || ambilKolom(obj, "catatan"),
          tanggal: isoTanggal(parseTanggal(ambilKolom(obj, "tanggal"))),
        };
      })
      .filter((r) => r.aktif || r.link || r.judul);
  }

  /** Ambil siaran aktif dari tab Live. null = tidak ada siaran. */
  async function live(paksa) {
    if (!aktif()) throw new Error("Sumber Google Sheets belum diaktifkan.");
    const data = await muatTabel(TAB.live, paksa === true);
    const siaran = barisLive(data.rows)
      .filter((r) => !/^(tidak|no|n|0|false|nonaktif|non-aktif|mati)$/i.test(String(r.aktif || "").trim()))
      .sort((a, b) => {
        if (a.tanggal && b.tanggal && a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return b._i - a._i;
      });

    for (const r of siaran) {
      const link = urlVdoNinja(r.link);
      if (!link) continue;
      return {
        judul: r.judul || "Siaran langsung",
        link,
        keterangan: r.keterangan || "",
        tanggal: r.tanggal,
        sumber: "sheets",
        diperbarui: isoTanggal(new Date(data.waktu)),
      };
    }
    return null;
  }

  /** Ambil siaran Twitch aktif dari tab Live. null = tidak ada siaran. */
  async function liveTwitch(paksa) {
    if (!aktif()) throw new Error("Sumber Google Sheets belum diaktifkan.");
    const data = await muatTabel(TAB.live, paksa === true);
    const siaran = barisLive(data.rows)
      .filter((r) => !/^(tidak|no|n|0|false|nonaktif|non-aktif|mati)$/i.test(String(r.aktif || "").trim()))
      .sort((a, b) => {
        if (a.tanggal && b.tanggal && a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return b._i - a._i;
      });

    for (const r of siaran) {
      const tw = urlTwitch(r.link);
      if (!tw) continue;
      return {
        judul: r.judul || "Siaran langsung Twitch",
        embed: tw.embed,
        link: tw.link,
        keterangan: r.keterangan || "",
        tanggal: r.tanggal,
        sumber: "sheets",
        diperbarui: isoTanggal(new Date(data.waktu)),
      };
    }
    return null;
  }

  /* --- API publik ----------------------------------------------------- */

  function aktif() {
    return MODE === "sheets" && !!ID;
  }

  function mode() {
    return MODE;
  }

  /**
   * Ambil data satu santri dari tab yang bersangkutan.
   * @param {string} nis
   * @param {"absensi"|"progres"} jenis
   * @param {boolean} paksa true untuk melewati cache
   * @returns {Promise<{data: object|null, riwayat: object[], sumber: string, diperbarui: string, diperbaruiPada: number}>}
   */
  async function ambil(nis, jenis, paksa) {
    if (!aktif()) throw new Error("Sumber Google Sheets belum diaktifkan.");

    const cari = normalNis(nis);
    const tab = jenis === "progres" ? TAB.progres : TAB.absensi;

    const [master, tabel] = await Promise.all([muatSantri(paksa), muatTabel(tab, paksa)]);
    const m = master.get(cari) || {};

    const semua = lengkapiNis(
      apakahLog(tabel.rows) ? keObjek(tabel.rows) : keMatriks(tabel.rows),
      master
    );
    const milik = semua.filter((r) => normalNis(r.nis) === cari);

    // Catatan yang benar-benar terisi (ada tanggal + isi status/bacaan).
    const terisi = milik
      .filter((r) => !!r.tanggal && (jenis === "progres" ? !!(r.bacaan || r.catatan) : !!r.status))
      .sort((a, b) => b._ms - a._ms || b._i - a._i);

    const identitas = (r) => ({
      nis: String((r && r.nis) || m.nis || nis).trim(),
      // Nama & kelas mengikuti tab yang dibuka; Santri hanya cadangan.
      nama: (r && r.nama) || m.nama || "",
      kelas: (r && r.kelas) || m.kelas || "",
      tanggal: r ? r.tanggal : "",
    });

    const riwayat = terisi.map((r) => {
      const dasar = identitas(r);
      if (jenis === "progres") {
        return { ...dasar, bacaan: r.bacaan, catatan: r.catatan };
      }
      return { ...dasar, status: r.status, keterangan: r.keterangan || r.catatan };
    });

    const meta = {
      sumber: "sheets",
      diperbarui: isoTanggal(new Date(tabel.waktu)),
      diperbaruiPada: tabel.waktu,
    };

    if (terisi.length) {
      return { data: riwayat[0], riwayat, ...meta };
    }

    // Baris ada di tab, tetapi belum diisi → tetap tampilkan identitasnya
    // dengan keterangan "belum ada catatan" (bukan dianggap tidak ditemukan).
    if (milik.length) {
      const kosong = identitas(milik[0]);
      return {
        data:
          jenis === "progres"
            ? { ...kosong, bacaan: "", catatan: "" }
            : { ...kosong, status: "", keterangan: "" },
        riwayat: [],
        ...meta,
      };
    }

    // Tidak ada baris sama sekali di tab.
    if (jenis === "progres" || !m.nis) return { data: null, riwayat: [], ...meta };

    // Absensi: santri terdaftar di Santri tetapi belum masuk ke tab Kehadiran.
    return {
      data: { ...identitas(null), status: "", keterangan: "" },
      riwayat: [],
      ...meta,
    };
  }

  /**
   * Tabel absensi satu pertemuan (tanggal terbaru di tab Kehadiran).
   * Hanya baris yang ada di tab itulah yang ditampilkan — bukan daftar Santri.
   * Baris dengan status kosong tetap dimuat agar tampil "Belum dicatat".
   * @param {boolean} paksa true untuk melewati cache (data terbaru)
   * @returns {Promise<{tanggal: string, daftar: object[], sumber: string, diperbarui: string, diperbaruiPada: number}>}
   */
  async function tabelAbsensi(paksa) {
    if (!aktif()) throw new Error("Sumber Google Sheets belum diaktifkan.");

    const [master, tabel] = await Promise.all([
      muatSantri(paksa),
      muatTabel(TAB.absensi, paksa),
    ]);

    const semua = lengkapiNis(
      apakahLog(tabel.rows) ? keObjek(tabel.rows) : keMatriks(tabel.rows),
      master
    ).filter((r) => !!r.tanggal);

    const meta = {
      sumber: "sheets",
      diperbarui: isoTanggal(new Date(tabel.waktu)),
      diperbaruiPada: tabel.waktu,
    };

    if (!semua.length) return { tanggal: "", daftar: [], ...meta };

    const terbaru = semua.reduce((a, b) => (b._ms > a._ms ? b : a), semua[0]);
    const tanggal = terbaru.tanggal;

    const daftar = [];
    const dilihat = new Set();
    semua
      .filter((r) => r.tanggal === tanggal)
      .forEach((r) => {
        const nis = normalNis(r.nis);
        const kunciBaris = nis || (r.nama ? "nama:" + kunci(r.nama) : "baris:" + r._i);
        if (dilihat.has(kunciBaris)) return;
        dilihat.add(kunciBaris);

        const m = master.get(nis) || {};
        daftar.push({
          nis: r.nis || m.nis || "-",
          nama: r.nama || m.nama || "-",
          kelas: r.kelas || m.kelas || "",
          status: r.status || "",
          keterangan: r.keterangan || "",
        });
      });

    return { tanggal, daftar, ...meta };
  }

  return {
    aktif,
    mode,
    ambil,
    tabelAbsensi,
    live,
    liveTwitch,
    hapusCache,
    _urlVdoNinja: urlVdoNinja,
    _urlTwitch: urlTwitch,
    _parseCsv: parseCsv,
    _parseTanggal: parseTanggal,
    _keMatriks: keMatriks,
  };
})();
