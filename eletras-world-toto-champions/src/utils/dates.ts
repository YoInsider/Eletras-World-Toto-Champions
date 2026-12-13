const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatWeekRange(weekKey: string): string {
  const monday = parseIsoDate(weekKey)
  const friday = new Date(monday)
  friday.setDate(monday.getDate() + 4)

  const monStr = `${pad2(monday.getDate())}/${pad2(monday.getMonth() + 1)}`
  const friStr = `${pad2(friday.getDate())}/${pad2(friday.getMonth() + 1)}`
  return `Seg ${monStr} – Sex ${friStr}`
}

export function formatWeeklyResetDate(weekKey: string): string {
  const monday = parseIsoDate(weekKey)
  const friday = new Date(monday)
  friday.setDate(monday.getDate() + 4)
  return `${pad2(friday.getDate())}/${pad2(friday.getMonth() + 1)}/${friday.getFullYear()}`
}

export function formatMonthLabel(monthKey: string): string {
  const date = parseIsoDate(monthKey)
  return `${MONTH_NAMES[date.getMonth()]} de ${date.getFullYear()}`
}

/**
 * Calcula a mesma chave semanal (segunda-feira YYYY-MM-DD) usada no banco:
 * ciclo de Segunda 00:00 até Sexta 23:59:59 (Horário de Brasília).
 */
export function getCurrentBrazilWeekKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = Number(parts.find((p) => p.type === 'year')?.value)
  const month = Number(parts.find((p) => p.type === 'month')?.value)
  const day = Number(parts.find((p) => p.type === 'day')?.value)

  // +2 dias: Sábado/Domingo já avançam para a semana seguinte (reset no fim de sexta)
  const shifted = new Date(year, month - 1, day + 2)
  const weekday = shifted.getDay() // 0 = Dom, 1 = Seg, ..., 6 = Sáb
  const diffToMonday = weekday === 0 ? -6 : 1 - weekday
  shifted.setDate(shifted.getDate() + diffToMonday)

  return `${shifted.getFullYear()}-${pad2(shifted.getMonth() + 1)}-${pad2(shifted.getDate())}`
}

export function getCurrentBrazilMonthKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  return `${year}-${month}-01`
}

export function getCurrentBrazilSeasonStart(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '2026')
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1')
  const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1
  return `${year}-${pad2(quarterStartMonth)}-01`
}

export function formatSeasonInfo(seasonStart: string): {
  label: string
  nextReset: string
} {
  const start = parseIsoDate(seasonStart)
  const quarter = Math.floor(start.getMonth() / 3) + 1
  const year = start.getFullYear()
  const ranges = ['Jan–Mar', 'Abr–Jun', 'Jul–Set', 'Out–Dez']

  const next = new Date(year, start.getMonth() + 3, 1)
  const nextReset = `${pad2(next.getDate())}/${pad2(next.getMonth() + 1)}/${next.getFullYear()}`

  return {
    label: `Temporada ${quarter} · ${ranges[quarter - 1]} ${year}`,
    nextReset,
  }
}
