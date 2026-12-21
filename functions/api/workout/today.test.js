import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { onRequestGet } from './today.js'
import { onRequestGet as byDateGet } from './by-date.js'

afterEach(() => vi.unstubAllGlobals())

describe('GET /api/workout/today', () => {
  it('abre el Día 1 actualizado desde el descanso y la selección de otro día', async () => {
    const csv = readFileSync(new URL('../../lib/__fixtures__/season2027-week1-with-weights.csv', import.meta.url), 'utf8')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(csv, {
      headers: { 'content-type': 'text/csv; charset=utf-8' },
    })))

    const rest = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-12-20'), env: {},
    })
    expect((await rest.json()).proximo.fecha).toBe('2026-12-21')

    const selected = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-12-21'), env: {},
    })
    const workout = await selected.json()
    expect(selected.status).toBe(200)
    expect(workout.ejercicios[0].seriesProgramadas[0].pesoSugeridoKg).toBe(65)
    expect(workout.ejercicios[3].nombre).toBe('Remo pendlay pausa 2 s')
  })

  it('lee la temporada 2027 y conserva el RIR y el peso con descanso sugerido', async () => {
    const csv = readFileSync(new URL('../../lib/__fixtures__/season2027-week1.csv', import.meta.url), 'utf8')
    const fetchMock = vi.fn(async url => new Response(
      url.includes('Semana%202') ? csv.replace('SEMANA 1', 'SEMANA 2') : csv,
      { headers: { 'content-type': 'text/csv; charset=utf-8' } }
    ))
    vi.stubGlobal('fetch', fetchMock)

    const response = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-12-21'),
      env: {},
    })
    const workout = await response.json()
    expect(response.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toContain('sheet=Semana%201')
    expect(fetchMock.mock.calls[0][0]).toContain('headers=0')
    expect(workout.ejercicios[0].seriesProgramadas[0]).toMatchObject({
      repeticionesProgramadas: 4,
      rirProgramado: 'RIR 2–3',
      esPesoCorporal: false,
      pesoSugeridoKg: null,
      descansoPrescritoSeg: 180,
    })

    const eveResponse = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-12-20'),
      env: { GOOGLE_SHEET_ID: 'old-sheet-without-access', GOOGLE_SHEETS_API_KEY: 'denied' },
    })
    const eve = await eveResponse.json()
    expect(eveResponse.status).toBe(200)
    expect(eve.tipo).toBe('descanso')
    expect(eve.proximo.fecha).toBe('2026-12-21')
    expect(fetchMock.mock.calls.every(([url]) => url.includes('/gviz/tq'))).toBe(true)

    const rest = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-12-26'),
      env: {},
    })
    expect((await rest.json()).anterior.fecha).toBe('2026-12-25')

    const selected = await byDateGet({
      request: new Request('https://example.test/api/workout/by-date?date=2026-12-21'),
      env: {},
    })
    expect(selected.status).toBe(200)
    const missing = await byDateGet({
      request: new Request('https://example.test/api/workout/by-date?date=2026-12-26'),
      env: {},
    })
    expect(missing.status).toBe(404)
  })

  it('lee la semana desplazada y devuelve sus series por fase', async () => {
    const week4Col = 37
    const week4Row = (...cells) => new Array(week4Col).fill('').concat(cells)
    const rows = [
      week4Row('Semana 4'),
      week4Row('Día 1 - Banca Pesada:', 'lunes 26/10/2026'),
      [],
      week4Row('Orden', 'Ejercicio', 'Series', 'Repeticiones', 'RPE', 'Peso (kg)', 'Descanso entre series (min)'),
      week4Row('1', 'Press banca plano', '5', '1x1 single / 1x2 doble / 3x3 back-offs',
        '7,5-8 / 8 / 7-7,5', '85 / 82 / 73,5', '4'),
    ]
    rows[0][3] = 'Semana 1'
    rows[0][14] = 'Semana 2'
    rows[0][25] = 'Semana 3'
    vi.stubGlobal('fetch', vi.fn(async url => Response.json(
      url.includes('fields=sheets.properties.title')
        ? { sheets: [{ properties: { title: 'Mesociclo 4 Intensificación II' } }] }
        : { values: rows }
    )))

    const response = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-10-26'),
      env: { GOOGLE_SHEET_ID: 'sheet-id', GOOGLE_SHEETS_API_KEY: 'test-key' },
    })
    const workout = await response.json()

    expect(response.status).toBe(200)
    expect(workout.mesociclo).toBe('Mesociclo 4 Intensificación II')
    expect(workout.ejercicios[0].seriesProgramadas.map(s => s.pesoSugeridoKg)).toEqual([85, 82, 73.5, 73.5, 73.5])

    const restResponse = await onRequestGet({
      request: new Request('https://example.test/api/workout/today?fecha=2026-10-25'),
      env: { GOOGLE_SHEET_ID: 'sheet-id', GOOGLE_SHEETS_API_KEY: 'test-key' },
    })
    const restDay = await restResponse.json()
    expect(restDay.tipo).toBe('descanso')
    expect(restDay.proximo.fecha).toBe('2026-10-26')
  })
})
