import { supabase } from '../lib/supabase'
import type {
  EloRankingRow,
  MonthlyRankingRow,
  Profile,
  RankTier,
  WeeklyChampion,
  WeeklyRankingRow,
} from '../types/database'

const MAX_AVATAR_BYTES = 11 * 1024 * 1024 // 11MB
const ALLOWED_AVATAR_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]

export async function fetchWeeklyRanking(): Promise<WeeklyRankingRow[]> {
  const { data, error } = await supabase
    .from('weekly_ranking')
    .select('*')
    .order('points', { ascending: false })
    .order('nickname', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as WeeklyRankingRow[]
}

export async function fetchMonthlyRanking(): Promise<MonthlyRankingRow[]> {
  const { data, error } = await supabase
    .from('monthly_ranking')
    .select('*')
    .order('points', { ascending: false })
    .order('nickname', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as MonthlyRankingRow[]
}

export async function fetchEloRanking(): Promise<EloRankingRow[]> {
  const { data, error } = await supabase
    .from('elo_ranking')
    .select('*')
    .order('rank_order', { ascending: false })
    .order('wins_in_tier', { ascending: false })
    .order('loss_streak', { ascending: true })
    .order('total_weekly_wins', { ascending: false })
    .order('nickname', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as EloRankingRow[]
}

export async function fetchRankTiers(): Promise<RankTier[]> {
  const { data, error } = await supabase
    .from('rank_tiers')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as RankTier[]
}

export async function fetchWeeklyChampions(): Promise<WeeklyChampion[]> {
  const { data, error } = await supabase
    .from('weekly_champions')
    .select('*, champion:profiles(id, full_name, nickname, avatar_url)')
    .order('week_key', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as WeeklyChampion[]
}

export async function fetchAllPlayers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'player')
    .order('active', { ascending: false })
    .order('nickname', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as Profile[]
}

export async function addPointToPlayer(playerId: string): Promise<void> {
  const { error } = await supabase.from('point_events').insert({
    player_id: playerId,
    points: 1,
  })
  if (error) throw new Error(error.message)
}

export async function removeLastWeeklyPoint(
  playerId: string,
  weekKey: string,
): Promise<boolean> {
  const { data: latest, error: fetchError } = await supabase
    .from('point_events')
    .select('id')
    .eq('player_id', playerId)
    .eq('week_key', weekKey)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (fetchError) throw new Error(fetchError.message)
  if (!latest) return false

  const { error: deleteError } = await supabase
    .from('point_events')
    .delete()
    .eq('id', latest.id)

  if (deleteError) throw new Error(deleteError.message)
  return true
}

export async function saveWeeklyChampion(input: {
  weekKey: string
  championId: string
  wasTiebreaker: boolean
  notes?: string
}): Promise<void> {
  const { error } = await supabase.from('weekly_champions').upsert(
    {
      week_key: input.weekKey,
      champion_id: input.championId,
      was_tiebreaker: input.wasTiebreaker,
      notes: input.notes?.trim() || null,
    },
    { onConflict: 'week_key' },
  )
  if (error) throw new Error(error.message)
}

export async function deleteWeeklyChampion(weekKey: string): Promise<void> {
  const { error } = await supabase
    .from('weekly_champions')
    .delete()
    .eq('week_key', weekKey)
  if (error) throw new Error(error.message)
}

export async function deletePlayerAccount(playerId: string): Promise<void> {
  const { data: files } = await supabase.storage.from('avatars').list(playerId)
  if (files && files.length > 0) {
    const paths = files.map((file) => `${playerId}/${file.name}`)
    await supabase.storage.from('avatars').remove(paths)
  }

  const { error } = await supabase.rpc('admin_delete_player', {
    target_player_id: playerId,
  })
  if (error) throw new Error(error.message)
}

export async function updateProfileData(
  userId: string,
  updates: {
    full_name?: string
    nickname?: string
    avatar_url?: string | null
    active?: boolean
  },
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
  if (error) throw new Error(error.message)
}

export async function uploadUserAvatar(
  userId: string,
  file: File,
): Promise<string> {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    throw new Error('Formato inválido. Use PNG, JPG, WebP ou GIF.')
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('A imagem deve ter no máximo 11 MB.')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'webp'
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    })

  if (uploadError) throw new Error(uploadError.message)

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath)
  const publicUrl = data.publicUrl

  await updateProfileData(userId, { avatar_url: publicUrl })
  return publicUrl
}
