/* ==========================================================================
   SIMULASI-PINJAMAN.JS — LOGIKA CEK LIMIT & PLAFON PINJAMAN
   Catatan: Memakai fungsi formatRupiah & parseAngkaRupiah dari kalkulator.js.
   ========================================================================== */

/* --------------------------------------------------------------------------
   [Label: Aturan Simulasi Pinjaman]
   Total angsuran (termasuk cicilan lain) maksimal 40% dari penghasilan bersih.
   -------------------------------------------------------------------------- */
const RASIO_ANGSURAN_MAKS_PERSEN = 40;
const TENOR_PILIHAN = [6, 12, 24, 36, 48, 60];
const TENOR_MIN = 3;
const TENOR_MAKS = 120;
const NAMA_AKAD = {
  murabahah: 'Murabahah',
  mudharabah: 'Mudharabah',
  qardh: 'Qardhul Hasan'
};

/* --------------------------------------------------------------------------
   [Label: Rumus Plafon & Cicilan (Anuitas)]
   Sama dengan metode Anuitas pada kalkulator angsuran. Margin 0% dibagi rata.
   -------------------------------------------------------------------------- */
function hitungPlafonMaksimal(cicilanMaks, marginTahunan, tenor) {
  const rateBulan = marginTahunan / 100 / 12;
  const plafon = rateBulan > 0
    ? (cicilanMaks * (1 - Math.pow(1 + rateBulan, -tenor))) / rateBulan
    : cicilanMaks * tenor;
  return Math.floor(plafon + 0.000001);
}

function hitungCicilanBulanan(pokok, marginTahunan, tenor) {
  const rateBulan = marginTahunan / 100 / 12;
  return rateBulan > 0
    ? (pokok * rateBulan) / (1 - Math.pow(1 + rateBulan, -tenor))
    : pokok / tenor;
}

/* --------------------------------------------------------------------------
   [Label: Eksekusi Cek Limit Pinjaman]
   -------------------------------------------------------------------------- */
function prosesHitungPinjamanUI() {
  const akadEl = document.getElementById('pinj-akad');
  const akad = akadEl.value;
  const margin = parseFloat(akadEl.selectedOptions[0].dataset.margin) || 0;
  const penghasilan = parseAngkaRupiah(document.getElementById('pinj-income').value);
  const cicilanLain = parseAngkaRupiah(document.getElementById('pinj-existing').value);
  const tenor = Number(document.getElementById('pinj-tenor').value);
  const diajukan = parseAngkaRupiah(document.getElementById('pinj-request').value);

  if (penghasilan <= 0) {
    alert('Mohon isi penghasilan bersih per bulan.');
    return;
  }
  if (!Number.isInteger(tenor) || tenor < TENOR_MIN || tenor > TENOR_MAKS) {
    alert(`Mohon isi tenor antara ${TENOR_MIN} sampai ${TENOR_MAKS} bulan.`);
    return;
  }

  const batasTotal = Math.floor((penghasilan * RASIO_ANGSURAN_MAKS_PERSEN) / 100);
  const kapasitas = Math.max(0, batasTotal - cicilanLain);
  const plafon = hitungPlafonMaksimal(kapasitas, margin, tenor);

  document.getElementById('valMaxPlafon').textContent = formatRupiah(plafon);
  document.getElementById('valMaxAngsuran').textContent = formatRupiah(kapasitas);
  document.getElementById('infoAkadPinjaman').textContent =
    `Akad: ${NAMA_AKAD[akad]} (${margin}%/thn)`;

  const status = document.getElementById('pinjStatusBox');
  const tabel = document.getElementById('tabelPinjamanBody');

  if (kapasitas <= 0) {
    status.className = 'eligibility-box overlimit';
    status.textContent =
      `Cicilan aktif Anda sudah mencapai batas 40% penghasilan (${formatRupiah(batasTotal)} / bulan).`;
    tabel.innerHTML =
      '<tr><td colspan="5" class="table-empty">Belum ada kapasitas angsuran.</td></tr>';
    return;
  }

  if (diajukan > 0) {
    const cicilan = formatRupiah(hitungCicilanBulanan(diajukan, margin, tenor));
    if (diajukan <= plafon) {
      status.className = 'eligibility-box eligible';
      status.textContent =
        `Dalam batas. Pengajuan ${formatRupiah(diajukan)} selama ${tenor} bulan: ` +
        `estimasi angsuran ${cicilan} / bulan.`;
    } else {
      status.className = 'eligibility-box overlimit';
      status.textContent =
        `Melebihi limit. Estimasi angsuran ${cicilan} / bulan, di atas kapasitas ` +
        `${formatRupiah(kapasitas)}. Maksimal pengajuan ${formatRupiah(plafon)} untuk ${tenor} bulan.`;
    }
  } else {
    status.className = 'eligibility-box eligible';
    status.textContent =
      `Anda dapat mengajukan hingga ${formatRupiah(plafon)} untuk tenor ${tenor} bulan.`;
  }

  // [Label: Tabel Pilihan Tenor, tenor yang dipilih dicetak tebal]
  const daftarTenor = [...new Set([...TENOR_PILIHAN, tenor])].sort((a, b) => a - b);
  tabel.innerHTML = daftarTenor.map((t) => {
    const batasPlafon = hitungPlafonMaksimal(kapasitas, margin, t);
    const cicilan = hitungCicilanBulanan(batasPlafon, margin, t);
    const total = Math.round(cicilan) * t;
    const sel = [
      `${t} Bulan`,
      formatRupiah(batasPlafon),
      formatRupiah(cicilan),
      formatRupiah(total - batasPlafon),
      formatRupiah(total)
    ].map((isi) => `<td>${t === tenor ? `<strong>${isi}</strong>` : isi}</td>`);
    return `<tr>${sel.join('')}</tr>`;
  }).join('');
}

/* --------------------------------------------------------------------------
   [Label: Reset Simulasi Pinjaman]
   -------------------------------------------------------------------------- */
function prosesResetPinjamanUI() {
  ['pinj-income', 'pinj-existing', 'pinj-tenor', 'pinj-request'].forEach((id) => {
    document.getElementById(id).value = '';
  });
  document.getElementById('pinj-akad').selectedIndex = 0;
  document.getElementById('valMaxPlafon').textContent = 'Rp 0';
  document.getElementById('valMaxAngsuran').textContent = 'Rp 0';
  document.getElementById('infoAkadPinjaman').textContent = 'Akad: Murabahah (8%/thn)';

  const status = document.getElementById('pinjStatusBox');
  status.className = 'eligibility-box hidden';
  status.textContent = '';

  document.getElementById('tabelPinjamanBody').innerHTML =
    '<tr><td colspan="5" class="table-empty">Masukkan penghasilan bulanan dan rencana tenor lalu klik <strong>CEK LIMIT PINJAMAN</strong>.</td></tr>';
}
