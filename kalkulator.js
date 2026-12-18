

/* --------------------------------------------------------------------------
   [Label: Format Tampilan Rupiah]
   Mengubah nilai angka menjadi teks Rupiah (contoh: 150000 -> "Rp 150.000").
   -------------------------------------------------------------------------- */
function formatRupiah(angka) {
  return 'Rp ' + Math.round(angka).toLocaleString('id-ID');
}

/* --------------------------------------------------------------------------
   [Label: Konversi Teks ke Angka Murni]
   Menghapus simbol/titik pada input teks agar siap dihitung secara matematis.
   -------------------------------------------------------------------------- */
function parseAngkaRupiah(teks) {
  if (!teks) return 0;
  return parseFloat(teks.replace(/[^\d]/g, '')) || 0;
}

/* --------------------------------------------------------------------------
   [Label: Format Ribuan Otomatis Saat Mengetik]
   Memperbarui nilai input secara langsung agar angka ribuan terpisah titik.
   -------------------------------------------------------------------------- */
function formatInputRupiahOtomatis(inputEl) {
  if (!inputEl) return;
  const angkaMurni = inputEl.value.replace(/[^\d]/g, '');
  inputEl.value = angkaMurni ? parseInt(angkaMurni, 10).toLocaleString('id-ID') : '';
}

/* --------------------------------------------------------------------------
   [Label: Hitung Tanggal Jatuh Tempo Bulanan]
   Menambah jumlah bulan dari tanggal peminjaman dan menyesuaikan hari akhir
   bulan bila tanggal awal melebihi jumlah hari pada bulan tujuan.
   -------------------------------------------------------------------------- */
