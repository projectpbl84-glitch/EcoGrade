
import { supabase } from './supabase'

export type TeacherRecyclingItem = {
  id: string
  student_name: string
  class_name: string
  station_name: string
  material_name: string
  weight_kg: number
  points_per_kg: number
  points_awarded: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  confirmed_at: string | null
}

export async function getTeacherRecycling() {
  const { data, error } = await supabase.rpc(
    'get_teacher_recycling'
  )

  if (error) throw error

  return (data ?? []) as TeacherRecyclingItem[]
}

export async function approveRecycling(
  id: string,
  weight: number
) {
  const { data, error } = await supabase.rpc(
    'approve_recycling',
    {
      p_submission_id: id,
      p_actual_weight: weight
    }
  )

  if (error) throw error

  return data as number
}

export async function rejectRecycling(
  id: string,
  reason: string
) {
  const { error } = await supabase.rpc(
    'reject_recycling',
    {
      p_submission_id: id,
      p_reason: reason
    }
  )

  if (error) throw error
}
