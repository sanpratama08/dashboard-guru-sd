// =========================================
// Modul Absensi Siswa (Mobile-First)
// =========================================

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

let absensiTab = 'harian'; // 'harian' | 'rekap'
let absensiDate = getLocalDateString(); // YYYY-MM-DD (waktu lokal)
let absensiMonth = absensiDate.slice(0, 7); // YYYY-MM
let attendanceCache = null;

const STATUS_ABSEN = {
  H: { label: 'Hadir', bg: 'bg-emerald-600 text-white border-emerald-600', soft: 'bg-emerald-50 text-emerald-700' },
  S: { label: 'Sakit', bg: 'bg-amber-500 text-white border-amber-500', soft: 'bg-amber-50 text-amber-700' },
  I: { label: 'Izin', bg: 'bg-sky-600 text-white border-sky-600', soft: 'bg-sky-50 text-sky-700' },
  A: { label: 'Alpa', bg: 'bg-red-600 text-white border-red-600', soft: 'bg-red-50 text-red-700' }
};

function getAttendanceStorage() {
  if (attendanceCache) return attendanceCache;
  try {
    const raw = localStorage.getItem('sd_attendance_v1');
    attendanceCache = raw ? JSON.parse(raw) : {};
  } catch (e) {
    attendanceCache = {};
  }
  return attendanceCache;
}

function saveAttendanceStorage(obj) {
  attendanceCache = obj;
  try {
    localStorage.setItem('sd_attendance_v1', JSON.stringify(obj));
  } catch (e) {
    console.error('Gagal menyimpan absensi:', e);
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan absensi ke browser', 'error');
    }
  }
}

function getAttendanceKey(kelas, date) {
  return `kls${kelas}_${date}`;
}

