function average(values) {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10
}

/**
 * Promedia las intensidades reales registradas de cada serie ejecutada.
 * @param {Array<{ series: Array<{ rirReal?: number, rpeReal?: number }> }>} ejercicios
 * @returns {Array<{ tipo: 'RIR' | 'RPE', valor: number, cantidadSeries: number }>}
 */
export function calculateIntensityAverages(ejercicios) {
  const series = (ejercicios || []).flatMap(ej => ej.series || [])
  const rir = series.map(s => s.rirReal).filter(v => Number.isFinite(v) && v >= 0 && v <= 10)
  const rpe = series.map(s => s.rpeReal).filter(v => Number.isFinite(v) && v >= 1 && v <= 10)
  return [
    ...(rir.length ? [{ tipo: 'RIR', valor: average(rir), cantidadSeries: rir.length }] : []),
    ...(rpe.length ? [{ tipo: 'RPE', valor: average(rpe), cantidadSeries: rpe.length }] : []),
  ]
}
