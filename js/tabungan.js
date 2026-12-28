// =========================================
// Modul Tabungan Siswa (Mobile-First)
// =========================================

let tabunganTab = 'saldo'; // 'saldo' | 'riwayat'
let selectedTabunganSiswaId = null;
let tabunganCache = null;

function getTabunganStorage() {
  if (tabunganCache) return tabunganCache;
  try {
    const raw = localStorage.getItem('sd_tabungan_v1');
    tabunganCache = raw ? JSON.parse(raw) : [];
  } catch (e) {
    tabunganCache = [];
  }
  return tabunganCache;
}

function saveTabunganStorage(list) {
  tabunganCache = list;
  try {
    localStorage.setItem('sd_tabungan_v1', JSON.stringify(list));
  } catch (e) {
    console.error('Gagal menyimpan tabungan:', e);
    if (typeof showToast === 'function') showToast('Gagal menyimpan tabungan', 'error');
  }
}

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function getSaldoSiswa(transactions, studentId) {
  return transactions
    .filter((t) => t.studentId === studentId)
    .reduce((acc, t) => acc + (t.tipe === 'setor' ? Number(t.nominal) : -Number(t.nominal)), 0);
}

function renderTabungan(container) {
  const kelas = Number(currentUser.kelas);
  const students = getData('STUDENTS')
    .filter((s) => Number(s.kelas) === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

  const allTx = getTabunganStorage().filter((t) => Number(t.kelas) === kelas);
  const totalSetor = allTx.filter((t) => t.tipe === 'setor').reduce((a, b) => a + Number(b.nominal), 0);
  const totalTarik = allTx.filter((t) => t.tipe === 'tarik').reduce((a, b) => a + Number(b.nominal), 0);
  const totalSaldo = totalSetor - totalTarik;

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-5">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Tabungan Siswa</h2>
          <p class="text-sm text-slate-500 mt-0.5">Kelas ${kelas} • Catat setor &amp; tarik tabungan langsung dari HP.</p>
        </div>

        <div class="inline-flex bg-white border border-slate-200 p-1 rounded-xl gap-1 w-full sm:w-auto shadow-sm">
          <button
            type="button"
            data-tab-btn="saldo"
            class="tabungan-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${tabunganTab === 'saldo' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Saldo &amp; Transaksi
          </button>
          <button
            type="button"
            data-tab-btn="riwayat"
            class="tabungan-tab-btn flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${tabunganTab === 'riwayat' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}"
          >
            Riwayat (${allTx.length})
          </button>
        </div>
      </div>

      <!-- Ringkasan Saldo Kelas -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-emerald-700 text-white rounded-xl p-4 shadow-sm">
          <div class="text-xs font-medium text-emerald-100">Total Saldo Kelas</div>
          <div class="text-xl sm:text-2xl font-bold mt-1">${formatRupiah(totalSaldo)}</div>
        </div>
        <div class="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
          <div class="text-xs font-semibold text-emerald-700">Total Setoran</div>
          <div class="text-lg sm:text-xl font-bold text-emerald-800 mt-1">${formatRupiah(totalSetor)}</div>
        </div>
        <div class="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <div class="text-xs font-semibold text-amber-700">Total Penarikan</div>
          <div class="text-lg sm:text-xl font-bold text-amber-800 mt-1">${formatRupiah(totalTarik)}</div>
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
      ` : tabunganTab === 'saldo' ? renderTabunganSaldo(students, allTx) : renderTabunganRiwayat(students, allTx)}
    </div>
  `;

  // Event delegasi untuk seluruh aksi tabungan
  container.onclick = (e) => {
    const tabBtn = e.target.closest('.tabungan-tab-btn');
    if (tabBtn) {
      tabunganTab = tabBtn.dataset.tabBtn;
      selectedTabunganSiswaId = null;
      renderTabungan(container);
      return;
    }

    const openTxBtn = e.target.closest('.open-tx-btn');
    if (openTxBtn) {
      const id = openTxBtn.dataset.id;
      selectedTabunganSiswaId = selectedTabunganSiswaId === id ? null : id;
      renderTabungan(container);
      return;
    }

    const quickNominalBtn = e.target.closest('.quick-nominal-btn');
    if (quickNominalBtn) {
      const input = document.getElementById('txNominalInput');
      if (input) input.value = quickNominalBtn.dataset.nominal;
      return;
    }

    const hapusTxBtn = e.target.closest('.hapus-tx-btn');
    if (hapusTxBtn) {
      e.stopPropagation();
      const txId = hapusTxBtn.dataset.txId;
      showAnchoredPopover(hapusTxBtn, {
        message: 'Hapus catatan transaksi ini?',
        confirmText: 'Hapus',
        onConfirm: () => {
          const updated = getTabunganStorage().filter((t) => t.id !== txId);
          saveTabunganStorage(updated);
          renderTabungan(container);
          if (typeof showToast === 'function') showToast('✓ Transaksi dihapus');
        }
      });
    }
  };

  // Submit form Setor / Tarik
  const txForm = document.getElementById('tabunganTxForm');
  if (txForm) {
    txForm.onsubmit = (e) => {
      e.preventDefault();
      const studentId = txForm.dataset.studentId;
      const tipe = document.getElementById('txTipeInput').value;
      const nominal = Number(document.getElementById('txNominalInput').value);
      const tanggal = document.getElementById('txTanggalInput').value;
      const catatan = document.getElementById('txCatatanInput').value.trim();

      if (!nominal || nominal <= 0) {
        if (typeof showToast === 'function') showToast('Masukkan nominal yang valid', 'error');
        return;
      }

      const list = getTabunganStorage();
      const saldoSaatIni = getSaldoSiswa(list.filter((t) => Number(t.kelas) === kelas), studentId);
      if (tipe === 'tarik' && nominal > saldoSaatIni) {
        if (typeof showToast === 'function') showToast('Saldo siswa tidak mencukupi', 'error');
        return;
      }

      list.unshift({
        id: 'tb_' + Date.now(),
        kelas,
        studentId,
        tipe,
        nominal,
        tanggal,
        catatan
      });
      saveTabunganStorage(list);
      selectedTabunganSiswaId = null;
      renderTabungan(container);
      if (typeof showToast === 'function') {
        showToast(tipe === 'setor' ? `✓ Setoran ${formatRupiah(nominal)} tersimpan` : `✓ Penarikan ${formatRupiah(nominal)} tersimpan`);
      }
    };
  }
}

function renderTabunganSaldo(students, allTx) {
 const now = new Date();
const today = typeof getLocalDateString === 'function'
  ? getLocalDateString(now)
  : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
      ${students.map((s, idx) => {
        const saldo = getSaldoSiswa(allTx, s.id);
        const isOpen = selectedTabunganSiswaId === s.id;
        return `
          <div class="p-4 sm:px-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="font-semibold text-slate-900 text-sm truncate">${idx + 1}. ${s.nama}</div>
                <div class="text-xs font-bold ${saldo > 0 ? 'text-emerald-700' : 'text-slate-400'} mt-0.5">
                  Saldo: ${formatRupiah(saldo)}
                </div>
              </div>
              <button
                type="button"
                data-id="${s.id}"
                class="open-tx-btn w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold transition ${isOpen ? 'bg-slate-200 text-slate-700' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'}"
              >
                ${isOpen ? 'Tutup Form' : '+ Setor / Tarik'}
              </button>
            </div>

            ${isOpen ? `
              <form id="tabunganTxForm" data-student-id="${s.id}" class="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Jenis Transaksi</label>
                    <select id="txTipeInput" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium outline-none focus:border-emerald-600">
                      <option value="setor">Setor (+)</option>
                      <option value="tarik">Tarik (-)</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Nominal (Rp)</label>
                    <input type="number" id="txNominalInput" required min="100" step="100" placeholder="Contoh: 10000" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-emerald-600" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Tanggal</label>
                    <input type="date" id="txTanggalInput" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-emerald-600" />
                  </div>
                </div>

                <!-- Tombol Nominal Cepat (Nyaman di HP) -->
                <div class="flex flex-wrap gap-1.5">
                  ${[2000, 5000, 10000, 20000, 50000].map((n) => `
                    <button type="button" data-nominal="${n}" class="quick-nominal-btn px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-500 text-[11px] font-semibold text-slate-700 transition">
                      ${formatRupiah(n)}
                    </button>
                  `).join('')}
                </div>

                <div class="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                  <input type="text" id="txCatatanInput" placeholder="Catatan opsional (misal: uang saku)" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-emerald-600" />
                  <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition shrink-0">
                    Simpan Transaksi
                  </button>
                </div>
              </form>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderTabunganRiwayat(students, allTx) {
  const nameMap = {};
  students.forEach((s) => { nameMap[s.id] = s.nama; });

  if (allTx.length === 0) {
    return `
      <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400 text-sm shadow-sm">
        Belum ada riwayat transaksi tabungan.
      </div>
    `;
  }

  return `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
      ${allTx.map((t) => {
        const isSetor = t.tipe === 'setor';
        return `
          <div class="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition">
            <div class="min-w-0">
              <div class="font-semibold text-slate-900 text-sm truncate">${nameMap[t.studentId] || 'Siswa'}</div>
              <div class="text-[11px] text-slate-400 mt-0.5">${t.tanggal}${t.catatan ? ' • ' + t.catatan : ''}</div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="px-2.5 py-1 rounded-xl text-xs font-bold ${isSetor ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">
                ${isSetor ? '+' : '-'}${formatRupiah(t.nominal)}
              </span>
              <button
                type="button"
                data-tx-id="${t.id}"
                class="hapus-tx-btn p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                title="Hapus Transaksi"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}