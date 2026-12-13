import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csv, parseReceipt } from '../lib/csv.ts'
test('receipt precision, BOM, whitespace and quoted fields', () => {
  assert.deepEqual(parseReceipt('\uFEFFSKU,Miqdar\r\n"A,1", 3.0150'), [
    { sku: 'A,1', quantity: '3.0150' },
  ])
  for (const input of [
    '',
    'SKU,Miqdar',
    'name,quantity\n1,5',
    'SKU,Miqdar\nA,1.01001',
    'SKU,Miqdar\nA,3\na,4',
    'SKU,Miqdar\nA,-2',
  ])
    assert.throws(() => parseReceipt(input))
})
test('report quoting and spreadsheet formula neutralization', () => {
  assert.equal(csv([['=1', '  +1', 'B"C', 'A,B']]), '\uFEFF"\'=1","\'  +1","B""C","A,B"')
})
test('Azərbaycan dilində onluq kəsr və nöqtəli vergüllə ayrılan sütunlar', () => {
  for (const input of ['SKU,Miqdar\nHC-002,"1,2500"', 'SKU;Miqdar\nHC-002;1,2500'])
    assert.deepEqual(parseReceipt(input), [{ sku: 'HC-002', quantity: '1.2500' }])
})
