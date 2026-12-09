// Render ikon Feather secara aman (tidak akan mematikan JS jika offline)
if (typeof feather !== 'undefined') {
  feather.replace();
}

const dropdownTriggers = document.querySelectorAll('.has-submenu');
const pageButtons = document.querySelectorAll('[data-page]');
const sections = document.querySelectorAll('.page-section');
const sidebar = document.getElementById('sidebar');
const toggleBtn = document.getElementById('toggleSidebar');

// 1. Buka/Tutup Dropdown Submenu
dropdownTriggers.forEach((trigger) => {
  trigger.addEventListener('click', () => {
    if (sidebar && sidebar.classList.contains('collapsed')) {
      sidebar.classList.remove('collapsed');
    }
    trigger.parentElement.classList.toggle('open');
  });
});

// 2. Pindah Section Saat Menu Utama atau Submenu Diklik
pageButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-page');

    document.querySelectorAll('.nav-item, .submenu-item').forEach((item) => {
      item.classList.remove('active');
    });

    btn.classList.add('active');

    if (btn.classList.contains('submenu-item')) {
      const parentGroup = btn.closest('.nav-group');
      if (parentGroup) {
        parentGroup.classList.add('open');
        parentGroup.querySelector('.nav-item').classList.add('active');
      }
    }

    sections.forEach((section) => {
      section.classList.remove('active');
      if (section.id === targetId) {
        section.classList.add('active');
      }
    });
  });
});

// 3. Tombol Collapse Sidebar
if (toggleBtn && sidebar) {
  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
  });
}

// 4. Fungsi Pembantu Format & Parsing Rupiah
function formatRupiah(angka) {
  return 'Rp ' + Math.round(angka).toLocaleString('id-ID');
}

function parseAngkaRupiah(teks) {
  if (!teks) return 0;
  return parseFloat(teks.replace(/[^\d]/g, '')) || 0;
}

// Auto-format titik ribuan untuk semua input nominal Rupiah
const rupiahInputIds = [
  'calc-amount',
  'calc-admin',
  'pinj-income',
  'pinj-existing',
  'pinj-request'
];

document.addEventListener('input', (e) => {
  if (rupiahInputIds.includes(e.target.id)) {
    const angkaMurni = e.target.value.replace(/[^\d]/g, '');
    e.target.value = angkaMurni ? parseInt(angkaMurni, 10).toLocaleString('id-ID') : '';
  }
});

