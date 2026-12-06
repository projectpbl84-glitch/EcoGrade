
import { supabase } from './supabase'

// ==========================================
// ECOGRADE API v1.0
// ==========================================

export type Quest = {
  id: string
  title: string
  description: string | null
  points: number
  icon: string | null
  deadline: string | null
}

export type Reward = {
  id: string
  title: string
  description: string | null
  price: number
  stock: number | null
  icon: string | null
}

export type QuestCompletion = {
  id: string
  quest_id: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export type Transaction = {
  id: string
  amount: number
  type: string
  description: string
  created_at: string
}

export type Notification = {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export type Redemption = {
  id: string
  reward_id: string
  points_spent: number
  status: string
  created_at: string
}

export type StudentProfile = {
  id: string
  full_name: string
  school_id: string
  class_id: string | null
  role: string
  balance: number
  total_earned: number
}

// ==========================================
// ПРОФИЛЬ УЧЕНИКА
// ==========================================

export async function getStudentProfile() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser()

  if (authError) throw authError

  if (!authData.user) {
    throw new Error('Пользователь не авторизован')
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, full_name, school_id, class_id, role, balance, total_earned'
    )
    .eq('id', authData.user.id)
    .eq('role', 'student')
    .single()

  if (error) throw error

  return data as StudentProfile
}

// ==========================================
// ECOQUEST
// ==========================================

export async function getQuests() {
  const { data, error } = await supabase
    .from('quests')
    .select(
      'id, title, description, points, icon, deadline'
    )
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (error) throw error

  return (data ?? []) as Quest[]
}

export async function getQuestCompletions(
  userId: string
) {
  const { data, error } = await supabase
    .from('quest_completions')
    .select('id, quest_id, status, created_at')
    .eq('student_id', userId)

  if (error) throw error

  return (data ?? []) as QuestCompletion[]
}

export async function submitQuest(questId: string) {
  const { data, error } = await supabase.rpc(
    'submit_quest',
    {
      p_quest_id: questId
    }
  )

  if (error) throw error

  return data as string
}

// ==========================================
// ECOSTORE
// ==========================================

export async function getRewards() {
  const { data, error } = await supabase
    .from('rewards')
    .select(
      'id, title, description, price, stock, icon'
    )
    .eq('is_active', true)
    .order('price', { ascending: true })

  if (error) throw error

  return (data ?? []) as Reward[]
}

export async function redeemReward(rewardId: string) {
  const { data, error } = await supabase.rpc(
    'redeem_reward',
    {
      p_reward_id: rewardId
    }
  )

  if (error) throw error

  return data as string
}

export async function getRedemptions(userId: string) {
  const { data, error } = await supabase
    .from('redemptions')
    .select(
      'id, reward_id, points_spent, status, created_at'
    )
    .eq('student_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []) as Redemption[]
}

// ==========================================
// ИСТОРИЯ ECOPOINTS
// ==========================================

export async function getTransactions(userId: string) {
  const { data, error } = await supabase
    .from('transactions')
    .select(
      'id, amount, type, description, created_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) throw error

  return (data ?? []) as Transaction[]
}

// ==========================================
// УВЕДОМЛЕНИЯ
// ==========================================

export async function getNotifications(userId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, title, message, is_read, created_at'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) throw error

  return (data ?? []) as Notification[]
}

// ==========================================
// ЗАГРУЗКА ДАННЫХ ПРИЛОЖЕНИЯ
// ==========================================

export async function getStudentData() {
  const profile = await getStudentProfile()

  const [
    quests,
    completions,
    rewards,
    redemptions,
    transactions,
    notifications
  ] = await Promise.all([
    getQuests(),
    getQuestCompletions(profile.id),
    getRewards(),
    getRedemptions(profile.id),
    getTransactions(profile.id),
    getNotifications(profile.id)
  ])

  return {
    profile,
    quests,
    completions,
    rewards,
    redemptions,
    transactions,
    notifications
  }
}

// ==========================================
// ОБРАБОТКА ОШИБОК
// ==========================================

export function getEcoError(error: unknown): string {
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error
      ? String(error.message)
      : ''

  const errors: Record<string, string> = {
    'Access denied':
      'Недостаточно прав для выполнения операции.',

    'Quest unavailable':
      'Задание больше недоступно.',

    'Quest already submitted':
      'Ты уже отправил это задание.',

    'Insufficient EcoPoints':
      'Недостаточно EcoPoints.',

    'Reward unavailable':
      'Награда недоступна.',

    'Reward out of stock':
      'Эта награда закончилась.',

    'Reward already redeemed':
      'Ты уже запросил эту награду.',

    'Already processed':
      'Заявка уже обработана.'
  }

  return errors[message] ??
    'Не удалось выполнить операцию. Попробуй ещё раз.'
}
