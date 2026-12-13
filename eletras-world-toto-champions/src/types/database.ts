export type UserRole = 'player' | 'admin'

export interface Profile {
  id: string
  full_name: string
  nickname: string
  avatar_url: string | null
  role: UserRole
  active: boolean
  created_at: string
  updated_at: string
}

export interface RankTier {
  slug: string
  name: string
  min_points: number
  wins_to_promote: number | null
  color_hex: string
  sort_order: number
}

export interface WeeklyRankingRow {
  position: number
  player_id: string
  full_name: string
  nickname: string
  avatar_url: string | null
  points: number
  week_key: string
}

export interface MonthlyRankingRow {
  position: number
  player_id: string
  full_name: string
  nickname: string
  avatar_url: string | null
  points: number
  month_key: string
}

export interface EloRankingRow {
  position: number
  player_id: string
  full_name: string
  nickname: string
  avatar_url: string | null
  rank_order: number
  rank_slug: string
  rank_name: string
  rank_color: string
  wins_in_tier: number
  wins_to_promote: number | null
  next_tier_name: string | null
  loss_streak: number
  protection_max: number
  total_weekly_wins: number
  season_start: string
}

export interface WeeklyChampion {
  week_key: string
  champion_id: string
  was_tiebreaker: boolean
  notes: string | null
  created_at: string
  champion?: Pick<Profile, 'id' | 'full_name' | 'nickname' | 'avatar_url'>
}