// 5. Event Listener Klik untuk Kalkulator Angsuran & Simulasi Pinjaman
document.addEventListener('click', (e) => {
  // --- A. HITUNG SIMULASI ANGSURAN ---
  if (e.target.closest('#btnHitungAngsuran')) {
    const pokok = parseAngkaRupiah(document.getElementById('calc-amount')?.value);
    const marginTahunan = parseFloat(document.getElementById('calc-rate')?.value) || 0;
    const tenor = parseInt(document.getElementById('calc-tenor')?.value, 10) || 0;
    const biayaAdmin = parseAngkaRupiah(document.getElementById('calc-admin')?.value);
    const metodeEl = document.querySelector('input[name="calc-method"]:checked');
    const metode = metodeEl ? metodeEl.value : 'anuitas';

    if (pokok <= 0 || tenor <= 0) {
      alert('Mohon isi Jumlah Pembiayaan dan Tenor (Bulan) dengan benar.');
      return;
    }

    const labelAngsuran = document.getElementById('labelAngsuran');
    const valAngsuran = document.getElementById('valAngsuran');
    const valTotal = document.getElementById('valTotal');
    const infoMetodeTabel = document.getElementById('infoMetodeTabel');
    const tabelBody = document.getElementById('tabelAngsuranBody');

    const marginBulananRate = marginTahunan / 100 / 12;
    let sisaPokok = pokok;
    let totalPembayaran = biayaAdmin;
    let angsuranTampil = 0;
    let rowsHTML = '';

    if (metode === 'anuitas') {
      const angsuranTetap =
        marginBulananRate > 0
          ? (pokok * marginBulananRate) / (1 - Math.pow(1 + marginBulananRate, -tenor))
          : pokok / tenor;

      angsuranTampil = angsuranTetap;
      labelAngsuran.textContent = 'ANGSURAN PER BULAN';
      infoMetodeTabel.textContent = 'Metode: Anuitas';

      for (let bulan = 1; bulan <= tenor; bulan++) {
        const marginBulan = sisaPokok * marginBulananRate;
        let pokokBulan = angsuranTetap - marginBulan;
        let totalBulan = angsuranTetap;

        if (bulan === tenor) {
          pokokBulan = sisaPokok;
          totalBulan = pokokBulan + marginBulan;
        }

        sisaPokok = Math.max(0, sisaPokok - pokokBulan);
        totalPembayaran += totalBulan;

        rowsHTML += `
          <tr>
            <td>${bulan}</td>
            <td>${formatRupiah(pokokBulan)}</td>
            <td>${formatRupiah(marginBulan)}</td>
            <td><strong>${formatRupiah(totalBulan)}</strong></td>
            <td>${formatRupiah(sisaPokok)}</td>
          </tr>
        `;
      }
    } else if (metode === 'flat') {
      const pokokBulan = pokok / tenor;
      const marginBulan = pokok * marginBulananRate;
      const totalBulan = pokokBulan + marginBulan;

      angsuranTampil = totalBulan;
      labelAngsuran.textContent = 'ANGSURAN PER BULAN';
      infoMetodeTabel.textContent = 'Metode: Flat';

      for (let bulan = 1; bulan <= tenor; bulan++) {
        sisaPokok = Math.max(0, sisaPokok - pokokBulan);
        totalPembayaran += totalBulan;

        rowsHTML += `
          <tr>
            <td>${bulan}</td>
            <td>${formatRupiah(pokokBulan)}</td>
            <td>${formatRupiah(marginBulan)}</td>
            <td><strong>${formatRupiah(totalBulan)}</strong></td>
            <td>${formatRupiah(sisaPokok)}</td>
          </tr>
        `;
      }
    } else if (metode === 'efektif') {
      const pokokBulan = pokok / tenor;
      labelAngsuran.textContent = 'ANGSURAN BULAN KE-1';
      infoMetodeTabel.textContent = 'Metode: Efektif (Menurun)';

      for (let bulan = 1; bulan <= tenor; bulan++) {
        const marginBulan = sisaPokok * marginBulananRate;
        const totalBulan = pokokBulan + marginBulan;

        if (bulan === 1) {
          angsuranTampil = totalBulan;
        }

        sisaPokok = Math.max(0, sisaPokok - pokokBulan);
        totalPembayaran += totalBulan;

        rowsHTML += `
          <tr>
            <td>${bulan}</td>
            <td>${formatRupiah(pokokBulan)}</td>
            <td>${formatRupiah(marginBulan)}</td>
            <td><strong>${formatRupiah(totalBulan)}</strong></td>
            <td>${formatRupiah(sisaPokok)}</td>
          </tr>
        `;
      }
    }

    valAngsuran.textContent = formatRupiah(angsuranTampil);
    valTotal.textContent = formatRupiah(totalPembayaran);
    tabelBody.innerHTML = rowsHTML;
  }

  // --- B. RESET SIMULASI ANGSURAN ---
  if (e.target.closest('#btnResetAngsuran')) {
    document.getElementById('calc-amount').value = '';
    document.getElementById('calc-rate').value = '';
    document.getElementById('calc-tenor').value = '';
    document.getElementById('calc-admin').value = '';
    document.querySelector('input[name="calc-method"][value="anuitas"]').checked = true;
    document.getElementById('labelAngsuran').textContent = 'ANGSURAN PER BULAN';
    document.getElementById('valAngsuran').textContent = 'Rp 0';
    document.getElementById('valTotal').textContent = 'Rp 0';
    document.getElementById('infoMetodeTabel').textContent = 'Metode: Anuitas';
    document.getElementById('tabelAngsuranBody').innerHTML = `
      <tr>
        <td colspan="5" class="table-empty">
          Masukkan jumlah pembiayaan, margin, dan tenor lalu klik <strong>HITUNG ANGSURAN</strong>.
        </td>
      </tr>
    `;
  }

  // --- C. CEK LIMIT SIMULASI PINJAMAN ---
  if (e.target.closest('#btnHitungPinjaman')) {
    const selectAkadPinj = document.getElementById('pinj-akad');
    const penghasilan = parseAngkaRupiah(document.getElementById('pinj-income')?.value);
    const cicilanLain = parseAngkaRupiah(document.getElementById('pinj-existing')?.value);
    const tenorPilihan = parseInt(document.getElementById('pinj-tenor')?.value, 10) || 0;
    const danaDiajukan = parseAngkaRupiah(document.getElementById('pinj-request')?.value);

    const valMaxPlafon = document.getElementById('valMaxPlafon');
    const valMaxAngsuran = document.getElementById('valMaxAngsuran');
    const pinjStatusBox = document.getElementById('pinjStatusBox');
    const infoAkadPinjaman = document.getElementById('infoAkadPinjaman');
    const tabelPinjamanBody = document.getElementById('tabelPinjamanBody');

    if (penghasilan <= 0 || tenorPilihan <= 0) {
      alert('Mohon isi Penghasilan Bersih per Bulan dan Rencana Tenor dengan benar.');
      return;
    }

    const selectedOption = selectAkadPinj.options[selectAkadPinj.selectedIndex];
    const marginTahunan = parseFloat(selectedOption.getAttribute('data-margin')) || 0;
    const namaAkad = selectedOption.text.split('—')[0].trim();

    const batasRasio = penghasilan * 0.4;
    const kapasitasAngsuran = Math.max(0, batasRasio - cicilanLain);

    if (kapasitasAngsuran <= 0) {
      valMaxPlafon.textContent = 'Rp 0';
      valMaxAngsuran.textContent = 'Rp 0';
      pinjStatusBox.className = 'eligibility-box overlimit';
      pinjStatusBox.innerHTML =
        '<strong>Belum Memenuhi Syarat:</strong> Total cicilan aktif Anda saat ini sudah mencapai atau melebihi batas aman 40% penghasilan bulanan.';
      tabelPinjamanBody.innerHTML = `
        <tr>
          <td colspan="5" class="table-empty">Tidak tersedia limit baru karena rasio cicilan aktif sudah penuh.</td>
        </tr>
      `;
      return;
    }

    const faktorMargin = 1 + (marginTahunan / 100) * (tenorPilihan / 12);
    const maksPlafon = (kapasitasAngsuran * tenorPilihan) / faktorMargin;

    valMaxPlafon.textContent = formatRupiah(maksPlafon);
    valMaxAngsuran.textContent = formatRupiah(kapasitasAngsuran);
    infoAkadPinjaman.textContent = `${namaAkad} (${marginTahunan}%/thn)`;

    if (danaDiajukan > 0) {
      const angsuranPengajuan = (danaDiajukan * faktorMargin) / tenorPilihan;
      if (danaDiajukan <= maksPlafon) {
        pinjStatusBox.className = 'eligibility-box eligible';
        pinjStatusBox.innerHTML = `<strong>Pengajuan Layak Disetujui:</strong> Nominal pengajuan sebesar <strong>${formatRupiah(danaDiajukan)}</strong> (estimasi angsuran <strong>${formatRupiah(angsuranPengajuan)}/bulan</strong>) masih berada di bawah batas maksimal plafon Anda.`;
      } else {
        pinjStatusBox.className = 'eligibility-box overlimit';
        pinjStatusBox.innerHTML = `<strong>Melebihi Batas Kelayakan:</strong> Nominal <strong>${formatRupiah(danaDiajukan)}</strong> membutuhkan angsuran <strong>${formatRupiah(angsuranPengajuan)}/bulan</strong>, sedangkan kapasitas maksimal Anda <strong>${formatRupiah(kapasitasAngsuran)}/bulan</strong>. Disarankan menurunkan nominal atau memperpanjang tenor.`;
      }
    } else {
      pinjStatusBox.className = 'eligibility-box eligible';
      pinjStatusBox.innerHTML = `<strong>Hasil Analisis Kelayakan:</strong> Dengan penghasilan ${formatRupiah(penghasilan)}/bulan, Anda dapat mengajukan pembiayaan hingga <strong>${formatRupiah(maksPlafon)}</strong> untuk tenor <strong>${tenorPilihan} bulan</strong>.`;
    }

    const daftarTenor = [12, 24, 36, 48, 60];
    if (!daftarTenor.includes(tenorPilihan)) {
      daftarTenor.push(tenorPilihan);
      daftarTenor.sort((a, b) => a - b);
    }

    let rowsHTML = '';
    daftarTenor.forEach((t) => {
      const faktor = 1 + (marginTahunan / 100) * (t / 12);
      const plafonTenor = (kapasitasAngsuran * t) / faktor;
      const totalBayarTenor = kapasitasAngsuran * t;
      const totalMarginTenor = totalBayarTenor - plafonTenor;
      const penandaTenor = t === tenorPilihan ? ' <strong>(Pilihan Anda)</strong>' : '';

      rowsHTML += `
        <tr>
          <td>${t} Bulan${penandaTenor}</td>
          <td><strong>${formatRupiah(plafonTenor)}</strong></td>
          <td>${formatRupiah(kapasitasAngsuran)}</td>
          <td>${formatRupiah(totalMarginTenor)}</td>
          <td>${formatRupiah(totalBayarTenor)}</td>
        </tr>
      `;
    });

    tabelPinjamanBody.innerHTML = rowsHTML;
  }

  // --- D. RESET SIMULASI PINJAMAN ---
  if (e.target.closest('#btnResetPinjaman')) {
    document.getElementById('pinj-akad').selectedIndex = 0;
    document.getElementById('pinj-income').value = '';
    document.getElementById('pinj-existing').value = '';
    document.getElementById('pinj-tenor').value = '';
    document.getElementById('pinj-request').value = '';
    document.getElementById('valMaxPlafon').textContent = 'Rp 0';
    document.getElementById('valMaxAngsuran').textContent = 'Rp 0';
    const pinjStatusBox = document.getElementById('pinjStatusBox');
    pinjStatusBox.className = 'eligibility-box hidden';
    pinjStatusBox.innerHTML = '';
    document.getElementById('infoAkadPinjaman').textContent = 'Akad: Murabahah (8%/thn)';
    document.getElementById('tabelPinjamanBody').innerHTML = `
      <tr>
        <td colspan="5" class="table-empty">
          Masukkan penghasilan bulanan dan rencana tenor lalu klik <strong>CEK LIMIT PINJAMAN</strong>.
        </td>
      </tr>
    `;
  }
});
