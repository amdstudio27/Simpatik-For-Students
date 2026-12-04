import React, { useEffect, useState } from 'react';
import { CheckCircle2, Pencil, Save, UserRound, X } from 'lucide-react';
import { getStudentBiodata, saveStudentBiodata, type StudentBiodata as StudentBiodataRecord, type StudentProfile } from '../lib/supabaseStudent';

type Props = { student: StudentProfile };
type EditableKey =
  | 'tempat_lahir' | 'tanggal_lahir' | 'jenis_kelamin' | 'agama' | 'status_dalam_keluarga' | 'anak_ke' | 'alamat' | 'no_hp'
  | 'asal_sekolah' | 'tanggal_diterima' | 'nama_ayah' | 'nama_ibu' | 'alamat_orang_tua'
  | 'no_hp_wali' | 'pekerjaan_ayah' | 'pekerjaan_ibu' | 'nama_wali' | 'alamat_wali' | 'pekerjaan_wali';

type Field = { key: EditableKey; label: string; type?: 'date' | 'number' | 'select' | 'textarea' };

const identityFields: Field[] = [
  { key: 'tempat_lahir', label: 'Tempat Lahir' },
  { key: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
];

const fields: Field[] = [
  { key: 'jenis_kelamin', label: 'Jenis Kelamin', type: 'select' },
  { key: 'agama', label: 'Agama' },
  { key: 'status_dalam_keluarga', label: 'Status dalam Keluarga' },
  { key: 'anak_ke', label: 'Anak ke', type: 'number' },
  { key: 'alamat', label: 'Alamat Peserta Didik', type: 'textarea' },
  { key: 'no_hp', label: 'Nomor Telepon Rumah/HP' },
  { key: 'asal_sekolah', label: 'Sekolah/Madrasah Asal' },
  { key: 'tanggal_diterima', label: 'Tanggal Diterima di Sekolah Ini', type: 'date' },
  { key: 'nama_ayah', label: 'Nama Ayah' },
  { key: 'nama_ibu', label: 'Nama Ibu' },
  { key: 'alamat_orang_tua', label: 'Alamat Orang Tua', type: 'textarea' },
  { key: 'no_hp_wali', label: 'Nomor Telepon Orang Tua/Wali' },
  { key: 'pekerjaan_ayah', label: 'Pekerjaan Ayah' },
  { key: 'pekerjaan_ibu', label: 'Pekerjaan Ibu' },
  { key: 'nama_wali', label: 'Nama Wali Peserta Didik' },
  { key: 'alamat_wali', label: 'Alamat Wali Peserta Didik', type: 'textarea' },
  { key: 'pekerjaan_wali', label: 'Pekerjaan Wali Peserta Didik' },
];

const allEditableFields = [...identityFields, ...fields];

const preservedTerms: Record<string, string> = {
  SMP: 'SMP', SD: 'SD', MI: 'MI', MTS: 'MTs', MA: 'MA', TK: 'TK',
  NIS: 'NIS', NISN: 'NISN', NPSN: 'NPSN', RT: 'RT', RW: 'RW',
  KK: 'KK', KTP: 'KTP', JLN: 'Jln.',
};

function formatTitleCase(value: string | number | null | undefined) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, ' ').split(' ').map((word, index) => {
    if (!word) return word;
    return word.split('-').map(part => {
      const key = part.replace(/[.,]/g, '').toLocaleUpperCase('id-ID');
      if (preservedTerms[key]) return preservedTerms[key];
      const lower = part.toLocaleLowerCase('id-ID');
      if (index > 0 && ['di', 'ke', 'dari', 'dan', 'yang'].includes(lower)) return lower;
      return lower.charAt(0).toLocaleUpperCase('id-ID') + lower.slice(1);
    }).join('-');
  }).join(' ');
}

