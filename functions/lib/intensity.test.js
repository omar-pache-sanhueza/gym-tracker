import { expect, it } from 'vitest'
import { calculateIntensityAverages } from './intensity.js'

it('promedia por serie y usa el punto medio del rango RIR', () => {
  const result = calculateIntensityAverages([
    { series: [{ rirProgramado: 'RIR 2–3' }, { rirProgramado: 'RIR 2–3' }] },
    { series: [{ rirProgramado: 'RIR 1–2' }, { rirProgramado: '—' }] },
  ])
  expect(result).toEqual([{ tipo: 'RIR', valor: 2.2, cantidadSeries: 3 }])
})

it('mantiene RPE y RIR separados sin inventar equivalencias', () => {
  expect(calculateIntensityAverages([
    { series: [{ rpeProgramado: 8 }, { rpeProgramado: 7.5 }] },
    { series: [{ rirProgramado: 'RIR 2' }] },
  ])).toEqual([
    { tipo: 'RIR', valor: 2, cantidadSeries: 1 },
    { tipo: 'RPE', valor: 7.8, cantidadSeries: 2 },
  ])
  expect(calculateIntensityAverages([{ series: [{ rirProgramado: '—' }] }])).toEqual([])
})
