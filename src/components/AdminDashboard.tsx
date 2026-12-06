import { useEffect, useState } from 'react'
import { Leaf, Users, GraduationCap, School, Recycle, Target, Gift, Coins, RefreshCw, Trophy, BarChart3 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import './AdminDashboard.css'

type Overview = {
  school_name: string; students: number; teachers: number; classes: number;
  stations: number; quests: number; rewards: number; total_recycled_kg: number;
  total_points_earned: number; pending_recycling: number; pending_quests: number;
  pending_rewards: number; materials: {name: string; weight_kg: number; points: number}[]
}
type ClassRow = {class_name: string; students: number; points: number}
const fmt = (n: number) => Number(n).toLocaleString('ru-RU', {maximumFractionDigits: 3})
export default function AdminDashboard() {
  const [data, setData] = useState<Overview | null>(null)
  const [ranking, setRanking] = useState<ClassRow[]>([])
  const [tab, setTab] = useState<'overview' | 'ranking' | 'analytics'>('overview')
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [a, b] = await Promise.all([supabase.rpc('get_admin_overview'), supabase.rpc('get_class_leaderboard')])
        if (a.error) throw a.error
        if (b.error) throw b.error
        if (active) { setData(a.data as Overview); setRanking((b.data ?? []) as ClassRow[]) }
      } catch { if (active) setError('Не удалось загрузить данные. Проверь доступ и подключение.') }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [revision])
  const stats = data ? [
    {label:'Ученики', value:data.students, Icon:Users}, {label:'Учителя',value:data.teachers,Icon:GraduationCap},
    {label:'Классы',value:data.classes,Icon:School}, {label:'Станции',value:data.stations,Icon:Recycle},
    {label:'Задания',value:data.quests,Icon:Target}, {label:'Награды',value:data.rewards,Icon:Gift}
  ] : []
  return <main className="ad-main">
    <header className="ad-hero"><Leaf size={36}/><div><small>ECOGRADE · ADMIN</small><h1>Центр управления</h1><p>{data?.school_name ?? 'Школьная экосистема'}</p></div><button disabled={loading} onClick={() => {setLoading(true);setError('');setRevision(v=>v+1)}} aria-label="Обновить"><RefreshCw size={20}/></button></header>
    <nav className="ad-nav" aria-label="Разделы администратора">
      <button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}><School size={18}/>Обзор</button>
      <button className={tab==='ranking'?'active':''} onClick={()=>setTab('ranking')}><Trophy size={18}/>EcoBattle</button>
      <button className={tab==='analytics'?'active':''} onClick={()=>setTab('analytics')}><BarChart3 size={18}/>Аналитика</button>
    </nav>
    {error && <p className="ad-error" role="alert">{error}</p>}
    {loading && <p role="status">Загрузка данных...</p>}
    {!loading && !error && data && <>
      {tab==='overview' && <><section className="ad-grid">{stats.map(({label,value,Icon})=><article className="ad-card" key={label}><Icon size={24}/><strong>{fmt(value)}</strong><span>{label}</span></article>)}</section>
      <section className="ad-impact"><article><Recycle/><strong>{fmt(data.total_recycled_kg)} кг</strong><span>Принято вторсырья</span></article><article><Coins/><strong>{fmt(data.total_points_earned)} EP</strong><span>Всего заработано</span></article></section>
      <section className="ad-panel"><h2>Требуют внимания</h2>{[['Заявки EcoStation',data.pending_recycling],['Задания EcoQuest',data.pending_quests],['Покупки EcoStore',data.pending_rewards]].map(([label,value])=><div className="ad-line" key={label}><span>{label}</span><b>{value}</b></div>)}</section></>}
      {tab==='ranking' && <section className="ad-panel"><h2>EcoBattle · рейтинг классов</h2><p>По сумме заработанных EP активных учеников.</p>{ranking.length===0 && <p>Нет классов</p>}{ranking.map((r,i)=><div className="ad-line" key={r.class_name}><span><b>{i+1}. {r.class_name}</b><small> · {r.students} уч.</small></span><b>{fmt(r.points)} EP</b></div>)}</section>}
      {tab==='analytics' && <section className="ad-panel"><h2>Собранное вторсырьё</h2><p>Только подтверждённые заявки.</p><h3>{fmt(data.total_recycled_kg)} кг всего</h3>{data.materials.length===0 && <p>Нет подтверждённых заявок</p>}{data.materials.map(m=><article className="ad-material" key={m.name}><div className="ad-line"><b>{m.name}</b><span>{fmt(m.weight_kg)} кг · {fmt(m.points)} EP</span></div><div className="ad-track"><div style={{width:`${data.total_recycled_kg>0?Math.min(100,100*m.weight_kg/data.total_recycled_kg):0}%`}}/></div></article>)}</section>}
    </>}
  </main>
}
