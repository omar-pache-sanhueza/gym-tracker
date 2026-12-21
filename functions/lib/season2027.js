import { suggestRestSeconds } from './restSuggestion.js'

const START_UTC = Date.UTC(2026, 11, 21)
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Fecha ISO de un día programado de las cinco semanas iniciales.
 * @param {number} week
 * @param {number} day
 * @returns {string}
 */
export function seasonDate(week, day) {
  return new Date(START_UTC + ((week - 1) * 7 + day - 1) * DAY_MS).toISOString().slice(0, 10)
}

function dayHeader(value) {
  const match = String(value || '').match(/^D[ÍI]A\s+(\d+)\s*·\s*(.+)$/i)
  return match ? { diaNumero: Number(match[1]), diaNombre: match[2].trim() } : null
}

function seriesReps(seriesRaw, repsRaw) {
  const groups = String(seriesRaw).split('+').map(s => Number(s.trim()))
  const reps = String(repsRaw).split('/').map(s => s.trim())
  if (groups.length > 1 && groups.length === reps.length && groups.every(n => Number.isInteger(n) && n > 0)) {
    return groups.flatMap((count, i) => Array(count).fill(reps[i]))
  }
  const count = Number(seriesRaw)
  if (!Number.isInteger(count) || count < 1) return []
  return Array(count).fill(String(repsRaw).trim())
}

function repetitions(value) {
  return /^\d+$/.test(value) ? Number(value) : value
}

function weight(value) {
  const str = String(value || '').trim()
  if (!str || str === '—' || str === '-') return null
  const parsed = Number(str.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function intensityText(value, heading) {
  const raw = String(value || '').trim()
  if (!raw || raw === '—' || raw === '-') return ''
  if (/^(RIR|RPE)\b/i.test(raw)) return raw
  const type = String(heading || '').trim().toUpperCase()
  return /^(RIR|RPE)$/.test(type) ? `${type} ${raw}` : raw
}

/**
 * Devuelve las fechas de entreno indicadas por una hoja Semana N.
 * @param {string[][]} values
 * @param {number} week
 * @returns {Array<{ fecha: string, diaNumero: number, diaNombre: string, mesociclo: string }>}
 */
export function findSeasonDates(values, week) {
  if (!Array.isArray(values) || !Number.isInteger(week) || week < 1 || week > 5) return []
  return values.flatMap(row => {
    const day = dayHeader(row[0])
    if (!day || day.diaNumero < 1 || day.diaNumero > 5) return []
    return [{ fecha: seasonDate(week, day.diaNumero), ...day, mesociclo: 'Temporada 2027 · Período base' }]
  })
}

/**
 * Parsea un día de la hoja semanal del período base 2027.
 * @param {string[][]} values
 * @param {number} week
 * @param {string} targetDate
 * @returns {import('./types').WorkoutDay | null}
 */
export function findSeasonWorkout(values, week, targetDate) {
  if (!Array.isArray(values) || !Number.isInteger(week) || week < 1 || week > 5) return null
  for (let i = 0; i < values.length; i++) {
    const day = dayHeader(values[i]?.[0])
    if (!day || seasonDate(week, day.diaNumero) !== targetDate) continue
    const header = values[i + 1] || []
    if (String(header[0]).toUpperCase() !== 'EJERCICIO' || String(header[2]).toUpperCase() !== 'SERIES') return null

    const ejercicios = []
    for (let r = i + 2; r < values.length; r++) {
      const row = values[r] || []
      if (dayHeader(row[0]) || /^Bienestar/i.test(String(row[0])) || !row[0]) break
      const reps = seriesReps(row[2], row[3])
      if (!reps.length) break
      const peso = weight(row[5])
      const pesoCorporal = String(row[5] || '').trim() === '—' || String(row[5] || '').trim() === '-'
      const intensidadProgramada = intensityText(row[4], header[4])
      ejercicios.push({
        orden: ejercicios.length + 1,
        nombre: String(row[0]).trim(),
        seriesProgramadas: reps.map((rep, index) => ({
          numero: index + 1,
          repeticionesProgramadas: repetitions(rep),
          rpeProgramado: null,
          rirProgramado: /^RIR$/i.test(String(header[4] || '').trim()) ? String(row[4] || '').trim() || null : null,
          intensidadProgramada,
          pesoSugeridoKg: peso,
          esPesoCorporal: pesoCorporal,
          descansoPrescritoSeg: suggestRestSeconds(row[0], intensidadProgramada),
          comentarioSugerido: index === 0 ? String(row[1] || '').trim() : '',
        })),
      })
    }
    if (!ejercicios.length) return null
    return {
      fecha: targetDate,
      mesociclo: 'Temporada 2027 · Período base',
      semana: week,
      ...day,
      bienestarSugerido: {
        sueno: 3, energia: 3, estres: 3, saludArticular: 3, recuperacionMuscular: 3, nota: '',
      },
      ejercicios,
    }
  }
  return null
}
