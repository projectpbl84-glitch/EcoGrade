
import { supabase } from './supabase'

export type TeacherQuest = {
  id: string
  student_name: string
  class_name: string
  quest_title: string
  quest_description: string | null
  points: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  confirmed_at: string | null
}

export async function getTeacherQuests() {
  const { data, error } = await supabase.rpc(
    'get_teacher_quests'
  )

  if (error) throw error

  return (data ?? []) as TeacherQuest[]
}

export async function approveQuest(id: string) {
  const { data, error } = await supabase.rpc(
    'approve_quest',
    {
      p_completion_id: id
    }
  )

  if (error) throw error

  return data as number
}

export async function rejectQuest(
  id: string,
  reason: string
) {
  const { error } = await supabase.rpc(
    'reject_quest',
    {
      p_completion_id: id,
      p_reason: reason.trim()
    }
  )

  if (error) throw error
}
