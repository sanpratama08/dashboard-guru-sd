// =========================================
// Modul Tarik Data / Backup & Restore (Mobile-First)
// SDIT NURUSSIROJ
// =========================================

const BACKUP_STORAGE_KEYS = [
  'sd_students_v1',
  'sd_grades_v1',
  'sd_mapel_v1',
  'sd_attendance_v1',
  'sd_schedule_v1',
  'sd_hafalan_targets_v1',
  'sd_hafalan_records_v1',
  'sd_tabungan_v1',
  'sd_profil_v1',
  'sd_custom_passwords_v1'
];

function getBackupSummary() {
  const safeParse = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  };

  const students = safeParse('sd_students_v1', []);
  const grades = safeParse('sd_grades_v1', []);
  const mapel = safeParse('sd_mapel_v1', []);
  const attendance = safeParse('sd_attendance_v1', {});
  const schedules = safeParse('sd_schedule_v1', {});
  const tabungan = safeParse('sd_tabungan_v1', []);

  return {
    totalSiswa: Array.isArray(students) ? students.length : 0,
    totalNilai: Array.isArray(grades) ? grades.length : 0,
    totalMapel: Array.isArray(mapel) ? mapel.length : 0,
    totalHariAbsen: Object.keys(attendance || {}).length,
    totalJadwal: Object.keys(schedules || {}).length,
    totalTabungan: Array.isArray(tabungan) ? tabungan.length : 0
  };
}

function buildBackupPayload() {
  const data = {};
  BACKUP_STORAGE_KEYS.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        data[key] = JSON.parse(raw);
      }
    } catch (e) {
      console.error('Gagal membaca key untuk backup:', key, e);
    }
  });

  const now = new Date();
  const tanggal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return {
    meta: {
      aplikasi: 'Dashboard Guru SDIT NURUSSIROJ',
      versi: '1.0',
      tanggalBackup: tanggal,
      waktuBackup: now.toISOString(),
      dibuatOleh: (typeof currentUser !== 'undefined' && currentUser?.nama) ? currentUser.nama : 'Wali Kelas',
      kelas: (typeof currentUser !== 'undefined' && currentUser?.kelas) ? currentUser.kelas : '-'
    },
    data
  };
}

