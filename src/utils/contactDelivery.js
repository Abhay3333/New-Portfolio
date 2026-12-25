const FORMSUBMIT='https://formsubmit.co/ajax/'
const WEB3FORMS='https://api.web3forms.com/submit'

export function resolveContactService({formspreeEndpoint='',web3formsAccessKey='',formsubmitId=''}={},recipient){
  const endpoint=formspreeEndpoint.trim(),key=web3formsAccessKey.trim(),id=formsubmitId.trim()
  if(endpoint)return {kind:'formspree',name:'Formspree',url:endpoint}
  if(key)return {kind:'web3forms',name:'Web3Forms',url:WEB3FORMS,accessKey:key}
  // No private credentials in the browser. The first FormSubmit submission
  // requests activation from the recipient; later submissions go to the inbox.
  return {kind:'formsubmit',name:'FormSubmit',url:FORMSUBMIT+encodeURIComponent(id||recipient).replace(/%40/g,'@')}
}

export function normalizeContact(values){
  return {
    name:values.name.trim(),email:values.email.trim(),subject:values.subject.trim().replace(/[\r\n]+/g,' '),
    message:values.message.trim(),website:values.website?.trim()||'',
  }
}

export function validateContact(values){
  const form=normalizeContact(values)
  if(!form.name||!form.email||!form.subject||!form.message)return 'Please fill in all four fields.'
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))return 'Please enter a valid email address.'
  if(form.name.length>100||form.email.length>200||form.subject.length>140||form.message.length>3000)return 'Please keep your message within the field limits.'
  return ''
}

export function buildContactPayload(values,service){
  const {website,...fields}=normalizeContact(values)
  if(service.kind==='formsubmit')return {...fields,_subject:`Portfolio: ${fields.subject}`,_replyto:fields.email,_template:'table',_honey:website}
  if(service.kind==='web3forms')return {...fields,access_key:service.accessKey,replyto:fields.email,from_name:'Frontier Portfolio',botcheck:Boolean(website)}
  return {...fields,_replyto:fields.email,_gotcha:website}
}

export async function sendContact(values,service,{fetcher=fetch,signal}={}){
  const error=validateContact(values)
  if(error)throw new Error(error)
  if(normalizeContact(values).website)throw new Error('Unable to send this message.')
  const response=await fetcher(service.url,{
    method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify(buildContactPayload(values,service)),signal,
  })
  let result
  try{result=await response.json()}catch{throw new Error('The delivery service returned an unexpected response.')}
  const message=typeof result?.message==='string'?result.message:''
  if(service.kind==='formsubmit'&&/activat(?:e|ion)|confirm your (?:email|form)/i.test(message)&&!/already activated|successfully activated/i.test(message)){
    return {state:'activation',message:'The email service requires the recipient to confirm one-time activation. Your message is still here; you can also use webmail below.'}
  }
  const accepted=result?.success===true||result?.success==='true'||(service.kind==='formspree'&&result?.ok===true)
  if(!response.ok||!accepted)throw new Error(response.status===429?'Too many messages. Please try again later.':'The delivery service could not confirm your submission. Please try again or use webmail.')
  return {state:'success',message:'Telegram submitted successfully. Thank you for reaching out!'}
}

export function createEmailDraft(values,recipient){
  const fields=normalizeContact(values)
  const sender=[fields.name&&`From: ${fields.name}`,fields.email&&`Email: ${fields.email}`].filter(Boolean).join('\n')
  return {to:recipient,subject:fields.subject||'Portfolio inquiry',body:[fields.message,sender].filter(Boolean).join('\n\n')}
}

export function webmailOptions(values,recipient){
  const {to,subject,body}=createEmailDraft(values,recipient)
  const q=encodeURIComponent
  return [
    {id:'gmail',name:'Gmail',description:'Open a prefilled draft',url:`https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&su=${q(subject)}&body=${q(body)}`},
    {id:'outlook',name:'Outlook',description:'Open a prefilled draft',url:`https://outlook.live.com/mail/0/deeplink/compose?to=${q(to)}&subject=${q(subject)}&body=${q(body)}`},
    {id:'rediffmail',name:'Rediffmail',description:'Open inbox and paste draft',url:'https://mail.rediff.com/'},
  ]
}

export function draftText(values,recipient){
  const {to,subject,body}=createEmailDraft(values,recipient)
  return `To: ${to}\nSubject: ${subject}\n\n${body}`
}

