import Papa from 'papaparse'
export function parseReceipt(raw:string){
 if(!raw.trim() || raw.length>100000)throw Error('Choose a non-empty CSV under 100 KB.')
 const result=Papa.parse<string[]>(raw,{delimiter:',',skipEmptyLines:'greedy'})
 const [header,...rows]=result.data
 if(result.errors.length||header?.map(x=>x.trim().toLowerCase()).join(',')!=='sku,quantity'||!rows.length||rows.length>250)throw Error('Use the columns sku,quantity and 1 to 250 data rows.')
 const seen=new Set<string>()
 return rows.map((r,i)=>{
   const [sku,quantity]=r.map(v=>v.trim())
   if(!sku||sku.length>64||r.length!==2||!/^\d{1,12}(\.\d{1,4})?$/.test(quantity)||Number(quantity)<=0)throw Error('Check the SKU and positive quantity on row '+(i+2)+'.')
   if(seen.has(sku.toLowerCase()))throw Error('Duplicate SKU on row '+(i+2)+'. Combine the quantities.')
   seen.add(sku.toLowerCase())
   return {sku,quantity}
 })
}
export function csv(rows:string[][]){
 const safe=rows.map(r=>r.map(s=>/^(?:[\t\r\n]|\s*[=+@-])/.test(s)?"'"+s:s))
 return '\uFEFF'+Papa.unparse(safe,{quotes:true,newline:'\r\n'})
}