function renderTarikData(container) {
  const summary = getBackupSummary();

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-5">
      <!-- Header -->
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Tarik Data / Arsip</h2>
        <p class="text-sm text-slate-500 mt-0.5">
          Backup seluruh data sekolah ke file JSON agar aman, atau pulihkan (impor) kembali kapan saja.
        </p>
      </div>

      <!-- Ringkasan Data Tersimpan -->
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalSiswa}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Siswa</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalMapel}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Mapel</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalNilai}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Catatan Nilai</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalHariAbsen}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Hari Absen</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalJadwal}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Jadwal Hari</div>
        </div>
        <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-center shadow-sm">
          <div class="text-xl font-bold text-slate-900">${summary.totalTabungan}</div>
          <div class="text-[11px] font-semibold text-slate-500 mt-0.5">Tx Tabungan</div>
        </div>
      </div>

      <!-- 2 Kartu Aksi: Backup & Impor -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Kartu Download Backup -->
        <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div class="space-y-2">
            <div class="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
            </div>
            <h3 class="text-base font-bold text-slate-900">Download Backup (.json)</h3>
            <p class="text-xs text-slate-500 leading-relaxed">
              Unduh seluruh data siswa, nilai, absensi, jadwal, hafalan, tabungan, dan profil guru ke dalam satu file cadangan di HP atau komputer Anda.
            </p>
          </div>

          <button
            type="button"
            id="btnDownloadBackup"
            class="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-sm font-semibold shadow-sm transition"
          >
            Download Backup Sekarang
          </button>
        </div>

        <!-- Kartu Impor / Pulihkan Data -->
        <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div class="space-y-2">
            <div class="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/></svg>
            </div>
            <h3 class="text-base font-bold text-slate-900">Impor / Pulihkan Data (.json)</h3>
            <p class="text-xs text-slate-500 leading-relaxed">
              Pilih file backup <b>.json</b> yang pernah diunduh untuk memulihkan data. Data lama di perangkat ini akan ditimpa dengan isi file backup.
            </p>
          </div>

          <div>
            <input type="file" id="importBackupInput" accept=".json,application/json" class="hidden" />
            <button
              type="button"
              id="btnTriggerImport"
              class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-sm font-semibold shadow-sm transition"
            >
              Pilih File Backup (.json)
            </button>
          </div>
        </div>
      </div>

      <!-- Catatan Keamanan -->
      <div class="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-4 text-xs text-emerald-900 space-y-1">
        <div class="font-bold">Tips Keamanan Data</div>
        <p class="text-emerald-800/90 leading-relaxed">
          Karena aplikasi berjalan secara lokal (offline) di browser, biasakan melakukan <b>Download Backup</b> minimal seminggu sekali atau setiap selesai mengisi nilai rapor agar data tetap aman jika browser dibersihkan.
        </p>
      </div>
    </div>
  `;

  // 1. Aksi Download Backup
  const btnDownload = document.getElementById('btnDownloadBackup');
  if (btnDownload) {
    btnDownload.onclick = () => {
      if (typeof showLogoLoader === 'function') {
        showLogoLoader('Menyiapkan file backup...');
      }

      setTimeout(() => {
        try {
          const payload = buildBackupPayload();
          const jsonStr = JSON.stringify(payload, null, 2);
          const blob = new Blob([jsonStr], { type: 'application/json' });
          const url = URL.createObjectURL(blob);

          const kelasLabel = (typeof currentUser !== 'undefined' && currentUser?.kelas) ? `kls${currentUser.kelas}` : 'semua';
          const filename = `backup_sdit_nurussiroj_${kelasLabel}_${payload.meta.tanggalBackup}.json`;

          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);

          if (typeof showToast === 'function') {
            showToast('✓ Backup berhasil diunduh', 'success');
          }
        } catch (err) {
          console.error('Gagal membuat backup:', err);
          if (typeof showToast === 'function') {
            showToast('Gagal membuat file backup', 'error');
          }
        } finally {
          if (typeof hideLogoLoader === 'function') {
            hideLogoLoader();
          }
        }
      }, 650);
    };
  }

  // 2. Aksi Trigger Input File Impor
  const btnTriggerImport = document.getElementById('btnTriggerImport');
  const importInput = document.getElementById('importBackupInput');

  if (btnTriggerImport && importInput) {
    btnTriggerImport.onclick = () => {
      importInput.value = '';
      importInput.click();
    };

    importInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        let parsed = null;
        try {
          parsed = JSON.parse(ev.target.result);
        } catch (err) {
          if (typeof showToast === 'function') showToast('File tidak valid (bukan format JSON)', 'error');
          return;
        }

        const sourceData = parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
          ? parsed.data
          : parsed;

        const validKeys = BACKUP_STORAGE_KEYS.filter((k) => sourceData && sourceData[k] !== undefined);
        if (validKeys.length === 0) {
          if (typeof showToast === 'function') showToast('Isi file backup tidak dikenali', 'error');
          return;
        }

        const jalankanImpor = () => {
          if (typeof showLogoLoader === 'function') {
            showLogoLoader('Mengimpor & memulihkan data...');
          }

          setTimeout(() => {
            try {
              validKeys.forEach((key) => {
                localStorage.setItem(key, JSON.stringify(sourceData[key]));
              });

              // Bersihkan cache modul di memori jika sedang aktif
              if (typeof attendanceCache !== 'undefined') attendanceCache = null;
              if (typeof tabunganCache !== 'undefined') tabunganCache = null;
              if (typeof hafalanTargetsCache !== 'undefined') hafalanTargetsCache = null;
              if (typeof hafalanRecordsCache !== 'undefined') hafalanRecordsCache = null;

              // Sinkronkan profil sidebar jika ikut terpulihkan
              if (typeof updateSidebarProfile === 'function') updateSidebarProfile();

              renderTarikData(container);

              if (typeof showToast === 'function') {
                showToast(`✓ Berhasil memulihkan ${validKeys.length} kelompok data`, 'success');
              }
            } catch (err) {
              console.error('Gagal mengimpor backup:', err);
              if (typeof showToast === 'function') {
                showToast('Gagal menyimpan data (penyimpanan penuh?)', 'error');
              }
            } finally {
              if (typeof hideLogoLoader === 'function') {
                hideLogoLoader();
              }
            }
          }, 700);
        };

        // Konfirmasi sebelum menimpa data lama
        if (typeof showConfirmModal === 'function') {
          showConfirmModal({
            title: 'Pulihkan Data dari Backup?',
            message: `Ditemukan <b>${validKeys.length} kelompok data</b> dari file <b>${file.name}</b>. Data saat ini akan diperbarui.`,
            confirmText: 'Ya, Pulihkan',
            danger: false,
            onConfirm: jalankanImpor
          });
        } else if (confirm(`Pulihkan ${validKeys.length} kelompok data dari "${file.name}"?`)) {
          jalankanImpor();
        }
      };

      reader.readAsText(file);
    };
  }
}