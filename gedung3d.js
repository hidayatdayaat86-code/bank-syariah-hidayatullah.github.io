/* ==========================================================================
   GEDUNG3D.JS — model 3D gedung BSH digambar di canvas (tanpa pustaka)
   Koordinat: x = kanan, y = atas, z = ke depan gedung.
   ========================================================================== */
(function () {
  const panggung = document.getElementById('panggung3d');
  if (!panggung) return;
  const kanvas = panggung.querySelector('canvas');
  const ctx = kanvas.getContext('2d');

  const MIRING = (24 * Math.PI) / 180; // dilihat agak dari atas
  const JARAK_KAMERA = 1600;
  let sudut = -28; // derajat putaran awal
  let skala = 1;
  let lebar = 0;
  let tinggi = 0;

  const logo = new Image();
  logo.onload = gambar;
  logo.src = 'gambar/bsh-logo.png';
  const POTONG_LOGO = [130, 340, 765, 295]; // bagian gambar logo yang berisi

  /* --- Proyeksi titik 3D ke layar --- */
  function putarTitik(x, z) {
    const a = (sudut * Math.PI) / 180;
    return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  }
  function proyeksi([x, y, z]) {
    const [xr, zr] = putarTitik(x, z);
    const yk = y * Math.cos(MIRING) - zr * Math.sin(MIRING);
    const zk = y * Math.sin(MIRING) + zr * Math.cos(MIRING);
    const f = (JARAK_KAMERA / (JARAK_KAMERA - zk)) * skala;
    return [lebar / 2 + xr * f, tinggi * 0.64 - yk * f];
  }
  const kedalaman = (x, z) => putarTitik(x, z)[1];

  /* --- Alat gambar --- */
  function bentuk(titik, isi, garis) {
    ctx.beginPath();
    titik.forEach((t, i) => (i ? ctx.lineTo(...t) : ctx.moveTo(...t)));
    ctx.closePath();
    ctx.fillStyle = isi;
    ctx.fill();
    if (garis) {
      ctx.strokeStyle = garis;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  // Titik pada bidang: u = 0..1 ke kanan, v = 0..1 ke bawah
  function diBidang(s, u, v) {
    return proyeksi([0, 1, 2].map((i) =>
      s[0][i] + (s[1][i] - s[0][i]) * u + (s[3][i] - s[0][i]) * v));
  }
  function garisKisi(s, kolom, baris, warna) {
    ctx.beginPath();
    for (let i = 1; i < kolom; i++) {
      ctx.moveTo(...diBidang(s, i / kolom, 0));
      ctx.lineTo(...diBidang(s, i / kolom, 1));
    }
    for (let i = 1; i < baris; i++) {
      ctx.moveTo(...diBidang(s, 0, i / baris));
      ctx.lineTo(...diBidang(s, 1, i / baris));
    }
    ctx.strokeStyle = warna;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  function tempelLogo(s, u, v, w, h) {
    if (!logo.complete || !logo.naturalWidth) return;
    const a = diBidang(s, u, v);
    const b = diBidang(s, u + w, v);
    const c = diBidang(s, u, v + h);
    const [sx, sy, sw, sh] = POTONG_LOGO;
    ctx.save();
    ctx.transform((b[0] - a[0]) / sw, (b[1] - a[1]) / sw,
      (c[0] - a[0]) / sh, (c[1] - a[1]) / sh, a[0], a[1]);
    ctx.drawImage(logo, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.restore();
  }

  /* --- Kotak 3D: hanya sisi yang menghadap kamera yang digambar --- */
  function kotak(w, t, d, x, z, alas, gaya) {
    const [x0, x1] = [x - w / 2, x + w / 2];
    const [y0, y1] = [alas, alas + t];
    const [z0, z1] = [z - d / 2, z + d / 2];
    const sisi = {
      depan: [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]],
      kanan: [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]],
      belakang: [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]],
      kiri: [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]],
      atas: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]
    };
    Object.entries(sisi).forEach(([nama, s]) => {
      const p = s.map(proyeksi);
      const luas = p.reduce((jml, [ax, ay], i) => {
        const [bx, by] = p[(i + 1) % 4];
        return jml + ax * by - bx * ay;
      }, 0);
      if (luas > 0) gaya(nama, s, p);
    });
  }

  const polos = (depan, samping, atas) => (nama, s, p) => {
    const warna = nama === 'atas' ? atas : nama === 'depan' || nama === 'belakang' ? depan : samping;
    bentuk(p, warna, 'rgba(0,0,0,0.25)');
  };
  const putih = polos('#e3e8ee', '#c3ccd7', '#f4f6f9');
  const batu = polos('#414a58', '#323a46', '#566072');
  const semak = polos('#2f6b35', '#285a2e', '#438a46');

  function lobi(nama, s, p) {
    if (nama === 'atas') return bentuk(p, '#27344d');
    const g = ctx.createLinearGradient(0, p[0][1], 0, p[3][1]);
    g.addColorStop(0, '#fff1c4');
    g.addColorStop(0.65, '#c7a76a');
    g.addColorStop(1, '#5d6b7c');
    bentuk(p, g);
    garisKisi(s, 11, 1, '#394250');
    if (nama === 'depan') {
      const pintu = [[0.38, 0.32], [0.62, 0.32], [0.62, 1], [0.38, 1]].map(([u, v]) => diBidang(s, u, v));
      bentuk(pintu, 'rgba(25,40,65,0.8)', '#e3e8ee');
    }
  }

  function kaca(nama, s, p) {
    if (nama === 'atas') return bentuk(p, '#27344d', '#9aa7bb');
    const g = ctx.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]);
    const terang = nama === 'kanan' || nama === 'kiri';
    g.addColorStop(0, terang ? '#2b56a8' : '#122a66');
    g.addColorStop(0.45, terang ? '#3f78d0' : '#2458b0');
    g.addColorStop(0.6, terang ? '#a5cdf7' : '#6fa2e6');
    g.addColorStop(0.75, '#2a55a5');
    g.addColorStop(1, '#16336f');
    bentuk(p, g, '#0b1a40');
    garisKisi(s, nama === 'kanan' || nama === 'kiri' ? 15 : 13, 14, 'rgba(5,15,45,0.6)');
    if (nama === 'depan' || nama === 'belakang') tempelLogo(s, 0.17, 0.06, 0.66, 0.24);
  }

  function papan(nama, s, p) {
    batu(nama, s, p);
    if (nama === 'depan') tempelLogo(s, 0.08, 0.1, 0.84, 0.8);
  }

  function pohon(x, z) {
    const [bx, by] = proyeksi([x, 0, z]);
    const [cx, cy] = proyeksi([x, 46, z]);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 6 * skala;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    const r = 25 * skala;
    const g = ctx.createRadialGradient(cx - r / 3, cy - r / 3, 2, cx, cy, r);
    g.addColorStop(0, '#8fd06a');
    g.addColorStop(0.6, '#3d8b3d');
    g.addColorStop(1, '#23602c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /* --- Lingkungan sekitar: rumah dan gedung kecil --- */
  function sisiJikaTampak(titik, warna) {
    const p = titik.map(proyeksi);
    const luas = p.reduce((jml, [ax, ay], i) => {
      const [bx, by] = p[(i + 1) % p.length];
      return jml + ax * by - bx * ay;
    }, 0);
    if (luas > 0) bentuk(p, warna, 'rgba(0,0,0,0.25)');
  }

  function rumah(x, z, dinding, atap) {
    const [x0, x1, z0, z1] = [x - 30, x + 30, z - 24, z + 24];
    const t = 30; // tinggi dinding
    const puncak = 52;
    kotak(60, t, 48, x, z, 0, (nama, s, p) => {
      bentuk(p, nama === 'kanan' || nama === 'kiri' ? '#d8d2c4' : dinding, 'rgba(0,0,0,0.25)');
      if (nama === 'atas') return;
      [0.12, 0.64].forEach((u) => bentuk(
        [[u, 0.3], [u + 0.24, 0.3], [u + 0.24, 0.68], [u, 0.68]].map(([a, b]) => diBidang(s, a, b)),
        '#35506e'));
    });
    sisiJikaTampak([[x1, puncak, z], [x1, t, z0], [x1, t, z1]], '#cfc7b6');
    sisiJikaTampak([[x0, puncak, z], [x0, t, z1], [x0, t, z0]], '#cfc7b6');
    sisiJikaTampak([[x0, puncak, z], [x1, puncak, z], [x1, t, z1], [x0, t, z1]], atap);
    sisiJikaTampak([[x1, puncak, z], [x0, puncak, z], [x0, t, z0], [x1, t, z0]], atap);
  }

  function gedungKecil(x, z, t, warna) {
    kotak(64, t, 56, x, z, 0, (nama, s, p) => {
      if (nama === 'atas') return bentuk(p, '#8d97a6', '#5b6472');
      bentuk(p, nama === 'kanan' || nama === 'kiri' ? '#9fb1c6' : warna, 'rgba(0,0,0,0.3)');
      garisKisi(s, 5, Math.round(t / 14), 'rgba(20,40,70,0.55)');
    });
  }

  // Disusun melingkar di luar jalan, berselang-seling rumah dan gedung
  const warnaAtap = ['#b4533a', '#7c3f32', '#c2703d', '#46566b'];
  const sekitar = Array.from({ length: 18 }, (_, i) => {
    const a = ((i + 0.45) / 18) * Math.PI * 2;
    const x = Math.round(Math.cos(a) * 425);
    const z = Math.round(Math.sin(a) * 425);
    const gambarnya = i % 3 === 0
      ? () => gedungKecil(x, z, 62 + (i % 2) * 24, i % 2 ? '#c9d6e6' : '#b7cbe0')
      : () => rumah(x, z, i % 2 ? '#f3ead8' : '#e9eef0', warnaAtap[i % 4]);
    return { x, z, gambar: gambarnya };
  });

  function lingkaran(radius, warna) {
    const titik = Array.from({ length: 60 }, (_, i) => {
      const a = (i / 60) * Math.PI * 2;
      return proyeksi([Math.cos(a) * radius, 0, Math.sin(a) * radius]);
    });
    bentuk(titik, warna);
  }

  // Gambar dari yang paling jauh ke yang paling dekat
  const urut = (daftar) =>
    daftar.sort((a, b) => kedalaman(a.x, a.z) - kedalaman(b.x, b.z)).forEach((o) => o.gambar());

  function gambar() {
    ctx.clearRect(0, 0, lebar, tinggi);
    lingkaran(485, '#5d8f4f');
    lingkaran(372, '#4a505a'); // jalan melingkar
    ctx.setLineDash([10 * skala, 10 * skala]);
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      ctx.lineTo(...proyeksi([Math.cos(a) * 351, 0, Math.sin(a) * 351]));
    }
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2 * skala;
    ctx.stroke();
    ctx.setLineDash([]);
    lingkaran(330, '#4b7a45');
    lingkaran(316, '#8b929d');

    // Benda di halaman
    const taman = [
      { x: -110, z: 225, gambar: () => kotak(110, 12, 18, -110, 225, 0, semak) },
      { x: 65, z: 225, gambar: () => kotak(90, 12, 18, 65, 225, 0, semak) },
      { x: 185, z: 215, gambar: () => kotak(104, 44, 14, 185, 215, 0, papan) },
      ...[[-215, 190], [-225, 70], [-220, -60], [-200, -175], [215, 90], [220, -40],
        [200, -170], [-60, -235], [70, -235], [-150, 250]]
        .map(([x, z]) => ({ x, z, gambar: () => pohon(x, z) })),
      ...sekitar
    ];
    urut(taman.filter((o) => kedalaman(o.x, o.z) < 0));

    // Lobi dan pilar, lalu kanopi, menara, dan atap (dari bawah ke atas)
    urut([
      { x: 0, z: 0, gambar: () => kotak(250, 62, 270, 0, 0, 0, lobi) },
      ...[-125, -45, 45, 125].map((x) => ({ x, z: 172, gambar: () => kotak(16, 62, 16, x, 172, 0, batu) }))
    ]);
    kotak(300, 14, 350, 0, 15, 62, putih);
    kotak(260, 270, 300, 0, -5, 76, kaca);
    const atap = [{ x: -30, z: -40, gambar: () => kotak(140, 18, 150, -30, -40, 346, batu) }];
    for (let z = -120; z <= 110; z += 23) {
      atap.push({ x: 112, z, gambar: () => kotak(6, 16, 9, 112, z, 346, batu) });
    }
    urut(atap);

    urut(taman.filter((o) => kedalaman(o.x, o.z) >= 0));
  }

  function putar(derajat) {
    sudut = (sudut + derajat) % 360;
    gambar();
  }

  /* --- Geser dengan mouse atau jari --- */
  let xTerakhir = null;
  panggung.addEventListener('pointerdown', (e) => {
    xTerakhir = e.clientX;
    panggung.setPointerCapture(e.pointerId);
    panggung.classList.add('digeser');
  });
  panggung.addEventListener('pointermove', (e) => {
    if (xTerakhir === null) return;
    putar((e.clientX - xTerakhir) * 0.5);
    xTerakhir = e.clientX;
  });
  ['pointerup', 'pointercancel'].forEach((nama) => panggung.addEventListener(nama, () => {
    xTerakhir = null;
    panggung.classList.remove('digeser');
  }));

  /* --- Scroll samping (touchpad atau Shift + roda mouse) dan tombol panah --- */
  panggung.addEventListener('wheel', (e) => {
    const geser = e.shiftKey ? e.deltaX || e.deltaY : e.deltaX;
    if (!geser || (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(geser))) return;
    e.preventDefault();
    putar(-geser * 0.3);
  }, { passive: false });
  panggung.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    putar(e.key === 'ArrowLeft' ? -15 : 15);
  });

  /* --- Sesuaikan ukuran saat halaman tampil atau layar berubah --- */
  new ResizeObserver(() => {
    lebar = panggung.clientWidth;
    tinggi = panggung.clientHeight;
    const rasio = window.devicePixelRatio || 1;
    kanvas.width = lebar * rasio;
    kanvas.height = tinggi * rasio;
    ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
    // di HP pinggiran lingkungan boleh terpotong agar gedung utama tetap besar
    skala = lebar < 600 ? lebar / 790 : Math.min(1, lebar / 1060);
    gambar();
  }).observe(panggung);
})();