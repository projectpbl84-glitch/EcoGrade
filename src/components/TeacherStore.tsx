import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import './TeacherDashboard.css'
type Item = { id:string; student_name:string; class_name:string; reward_title:string; points_spent:number; status:string; created_at:string }
const labels: Record<string,string> = {pending:'На проверке',approved:'Подтверждено',completed:'Получено',refunded:'Отклонено · баллы возвращены',rejected:'Отклонено'}
export default function TeacherStore({onClose}:{onClose:()=>void}) {
 const [items,setItems]=useState<Item[]>([])
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [all,setAll]=useState(false)
 const [selected,setSelected]=useState<Item|null>(null)
 const [reason,setReason]=useState('')
 const lock=useRef(false)
 async function refresh(){
  setLoading(true); setError('')
  try { const {data,error:e}=await supabase.rpc('get_teacher_redemptions'); if(e) throw e; setItems((data??[]) as Item[]) }
  catch {setError('Не удалось загрузить заявки EcoStore.')}
  finally {setLoading(false)}
 }
 useEffect(()=>{void refresh()},[])
 async function process(item:Item,accept:boolean){
  if(lock.current || loading) return
  if(accept && !window.confirm('Подтвердить награду?')) return
  lock.current=true; setBusy(true); setError('')
  try {const {error:e}=await supabase.rpc('process_teacher_redemption',{p_id:item.id,p_accept:accept,p_reason:accept?'':reason.trim()}); if(e) throw e; setSelected(null); setReason(''); await refresh()}
  catch {await refresh(); setError('Не удалось обработать заявку. Проверь её статус перед повтором.')}
  finally {lock.current=false;setBusy(false)}
 }
 const visible=items.filter(i=>all||i.status==='pending')
 return <main className="teacher-dashboard">
  <button className="teacher-approve" disabled={busy} onClick={onClose}>← Кабинет учителя</button>
  <header className="teacher-hero"><div><small>ECOGRADE · TEACHER</small><h1>EcoStore</h1><p>Заявки на обмен баллов</p></div></header>
  <section className="teacher-heading"><h2>На проверке: {items.filter(i=>i.status==='pending').length}</h2><button className="teacher-refresh" disabled={busy||loading} onClick={()=>void refresh()} aria-label="Обновить">↻</button></section>
  <div className="teacher-filters"><button className={!all?'active':''} onClick={()=>setAll(false)}>На проверке</button><button className={all?'active':''} onClick={()=>setAll(true)}>Все заявки</button></div>
  {error&&<p className="teacher-error" role="alert">{error}</p>}
  {loading?<p className="teacher-empty">Загрузка...</p>:visible.length===0?<p className="teacher-empty">Заявок нет</p>:visible.map(i=><article className="teacher-quest" key={i.id}>
   <div className="teacher-student"><div className="teacher-student-info"><h3>{i.student_name}</h3><p>{i.class_name}</p></div><span className={'teacher-status '+(i.status==='refunded'?'rejected':i.status)}>{labels[i.status]??i.status}</span></div>
   <div className="teacher-quest-body"><h3>{i.reward_title}</h3><div className="teacher-quest-meta"><strong>{i.points_spent} EP</strong><small>{new Date(i.created_at).toLocaleString('ru-RU')}</small></div></div>
   {i.status==='pending'&&<div className="teacher-actions"><button className="teacher-approve" disabled={busy||loading} onClick={()=>void process(i,true)}>Подтвердить</button><button className="teacher-reject" disabled={busy||loading} onClick={()=>{setSelected(i);setReason('')}}>Отклонить</button></div>}
  </article>)}
  {selected&&<div className="teacher-overlay"><section className="teacher-modal" role="dialog" aria-modal="true" aria-label="Отклонение награды"><h2>Отклонить награду</h2><p>Баллы будут возвращены ученику.</p><label htmlFor="store-reason">Причина</label><textarea id="store-reason" maxLength={500} value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/>{error&&<p role="alert">{error}</p>}<button className="teacher-reject" disabled={busy||loading||reason.trim().length<3} onClick={()=>void process(selected,false)}>Отклонить и вернуть EP</button><button className="teacher-approve" disabled={busy} onClick={()=>setSelected(null)}>Отмена</button></section></div>}
 </main>
}