function tambahBulanTanggal(tanggalStr, jumlahBulan) {
  if (!tanggalStr) return '-';
  const parts = tanggalStr.split('-').map(Number);
  if (parts.length !== 3) return '-';

  const tahunAwal = parts[0];
  const bulanAwalIndex = parts[1] - 1;
  const hariAwal = parts[2];

  const targetBulanIndex = bulanAwalIndex + jumlahBulan;
  const tahunTarget = tahunAwal + Math.floor(targetBulanIndex / 12);
  const bulanTarget = ((targetBulanIndex % 12) + 12) % 12;

  const hariTerakhirBulan = new Date(tahunTarget, bulanTarget + 1, 0).getDate();
  const hariFinal = Math.min(hariAwal, hariTerakhirBulan);

  const hasilTanggal = new Date(tahunTarget, bulanTarget, hariFinal);
  return hasilTanggal.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/* --------------------------------------------------------------------------
   [Label: Rumus Jadwal Angsuran Bulanan]
   Menghitung pokok, margin/imbal hasil, total angsuran, sisa pokok, dan
   tanggal angsuran tiap bulan untuk metode Anuitas, Flat, atau Efektif.
   -------------------------------------------------------------------------- */
function hitungJadwalAngsuran(pokok, marginTahunan, tenor, tanggalPinjam, metode) {
  const rateBulan = marginTahunan / 100 / 12;
  let sisa = pokok;
  let totalBayar = 0;
  let angsuranUtama = 0;
  const rows = [];

  // [Label: Cicilan Tetap Anuitas]
  const cicilanAnuitas =
    rateBulan > 0
      ? (pokok * rateBulan) / (1 - Math.pow(1 + rateBulan, -tenor))
      : pokok / tenor;

  // [Label: Loop Rincian Per Bulan]
  for (let bulan = 1; bulan <= tenor; bulan++) {
    let pokokBulan = pokok / tenor;
    let marginBulan = pokok * rateBulan;

    if (metode === 'anuitas') {
      marginBulan = sisa * rateBulan;
      pokokBulan = bulan === tenor ? sisa : cicilanAnuitas - marginBulan;
    } else if (metode === 'efektif') {
      marginBulan = sisa * rateBulan;
    }

    const totalBulan = pokokBulan + marginBulan;
    if (bulan === 1) {
      angsuranUtama = metode === 'anuitas' ? cicilanAnuitas : totalBulan;
    }

    sisa = Math.max(0, sisa - pokokBulan);
    totalBayar += totalBulan;

    const tglAngsuran = tambahBulanTanggal(tanggalPinjam, bulan);

    rows.push(`
      <tr>
        <td>${bulan}</td>
        <td>${tglAngsuran}</td>
        <td>${formatRupiah(pokokBulan)}</td>
        <td>${formatRupiah(marginBulan)}</td>
        <td><strong>${formatRupiah(totalBulan)}</strong></td>
        <td>${formatRupiah(sisa)}</td>
      </tr>
    `);
  }

  const tanggalAngsuranPertama = tanggalPinjam ? tambahBulanTanggal(tanggalPinjam, 1) : '-';

  return {
    angsuranUtama,
    totalBayar,
    tanggalAngsuranPertama,
    rowsHTML: rows.join('')
  };
}

/* --------------------------------------------------------------------------
   [Label: Eksekusi Hitung & Tampilkan Hasil ke UI]
   Mengambil nilai input simulasi angsuran, memvalidasi, menjalankan
   hitungJadwalAngsuran, lalu memperbarui kartu ringkasan dan tabel.
   -------------------------------------------------------------------------- */
function prosesHitungAngsuranUI() {
  const pokok = parseAngkaRupiah(document.getElementById('calc-amount')?.value);
  const margin = parseFloat(document.getElementById('calc-rate')?.value) || 0;
  const tenor = parseInt(document.getElementById('calc-tenor')?.value, 10) || 0;
  const tanggalPinjam = document.getElementById('calc-start-date')?.value || '';
  const metode = document.querySelector('input[name="calc-method"]:checked')?.value || 'anuitas';

  if (pokok <= 0 || tenor <= 0) {
    alert('Mohon isi Modal Awal / Jumlah Pembiayaan dan Tenor (Bulan) dengan benar.');
    return;
  }

  const hasil = hitungJadwalAngsuran(pokok, margin, tenor, tanggalPinjam, metode);
  const labelMetode = {
    anuitas: ['ANGSURAN PER BULAN', 'Metode: Anuitas'],
    flat: ['ANGSURAN PER BULAN', 'Metode: Flat'],
    efektif: ['ANGSURAN BULAN KE-1', 'Metode: Efektif (Menurun)']
  };

  const tglInfo = hasil.tanggalAngsuranPertama !== '-'
    ? ` • Angsuran ke-1: ${hasil.tanggalAngsuranPertama}`
    : '';

  document.getElementById('labelAngsuran').textContent = labelMetode[metode][0];
  document.getElementById('infoMetodeTabel').textContent = `${labelMetode[metode][1]}${tglInfo}`;
  document.getElementById('valAngsuran').textContent = formatRupiah(hasil.angsuranUtama);
  document.getElementById('valTotal').textContent = formatRupiah(hasil.totalBayar);
  document.getElementById('tabelAngsuranBody').innerHTML = hasil.rowsHTML;
}

/* --------------------------------------------------------------------------
   [Label: Reset Form, Kartu Hasil & Tabel Angsuran]
   Mengosongkan seluruh input simulasi angsuran dan mengembalikan tampilan
   ringkasan serta tabel ke kondisi awal.
   -------------------------------------------------------------------------- */
function prosesResetAngsuranUI() {
  ['calc-amount', 'calc-rate', 'calc-tenor', 'calc-start-date'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  const radioAnuitas = document.querySelector('input[name="calc-method"][value="anuitas"]');
  if (radioAnuitas) radioAnuitas.checked = true;

  document.getElementById('labelAngsuran').textContent = 'ANGSURAN PER BULAN';
  document.getElementById('infoMetodeTabel').textContent = 'Metode: Anuitas';
  document.getElementById('valAngsuran').textContent = 'Rp 0';
  document.getElementById('valTotal').textContent = 'Rp 0';
  document.getElementById('tabelAngsuranBody').innerHTML =
    `<tr><td colspan="6" class="table-empty">Masukkan modal awal, margin, tenor, dan tanggal peminjaman lalu klik <strong>HITUNG ANGSURAN</strong>.</td></tr>`;
}
