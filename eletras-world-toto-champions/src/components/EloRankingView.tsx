import { useState, type CSSProperties } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  Flame,
  Shield,
  ShieldCheck,
  Trophy,
} from 'lucide-react'
import type { EloRankingRow, RankTier } from '../types/database'
import { formatSeasonInfo, getCurrentBrazilSeasonStart } from '../utils/dates'
import { Avatar } from './Avatar'

const KNOWN_RANK_SLUGS = new Set([
  'ferro',
  'bronze',
  'prata',
  'ouro',
  'platina',
  'diamante',
  'ascendente',
  'imortal',
  'radiante',
])

function RankEmblem({
  slug,
  name,
  color,
  size = 'sm',
  className = '',
}: {
  slug: string
  name: string
  color: string
  size?: 'sm' | 'lg'
  className?: string
}) {
  if (KNOWN_RANK_SLUGS.has(slug)) {
    const dim = size === 'lg' ? 'h-14 w-14' : 'h-6 w-6'
    return (
      <img
        src={`/ranks/${slug}.png`}
        alt={`Elo ${name}`}
        className={`${dim} object-contain select-none ${className}`}
        style={{ filter: `drop-shadow(0 0 8px ${color}66)` }}
        loading="lazy"
      />
    )
  }

  return (
    <Shield
      className={size === 'lg' ? 'h-8 w-8' : 'h-4 w-4'}
      style={{ color }}
    />
  )
}

interface EloRankingViewProps {
  rows: EloRankingRow[]
  tiers: RankTier[]
}

