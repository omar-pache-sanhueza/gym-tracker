export function programmedIntensity(serie) {
  const literal = String(serie.intensidadProgramada || '').trim()
  if (literal) return literal
  const rir = String(serie.rirProgramado || '').trim()
  if (rir && rir !== '—' && rir !== '-') return rir
  return serie.rpeProgramado == null ? '' : `RPE ${String(serie.rpeProgramado).replace('.', ',')}`
}

export function restoredIntensity(serie) {
  if (typeof serie.intensidad === 'string') return serie.intensidad
  const programmed = programmedIntensity(serie)
  if (serie.rirReal != null) {
    const match = programmed.match(/^RIR\s*(\d+(?:[.,]\d+)?)[-–](\d+(?:[.,]\d+)?)$/i)
    if (match) {
      const midpoint = (Number(match[1].replace(',', '.')) + Number(match[2].replace(',', '.'))) / 2
      if (serie.rirReal === midpoint) return programmed
    }
    return `RIR ${String(serie.rirReal).replace('.', ',')}`
  }
  if (serie.rpeReal != null) return `RPE ${String(serie.rpeReal).replace('.', ',')}`
  return programmed
}
