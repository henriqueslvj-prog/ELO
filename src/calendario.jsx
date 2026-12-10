import React,{useEffect,useMemo,useState,useCallback} from 'react';
import {supabase} from './supabaseClient';
import {Ico} from './ico.jsx';
import {holidayMap,iso} from './feriados.js';

const TIPOS={ferias:'Férias',folga:'Folga',ausencia:'Ausência',evento:'Evento'};
const STATUS={planejada:'Planejada',aprovada:'Aprovada',cancelada:'Cancelada'};
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const fmt=d=>d?d.split('-').reverse().join('/'):'';
const EMPTY={id:'',tipo:'ferias',pessoa_id:'',titulo:'',data_inicio:'',data_fim:'',status:'planejada',observacoes:''};

export default function CalendarioManager({currentUser}){
 const today=new Date();const todayIso=iso(today.getFullYear(),today.getMonth()+1,today.getDate());
 const [y,setY]=useState(today.getFullYear());const [m,setM]=useState(today.getMonth());
 const [events,setEvents]=useState([]);const [people,setPeople]=useState([]);const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');const [form,setForm]=useState(null);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 const [showHol,setShowHol]=useState({nacional:true,mundial:true});const [selected,setSelected]=useState(null);
 const hol=useMemo(()=>holidayMap([y-1,y,y+1]),[y]);
 const first=iso(y,m+1,1);const last=iso(y,m+1,new Date(y,m+1,0).getDate());
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const [a,b]=await Promise.all([
   supabase.from('calendario_eventos').select('*').lte('data_inicio',last).gte('data_fim',first).neq('status','cancelada').order('data_inicio'),
   supabase.from('profiles').select('id,full_name,job_title,status').eq('status','ativo').order('full_name')
  ]);
  if(a.error)setError('Não foi possível carregar o calendário. Verifique se o SQL da V0.24 foi executado e se você tem permissão.');
  setEvents(a.data||[]);setPeople(b.data||[]);setLoading(false);
 },[y,m]);
 useEffect(()=>{load()},[load]);
 const pname=id=>people.find(p=>p.id===id)?.full_name||'—';
 const pjob=id=>people.find(p=>p.id===id)?.job_title||'';
 const go=n=>{let nm=m+n,ny=y;if(nm<0){nm=11;ny--}if(nm>11){nm=0;ny++}setM(nm);setY(ny);setSelected(null)};
 const cells=useMemo(()=>{const lead=new Date(y,m,1).getDay();const dim=new Date(y,m+1,0).getDate();const c=[];for(let i=0;i<lead;i++)c.push(null);for(let d=1;d<=dim;d++)c.push(iso(y,m+1,d));while(c.length%7)c.push(null);return c},[y,m]);
 const onDay=d=>events.filter(e=>e.data_inicio<=d&&e.data_fim>=d);
 const holsOn=d=>(hol[d]||[]).filter(h=>showHol[h.kind]);
 const monthEvents=events.filter(e=>e.data_fim>=first&&e.data_inicio<=last);
 // conflito: 2+ férias ativas no mesmo dia
 const conflictDays=useMemo(()=>{const s=new Set();cells.forEach(d=>{if(d&&onDay(d).filter(e=>e.tipo==='ferias').length>1)s.add(d)});return s},[cells,events]);
 const openNew=(d)=>{setMsg('');setForm({...EMPTY,data_inicio:d||first,data_fim:d||first})};
 const openEdit=e=>{setMsg('');setForm({id:e.id,tipo:e.tipo,pessoa_id:e.pessoa_id||'',titulo:e.titulo,data_inicio:e.data_inicio,data_fim:e.data_fim,status:e.status,observacoes:e.observacoes||''})};
 const save=async ev=>{ev.preventDefault();setMsg('');
  if(form.data_fim<form.data_inicio){setMsg('A data final não pode ser anterior à inicial.');return}
  const titulo=form.titulo.trim()||`${TIPOS[form.tipo]}${form.pessoa_id?' — '+pname(form.pessoa_id):''}`;
  const row={tipo:form.tipo,pessoa_id:form.pessoa_id||null,titulo,data_inicio:form.data_inicio,data_fim:form.data_fim,status:form.status,observacoes:form.observacoes.trim()||null,updated_at:new Date().toISOString()};
  setBusy(true);
  const {error:er}=form.id?await supabase.from('calendario_eventos').update(row).eq('id',form.id):await supabase.from('calendario_eventos').insert(row);
  setBusy(false);
  if(er){setMsg('Não foi possível salvar. Confira suas permissões.');return}
  setForm(null);load();
 };
 const remove=async()=>{if(!form?.id||!window.confirm('Excluir este lançamento?'))return;setBusy(true);const {error:er}=await supabase.from('calendario_eventos').delete().eq('id',form.id);setBusy(false);if(er){setMsg('Não foi possível excluir.');return}setForm(null);load()};
 const upcoming=monthEvents.filter(e=>e.tipo==='ferias');
 const monthHols=Object.values(hol).flat().filter(h=>h.date>=first&&h.date<=last&&showHol[h.kind]).sort((a,b)=>a.date.localeCompare(b.date));
 const selEvents=selected?onDay(selected):[];
 return <section className="calPage">
  <div className="calBar">
   <div className="calNav"><button className="secondary" onClick={()=>go(-1)} aria-label="Mês anterior">‹</button><h2>{MESES[m]} {y}</h2><button className="secondary" onClick={()=>go(1)} aria-label="Próximo mês">›</button><button className="secondary" onClick={()=>{setY(today.getFullYear());setM(today.getMonth())}}>Hoje</button></div>
   <div className="calTools">
    <label className="calChk"><input type="checkbox" checked={showHol.nacional} onChange={e=>setShowHol({...showHol,nacional:e.target.checked})}/><i className="lg nac"/>Feriados nacionais</label>
    <label className="calChk"><input type="checkbox" checked={showHol.mundial} onChange={e=>setShowHol({...showHol,mundial:e.target.checked})}/><i className="lg mun"/>Datas mundiais</label>
    <button className="primary" onClick={()=>openNew()}><Ico name="plus" size={16}/> Lançar férias/ausência</button>
   </div>
  </div>
  {error&&<div className="notice">{error}</div>}
  <div className="calLayout">
   <div className="calGrid" role="grid" aria-label={`Calendário de ${MESES[m]} ${y}`}>
    {DOW.map(d=><div key={d} className="calDow">{d}</div>)}
    {cells.map((d,i)=>{if(!d)return <div key={i} className="calCell empty"/>;
     const hs=holsOn(d),ev=onDay(d),dow=new Date(d+'T12:00:00').getDay();
     return <button key={d} type="button" onClick={()=>setSelected(d)} className={'calCell'+(d===todayIso?' today':'')+(dow===0||dow===6?' wk':'')+(hs.some(h=>h.kind==='nacional')?' hNac':'')+(conflictDays.has(d)?' conflict':'')+(selected===d?' sel':'')}>
      <span className="calNum">{Number(d.slice(8))}</span>
      {hs.slice(0,2).map(h=><span key={h.name} className={'calHol '+(h.kind==='nacional'?'nac':'mun')} title={h.name}>{h.name}</span>)}
      {ev.slice(0,3).map(e=><span key={e.id} className={'calEv t-'+e.tipo} title={`${e.titulo}${e.pessoa_id?' · '+pname(e.pessoa_id):''}`}>{e.pessoa_id?pname(e.pessoa_id).split(' ')[0]:e.titulo}</span>)}
      {ev.length>3&&<span className="calMore">+{ev.length-3}</span>}
     </button>})}
   </div>
   <aside className="calSide">
    {selected&&<div className="calCard"><h3>{fmt(selected)}</h3>
     {holsOn(selected).map(h=><p key={h.name} className={'calLine '+(h.kind==='nacional'?'nac':'mun')}>{h.kind==='nacional'?'Feriado nacional':'Data mundial'}: {h.name}</p>)}
     {selEvents.map(e=><button key={e.id} className="calItem" onClick={()=>openEdit(e)}><b>{e.pessoa_id?pname(e.pessoa_id):e.titulo}</b><small>{TIPOS[e.tipo]} · {fmt(e.data_inicio)} a {fmt(e.data_fim)}</small></button>)}
     {!selEvents.length&&!holsOn(selected).length&&<p className="muted">Sem lançamentos neste dia.</p>}
     {conflictDays.has(selected)&&<p className="calWarn">Atenção: mais de uma pessoa em férias neste dia.</p>}
     <button className="secondary" onClick={()=>openNew(selected)}>Lançar neste dia</button></div>}
    <div className="calCard"><h3>Férias do mês</h3>{loading?<p className="muted">Carregando…</p>:!upcoming.length?<p className="muted">Nenhuma férias neste mês.</p>:upcoming.map(e=><button key={e.id} className="calItem" onClick={()=>openEdit(e)}><b>{pname(e.pessoa_id)}</b><small>{pjob(e.pessoa_id)?pjob(e.pessoa_id)+' · ':''}{fmt(e.data_inicio)} a {fmt(e.data_fim)} · {STATUS[e.status]}</small></button>)}</div>
    <div className="calCard"><h3>Feriados e datas do mês</h3>{!monthHols.length?<p className="muted">Nenhuma data neste mês.</p>:monthHols.map(h=><p key={h.date+h.name} className={'calLine '+(h.kind==='nacional'?'nac':'mun')}><b>{h.date.slice(8)}</b> {h.name}</p>)}</div>
   </aside>
  </div>
  {form&&<div className="modalWrap" onClick={()=>setForm(null)}><div className="modal" style={{maxWidth:520}} onClick={e=>e.stopPropagation()}>
   <div className="modalHead"><div><h2>{form.id?'Editar lançamento':'Novo lançamento'}</h2><span>Férias da equipe e secretárias</span></div><button onClick={()=>setForm(null)}>×</button></div>
   <form className="userForm" onSubmit={save}>
    <label>Tipo<select value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>{Object.entries(TIPOS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Pessoa<select value={form.pessoa_id} onChange={e=>setForm({...form,pessoa_id:e.target.value})} required={form.tipo!=='evento'}><option value="">Selecione…</option>{people.map(p=><option key={p.id} value={p.id}>{p.full_name}{p.job_title?' — '+p.job_title:''}</option>)}</select></label>
    <label>Descrição (opcional)<input value={form.titulo} maxLength={160} onChange={e=>setForm({...form,titulo:e.target.value})}/></label>
    <div className="calTwo"><label>Início<input type="date" required value={form.data_inicio} onChange={e=>setForm({...form,data_inicio:e.target.value,data_fim:form.data_fim<e.target.value?e.target.value:form.data_fim})}/></label><label>Fim<input type="date" required min={form.data_inicio} value={form.data_fim} onChange={e=>setForm({...form,data_fim:e.target.value})}/></label></div>
    <label>Situação<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Observações<textarea rows={2} value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})}/></label>
    {msg&&<div className="notice">{msg}</div>}
    <div className="formActions">{form.id&&<button type="button" className="secondary" onClick={remove} disabled={busy}>Excluir</button>}<button type="button" className="secondary" onClick={()=>setForm(null)}>Cancelar</button><button className="primary" disabled={busy}>{busy?'Salvando…':'Salvar'}</button></div>
   </form></div></div>}
 </section>
}
