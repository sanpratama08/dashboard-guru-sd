// Cek login terlebih dahulu
const currentUser = requireAuth();

// Helper membuat avatar default inisial jika guru belum upload foto
function getAvatarSrc(user) {
  if (user.foto) return user.foto;
  const initials = encodeURIComponent(user.nama || 'G');
  return `https://ui-avatars.com/api/?name=${initials}&background=0f2e24&color=fff&bold=true`;
}

// Update profil mini di sidebar
function updateSidebarProfile() {
  const nameEl = document.getElementById('sidebarTeacherName');
  const classEl = document.getElementById('sidebarTeacherClass');
  const avatarEl = document.getElementById('sidebarAvatar');

  if (nameEl) nameEl.textContent = currentUser.nama || `Wali Kelas ${currentUser.kelas}`;
  if (classEl) classEl.textContent = `Wali Kelas ${currentUser.kelas}`;
  if (avatarEl) avatarEl.src = getAvatarSrc(currentUser);
}

// Judul halaman
const PAGE_TITLES = {
  beranda: 'Beranda',
  profil: 'Profil Guru',
  nilai: 'Data & Nilai Siswa',
  absensi: 'Absensi Siswa',
  jadwal: 'Jadwal Pelajaran',
  hafalan: 'Hafalan & Ujian Bab',
  tabungan: 'Tabungan Siswa',
  statistik: 'Statistik Pencapaian',
  'tarik-data': 'Tarik Data / Arsip'
};

let berandaClockTimer = null;

