const STORAGE_KEYS = {
  TEACHERS: 'sd_teachers_v1',
  SESSION: 'sd_session_v1',
  STUDENTS: 'sd_students_v1',
  GRADES: 'sd_grades_v1',
  ATTENDANCE: 'sd_attendance_v1',
  SCHEDULE: 'sd_schedule_v1',
  MEMORIZATION: 'sd_memorization_v1',
  SAVINGS: 'sd_savings_v1'
};

// Inisialisasi 6 akun guru default jika belum ada
function initDefaultData() {
  if (!localStorage.getItem(STORAGE_KEYS.TEACHERS)) {
    const defaultTeachers = [
      {
        id: 'guru-1',
        kelas: 1,
        email: 'kelas1@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 1',
        nip: '199001012020011001',
        hp: '081234567801',
        alamat: 'Bandung Barat',
        foto: ''
      },
      {
        id: 'guru-2',
        kelas: 2,
        email: 'kelas2@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 2',
        nip: '199001012020011002',
        hp: '081234567802',
        alamat: 'Bandung Barat',
        foto: ''
      },
      {
        id: 'guru-3',
        kelas: 3,
        email: 'kelas3@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 3',
        nip: '199001012020011003',
        hp: '081234567803',
        alamat: 'Bandung Barat',
        foto: ''
      },
      {
        id: 'guru-4',
        kelas: 4,
        email: 'kelas4@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 4',
        nip: '199001012020011004',
        hp: '081234567804',
        alamat: 'Bandung Barat',
        foto: ''
      },
      {
        id: 'guru-5',
        kelas: 5,
        email: 'kelas5@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 5',
        nip: '199001012020011005',
        hp: '081234567805',
        alamat: 'Bandung Barat',
        foto: ''
      },
      {
        id: 'guru-6',
        kelas: 6,
        email: 'kelas6@sd.sch.id',
        password: '123',
        nama: 'Wali Kelas 6',
        nip: '199001012020011006',
        hp: '081234567806',
        alamat: 'Bandung Barat',
        foto: ''
      }
    ];
    localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(defaultTeachers));
  }

  // Inisialisasi penyimpanan data lain jika kosong
  ['STUDENTS', 'GRADES', 'ATTENDANCE', 'SCHEDULE', 'MEMORIZATION', 'SAVINGS'].forEach((key) => {
    if (!localStorage.getItem(STORAGE_KEYS[key])) {
      localStorage.setItem(STORAGE_KEYS[key], JSON.stringify([]));
    }
  });
}

function getData(key) {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS[key])) || [];
  } catch (e) {
    console.error('Gagal membaca data:', key, e);
    return [];
  }
}

function setData(key, value) {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
    return true;
  } catch (e) {
    alert('Penyimpanan browser penuh! Silakan hapus foto berukuran besar atau lakukan backup JSON.');
    return false;
  }
}

initDefaultData();