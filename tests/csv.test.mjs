import {test} from 'node:test'
import assert from 'node:assert/strict'
import {csv,parseReceipt} from '../lib/csv.ts'
test('receipt precision, BOM, whitespace and quoted fields',()=>{
 assert.deepEqual(parseReceipt('\uFEFFsku,quantity\r\n"A,1", 3.0150'),[{sku:'A,1',quantity:'3.0150'}])
 for(const input of ['','sku,quantity','name,quantity\n1,5','sku,quantity\nA,1.01001','sku,quantity\nA,3\na,4','sku,quantity\nA,-2'])assert.throws(()=>parseReceipt(input))
})
test('report quoting and spreadsheet formula neutralization',()=>{
 assert.equal(csv([['=1','  +1','B"C','A,B']]),'\uFEFF"\'=1","\'  +1","B""C","A,B"')
})
