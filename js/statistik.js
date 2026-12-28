// =========================================
// Modul Statistik Pencapaian (Mobile-First)
// =========================================

function renderStatistik(container) {
  const kelas = Number(currentUser.kelas);
  const students = getData('STUDENTS')
    .filter((s) => Number(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

  // 1. Data Absensi
  let allAtt = {};
  try {
    allAtt = typeof getAttendanceStorage === 'function'
      ? getAttendanceStorage()
      : JSON.parse(localStorage.getItem('sd_attendance_v1')) || {};
  } catch (e) {
    allAtt = {};
  }
  const attPrefix = `kls${kelas}_`;
  const attKeys = Object.keys(allAtt).filter((k) => k.startsWith(attPrefix));

  let totalH = 0, totalS = 0, totalI = 0, totalA = 0;
  const studentAttStats = {};
  students.forEach((s) => { studentAttStats[s.id] = { H: 0, S: 0, I: 0, A: 0 }; });

  attKeys.forEach((key) => {
    const rec = allAtt[key] || {};
    students.forEach((s) => {
      const st = rec[s.id];
      if (st === 'H') { totalH++; studentAttStats[s.id].H++; }
      else if (st === 'S') { totalS++; studentAttStats[s.id].S++; }
      else if (st === 'I') { totalI++; studentAttStats[s.id].I++; }
      else if (st === 'A') { totalA++; studentAttStats[s.id].A++; }
    });
  });

  const totalAbsenEntri = totalH + totalS + totalI + totalA;
  const pctHadirKelas = totalAbsenEntri > 0 ? Math.round((totalH / totalAbsenEntri) * 100) : 0;

  // 2. Data Hafalan
  let hfTargets = [];
  let hfRecords = {};
  try {
    const rawTargets = JSON.parse(localStorage.getItem('sd_hafalan_targets_v1')) || {};
    hfTargets = Array.isArray(rawTargets[`kls${kelas}`]) ? rawTargets[`kls${kelas}`] : [];
    hfRecords = JSON.parse(localStorage.getItem('sd_hafalan_records_v1')) || {};
  } catch (e) {
    hfTargets = [];
    hfRecords = {};
  }

  let totalLancar = 0, totalUlang = 0;
  const totalKemungkinanHf = students.length * hfTargets.length;
  const studentHfStats = {};
  students.forEach((s) => { studentHfStats[s.id] = { lancar: 0, ulang: 0 }; });

  hfTargets.forEach((t) => {
    const rec = hfRecords[`kls${kelas}_${t.id}`] || {};
    students.forEach((s) => {
      const st = rec[s.id]?.status;
      if (st === 'lancar') { totalLancar++; studentHfStats[s.id].lancar++; }
      else if (st === 'ulang') { totalUlang++; studentHfStats[s.id].ulang++; }
    });
  });

  const pctHafalanKelas = totalKemungkinanHf > 0 ? Math.round((totalLancar / totalKemungkinanHf) * 100) : 0;

  // 3. Data Tabungan
  let allTx = [];
  try {
    allTx = typeof getTabunganStorage === 'function'
      ? getTabunganStorage()
      : JSON.parse(localStorage.getItem('sd_tabungan_v1')) || [];
  } catch (e) {
    allTx = [];
  }
  const txKelas = allTx.filter((t) => Number(t.kelas) === kelas);
  const totalSetor = txKelas.filter((t) => t.tipe === 'setor').reduce((a, b) => a + Number(b.nominal), 0);
  const totalTarik = txKelas.filter((t) => t.tipe === 'tarik').reduce((a, b) => a + Number(b.nominal), 0);
  const totalSaldo = totalSetor - totalTarik;
  const formatRp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

  container.innerHTML = `
    <div class="max-w-6xl mx-auto space-y-5">
      <!-- Header -->
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Statistik Pencapaian</h2>
        <p class="text-sm text-slate-500 mt-0.5">Kelas ${kelas} • Ringkasan kehadiran, hafalan, dan tabungan siswa.</p>
      </div>

      <!-- Ringkasan Persentase Utama -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-500">Rata-rata Kehadiran</span>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">${attKeys.length} hari</span>
          </div>
          <div class="text-3xl font-extrabold text-emerald-700">${pctHadirKelas}%</div>
          <div class="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full bg-emerald-500 rounded-full animate-bar-fill" style="width: ${pctHadirKelas}%"></div>
          </div>
          <div class="text-[11px] text-slate-400">H: ${totalH} • S: ${totalS} • I: ${totalI} • A: ${totalA}</div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-500">Progres Hafalan Lancar</span>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">${hfTargets.length} target</span>
          </div>
          <div class="text-3xl font-extrabold text-emerald-700">${pctHafalanKelas}%</div>
          <div class="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full bg-emerald-700 rounded-full animate-bar-fill" style="width: ${pctHafalanKelas}%"></div>
          </div>
          <div class="text-[11px] text-slate-400">Lancar: ${totalLancar} • Ulang: ${totalUlang}</div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-500">Total Saldo Tabungan</span>
            <span class="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold">${txKelas.length} tx</span>
          </div>
          <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${formatRp(totalSaldo)}</div>
          <div class="text-[11px] text-slate-500">Setor: <b class="text-emerald-700">${formatRp(totalSetor)}</b></div>
          <div class="text-[11px] text-slate-500">Tarik: <b class="text-amber-700">${formatRp(totalTarik)}</b></div>
        </div>
      </div>

      <!-- Tabel Pencapaian per Siswa -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 class="font-bold text-slate-800 text-sm">Rincian Pencapaian Siswa (${students.length})</h3>
        </div>

        ${students.length === 0 ? `
          <div class="p-10 text-center text-sm text-slate-400">
            Belum ada data siswa di Kelas ${kelas}.
          </div>
        ` : `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="bg-slate-50/70 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
                  <th class="px-4 py-3 font-semibold min-w-[180px]">Nama Siswa</th>
                  <th class="px-3 py-3 font-semibold text-center">Kehadiran</th>
                  <th class="px-3 py-3 font-semibold text-center">Hafalan Lancar</th>
                  <th class="px-4 py-3 font-semibold text-right">Saldo Tabungan</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${students.map((s) => {
                  const att = studentAttStats[s.id];
                  const totA = att.H + att.S + att.I + att.A;
                  const pctA = totA > 0 ? Math.round((att.H / totA) * 100) : null;
                  const hf = studentHfStats[s.id];
                  const saldo = txKelas
                    .filter((t) => t.studentId === s.id)
                    .reduce((acc, t) => acc + (t.tipe === 'setor' ? Number(t.nominal) : -Number(t.nominal)), 0);

                  return `
                    <tr class="hover:bg-slate-50/70 transition">
                      <td class="px-4 py-3 font-semibold text-slate-900">${s.nama}</td>
                      <td class="px-3 py-3 text-center">
                        ${pctA !== null
                          ? `<span class="px-2.5 py-1 rounded-lg text-xs font-bold ${pctA >= 80 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${pctA}%</span>`
                          : `<span class="text-xs text-slate-400">-</span>`}
                      </td>
                      <td class="px-3 py-3 text-center text-xs font-bold text-emerald-700">
                        ${hfTargets.length > 0 ? `${hf.lancar} / ${hfTargets.length}` : '-'}
                      </td>
                      <td class="px-4 py-3 text-right font-semibold text-slate-800 whitespace-nowrap">
                        ${formatRp(saldo)}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    </div>
  `;
}