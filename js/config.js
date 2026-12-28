// =========================================
// Konfigurasi Pusat Sekolah (White-Label)
// Edit file ini jika ingin mengganti identitas sekolah
// =========================================

window.APP_CONFIG = {
  // Identitas Sekolah
  schoolName: 'SDIT NURUSSIROJ',
  appTitle: 'Dashboard Wali Kelas',
  appShortName: 'SDIT Nurussiroj',
  logoPath: 'logo.jpg',

  // Pengaturan Akademik Default
  defaultKKTP: 75,
  maxBab: 10,

  // Daftar Mapel Awal (hanya dipakai jika belum ada data mapel tersimpan)
  defaultMapel: [
    { id: 'mapel_1', nama: 'PAI & BP' },
    { id: 'mapel_2', nama: 'Pendidikan Pancasila' },
    { id: 'mapel_3', nama: 'Bahasa Indonesia' },
    { id: 'mapel_4', nama: 'Matematika' }
  ],

  // Target Hafalan Awal (kosongkan [] jika sekolah umum tidak memakai hafalan)
  defaultHafalan: [
    { id: 'hf_1', nama: 'QS. Al-Fatihah' },
    { id: 'hf_2', nama: 'QS. An-Nas' },
    { id: 'hf_3', nama: 'QS. Al-Falaq' },
    { id: 'hf_4', nama: 'QS. Al-Ikhlas' }
  ],

  // Daftar Akun Wali Kelas Default
  defaultAccounts: [
    { kelas: 1, nama: 'Wali Kelas 1', email: 'kelas1@gmail.com', password: 'Pass1' },
    { kelas: 2, nama: 'Wali Kelas 2', email: 'kelas2@gmail.com', password: 'Pass2' },
    { kelas: 3, nama: 'Wali Kelas 3', email: 'kelas3@gmail.com', password: 'Pass3' },
    { kelas: 4, nama: 'Wali Kelas 4', email: 'kelas4@gmail.com', password: 'Pass4' },
    { kelas: 5, nama: 'Wali Kelas 5', email: 'kelas5@gmail.com', password: 'Pass5' },
    { kelas: 6, nama: 'Wali Kelas 6', email: 'kelas6@gmail.com', password: 'Pass6' }
  ],

  // Pengingat versi backup
  backupVersion: '1.0'
};