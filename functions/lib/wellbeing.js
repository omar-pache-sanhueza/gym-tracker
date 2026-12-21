const INDICATORS = [
  ['sueno', 'Sueño'],
  ['motivacion', 'Motivación'],
  ['energia', 'Energía'],
  ['estres', 'Estrés'],
  ['saludArticular', 'Salud articular'],
  ['recuperacionMuscular', 'Recuperación muscular'],
]

/**
 * Crea una línea de bienestar que se puede pegar en una celda de la planilla.
 * @param {object} wellbeing
 * @param {string} separator
 * @returns {string}
 */
export function formatWellbeingForExcel(wellbeing, separator = ' · ') {
  return INDICATORS
    .filter(([key]) => Number.isInteger(wellbeing?.[key]))
    .map(([key, label]) => `${label} ${wellbeing[key]}/5`)
    .join(separator)
}
