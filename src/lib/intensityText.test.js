import { expect, it } from 'vitest'
import { programmedIntensity, restoredIntensity } from './intensityText.js'

it('precarga el texto programado sin convertir rangos RIR en decimales', () => {
  expect(programmedIntensity({ rirProgramado: 'RIR 2–3' })).toBe('RIR 2–3')
  expect(programmedIntensity({ rpeProgramado: 8.5 })).toBe('RPE 8,5')
  expect(programmedIntensity({ intensidadProgramada: 'RPE 8' })).toBe('RPE 8')
  expect(programmedIntensity({ rirProgramado: '—' })).toBe('')
})

it('conserva la edición libre y migra sesiones guardadas del formato anterior', () => {
  expect(restoredIntensity({ intensidad: 'RPE 8, sentí 2 reps en reserva', rirProgramado: 'RIR 2–3' }))
    .toBe('RPE 8, sentí 2 reps en reserva')
  expect(restoredIntensity({ rirReal: 2.5, rirProgramado: 'RIR 2–3' })).toBe('RIR 2–3')
  expect(restoredIntensity({ rirReal: 1, rirProgramado: 'RIR 2–3' })).toBe('RIR 1')
})
