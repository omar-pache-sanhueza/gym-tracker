export function programmedRirValue(raw) {
  const match = String(raw || '').trim().match(/^(?:RIR\s*)?(\d+(?:[.,]\d+)?)(?:\s*[-–—]\s*(\d+(?:[.,]\d+)?))?$/i)
  if (!match) return null
  const low = Number(match[1].replace(',', '.'))
  const high = match[2] ? Number(match[2].replace(',', '.')) : low
  return low >= 0 && high <= 10 && high >= low ? (low + high) / 2 : null
}
