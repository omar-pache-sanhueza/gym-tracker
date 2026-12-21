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
      series: [{ numero: 1, reps: 4, rirProgramado: 'RIR 2–3', rirReal: 1.5, pesoKg: null,
        esPesoCorporal: false, descansoPrescritoSeg: 180, comentario: '' }],
    }],
  })
  expect(html).toContain('RIR 1,5')
  expect(html).not.toContain('RIR 2–3')
  expect(html).toContain('RIR real promedio (1 serie)')
  expect(html).toContain('1,5</td>')
  expect(html).not.toContain('RPE general del día')
  expect(html).toContain('Sueño 3/5 · Motivación 4/5 · Energía 5/5 · Estrés 2/5 · Salud articular 4/5 · Recuperación muscular 3/5')
  expect(html).toContain('sin peso registrado')
  expect(html).toContain('descanso 3m 0s')
  expect(html).not.toContain('peso corporal')
})

it('muestra el RPE y el descanso elegido de cada serie, aunque cambien entre series', () => {
  const html = buildEmailHtml({
    fecha: '2026-12-20',
    bienestarPre: { sueno: 3, energia: 3, estres: 3, saludArticular: 3, recuperacionMuscular: 3 },
    duracionTotalSeg: 1800,
    ejerciciosEjecutados: [{ orden: 1, nombre: 'Sentadilla', series: [
      { numero: 1, reps: 5, rpeReal: 7, descansoPrescritoSeg: 180, pesoKg: 80 },
      { numero: 2, reps: 5, rpeReal: 8.5, descansoPrescritoSeg: 240, pesoKg: 80 },
    ] }],
  })
  expect(html).toContain('RPE 7')
  expect(html).toContain('RPE 8,5')
  expect(html).toContain('descanso 3m 0s')
  expect(html).toContain('descanso 4m 0s')
  expect(html).toContain('RPE real promedio (2 series)')
})
