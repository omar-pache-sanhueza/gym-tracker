function midpointRir(raw) {
  const text = String(raw || '').trim()
  if (!text || text === '—' || text === '-') return null
  const match = text.match(/^(?:RIR\s*)?(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?$/i)
  if (!match) return null
  const low = Number(match[1].replace(',', '.'))
  const high = match[2] ? Number(match[2].replace(',', '.')) : low
  return high >= low ? (low + high) / 2 : null
}

function average(values) {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10
}

/**
 * Promedia las intensidades programadas de cada serie ejecutada.
 * RIR y RPE se mantienen separados; el rango RIR usa su punto medio.
 * @param {Array<{ series: Array<{ rirProgramado?: string, rpeProgramado?: number }> }>} ejercicios
 * @returns {Array<{ tipo: 'RIR' | 'RPE', valor: number, cantidadSeries: number }>}
 */
export function calculateIntensityAverages(ejercicios) {
  const series = (ejercicios || []).flatMap(ej => ej.series || [])
  const rir = series.map(s => midpointRir(s.rirProgramado)).filter(v => v !== null)
  const rpe = series.map(s => s.rpeProgramado).filter(v => Number.isFinite(v) && v >= 1 && v <= 10)
  return [
    ...(rir.length ? [{ tipo: 'RIR', valor: average(rir), cantidadSeries: rir.length }] : []),
    ...(rpe.length ? [{ tipo: 'RPE', valor: average(rpe), cantidadSeries: rpe.length }] : []),
  ]
}
