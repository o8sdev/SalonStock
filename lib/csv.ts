import Papa from 'papaparse'
export function parseReceipt(raw: string) {
  if (!raw.trim() || raw.length > 100000) throw Error('Boş olmayan, 100 KB-dan kiçik CSV faylı seçin.')
  const result = Papa.parse<string[]>(raw, {
    delimiter: raw.split(/\r?\n/, 1)[0].includes(';') ? ';' : ',',
    skipEmptyLines: 'greedy',
  })
  const [header, ...rows] = result.data
  if (
    result.errors.length ||
    header?.length !== 2 ||
    header.map((x) => x.trim().toLocaleLowerCase('az')).join(',') !== 'sku,miqdar' ||
    !rows.length ||
    rows.length > 250
  )
    throw Error('CSV faylında SKU və Miqdar sütunları, həmçinin 1–250 məlumat sətri olmalıdır.')
  const seen = new Set<string>()
  return rows.map((r, i) => {
    const sku = r[0]?.trim(),
      quantity = r[1]?.trim().replace(',', '.')
    if (
      !sku ||
      sku.length > 64 ||
      r.length !== 2 ||
      !/^\d{1,12}(\.\d{1,4})?$/.test(quantity) ||
      Number(quantity) <= 0
    )
      throw Error(
        i + 2 + ' nömrəli sətirdə SKU kodunu və miqdarı yoxlayın. Miqdar sıfırdan böyük olmalıdır.',
      )
    if (seen.has(sku.toLowerCase()))
      throw Error(i + 2 + ' nömrəli sətirdə SKU təkrarlanır. Miqdarları birləşdirin.')
    seen.add(sku.toLowerCase())
    return { sku, quantity }
  })
}
export function csv(rows: string[][]) {
  const safe = rows.map((r) => r.map((s) => (/^(?:[\t\r\n]|\s*[=+@-])/.test(s) ? "'" + s : s)))
  return '\uFEFF' + Papa.unparse(safe, { quotes: true, newline: '\r\n' })
}
