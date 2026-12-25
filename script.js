/* ==========================================================================
   SCRIPT.JS — LOGIKA SISTEM ANTARMUKA (UI, NAVIGASI, SESI & INTERAKSI)
   ========================================================================== */

if (typeof feather !== 'undefined') {
  feather.replace();
}

/* --- 1. LOGIN, LOGOUT & PERSISTENSI SESI SAAT REFRESH --- */
const landingSection = document.getElementById('landing-login');
const sambutanSection = document.getElementById('sambutan');
const dashboardApp = document.getElementById('dashboard-app');
const loginForm = document.getElementById('loginForm');
const btnBackToLogin = document.getElementById('btnBackToLogin');

const STORAGE_LOGIN_KEY = 'bsh_is_logged_in';
const STORAGE_PAGE_KEY = 'bsh_active_page';

function bukaHalaman(targetId) {
  const tombolTarget = document.querySelector(`[data-page="${targetId}"]`);
  const sectionTarget = document.getElementById(targetId);

  if (!sectionTarget) {
    targetId = 'home';
  }

  document.querySelectorAll('.nav-item, .submenu-item').forEach((item) => {
    item.classList.remove('active');
  });

  if (tombolTarget) {
    tombolTarget.classList.add('active');
    if (tombolTarget.classList.contains('submenu-item')) {
      const parentGroup = tombolTarget.closest('.nav-group');
      if (parentGroup) {
        parentGroup.classList.add('open');
        parentGroup.querySelector('.nav-item')?.classList.add('active');
      }
    }
  }

  document.querySelectorAll('.page-section').forEach((section) => {
    section.classList.remove('active');
    if (section.id === targetId) {
      section.classList.add('active');
    }
  });

  sessionStorage.setItem(STORAGE_PAGE_KEY, targetId);
}

function pulihkanSesiSaatRefresh() {
  const sudahLogin = sessionStorage.getItem(STORAGE_LOGIN_KEY) === 'true';
  const halamanTerakhir = sessionStorage.getItem(STORAGE_PAGE_KEY) || 'home';

  if (sudahLogin) {
    sambutanSection?.classList.add('hidden');
    landingSection?.classList.add('hidden');
    dashboardApp?.classList.remove('hidden');
    bukaHalaman(halamanTerakhir);
  } else {
    dashboardApp?.classList.add('hidden');
    landingSection?.classList.add('hidden');
    sambutanSection?.classList.remove('hidden');
  }
}

pulihkanSesiSaatRefresh();

if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const userId = document.getElementById('loginUserId').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!userId || !password) {
      alert('Mohon isi User ID dan Kata Sandi terlebih dahulu.');
      return;
    }

    sessionStorage.setItem(STORAGE_LOGIN_KEY, 'true');
    const halamanTerakhir = sessionStorage.getItem(STORAGE_PAGE_KEY) || 'home';

    landingSection.classList.add('hidden');
    dashboardApp.classList.remove('hidden');
    bukaHalaman(halamanTerakhir);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

if (btnBackToLogin) {
  btnBackToLogin.addEventListener('click', () => {
    sessionStorage.removeItem(STORAGE_LOGIN_KEY);
    dashboardApp.classList.add('hidden');
    landingSection.classList.remove('hidden');
    document.getElementById('loginPassword').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* --- 2. SIDEBAR, DROPDOWN & NAVIGASI HALAMAN --- */
const dropdownTriggers = document.querySelectorAll('.has-submenu');
const pageButtons = document.querySelectorAll('[data-page]');
const sidebar = document.getElementById('sidebar');
const toggleBtn = document.getElementById('toggleSidebar');

dropdownTriggers.forEach((trigger) => {
  trigger.addEventListener('click', () => {
    if (sidebar && sidebar.classList.contains('collapsed')) {
      sidebar.classList.remove('collapsed');
      trigger.parentElement.classList.add('open');
      return;
    }
    trigger.parentElement.classList.toggle('open');
  });
});

pageButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-page');
    bukaHalaman(targetId);

    if (window.innerWidth <= 768) {
      const mainContent = document.querySelector('.main-content');
      if (mainContent) {
        mainContent.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });
});

if (toggleBtn && sidebar) {
  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
  });
}

/* --- 3. INPUT FORMAT RUPIAH & EVENT TOMBOL ANTARMUKA --- */
const rupiahInputIds = [
  'calc-amount',
  'pinj-income',
  'pinj-existing',
  'pinj-request',
  'nominalTransfer',
  'nominalZis',
  'kpr-harga',
  'kpr-dp'
];


document.addEventListener('input', (e) => {
  if (rupiahInputIds.includes(e.target.id) && typeof formatInputRupiahOtomatis === 'function') {
    formatInputRupiahOtomatis(e.target);
  }
});

function ambilSaldoTabungan() {
  return parseAngkaRupiah(document.getElementById('saldoTabungan')?.textContent);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#btnHitungAngsuran')) {
    prosesHitungAngsuranUI();
    return;
  }

  if (e.target.closest('#btnResetAngsuran')) {
    e.stopPropagation();
    prosesResetAngsuranUI();
    return;
  }

  if (e.target.closest('#btnSimulasiKpr')) {
    prosesSimulasiKprUI();
    return;
  }

  if (e.target.closest('#btnResetKpr')) {
    e.stopPropagation();
    prosesResetKprUI();
    return;
  }
    if (e.target.closest('#btnHitungPinjaman')) {
    prosesHitungPinjamanUI();
    return;
  }

  if (e.target.closest('#btnResetPinjaman')) {
    e.stopPropagation();
    prosesResetPinjamanUI();
    return;
  }



  if (e.target.closest('#btnKirimTransfer')) {
    const rek = document.getElementById('rekTujuan')?.value.trim();
    const nom = parseAngkaRupiah(document.getElementById('nominalTransfer')?.value);
    if (!/^\d{10,16}$/.test(rek)) {
      alert('Nomor rekening tujuan harus 10-16 digit angka.');
      return;
    }
    if (nom <= 0) {
      alert('Mohon isi nominal transfer.');
      return;
    }
    if (nom > ambilSaldoTabungan()) {
      alert(`Saldo tidak cukup. Saldo Anda ${formatRupiah(ambilSaldoTabungan())}.`);
      return;
    }
    alert(`Simulasi transfer sebesar ${formatRupiah(nom)} ke rekening ${rek} berhasil diproses.`);
    document.getElementById('rekTujuan').value = '';
    document.getElementById('nominalTransfer').value = '';
    return;
  }

  if (e.target.closest('#btnBayarZis')) {
    const nom = parseAngkaRupiah(document.getElementById('nominalZis')?.value);
    if (nom <= 0) {
      alert('Mohon masukkan nominal penyaluran zakat/infak.');
      return;
    }
    if (nom > ambilSaldoTabungan()) {
      alert(`Saldo tidak cukup. Saldo Anda ${formatRupiah(ambilSaldoTabungan())}.`);
      return;
    }
    alert(`Terima kasih. Penyaluran dana sebesar ${formatRupiah(nom)} telah tercatat.`);
    document.getElementById('nominalZis').value = '';
  }
});