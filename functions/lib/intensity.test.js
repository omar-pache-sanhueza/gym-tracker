import { expect, it } from 'vitest'
import { calculateIntensityAverages } from './intensity.js'

it('conserva los rangos de RIR al calcular el promedio', () => {
  const result = calculateIntensityAverages([
    { series: [{ intensidad: 'RIR 2–3' }, { intensidad: 'RIR 2–3' }] },
    { series: [{ intensidad: 'RIR 1–2' }, { intensidad: '—' }] },
  ])
  expect(result).toEqual([{ tipo: 'RIR', valor: '1,7–2,7', cantidadSeries: 3 }])
})

it('separa RPE y RIR y excluye texto que no permite calcular un promedio', () => {
  expect(calculateIntensityAverages([
    { series: [{ intensidad: 'RPE 9' }, { intensidad: 'RPE 7,5' }] },
    { series: [{ intensidad: 'RIR 2' }, { intensidad: 'RIR 2, muy justo' }] },
  ])).toEqual([
    { tipo: 'RIR', valor: 2, cantidadSeries: 1 },
    { tipo: 'RPE', valor: 8.3, cantidadSeries: 2 },
  ])
  expect(calculateIntensityAverages([{ series: [{ intensidad: 'Sin dato' }] }])).toEqual([])
})

it('preserva el rango si todas las series tienen el mismo RIR programado', () => {
  expect(calculateIntensityAverages([{ series: [{ intensidad: 'RIR 2-3' }, { intensidad: 'RIR 2-3' }] }]))
    .toEqual([{ tipo: 'RIR', valor: '2–3', cantidadSeries: 2 }])
})
