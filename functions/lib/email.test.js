import { expect, it } from 'vitest'
import { buildEmailHtml } from './email.js'

it('no llama peso corporal a una carga sin sugerencia de la temporada 2027', () => {
  const html = buildEmailHtml({
    fecha: '2026-12-21',
    bienestarPre: { sueno: 3, energia: 3, estres: 3, saludArticular: 3, recuperacionMuscular: 3 },
    duracionTotalSeg: 3600,
    rpeGeneralDia: 7,
    ejerciciosEjecutados: [{
      orden: 1,
      nombre: 'Press banca cerrado',
      rpeEjercicio: null,
      series: [{ numero: 1, reps: 4, rirProgramado: 'RIR 2–3', pesoKg: null,
        esPesoCorporal: false, descansoPrescritoSeg: null, comentario: '' }],
    }],
  })
  expect(html).toContain('RIR 2–3')
  expect(html).toContain('sin peso registrado')
  expect(html).toContain('descanso sin registrar')
  expect(html).not.toContain('peso corporal')
})
