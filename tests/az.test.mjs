import assert from 'node:assert/strict'
import { test } from 'node:test'
import { qty, status, statusLabel, searchMatch, money } from '../lib/model.ts'
import { amount } from '../lib/validate.ts'
test('Azərbaycan dilində rəqəmlər, valyuta, axtarış və stok vəziyyəti', () => {
  assert.equal(qty('1.0500'), '1,05')
  assert.equal(amount.parse('1,0500'), '1.0500')
  assert.equal(amount.parse('1.0500'), '1.0500')
  assert.ok(searchMatch('İpək', 'ipək'))
  assert.ok(searchMatch('Saç baxımı', 'BAXIMI'))
  assert.equal(statusLabel(status({ quantity: '0', minimum: '1' })), 'Tükənib')
  assert.equal(status({ quantity: '999999999999.9999', minimum: '999999999999.9998' }), 'In stock')
  assert.match(money('1203.15', 'AZN'), /^1\.203,15\s₼$/)
})
test('Bakı vaxtında yerli gün dəyişməsi və Azərbaycan əlifbasının sırası', async () => {
  const { localToday, compareAz } = await import('../lib/model.ts')
  assert.equal(localToday('Asia/Baku', '2026-12-12T20:04:00.000Z'), 'Bazar, 13 dekabr 2026')
  assert.deepEqual(['İ', 'Ö', 'H', 'X', 'I', 'Ə', 'E', 'Ş', 'S'].sort(compareAz), [
    'E',
    'Ə',
    'H',
    'X',
    'I',
    'İ',
    'Ö',
    'S',
    'Ş',
  ])
})
