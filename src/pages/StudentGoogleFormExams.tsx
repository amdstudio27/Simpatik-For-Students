import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, FileText, RefreshCw, ShieldAlert } from 'lucide-react';
import { studentFunction } from '../lib/supabaseStudent';

type StudentFormExam = {
  id:string; title:string; examType?:string; subject:string; className:string; classLevel:string;
  formUrl:string; enableSchedule?:boolean; startAt?:string|null; endAt?:string|null;
  enableCountdown?:boolean; duration?:number; enablePenalty?:boolean; penaltyMinutes?:number;
  questionCount?:number; status:string; control?:any; result?:any;
};

function formatTime(ms:number) {
  const seconds=Math.max(0,Math.ceil(ms/1000));
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}

function makeRespondentUrl(raw:string, token:string, studentId:string, nisn:string, name:string, className:string) {
  try {
    const url=new URL(raw);
    const isGoogleForm=/^(docs\.google\.com|forms\.google\.com)$/.test(url.hostname)||url.hostname==='forms.gle';
    if(!isGoogleForm)return '';
    const markers=[
      {marker:'SIMPATIK_TOKEN_PREFILL',value:token},
      {marker:'SIMPATIK_CODE_PREFILL',value:token},
      {marker:'SIMPATIK_NISN_PREFILL',value:nisn},
      {marker:'SIMPATIK_NAME_PREFILL',value:name},
      {marker:'SIMPATIK_CLASS_PREFILL',value:className},
    ];
    let tokenField=false;
    for(const item of markers) {
      const key=Array.from(url.searchParams.keys()).find(k=>/^entry\.\d+$/.test(k)&&url.searchParams.get(k)===item.marker);
      if(key) {
        url.searchParams.set(key,item.value);
        if(item.marker==='SIMPATIK_TOKEN_PREFILL'||item.marker==='SIMPATIK_CODE_PREFILL') tokenField=true;
      }
    }
    if(!tokenField)return '';
    url.searchParams.set('embedded','true');
    return url.toString();
  } catch { return ''; }
}

