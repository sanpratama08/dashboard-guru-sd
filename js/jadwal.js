// =========================================
// Modul Jadwal Pelajaran (Mobile-First)
// =========================================

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
let activeHari = 'Senin';

function getScheduleStorage() {
  try {
    const raw = localStorage.getItem('sd_schedule_v1');
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveScheduleStorage(obj) {
  localStorage.setItem('sd_schedule_v1', JSON.stringify(obj));
}

function renderJadwal(container) {
  const kelas = Number(currentUser.kelas);
  const allSchedules = getScheduleStorage();
  const key = `kls${kelas}_${activeHari}`;
  const items = (allSchedules[key] || []).sort((a, b) => a.jamMulai.localeCompare(b.jamMulai));

  container.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-5">
      <!-- Header -->
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Jadwal Pelajaran</h2>
        <p class="text-sm text-slate-500 mt-0.5">Kelas ${kelas} • Atur jadwal harian agar mudah dicek dari HP.</p>
      </div>

      <!-- Tab Hari (Horizontal Scroll di HP) -->
      <div class="flex gap-2 overflow-x-auto pb-1">
        ${HARI_LIST.map((hari) => `
          <button
            type="button"
            data-hari="${hari}"
            class="hari-tab-btn shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${activeHari === hari ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}"
          >
            ${hari}
          </button>
        `).join('')}
      </div>

      <!-- Form Tambah Jadwal -->
      <div class="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <h3 class="text-sm font-bold text-slate-900 mb-3">Tambah Jadwal Hari ${activeHari}</h3>
        <form id="tambahJadwalForm" class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div class="sm:col-span-3">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Jam Mulai</label>
            <input type="time" id="jMulai" required value="07:30" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600" />
          </div>
          <div class="sm:col-span-3">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Jam Selesai</label>
            <input type="time" id="jSelesai" required value="08:40" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600" />
          </div>
          <div class="sm:col-span-4">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Mata Pelajaran / Kegiatan</label>
            <input type="text" id="jMapel" required placeholder="Misal: Matematika, Tahfidz" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600" />
          </div>
          <div class="sm:col-span-2">
            <button type="submit" class="w-full py-2.5 sm:py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition">
              + Tambah
            </button>
          </div>
        </form>
      </div>

      <!-- Daftar Jadwal Hari Ini -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span class="font-bold text-slate-800 text-sm">Jadwal Hari ${activeHari}</span>
          <span class="text-xs font-medium text-slate-500">${items.length} sesi</span>
        </div>

        ${items.length === 0 ? `
          <div class="p-8 text-center text-slate-400 text-sm">
            Belum ada jadwal untuk hari <b>${activeHari}</b>. Silakan tambahkan di form atas.
          </div>
        ` : `
          <div class="divide-y divide-slate-100">
            ${items.map((item) => `
              <div class="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-mono text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0">
                    ${item.jamMulai} – ${item.jamSelesai}
                  </div>
                  <div class="font-semibold text-slate-900 text-sm truncate">${item.mapel}</div>
                </div>
                <button
                  type="button"
                  data-id="${item.id}"
                  data-mapel="${item.mapel}"
                  class="hapus-jadwal-btn p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 transition shrink-0"
                  title="Hapus Jadwal"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                </button>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;

  // Ganti tab hari
  document.querySelectorAll('.hari-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeHari = btn.dataset.hari;
      renderJadwal(container);
    });
  });

  // Tambah jadwal
  document.getElementById('tambahJadwalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const jamMulai = document.getElementById('jMulai').value;
    const jamSelesai = document.getElementById('jSelesai').value;
    const mapel = document.getElementById('jMapel').value.trim();
    if (!mapel) return;

    const schedules = getScheduleStorage();
    schedules[key] = schedules[key] || [];
    schedules[key].push({
      id: 'jdw_' + Date.now(),
      jamMulai,
      jamSelesai,
      mapel
    });
    saveScheduleStorage(schedules);
    renderJadwal(container);
    showToast(`✓ Jadwal ${mapel} ditambahkan`);
  });

  // Hapus jadwal (menggunakan Anchored Popover)
  document.querySelectorAll('.hapus-jadwal-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const mapel = btn.dataset.mapel;
      showAnchoredPopover(btn, {
        message: `Hapus jadwal <b>"${mapel}"</b>?`,
        confirmText: 'Hapus',
        onConfirm: () => {
          const schedules = getScheduleStorage();
          schedules[key] = (schedules[key] || []).filter((item) => item.id !== id);
          saveScheduleStorage(schedules);
          renderJadwal(container);
          showToast(`✓ Jadwal "${mapel}" dihapus`);
        }
      });
    });
  });
}