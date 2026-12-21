import { expect, it } from 'vitest'
import { restoreEjercicios } from './WorkoutScreen.js'

const workout = {
  ejercicios: [{ orden: 1, nombre: 'Prueba', seriesProgramadas: [
    { numero: 1, repeticionesProgramadas: 5, rirProgramado: 'RIR 2–3', pesoSugeridoKg: 60 },
    { numero: 2, repeticionesProgramadas: 5, rirProgramado: 'RIR 2–3', pesoSugeridoKg: 60 },
    { numero: 3, repeticionesProgramadas: '40 seg', rirProgramado: '—', pesoSugeridoKg: null },
  ] }],
}

it('precarga cada serie y conserva el RIR real editado al restaurar la sesión', () => {
  const initial = restoreEjercicios(workout)
  expect(initial[0].series.map(s => s.rirReal)).toEqual([2.5, 2.5, null])

  const saved = structuredClone(initial)
  saved[0].series[0].rirReal = 1
  saved[0].series[1].rirReal = null
  expect(restoreEjercicios(workout, saved)[0].series.map(s => s.rirReal)).toEqual([1, 2.5, null])
})
