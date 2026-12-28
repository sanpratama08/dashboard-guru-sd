const MAPEL_STORAGE_KEY = 'sd_mapel_v1';
const KKTP_DEFAULT = (window.APP_CONFIG && typeof window.APP_CONFIG.defaultKKTP === 'number')
  ? window.APP_CONFIG.defaultKKTP
  : 75;

let activeSem = 1; // 1 = Semester 1 (Ganjil), 2 = Semester 2 (Genap)
let activeMode = 'akhir'; // 'akhir' | 'ujian' | 'bab_1'..'bab_10'
let showMapelPanel = false;
let showTambahSiswaPanel = false;

// Ambil daftar mapel dari penyimpanan (bisa diubah manual)
function getMapelList() {
  try {
    const saved = JSON.parse(localStorage.getItem(MAPEL_STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (e) {
    console.error('Gagal membaca daftar mapel:', e);
  }
  const initial = (window.APP_CONFIG && Array.isArray(window.APP_CONFIG.defaultMapel))
    ? window.APP_CONFIG.defaultMapel
    : [
        { id: 'mapel_1', nama: 'PAI & BP' },
        { id: 'mapel_2', nama: 'Pendidikan Pancasila' },
        { id: 'mapel_3', nama: 'Bahasa Indonesia' },
        { id: 'mapel_4', nama: 'Matematika' }
      ];
  localStorage.setItem(MAPEL_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveMapelList(list) {
  localStorage.setItem(MAPEL_STORAGE_KEY, JSON.stringify(list));
}

function getGradeKey(studentId, kelas, sem, mode) {
  return `${studentId}_kls${kelas}_s${sem}_${mode}`;
}

function getModeLabel(mode) {
  if (mode === 'akhir') return 'Rekap Nilai Rapor (Akhir)';
  if (mode === 'ujian') return 'Nilai Ujian Semester';
  return `Bab ${mode.replace('bab_', '')}`;
}

// Ambil nilai satu mode (ujian / bab_x) untuk siswa & mapel
function getScore(gradesData, studentId, kelas, sem, mode, mapelId) {
  const key = getGradeKey(studentId, kelas, sem, mode);
  const record = gradesData.find((g) => g.key === key);
  if (!record || record.scores[mapelId] === undefined || record.scores[mapelId] === '') return null;
  const num = Number(record.scores[mapelId]);
  return isNaN(num) ? null : num;
}

// Hitung rata-rata nilai Bab 1 - Bab 10 untuk satu siswa & mapel
function getAvgBab(gradesData, studentId, kelas, sem, mapelId) {
  const vals = [];
  for (let i = 1; i <= 10; i++) {
    const v = getScore(gradesData, studentId, kelas, sem, `bab_${i}`, mapelId);
    if (v !== null) vals.push(v);
  }
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// Hitung Nilai Akhir Rapor satu mapel (gabungan rata-rata Bab & Nilai Ujian Semester)
function getFinalMapelScore(avgBab, ujianScore) {
  if (avgBab !== null && ujianScore !== null) return (avgBab + ujianScore) / 2;
  if (avgBab !== null) return avgBab;
  if (ujianScore !== null) return ujianScore;
  return null;
}

// Simpan satu nilai ke storage
function saveSingleScore(studentId, kelas, sem, mode, mapelId, rawVal) {
  const key = getGradeKey(studentId, kelas, sem, mode);
  const grades = getData('GRADES');
  let record = grades.find((g) => g.key === key);
  if (!record) {
    record = { key, studentId, kelas: Number(kelas), sem: Number(sem), mode, scores: {} };
    grades.push(record);
  }
  if (rawVal === '') {
    delete record.scores[mapelId];
  } else {
    record.scores[mapelId] = Math.min(100, Math.max(0, Number(rawVal)));
  }
  setData('GRADES', grades);
  return grades;
}

function getStatusBadge(avg) {
  if (avg === null) return `<span class="text-xs text-slate-400">-</span>`;
  return avg >= KKTP_DEFAULT
    ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">Tuntas</span>`
    : `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">Remedial</span>`;
}

function renderNilai(container) {
  const kelas = Number(currentUser.kelas);
  const mapelList = getMapelList();
  const classStudents = getData('STUDENTS')
    .filter((s) => Number(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  const gradesData = getData('GRADES');

  const modeOptions = [
    `<option value="akhir" ${activeMode === 'akhir' ? 'selected' : ''}>Rekap Rapor (Akhir)</option>`,
    `<option value="ujian" ${activeMode === 'ujian' ? 'selected' : ''}>Nilai Ujian Semester</option>`,
    ...Array.from({ length: 10 }, (_, i) => {
      const b = `bab_${i + 1}`;
      return `<option value="${b}" ${activeMode === b ? 'selected' : ''}>Bab ${i + 1}</option>`;
    })
  ].join('');

  container.innerHTML = `
    <div class="max-w-7xl mx-auto space-y-5">
      <!-- Header -->
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Data & Nilai Siswa</h2>
          <p class="text-sm text-slate-500 mt-1">
            Kelas ${kelas} • Semester ${activeSem} (${activeSem === 1 ? 'Ganjil' : 'Genap'}) • <span class="font-semibold text-emerald-700">${getModeLabel(activeMode)}</span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button id="toggleMapelBtn" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold shadow-sm transition">
            Kelola Mapel (${mapelList.length})
          </button>
          <button id="toggleTambahSiswaBtn" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition">
            + Tambah Siswa
          </button>
        </div>
      </div>

      <!-- Tab Semester 1 & 2 + Dropdown Bab / Ujian -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div class="inline-flex bg-slate-100 p-1 rounded-xl gap-1 w-full sm:w-auto">
          <button
            type="button"
            data-sem-tab="1"
            class="sem-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${activeSem === 1 ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Semester 1 (Ganjil)
          </button>
          <button
            type="button"
            data-sem-tab="2"
            class="sem-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${activeSem === 2 ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Semester 2 (Genap)
          </button>
        </div>

        <div class="flex items-center gap-2">
          <label for="nilaiModeSelect" class="text-xs font-semibold text-slate-500 whitespace-nowrap">Tampilkan:</label>
          <select id="nilaiModeSelect" class="flex-1 sm:flex-none text-sm bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 font-semibold text-emerald-700 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none">
            ${modeOptions}
          </select>
        </div>
      </div>

      <!-- Info rumus khusus di mode Rekap Rapor -->
      ${activeMode === 'akhir' ? `
        <div class="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-800">
          <b>Info Rekap Rapor:</b> Nilai <b>Bab</b> dihitung otomatis dari rata-rata Bab 1–10. Kolom <b>Ujian</b> dapat diisi langsung di tabel ini, dan kolom <b>Rapor</b> adalah rata-rata otomatis dari Bab &amp; Ujian (KKTP: ${KKTP_DEFAULT}).
        </div>
      ` : ''}

      <!-- Panel Kelola Mapel Manual -->
      <div id="panelKelolaMapel" class="${showMapelPanel ? '' : 'hidden'} bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-bold text-slate-900 text-sm">Kelola Mata Pelajaran (Manual)</h3>
            <p class="text-xs text-slate-500">Tambah, ubah nama, atau hapus mata pelajaran sesuai kebutuhan.</p>
          </div>
          <button type="button" id="tutupMapelBtn" class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1 rounded-lg bg-slate-100">Tutup</button>
        </div>

        <form id="tambahMapelForm" class="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            id="newMapelNama"
            required
            placeholder="Ketik nama mata pelajaran baru (misal: IPAS, Bahasa Arab, PJOK)"
            class="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600"
          />
          <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shrink-0">
            + Tambah Mapel
          </button>
        </form>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${mapelList.length === 0 ? `
            <p class="text-xs text-slate-400 col-span-full">Belum ada mata pelajaran. Tambahkan di form atas.</p>
          ` : mapelList.map((m) => `
            <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2">
              <input
                type="text"
                data-edit-mapel-id="${m.id}"
                value="${m.nama}"
                class="edit-mapel-input flex-1 min-w-0 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:border-emerald-600 outline-none"
              />
              <button
                type="button"
                data-hapus-mapel-id="${m.id}"
                data-hapus-mapel-nama="${m.nama}"
                class="hapus-mapel-btn text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition shrink-0"
                title="Hapus Mapel"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Form Tambah Siswa -->
      <div id="formTambahSiswaBox" class="${showTambahSiswaPanel ? '' : 'hidden'} bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 class="font-bold text-slate-900 text-sm mb-3">Tambah Siswa Baru ke Kelas ${kelas}</h3>
        <form id="tambahSiswaForm" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">NISN / NIS</label>
            <input type="text" id="newSiswaNisn" placeholder="Contoh: 0123456789" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap Siswa</label>
            <input type="text" id="newSiswaNama" required placeholder="Masukkan nama siswa" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600" />
          </div>
          <div class="flex gap-2">
            <button type="submit" class="flex-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition">Simpan</button>
            <button type="button" id="batalTambahSiswaBtn" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-medium transition">Batal</button>
          </div>
        </form>
      </div>

      <!-- Toast simpan otomatis -->
      <div id="nilaiToast" class="hidden fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-xl animate-toast-in">
        ✓ Tersimpan otomatis
      </div>

      <!-- Tabel Nilai -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        ${classStudents.length === 0 ? `
          <div class="p-10 text-center">
            <div class="text-slate-400 text-sm mb-2">Belum ada data siswa di Kelas ${kelas}.</div>
            <p class="text-xs text-slate-400">Klik tombol <b>+ Tambah Siswa</b> di atas untuk mulai mengisi data dan nilai.</p>
          </div>
        ` : mapelList.length === 0 ? `
          <div class="p-10 text-center">
            <div class="text-slate-400 text-sm mb-2">Belum ada mata pelajaran.</div>
            <p class="text-xs text-slate-400">Klik tombol <b>Kelola Mapel</b> di atas untuk menambahkan mata pelajaran.</p>
          </div>
        ` : activeMode === 'akhir' ? renderTabelRekapRapor(classStudents, mapelList, gradesData, kelas) : renderTabelInputMode(classStudents, mapelList, gradesData, kelas)}
      </div>
    </div>
  `;

  let toastTimer = null;
  function showToast(msg = '✓ Tersimpan otomatis') {
    const toast = document.getElementById('nilaiToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 1500);
  }

  // Ganti Tab Semester 1 / 2
  document.querySelectorAll('.sem-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSem = Number(btn.dataset.semTab);
      renderNilai(container);
    });
  });

  // Ganti Dropdown Mode (Rekap / Ujian / Bab 1-10)
  document.getElementById('nilaiModeSelect').addEventListener('change', (e) => {
    activeMode = e.target.value;
    renderNilai(container);
  });

  // Panel Kelola Mapel
  document.getElementById('toggleMapelBtn').addEventListener('click', () => {
    showMapelPanel = !showMapelPanel;
    renderNilai(container);
  });
  document.getElementById('tutupMapelBtn').addEventListener('click', () => {
    showMapelPanel = false;
    renderNilai(container);
  });

  document.getElementById('tambahMapelForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = document.getElementById('newMapelNama').value.trim();
    if (!nama) return;
    const list = getMapelList();
    list.push({ id: 'mapel_' + Date.now(), nama });
    saveMapelList(list);
    showMapelPanel = true;
    renderNilai(container);
  });

  document.querySelectorAll('.edit-mapel-input').forEach((input) => {
    input.addEventListener('input', () => {
      const id = input.dataset.editMapelId;
      const newName = input.value.trim() || 'Mapel';
      const list = getMapelList();
      const target = list.find((m) => m.id === id);
      if (target) {
        target.nama = newName;
        saveMapelList(list);
        const th = document.querySelector(`[data-header-mapel="${id}"]`);
        if (th) th.textContent = newName;
        showToast('✓ Nama mapel diperbarui');
      }
    });
  });

 document.querySelectorAll('.hapus-mapel-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.hapusMapelId;
      const nama = btn.dataset.hapusMapelNama;
      showAnchoredPopover(btn, {
        message: `Hapus mapel <b>"${nama}"</b>?`,
        confirmText: 'Hapus',
        onConfirm: () => {
          saveMapelList(getMapelList().filter((m) => m.id !== id));
          showMapelPanel = true;
          renderNilai(container);
          showToast(`✓ Mapel "${nama}" dihapus`);
        }
      });
    });
  });

  // Panel Tambah Siswa
  document.getElementById('toggleTambahSiswaBtn').addEventListener('click', () => {
    showTambahSiswaPanel = !showTambahSiswaPanel;
    document.getElementById('formTambahSiswaBox').classList.toggle('hidden', !showTambahSiswaPanel);
  });
  document.getElementById('batalTambahSiswaBtn').addEventListener('click', () => {
    showTambahSiswaPanel = false;
    document.getElementById('formTambahSiswaBox').classList.add('hidden');
  });

  document.getElementById('tambahSiswaForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = document.getElementById('newSiswaNama').value.trim();
    const nisn = document.getElementById('newSiswaNisn').value.trim();
    if (!nama) return;
    const students = getData('STUDENTS');
    students.push({ id: 'sis_' + Date.now(), nisn, nama, kelas });
    setData('STUDENTS', students);
    showTambahSiswaPanel = false;
    renderNilai(container);
  });

 document.querySelectorAll('.hapus-siswa-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const nama = btn.dataset.nama;
      showAnchoredPopover(btn, {
        message: `Hapus siswa <b>"${nama}"</b> dari Kelas ${kelas}?`,
        confirmText: 'Hapus',
        onConfirm: () => {
          setData('STUDENTS', getData('STUDENTS').filter((s) => s.id !== id));
          renderNilai(container);
          showToast(`✓ Siswa "${nama}" dihapus`);
        }
      });
    });
  });

  // Input nilai untuk mode Bab 1-10 atau Ujian Semester
  document.querySelectorAll('.grade-input').forEach((input) => {
    input.addEventListener('input', () => {
      const studentId = input.dataset.student;
      const mapelId = input.dataset.mapel;
      const updatedGrades = saveSingleScore(studentId, kelas, activeSem, activeMode, mapelId, input.value);

      const vals = mapelList
        .map((m) => getScore(updatedGrades, studentId, kelas, activeSem, activeMode, m.id))
        .filter((v) => v !== null);
      const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;

      const avgCell = document.querySelector(`[data-avg-for="${studentId}"]`);
      const statusCell = document.querySelector(`[data-status-for="${studentId}"]`);
      if (avgCell) avgCell.textContent = avg !== null ? avg.toFixed(1) : '-';
      if (statusCell) statusCell.innerHTML = getStatusBadge(avg);

      showToast(`✓ ${getModeLabel(activeMode)} tersimpan`);
    });
  });

  // Input Nilai Ujian langsung di tabel Rekap Rapor
  document.querySelectorAll('.rekap-ujian-input').forEach((input) => {
    input.addEventListener('input', () => {
      const studentId = input.dataset.student;
      const mapelId = input.dataset.mapel;
      const updatedGrades = saveSingleScore(studentId, kelas, activeSem, 'ujian', mapelId, input.value);

      // Update nilai rapor mapel ini
      const avgBab = getAvgBab(updatedGrades, studentId, kelas, activeSem, mapelId);
      const ujianVal = getScore(updatedGrades, studentId, kelas, activeSem, 'ujian', mapelId);
      const finalMapel = getFinalMapelScore(avgBab, ujianVal);
      const finalCell = document.querySelector(`[data-final="${studentId}_${mapelId}"]`);
      if (finalCell) finalCell.textContent = finalMapel !== null ? finalMapel.toFixed(1) : '-';

      // Update rata-rata total siswa
      const allFinals = mapelList
        .map((m) => {
          const b = getAvgBab(updatedGrades, studentId, kelas, activeSem, m.id);
          const u = getScore(updatedGrades, studentId, kelas, activeSem, 'ujian', m.id);
          return getFinalMapelScore(b, u);
        })
        .filter((v) => v !== null);
      const totalAvg = allFinals.length > 0 ? allFinals.reduce((a, b) => a + b, 0) / allFinals.length : null;

      const avgCell = document.querySelector(`[data-avg-for="${studentId}"]`);
      const statusCell = document.querySelector(`[data-status-for="${studentId}"]`);
      if (avgCell) avgCell.textContent = totalAvg !== null ? totalAvg.toFixed(1) : '-';
      if (statusCell) statusCell.innerHTML = getStatusBadge(totalAvg);

      showToast('✓ Nilai ujian & rapor diperbarui');
    });
  });
}

// Tabel mode Bab 1-10 atau Ujian Semester
function renderTabelInputMode(classStudents, mapelList, gradesData, kelas) {
  return `
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-sm">
        <thead>
          <tr class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
            <th class="px-4 py-3 font-semibold sticky left-0 bg-slate-50 z-10 min-w-[180px]">Nama Siswa</th>
            ${mapelList.map((m) => `<th class="px-2.5 py-3 font-semibold text-center min-w-[90px]" data-header-mapel="${m.id}">${m.nama}</th>`).join('')}
            <th class="px-3 py-3 font-semibold text-center bg-emerald-50/60 text-emerald-700 min-w-[85px]">Rata-rata</th>
            <th class="px-3 py-3 font-semibold text-center min-w-[90px]">Status</th>
            <th class="px-3 py-3 font-semibold text-center min-w-[60px]">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${classStudents.map((s) => {
            const vals = mapelList
              .map((m) => getScore(gradesData, s.id, kelas, activeSem, activeMode, m.id))
              .filter((v) => v !== null);
            const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
            return `
              <tr class="hover:bg-slate-50/80 transition">
                <td class="px-4 py-2.5 sticky left-0 bg-white z-10 border-r border-slate-100">
                  <div class="font-semibold text-slate-900">${s.nama}</div>
                  <div class="text-[11px] text-slate-400">${s.nisn || 'NISN belum diisi'}</div>
                </td>
                ${mapelList.map((m) => {
                  const val = getScore(gradesData, s.id, kelas, activeSem, activeMode, m.id);
                  return `
                    <td class="px-1.5 py-2 text-center">
                      <input
                        type="number" min="0" max="100"
                        data-student="${s.id}" data-mapel="${m.id}"
                        value="${val !== null ? val : ''}"
                        class="grade-input w-16 px-2 py-1.5 text-center rounded-lg border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none text-xs font-medium"
                        placeholder="-"
                      />
                    </td>
                  `;
                }).join('')}
                <td class="px-3 py-2.5 text-center font-bold text-emerald-700 bg-emerald-50/30" data-avg-for="${s.id}">
                  ${avg !== null ? avg.toFixed(1) : '-'}
                </td>
                <td class="px-3 py-2.5 text-center" data-status-for="${s.id}">
                  ${getStatusBadge(avg)}
                </td>
                <td class="px-3 py-2.5 text-center">
                  <button class="hapus-siswa-btn text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition" data-id="${s.id}" data-nama="${s.nama}" title="Hapus Siswa">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Tabel mode Rekap Rapor (Bab | Ujian Semester | Rapor per mapel)
function renderTabelRekapRapor(classStudents, mapelList, gradesData, kelas) {
  return `
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-sm">
        <thead>
          <tr class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
            <th rowspan="2" class="px-4 py-3 font-semibold sticky left-0 bg-slate-50 z-10 min-w-[180px] border-r border-slate-200">Nama Siswa</th>
            ${mapelList.map((m) => `<th colspan="3" class="px-2 py-2 font-semibold text-center border-r border-slate-200" data-header-mapel="${m.id}">${m.nama}</th>`).join('')}
            <th rowspan="2" class="px-3 py-3 font-semibold text-center bg-emerald-50/70 text-emerald-700 min-w-[85px]">Rata-rata</th>
            <th rowspan="2" class="px-3 py-3 font-semibold text-center min-w-[90px]">Status</th>
            <th rowspan="2" class="px-3 py-3 font-semibold text-center min-w-[60px]">Aksi</th>
          </tr>
          <tr class="bg-slate-100/70 border-b border-slate-200 text-[10px] uppercase text-slate-500">
            ${mapelList.map(() => `
              <th class="px-2 py-1.5 text-center font-medium min-w-[50px]">Bab</th>
              <th class="px-2 py-1.5 text-center font-medium min-w-[60px] text-indigo-600">Ujian</th>
              <th class="px-2 py-1.5 text-center font-semibold min-w-[55px] text-emerald-700 border-r border-slate-200 bg-emerald-50/40">Rapor</th>
            `).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${classStudents.map((s) => {
            const finalScores = [];
            const cells = mapelList.map((m) => {
              const avgBab = getAvgBab(gradesData, s.id, kelas, activeSem, m.id);
              const ujianVal = getScore(gradesData, s.id, kelas, activeSem, 'ujian', m.id);
              const finalVal = getFinalMapelScore(avgBab, ujianVal);
              if (finalVal !== null) finalScores.push(finalVal);
              return `
                <td class="px-2 py-2 text-center text-xs text-slate-500">${avgBab !== null ? avgBab.toFixed(1) : '-'}</td>
                <td class="px-1 py-1.5 text-center">
                  <input
                    type="number" min="0" max="100"
                    data-student="${s.id}" data-mapel="${m.id}"
                    value="${ujianVal !== null ? ujianVal : ''}"
                    class="rekap-ujian-input w-14 px-1.5 py-1 text-center rounded-lg border border-indigo-200 bg-indigo-50/30 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-xs font-medium text-indigo-800"
                    placeholder="-"
                  />
                </td>
                <td class="px-2 py-2 text-center text-xs font-bold text-emerald-700 bg-emerald-50/20 border-r border-slate-100" data-final="${s.id}_${m.id}">
                  ${finalVal !== null ? finalVal.toFixed(1) : '-'}
                </td>
              `;
            }).join('');

            const totalAvg = finalScores.length > 0 ? finalScores.reduce((a, b) => a + b, 0) / finalScores.length : null;
            return `
              <tr class="hover:bg-slate-50/80 transition">
                <td class="px-4 py-2.5 sticky left-0 bg-white z-10 border-r border-slate-200">
                  <div class="font-semibold text-slate-900">${s.nama}</div>
                  <div class="text-[11px] text-slate-400">${s.nisn || 'NISN belum diisi'}</div>
                </td>
                ${cells}
                <td class="px-3 py-2.5 text-center font-bold text-emerald-700 bg-emerald-50/40" data-avg-for="${s.id}">
                  ${totalAvg !== null ? totalAvg.toFixed(1) : '-'}
                </td>
                <td class="px-3 py-2.5 text-center" data-status-for="${s.id}">
                  ${getStatusBadge(totalAvg)}
                </td>
                <td class="px-3 py-2.5 text-center">
                  <button class="hapus-siswa-btn text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition" data-id="${s.id}" data-nama="${s.nama}" title="Hapus Siswa">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                  </button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}