const schoolSuggestions = [
  'UPTD SDN 80 Kuri Lompo',
  'UPTD SDN 79 Mambue',
  'UPTD SDN 137 Inpres Kaemba',
  'UPTD SDN 37 Panaikang',
  'UPTD SDN 15 Jawi-Jawi',
  'UPTD SDN 132 Inpres Lalang Tedong',
  'UPTD SDN 99 Kadieng',
  'UPTD SDN 232 Inpres Marusu',
  'UPTD SDN 5 Barandasi',
  'SD Negeri 180 Bentenge',
  'UPTD SDN 103 Inpres Hasanuddin',
  'UPTD SDN 180 Pappandangan',
  'UPTD SDN 105 Inpres Alatengae',
  'UPT SDN 20 Mandalle',
  'SD Islam Terpadu Permata Papua',
  'UPTD SDN 22 Maros',
  'SD Negeri Beringin Gosowong',
  'UPTD SDN 192 Inpres Takkalasi',
  'SD Islam Terpadu Al Ishlah',
  'UPTD SDN 234 Barambang II',
  'UPTD SDN 221 Inpres Rammang-Rammang',
  'UPTD SDN 95 Abbekae',
  'UPT SD Negeri 131 Inpres Batu-Batu',
  'SD Negeri 21 Kota Ternate',
  'UPTD SDN 194 Inpres Sossoe',
  'UPTD SDN 82 Pattene',
  'SDI Bait Qurany Nurul Anwar',
  'SDN Dermaga',
];

const addressSuggestions = [
  'Jl. Pattene, Dusun Kuri Lompo, Desa Nisombalia, Kec. Marusu, Kab. Maros',
  'Mambue, Desa Nisombalia, Kec. Marusu, Kab. Maros',
  'Tala-tala, Desa Nisombalia, Kec. Marusu, Kab. Maros',
  'Tanetea, Desa Nisombalia, Kec. Marusu, Kab. Maros',
  'Kaemba Jaya, Desa Pabentengan, Kec. Marusu, Kab. Maros',
  'Dusun Campagaya, Desa Tupabbiring, Kab. Maros',
  'Lingkungan Panaikang, Kel. Pallantikang, Kec. Maros Baru, Kab. Maros',
  'Taroada, Kec. Turikale, Kab. Maros',
  'Hasanuddin, Kec. Mandai, Kab. Maros',
  'Minasa Baji, Kec. Bantimurung, Kab. Maros',
  'Pabentengan, Kec. Marusu, Kab. Maros',
];

function show(value: string | number | null | undefined) {
  if (value === null || value === undefined || String(value).trim() === '') return 'Belum diisi';
  return String(value);
}

function formatDate(value: string | null | undefined) {
  if (!value) return 'Belum diisi';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? day + '/' + month + '/' + year : value;
}

