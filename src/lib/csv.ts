import Papa from 'papaparse'

export function parseCsv<T>(file: File) {
  return new Promise<Papa.ParseResult<T>>((resolve, reject) => {
    Papa.parse<T>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => resolve(result),
      error: (error) => reject(error)
    })
  })
}

export function downloadCsv(filename: string, rows: Array<Record<string, unknown> | object>) {
  const csv = Papa.unparse(rows as Record<string, unknown>[]) 
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
