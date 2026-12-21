const sample=['Alex','Morgan','Product Designer','Studio North','+1 415 555 0142','alex@example.com','https://example.com','San Francisco, CA']
const fields=['First name','Last name','Job title','Company','Phone number','Email address','Website','Address']
const drafts=[Array(8).fill(''),Array(8).fill('')]
const businessSample=['','','','Studio North','+1 415 555 0142','office@example.com','https://example.com','San Francisco, CA']
let isBusiness=false
const started=[false,false]
function track(action){
 window.gtag?.('event',action,{card_type:isBusiness?'business':'individual'})
}
function selectType(next){
 for(const e of details.elements)drafts[+isBusiness][e.dataset.index]=e.value
 isBusiness=next
 individual.setAttribute('aria-pressed',String(!next))
 business.setAttribute('aria-pressed',String(next))
 details.classList.toggle('business',next)
 details.replaceChildren()
 fields.forEach((label,i)=>{
 if(next&&i<3)return
 if(next)label=['','','','Business name','Business phone','Business email','Website','Business address'][i]
 details.insertAdjacentHTML('beforeend','<label>'+label+'<input data-index="'+i+'" maxlength="110" name="'+['given-name','family-name','organization-title','organization','tel','email','url','street-address'][i]+'" type="'+({4:'tel',5:'email',6:'url'}[i]||'text')+'" placeholder="'+(next?businessSample:sample)[i]+'"></label>')
 const input=details.elements[details.elements.length-1]
 input.value=drafts[+next][i]
 input.required=next&&i===3
 })
 render()
}
individual.onclick=()=>{selectType(false);track('select_individual')}
business.onclick=()=>{selectType(true);track('select_business')}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+el.dataset.i+'"/></svg>'))
for(let i=0;i<38;i++)waves.insertAdjacentHTML('beforeend','<path fill="none" stroke="#42b6a6" opacity=".32" d="M-10 '+(210+i*6)+' C140 '+(520+i*3)+' 340 '+(110+i*11)+' 500 '+(320-i*5)+'"/>')
const escapeValue=s=>s.replace(/[\\,;]/g,'\\$&')
function render(){
 const values=Array(8).fill('')
 for(const e of details.elements)values[e.dataset.index]=e.value.trim()
 const demo=!values.some(Boolean)
 const [first,last,title,org,tel,email,url,address]=demo?(isBusiness?businessSample:sample):values
 const full=[first,last].filter(Boolean).join(' ')||org||email||tel||title||url||address
 const rows=['BEGIN:VCARD','VERSION:3.0','N:'+escapeValue(last)+';'+escapeValue(first)+';;;','FN:'+escapeValue(full)]
 if(isBusiness)rows.push('X-ABShowAs:COMPANY')
 for(const [key,val] of Object.entries({ORG:org,TITLE:title,[isBusiness?'TEL;TYPE=WORK,VOICE':'TEL;TYPE=CELL']:tel,EMAIL:email,URL:url&&!/^https?:\/\//i.test(url)?'https://'+url:url})){
 if(val)rows.push(key+':'+escapeValue(val))
 }
 if(address)rows.push('ADR;TYPE=WORK:;;'+escapeValue(address)+';;;;')
 rows.push('END:VCARD','')
 const qr=new QR(0,0)
 qr.addData(String.fromCharCode(...new TextEncoder().encode(rows.join('\r\n'))))
 try{qr.make()}catch{
 if(!download.disabled)track('qr_error')
 code.hidden=true;code.style.display='none';person.textContent='Please shorten your details';role.textContent='This contact exceeds QR capacity.';download.disabled=printBtn.disabled=true;return
 }
 code.hidden=false;code.style.display='block';download.disabled=printBtn.disabled=false
 const size=qr.moduleCount, scale=Math.ceil(1400/(size+8))
 code.width=code.height=(size+8)*scale
 const ctx=code.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,code.width,code.height)
 ctx.fillStyle='#102e30'
 qr.modules.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)}))
 person.textContent=full
 role.textContent=isBusiness?(tel||email||url):[title,org].filter(v=>v&&v!==full).join(' · ')
 document.getElementById('status').textContent=demo?'Sample':'Live preview'
}
details.oninput=()=>{
 if(!started[+isBusiness]){
 started[+isBusiness]=true
 track('form_started')
 }
 render()
}
details.onsubmit=e=>e.preventDefault()
clearAll.onclick=()=>{
 track('form_clear')
 started[+isBusiness]=false
 for(const e of details.elements)e.value="";render();details.elements[0].focus()}
function ready(){
 if(isBusiness&&!details.elements[0].value.trim())details.elements[0].value=''
 render()
 if(!Array.from(details.elements).some(e=>e.value.trim())){details.elements[0].setCustomValidity('Enter your details to replace the sample.');details.reportValidity();details.elements[0].setCustomValidity('');return false}
 return details.reportValidity()
}
const saveDialog=document.getElementById('savePng')
const pngImage=saveDialog.querySelector('img')
const pngLink=saveDialog.querySelector('a')
const shareButton=document.getElementById('sharePng')
saveDialog.onclose=()=>{
 URL.revokeObjectURL(pngLink.href)
 pngLink.removeAttribute('href')
 pngImage.removeAttribute('src')
 shareButton.onclick=null
}
download.onclick=()=>{
 if(!ready()||download.disabled)return
 track('qr_download')
 const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
 code.toBlob(blob=>{
 const url=blob?URL.createObjectURL(blob):code.toDataURL()
 if(!mobile||!saveDialog.showModal){
 const link=document.createElement('a')
 link.download=pngLink.download
 link.href=url
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
 return
 }
 pngImage.src=pngLink.href=url
 shareButton.hidden=true
 saveDialog.showModal()
 if(!blob||!navigator.share||!navigator.canShare)return
 const data={files:[new File([blob],pngLink.download,{type:'image/png'})]}
 if(!navigator.canShare(data))return
 shareButton.hidden=false
 shareButton.onclick=async()=>{
 try{await navigator.share(data)}
 catch(error){if(error.name!=='AbortError')shareButton.hidden=true}
 }
 },'image/png')
}
printBtn.onclick=()=>{if(ready()){track('qr_print');window.print()}}
selectType(false)
