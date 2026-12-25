import test from 'node:test'
import assert from 'node:assert/strict'
import { profile } from '../src/data/portfolio.js'
import { resolveContactService, validateContact, buildContactPayload, sendContact, webmailOptions, draftText } from '../src/utils/contactDelivery.js'

const recipient=profile.email
const fields={name:' Jane Doe ',email:'jane@example.com',subject:' Project & inquiry ',message:'Hello!\nCan we talk?',website:''}
const service=resolveContactService({},recipient)

test('Telegraph defaults to direct delivery to resume inbox',()=>{
  assert.equal(service.kind,'formsubmit')
  assert.equal(decodeURIComponent(service.url),'https://formsubmit.co/ajax/'+recipient)
  assert.equal(resolveContactService({formsubmitId:'anonymous-id'},recipient).url,'https://formsubmit.co/ajax/anonymous-id')
})

test('optional contact services retain priority and reply-to details',()=>{
  const formspree=resolveContactService({formspreeEndpoint:'https://formspree.io/f/test',web3formsAccessKey:'public-key'},recipient)
  assert.equal(formspree.kind,'formspree')
  assert.equal(buildContactPayload(fields,formspree)._replyto,fields.email)
  const web3forms=resolveContactService({web3formsAccessKey:'public-key'},recipient)
  const payload=buildContactPayload(fields,web3forms)
  assert.equal(web3forms.kind,'web3forms')
  assert.equal(payload.access_key,'public-key')
  assert.equal(payload.replyto,fields.email)
})

test('submission sends all fields with validated visitor reply-to',async()=>{
  let request
  const result=await sendContact(fields,service,{fetcher:async(url,options)=>{
    request={url,...options}
    return {ok:true,json:async()=>({success:'true',message:'The form was submitted successfully.'})}
  }})
  assert.equal(request.url,service.url)
  assert.equal(request.method,'POST')
  assert.equal(request.headers.Accept,'application/json')
  const data=JSON.parse(request.body)
  assert.equal(data.name,'Jane Doe')
  assert.equal(data.email,fields.email)
  assert.equal(data.subject,'Project & inquiry')
  assert.equal(data.message,fields.message)
  assert.equal(data._replyto,fields.email)
  assert.equal(data._honey,'')
  assert.equal(result.state,'success')
})

test('one-time activation is distinguished from ordinary success',async()=>{
  const result=await sendContact(fields,service,{fetcher:async()=>({ok:true,json:async()=>({success:'false',message:'Please activate your form. Check your email.'})})})
  assert.equal(result.state,'activation')
})

test('provider rejection, rate limits and invalid response never claim success',async()=>{
  for(const response of [
    {ok:false,status:429,json:async()=>({success:true})},
    {ok:true,json:async()=>({success:false})},
    {ok:true,json:async()=>({})},
    {ok:true,json:async()=>{throw new Error('Not JSON')}},
  ])await assert.rejects(sendContact(fields,service,{fetcher:async()=>response}))
})

test('invalid and honeypot submissions are never sent',async()=>{
  assert.match(validateContact({...fields,email:'invalid'}),/valid email/)
  assert.match(validateContact({...fields,message:' '}),/four fields/)
  let calls=0
  for(const values of [{...fields,email:'invalid'},{...fields,website:'bot'}]){
    await assert.rejects(sendContact(values,service,{fetcher:async()=>{calls++}}))
  }
  assert.equal(calls,0)
})

test('Gmail and Outlook open prefilled web drafts; Rediffmail opens inbox',()=>{
  const [gmail,outlook,rediff]=webmailOptions(fields,recipient)
  for(const provider of [gmail,outlook]){
    const url=new URL(provider.url)
    assert.equal(url.searchParams.get('to'),recipient)
    assert.equal(url.searchParams.get(provider.id==='gmail'?'su':'subject'),'Project & inquiry')
    assert.equal(url.searchParams.get('body'),'Hello!\nCan we talk?\n\nFrom: Jane Doe\nEmail: jane@example.com')
  }
  assert.equal(rediff.url,'https://mail.rediff.com/')
  assert.match(draftText(fields,recipient),/Subject: Project & inquiry/)
  assert.match(draftText(fields,recipient),/Email: jane@example.com/)
})
