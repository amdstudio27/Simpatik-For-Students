import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ArrowRight, Bell, BookOpen, ClipboardCheck,
  GraduationCap, KeyRound, LogOut, ShieldCheck, UserRound, MoreVertical, Settings, Palette,
  Sparkles, NotebookPen, Wallet, ChartNoAxesCombined, MessageSquareWarning
} from 'lucide-react';
import { getClassDisplayName } from '../lib/classes';
import { loginStudent as loginWithSupabase, logoutStudent, restoreStudentSession, type StudentProfile } from '../lib/supabaseStudent';
import { StudentGoogleFormExams } from './StudentGoogleFormExams';
import { StudentSemesterExams } from './StudentSemesterExams';
import StudentBiodata from './StudentBiodata';
import { StudentComplaints } from './StudentComplaints';

type StudentView = 'home' | 'login';
type StudentMenu = 'dashboard' | 'profil' | 'biodata' | 'tahsin' | 'bacaan-sholat' | 'ujian-semester' | 'ujian-sekolah' | 'ujian-form' | 'pengaduan' | 'keamanan' | 'pengaturan' | 'tema';

const menuTitles: Record<StudentMenu, string> = {
  dashboard: 'Dashboard',
  profil: 'Profil', biodata: 'Biodata Siswa', tahsin: 'Tahsin',
  'bacaan-sholat': 'Bacaan Sholat', 'ujian-semester': 'Ujian Semester',
  'ujian-sekolah': 'Ujian Sekolah', 'ujian-form': 'Ujian', pengaduan: 'Pengaduan', keamanan: 'Akun', pengaturan: 'Pengaturan', tema: 'Tema'
};

