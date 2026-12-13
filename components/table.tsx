'use client'
import Image from 'next/image'
import {useState,type ReactNode} from 'react'
import {Search,Package,ChevronLeft,ChevronRight} from 'lucide-react'
import {Button} from './ui/button'
import {Empty} from './common'
import type {Product} from '@/lib/model'

export function SearchBox({set,value,placeholder}:{set:(q:string)=>void;value:string;placeholder:string}){
 return <div className="search"><Search size={17}/><input type="search" aria-label={placeholder} value={value} placeholder={placeholder} onChange={e=>set(e.target.value)}/></div>
}
export function ProductName({p}:{p:Product}){
 return <div className="product-name">{p.photo?<Image src={'/photo/'+p.id+'?v='+encodeURIComponent(p.updated_at)} alt="" width={38} height={40} unoptimized/>:<span className="tile"><Package size={18} strokeWidth={1.6}/></span>}
 <div><strong>{p.name}</strong><small>{[p.brand,p.sku].filter(Boolean).join(' · ')}</small></div></div>
}
export function Grid<T>({heads,rows,cells,rowKey,empty='No matching records.',size=12}:{heads:string[];rows:T[];cells:(row:T)=>ReactNode[];rowKey:(row:T)=>string;empty?:string;size?:number}){
 const [page,set]=useState(0)
 if(rows.length===0)return <Empty>{empty}</Empty>
 const at=Math.min(page,Math.ceil(rows.length/size)-1)
 return <><div className="table-wrap"><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
 {rows.slice(at*size,(at+1)*size).map(row=><tr key={rowKey(row)}>{cells(row).map((cell,i)=><td key={heads[i]} data-col={heads[i]}>{cell}</td>)}</tr>)}
 </tbody></table></div>
 <div className="spread pager"><span>{at*size+1}–{Math.min((at+1)*size,rows.length)} of {rows.length}</span>
 {rows.length>size&&<div className="flex items-center gap-2"><Button variant="outline" aria-label="Previous page" size="icon-sm" disabled={!at} onClick={()=>set(at-1)}><ChevronLeft/></Button>
 {at+1} / {Math.ceil(rows.length/size)}<Button variant="outline" aria-label="Next page" size="icon-sm" disabled={(at+1)*size>=rows.length} onClick={()=>set(at+1)}><ChevronRight/></Button></div>}</div></>
}