function navigateTo(page) {
  const container = document.getElementById('mainContent');
  if (!container) return;

  // Bersihkan event delegasi dari modul sebelumnya
  container.onclick = null;
  container.oninput = null;

  if (page !== 'beranda' && berandaClockTimer) {
    clearInterval(berandaClockTimer);
    berandaClockTimer = null;
  }

  // Status aktif menu sidebar (hijau emerald + garis kiri emas)
  document.querySelectorAll('[data-page]').forEach((btn) => {
    const isActive = btn.dataset.page === page;
    btn.classList.toggle('active', isActive);
    btn.classList.toggle('bg-emerald-900', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('font-semibold', isActive);
    btn.classList.toggle('border-l-2', isActive);
    btn.classList.toggle('border-amber-400', isActive);
    btn.classList.toggle('text-emerald-100/80', !isActive);
    btn.classList.toggle('hover:bg-emerald-900/50', !isActive);
    btn.classList.toggle('hover:text-white', !isActive);
  });

  const mobileTitle = document.getElementById('mobilePageTitle');
  if (mobileTitle) {
    mobileTitle.textContent = PAGE_TITLES[page] || 'Beranda';
  }

  if (typeof closeMobileSidebar === 'function') {
    closeMobileSidebar();
  }

  if (page === 'beranda') {
    renderBeranda(container);
  } else if (page === 'profil') {
    renderProfil(container);
  } else if (page === 'nilai') {
    renderNilai(container);
  } else if (page === 'absensi') {
    renderAbsensi(container);
  } else if (page === 'jadwal') {
    renderJadwal(container);
  } else if (page === 'hafalan') {
    renderHafalan(container);
  } else if (page === 'tabungan') {
    renderTabungan(container);
  } else if (page === 'statistik') {
    renderStatistik(container);
  } else if (page === 'tarik-data') {
    renderTarikData(container);
  } else {
    renderPlaceholder(container, page);
  }

  container.classList.remove('animate-page-in');
  void container.offsetWidth; // trigger reflow agar animasi jalan ulang
  container.classList.add('animate-page-in');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderBeranda(container) {
  const kelas = Number(currentUser.kelas);
  const students = getData('STUDENTS').filter((s) => Number(s.kelas) === kelas);

  // Waktu lokal (WIB)
  const now = new Date();
  const todayKeyDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const tanggalIndo = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  const jamAwal = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).replace(/:/g, '.') + ' WIB';

  // 1. Absensi Hari Ini
  let allAtt = {};
  try {
    allAtt = typeof getAttendanceStorage === 'function'
      ? getAttendanceStorage()
      : JSON.parse(localStorage.getItem('sd_attendance_v1')) || {};
  } catch (e) { allAtt = {}; }
  const dayRecord = allAtt[`kls${kelas}_${todayKeyDate}`] || {};

  let hadir = 0, sakit = 0, izin = 0, alpa = 0;
  students.forEach((s) => {
    const st = dayRecord[s.id];
    if (st === 'H') hadir++;
    else if (st === 'S') sakit++;
    else if (st === 'I') izin++;
    else if (st === 'A') alpa++;
  });
  const tercatat = hadir + sakit + izin + alpa;
  const belumAbsen = Math.max(0, students.length - tercatat);

  // 2. Tabungan Kelas
  let allTx = [];
  try {
    allTx = typeof getTabunganStorage === 'function'
      ? getTabunganStorage()
      : JSON.parse(localStorage.getItem('sd_tabungan_v1')) || [];
  } catch (e) { allTx = []; }
  const txKelas = allTx.filter((t) => Number(t.kelas) === kelas);
  const totalSaldo = txKelas.reduce(
    (acc, t) => acc + (t.tipe === 'setor' ? Number(t.nominal) : -Number(t.nominal)),
    0
  );
  const formatRp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

  // 3. Hafalan Lancar
  let hfTargets = [];
  let hfRecords = {};
  try {
    const rawTargets = JSON.parse(localStorage.getItem('sd_hafalan_targets_v1')) || {};
    hfTargets = Array.isArray(rawTargets[`kls${kelas}`]) ? rawTargets[`kls${kelas}`] : [];
    hfRecords = JSON.parse(localStorage.getItem('sd_hafalan_records_v1')) || {};
  } catch (e) { hfTargets = []; hfRecords = {}; }

  let totalLancar = 0;
  const totalKemungkinanHf = students.length * hfTargets.length;
  hfTargets.forEach((t) => {
    const rec = hfRecords[`kls${kelas}_${t.id}`] || {};
    students.forEach((s) => {
      if (rec[s.id]?.status === 'lancar') totalLancar++;
    });
  });
  const pctHafalan = totalKemungkinanHf > 0 ? Math.round((totalLancar / totalKemungkinanHf) * 100) : null;

  // 4. Kelengkapan NISN
  const belumNisn = students.filter((s) => !s.nisn || !String(s.nisn).trim()).length;

  // 5. Jadwal Hari Ini
  const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][now.getDay()];
  let allSchedules = {};
  try {
    allSchedules = JSON.parse(localStorage.getItem('sd_schedule_v1')) || {};
  } catch (e) { allSchedules = {}; }
  const jadwalHariIni = (allSchedules[`kls${kelas}_${namaHari}`] || []).sort((a, b) =>
    a.jamMulai.localeCompare(b.jamMulai)
  );

  container.innerHTML = `
    <div class="max-w-6xl mx-auto space-y-5">
      <!-- Header Ringkas -->
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Ringkasan Kelas ${kelas}</h1>
         <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
            ${currentUser.nama || `Wali Kelas ${kelas}`} &bull; ${(window.APP_CONFIG && window.APP_CONFIG.schoolName) || 'SDIT NURUSSIROJ'}
          </p>
        </div>
        <div class="text-xs font-mono text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg self-start sm:self-auto">
          ${tanggalIndo} &bull; <span id="berandaLiveClock" class="font-semibold text-slate-900">${jamAwal}</span>
        </div>
      </div>

      <!-- KPI Strip 4 Kolom Ringkas -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
  <!-- Total Siswa -->
  <div class="stat-card bg-white border border-slate-200 border-t-4 border-t-emerald-700 rounded-xl p-5">
    <div class="flex items-center justify-between mb-2">
      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Siswa</div>
      <span class="w-2.5 h-2.5 rounded-full bg-emerald-700/80"></span>
    </div>
    <div id="statTotalSiswa" class="text-2xl font-extrabold text-slate-900">0</div>
    <div id="statSubSiswa" class="text-xs text-slate-400 mt-1">Terdaftar di Kelas 1</div>
  </div>

  <!-- Hadir Hari Ini -->
  <div class="stat-card bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-xl p-5">
    <div class="flex items-center justify-between mb-2">
      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hadir Hari Ini</div>
      <span class="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
    </div>
    <div id="statHadir" class="text-2xl font-extrabold text-emerald-600">-</div>
    <div id="statSubAbsen" class="text-xs text-slate-400 mt-1">S: 0 • I: 0 • A: 0</div>
  </div>

  <!-- Saldo Tabungan -->
  <div class="stat-card bg-white border border-slate-200 border-t-4 border-t-amber-500 rounded-xl p-5">
    <div class="flex items-center justify-between mb-2">
      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Saldo Tabungan</div>
      <span class="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
    </div>
    <div id="statSaldo" class="text-2xl font-extrabold text-slate-900">Rp 0</div>
    <div id="statSubTabungan" class="text-xs text-slate-400 mt-1">0 transaksi tercatat</div>
  </div>

  <!-- Hafalan Lancar -->
  <div class="stat-card bg-white border border-slate-200 border-t-4 border-t-teal-600 rounded-xl p-5">
    <div class="flex items-center justify-between mb-2">
      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hafalan Lancar</div>
      <span class="w-2.5 h-2.5 rounded-full bg-teal-600/80"></span>
    </div>
    <div id="statHafalan" class="text-2xl font-extrabold text-slate-900">-</div>
    <div id="statSubHafalan" class="text-xs text-slate-400 mt-1">4 target aktif</div>
  </div>
</div>

      <!-- Tata Letak Bawah 2 Kolom Asimetris -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Kolom Kiri: Jadwal Hari Ini -->
        <div class="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
            <h2 class="text-sm font-bold text-slate-800">Jadwal Hari ${namaHari}</h2>
            <button type="button" onclick="navigateTo('jadwal')" class="text-xs font-semibold text-emerald-700 hover:underline">
              Kelola Jadwal &rarr;
            </button>
          </div>
          ${jadwalHariIni.length === 0 ? `
            <div class="p-8 text-center text-xs text-slate-400 flex-1 flex items-center justify-center">
              Tidak ada jadwal pelajaran tercatat untuk hari ${namaHari}.
            </div>
          ` : `
            <div class="divide-y divide-slate-100">
              ${jadwalHariIni.map((item) => `
                <div class="px-4 py-3 flex items-center gap-3">
                  <span class="px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200/70 text-emerald-800 font-mono text-[11px] font-semibold shrink-0">
                    ${item.jamMulai} – ${item.jamSelesai}
                  </span>
                  <span class="text-sm font-medium text-slate-900 truncate">${item.mapel}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Kolom Kanan: Status Kelengkapan & Akses Cepat -->
        <div class="space-y-4">
          <div class="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <h2 class="text-sm font-bold text-slate-800">Status Data Hari Ini</h2>
            </div>
            <div class="divide-y divide-slate-100 text-xs">
              <div class="px-4 py-2.5 flex items-center justify-between">
                <span class="text-slate-600">Belum diabsen</span>
                <span class="font-bold ${belumAbsen > 0 ? 'text-amber-600' : 'text-emerald-700'}">${belumAbsen} siswa</span>
              </div>
              <div class="px-4 py-2.5 flex items-center justify-between">
                <span class="text-slate-600">NISN belum diisi</span>
                <span class="font-bold ${belumNisn > 0 ? 'text-amber-600' : 'text-emerald-700'}">${belumNisn} siswa</span>
              </div>
              <div class="px-4 py-2.5 flex items-center justify-between">
                <span class="text-slate-600">Target hafalan</span>
                <span class="font-bold text-slate-800">${hfTargets.length} target</span>
              </div>
            </div>
          </div>

          <div class="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div class="px-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Akses Cepat</div>
            <button type="button" onclick="navigateTo('absensi')" class="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.99] text-xs font-semibold text-slate-700 flex items-center justify-between transition duration-150">
              <span>Input Absensi Harian</span>
              <span class="text-slate-400">&rarr;</span>
            </button>
            <button type="button" onclick="navigateTo('tabungan')" class="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.99] text-xs font-semibold text-slate-700 flex items-center justify-between transition duration-150">
              <span>Catat Tabungan Siswa</span>
              <span class="text-slate-400">&rarr;</span>
            </button>
            <button type="button" onclick="navigateTo('nilai')" class="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.99] text-xs font-semibold text-slate-700 flex items-center justify-between transition duration-150">
              <span>Kelola Data &amp; Nilai</span>
              <span class="text-slate-400">&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  if (berandaClockTimer) clearInterval(berandaClockTimer);
  berandaClockTimer = setInterval(() => {
    const clockEl = document.getElementById('berandaLiveClock');
    if (!clockEl) {
      clearInterval(berandaClockTimer);
      berandaClockTimer = null;
      return;
    }
    const d = new Date();
    clockEl.textContent = d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).replace(/:/g, '.') + ' WIB';
  }, 1000);
}

// Placeholder cadangan
function renderPlaceholder(container, page) {
  container.innerHTML = `
    <div class="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 p-8 text-center">
      <h2 class="text-lg font-bold text-slate-900 mb-1">Modul ${PAGE_TITLES[page] || page}</h2>
      <p class="text-xs text-slate-500">Halaman ini sedang disiapkan.</p>
    </div>
  `;
}

// Event listener navigasi
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => navigateTo(btn.dataset.page));
});

const profileBtn = document.getElementById('sidebarProfileBtn');
if (profileBtn) {
  profileBtn.addEventListener('click', () => navigateTo('profil'));
}

const logoutBtn = document.getElementById('btnLogout');
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    showConfirmModal({
      title: 'Keluar dari Dashboard?',
      message: 'Pastikan perubahan data Anda sudah tersimpan. Anda dapat login kembali kapan saja.',
      confirmText: 'Ya, Keluar',
      danger: true,
      onConfirm: () => logoutUser()
    });
  });
}

// Kontrol Sidebar Mobile (Hamburger)
const sidebarEl = document.getElementById('sidebar');
const sidebarOverlayEl = document.getElementById('sidebarOverlay');
const openSidebarBtn = document.getElementById('openSidebarBtn');
const closeSidebarBtn = document.getElementById('closeSidebarBtn');

function openMobileSidebar() {
  if (sidebarEl) sidebarEl.classList.remove('-translate-x-full');
  if (sidebarOverlayEl) sidebarOverlayEl.classList.remove('hidden');
}

function closeMobileSidebar() {
  if (sidebarEl) sidebarEl.classList.add('-translate-x-full');
  if (sidebarOverlayEl) sidebarOverlayEl.classList.add('hidden');
}

if (openSidebarBtn) openSidebarBtn.addEventListener('click', openMobileSidebar);
if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeMobileSidebar);
if (sidebarOverlayEl) sidebarOverlayEl.addEventListener('click', closeMobileSidebar);

// Inisialisasi awal
updateSidebarProfile();
navigateTo('beranda');