export default function StudentBiodata({ student }: Props) {
  const [record, setRecord] = useState<StudentBiodataRecord>(() => ({
    id: Number(student.id),
    nama: student.name,
    nis: student.nis || null,
    nisn: student.nisn || null,
    tempat_lahir: null,
    tanggal_lahir: null,
    jenis_kelamin: student.gender || null,
    agama: null,
    status_dalam_keluarga: null,
    anak_ke: null,
    alamat: null,
    no_hp: null,
    asal_sekolah: null,
    tanggal_diterima: null,
    nama_ayah: null,
    nama_ibu: null,
    alamat_orang_tua: null,
    no_hp_wali: null,
    pekerjaan_ayah: null,
    pekerjaan_ibu: null,
    nama_wali: null,
    alamat_wali: null,
    pekerjaan_wali: null,
    kelas: { nama: student.className, tingkat: 0 },
  }));
  const [draft, setDraft] = useState<Partial<StudentBiodataRecord>>({});
  const [detailsReady, setDetailsReady] = useState(false);
  const [syncing, setSyncing] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const makeDraft = (source: StudentBiodataRecord) =>
    Object.fromEntries(allEditableFields.map(field => [field.key, source[field.key] ?? ''])) as Partial<StudentBiodataRecord>;

  const load = async () => {
    setSyncing(true);
    setError('');
    try {
      const result = await getStudentBiodata();
      setRecord(result.student);
      setDraft(makeDraft(result.student));
      setDetailsReady(true);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biodata lengkap belum dapat disinkronkan.');
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const change = (key: EditableKey, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
    setNotice('');
  };

  const cancelEdit = () => {
    if (record) setDraft(makeDraft(record));
    setEditing(false);
    setError('');
    setNotice('');
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = Object.fromEntries(allEditableFields.map(field => {
        const raw = draft[field.key];
        return [field.key, raw === '' || raw === undefined ? null : raw];
      })) as Partial<StudentBiodataRecord>;
      const result = await saveStudentBiodata(payload);
      setRecord(result.student);
      setDraft(makeDraft(result.student));
      setEditing(false);
      setNotice('Perubahan biodata berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Biodata belum berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'mt-2 w-full rounded-xl border border-[#d9e3f0] bg-[#f8faff] px-3.5 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-[#4777b7] focus:bg-white focus:ring-2 focus:ring-blue-100';
  const readRows = [
    { label: 'Nama', value: formatTitleCase(record.nama) },
    { label: 'NIS', value: record.nis },
    { label: 'NISN', value: record.nisn },
    { label: 'Tempat Lahir', value: formatTitleCase(record.tempat_lahir) },
    { label: 'Tanggal Lahir', value: formatDate(record.tanggal_lahir) },
    { label: 'Kelas Sekarang', value: record.kelas?.nama || student.className },
    ...fields.map(field => ({
      label: field.label,
      value: field.key === 'tanggal_diterima'
        ? formatDate(record[field.key] as string | null)
        : field.key === 'jenis_kelamin'
          ? record.jenis_kelamin === 'L' ? 'Laki-laki' : record.jenis_kelamin === 'P' ? 'Perempuan' : null
          : ['no_hp', 'no_hp_wali', 'anak_ke'].includes(field.key) ? record[field.key] as string | number | null : formatTitleCase(record[field.key] as string | number | null),
    })),
  ];

  const renderField = (field: Field) => (
    <label key={field.key} className="block min-w-0 text-xs font-bold text-slate-600">
      {field.label}
      {field.type === 'select' ? (
        <select value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass}>
          <option value="">Pilih jenis kelamin</option><option value="L">Laki-laki</option><option value="P">Perempuan</option>
        </select>
      ) : field.key === 'asal_sekolah' ? (
        <>
          <input type="text" list="student-school-suggestions" autoComplete="off" value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass} placeholder="Ketik nama sekolah asal"/>
          <datalist id="student-school-suggestions">{schoolSuggestions.map(name => <option key={name} value={name}/>)}</datalist>
          <span className="mt-1 block font-normal text-slate-400">Pilih nama dari saran atau ketik nama sekolah lain jika belum tersedia.</span>
        </>
      ) : field.key === 'alamat' || field.key === 'alamat_orang_tua' ? (
        <>
          <input type="text" list={`student-address-suggestions-${field.key}`} autoComplete="off" value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass} placeholder="Ketik jalan, dusun, desa/kelurahan, kecamatan"/>
          <datalist id={`student-address-suggestions-${field.key}`}>{addressSuggestions.map(address => <option key={address} value={address}/>)}</datalist>
          <span className="mt-1 block font-normal text-slate-400">Saran wilayah hanya membantu penulisan. Tambahkan detail jalan/nomor rumah; alamat tetap dapat diketik sendiri.</span>
        </>
      ) : field.type === 'textarea' ? (
        <textarea rows={2} value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass + ' resize-y'} placeholder="Isi data di sini"/>
      ) : (
        <input type={field.type || 'text'} min={field.type === 'number' ? 1 : undefined} value={String(draft[field.key] ?? '')} onChange={event => change(field.key, event.target.value)} className={inputClass} placeholder="Isi data di sini"/>
      )}
    </label>
  );

  return (
    <div className="grid gap-4">
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0b4ca4] via-[#08387f] to-[#062b61] px-5 py-7 text-center text-white shadow-[0_12px_28px_rgba(8,56,127,0.2)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[24px] border-white/10"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-12 h-44 w-44 rounded-full bg-cyan-300/10"/>
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/90 bg-gradient-to-br from-[#d9eaff] to-[#9fc5f3] text-[#0b4a9b] shadow-lg ring-4 ring-white/15">
          <UserRound size={54} strokeWidth={1.6}/>
        </div>
        <h2 className="relative mt-4 text-xl font-black tracking-tight">{formatTitleCase(record.nama || student.name)}</h2>
        <p className="relative mt-1 text-sm font-semibold text-blue-100">{record.kelas?.nama || student.className}</p>
        <p className="relative mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">SIMPATIK FOR STUDENTS</p>
      </section>

      <form onSubmit={save} className="overflow-hidden rounded-[24px] border border-[#dbe5f1] bg-white shadow-[0_5px_20px_rgba(15,43,82,0.06)]">
        <div className="border-b border-[#edf1f6] px-4 py-4 sm:px-5">
          <h2 className="text-base font-extrabold text-slate-800">Identitas dan Biodata Siswa</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Informasi siswa untuk keperluan administrasi dan pengisian rapor.</p>
        </div>

        <div className="px-4 sm:px-5">
          {!editing ? (
            <dl className="divide-y divide-[#edf1f6]">
              {readRows.map(row => (
                <div key={row.label} className="grid grid-cols-[minmax(112px,0.82fr)_minmax(0,1.18fr)] gap-3 py-3.5">
                  <dt className="text-xs font-medium leading-5 text-slate-500">{row.label}</dt>
                  <dd className="min-w-0 break-words text-left text-sm font-semibold leading-5 text-slate-800">{show(row.value)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-[minmax(112px,0.82fr)_minmax(0,1.18fr)] gap-3 border-b border-[#edf1f6] pb-4">
                <span className="text-xs font-medium text-slate-500">Nama</span><span className="break-words text-left text-sm font-bold text-slate-800">{show(record.nama)}</span>
                <span className="text-xs font-medium text-slate-500">NIS</span><span className="break-words text-left text-sm font-bold text-slate-800">{show(record.nis)}</span>
                <span className="text-xs font-medium text-slate-500">NISN</span><span className="break-words text-left text-sm font-bold text-slate-800">{show(record.nisn)}</span>
                <span className="text-xs font-medium text-slate-500">Kelas Sekarang</span><span className="break-words text-left text-sm font-bold text-slate-800">{show(record.kelas?.nama || student.className)}</span>
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#164b91]">Identitas diri</h3>
              <div className="grid gap-4 sm:grid-cols-2">{identityFields.map(renderField)}</div>
              <h3 className="border-t border-[#edf1f6] pt-4 text-xs font-extrabold uppercase tracking-wider text-[#164b91]">Biodata untuk rapor</h3>
              <div className="rounded-xl bg-[#f3f7fd] px-3.5 py-3 text-xs leading-5 text-slate-600">Kelas penerimaan mengikuti data kelas siswa yang tercatat di sekolah: <strong className="text-slate-800">{show(record.kelas?.nama)}</strong>.</div>
              <div className="grid gap-4 sm:grid-cols-2">{fields.map(renderField)}</div>
            </div>
          )}
        </div>

        {error && <p role="alert" className="mx-4 mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700 sm:mx-5">{error}</p>}
        {notice && <p role="status" className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 sm:mx-5"><CheckCircle2 size={16}/>{notice}</p>}

        <div className="border-t border-[#edf1f6] bg-[#fbfcfe] p-4 sm:px-5">
          {!editing ? (
            <>
              <button type="button" disabled={!detailsReady || syncing} onClick={() => { setEditing(true); setNotice(''); setError(''); }} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#083f8e] px-4 py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#1556ae] disabled:cursor-not-allowed disabled:opacity-50">
                <Pencil size={17}/> Edit Data Siswa
              </button>
              {!detailsReady && !syncing && (
                <button type="button" onClick={() => void load()} className="mt-3 w-full rounded-xl border border-[#d6e0ed] bg-white px-4 py-3 text-sm font-bold text-[#164b91] transition hover:bg-slate-50">
                  Coba sinkronkan biodata lengkap
                </button>
              )}
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={cancelEdit} disabled={saving} className="flex items-center justify-center gap-2 rounded-xl border border-[#d6e0ed] bg-white px-3 py-3.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"><X size={17}/> Batal</button>
              <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 rounded-xl bg-[#083f8e] px-3 py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#1556ae] disabled:cursor-not-allowed disabled:opacity-60"><Save size={17}/>{saving ? 'Menyimpan…' : 'Simpan Perubahan'}</button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