function renderAbsensi(container) {
  const kelas = Number(currentUser.kelas);
  const students = getData('STUDENTS')
    .filter((s) => Number(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

  const allAtt = getAttendanceStorage();
  const dayKey = getAttendanceKey(kelas, absensiDate);
  const dayRecord = allAtt[dayKey] || {};

  // Hitung ringkasan harian
  const counts = { H: 0, S: 0, I: 0, A: 0, kosong: 0 };
  students.forEach((s) => {
    const st = dayRecord[s.id];
    if (st && counts[st] !== undefined) counts[st]++;
    else counts.kosong++;
  });

  container.innerHTML = `
    <div class="max-w-6xl mx-auto space-y-5">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Absensi Siswa</h2>
          <p class="text-sm text-slate-500 mt-0.5">Kelas ${kelas} • Rekap kehadiran harian &amp; bulanan.</p>
        </div>

        <!-- Tab Harian / Rekap -->
        <div class="inline-flex bg-white border border-slate-200 p-1 rounded-xl gap-1 w-full sm:w-auto shadow-sm">
          <button
            type="button"
            data-absen-tab="harian"
            class="absen-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${absensiTab === 'harian' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Input Harian
          </button>
          <button
            type="button"
            data-absen-tab="rekap"
            class="absen-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${absensiTab === 'rekap' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Rekap Bulanan
          </button>
        </div>
      </div>

      ${students.length === 0 ? `
        <div class="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-sm">
          <div class="text-slate-500 text-sm font-medium mb-1">Belum ada data siswa di Kelas ${kelas}.</div>
          <p class="text-xs text-slate-400 mb-4">Tambahkan siswa terlebih dahulu di menu <b>Data &amp; Nilai Siswa</b>.</p>
          <button type="button" onclick="navigateTo('nilai')" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition">
            Buka Data &amp; Nilai Siswa →
          </button>
        </div>
      ` : absensiTab === 'harian' ? renderAbsensiHarian(students, dayRecord, counts) : renderAbsensiRekap(students, allAtt, kelas)}
    </div>
  `;

  // Event delegasi (aman & tidak akan error null saat render ulang)
  container.onclick = (e) => {
    // 1. Ganti Tab Harian / Rekap
    const tabBtn = e.target.closest('.absen-tab-btn');
    if (tabBtn) {
      absensiTab = tabBtn.dataset.absenTab;
      renderAbsensi(container);
      return;
    }

    if (students.length === 0) return;

    // 2. Tombol Hadirkan Semua
    if (e.target.closest('#hadirSemuaBtn')) {
      const att = getAttendanceStorage();
      att[dayKey] = att[dayKey] || {};
      students.forEach((s) => {
        att[dayKey][s.id] = 'H';
      });
      saveAttendanceStorage(att);
      renderAbsensi(container);
      if (typeof showToast === 'function') showToast('✓ Semua siswa ditandai Hadir');
      return;
    }

    // 3. Klik Status H / S / I / A
    const statusBtn = e.target.closest('.status-tap-btn');
    if (statusBtn) {
      const studentId = statusBtn.dataset.student;
      const status = statusBtn.dataset.status;
      if (!studentId || !status) return;

      const att = getAttendanceStorage();
      att[dayKey] = att[dayKey] || {};

      // Klik ulang status yang sama untuk membatalkan
      if (att[dayKey][studentId] === status) {
        delete att[dayKey][studentId];
      } else {
        att[dayKey][studentId] = status;
      }
      saveAttendanceStorage(att);
      renderAbsensi(container);
    }
  };

  // Event ganti tanggal (harian)
  const dateInput = document.getElementById('absensiDateInput');
  if (dateInput) {
    dateInput.onchange = (e) => {
      absensiDate = e.target.value;
      renderAbsensi(container);
    };
  }

  // Event ganti bulan (rekap)
  const monthInput = document.getElementById('absensiMonthInput');
  if (monthInput) {
    monthInput.onchange = (e) => {
      absensiMonth = e.target.value;
      renderAbsensi(container);
    };
  }
}

function renderAbsensiHarian(students, dayRecord, counts) {
  return `
    <!-- Kontrol Tanggal & Aksi Cepat -->
    <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 w-full sm:w-auto">
        <label for="absensiDateInput" class="text-xs font-semibold text-slate-500 whitespace-nowrap">Tanggal:</label>
        <input
          type="date"
          id="absensiDateInput"
          value="${absensiDate}"
          class="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
        />
      </div>

      <button
        type="button"
        id="hadirSemuaBtn"
        class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
      >
        ✓ Hadirkan Semua
      </button>
    </div>

    <!-- Ringkasan Harian -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div class="bg-emerald-50 border border-emerald-100 rounded-xl p-3.5 text-center">
        <div class="text-2xl font-bold text-emerald-700">${counts.H}</div>
        <div class="text-[11px] font-semibold text-emerald-600 mt-0.5">Hadir (H)</div>
      </div>
      <div class="bg-amber-50 border border-amber-100 rounded-xl p-3.5 text-center">
        <div class="text-2xl font-bold text-amber-700">${counts.S}</div>
        <div class="text-[11px] font-semibold text-amber-600 mt-0.5">Sakit (S)</div>
      </div>
      <div class="bg-sky-50 border border-sky-100 rounded-xl p-3.5 text-center">
        <div class="text-2xl font-bold text-sky-700">${counts.I}</div>
        <div class="text-[11px] font-semibold text-sky-600 mt-0.5">Izin (I)</div>
      </div>
      <div class="bg-red-50 border border-red-100 rounded-xl p-3.5 text-center">
        <div class="text-2xl font-bold text-red-700">${counts.A}</div>
        <div class="text-[11px] font-semibold text-red-600 mt-0.5">Alpa (A)</div>
      </div>
    </div>

    <!-- Daftar Siswa (Nyaman Disentuh di HP) -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
      ${students.map((s, idx) => {
        const currentSt = dayRecord[s.id] || '';
        return `
          <div class="p-3.5 sm:px-5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition">
            <div class="min-w-0">
              <div class="font-semibold text-slate-900 text-sm truncate">${idx + 1}. ${s.nama}</div>
              <div class="text-[11px] text-slate-400">${s.nisn || 'NISN belum diisi'}</div>
            </div>

            <div class="grid grid-cols-4 gap-2 w-full sm:w-auto shrink-0">
              ${['H', 'S', 'I', 'A'].map((code) => {
                const isActive = currentSt === code;
                const activeClass = STATUS_ABSEN[code].bg;
                const inactiveClass = 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100';
                return `
                  <button
                    type="button"
                    data-student="${s.id}"
                    data-status="${code}"
                    class="status-tap-btn py-2.5 sm:py-2 sm:px-3.5 rounded-xl border text-xs font-bold transition active:scale-95 ${isActive ? activeClass : inactiveClass}"
                  >
                    ${code}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderAbsensiRekap(students, allAtt, kelas) {
  const prefix = `kls${kelas}_${absensiMonth}`;
  const matchingKeys = Object.keys(allAtt).filter((k) => k.startsWith(prefix));

  return `
    <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 w-full sm:w-auto">
        <label for="absensiMonthInput" class="text-xs font-semibold text-slate-500 whitespace-nowrap">Pilih Bulan:</label>
        <input
          type="month"
          id="absensiMonthInput"
          value="${absensiMonth}"
          class="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 focus:border-emerald-600 outline-none"
        />
      </div>
      <div class="text-xs text-slate-500">
        Total hari tercatat: <b class="text-slate-900">${matchingKeys.length} hari</b>
      </div>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600">
              <th class="px-4 py-3 font-semibold sticky left-0 bg-slate-50 z-10 min-w-[170px]">Nama Siswa</th>
              <th class="px-3 py-3 font-semibold text-center text-emerald-700">Hadir</th>
              <th class="px-3 py-3 font-semibold text-center text-amber-700">Sakit</th>
              <th class="px-3 py-3 font-semibold text-center text-sky-700">Izin</th>
              <th class="px-3 py-3 font-semibold text-center text-red-700">Alpa</th>
              <th class="px-3 py-3 font-semibold text-center bg-emerald-50/50 text-emerald-700">% Hadir</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${students.map((s) => {
              let H = 0, S = 0, I = 0, A = 0;
              matchingKeys.forEach((key) => {
                const st = allAtt[key]?.[s.id];
                if (st === 'H') H++;
                else if (st === 'S') S++;
                else if (st === 'I') I++;
                else if (st === 'A') A++;
              });
              const total = H + S + I + A;
              const pct = total > 0 ? Math.round((H / total) * 100) : null;
              return `
                <tr class="hover:bg-slate-50/70 transition">
                  <td class="px-4 py-3 sticky left-0 bg-white z-10 border-r border-slate-100">
                    <div class="font-semibold text-slate-900">${s.nama}</div>
                  </td>
                  <td class="px-3 py-3 text-center font-semibold text-emerald-700">${H}</td>
                  <td class="px-3 py-3 text-center font-semibold text-amber-700">${S}</td>
                  <td class="px-3 py-3 text-center font-semibold text-sky-700">${I}</td>
                  <td class="px-3 py-3 text-center font-semibold text-red-700">${A}</td>
                  <td class="px-3 py-3 text-center font-bold text-emerald-700 bg-emerald-50/30">${pct !== null ? pct + '%' : '-'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}