export function EloRankingView({ rows, tiers }: EloRankingViewProps) {
  const [showLegend, setShowLegend] = useState(false)
  const seasonStart = rows[0]?.season_start ?? getCurrentBrazilSeasonStart()
  const season = formatSeasonInfo(seasonStart)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/35 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-300">
              <Flame className="h-3.5 w-3.5" />
              {season.label}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
              <CalendarClock className="h-3.5 w-3.5 text-purple-300" />
              Reset de ranks em {season.nextReset}
            </div>
          </div>
          <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
            Ranking de Elos
          </h2>
          <p className="text-sm text-slate-400">
            Evolua vencendo campeonatos semanais. A cada 3 meses todos voltam ao Ferro. Cada vitória renova a proteção contra 3 derrotas seguidas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowLegend((v) => !v)}
          aria-expanded={showLegend}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-purple-400/60 hover:bg-slate-900 active:scale-95 transition shrink-0"
        >
          Ver Tabela de Elos
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-300 ${
              showLegend ? 'rotate-180 text-purple-300' : ''
            }`}
          />
        </button>
      </div>

      {/* Legenda de todas as patentes (com abertura suave + efeito cascata por elo) */}
      {tiers.length > 0 && (
        <div
          data-no-tab-anim
          className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-out ${
            showLegend
              ? 'grid-rows-[1fr] opacity-100 translate-y-0'
              : 'grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none -mt-6'
          }`}
          aria-hidden={!showLegend}
        >
          <div className="overflow-hidden">
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:grid-cols-3 md:grid-cols-5">
              {tiers.map((tier, index) => {
                const nextTier = tiers[index + 1]
                const isRadiant = tier.slug === 'radiante'
                const cardStyle = {
                  borderColor: `${tier.color_hex}44`,
                  '--enter-delay': `${index * 55}ms`,
                  '--tier-glow': `${tier.color_hex}88`,
                } as CSSProperties

                return (
                  <div
                    key={`${tier.slug}-${showLegend ? 'open' : 'closed'}`}
                    className={`group elo-card-interactive flex flex-col items-center rounded-xl border bg-slate-950/90 p-3.5 text-center ${
                      showLegend ? 'elo-card-enter' : ''
                    } ${isRadiant ? 'elo-radiant-pulse' : ''}`}
                    style={cardStyle}
                  >
                    <div className="flex h-16 w-16 items-center justify-center transition-transform duration-300 group-hover:scale-115 group-hover:-rotate-6">
                      <RankEmblem
                        slug={tier.slug}
                        name={tier.name}
                        color={tier.color_hex}
                        size="lg"
                      />
                    </div>
                    <span
                      className="mt-1.5 text-xs font-extrabold uppercase tracking-wider transition-transform duration-300 group-hover:scale-105"
                      style={{ color: tier.color_hex }}
                    >
                      {tier.name}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-400">
                      {tier.wins_to_promote && nextTier
                        ? `${tier.wins_to_promote} ${
                            tier.wins_to_promote === 1 ? 'vitória' : 'vitórias'
                          } → ${nextTier.name}`
                        : 'Patente Máxima'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <Shield className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-slate-300">
            Nenhum jogador ranqueado ainda
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((player) => {
            const isMaxTier = player.wins_to_promote === null
            const needed = player.wins_to_promote ?? 1
            const winsRemaining = isMaxTier
              ? 0
              : Math.max(needed - player.wins_in_tier, 0)
            const progressPct = isMaxTier
              ? 100
              : Math.min(Math.round((player.wins_in_tier / needed) * 100), 100)

            const canDemote = player.rank_order > 1
            const protectionMax = player.protection_max || 3
            const shieldsLeft = Math.max(protectionMax - player.loss_streak, 0)
            const inDanger = canDemote && shieldsLeft === 1

            return (
              <div
                key={player.player_id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 transition hover:border-slate-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-slate-300">
                      {player.position}º
                    </span>

                    <Avatar
                      name={player.nickname}
                      url={player.avatar_url}
                      size="md"
                      ringColor={player.rank_color}
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white sm:text-base">
                        {player.nickname}
                      </p>
                      {player.nickname !== player.full_name && (
                        <p className="truncate text-xs text-slate-400">
                          {player.full_name}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="inline-flex items-center gap-2 rounded-xl border px-3 py-1 text-xs font-black uppercase tracking-wider"
                      style={{
                        color: player.rank_color,
                        backgroundColor: `${player.rank_color}18`,
                        borderColor: `${player.rank_color}55`,
                      }}
                    >
                      <RankEmblem
                        slug={player.rank_slug}
                        name={player.rank_name}
                        color={player.rank_color}
                        size="sm"
                      />
                      {player.rank_name}
                    </span>

                    <span
                      title="Total de campeonatos semanais vencidos"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-800 px-2.5 py-1 text-xs font-bold text-amber-300"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      {player.total_weekly_wins}
                    </span>
                  </div>
                </div>

                {/* Barra de progresso de vitórias semanais para subir de patente */}
                <div className="mt-3.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {isMaxTier ? (
                        <span className="font-semibold text-amber-300">
                          Patente máxima atingida!
                        </span>
                      ) : (
                        <>
                          {winsRemaining === 1 ? 'Falta ' : 'Faltam '}
                          <strong className="text-white">
                            {winsRemaining}{' '}
                            {winsRemaining === 1
                              ? 'vitória semanal'
                              : 'vitórias semanais'}
                          </strong>{' '}
                          para{' '}
                          <strong className="text-slate-200">
                            {player.next_tier_name}
                          </strong>
                        </>
                      )}
                    </span>
                    <span className="font-semibold text-slate-400">
                      {isMaxTier
                        ? 'MAX'
                        : `${player.wins_in_tier} / ${needed}`}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPct}%`,
                        backgroundColor: player.rank_color,
                      }}
                    />
                  </div>
                </div>

                {/* Indicador de Proteção de Rank */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-xs">
                  {canDemote ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        {inDanger ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        )}
                        <span
                          className={
                            inDanger
                              ? 'font-semibold text-rose-300'
                              : 'text-slate-400'
                          }
                        >
                          {inDanger
                            ? 'Risco de rebaixamento: próxima derrota desce de elo'
                            : `Proteção de rank (${player.loss_streak}/${protectionMax} derrotas seguidas)`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1" title={`${shieldsLeft} de ${protectionMax} vidas restantes`}>
                        {Array.from({ length: protectionMax }).map((_, idx) => {
                          const active = idx < shieldsLeft
                          return (
                            <span
                              key={idx}
                              className={`h-2.5 w-5 rounded-full transition ${
                                active
                                  ? inDanger
                                    ? 'bg-rose-400'
                                    : 'bg-emerald-400'
                                  : 'bg-slate-800'
                              }`}
                            />
                          )
                        })}
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-500">
                      Patente inicial — vença 1 semana para subir para Bronze
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
