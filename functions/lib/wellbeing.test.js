import { expect, it } from 'vitest'
import { formatWellbeingForExcel } from './wellbeing.js'

it('prepara los seis indicadores en texto numérico listo para una celda', () => {
  expect(formatWellbeingForExcel({
    sueno: 3, motivacion: 4, energia: 5, estres: 2,
    saludArticular: 4, recuperacionMuscular: 3,
  })).toBe('Sueño 3/5 · Motivación 4/5 · Energía 5/5 · Estrés 2/5 · Salud articular 4/5 · Recuperación muscular 3/5')
})
