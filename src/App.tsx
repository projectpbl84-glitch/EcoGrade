
import { useState, useEffect, useRef } from 'react'
import {
  Leaf, Home, Target, Gift, Trophy, User,
  Bell, Recycle, ScanLine, TreeDeciduous,
  Coins, ArrowUpRight, Flame, ChevronRight,
  RefreshCw, CheckCircle2,
  X, History, Sprout
} from 'lucide-react'
import './App.css'
import { getStudentData, submitQuest, redeemReward, getEcoError } from './lib/ecoApi'
import EcoStation from './components/EcoStation'
import { supabase } from './lib/supabase'
import { getMyRecycling } from './lib/stationApi'
type ClassRank = { class_name: string; students: number; points: number }
type RecyclingHistory = Awaited<ReturnType<typeof getMyRecycling>>
type ServerData = Awaited<ReturnType<typeof getStudentData>>

type Page = 'home' | 'quests' | 'store' | 'ranking' | 'profile'


const navigation = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'quests', label: 'Задания', icon: Target },
  { id: 'store', label: 'Награды', icon: Gift },
  { id: 'ranking', label: 'Рейтинг', icon: Trophy },
  { id: 'profile', label: 'Профиль', icon: User }
] as const

function App() {
  const [page, setPage] = useState<Page>('home')
  const [server, setServer] = useState<ServerData | null>(null)
  const [modal, setModal] = useState<'notifications' | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [stationOpen, setStationOpen] = useState(false)
  const [ranking, setRanking] = useState<ClassRank[] | null>(null)
  const [recycling, setRecycling] = useState<RecyclingHistory | null>(null)
  const [statsError, setStatsError] = useState('')
  const lock = useRef(false)
  const request = useRef(0)

  async function refresh() {
    const id = ++request.current
    setError('')
    try {
      const result = await getStudentData()
      if (id === request.current) setServer(result)
      const [ranks, history] = await Promise.allSettled([
        supabase.rpc('get_class_leaderboard'), getMyRecycling()
      ])
      if (id !== request.current) return
      const rankOk = ranks.status === 'fulfilled' && !ranks.value.error
      if (ranks.status === 'fulfilled' && !ranks.value.error) {
        setRanking((ranks.value.data ?? []) as ClassRank[])
      } else setRanking(null)
      if (history.status === 'fulfilled') setRecycling(history.value)
      else setRecycling(null)
      setStatsError(!rankOk || history.status === 'rejected' ? 'Не удалось загрузить часть статистики. Обнови данные.' : '')
    } catch (e) {
      if (id === request.current) setError(getEcoError(e))
    }
  }

  useEffect(() => {
    void refresh()
    return () => { request.current++ }
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3500)

    return () => clearTimeout(timer)
  }, [message])

  async function runAction(action?: () => Promise<string>, success?: string) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      if (action) {
        await action()
        setMessage(success ?? 'Операция выполнена')
      }
      await refresh()
    } catch (e) {
      setMessage(getEcoError(e))
      await refresh()
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function navigate(next: Page) {
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (stationOpen) {
    return (
      <EcoStation
        onClose={() => { setStationOpen(false); void refresh() }}
      />
    )
  }
  if (!server) return (
    <div className="app"><main className="content">
      <h1>EcoGrade</h1>
      <p role="status">{error || 'Загрузка данных из Supabase...'}</p>
      {error && <button className="primary-button" disabled={busy} onClick={() => void runAction()}>Повторить</button>}
    </main></div>
  )

  const { profile, quests, rewards, completions, redemptions, transactions, notifications } = server
  const data = {
    balance: profile.balance,
    earned: profile.total_earned,
    completed: completions.filter(c => c.status === 'approved'),
    history: transactions.map(t => ({ id: t.id, name: t.description, points: t.amount, date: new Date(t.created_at).toLocaleDateString('ru-RU') }))
  }
  const approvedRecycling = recycling?.filter(item => item.status === 'approved')
  const recycledKg = approvedRecycling?.reduce((sum, item) => sum + Number(item.weight_kg), 0)
  const level = Math.floor(data.earned / 250) + 1
  const progress = (data.earned % 250) / 250 * 100
  const questStatus = (id: string) => completions.find(c => c.quest_id === id)?.status
  const completeQuest = (id: string) => runAction(() => submitQuest(id), 'Задание отправлено на проверку')
  const buyReward = (id: string) => runAction(() => redeemReward(id), 'Заявка на награду создана')

  return (
    <div className="app">

      <header className="header">
        <button
          className="brand"
          onClick={() => navigate('home')}
        >
          <span className="brand-icon">
            <Leaf size={23} />
          </span>
          Eco<span>Grade</span>
        </button>

        <button
          className="icon-button"
          aria-label="Уведомления"
          onClick={() => setModal('notifications')}
        >
          <Bell size={22} />
        </button>
      </header>

      <main className="content" key={page}>

        <div className="demo-label">
          ДАННЫЕ SUPABASE
        </div>

        <button className="secondary-button" disabled={busy} onClick={() => void runAction()}><RefreshCw size={16} /> {busy ? 'Обработка...' : 'Обновить данные'}</button>
        {error && <p className="notice" role="alert">{error} Показаны последние загруженные данные.</p>}
        {statsError && <p className="notice" role="alert">{statsError}</p>}
        {page === 'home' && (
          <>
            <section className="greeting">
              <p>Твоя экологическая история</p>
              <h1>Привет, {profile.full_name}! 👋</h1>
              <p>Сделаем нашу школу чище вместе.</p>
            </section>

            <section className="balance-card">
              <div className="balance-top">
                <span>Твой баланс</span>
                <Coins size={25} />
              </div>
              <h2>{data.balance} <small>EP</small></h2>
              <div className="balance-bottom">
                <span>
                  <ArrowUpRight size={16} />
                  Всего заработано: {data.earned} EP
                </span>
              </div>
            </section>

            <section className="tree-card">
              <div className="section-heading">
                <div>
                  <h2>Твоё EcoTree</h2>
                  <p>Расти вместе с природой</p>
                </div>
                <span className="level-badge">
                  LVL {level}
                </span>
              </div>

              <div className="tree-scene">
                <div className="sun" />
                <div className="tree-glow" />
                <TreeDeciduous
                  className="tree"
                  size={145}
                  strokeWidth={1.4}
                  style={{
                    transform: `scale(${Math.min(1.3, 0.7 + level * 0.075)})`
                  }}
                />
                <div className="ground" />
                <Sprout className="small-plant left-plant" />
                <Sprout className="small-plant right-plant" />
              </div>

              <div className="progress-info">
                <strong>Экоактивист</strong>
                <span>{data.earned % 250} / 250 XP</span>
              </div>

              <div className="progress-track">
                <div style={{ width: `${progress}%` }} />
              </div>
            </section>

            <div className="stats-grid">
              <article className="stat-card">
                <Recycle color="#21864a" />
                <strong>{recycledKg === undefined ? "—" : `${recycledKg.toLocaleString('ru-RU')} кг`}</strong>
                <span>Сдано вторсырья</span>
              </article>

              <article className="stat-card">
                <Flame color="#ed963a" />
                <strong>{approvedRecycling?.length ?? "—"}</strong>
                <span>Подтверждённых сдач</span>
              </article>
            </div>

            <button
              className="primary-button"
              onClick={() => setStationOpen(true)}
            >
              <ScanLine size={22} />
              Сдать вторсырьё
              <ChevronRight size={19} />
            </button>

            <div className="section-heading">
              <h2>Твои задания</h2>
              <button
                className="text-button"
                onClick={() => navigate('quests')}
              >
                Все задания
              </button>
            </div>

            {quests.length === 0 && <p className="empty-state">Пока нет заданий.</p>}
            {quests.slice(0, 3).map(quest => (
              <article className="quest-card" key={quest.id}>
                <span className="emoji-box">🌱</span>
                <div className="card-info"><h3>{quest.title}</h3><p>{quest.description}</p></div>
                <button className="text-button" onClick={() => navigate('quests')}>+{quest.points} EP</button>
              </article>
            ))}
          </>
        )}

        {page === 'quests' && (
          <>
            <section className="greeting">
              <h1>EcoQuest</h1>
              <p>Выполняй задания и получай баллы.</p>
            </section>

            <div className="summary-card">
              <Target size={30} />
              <div>
                <h2>{data.completed.length} / {quests.length}</h2>
                <p>Заданий выполнено</p>
              </div>
            </div>

            <p className="notice">
              Баллы начисляются после подтверждения учителем.
            </p>

            {quests.length === 0 && <p className="empty-state">Пока нет заданий.</p>}
            {quests.map(quest => (
              <article className="item-card" key={quest.id}>
                <div className="item-row">
                  <span className="emoji-box">🌱</span>
                  <div className="card-info">
                    <h3>{quest.title}</h3>
                    <p>{quest.description}</p>
                  </div>
                  <strong className="points">
                    +{quest.points} EP
                  </strong>
                </div>

                <button
                  className="secondary-button"
                  disabled={busy || Boolean(error) || Boolean(questStatus(quest.id)) || Boolean(quest.deadline && Date.parse(quest.deadline) < Date.now())}
                  onClick={() => completeQuest(quest.id)}
                >
                  {questStatus(quest.id) === 'approved' ? '✓ Подтверждено' : questStatus(quest.id) === 'pending' ? 'На проверке' : questStatus(quest.id) === 'rejected' ? 'Отклонено' : quest.deadline && Date.parse(quest.deadline) < Date.now() ? 'Срок истёк' : 'Отправить на проверку'}
                </button>
              </article>
            ))}
          </>
        )}

        {page === 'store' && (
          <>
            <section className="greeting">
              <h1>EcoStore</h1>
              <p>Обменивай баллы на возможности.</p>
            </section>

            <div className="summary-card">
              <Coins size={32} />
              <div>
                <p>Доступный баланс</p>
                <h2>{data.balance} EP</h2>
              </div>
            </div>

            <p className="notice">
              Награды демонстрационные. Реальные привилегии
              требуют согласования со школой.
            </p>

            {rewards.length === 0 && <p className="empty-state">Пока нет наград.</p>}
            {rewards.map(reward => {
              const redemption = redemptions.find(r => r.reward_id === reward.id && ['pending', 'approved', 'completed'].includes(r.status))
              const purchased = Boolean(redemption)

              return (
                <article className="item-card" key={reward.id}>
                  <div className="item-row">
                    <span className="reward-icon">
                      <Gift size={26} />
                    </span>
                    <div className="card-info">
                      <h3>{reward.title}</h3>
                      <p>{reward.description}</p>
                    </div>
                  </div>

                  <button
                    className="secondary-button"
                    disabled={busy || Boolean(error) || purchased || data.balance < reward.price || reward.stock === 0}
                    onClick={() => buyReward(reward.id)}
                  >
                    {purchased
                      ? (redemption?.status === 'completed' ? '✓ Получено' : redemption?.status === 'approved' ? 'Подтверждено' : 'На проверке')
                      : reward.stock === 0 ? 'Нет в наличии'
                      : data.balance < reward.price
                        ? `Недостаточно баллов · ${reward.price} EP`
                        : `Обменять за ${reward.price} EP`}
                  </button>
                </article>
              )
            })}
          </>
        )}

        {page === 'ranking' && (
          <>
            <section className="greeting">
              <h1>EcoBattle</h1>
              <p>Экологическое соревнование классов.</p>
            </section>

            <div className="ranking-hero">
              <Trophy size={60} />
              <h2>Зелёная лига</h2>
              <p>Рейтинг школы по заработанным EcoPoints</p>
            </div>

            {ranking === null && <p className="notice">Рейтинг пока недоступен.</p>}
            {ranking?.length === 0 && <p className="empty-state">Пока нет классов.</p>}
            {ranking?.map((item, index) => (
              <article className="ranking-row" key={item.class_name}>
                <span className={`rank rank-${index}`}>
                  {index + 1}
                </span>
                <div className="card-info">
                  <h3>{item.class_name} класс</h3>
                  <p>Учеников: {item.students}</p>
                </div>
                <strong className="points">{item.points} EP</strong>
              </article>
            ))}
          </>
        )}

        {page === 'profile' && (
          <>
            <section className="profile-card">
              <div className="avatar">
                <User size={40} />
              </div>
              <h1>{profile.full_name}</h1>
              <p>Ученик EcoGrade</p>
              <span className="level-badge">
                Уровень {level}
              </span>
            </section>

            <div className="stats-grid">
              <article className="stat-card">
                <Coins color="#21864a" />
                <strong>{data.balance} EP</strong>
                <span>Баланс</span>
              </article>
              <article className="stat-card">
                <CheckCircle2 color="#21864a" />
                <strong>{data.completed.length}</strong>
                <span>Заданий выполнено</span>
              </article>
            </div>

            <div className="section-heading">
              <h2>История операций</h2>
              <History size={20} />
            </div>

            {data.history.length === 0 && (
              <div className="empty-state">
                Пока нет операций. Выполни первое задание!
              </div>
            )}

            {data.history.map((item) => (
              <article className="ranking-row" key={item.id}>
                <div className="card-info">
                  <h3>{item.name}</h3>
                  <p>{item.date}</p>
                </div>
                <strong className={item.points > 0 ? 'points' : 'negative'}>
                  {item.points > 0 ? '+' : ''}{item.points} EP
                </strong>
              </article>
            ))}
          </>
        )}

      </main>

      <nav className="bottom-nav">
        {navigation.map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={page === item.id ? 'nav-item active' : 'nav-item'}
              onClick={() => navigate(item.id)}
            >
              <Icon size={22} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {message && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          {message}
        </div>
      )}

      {modal && (
        <div className="modal-overlay">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Уведомления"
          >
            <button
              className="close-button"
              aria-label="Закрыть"
              onClick={() => setModal(null)}
            >
              <X />
            </button>

                <div className="modal-icon">
                  <Bell size={36} />
                </div>
                <h2>Уведомления</h2>
                {notifications.length === 0 && <p>Пока нет уведомлений.</p>}
                {notifications.map(n => <article className="item-card" key={n.id}><h3>{n.title}</h3><p>{n.message}</p><small>{new Date(n.created_at).toLocaleString('ru-RU')}</small></article>)}

            <button
              className="primary-button"
              onClick={() => setModal(null)}
            >
              Понятно
            </button>
          </section>
        </div>
      )}

    </div>
  )
}

export default App
