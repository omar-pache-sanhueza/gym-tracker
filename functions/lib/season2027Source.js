import { getSeasonWeek } from './publicXlsx.js'
import { findSeasonDates, findSeasonWorkout, seasonDate } from './season2027.js'

// El domingo previo ya muestra el primer entreno y evita consultar la planilla retirada.
export const SEASON_ROUTE_START = '2026-12-20'

const schedule = Array.from({ length: 5 }, (_, w) =>
  Array.from({ length: 5 }, (_, d) => ({ fecha: seasonDate(w + 1, d + 1), week: w + 1 }))
).flat()

/**
 * Resuelve la sesión o el día de descanso en la temporada 2027.
 * @param {string} date - YYYY-MM-DD
 * @returns {Promise<import('./types').WorkoutDay | { tipo: string, proximo: object | null, anterior: object | null }>}
 */
export async function getSeasonDay(date) {
  const scheduled = schedule.find(d => d.fecha === date)
  if (scheduled) {
    const values = await getSeasonWeek(scheduled.week)
    const workout = findSeasonWorkout(values, scheduled.week, date)
    if (!workout) throw new Error(`No se pudo leer la sesión ${date} de Semana ${scheduled.week}.`)
    return workout
  }

  const next = schedule.find(d => d.fecha > date) || null
  const previous = [...schedule].reverse().find(d => d.fecha < date) || null
  const weeks = [...new Set([next?.week, previous?.week].filter(Boolean))]
  const values = new Map(await Promise.all(weeks.map(async week => [week, await getSeasonWeek(week)])))
  const detail = entry => entry
    ? findSeasonDates(values.get(entry.week), entry.week).find(d => d.fecha === entry.fecha) || null
    : null
  return { tipo: 'descanso', proximo: detail(next), anterior: detail(previous) }
}
