import { expect, it } from 'vitest'
import { suggestRestSeconds } from './restSuggestion.js'

it('sugiere descanso por ejercicio comparable de la temporada 2026', () => {
  expect(suggestRestSeconds('Press banca plano', 'RIR 2–3')).toBe(240)
  expect(suggestRestSeconds('Press banca cerrado, pausa 2 s', 'RIR 2–3')).toBe(180)
  expect(suggestRestSeconds('Sentadilla barra alta pausa 2 s', 'RIR 3–4')).toBe(180)
  expect(suggestRestSeconds('Jalón al pecho supino', 'RIR 2–3')).toBe(150)
  expect(suggestRestSeconds('Face pull con polea', 'RIR 1–2')).toBe(120)
  expect(suggestRestSeconds('Plancha abdominal', '—')).toBe(60)
  expect(suggestRestSeconds('Press banca cerrado', 'RIR 1')).toBe(210)
})
