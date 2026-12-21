import { expect, it } from 'vitest'
import { restoreEjercicios } from './WorkoutScreen.js'

const workout = {
  ejercicios: [{ orden: 1, nombre: 'Prueba', seriesProgramadas: [
    { numero: 1, repeticionesProgramadas: 5, rirProgramado: 'RIR 2–3', pesoSugeridoKg: 60 },
    { numero: 2, repeticionesProgramadas: 5, rirProgramado: 'RIR 2–3', pesoSugeridoKg: 60 },
    { numero: 3, repeticionesProgramadas: '40 seg', rirProgramado: '—', pesoSugeridoKg: null },
  ] }],
}

it('precarga la intensidad literal y conserva el texto editado al restaurar la sesión', () => {
  const initial = restoreEjercicios(workout)
  expect(initial[0].series.map(s => s.intensidad)).toEqual(['RIR 2–3', 'RIR 2–3', ''])

  const saved = structuredClone(initial)
  saved[0].series[0].intensidad = 'RPE 8, difícil'
  saved[0].series[1].intensidad = ''
  expect(restoreEjercicios(workout, saved)[0].series.map(s => s.intensidad))
    .toEqual(['RPE 8, difícil', '', ''])
})

it('precarga RPE literal de una hoja semanal futura', () => {
  const future = { ejercicios: [{ orden: 1, nombre: 'Press banca', seriesProgramadas: [
    { numero: 1, repeticionesProgramadas: 5, intensidadProgramada: 'RPE 8', pesoSugeridoKg: 60 },
  ] }] }
  expect(restoreEjercicios(future)[0].series[0].intensidad).toBe('RPE 8')
})
