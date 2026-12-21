import { expect, it } from 'vitest'
import { calculateIntensityAverages } from './intensity.js'

it('promedia el RIR real de cada serie, sin usar el rango programado', () => {
  const result = calculateIntensityAverages([
    { series: [{ rirProgramado: 'RIR 2–3', rirReal: 2 }, { rirProgramado: 'RIR 2–3', rirReal: 3 }] },
    { series: [{ rirProgramado: 'RIR 1–2', rirReal: 1 }, { rirProgramado: '—' }] },
  ])
  expect(result).toEqual([{ tipo: 'RIR', valor: 2, cantidadSeries: 3 }])
})

it('mantiene RPE y RIR separados sin inventar equivalencias', () => {
  expect(calculateIntensityAverages([
    { series: [{ rpeProgramado: 8, rpeReal: 9 }, { rpeProgramado: 7.5, rpeReal: 7.5 }] },
    { series: [{ rirProgramado: 'RIR 2', rirReal: 2 }] },
  ])).toEqual([
    { tipo: 'RIR', valor: 2, cantidadSeries: 1 },
    { tipo: 'RPE', valor: 8.3, cantidadSeries: 2 },
  ])
  expect(calculateIntensityAverages([{ series: [{ rirProgramado: '—' }] }])).toEqual([])
})
