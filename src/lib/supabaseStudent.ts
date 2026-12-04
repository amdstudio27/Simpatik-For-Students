const SUPABASE_URL = 'https://kionzmyjgcjxbzuxacfp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_PwXclKB1-hZ6i03NEjBRmQ_JhCPSEbt';
const SESSION_KEY = 'simpatik_supabase_student_session';

export type StudentProfile = {
  id: string; name: string; className: string; nis: string; nisn: string; gender: string;
};
type Session = { access_token: string; refresh_token: string; expires_at: number; user: any };

async function authRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(SUPABASE_URL + path, {
    ...init,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || 'Autentikasi Supabase gagal.');
  return payload;
}

let refreshInFlight: Promise<Session> | null = null;

async function refreshStudentAuthSession(current: Session, studentId: string): Promise<Session> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const refreshed = await authRequest('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', body: JSON.stringify({ refresh_token: current.refresh_token }),
    });
    const user = await authRequest('/auth/v1/user', {
      headers: { Authorization: 'Bearer ' + refreshed.access_token },
    });
    if (user?.app_metadata?.peran !== 'siswa' || String(user?.app_metadata?.siswa_id) !== String(studentId)) {
      throw new Error('Sesi siswa tidak dapat diverifikasi.');
    }
    const next: Session = {
      ...refreshed, user,
      expires_at: Date.now() + Number(refreshed.expires_in || 3600) * 1000,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    return next;
  })();
  try { return await refreshInFlight; }
  finally { refreshInFlight = null; }
}

export async function loginStudent(nisn: string) {
  const response = await fetch(SUPABASE_URL + '/functions/v1/student-login', {
    method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ nisn }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.token_hash || !payload.student) throw new Error(payload.error || 'NISN tidak sesuai atau akun belum disetujui.');
  const sessionData = await authRequest('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'magiclink', token_hash: payload.token_hash }) });
  const verifiedUser = await authRequest('/auth/v1/user', { headers: { Authorization: 'Bearer ' + sessionData.access_token } });
  const session: Session = { ...sessionData, user: verifiedUser, expires_at: Date.now() + Number(sessionData.expires_in || 3600) * 1000 };
  if (!session.access_token || !session.refresh_token || session.user?.app_metadata?.peran !== 'siswa' || String(session.user?.app_metadata?.siswa_id) !== String(payload.student.id)) {
    throw new Error('Sesi siswa tidak dapat diverifikasi.');
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  const student: StudentProfile = {
    id: String(payload.student.id), name: String(payload.student.name), className: String(payload.student.className),
    nis: String(payload.student.nis || ''), nisn: String(payload.student.nisn || nisn), gender: String(payload.student.gender || ''),
  };
  localStorage.setItem('simpatik_student_identity', JSON.stringify(student));
  return { student, session };
}

export async function restoreStudentSession(): Promise<{student:StudentProfile;session:Session}|null> {
  const raw = localStorage.getItem(SESSION_KEY);
  const identityRaw = localStorage.getItem('simpatik_student_identity');
  if (!raw || !identityRaw) return null;
  try {
    let session = JSON.parse(raw) as Session;
    const student = JSON.parse(identityRaw) as StudentProfile;
    if (!student?.id || !student?.name || !student?.className) return null;
    if (!session.access_token || !session.refresh_token) return null;
    if (session.expires_at < Date.now() + 60000) {
      session = await refreshStudentAuthSession(session, student.id);
    } else {
      session.user = await authRequest('/auth/v1/user', { headers: { Authorization: 'Bearer ' + session.access_token } });
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    if (session.user?.app_metadata?.peran !== 'siswa' || String(session.user?.app_metadata?.siswa_id) !== String(student.id)) return null;
    return { student, session };
  } catch (error) {
    console.warn('Sesi siswa perlu login ulang:', error);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('simpatik_student_identity');
    return null;
  }
}

export function getStudentSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

export async function studentFunction<T = any>(name: string, body: Record<string, unknown>): Promise<T> {
  let session = getStudentSession();
  if (!session?.access_token) throw new Error('Sesi siswa berakhir. Silakan masuk kembali.');
  const send = async (accessToken: string) => {
    const response = await fetch(SUPABASE_URL + '/functions/v1/' + name, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    return { response, payload };
  };
  let result = await send(session.access_token);
  if (result.response.status === 401) {
    try {
      const identity = JSON.parse(localStorage.getItem('simpatik_student_identity') || 'null') as StudentProfile | null;
      if (!identity?.id) throw new Error('Identitas siswa tidak tersedia.');
      session = await refreshStudentAuthSession(session, identity.id);
      result = await send(session.access_token);
    } catch {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('simpatik_student_identity');
      throw new Error('Sesi siswa berakhir. Silakan masuk kembali.');
    }
  }
  if (!result.response.ok) throw new Error(result.payload.error || result.payload.message || 'Permintaan belum dapat diproses.');
  return result.payload as T;
}

export async function logoutStudent() {
  const session = getStudentSession();
  if (session?.access_token) {
    try { await authRequest('/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token } }); } catch { /* sesi lokal tetap dihapus */ }
  }
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem('simpatik_student_identity');
}


export type StudentBiodata = {
  id: string;
  nama: string;
  nis: string | null;
  nisn: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  jenis_kelamin: string | null;
  agama: string | null;
  status_dalam_keluarga: string | null;
  anak_ke: number | null;
  alamat: string | null;
  no_hp: string | null;
  asal_sekolah: string | null;
  tanggal_diterima: string | null;
  nama_ayah: string | null;
  nama_ibu: string | null;
  alamat_orang_tua: string | null;
  no_hp_wali: string | null;
  pekerjaan_ayah: string | null;
  pekerjaan_ibu: string | null;
  nama_wali: string | null;
  alamat_wali: string | null;
  pekerjaan_wali: string | null;
  kelas: { nama: string; tingkat: number } | null;
};

export async function getStudentBiodata() {
  return studentFunction<{ student: StudentBiodata }>('student-profile', { action: 'get' });
}

export async function saveStudentBiodata(biodata: Partial<StudentBiodata>) {
  return studentFunction<{ student: StudentBiodata }>('student-profile', { action: 'save', biodata });
}
