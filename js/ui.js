// =========================================
// UI Helper: Toast, Confirm Modal & Anchored Popover
// =========================================

let uiToastTimer = null;
let activePopoverEl = null;

/**
 * 1. Toast Notification (pojok kanan bawah)
 * type: 'success' | 'info' | 'error'
 */
function showToast(message, type = 'success', duration = 1800) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'fixed bottom-5 right-5 z-[70] px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl transition-all duration-200 pointer-events-none opacity-0 translate-y-2';
    document.body.appendChild(toast);
  }

  const colors = {
    success: 'bg-slate-900 text-white border border-slate-700',
    info: 'bg-emerald-700 text-white',
    error: 'bg-red-600 text-white'
  };

  toast.className = `fixed bottom-5 right-5 z-[70] px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl transition-all duration-200 pointer-events-none ${colors[type] || colors.success}`;
  toast.textContent = message;

  // Tampilkan
  requestAnimationFrame(() => {
    toast.classList.remove('opacity-0', 'translate-y-2');
    toast.classList.add('opacity-100', 'translate-y-0');
  });

  clearTimeout(uiToastTimer);
  uiToastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-2');
  }, duration);
}

/**
 * 2. Custom Confirm Modal (tengah layar — untuk Log Out / aksi penting)
 */
function showConfirmModal({
  title = 'Konfirmasi',
  message = 'Apakah Anda yakin ingin melanjutkan?',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  danger = false,
  onConfirm = () => {}
}) {
  // Hapus modal lama jika masih ada
  const existing = document.getElementById('globalConfirmModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'globalConfirmModal';
  modal.className = 'fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 fade-in';
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-200">
      <div class="p-6 text-center">
        <div class="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center ${danger ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}">
          ${danger
            ? `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/></svg>`
            : `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"/></svg>`}
        </div>
        <h3 class="text-base font-bold text-slate-900">${title}</h3>
        <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${message}</p>
      </div>
      <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center gap-2.5">
        <button id="modalCancelBtn" class="flex-1 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition">
          ${cancelText}
        </button>
        <button id="modalConfirmBtn" class="flex-1 py-2.5 rounded-xl text-white text-xs font-semibold shadow-sm transition ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-70000hover:bg-blue-700'}">
          ${confirmText}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const closeModal = () => modal.remove();
  modal.querySelector('#modalCancelBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  modal.querySelector('#modalConfirmBtn').addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

/**
 * 3. Anchored Popover (muncul tepat di dekat tombol — untuk hapus data di tabel)
 */
function closeAnchoredPopover() {
  if (activePopoverEl) {
    activePopoverEl.remove();
    activePopoverEl = null;
  }
}

function showAnchoredPopover(anchorEl, {
  message = 'Hapus data ini?',
  confirmText = 'Hapus',
  cancelText = 'Batal',
  onConfirm = () => {}
}) {
  closeAnchoredPopover();

  const popover = document.createElement('div');
  popover.id = 'globalAnchoredPopover';
  popover.className = 'fixed z-[75] w-52 bg-white rounded-xl border border-slate-200 shadow-2xl p-3 fade-in';
  popover.innerHTML = `
    <p class="text-xs font-medium text-slate-700 mb-2.5 leading-snug">${message}</p>
    <div class="flex items-center justify-end gap-1.5">
      <button type="button" id="popCancelBtn" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold transition">
        ${cancelText}
      </button>
      <button type="button" id="popConfirmBtn" class="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition">
        ${confirmText}
      </button>
    </div>
  `;

  document.body.appendChild(popover);
  activePopoverEl = popover;

  // Hitung posisi agar selalu pas di layar (tidak terpotong di tepi kanan/bawah)
  const rect = anchorEl.getBoundingClientRect();
  const popRect = popover.getBoundingClientRect();

  let top = rect.bottom + 8;
  let left = rect.right - popRect.width;

  if (left < 12) left = 12;
  if (left + popRect.width > window.innerWidth - 12) {
    left = window.innerWidth - popRect.width - 12;
  }
  if (top + popRect.height > window.innerHeight - 12) {
    top = rect.top - popRect.height - 8;
  }

  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;

  popover.querySelector('#popCancelBtn').addEventListener('click', closeAnchoredPopover);
  popover.querySelector('#popConfirmBtn').addEventListener('click', () => {
    closeAnchoredPopover();
    onConfirm();
  });

  // Tutup otomatis jika klik di luar popover
  setTimeout(() => {
    const handleOutside = (e) => {
      if (activePopoverEl && !activePopoverEl.contains(e.target) && !anchorEl.contains(e.target)) {
        closeAnchoredPopover();
        document.removeEventListener('click', handleOutside);
      }
    };
    document.addEventListener('click', handleOutside);
  }, 0);
}

function showLogoLoader(pesan = 'Memproses data...') {
  let loader = document.getElementById('globalLogoLoader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'globalLogoLoader';
    loader.className = 'fixed inset-0 z-[100] bg-[#0f2e24]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-4 transition-opacity';
    loader.innerHTML = `
      <div class="relative flex items-center justify-center w-24 h-24">
        <div class="absolute inset-0 rounded-full border-4 border-emerald-800/70 border-t-amber-400 border-r-emerald-400 animate-spin"></div>
        <img src="logo.jpg" alt="Logo SDIT NURUSSIROJ" class="w-16 h-16 rounded-full object-cover bg-white p-0.5 shadow-lg" onerror="this.style.display='none'" />
      </div>
      <div class="text-center">
        <div id="globalLogoLoaderText" class="text-sm font-bold text-white tracking-wide"></div>
        <div class="text-[11px] text-emerald-200/80 mt-0.5">SDIT NURUSSIROJ</div>
      </div>
    `;
    document.body.appendChild(loader);
  }
  document.getElementById('globalLogoLoaderText').textContent = pesan;
  loader.classList.remove('hidden');
}

function hideLogoLoader() {
  const loader = document.getElementById('globalLogoLoader');
  if (loader) loader.classList.add('hidden');
}