// Valores observados en los mesociclos 3–5 de la planilla Temporada 2026.
// Las variantes más livianas usan 3 min; banca, sentadilla y peso muerto
// principales, 4 min. Los accesorios se agrupan por ejercicio comparable.
/**
 * @param {string} name
 * @param {string | null} rirTarget
 * @returns {number} Descanso sugerido en segundos.
 */
export function suggestRestSeconds(name, rirTarget) {
  const n = String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  let minutes
  if (/plancha|pallof/.test(n)) minutes = 1
  else if (/face.?pull|elevacion lateral|gemelo|triceps|apertura|extension de cuadriceps/.test(n)) minutes = 2
  else if (/banca.*(larsen|pausa)|sentadilla.*(pausa|tempo)|banca.*submaximo/.test(n)) minutes = 3
  else if (/banca|sentadilla|peso muerto/.test(n)) minutes = 4
  else if (/curl femoral/.test(n)) minutes = 3
  else minutes = 2.5

  // La temporada 2027 usa variantes de menor intensidad que los principales
  // de 2026; su descanso se acerca al de las variantes históricas (3 min).
  if (minutes === 4 && /cerrado|tempo|deficit|barra alta/.test(n)) minutes = 3
  const target = String(rirTarget || '').match(/RIR\s*(\d+(?:[.,]\d+)?)/i)
  const rir = target ? Number(target[1].replace(',', '.')) : null
  // Cerca del fallo en un movimiento de alta demanda, añadir 30 s.
  if (rir !== null && rir <= 1 && minutes >= 3) minutes += 0.5
  return Math.round(minutes * 60)
}
