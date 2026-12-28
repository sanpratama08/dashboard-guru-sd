// =========================================
// Modul Autentikasi Wali Kelas
// SDIT NURUSSIROJ
// =========================================

// Daftar Akun Wali Kelas Default (otomatis dari config.js)
const DEFAULT_ACCOUNTS = (window.APP_CONFIG && Array.isArray(window.APP_CONFIG.defaultAccounts))
  ? window.APP_CONFIG.defaultAccounts
  : [
      { kelas: 1, nama: 'Wali Kelas 1', email: 'kelas1@gmail.com', password: 'Pass1' },
      { kelas: 2, nama: 'Wali Kelas 2', email: 'kelas2@gmail.com', password: 'Pass2' },
      { kelas: 3, nama: 'Wali Kelas 3', email: 'kelas3@gmail.com', password: 'Pass3' },
      { kelas: 4, nama: 'Wali Kelas 4', email: 'kelas4@gmail.com', password: 'Pass4' },
      { kelas: 5, nama: 'Wali Kelas 5', email: 'kelas5@gmail.com', password: 'Pass5' },
      { kelas: 6, nama: 'Wali Kelas 6', email: 'kelas6@gmail.com', password: 'Pass6' }
    ];

const CUSTOM_PASS_KEY = 'sd_custom_passwords_v1';

function getCustomPasswords() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_PASS_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function getEffectivePassword(account) {
  const custom = getCustomPasswords();
  return custom[account.email.toLowerCase()] || account.password;
}

function loginUser(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const account = DEFAULT_ACCOUNTS.find((a) => a.email.toLowerCase() === cleanEmail);
  if (!account) {
    return { ok: false, message: 'Email tidak terdaftar.' };
  }

  const validPass = getEffectivePassword(account);
  if (password !== validPass) {
    return { ok: false, message: 'Password salah.' };
  }

  // Ambil nama & foto profil tersimpan jika sudah pernah diubah guru
  let savedProfile = null;
  try {
    const allProfiles = JSON.parse(localStorage.getItem('sd_profil_v1')) || {};
    savedProfile = allProfiles[`kls${account.kelas}`] || null;
  } catch (e) {
    savedProfile = null;
  }

  const sessionUser = {
    kelas: account.kelas,
    nama: savedProfile?.nama || account.nama,
    email: account.email,
    foto: savedProfile?.foto || ''
  };
  localStorage.setItem('sd_current_user', JSON.stringify(sessionUser));
  return { ok: true, user: sessionUser };
}

function changeUserPassword(email, oldPassword, newPassword) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const account = DEFAULT_ACCOUNTS.find((a) => a.email.toLowerCase() === cleanEmail);
  if (!account) {
    return { ok: false, message: 'Akun tidak ditemukan.' };
  }

  const validPass = getEffectivePassword(account);
  if (oldPassword !== validPass) {
    return { ok: false, message: 'Password lama tidak sesuai.' };
  }

  if (!newPassword || newPassword.length < 6) {
    return { ok: false, message: 'Password baru minimal 6 karakter.' };
  }

  const custom = getCustomPasswords();
  custom[cleanEmail] = newPassword;
  localStorage.setItem(CUSTOM_PASS_KEY, JSON.stringify(custom));
  return { ok: true, message: 'Password berhasil diperbarui!' };
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('sd_current_user'));
  } catch (e) {
    return null;
  }
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

function logoutUser() {
  localStorage.removeItem('sd_current_user');
  window.location.href = 'login.html';
}