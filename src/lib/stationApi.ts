
import { supabase } from './supabase'

export type Station = {
  id: string
  name: string
  location: string | null
}

export type Material = {
  id: string
  name: string
  description: string | null
  points_per_kg: number
  icon: string | null
}

export type RecyclingSubmission = {
  id: string
  station_name: string
  material_name: string
  weight_kg: number
  points_awarded: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export function parseStationCode(raw: string) {
  const code = raw.trim().replace(
    /^ecograde:station:/i,
    ''
  )

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  if (!uuidPattern.test(code)) {
    throw new Error('Некорректный QR-код EcoStation')
  }

  return code.toLowerCase()
}

export async function getStationByCode(raw: string) {
  const code = parseStationCode(raw)

  const { data, error } = await supabase.rpc(
    'get_station_by_code',
    {
      p_station_code: code
    }
  )

  if (error) throw error

  const stations = (data ?? []) as Station[]

  if (!stations.length) {
    throw new Error('Станция недоступна')
  }

  return stations[0]
}

export async function getMaterials() {
  const { data, error } = await supabase.rpc(
    'get_recycling_materials'
  )

  if (error) throw error

  return (data ?? []) as Material[]
}

export async function getMyRecycling() {
  const { data, error } = await supabase.rpc(
    'get_my_recycling'
  )

  if (error) throw error

  return (data ?? []) as RecyclingSubmission[]
}

export async function submitRecycling(
  stationCode: string,
  materialId: string,
  weightKg: number
) {
  const code = parseStationCode(stationCode)

  if (
    !Number.isFinite(weightKg) ||
    weightKg < 0.1 ||
    weightKg > 50
  ) {
    throw new Error('Допустимый вес: от 0,1 до 50 кг')
  }

  const { data, error } = await supabase.rpc(
    'submit_recycling',
    {
      p_station_code: code,
      p_material_id: materialId,
      p_weight_kg: weightKg
    }
  )

  if (error) throw error

  return data as string
}
