import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const columns = 'id,nama,nis,nisn,tempat_lahir,tanggal_lahir,jenis_kelamin,agama,status_dalam_keluarga,anak_ke,alamat,no_hp,asal_sekolah,tanggal_diterima,nama_ayah,nama_ibu,alamat_orang_tua,no_hp_wali,pekerjaan_ayah,pekerjaan_ibu,nama_wali,alamat_wali,pekerjaan_wali,kelas:kelas(nama,tingkat)';
const editable = new Set([
  'tempat_lahir', 'tanggal_lahir', 'jenis_kelamin', 'agama', 'status_dalam_keluarga', 'anak_ke', 'alamat', 'no_hp',
  'asal_sekolah', 'tanggal_diterima', 'nama_ayah', 'nama_ibu', 'alamat_orang_tua',
  'no_hp_wali', 'pekerjaan_ayah', 'pekerjaan_ibu', 'nama_wali', 'alamat_wali', 'pekerjaan_wali',
]);
const textFields = new Set([
  'tempat_lahir', 'agama', 'status_dalam_keluarga', 'alamat', 'no_hp', 'asal_sekolah', 'nama_ayah', 'nama_ibu',
  'alamat_orang_tua', 'no_hp_wali', 'pekerjaan_ayah', 'pekerjaan_ibu', 'nama_wali', 'alamat_wali', 'pekerjaan_wali',
]);

function validateDate(value: unknown): string | null {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Tanggal harus menggunakan format yang benar.');
  const parsed = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('Tanggal tidak valid.');
  return value;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!url || !serviceKey || !jwt) return json({ error: 'Sesi siswa tidak tersedia.' }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  const user = authData.user;
  const studentId = Number(user?.app_metadata?.siswa_id);
  if (authError || !user || user.app_metadata?.peran !== 'siswa' || !Number.isSafeInteger(studentId) || studentId <= 0) {
    return json({ error: 'Akses hanya untuk akun siswa yang terverifikasi.' }, 403);
  }

  let body: { action?: unknown; biodata?: unknown } | null;
  try { body = await req.json(); } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Permintaan tidak valid.' }, 400);
  const action = String(body.action || '');
  const readStudent = async () => {
    const { data, error } = await admin.from('siswa').select(columns).eq('id', studentId).eq('status', 'disetujui').maybeSingle();
    if (error || !data) return { data: null, error };
    return { data, error: null };
  };

  if (action === 'get') {
    const result = await readStudent();
    if (!result.data) return json({ error: 'Data biodata siswa tidak ditemukan atau belum disetujui.' }, 404);
    return json({ student: result.data });
  }

  if (action !== 'save') return json({ error: 'Aksi biodata tidak dikenal.' }, 400);
  if (!body.biodata || typeof body.biodata !== 'object' || Array.isArray(body.biodata)) {
    return json({ error: 'Data biodata tidak valid.' }, 400);
  }

  const input = body.biodata as Record<string, unknown>;
  const unknown = Object.keys(input).filter(key => !editable.has(key));
  if (unknown.length) return json({ error: 'Ada kolom yang tidak diizinkan untuk diubah.' }, 400);
  const patch: Record<string, unknown> = {};
  try {
    for (const [key, raw] of Object.entries(input)) {
      if (key === 'jenis_kelamin') {
        if (raw !== null && raw !== '' && raw !== 'L' && raw !== 'P') throw new Error('Jenis kelamin tidak valid.');
        patch[key] = raw || null;
      } else if (key === 'anak_ke') {
        if (raw === null || raw === '') patch[key] = null;
        else {
          const parsed = Number(raw);
          if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) throw new Error('Isian anak ke harus berupa angka yang benar.');
          patch[key] = parsed;
        }
      } else if (key === 'tanggal_diterima' || key === 'tanggal_lahir') {
        patch[key] = validateDate(raw);
      } else if (textFields.has(key)) {
        if (raw !== null && typeof raw !== 'string') throw new Error('Format biodata tidak valid.');
        const normalized = typeof raw === 'string' ? raw.trim() : '';
        if (normalized.length > 1000) throw new Error('Teks biodata terlalu panjang.');
        patch[key] = normalized || null;
      }
    }
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Data biodata tidak valid.' }, 400);
  }
  if (!Object.keys(patch).length) return json({ error: 'Tidak ada perubahan biodata untuk disimpan.' }, 400);

  const { data: updated, error: updateError } = await admin.from('siswa')
    .update(patch)
    .eq('id', studentId)
    .eq('status', 'disetujui')
    .select(columns)
    .single();
  if (updateError || !updated) {
    console.error('Pembaruan biodata siswa gagal:', updateError?.message);
    return json({ error: 'Biodata belum berhasil disimpan. Silakan coba kembali.' }, 500);
  }
  return json({ student: updated, success: true });
});
