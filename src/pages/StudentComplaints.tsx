import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import { studentFunction } from '../lib/supabaseStudent';

const categories = [
  { value: 'bullying', label: 'Bullying / Perundungan' },
  { value: 'kekerasan', label: 'Kekerasan Fisik atau Verbal' },
  { value: 'pelecehan', label: 'Pelecehan atau Tindakan Tidak Pantas' },
  { value: 'sosial', label: 'Masalah Pertemanan / Sosial' },
  { value: 'pungutan', label: 'Pungutan atau Masalah Keuangan' },
  { value: 'fasilitas', label: 'Fasilitas dan Lingkungan Sekolah' },
  { value: 'lainnya', label: 'Pengaduan Lainnya' },
] as const;

export const StudentComplaints: React.FC = () => {
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setTicket(null);
    if (!category || title.trim().length < 4 || description.trim().length < 10) {
      setError('Pilih kategori, isi judul, dan jelaskan kejadian dengan lengkap.');
      return;
    }
    setBusy(true);
    try {
      const result = await studentFunction<{ success: boolean; complaintId: number; message: string }>(
        'student-complaint',
        { action: 'submit', category, title: title.trim(), description: description.trim(), eventDate: eventDate || null, location: location.trim() || null },
      );
      setTicket(String(result.complaintId));
      setCategory('');
      setTitle('');
      setDescription('');
      setEventDate('');
      setLocation('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pengaduan belum berhasil dikirim. Silakan coba kembali.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle size={21} className="mt-0.5 shrink-0 text-blue-800" />
          <div>
            <h2 className="text-sm font-extrabold text-blue-950">Ruang Pengaduan Siswa</h2>
            <p className="mt-1 text-xs leading-5 text-blue-900">Sampaikan kejadian yang membuatmu merasa tidak aman atau membutuhkan bantuan. Laporan ini bersifat rahasia dan hanya dapat dibaca oleh admin sekolah yang berwenang.</p>
          </div>
        </div>
      </div>

      {ticket && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-800"><CheckCircle2 size={20}/><p className="text-sm font-extrabold">Pengaduan berhasil dikirim</p></div>
          <p className="mt-1 text-xs leading-5 text-emerald-800">Nomor laporan: <strong>PGD-{ticket}</strong>. Admin SIMPATIK Utama akan meninjau laporanmu.</p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#d9e1ee] bg-white p-4 shadow-sm sm:p-5">
        <label className="block">
          <span className="text-xs font-bold text-slate-700">Kategori Pengaduan</span>
          <select required value={category} onChange={e => setCategory(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d9e1ee] bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
            <option value="">Pilih kategori pengaduan</option>
            {categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-slate-700">Judul Singkat</span>
          <input required minLength={4} maxLength={120} value={title} onChange={e => setTitle(e.target.value)} placeholder="Contoh: Mengalami perundungan di sekolah" className="mt-2 w-full rounded-xl border border-[#d9e1ee] px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-slate-700">Ceritakan kejadian</span>
          <textarea required minLength={10} maxLength={5000} rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Tuliskan apa yang terjadi, siapa yang terlibat jika kamu mengetahuinya, dan bantuan yang kamu butuhkan." className="mt-2 w-full resize-y rounded-xl border border-[#d9e1ee] px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
          <span className="mt-1 block text-right text-[10px] text-slate-400">{description.length}/5000</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-bold text-slate-700">Tanggal Kejadian (opsional)</span>
            <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} max={new Date().toISOString().slice(0, 10)} className="mt-2 w-full rounded-xl border border-[#d9e1ee] px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-slate-700">Lokasi Kejadian (opsional)</span>
            <input maxLength={200} value={location} onChange={e => setLocation(e.target.value)} placeholder="Contoh: Ruang kelas atau halaman" className="mt-2 w-full rounded-xl border border-[#d9e1ee] px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
          </label>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
          Identitas dan isi laporan hanya tersedia bagi admin yang berwenang untuk penanganan. Jika kamu sedang berada dalam bahaya, segera cari bantuan guru atau orang dewasa tepercaya secara langsung.
        </div>

        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#164080] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0e3267] disabled:cursor-not-allowed disabled:opacity-60">
          <Send size={17}/>{busy ? 'Mengirim pengaduan…' : 'Kirim Pengaduan'}
        </button>
      </form>
    </section>
  );
};
