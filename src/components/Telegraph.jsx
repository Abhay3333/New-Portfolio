import { useEffect, useRef, useState } from 'react'
import { profile } from '../data/portfolio.js'
import { resolveContactService, sendContact, validateContact, webmailOptions, draftText } from '../utils/contactDelivery.js'

const initial={name:'',email:'',subject:'',message:'',website:''}
const service=resolveContactService({
  formspreeEndpoint:import.meta.env.VITE_FORMSPREE_ENDPOINT,
  web3formsAccessKey:import.meta.env.VITE_WEB3FORMS_ACCESS_KEY,
  formsubmitId:import.meta.env.VITE_FORMSUBMIT_ID,
},profile.email)

export default function Telegraph(){
  const [fields,setFields]=useState(initial),[status,setStatus]=useState(null),[sending,setSending]=useState(false),[toast,setToast]=useState('')
  const [showWebmail,setShowWebmail]=useState(false)
  const timerRef=useRef(null),requestRef=useRef(null),webmailRef=useRef(null)
  useEffect(()=>()=>{
    window.clearTimeout(timerRef.current)
    const active=requestRef.current
    requestRef.current=null
    active?.abort()
  },[])
  useEffect(()=>{
    if(showWebmail)webmailRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'})
  },[showWebmail])
  function change(e){
    setFields(v=>({...v,[e.target.name]:e.target.value}))
    setStatus(null)
  }
  function showToast(message){
    setToast(message);window.clearTimeout(timerRef.current)
    timerRef.current=window.setTimeout(()=>setToast(''),2200)
  }
  async function copyText(value,confirmation){
    try{
      if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(value);showToast(confirmation)
    }catch{
      const el=document.createElement('textarea');el.value=value;el.style.position='fixed';el.style.opacity='0';document.body.appendChild(el);el.select()
      let ok;try{ok=document.execCommand('copy')}catch{ok=false}finally{el.remove()}
      showToast(ok?confirmation:'Clipboard unavailable. Please copy the details manually.')
    }
  }
  async function send(e){
    e.preventDefault()
    if(requestRef.current||sending||fields.website)return
    const error=validateContact(fields)
    if(error){setStatus({state:'error',message:error});return}
    const controller=new AbortController()
    requestRef.current=controller
    const timeout=window.setTimeout(()=>controller.abort('timeout'),15000)
    setSending(true);setStatus(null)
    try{
      const result=await sendContact(fields,service,{signal:controller.signal})
      if(controller.signal.aborted)return
      setStatus(result)
      if(result.state==='success')setFields(initial)
      else setShowWebmail(true)
    }catch{
      if(controller.signal.aborted&&controller.signal.reason!=='timeout')return
      setStatus({state:'error',message:controller.signal.aborted?'The request timed out. Delivery was not confirmed. Your message is preserved; you can also use webmail.':'The email service could not confirm your submission. Your message is preserved. Please try again or use webmail.'})
      setShowWebmail(true)
    }finally{
      window.clearTimeout(timeout)
      if(requestRef.current===controller){requestRef.current=null;setSending(false)}
    }
  }
  return <div className="telegraph">
    <p className="drawer-intro">Want to discuss an opportunity or a project? Send a message directly to my inbox.</p>
    <div className="email-card">
      <span className="email-address">{profile.email}</span>
      <button type="button" onClick={()=>copyText(profile.email,'Email copied!')} className="outline-button">Copy Email</button>
    </div>
    <form onSubmit={send} className="telegraph-form" aria-busy={sending}>
      <label>Name<input name="name" value={fields.name} onChange={change} disabled={sending} required autoComplete="name" maxLength={100} placeholder="Your name"/></label>
      <label>Email<input name="email" type="email" value={fields.email} onChange={change} disabled={sending} required autoComplete="email" maxLength={200} placeholder="you@example.com"/></label>
      <label>Subject<input name="subject" value={fields.subject} onChange={change} disabled={sending} required maxLength={140} placeholder="Project or opportunity"/></label>
      <label>Message<textarea name="message" value={fields.message} onChange={change} disabled={sending} required maxLength={3000} rows={5} placeholder="Tell me what you have in mind."/></label>
      <label className="honeypot" aria-hidden="true">Website<input name="website" value={fields.website} onChange={change} tabIndex={-1} autoComplete="off"/></label>
      <button className="gold-button" type="submit" disabled={sending}>{sending?'Sending telegram…':'Send Telegram'}</button>
      <p className="telegraph-delivery-note">Your message is processed by {service.name}. No email app required.</p>
      {status&&<p className={'form-status '+status.state} role={status.state==='error'?'alert':'status'}>{status.message}</p>}
      <button className="webmail-toggle text-link" type="button" aria-expanded={showWebmail} aria-controls="telegraph-webmail" onClick={()=>setShowWebmail(v=>!v)}>
        <span>Use email app instead</span><span aria-hidden="true">{showWebmail?'−':'+'}</span>
      </button>
      {showWebmail&&<div className="webmail-options" id="telegraph-webmail" ref={webmailRef}>
        <p>Choose your mail provider. Review and send the draft from your own account.</p>
        {webmailOptions(fields,profile.email).map(provider=><a key={provider.id} className="webmail-option" href={provider.url} target="_blank" rel="noopener noreferrer">
          <span><strong>{provider.name}</strong><small>{provider.description}</small></span><span aria-hidden="true">↗</span>
        </a>)}
        <button className="outline-button webmail-copy" type="button" onClick={()=>copyText(draftText(fields,profile.email),'Email draft copied!')}>Copy email draft</button>
      </div>}
    </form>
    {toast&&<div className="copy-toast" role="status">{toast}</div>}
  </div>
}

