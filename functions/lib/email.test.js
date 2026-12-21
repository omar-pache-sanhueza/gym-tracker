import { expect, it } from 'vitest'
import { buildEmailHtml } from './email.js'

it('no llama peso corporal a una carga sin sugerencia de la temporada 2027', () => {
  const html = buildEmailHtml({
    fecha: '2026-12-21',
    bienestarPre: { sueno: 3, motivacion: 4, energia: 5, estres: 2, saludArticular: 4, recuperacionMuscular: 3 },
    duracionTotalSeg: 3600,
    ejerciciosEjecutados: [{
      orden: 1,
      nombre: 'Press banca cerrado',
      rpeEjercicio: null,
      series: [{ numero: 1, reps: 4, rirProgramado: 'RIR 2–3', pesoKg: null,
        esPesoCorporal: false, descansoPrescritoSeg: null, comentario: '' }],
    }],
  })
  expect(html).toContain('RIR 2–3')
  expect(html).toContain('RIR programado promedio (1 serie)')
  expect(html).toContain('2,5</td>')
  expect(html).not.toContain('RPE general del día')
  expect(html).toContain('Sueño 3/5 · Motivación 4/5 · Energía 5/5 · Estrés 2/5 · Salud articular 4/5 · Recuperación muscular 3/5')
  expect(html).toContain('sin peso registrado')
  expect(html).toContain('descanso sin registrar')
  expect(html).not.toContain('peso corporal')
})
