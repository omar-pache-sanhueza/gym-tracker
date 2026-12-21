import { expect, it } from 'vitest'
import { programmedRirValue } from './rir.js'

it('precarga el punto medio del RIR programado y deja vacías las series sin objetivo', () => {
  expect(programmedRirValue('RIR 2–3')).toBe(2.5)
  expect(programmedRirValue('RIR 1–2')).toBe(1.5)
  expect(programmedRirValue('RIR 3')).toBe(3)
  expect(programmedRirValue('RIR 2,5')).toBe(2.5)
  expect(programmedRirValue('—')).toBeNull()
})
