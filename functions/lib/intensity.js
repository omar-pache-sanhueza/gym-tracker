function average(values) {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10
}

function parseIntensity(text) {
  const match = String(text || '').trim().match(/^(RIR|RPE)\s*@?\s*(\d+(?:[.,]\d+)?)(?:\s*[-–—]\s*(\d+(?:[.,]\d+)?))?$/i)
  if (!match) return null
  const tipo = match[1].toUpperCase()
  const low = Number(match[2].replace(',', '.'))
  const high = match[3] ? Number(match[3].replace(',', '.')) : low
  const minimum = tipo === 'RIR' ? 0 : 1
  return low >= minimum && high <= 10 && high >= low ? { tipo, low, high } : null
}

/**
 * Promedia solo las intensidades de serie con formato numérico inequívoco.
 * Los rangos se promedian por sus extremos, sin convertirlos a un punto medio.
 * @param {Array<{ series: Array<{ intensidad?: string }> }>} ejercicios
 * @returns {Array<{ tipo: 'RIR' | 'RPE', valor: number | string, cantidadSeries: number }>}
 */
export function calculateIntensityAverages(ejercicios) {
  const series = (ejercicios || []).flatMap(ej => ej.series || []).map(s => parseIntensity(s.intensidad)).filter(Boolean)
  return ['RIR', 'RPE'].flatMap(tipo => {
    const matches = series.filter(s => s.tipo === tipo)
    if (!matches.length) return []
    const low = average(matches.map(s => s.low))
    const high = average(matches.map(s => s.high))
    const valor = low === high ? low : `${String(low).replace('.', ',')}–${String(high).replace('.', ',')}`
    return [{ tipo, valor, cantidadSeries: matches.length }]
  })
}
