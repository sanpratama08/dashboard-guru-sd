// =========================================
// Modul Hafalan / Setoran Siswa (Mobile-First)
// =========================================

let activeTargetId = null;
let hafalanTargetsCache = null;
let hafalanRecordsCache = null;

function getHafalanTargets(kelas) {
  if (!hafalanTargetsCache) {
    try {
      hafalanTargetsCache = JSON.parse(localStorage.getItem('sd_hafalan_targets_v1')) || {};
    } catch (e) {
      hafalanTargetsCache = {};
    }
  }
  const key = `kls${kelas}`;
  if (!Array.isArray(hafalanTargetsCache[key])) {
    hafalanTargetsCache[key] = (window.APP_CONFIG && Array.isArray(window.APP_CONFIG.defaultHafalan))
      ? window.APP_CONFIG.defaultHafalan.map((item) => ({ ...item }))
      : [
          { id: 'hf_1', nama: 'QS. Al-Fatihah' },
          { id: 'hf_2', nama: 'QS. An-Nas' },
          { id: 'hf_3', nama: 'QS. Al-Falaq' },
          { id: 'hf_4', nama: 'QS. Al-Ikhlas' }
        ];
    localStorage.setItem('sd_hafalan_targets_v1', JSON.stringify(hafalanTargetsCache));
  }
  return hafalanTargetsCache[key];
}

function saveHafalanTargets(kelas, list) {
  if (!hafalanTargetsCache) hafalanTargetsCache = {};
  hafalanTargetsCache[`kls${kelas}`] = list;
  localStorage.setItem('sd_hafalan_targets_v1', JSON.stringify(hafalanTargetsCache));
}

function getHafalanRecords() {
  if (hafalanRecordsCache) return hafalanRecordsCache;
  try {
    hafalanRecordsCache = JSON.parse(localStorage.getItem('sd_hafalan_records_v1')) || {};
  } catch (e) {
    hafalanRecordsCache = {};
  }
  return hafalanRecordsCache;
}

function saveHafalanRecords(obj) {
  hafalanRecordsCache = obj;
  localStorage.setItem('sd_hafalan_records_v1', JSON.stringify(obj));
}