export const StudentGoogleFormExams: React.FC<{
  className:string; nisn:string; studentId:string; studentName:string; examRoomId?:string;
  onEnterExam:(examId:string)=>void; onExitExam:()=>void;
}> = ({className,nisn,studentId,studentName,examRoomId,onEnterExam,onExitExam}) => {
  const [exams,setExams]=useState<StudentFormExam[]>([]);
  const [selectedId,setSelectedId]=useState(examRoomId||'');
  const [participantCode,setParticipantCode]=useState('');
  const [formUrl,setFormUrl]=useState('');
  const [startedAt,setStartedAt]=useState(0);
  const [activeResetVersion,setActiveResetVersion]=useState(0);
  const [lockUntil,setLockUntil]=useState(0);
  const [violations,setViolations]=useState(0);
  const [now,setNow]=useState(Date.now());
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [retry,setRetry]=useState(0);
  const selected=exams.find(item=>item.id===selectedId);
  const selectedResult=selected?.result;
  const timeLeft=selected?.enableCountdown===false||!startedAt?Infinity:Math.max(0,startedAt+Math.max(1,selected?.duration||60)*60000-now);
  const penaltyLeft=Math.max(0,lockUntil-now);
  const respondentUrl=useMemo(()=>formUrl&&participantCode?makeRespondentUrl(formUrl,participantCode,studentId,nisn,studentName,className):'',[formUrl,participantCode,studentId,nisn,studentName,className]);

  const load=async()=>{
    setLoading(true);setMessage('');
    try{
      const data=await studentFunction<{exams:StudentFormExam[]}>('google-form-student',{action:'list'});
      setExams(data.exams||[]);
      if(examRoomId)setSelectedId(examRoomId);
    }catch(e){setMessage(e instanceof Error?e.message:'Daftar ujian belum dapat dimuat.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[retry]);
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(!examRoomId)return;
    const item=exams.find(row=>row.id===examRoomId);
    if(item&&!participantCode&&!item.result)void startExam(item);
  },[examRoomId,exams.length]);

  const startExam=async(exam:StudentFormExam)=>{
    if(exam.control?.blocked){setMessage('Akses ujian dibatasi guru. Hubungi guru untuk membuka akses.');return;}
    if(exam.result){setMessage('Ujian ini sudah memiliki hasil.');return;}
    setBusy(true);setMessage('');
    try{
      const data=await studentFunction<any>('google-form-student',{action:'token',examId:exam.id});
      const url=makeRespondentUrl(data.formUrl,data.participantCode,studentId,nisn,studentName,className);
      if(!url){throw new Error('Tautan formulir belum memiliki kolom kode peserta SIMPATIK. Hubungi guru untuk memperbarui tautan formulir.');}
      const guardKey='simpatik_gform_guard_'+studentId+'_'+exam.id;
      let guard:any={};try{guard=JSON.parse(localStorage.getItem(guardKey)||'{}');}catch{guard={};}
      setSelectedId(exam.id);setParticipantCode(data.participantCode);setFormUrl(data.formUrl);
      setStartedAt(new Date(data.startedAt||Date.now()).getTime());setActiveResetVersion(Number(data.resetVersion||0));setLockUntil(Number(guard.lockUntil||0));setViolations(Number(guard.violations||0));onEnterExam(exam.id);
    }catch(e){setMessage(e instanceof Error?e.message:'Ujian belum dapat dibuka.');}
    finally{setBusy(false);}
  };

  useEffect(()=>{
    if(!selected||!participantCode||!selected.enablePenalty)return;
    const guardKey='simpatik_gform_guard_'+studentId+'_'+selected.id;
    const onVisibility=()=>{
      if(document.visibilityState!=='hidden')return;
      const stamp=Date.now();
      const next=Math.max(stamp,lockUntil)+Math.max(1,Number(selected.penaltyMinutes||3))*60000;
      const total=violations+1;
      setLockUntil(next);setViolations(total);
      try{localStorage.setItem(guardKey,JSON.stringify({lockUntil:next,violations:total}));}catch{}
    };
    document.addEventListener('visibilitychange',onVisibility);
    return()=>document.removeEventListener('visibilitychange',onVisibility);
  },[selected?.id,selected?.enablePenalty,selected?.penaltyMinutes,participantCode,studentId,lockUntil,violations]);

  useEffect(()=>{
    if(!selectedId||!participantCode)return;
    let active=true;
    const clearActive=(notice:string)=>{
      setParticipantCode('');setFormUrl('');setSelectedId('');setStartedAt(0);setActiveResetVersion(0);
      onExitExam();
      void studentFunction<{exams:StudentFormExam[]}>('google-form-student',{action:'list'})
        .then(data=>setExams(data.exams||[])).catch(()=>{});
      setMessage(notice);
    };
    const checkStatus=async()=>{
      try{
        const status=await studentFunction<any>('google-form-student',{action:'status',examId:selectedId});
        if(!active)return;
        if(Number(status.resetVersion||0)!==activeResetVersion){
          clearActive('Ujian telah direset oleh guru. Silakan mulai kembali dari daftar ujian.');
        }else if(status.result){
          setExams(rows=>rows.map(row=>row.id===selectedId?{...row,result:status.result}:row));
          clearActive('Hasil ujian sudah diterima.');
        }
      }catch(error){
        if(!active)return;
        const detail=error instanceof Error?error.message:'';
        if(detail.toLowerCase().includes('akses ujian dibatasi')){
          clearActive('Akses ujian dibatasi oleh guru. Hubungi guru untuk membuka akses.');
        }
      }
    };
    const timer=window.setInterval(()=>void checkStatus(),5000);
    void checkStatus();
    return()=>{active=false;clearInterval(timer);};
  },[selectedId,participantCode,activeResetVersion]);

  const selectedBlocked=Boolean(selected?.control?.blocked);
  useEffect(()=>{if(selectedBlocked&&participantCode){setParticipantCode('');setFormUrl('');setMessage('Akses ujian dibatasi guru.');onExitExam();}},[selectedBlocked,participantCode,onExitExam]);

  if(respondentUrl&&selected){
    return <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
        <div><h2 className="font-extrabold text-blue-900">{selected.title}</h2><p className="text-xs text-blue-800">{selected.subject||'Tanpa Mapel'}</p></div>
        {selected.enableCountdown!==false&&<span className="flex items-center gap-1 rounded-lg bg-white px-3 py-2 font-mono font-black text-blue-900"><Clock3 size={15}/>{formatTime(timeLeft)}</span>}
      </div>
      <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><ShieldAlert size={16}/> Jangan tutup halaman sebelum mengirim jawaban pada Google Form.</div>
      {penaltyLeft>0?<div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 p-6 text-center"><ShieldAlert size={34} className="text-amber-700"/><h3 className="mt-3 font-black text-amber-900">Ujian dikunci sementara</h3><p className="mt-1 text-sm text-amber-800">Terdeteksi perpindahan aplikasi ({violations} kali). Tunggu {formatTime(penaltyLeft)} sebelum melanjutkan.</p></div>:<iframe title={selected.title} src={respondentUrl} className="h-[78vh] min-h-[620px] w-full rounded-xl border border-slate-200 bg-white" allow="camera; microphone; fullscreen"/>}
      <button onClick={()=>{setParticipantCode('');setFormUrl('');setSelectedId('');onExitExam();void load();}} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">Kembali ke daftar ujian</button>
    </section>;
  }

  return <section className="space-y-3">
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-800">Ujian Google Form</h2><p className="text-xs text-slate-500">Ujian untuk kelas {className}</p></div><button onClick={()=>setRetry(v=>v+1)} className="rounded-lg border border-slate-200 p-2 text-blue-700" aria-label="Muat ulang"><RefreshCw size={17}/></button></div>
    {message&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{message}</p>}
    {loading?<p className="p-4 text-center text-sm text-slate-500">Memuat daftar ujian…</p>:exams.length===0?<p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Belum ada ujian yang tersedia untuk kelas Anda.</p>:exams.map(exam=><article key={exam.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{exam.examType||'Ujian'}</p><h3 className="mt-1 font-extrabold text-slate-800">{exam.title}</h3><p className="mt-1 text-xs text-slate-500">{exam.subject||'Tanpa Mapel'} · {exam.duration||60} menit</p>{exam.startAt&&<p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500"><CalendarDays size={13}/>{new Date(exam.startAt).toLocaleString('id-ID')}</p>}</div>
      <span className={'shrink-0 rounded-full px-3 py-1 text-xs font-bold '+(exam.result?'bg-emerald-50 text-emerald-700':exam.control?.blocked?'bg-rose-50 text-rose-700':'bg-blue-50 text-blue-700')}>{exam.result?'Selesai':exam.control?.blocked?'Dibatasi':'Mulai'}</span></div>
      {exam.result&&<p className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14}/> Hasil: {exam.result.score}/{exam.result.total}</p>}
      <button disabled={busy||Boolean(exam.result)||Boolean(exam.control?.blocked)} onClick={()=>void startExam(exam)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?'Menyiapkan…':exam.result?'Sudah dikerjakan':exam.control?.blocked?'Akses dibatasi':'Mulai'} <FileText size={16}/></button>
    </article>)}
  </section>;
};
