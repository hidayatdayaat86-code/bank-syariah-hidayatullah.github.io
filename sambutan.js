/* ==========================================================================
   SAMBUTAN.JS — HALAMAN AWAL, 
   ========================================================================== */
(function () {
  const halamanSambutan = document.getElementById('sambutan');
  const halamanLogin = document.getElementById('landing-login');
  const formMasuk = document.getElementById('loginForm');
  const formDaftar = document.getElementById('registerForm');

  /* --- 1. KATA BERGANTIAN ---
     Kalimat diambil dari data-kalimat di index.html, dipisah tanda "-". */
  const JEDA_GANTI_MS = 1800;
  const wadahKata = document.getElementById('putarKata');
  const elemenKata = wadahKata.dataset.kalimat.split('-').map((kata) => {
    const el = document.createElement('span');
    el.className = 'kata';
    el.textContent = kata;
    wadahKata.appendChild(el);
    return el;
  });
  let kataAktif = 0;

  function aturKata() {
    const jumlah = elemenKata.length;
    elemenKata.forEach((el, i) => {
      const jarak = (i - kataAktif + jumlah) % jumlah;
      el.classList.toggle('is-aktif', jarak === 0);
      el.classList.toggle('is-berikut', jarak === 1);
      el.classList.toggle('is-keluar', jarak === jumlah - 1);
    });
  }

  aturKata();
  setInterval(() => {
    kataAktif = (kataAktif + 1) % elemenKata.length;
    aturKata();
  }, JEDA_GANTI_MS);

  /* --- 2. PINDAH ANTARA SAMBUTAN, LOGIN, DAN REGISTER --- */
  function aturForm(mode) {
    const daftar = mode === 'daftar';
    formMasuk.classList.toggle('hidden', daftar);
    formDaftar.classList.toggle('hidden', !daftar);
    document.getElementById('judulAkses').textContent = daftar
      ? 'Daftar Akun'
      : 'Akses Nasabah';
    document.getElementById('teksAkses').textContent = daftar
      ? 'Isi data berikut untuk membuat akun.'
      : 'Silakan masuk menggunakan User ID dan kata sandi Anda.';
    document.getElementById('teksGanti').textContent = daftar
      ? 'Sudah punya akun?'
      : 'Belum punya akun?';
    document.getElementById('btnGantiForm').textContent = daftar ? 'Masuk' : 'Register';
  }

  document.querySelectorAll('[data-buka]').forEach((tombol) => {
    tombol.addEventListener('click', () => {
      aturForm(tombol.dataset.buka);
      halamanSambutan.classList.add('hidden');
      halamanLogin.classList.remove('hidden');
      window.scrollTo(0, 0);
    });
  });

  document.getElementById('btnKeSambutan').addEventListener('click', () => {
    halamanLogin.classList.add('hidden');
    halamanSambutan.classList.remove('hidden');
    kataAktif = 0;
    aturKata();
    window.scrollTo(0, 0);
  });

  document.getElementById('btnGantiForm').addEventListener('click', () => {
    aturForm(formDaftar.classList.contains('hidden') ? 'daftar' : 'masuk');
  });

  /* Register versi demo: data hanya diperiksa, tidak dikirim atau disimpan */
  formDaftar.addEventListener('submit', (e) => {
    e.preventDefault();
    const sandi = document.getElementById('daftarSandi').value;
    const ulang = document.getElementById('daftarUlang').value;

    if (sandi !== ulang) {
      alert('Ulangi Kata Sandi belum sama dengan Kata Sandi.');
      return;
    }

    const userId = document.getElementById('daftarUserId').value;
    alert('Pendaftaran berhasil (demo). Silakan masuk.');
    formDaftar.reset();
    document.getElementById('loginUserId').value = userId;
    aturForm('masuk');
  });

  /* --- 3. SCROLL KE BAWAH & ANIMASI BAGIAN HIJAU --- */
  const bagianSosial = document.getElementById('sosial');

  document.getElementById('btnGulir').addEventListener('click', () => {
    bagianSosial.scrollIntoView({ behavior: 'smooth' });
  });

  // Animasi diputar saat bagian ini terlihat, dan diulang setelah keluar layar
  new IntersectionObserver(
    ([entri]) => {
      if (entri.intersectionRatio >= 0.3) {
        bagianSosial.classList.add('tampil');
      } else if (entri.intersectionRatio <= 0.01) {
        bagianSosial.classList.remove('tampil');
      }
    },
    { threshold: [0, 0.01, 0.3] }
  ).observe(bagianSosial);

  /* --- 4. CUSTOMER SERVICE --- */
  const dialogCs = document.getElementById('dialogCs');
  document.getElementById('btnCs').addEventListener('click', () => dialogCs.showModal());
  document.getElementById('btnTutupCs').addEventListener('click', () => dialogCs.close());
})();