const XLSX_ID = '19R7uE_qYY4kcPvPhlTFSk4jvk0YJZ6N6'

/**
 * Parsea el CSV publicado por Google para una pestaña del XLSX público.
 * @param {string} csv
 * @returns {string[][]}
 */
export function parseCsv(csv) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i]
    if (char === '"') {
      if (quoted && csv[i + 1] === '"') {
        field += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      row.push(field)
      field = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && csv[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }

  if (quoted) throw new Error('CSV de la planilla incompleto.')
  if (row.length || field) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

/**
 * Lee una semana de la temporada 2027 sin modificar el XLSX de Drive.
 * @param {number} week
 * @returns {Promise<string[][]>}
 */
export async function getSeasonWeek(week) {
  if (!Number.isInteger(week) || week < 1 || week > 5) throw new Error('Semana fuera del plan.')
  // headers=0 impide que gviz fusione las primeras filas al inferir encabezados
  // después de editar los pesos en el XLSX.
  const url = `https://docs.google.com/spreadsheets/d/${XLSX_ID}/gviz/tq?tqx=out:csv&sheet=Semana%20${week}&headers=0`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Planilla 2027: HTTP ${res.status}`)
  const type = res.headers.get('content-type') || ''
  if (!type.includes('text/csv')) throw new Error('La planilla 2027 no entregó CSV.')
  const values = parseCsv(await res.text())
  if (!new RegExp(`^SEMANA\\s+${week}\\b`, 'i').test(values[0]?.[0] || '')) {
    throw new Error(`La pestaña Semana ${week} tiene un formato inesperado.`)
  }
  return values
}
