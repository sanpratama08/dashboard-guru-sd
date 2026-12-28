// =========================================
// Modul Profil Guru & Keamanan Akun (Mobile-First)
// =========================================

const PROFIL_STORAGE_KEY = 'sd_profil_v1';
let cropperInstance = null;

function getAllProfiles() {
  try {
    return JSON.parse(localStorage.getItem(PROFIL_STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveAllProfiles(obj) {
  localStorage.setItem(PROFIL_STORAGE_KEY, JSON.stringify(obj));
}

function getCurrentProfile() {
  const all = getAllProfiles();
  const key = `kls${currentUser.kelas}`;
  return all[key] || {
    nama: currentUser.nama || `Wali Kelas ${currentUser.kelas}`,
    nip: '',
    nuptk: '',
    email: currentUser.email || '',
    telepon: '',
    alamat: '',
    foto: ''
  };
}

function saveCurrentProfile(data) {
  const all = getAllProfiles();
  const key = `kls${currentUser.kelas}`;
  all[key] = data;
  saveAllProfiles(all);

  // Sinkronkan nama & foto ke session currentUser dan sidebar
  currentUser.nama = data.nama;
  currentUser.foto = data.foto || '';
  localStorage.setItem('sd_current_user', JSON.stringify(currentUser));

  if (typeof updateSidebarProfile === 'function') {
    updateSidebarProfile();
  }
}

function renderProfil(container) {
  const profil = getCurrentProfile();
  const fotoHtml = profil.foto
    ? `<img src="${profil.foto}" alt="Foto Profil" class="w-full h-full object-cover" />`
    : `<span class="text-3xl font-bold text-emerald-700">${(profil.nama || 'G').charAt(0).toUpperCase()}</span>`;

  container.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-5">
      <!-- Header -->
      <div>
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Profil Guru</h2>
        <p class="text-sm text-slate-500 mt-0.5">Wali Kelas ${currentUser.kelas} • Kelola biodata, foto profil, dan keamanan akun.</p>
      </div>

      <!-- Kartu Foto & Identitas Utama -->
      <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5">
        <div class="relative shrink-0">
          <div id="profilAvatarPreview" class="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-emerald-50 border-2 border-emerald-100 overflow-hidden flex items-center justify-center shadow-inner">
            ${fotoHtml}
          </div>
          <label
            for="uploadFotoInput"
            class="mt-2.5 block text-center px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer shadow-sm transition"
          >
            Ubah Foto
          </label>
          <input type="file" id="uploadFotoInput" accept="image/*" class="hidden" />
        </div>

        <div class="text-center sm:text-left min-w-0 flex-1">
          <div class="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-2">
            Wali Kelas ${currentUser.kelas}
          </div>
          <h3 class="text-lg sm:text-xl font-bold text-slate-900 truncate">${profil.nama}</h3>
          <p class="text-xs text-slate-500 mt-0.5 truncate">${profil.email || currentUser.email || '-'}</p>
          ${profil.foto ? `
            <button type="button" id="hapusFotoBtn" class="mt-3 text-xs font-semibold text-red-500 hover:text-red-700 hover:underline">
              Hapus Foto Profil
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Form Biodata Lengkap -->
      <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h3 class="text-base font-bold text-slate-900">Biodata Guru</h3>
          <p class="text-xs text-slate-500 mt-0.5">Perbarui informasi pribadi Anda. Data tersimpan otomatis di perangkat ini.</p>
        </div>

        <form id="profilBiodataForm" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label for="pfNama" class="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap &amp; Gelar</label>
            <input
              type="text"
              id="pfNama"
              required
              value="${profil.nama}"
              placeholder="Contoh: Sandi Ali Pratama, S.Pd."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label for="pfNip" class="block text-xs font-semibold text-slate-600 mb-1">NIP (Opsional)</label>
            <input
              type="text"
              id="pfNip"
              value="${profil.nip || ''}"
              placeholder="Masukkan NIP"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label for="pfNuptk" class="block text-xs font-semibold text-slate-600 mb-1">NUPTK (Opsional)</label>
            <input
              type="text"
              id="pfNuptk"
              value="${profil.nuptk || ''}"
              placeholder="Masukkan NUPTK"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label for="pfEmail" class="block text-xs font-semibold text-slate-600 mb-1">Email Akun</label>
            <input
              type="email"
              id="pfEmail"
              readonly
              value="${currentUser.email || profil.email || ''}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm outline-none cursor-not-allowed"
            />
          </div>

          <div>
            <label for="pfTelepon" class="block text-xs font-semibold text-slate-600 mb-1">No. HP / WhatsApp</label>
            <input
              type="tel"
              id="pfTelepon"
              value="${profil.telepon || ''}"
              placeholder="Contoh: 081234567890"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div class="sm:col-span-2">
            <label for="pfAlamat" class="block text-xs font-semibold text-slate-600 mb-1">Alamat Rumah</label>
            <textarea
              id="pfAlamat"
              rows="2"
              placeholder="Masukkan alamat lengkap"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            >${profil.alamat || ''}</textarea>
          </div>

          <div class="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              class="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition"
            >
              Simpan Biodata
            </button>
          </div>
        </form>
      </div>

      <!-- Kartu Ubah Password -->
      <div class="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h3 class="text-base font-bold text-slate-900">Keamanan Akun</h3>
          <p class="text-xs text-slate-500 mt-0.5">Ubah password login untuk akun <b>${currentUser.email || 'Kelas ' + currentUser.kelas}</b>.</p>
        </div>

        <form id="ubahPasswordForm" class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label for="oldPassInput" class="block text-xs font-semibold text-slate-600 mb-1">Password Lama</label>
            <input
              type="password"
              id="oldPassInput"
              required
              placeholder="Masukkan password lama"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <label for="newPassInput" class="block text-xs font-semibold text-slate-600 mb-1">Password Baru</label>
            <input
              type="password"
              id="newPassInput"
              required
              minlength="6"
              placeholder="Minimal 6 karakter"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <div>
            <button
              type="submit"
              class="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition"
            >
              Simpan Password
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Crop Foto 1:1 -->
    <div id="cropModal" class="hidden fixed inset-0 z-[90] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 class="font-bold text-slate-900 text-sm">Potong Foto Profil (1:1)</h3>
          <button type="button" id="closeCropModalBtn" class="text-slate-400 hover:text-slate-700 text-lg font-bold px-2">×</button>
        </div>
        <div class="p-4 bg-slate-100 flex items-center justify-center max-h-[60vh] overflow-hidden">
          <img id="cropImageTarget" src="" alt="Crop Preview" class="max-w-full max-h-[52vh] block" />
        </div>
        <div class="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button type="button" id="cancelCropBtn" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition">
            Batal
          </button>
          <button type="button" id="saveCropBtn" class="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition">
            Simpan Foto
          </button>
        </div>
      </div>
    </div>
  `;

  // 1. Simpan Biodata
  document.getElementById('profilBiodataForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const updated = {
      ...getCurrentProfile(),
      nama: document.getElementById('pfNama').value.trim(),
      nip: document.getElementById('pfNip').value.trim(),
      nuptk: document.getElementById('pfNuptk').value.trim(),
      email: currentUser.email || profil.email || '',
      telepon: document.getElementById('pfTelepon').value.trim(),
      alamat: document.getElementById('pfAlamat').value.trim()
    };
    saveCurrentProfile(updated);
    renderProfil(container);
    if (typeof showToast === 'function') showToast('✓ Biodata berhasil disimpan');
  });

  // 2. Upload & Crop Foto (Cropper.js)
  const fileInput = document.getElementById('uploadFotoInput');
  const cropModal = document.getElementById('cropModal');
  const cropImageTarget = document.getElementById('cropImageTarget');

  function closeCropModal() {
    cropModal.classList.add('hidden');
    if (cropperInstance) {
      cropperInstance.destroy();
      cropperInstance = null;
    }
    fileInput.value = '';
  }

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;

      // Jika Cropper.js belum dimuat di index.html, simpan langsung tanpa crop
      if (typeof Cropper === 'undefined') {
        const updated = { ...getCurrentProfile(), foto: dataUrl };
        saveCurrentProfile(updated);
        renderProfil(container);
        if (typeof showToast === 'function') showToast('✓ Foto profil diperbarui');
        return;
      }

      cropImageTarget.src = dataUrl;
      cropModal.classList.remove('hidden');

      if (cropperInstance) cropperInstance.destroy();
      cropperInstance = new Cropper(cropImageTarget, {
        aspectRatio: 1,
        viewMode: 1,
        autoCropArea: 0.9
      });
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('closeCropModalBtn').addEventListener('click', closeCropModal);
  document.getElementById('cancelCropBtn').addEventListener('click', closeCropModal);

  document.getElementById('saveCropBtn').addEventListener('click', () => {
    if (!cropperInstance) return;
    const canvas = cropperInstance.getCroppedCanvas({ width: 320, height: 320 });
    const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const updated = { ...getCurrentProfile(), foto: croppedDataUrl };
    saveCurrentProfile(updated);
    closeCropModal();
    renderProfil(container);
    if (typeof showToast === 'function') showToast('✓ Foto profil berhasil disimpan');
  });

  // 3. Hapus Foto (Anchored Popover)
  const hapusFotoBtn = document.getElementById('hapusFotoBtn');
  if (hapusFotoBtn) {
    hapusFotoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof showAnchoredPopover === 'function') {
        showAnchoredPopover(hapusFotoBtn, {
          message: 'Hapus foto profil?',
          confirmText: 'Hapus',
          onConfirm: () => {
            saveCurrentProfile({ ...getCurrentProfile(), foto: '' });
            renderProfil(container);
            if (typeof showToast === 'function') showToast('✓ Foto profil dihapus');
          }
        });
      }
    });
  }

  // 4. Ubah Password
  const passForm = document.getElementById('ubahPasswordForm');
  if (passForm) {
    passForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const oldPass = document.getElementById('oldPassInput').value;
      const newPass = document.getElementById('newPassInput').value;

      if (typeof changeUserPassword !== 'function') {
        if (typeof showToast === 'function') showToast('Fungsi ubah password belum tersedia di auth.js', 'error');
        return;
      }

      const res = changeUserPassword(currentUser.email, oldPass, newPass);
      if (res.ok) {
        passForm.reset();
        if (typeof showToast === 'function') showToast('✓ ' + res.message, 'success');
      } else {
        if (typeof showToast === 'function') showToast(res.message, 'error');
      }
    });
  }
}