export const StudentPortalPage: React.FC = () => {
  const [view, setView] = useState<StudentView>('home');
  const [nisn, setNisn] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [studentSession, setStudentSession] = useState(false);
  const [sessionChecking, setSessionChecking] = useState(true);
  const [activeMenu, setActiveMenu] = useState<StudentMenu>('dashboard');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [moreMenuPosition, setMoreMenuPosition] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!moreMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (moreButtonRef.current?.contains(target) || moreMenuRef.current?.contains(target)) return;
      setMoreMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [moreMenuOpen]);
  const [studentTheme, setStudentTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('simpatik_student_theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  useEffect(() => {
    try { localStorage.setItem('simpatik_student_theme', studentTheme); } catch { /* Penyimpanan tema opsional. */ }
  }, [studentTheme]);
  const [examRoomId, setExamRoomId] = useState(() => new URLSearchParams(window.location.search).get('examRoom') || '');
  const enterExamRoom = (id: string) => {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('student', '1');
    nextUrl.searchParams.set('examRoom', id);
    nextUrl.searchParams.delete('page');
    window.history.pushState({}, '', nextUrl);
    setExamRoomId(id);
    setActiveMenu('ujian-form');
  };
  const exitExamRoom = () => {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('examRoom');
    nextUrl.searchParams.delete('page');
    nextUrl.searchParams.set('student', '1');
    window.history.pushState({}, '', nextUrl);
    setExamRoomId('');
    setActiveMenu('ujian-form');
  };

  useEffect(() => {
    const syncExamRoute = () => {
      const currentExamId = new URLSearchParams(window.location.search).get('examRoom') || '';
      setExamRoomId(currentExamId);
      setActiveMenu(currentExamId ? 'ujian-form' : 'dashboard');
    };
    window.addEventListener('popstate', syncExamRoute);
    return () => window.removeEventListener('popstate', syncExamRoute);
  }, []);

  useEffect(() => {
    let alive = true;
    void restoreStudentSession().then(restored => {
      if (!alive) return;
      if (restored) { setStudent(restored.student); setStudentSession(true); }
      setSessionChecking(false);
    }).catch(() => { if (alive) setSessionChecking(false); });
    return () => { alive = false; };
  }, []);

  const loginStudent = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedNisn = nisn.replace(/\D/g, '');
    if (!/^[0-9]{3,30}$/.test(normalizedNisn)) { setMessage('Masukkan NISN yang benar.'); return; }
    setBusy(true); setMessage('');
    try {
      const result = await loginWithSupabase(normalizedNisn);
      setStudent(result.student); setStudentSession(true); setActiveMenu('dashboard');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Login belum berhasil. Periksa nama dan NISN.');
    } finally { setBusy(false); }
  };

  const logout = () => {
    void logoutStudent();
    setStudent(null); setStudentSession(false); setNisn('');
  };

  if (studentSession && student) {
    if (sessionChecking) return <main className="flex min-h-screen items-center justify-center bg-[#f7f9fb] p-5 text-center text-sm font-semibold text-slate-500">Memulihkan sesi siswa…</main>;
    const selectMenu = (id: StudentMenu) => { setActiveMenu(id); setMoreMenuOpen(false); };
    const activeLabel = menuTitles[activeMenu];
    const renderContent = () => {
      if (activeMenu === 'pengaturan') return (
        <section className="rounded-2xl border border-[#d9e1ee] bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-800">Pengaturan</h2>
          <p className="mt-1 text-xs text-slate-500">Atur akun dan tampilan aplikasi siswa.</p>
          <div className="mt-4 grid gap-3">
            <button type="button" onClick={() => selectMenu('keamanan')} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#d9e1ee] px-4 text-left text-sm font-bold text-slate-800"><ShieldCheck size={19} className="text-[#08387f]"/> Akun <ArrowRight size={17} className="ml-auto"/></button>
            <button type="button" onClick={() => selectMenu('tema')} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#d9e1ee] px-4 text-left text-sm font-bold text-slate-800"><Palette size={19} className="text-[#08387f]"/> Tema <ArrowRight size={17} className="ml-auto"/></button>
          </div>
        </section>
      );
      if (activeMenu === 'tema') return (
        <section className="rounded-2xl border border-[#d9e1ee] bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-800">Tema Aplikasi</h2>
          <p className="mt-1 text-xs text-slate-500">Pilih tampilan yang nyaman digunakan.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {([{id:'light',label:'Terang'},{id:'dark',label:'Gelap'}] as const).map(item => <button key={item.id} type="button" onClick={() => setStudentTheme(item.id)} aria-pressed={studentTheme === item.id} className={'min-h-20 rounded-xl border p-3 text-sm font-extrabold '+(studentTheme === item.id ? 'border-[#08387f] bg-[#e3ebf7] text-[#08387f] ring-2 ring-[#08387f]/20' : 'border-[#d9e1ee] bg-white text-slate-600')}><span className="mb-2 block text-xl">{item.id === 'light' ? '☀️' : '🌙'}</span>{item.label}</button>)}
          </div>
        </section>
      );
      if (activeMenu === 'profil') return <StudentBiodata student={student} />;
      if (activeMenu === 'pengaduan') return <StudentComplaints />;
      if (activeMenu === 'biodata') return (
        <section className="rounded-2xl border border-[#d9e1ee] bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 font-extrabold text-slate-800">Identitas Siswa</h2>
          <dl className="divide-y divide-[#e7ebf1]">
            {[['Nama Lengkap', student.name], ['Kelas', student.className], ['NIS', student.nis || '—'], ['NISN', student.nisn || '—'], ['Jenis Kelamin', student.gender === 'L' ? 'Laki-laki' : student.gender === 'P' ? 'Perempuan' : '—'], ['Status Akun', 'Aktif']].map(([label, value]) => <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="text-sm font-bold text-slate-800">{value}</dd></div>)}
          </dl>
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">Jika ada biodata yang perlu diperbaiki, silakan hubungi admin sekolah.</p>
        </section>
      );
      if (activeMenu === 'tahsin' || activeMenu === 'bacaan-sholat') return (
        <section className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#d9e1ee] bg-white p-6 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e3ebf7] text-[#08387f]"><BookOpen size={30}/></div>
          <h2 className="mt-4 text-lg font-black text-slate-800">{activeLabel}</h2>
          <span className="mt-3 rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-700">Coming Soon</span>
          <p className="mt-2 max-w-sm text-sm text-slate-500">Materi {activeLabel.toLowerCase()} sedang disiapkan.</p>
        </section>
      );
      if (activeMenu === 'ujian-form') return <StudentGoogleFormExams className={student.className} nisn={student.nisn} studentId={student.id} studentName={student.name} examRoomId={examRoomId || undefined} onEnterExam={enterExamRoom} onExitExam={exitExamRoom} />;
      if (activeMenu === 'ujian-semester' || activeMenu === 'ujian-sekolah') return (
        <section className="rounded-2xl border border-[#d9e1ee] bg-white p-3 shadow-sm sm:p-5">
          <div className="mb-4"><h2 className="font-extrabold text-slate-800">{activeLabel}</h2><p className="mt-1 text-xs text-slate-500">Pilih ujian yang tersedia untuk kelas {student.className}.</p></div>
          <StudentSemesterExams studentId={student.id} />
        </section>
      );
      if (activeMenu === 'dashboard') return null;
      return (
        <section className="rounded-2xl border border-[#d9e1ee] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e3ebf7] text-[#08387f]"><ShieldCheck size={25}/></div><div><h2 className="font-extrabold text-slate-800">Keamanan Akun</h2><p className="text-xs text-slate-500">Kelola sesi masuk pada perangkat ini.</p></div></div>
          <div className="mt-5 rounded-xl bg-[#f5f7fb] p-4"><p className="text-sm font-bold text-slate-800">Masuk menggunakan NISN</p><p className="mt-1 text-xs leading-5 text-slate-500">Sesi akun tersimpan pada perangkat ini agar siswa tidak perlu masuk berulang kali. Jangan gunakan perangkat bersama tanpa keluar dari akun.</p></div>
          <button type="button" onClick={logout} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-50"><LogOut size={17}/> Keluar dari akun siswa</button>
        </section>
      );
    };

    return (
      <main className={'min-h-screen bg-[#f7f9fb] '+(studentTheme === 'dark' ? 'student-theme-dark' : '')}>
        <style>{`.student-theme-dark{background:#101827!important;color:#e5e7eb}.student-theme-dark .bg-white{background:#1e293b!important}.student-theme-dark .text-slate-800{color:#e5e7eb!important}.student-theme-dark .text-slate-500{color:#a8b4c5!important}.student-theme-dark .border-\\[\\#d9e1ee\\]{border-color:#334155!important}.student-theme-dark .bg-\\[\\#f7f9fb\\]{background:#101827!important}.student-theme-dark nav{background:rgba(30,41,59,.96)!important;border-color:#334155!important}.student-theme-dark .bg-\\[\\#f5f7fb\\]{background:#263449!important}`}</style>
        <div className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">
          {activeMenu === 'dashboard' ? (
            <>
              <header className="relative z-[100] mb-5 flex h-12 items-center justify-between overflow-visible px-1">
                <img src={`${import.meta.env.BASE_URL}logo-alwasi.png`} alt="Logo SMP Islam Al-Wasi’" className="h-10 w-10 object-contain"/>
                <h1 className="absolute left-1/2 -translate-x-1/2 text-base font-extrabold text-[#08387f]">Home</h1>
                <div className="relative z-[101] flex items-center gap-1">
                  <button type="button" aria-label="Notifikasi" title="Notifikasi" className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#08387f]">
                    <Bell size={23} strokeWidth={2}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"/>
                  </button>
                  <button ref={moreButtonRef} type="button" aria-label="Menu lainnya" title="Menu lainnya" aria-expanded={moreMenuOpen} onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    const menuWidth = Math.min(192, window.innerWidth - 16);
                    setMoreMenuPosition({ top: rect.bottom + 8, left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)) });
                    setMoreMenuOpen(value => !value);
                  }} className="flex h-10 w-10 items-center justify-center rounded-xl text-[#08387f] hover:bg-[#e3ebf7]"><MoreVertical size={23}/></button>
                </div>
              </header>
              {moreMenuOpen && createPortal(
                <div ref={moreMenuRef} role="menu" aria-label="Menu lainnya" style={{ position: 'fixed', top: moreMenuPosition.top, left: moreMenuPosition.left, zIndex: 2147483647, width: 'min(192px, calc(100vw - 16px))' }} className="overflow-hidden rounded-xl border border-[#d9e1ee] bg-white py-1 text-left shadow-2xl">
                  <button type="button" role="menuitem" onClick={() => selectMenu('pengaturan')} className="flex w-full items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><Settings size={17}/> Pengaturan</button>
                  <button type="button" role="menuitem" onClick={() => selectMenu('keamanan')} className="flex w-full items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><ShieldCheck size={17}/> Akun</button>
                  <button type="button" role="menuitem" onClick={() => selectMenu('tema')} className="flex w-full items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><Palette size={17}/> Tema</button>
                </div>,
                document.body
              )}
              <section className="mb-4 px-1">
                <p className="text-xs font-semibold text-slate-800">Assalamu'alaikum</p>
                <h2 className="text-[25px] font-extrabold leading-tight tracking-tight text-slate-800">{student.name}</h2>
              </section>
            </>
          ) : (
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div className="min-w-0"><p className="truncate text-sm font-extrabold text-slate-800 sm:text-base">{student.name}</p><p className="text-[11px] font-medium text-slate-500">Kelas {student.className}</p></div>
              <button type="button" aria-label="Notifikasi" title="Notifikasi" className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d9e1ee] bg-white text-[#08387f] shadow-sm"><Bell size={19}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"/></button>
            </div>
          )}
          {activeMenu === 'dashboard' && (
          <header className="relative isolate mb-6 flex min-h-[150px] items-center overflow-hidden rounded-[26px] bg-gradient-to-br from-[#0b408f] via-[#08387f] to-[#062c66] px-4 py-4 text-white shadow-lg sm:min-h-[168px] sm:px-5">
            <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-white/10"/>
            <div className="pointer-events-none absolute -bottom-24 right-24 h-44 w-44 rounded-full bg-white/5"/>
            <img src={`${import.meta.env.BASE_URL}images/Desain%20tanpa%20judul_20261118_110522_0000.png`} alt="Ilustrasi siswa menggunakan teknologi pembelajaran" className="pointer-events-none absolute inset-y-0 right-0 z-0 h-full w-[41%] object-contain object-right drop-shadow-[0_8px_8px_rgba(0,0,0,0.12)]"/>
            <div className="relative z-10 w-[68%] min-w-0">
              <p className="text-[clamp(12px,3.2vw,16px)] font-bold leading-tight">Welcome!</p>
              <h2 className="mt-1 whitespace-nowrap text-[clamp(14px,4vw,21px)] font-black leading-tight tracking-tight">SIMPATIK FOR STUDENTS</h2>
              <p className="mt-1 whitespace-nowrap text-[clamp(9px,2.6vw,12px)] font-medium leading-tight text-white/95">Sistem Informasi Akademik dan Asesmen</p>
              <p className="mt-0.5 whitespace-nowrap text-[clamp(9px,2.6vw,12px)] font-medium leading-tight text-white/95">SMP Islam Al-Wasi'</p>
            </div>
          </header>
          )}

          {activeMenu !== 'dashboard' && (
            <header className="mt-4 flex min-h-[82px] items-center gap-3 rounded-2xl bg-gradient-to-r from-[#0b408f] to-[#083476] px-4 py-4 text-white shadow-md sm:px-5">
              <button type="button" onClick={() => setActiveMenu('dashboard')} aria-label="Kembali ke dashboard" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white/15 text-white transition hover:bg-white hover:text-[#083476]"><ArrowLeft size={20}/></button>
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-widest text-white/80">SIMPATIK FOR STUDENTS</p><h1 className="truncate text-lg font-black sm:text-xl">{activeLabel}</h1></div>
            </header>
          )}
          {activeMenu === 'dashboard' && (
            <button type="button" onClick={() => setActiveMenu('ujian-form')} className="mb-5 flex min-h-[64px] w-full items-center gap-3 rounded-[22px] border border-[#b7cbe8] bg-white px-4 text-left text-slate-800 shadow-sm transition hover:border-[#8aa5cd] hover:bg-[#f8fafc]">
              <ClipboardCheck size={29} className="shrink-0 text-[#164080]"/>
              <span className="flex-1 text-base font-extrabold">Lihat dan kerjakan Ujian</span>
              <ArrowRight size={27} className="shrink-0 text-[#164080]"/>
            </button>
          )}
          {activeMenu === 'dashboard' && (
            <button type="button" onClick={() => selectMenu('pengaduan')} className="mb-5 flex min-h-[64px] w-full items-center gap-3 rounded-[22px] border border-blue-200 bg-white px-4 text-left text-slate-800 shadow-sm transition hover:border-blue-400 hover:bg-blue-50">
              <MessageSquareWarning size={27} className="shrink-0 text-[#164080]"/>
              <span className="flex-1"><span className="block text-base font-extrabold">Pengaduan</span><span className="mt-0.5 block text-xs font-medium text-slate-500">Sampaikan laporan secara rahasia</span></span>
              <ArrowRight size={25} className="shrink-0 text-[#164080]"/>
            </button>
          )}
          {activeMenu === 'dashboard' && (
          <section aria-label="Informasiku" className="mt-1">
            <h2 className="mb-2 px-1 text-base font-extrabold text-slate-800">Informasiku</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Persentase Kehadiran', icon: ChartNoAxesCombined, value: '—', note: 'Data belum tersedia' },
                { label: 'Islamic Life Skill', icon: Sparkles, value: '—', note: 'Data belum tersedia' },
                { label: 'Jurnal', icon: NotebookPen, value: '—', note: 'Data belum tersedia' },
                { label: 'Pembayaran', icon: Wallet, value: '—', note: 'Data belum tersedia' },
              ].map(item => { const Icon = item.icon; return (
                <article key={item.label} className="flex min-h-[154px] flex-col items-center justify-center rounded-[25px] border border-[#b7cbe8] bg-[#d0ddf1] px-3 py-4 text-center shadow-[0_2px_8px_rgba(8,127,73,0.04)]">
                  <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3ebf7] text-[#08387f]"><Icon size={20}/></span>
                  <h3 className="text-sm font-extrabold leading-5 text-slate-800">{item.label}</h3>
                  <p className="mt-2 text-xl font-black tracking-tight text-[#08387f]">{item.value}</p>
                  <p className="mt-0.5 text-[9px] leading-3 text-slate-500">{item.note}</p>
                </article>
              ); })}
            </div>
          </section>
          )}
          <section className="mt-4 min-w-0 pb-24">
            {renderContent()}
          </section>
        </div>


              <nav aria-label="Menu utama siswa" className="fixed inset-x-0 bottom-0 z-50 border-t border-[#d9e1ee] bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 shadow-[0_-8px_24px_rgba(8,127,73,0.08)] backdrop-blur">
          <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
            {[
              { id: 'dashboard', label: 'Home', icon: GraduationCap },
              { id: 'ujian-form', label: 'Ujian', icon: ClipboardCheck },
              { id: 'profil', label: 'Profil', icon: UserRound },
              { id: 'keamanan', label: 'Akun', icon: ShieldCheck },
            ].map(item => { const Icon = item.icon; const selected = activeMenu === item.id; return (
              <button key={item.id} type="button" onClick={() => selectMenu(item.id as StudentMenu)} aria-current={selected ? 'page' : undefined} className={'flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition '+(selected ? (item.id === 'ujian-form' ? 'bg-[#dce9fc] text-[#163665] shadow-sm ring-1 ring-[#bbd3f7]' : 'bg-[#e3ebf7] text-[#08387f]') : 'text-slate-500 hover:bg-[#f5f7fb]')}>
                <Icon size={20} strokeWidth={selected ? 2.5 : 2}/><span>{item.label}</span>
              </button>
            ); })}
          </div>
        </nav>
      </main>
    );
  }

  return (
    <main className="simpatik-periodic-shine relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(145deg,#08387f_0%,#1857b6_52%,#2767c8_100%)] px-5 py-8 text-white">
      <style>{`
        @keyframes simpatik-light-sweep {
          0%, 82% { transform: translateX(-155%) skewX(-18deg); opacity: 0; }
          84% { opacity: .0; }
          86% { opacity: .48; }
          92% { transform: translateX(255%) skewX(-18deg); opacity: .22; }
          94%, 100% { transform: translateX(255%) skewX(-18deg); opacity: 0; }
        }
        .simpatik-periodic-shine::after {
          content: "";
          position: absolute;
          z-index: 0;
          inset: -25% auto -25% 0;
          width: 42%;
          pointer-events: none;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.34), rgba(255,255,255,.08), transparent);
          filter: blur(3px);
          animation: simpatik-light-sweep 30s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .simpatik-periodic-shine::after { animation: none; }
        }
      `}</style>

      <section className="simpatik-enter relative z-10 mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="relative mb-5 flex h-52 w-52 items-center justify-center sm:mb-6 sm:h-60 sm:w-60">
          <div aria-hidden="true" className="absolute inset-2 rounded-full bg-white/20 blur-2xl"/>
          <img src={`${import.meta.env.BASE_URL}logo-alwasi.png`} alt="Logo SMP Islam Al-Wasi’" className="relative h-full w-full object-contain drop-shadow-[0_12px_24px_rgba(0,12,48,0.35)]"/>
        </div>
        <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-[#e8eff9]">SMP Islam Al-Wasi’</p>
        <h1 className="mt-2 text-4xl font-black tracking-[0.08em] text-white drop-shadow-lg sm:text-5xl">SIMPATIK</h1>
        <p className="mt-2 text-sm font-bold tracking-wide text-[#d5e4fb]">FOR STUDENTS</p>
        <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-white/75"/>
        <p className="mt-5 text-lg font-extrabold text-white">Selamat Datang</p>
        <p className="mt-2 max-w-xs text-sm leading-6 text-[#e8eff9]">Portal siswa SMP Islam Al-Wasi’. Silakan pilih menu untuk melanjutkan.</p>

        {view === 'home' && (
          <div className="mt-7 grid w-full gap-3">
            <button type="button" onClick={() => { setMessage(''); setView('login'); }} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#a6c2eb] bg-[#08387f] px-5 py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1857b6]">
              <KeyRound size={20}/> Masuk dengan NISN
            </button>
          </div>
        )}

        {view === 'login' && (
          <div className="mt-7 w-full rounded-3xl border border-[#c4d5ef] bg-white p-5 text-left text-slate-800 shadow-[0_16px_40px_rgba(3,24,66,0.22)] sm:p-6">
            <button type="button" onClick={() => { setMessage(''); setView('home'); }} aria-label="Kembali" className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#e8eff9] text-[#08387f]"><ArrowLeft size={18}/></button>
            <h2 className="text-lg font-extrabold text-[#08387f]">Masuk SIMPATIK</h2>
            <p className="mt-1 text-xs leading-5 text-slate-600">Masukkan NISN yang terdaftar untuk memverifikasi akun siswa.</p>
            <form onSubmit={loginStudent} className="mt-4 grid gap-3">
              <label className="grid gap-1.5 text-sm font-bold text-[#08387f]">NISN
                <input value={nisn} onChange={e => setNisn(e.target.value.replace(/\D/g,'').slice(0,30))} inputMode="numeric" maxLength={30} required placeholder="Masukkan NISN" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base font-semibold text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"/>
              </label>
              {message && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">{message}</p>}
              <button type="submit" disabled={busy||nisn.trim().length<3} className="mt-1 rounded-xl bg-[#08387f] px-4 py-3.5 font-extrabold text-white shadow-md transition hover:bg-[#1857b6] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Memverifikasi…' : 'Masuk'}</button>
            </form>
            <p className="mt-4 text-center text-[11px] font-medium text-slate-500">Sesi perangkat tetap tersimpan setelah login berhasil.</p>
          </div>
        )}

        <p className="mt-8 text-[10px] font-semibold tracking-wide text-[#d5e4fb]">Qurani, Ramah Anak dan Berkarakter</p>
      </section>
    </main>
  );
};