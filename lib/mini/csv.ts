// ── Constructor CSV mínimo (RFC-4180) para respaldos ──────────────
const esc = (v: unknown): string => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export interface CsvSection {
  title: string
  headers: string[]
  rows: (string | number | null)[][]
}

/** Un único .csv con secciones separadas (compatible con Excel/Sheets). */
export function buildCsv(sections: CsvSection[]): string {
  const lines: string[] = []
  for (const s of sections) {
    lines.push(`# ${s.title}`)
    lines.push(s.headers.map(esc).join(','))
    for (const row of s.rows) lines.push(row.map(esc).join(','))
    lines.push('')
  }
  return '﻿' + lines.join('\r\n')
}