function renderHafalan(container) {
  const kelas = Number(currentUser.kelas);
  const students = getData('STUDENTS')
    .filter((s) => Number(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

  const targets = getHafalanTargets(kelas);
  if (!activeTargetId && targets.length > 0) {
    activeTargetId = targets[0].id;
  } else if (activeTargetId && !targets.some((t) => t.id === activeTargetId)) {
    activeTargetId = targets.length > 0 ? targets[0].id : null;
  }

  const allRecords = getHafalanRecords();
  const targetRecord = activeTargetId ? (allRecords[`kls${kelas}_${activeTargetId}`] || {}) : {};
  const activeTarget = targets.find((t) => t.id === activeTargetId);

  let lancarCount = 0;
  let ulangCount = 0;
  students.forEach((s) => {
    const st = targetRecord[s.id]?.status;
    if (st === 'lancar') lancarCount++;
    else if (st === 'ulang') ulangCount++;
  });

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-5">
      <!-- Header -->
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Hafalan &amp; Setoran</h2>
        <p class="text-sm text-slate-500 mt-0.5">Kelas ${kelas} • Catat progres hafalan surat/doa/ujian bab siswa.</p>
      </div>

      <!-- Tambah Target Hafalan Manual -->
      <form id="tambahTargetHafalanForm" class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          id="newTargetNama"
          required
          placeholder="Tambah target baru (misal: QS. Al-Kafirun, Doa Tidur, Ujian Bab 1)"
          class="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600"
        />
        <button type="submit" class="px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition shrink-0">
          + Tambah Target
        </button>
      </form>

      <!-- Pilih Target (Scroll Horizontal di HP) -->
      ${targets.length > 0 ? `
        <div class="flex gap-2 overflow-x-auto pb-1">
          ${targets.map((t) => {
            const isActive = t.id === activeTargetId;
            return `
              <div class="inline-flex items-center shrink-0 rounded-xl border overflow-hidden ${isActive ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm' : 'bg-white text-slate-700 border-slate-200'}">
                <button type="button" data-target-id="${t.id}" class="hf-target-btn px-3.5 py-2 text-xs sm:text-sm font-semibold">
                  ${t.nama}
                </button>
                <button type="button" data-hapus-target-id="${t.id}" data-hapus-target-nama="${t.nama}" class="hf-hapus-target-btn px-2 py-2 opacity-70 hover:opacity-100 transition" title="Hapus Target">
                  ×
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${students.length === 0 ? `
        <div class="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-sm">
          <div class="text-slate-500 text-sm font-medium mb-1">Belum ada data siswa di Kelas ${kelas}.</div>
          <p class="text-xs text-slate-400">Tambahkan siswa terlebih dahulu di menu <b>Data &amp; Nilai Siswa</b>.</p>
        </div>
      ` : !activeTarget ? `
        <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm shadow-sm">
          Belum ada target hafalan. Tambahkan di kolom atas.
        </div>
      ` : `
        <!-- Ringkasan Target Aktif -->
        <div class="grid grid-cols-3 gap-3">
          <div class="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
            <div class="text-xl font-bold text-emerald-700">${lancarCount}</div>
            <div class="text-[11px] font-semibold text-emerald-600">Lancar</div>
          </div>
          <div class="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
            <div class="text-xl font-bold text-amber-700">${ulangCount}</div>
            <div class="text-[11px] font-semibold text-amber-600">Ulang</div>
          </div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
            <div class="text-xl font-bold text-slate-700">${Math.max(0, students.length - lancarCount - ulangCount)}</div>
            <div class="text-[11px] font-semibold text-slate-500">Belum</div>
          </div>
        </div>

        <!-- Daftar Siswa -->
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
          ${students.map((s, idx) => {
            const rec = targetRecord[s.id] || { status: 'belum', catatan: '' };
            return `
              <div class="p-4 sm:px-5 space-y-2.5 hover:bg-slate-50/70 transition">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div class="font-semibold text-slate-900 text-sm truncate">${idx + 1}. ${s.nama}</div>
                  <div class="grid grid-cols-3 gap-1.5 w-full sm:w-auto shrink-0">
                    ${[
                      { code: 'belum', label: 'Belum', active: 'bg-slate-700 text-white border-slate-700' },
                      { code: 'ulang', label: 'Ulang', active: 'bg-amber-500 text-white border-amber-500' },
                      { code: 'lancar', label: 'Lancar', active: 'bg-emerald-600 text-white border-emerald-600' }
                    ].map((opt) => `
                      <button
                        type="button"
                        data-student="${s.id}"
                        data-status="${opt.code}"
                        class="hf-status-btn py-2 sm:py-1.5 sm:px-3.5 rounded-xl border text-xs font-bold transition active:scale-95 ${rec.status === opt.code ? opt.active : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}"
                      >
                        ${opt.label}
                      </button>
                    `).join('')}
                  </div>
                </div>
                <input
                  type="text"
                  data-note-student="${s.id}"
                  value="${rec.catatan || ''}"
                  placeholder="Catatan singkat (misal: ayat 1-3, nilai 85)"
                  class="hf-note-input w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:border-emerald-600 outline-none"
                />
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  // Submit tambah target
  const addForm = document.getElementById('tambahTargetHafalanForm');
  if (addForm) {
    addForm.onsubmit = (e) => {
      e.preventDefault();
      const input = document.getElementById('newTargetNama');
      const nama = input.value.trim();
      if (!nama) return;
      const list = getHafalanTargets(kelas);
      const newId = 'hf_' + Date.now();
      list.push({ id: newId, nama });
      saveHafalanTargets(kelas, list);
      activeTargetId = newId;
      renderHafalan(container);
      if (typeof showToast === 'function') showToast(`✓ Target "${nama}" ditambahkan`);
    };
  }

  // Event delegasi
  container.onclick = (e) => {
    const targetBtn = e.target.closest('.hf-target-btn');
    if (targetBtn) {
      activeTargetId = targetBtn.dataset.targetId;
      renderHafalan(container);
      return;
    }

    const hapusTargetBtn = e.target.closest('.hf-hapus-target-btn');
    if (hapusTargetBtn) {
      e.stopPropagation();
      const id = hapusTargetBtn.dataset.hapusTargetId;
      const nama = hapusTargetBtn.dataset.hapusTargetNama;
      showAnchoredPopover(hapusTargetBtn, {
        message: `Hapus target <b>"${nama}"</b>?`,
        confirmText: 'Hapus',
        onConfirm: () => {
          const updated = getHafalanTargets(kelas).filter((t) => t.id !== id);
          saveHafalanTargets(kelas, updated);
          renderHafalan(container);
          if (typeof showToast === 'function') showToast(`✓ Target "${nama}" dihapus`);
        }
      });
      return;
    }

    const statusBtn = e.target.closest('.hf-status-btn');
    if (statusBtn && activeTargetId) {
      const studentId = statusBtn.dataset.student;
      const status = statusBtn.dataset.status;
      const key = `kls${kelas}_${activeTargetId}`;
      const records = getHafalanRecords();
      records[key] = records[key] || {};
      records[key][studentId] = {
        ...(records[key][studentId] || {}),
        status
      };
      saveHafalanRecords(records);
      renderHafalan(container);
    }
  };

  // Simpan catatan otomatis
  container.oninput = (e) => {
    const noteInput = e.target.closest('.hf-note-input');
    if (noteInput && activeTargetId) {
      const studentId = noteInput.dataset.noteStudent;
      const key = `kls${kelas}_${activeTargetId}`;
      const records = getHafalanRecords();
      records[key] = records[key] || {};
      records[key][studentId] = {
        ...(records[key][studentId] || { status: 'belum' }),
        catatan: noteInput.value
      };
      saveHafalanRecords(records);
    }
  };
}