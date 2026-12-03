import React, { useEffect, useMemo, useState } from 'react';
import { studentFunction } from '../lib/supabaseStudent';

type Exam = {id:string;title:string;subject:string;classLevel:string;duration:number;questionCount:number;attempt:any};
type Question = {id:string;prompt:string;options:string[];points:number};
type Active = {participantId:string;exam:Exam;questions:Question[];answers:Record<string,number>;startedAt:string;deadlineAt:string};

function remainingLabel(seconds:number) {
  const s=Math.max(0,seconds); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}

export const StudentSemesterExams: React.FC<{studentId:string}> = ({studentId}) => {
  const [exams,setExams]=useState<Exam[]>([]);
  const [active,setActive]=useState<Active|null>(null);
  const [answers,setAnswers]=useState<Record<string,number>>({});
  const [seconds,setSeconds]=useState(0);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [result,setResult]=useState<any>(null);
  const [now,setNow]=useState(Date.now());
  const load=async()=>{setLoading(true);setMessage('');try{const data=await studentFunction<{exams:Exam[]}>('student-exam',{action:'list'});setExams(data.exams||[]);}catch(e){setMessage(e instanceof Error?e.message:'Daftar ujian belum dapat dimuat.');}finally{setLoading(false);}};
  useEffect(()=>{void load();},[]);
  useEffect(()=>{const t=window.setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);
  useEffect(()=>{if(!active)return;const end=new Date(active.deadlineAt).getTime();setSeconds(Math.max(0,Math.ceil((end-now)/1000)));if(end<=now&&active){void submit(true);}},[now,active?.participantId]);
  const ordered=useMemo(()=>exams,[exams]);
  const start=async(exam:Exam)=>{setBusy(true);setMessage('');setResult(null);try{const data=await studentFunction<Active>('student-exam',{action:'start',examId:exam.id});setActive({...data,exam});setAnswers(data.answers||{});}catch(e){setMessage(e instanceof Error?e.message:'Ujian belum dapat dimulai.');}finally{setBusy(false);}};
  const save=async(next:Record<string,number>)=>{if(!active)return;try{await studentFunction('student-exam',{action:'save',examId:active.exam.id,answers:next});}catch(e){setMessage(e instanceof Error?e.message:'Jawaban belum tersimpan.');}};
  const submit=async(auto=false)=>{if(!active||busy)return;setBusy(true);try{const data=await studentFunction<any>('student-exam',{action:'submit',examId:active.exam.id,answers});setResult(data);setActive(null);await load();}catch(e){setMessage(e instanceof Error?e.message:'Jawaban belum dapat dikirim.');}finally{setBusy(false);}};
  if(active){return <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-black text-slate-800">{active.exam.title}</h2><p className="text-xs text-slate-500">{active.exam.subject||'Tanpa Mapel'}</p></div><span className="rounded-xl bg-blue-50 px-3 py-2 font-mono text-lg font-black text-blue-800">{remainingLabel(seconds)}</span></div>
    {active.questions.map((q,i)=><article key={q.id} className="rounded-xl border border-slate-200 p-3"><p className="text-xs font-bold text-blue-700">SOAL {i+1} · {q.points||1} poin</p><p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-slate-800">{q.prompt}</p><div className="mt-3 grid gap-2">{(q.options||[]).map((option,index)=><label key={index} className={'flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm '+(answers[q.id]===index?'border-blue-500 bg-blue-50':'border-slate-200')}><input type="radio" name={'q-'+q.id} checked={answers[q.id]===index} onChange={()=>{const next={...answers,[q.id]:index};setAnswers(next);void save(next);}}/><span>{option}</span></label>)}</div></article>)}
    {message&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{message}</p>}
    <button disabled={busy} onClick={()=>void submit(false)} className="w-full rounded-xl bg-blue-700 px-4 py-3 font-bold text-white disabled:opacity-50">{busy?'Mengirim…':'Selesaikan Ujian'}</button>
  </section>;}
  return <section className="space-y-3">
    {result&&<div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><h3 className="font-black text-blue-900">Hasil Ujian</h3><p className="mt-1 text-2xl font-black text-blue-800">{result.percent??0}</p><p className="text-xs text-blue-800">Skor {result.score??0} dari {result.total??0}</p>{result.gradingIssue&&<p className="mt-2 text-xs text-amber-800">{result.gradingIssue}</p>}</div>}
    {message&&<p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{message}</p>}
    <div className="flex items-center justify-between"><h3 className="font-extrabold text-slate-800">Daftar Ujian Tersedia</h3><button onClick={()=>void load()} className="text-xs font-bold text-blue-700">Muat ulang</button></div>
    {loading?<p className="p-4 text-center text-sm text-slate-500">Memuat ujian…</p>:ordered.length===0?<p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Belum ada ujian untuk kelas Anda.</p>:ordered.map(exam=><article key={exam.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div><h4 className="font-extrabold text-slate-800">{exam.title}</h4><p className="mt-1 text-xs text-slate-500">{exam.subject||'Tanpa Mapel'} · {exam.questionCount||0} soal · {exam.duration} menit</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{exam.attempt?.status==='selesai'?'Selesai':exam.attempt?.status==='berlangsung'?'Berlangsung':'Mulai'}</span></div><button disabled={busy||exam.attempt?.status==='selesai'||exam.attempt?.status==='diblokir'} onClick={()=>void start(exam)} className="mt-3 w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{exam.attempt?.status==='selesai'?'Sudah dikerjakan':exam.attempt?.status==='diblokir'?'Akses dibatasi':exam.attempt?.status==='berlangsung'?'Lanjutkan':'Mulai'}</button></article>)}
  </section>;
};
