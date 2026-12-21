import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseCsv } from './publicXlsx.js'
import { findSeasonDates, findSeasonWorkout, seasonDate } from './season2027.js'

// CSV real de la pestaña "Semana 1" del XLSX Entrenamiento (20/12/2026).
const week1 = parseCsv(readFileSync(new URL('./__fixtures__/season2027-week1.csv', import.meta.url), 'utf8'))
// Lectura real después de agregar pesos y renombrar ejercicios (21/12/2026).
const week1WithWeights = parseCsv(readFileSync(
  new URL('./__fixtures__/season2027-week1-with-weights.csv', import.meta.url), 'utf8'
))

describe('temporada 2027', () => {
  it('lee comillas, comas y las cinco sesiones del CSV publicado', () => {
    expect(week1[4][0]).toBe('Press banca cerrado, pausa 2 s')
    expect(findSeasonDates(week1, 1).map(d => d.fecha)).toEqual([
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25',
    ])
    expect(seasonDate(2, 1)).toBe('2026-12-28')
    expect(seasonDate(5, 5)).toBe('2027-01-22')
  })

  it('conserva el Día 1, pesos con coma y nombres editados', () => {
    expect(findSeasonDates(week1WithWeights, 1)).toHaveLength(5)
    const workout = findSeasonWorkout(week1WithWeights, 1, '2026-12-21')
    expect(workout.ejercicios).toHaveLength(6)
    expect(workout.ejercicios[0].seriesProgramadas[0].pesoSugeridoKg).toBe(65)
    expect(workout.ejercicios[3].nombre).toBe('Remo pendlay pausa 2 s')
    expect(workout.ejercicios[5].nombre).toBe('Curl unilateral banco Scott')
    expect(workout.ejercicios[5].seriesProgramadas[0].pesoSugeridoKg).toBe(7.5)
  })

  it('arma el Día 1 desde las columnas de Semana 1', () => {
    const workout = findSeasonWorkout(week1, 1, '2026-12-21')
    expect(workout).toMatchObject({
      fecha: '2026-12-21', semana: 1, diaNumero: 1,
      diaNombre: 'BANCA, PESO MUERTO Y TIRÓN',
    })
    expect(workout.ejercicios).toHaveLength(6)
    expect(workout.ejercicios[0].nombre).toBe('Press banca cerrado, pausa 2 s')
    expect(workout.ejercicios[0].seriesProgramadas[0]).toMatchObject({
      numero: 1, repeticionesProgramadas: 4, rirProgramado: 'RIR 2–3',
      intensidadProgramada: 'RIR 2–3',
      pesoSugeridoKg: null, esPesoCorporal: false, descansoPrescritoSeg: 180,
      comentarioSugerido: 'Agarre cerrado, pausa de 2 seg en el pecho',
    })
    expect(workout.ejercicios[0].seriesProgramadas).toHaveLength(3)
  })

  it('conserva la duración de plancha como repeticiones', () => {
    const workout = findSeasonWorkout(week1, 1, '2026-12-25')
    const plancha = workout.ejercicios.find(e => e.nombre === 'Plancha abdominal')
    expect(plancha.seriesProgramadas).toHaveLength(2)
    expect(plancha.seriesProgramadas[0]).toMatchObject({
      repeticionesProgramadas: '40 seg', rirProgramado: '—',
      descansoPrescritoSeg: 60,
    })
  })

  it('expande el esquema 3 + 1 de la Semana 3', () => {
    const values = [
      ['DÍA 5 · BANCA'],
      ['EJERCICIO', 'INDICACIONES', 'SERIES', 'REPS', 'RIR'],
      ['Curl femoral', 'Bajada en 2 seg', '3 + 1', '15 / 12', 'RIR 1–2'],
    ]
    expect(findSeasonWorkout(values, 3, '2027-01-08').ejercicios[0].seriesProgramadas
      .map(s => s.repeticionesProgramadas)).toEqual([15, 15, 15, 12])
  })

  it('ignora bloques sin formato de ejercicios', () => {
    expect(findSeasonWorkout([['DÍA 1 · SIN DATOS']], 1, '2026-12-21')).toBeNull()
  })

  it('admite una semana futura con columna RPE en el mismo campo de intensidad', () => {
    const values = [
      ['DÍA 1 · BANCA'],
      ['EJERCICIO', 'INDICACIONES', 'SERIES', 'REPS', 'RPE'],
      ['Press banca', '', '2', '5', '8'],
    ]
    const serie = findSeasonWorkout(values, 2, '2026-12-28').ejercicios[0].seriesProgramadas[0]
    expect(serie.intensidadProgramada).toBe('RPE 8')
    expect(serie.rirProgramado).toBeNull()
  })
})
