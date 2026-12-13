'use client'
import {Upload} from 'lucide-react'
import {useState} from 'react'
import {Button} from './ui/button'
import {FormDialog,Picker,Field,inputError} from './common'
import {available,type Context} from '@/lib/model'
import {parseReceipt} from '@/lib/csv'
export function ImportDialog({ctx}:{ctx:Context}){
 const [branch,set]=useState('')
 return <FormDialog title="Import stock receipts" action="import" submit="Receive stock"
 trigger={<Button variant="outline"><Upload/>Import</Button>} prepare={async f=>{
 const file=f.get('csv') as File
 if(!branch)inputError('Choose a branch.')
 if(!file?.size||file.size>100000)inputError('Select a CSV file under 100 KB.')
 try{return {branch,rows:parseReceipt(await file.text())}}catch(error){inputError(error instanceof Error?error.message:'Invalid CSV.')}
 }}>
 <p>Each row <strong>adds</strong> stock for an existing SKU. Check quantities before submitting. If any row fails, no rows are saved.</p>
 <Field label="Receiving branch"><Picker label="Receiving branch" value={branch} onChange={set} items={available(ctx)}/></Field>
 <label>Receipt CSV<input required type="file" name="csv" accept="text/csv,.csv"/></label>
 <p className="muted">Use columns <strong>sku,quantity</strong> with up to 250 unique SKUs. <a className="underline text-primary" href="data:text/csv;charset=utf-8,sku%2Cquantity%0D%0A" download="receipts.csv">Download template</a></p>
 </FormDialog>
}
