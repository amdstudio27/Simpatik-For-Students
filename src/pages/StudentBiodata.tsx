import React, { useEffect, useState } from 'react';
import { CheckCircle2, LoaderCircle, Save, UserRound } from 'lucide-react';
import { getStudentBiodata, saveStudentBiodata, type StudentBiodata as StudentBiodataRecord, type StudentProfile } from '../lib/supabaseStudent';

type Props = { student: StudentProfile };
type EditableKey =
  | 'tempat_lahir' | 'tanggal_lahir' | 'jenis_kelamin' | 'agama' | 'status_dalam_keluarga' | 'anak_ke' | 'alamat' | 'no_hp'
  | 'asal_sekolah' | 'tanggal_diterima' | 'nama_ayah' | 'nama_ibu' | 'alamat_orang_tua'
  | 'no_hp_wali' | 'pekerjaan_ayah' | 'pekerjaan_ibu' | 'nama_wali' | 'alamat_wali' | 'pekerjaan_wali';

const identityFields: { key: EditableKey; label: string; type: 'date' | 'text' }[] = [
  { key: 'tempat_lahir', label: 'Tempat Lahir', type: 'text' },
  { key: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
];

const fields: { key: EditableKey; label: string; type?: 'date' | 'number' | 'select' | 'textarea' }[] = [
  { key: 'jenis_kelamin', label: '4. Jenis Kelamin', type: 'select' },
  { key: 'agama', label: '5. Agama' },
  { key: 'status_dalam_keluarga', label: '6. Status dalam Keluarga' },
  { key: 'anak_ke', label: '7. Anak ke', type: 'number' },
  { key: 'alamat', label: '8. Alamat Peserta Didik', type: 'textarea' },
  { key: 'no_hp', label: '9. Nomor Telepon Rumah/HP' },
  { key: 'asal_sekolah', label: '10. Sekolah/Madrasah Asal' },
  { key: 'tanggal_diterima', label: '11. Diterima di Sekolah Ini · Pada Tanggal', type: 'date' },
  { key: 'nama_ayah', label: '12a. Nama Ayah' },
  { key: 'nama_ibu', label: '12b. Nama Ibu' },
  { key: 'alamat_orang_tua', label: '13. Alamat Orang Tua', type: 'textarea' },
  { key: 'no_hp_wali', label: '14. Nomor Telepon Rumah/HP Orang Tua/Wali' },
  { key: 'pekerjaan_ayah', label: '15a. Pekerjaan Ayah' },
  { key: 'pekerjaan_ibu', label: '15b. Pekerjaan Ibu' },
  { key: 'nama_wali', label: '16. Nama Wali Peserta Didik' },
  { key: 'alamat_wali', label: '17. Alamat Wali Peserta Didik', type: 'textarea' },
  { key: 'pekerjaan_wali', label: '18. Pekerjaan Wali Peserta Didik' },
];

function show(value: string | number | null | undefined) {
  if (value === null || value === undefined || String(value).trim() === '') return 'Belum diisi';
  return String(value);
}

export default function StudentBiodata({ student }: Props) {
  const [record, setRecord] = useState<StudentBiodataRecord | null>(null);
  const [draft, setDraft] = useState<Partial<StudentBiodataRecord>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getStudentBiodata();
      setRecord(result.student);
      setDraft(Object.fromEntries([...identityFields, ...fields].map(field => [field.key, result.student[field.key] ?? ''])) as Partial<StudentBiodataRecord>);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biodata belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const change = (key: EditableKey, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
    setNotice('');
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = Object.fromEntries([...identityFields, ...fields].map(field => {
        const raw = draft[field.key];
        return [field.key, raw === '' || raw === undefined ? null : raw];
      })) as Partial<StudentBiodataRecord>;
      const result = await saveStudentBiodata(payload);
      setRecord(result.student);
      setDraft(Object.fromEntries([...identityFields, ...fields].map(field => [field.key, result.student[field.key] ?? ''])) as Partial<StudentBiodataRecord>);
      setNotice('Biodata berhasil disimpan ke Supabase.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biodata belum berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex min-h-48 items-center justify-center gap-2 rounded-2xl border border-[#d9e1ee] bg-white text-sm font-semibold text-slate-500"><LoaderCircle className="animate-spin" size={18}/> Memuat biodata dari Supabase…</div>;
  if (!record) return <section className="rounded-2xl border border-[#d9e1ee] bg-white p-5"><p className="text-sm text-rose-700">{error || 'Biodata belum tersedia.'}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-xl bg-[#08387f] px-4 py-2.5 text-sm font-bold text-white">Coba lagi</button></section>;

  const inputClass = 'mt-1.5 w-full rounded-xl border border-[#d9e1ee] bg-white px-3.5 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-[#4777b7] focus:ring-2 focus:ring-blue-100';
  const identity = [
    ['Nama Lengkap', record.nama],
    ['NIS', record.nis],
    ['NISN', record.nisn],
  ];

  return (
    <form onSubmit={save} className="grid gap-4">
      <section className="rounded-2xl border border-[#d9e1ee] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e3ebf7] text-[#08387f]"><UserRound size={23}/></span>
          <div><h2 className="font-extrabold text-slate-800">Identitas Siswa</h2><p className="text-xs text-slate-500">Data identitas utama pada Rapor</p></div>
        </div>
        <dl className="grid gap-x-5 sm:grid-cols-2">
          {identity.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-3 border-t border-[#edf0f5] py-3"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="max-w-[62%] text-right text-sm font-bold text-slate-800">{show(value)}</dd></div>)}
          {identityFields.map(field => <label key={field.key} className="block border-t border-[#edf0f5] py-3 text-xs font-medium text-slate-500">{field.label}<input type={field.type} value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass} placeholder="Belum diisi"/></label>)}
          <div className="flex items-start justify-between gap-3 border-t border-[#edf0f5] py-3"><dt className="text-xs font-medium text-slate-500">Kelas Sekarang</dt><dd className="text-right text-sm font-bold text-slate-800">{show(record.kelas?.nama || student.className)}</dd></div>
        </dl>
      </section>

      <section className="rounded-2xl border border-[#d9e1ee] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4"><h2 className="font-extrabold text-slate-800">Biodata untuk Rapor</h2><p className="mt-1 text-xs leading-5 text-slate-500">Lengkapi data yang masih kosong. Data yang disimpan akan digunakan pada halaman “Keterangan tentang Diri Peserta Didik” di Rapor.</p></div>
        <div className="mb-4 rounded-xl bg-[#f5f7fb] px-3.5 py-3 text-xs text-slate-600"><span className="font-bold text-slate-700">11. Diterima di Sekolah Ini · Di Kelas:</span> <span className="font-semibold text-slate-800">{show(record.kelas?.nama)}</span></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(field => <label key={field.key} className={'block text-xs font-bold text-slate-600 ' + (field.type === 'textarea' ? 'sm:col-span-2' : '')}>
            {field.label}
            {field.type === 'select' ? <select value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass}><option value="">Pilih jenis kelamin</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
              : field.type === 'textarea' ? <textarea rows={2} value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass + ' resize-y'} placeholder="Belum diisi"/>
              : <input type={field.type || 'text'} min={field.type === 'number' ? 1 : undefined} value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass} placeholder="Belum diisi"/>}
          </label>)}
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700">{error}</p>}
        {notice && <p role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"><CheckCircle2 size={16}/>{notice}</p>}
        <button type="submit" disabled={saving} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#08387f] px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#1857b6] disabled:cursor-not-allowed disabled:opacity-60"><Save size={17}/>{saving ? 'Menyimpan…' : 'Simpan Biodata'}</button>
      </section>
    </form>
  );
}
