'use client'
import {Dialog,Popover} from 'radix-ui'
import {Command} from 'cmdk'
import {Check,ChevronsUpDown,Search,X,Inbox} from 'lucide-react'
import {useRouter} from 'next/navigation'
import {useRef,useState,type ReactNode} from 'react'
import {toast} from 'sonner'
import {Button} from './ui/button'
import {save} from '@/lib/actions'
import type {Named} from '@/lib/model'

export function Picker({items,label,value,onChange,name,placeholder='Select…',all,required=false}:{items:Named[];label:string;name?:string;value?:string;onChange?:(id:string)=>void;placeholder?:string;all?:string;required?:boolean}){
 const [open,set]=useState(false)
 const [selected,choose]=useState('')
 const id=value??selected
 const options=all?[{id:'',name:all},...items]:items
 return <Popover.Root open={open} onOpenChange={set} modal>
 {name&&<input type="hidden" name={name} value={id}/>}
 <Popover.Trigger asChild><button type="button" aria-label={label+(required?" (required)":"")} className="picker flex items-center gap-2 justify-between"><span className="truncate">{options.find(i=>i.id===id)?.name||placeholder}</span><ChevronsUpDown size={15} className="shrink-0 opacity-60"/></button></Popover.Trigger>
 <Popover.Portal><Popover.Content sideOffset={5} align="start" className="options">
 <Command label={label}><div className="flex items-center px-3 border-b"><Search size={16}/><Command.Input placeholder="Search…" aria-label={'Search '+label}/></div>
 <Command.List><Command.Empty>No matches</Command.Empty>
 {options.map(item=><Command.Item key={item.id} value={item.name+' '+item.id} onSelect={()=>{choose(item.id);onChange?.(item.id);set(false)}}>{item.name}{item.id===id&&<Check size={15}/>}</Command.Item>)}</Command.List>
 </Command></Popover.Content></Popover.Portal></Popover.Root>
}
export function Field({label,children}:{label:string;children:ReactNode}){return <div className="label">{label}{children}</div>}
export function Empty({children}:{children:ReactNode}){return <div className="empty"><Inbox strokeWidth={1.5} size={28}/>{children}</div>}
export function Status({active}:{active:boolean}){return <span className={'badge '+(!active?'gray':'')}>{active?'Active':'Archived'}</span>}
export function Heading({title,subtitle,children}:{title:string;subtitle:string;children?:ReactNode}){
 return <div className="heading"><div><h1>{title}</h1><p>{subtitle}</p></div><div className="flex gap-2 flex-wrap items-center">{children}</div></div>
}
export function FormDialog({title,trigger,action,defaults,children,submit='Save changes',danger,prepare,wide,onStart,disabled}:{title:string;trigger:ReactNode;action:string;defaults?:Record<string,unknown>;children:ReactNode;submit?:string;danger?:boolean;wide?:boolean;onStart?:()=>void;disabled?:boolean;prepare?:(form:FormData)=>Record<string,unknown>|Promise<Record<string,unknown>>}){
 const [open,set]=useState(false),[busy,pending]=useState(false),[error,report]=useState('')
 const router=useRouter()
 const key=useRef(''),lock=useRef(false)
 return <Dialog.Root open={open} onOpenChange={v=>{if(!lock.current){if(v){onStart?.();key.current=crypto.randomUUID();report('')}set(v)}}}>
 <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
 <Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content aria-describedby={undefined} className={'dialog '+(wide?'wide':'')} onOpenAutoFocus={e=>{if(window.innerWidth<700)e.preventDefault()}}>
 <header><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><Button type="button" aria-label="Close" variant="ghost" size="icon"><X/></Button></Dialog.Close></header>
 <form onSubmit={async e=>{
  e.preventDefault()
  if(lock.current)return
  lock.current=true;pending(true);report('')
  try{
    const form=new FormData(e.currentTarget)
    const data=prepare?await prepare(form):Object.fromEntries(form)
    const result=await save(action,{...defaults,...data,request:key.current})
    if(result.error){report(result.error);return}
    toast.success(action==='invite'?'Invitation sent':title+' · Saved')
    set(false);router.refresh()
  }catch(err){report(err instanceof Error&&err.name==='InputError'?err.message:'Unable to confirm the change. Check your connection and retry.')}finally{lock.current=false;pending(false)}
 }}>
 <div className="fields">{children}{error&&<div role="alert" className="problem">{error}</div>}</div>
 <footer><Dialog.Close asChild><Button type="button" disabled={busy} variant="outline">Cancel</Button></Dialog.Close><Button disabled={busy||disabled} variant={danger?'destructive':'default'}>{busy?'Saving…':submit}</Button></footer></form>
 </Dialog.Content></Dialog.Portal></Dialog.Root>
}
export function inputError(message:string):never{const err=new Error(message);err.name='InputError';throw err}
