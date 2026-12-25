/* ==========================================================================
   SIMULASI-KPR.JS — LOGIKA PERHITUNGAN KPR SYARIAH (MURABAHAH)
   Catatan: Memakai formatRupiah, parseAngkaRupiah, dan tambahBulanTanggal
            dari kalkulator.js.
   ========================================================================== */

/* --------------------------------------------------------------------------
   [Label: Hitung Plafon & Jadwal KPR Syariah]
   Menghitung pokok pembiayaan (Harga - DP), cicilan bulanan (Anuitas),
   tanggal angsuran per bulan, serta baris tabel rincian KPR.
   -------------------------------------------------------------------------- */
function hitungJadwalKpr(hargaRumah, uangMuka, marginTahunan, tenorTahun, tanggalMulai) {
  const plafon = Math.max(0, hargaRumah - uangMuka);
  const totalBulanTenor = tenorTahun * 12;
  const rateBulan = marginTahunan / 100 / 12;

  const cicilanBulan =
    rateBulan > 0
      ? (plafon * rateBulan) / (1 - Math.pow(1 + rateBulan, -totalBulanTenor))
      : plafon / totalBulanTenor;

  let sisaPokok = plafon;
  const rows = [];

  for (let bulan = 1; bulan <= totalBulanTenor; bulan++) {
    const marginBulan = sisaPokok * rateBulan;
    let pokokBulan = cicilanBulan - marginBulan;
    let totalBulan = cicilanBulan;

    if (bulan === totalBulanTenor) {
      pokokBulan = sisaPokok;
      totalBulan = pokokBulan + marginBulan;
    }

    sisaPokok = Math.max(0, sisaPokok - pokokBulan);
    const tglAngsuran = tambahBulanTanggal(tanggalMulai, bulan);

    rows.push(`
      <tr>
        <td>${bulan}</td>
        <td>${tglAngsuran}</td>
        <td>${formatRupiah(pokokBulan)}</td>
        <td>${formatRupiah(marginBulan)}</td>
        <td><strong>${formatRupiah(totalBulan)}</strong></td>
        <td>${formatRupiah(sisaPokok)}</td>
      </tr>
    `);
  }

  return {
    plafon,
    cicilanBulan,
    rowsHTML: rows.join('')
  };
}

/* --------------------------------------------------------------------------
   [Label: Eksekusi Simulasi KPR ke UI]
   Membaca input KPR, memvalidasi harga, DP, dan tenor, lalu menampilkan
   plafon, estimasi angsuran bulanan, serta tabel jadwal angsuran.
   -------------------------------------------------------------------------- */
function prosesSimulasiKprUI() {
  const hargaRumah = parseAngkaRupiah(document.getElementById('kpr-harga')?.value);
  const uangMuka = parseAngkaRupiah(document.getElementById('kpr-dp')?.value);
  const marginTahunan = parseFloat(document.getElementById('kpr-margin')?.value) || 0;
  const tenorTahun = parseInt(document.getElementById('kpr-tenor')?.value, 10) || 0;
  const tanggalMulai = document.getElementById('kpr-date')?.value || '';

  if (hargaRumah <= 0 || tenorTahun <= 0) {
    alert('Mohon isi Harga Rumah / Properti dan Jangka Waktu / Tenor (Tahun) dengan benar.');
    return;
  }

  if (uangMuka >= hargaRumah) {
    alert('Uang Muka / DP harus lebih kecil dari Harga Rumah / Properti.');
    return;
  }

  const hasil = hitungJadwalKpr(hargaRumah, uangMuka, marginTahunan, tenorTahun, tanggalMulai);

  document.getElementById('kprValPlafon').textContent = formatRupiah(hasil.plafon);
  document.getElementById('kprValCicilan').textContent = formatRupiah(hasil.cicilanBulan);
  document.getElementById('tabelKprBody').innerHTML = hasil.rowsHTML;
}

/* --------------------------------------------------------------------------
   [Label: Reset Form & Tabel Simulasi KPR]
   Mengosongkan seluruh input KPR dan mengembalikan kartu hasil serta tabel
   ke kondisi awal.
   -------------------------------------------------------------------------- */
function prosesResetKprUI() {
  ['kpr-harga', 'kpr-dp', 'kpr-margin', 'kpr-tenor', 'kpr-date'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  document.getElementById('kprValPlafon').textContent = 'Rp 0';
  document.getElementById('kprValCicilan').textContent = 'Rp 0';
  document.getElementById('tabelKprBody').innerHTML =
    '<tr><td colspan="6" class="table-empty">Lengkapi data harga rumah, DP, margin, dan tenor untuk melihat tampilan jadwal KPR.</td></tr>';
}
