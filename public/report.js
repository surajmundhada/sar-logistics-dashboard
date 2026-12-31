const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=p=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(p/100)
const days=(a,b)=>a&&b?(Date.parse(b)-Date.parse(a))/86400000:null
function table(title,heads,rows,control=""){
 return '<section class="grid"><article><div class="flex rank-head"><h2>'+esc(title)+'</h2>'+control+'</div><div class="scroll"><table><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td class="'+(String(v).length>28?'wrap':'')+'">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></article></section>'
}
function alerts(j){
 return [!j.paid&&days(j.invoice,'2026-12-15')>60,j.status==='Delivered'&&!j.invoice,j.gp<0]
}
function toRow(j){
 const [aged,missing,loss]=alerts(j)
 return [['Sep','Oct','Nov'][Number(j.date.slice(5,7))-9],j.raw.region,j.branch,j.raw.owner,j.raw.mode,j.raw.direction,
 j.rev,j.gp,1,days(j.invoice,j.paid)||0,+!!j.paid,+aged,aged?j.rev:0,+missing,missing?j.rev:0,+loss,loss?-j.gp:0,+(aged||missing||loss),j]
}
function quality(jobs){
 const active=jobs.filter(j=>j.ok)
 const raw=jobs.concat(jobs.filter(j=>j.raw.duplicate))
 const totals=a=>[a.length,...['rev','gp'].map(k=>money(a.reduce((n,j)=>n+j[k],0)))]
 const rules=[
 ['Exact duplicate',j=>j.raw.duplicate,'Keep one identical 16-field record. Ask branches to enforce unique references.'],
 ['Foreign amounts',j=>j.raw.currency!=='INR','Use booking-date FBIL rates or latest prior publication. Round each amount to paise.'],
 ['Provisional FX',j=>j.raw.provisional,'Use day-first estimates only in reconciliation. Obtain the actual date from branch.'],
 ['Non-day-first date',j=>j.date&&j.date!==j.raw.booking_date.split('/').reverse().join('-'),'Resolve using valid calendar dates, reporting period and invoice order. Request ISO dates.'],
 ['Period inference',j=>j.method==='period','Only one interpretation falls in Sep–Nov 2026. Retain the original.'],
 ['Invoice inference',j=>j.method==='invoice order','Only one candidate precedes or matches the invoice.'],
 ['Ambiguous booking',j=>j.review?.includes('ambiguous'),'Hold for the branch to confirm both day and month.'],
 ['Invoice before booking',j=>j.review?.includes('invoice before'),'Hold until the branch checks both timestamps.'],
 ['Owner spelling',j=>j.raw.owner!==j.raw.salesperson,'Trim and normalize case. Resolve aliases only within a confirmed branch. Confirm staff IDs before access.'],
 ['Zone mismatch',j=>j.raw.zone!==j.raw.region,'Map Pune to West. Correct the branch master.'],
 ['Cancelled',j=>j.status==='Cancelled','Exclude from operational KPIs.'],
 ['Cancelled with amounts',j=>j.review?.includes('cancelled with'),'Ask finance to verify reversals or fees. Preserve source amounts.'],
 ['Extreme margin',j=>j.review?.includes('extreme margin'),'Hold margins above the upper outlier threshold. Verify revenue with the branch.'],
 ['Extreme cost',j=>j.review?.includes('extreme cost'),'Hold unusually high costs when the loss exceeds revenue. Verify units and decimal places.'],
 ['Retained loss',j=>j.ok&&j.gp<0,'Keep plausible losses. Review pricing and distinguish open estimates from delivered jobs.'],
 ['Missing invoice date',j=>j.ok&&alerts(j)[1],'Keep revenue. Confirm issuance with billing. Exclude from timing.'],
 ['Unpaid over 60 days',j=>j.ok&&alerts(j)[0],'Check receipts with collections. Revenue is not the outstanding balance.']
 ]
 const report=rules.map(([name,test,why])=>{
  const matches=jobs.filter(test)
  return [name,matches.length,matches.slice(0,3).map(j=>j.id+' · row '+j.row+(name==='Exact duplicate'?' / '+j.raw.duplicate:'')).join(', '),why]
 }).filter(r=>r[1])
 return '<section id="quality-report"><p>All authorized shipments · Dashboard filters do not apply · Invoice age as of 15 December 2026</p>'+
 table('Reconciliation',['Stage','Jobs','Revenue','Gross profit'],[['Source in INR',...totals(raw)],['Unique',...totals(jobs)],['Active',...totals(jobs.filter(j=>j.status!=='Cancelled'))],['Eligible',...totals(active)]])+
 '<p>Source totals include duplicates and provisional exchange rates. Gross profit (GP) = revenue − cost.</p>'+
 table('Findings',['Issue','Count','Examples','Action and reason'],report)+
 '<p>One job can have several issues. Both outlier thresholds use Q3 + 3 × IQR on the fixed reference population.</p>'+
 table('Branch review queue',['Job','Branch','Original date','Reason','Also flagged'],jobs.filter(j=>j.review).map(j=>[j.id,j.branch,j.raw.booking_date,j.review,alerts(j)[0]?'Unpaid over 60 days':'—']))+'</section>'
}
let salesMetric=0
function rankingControl(group,selected){
 const buttons=['Revenue','Gross profit'].map((label,i)=>
  '<button type="button" aria-pressed="'+(i===selected)+'" onclick="sortRanking(this,'+i+')">'+label+'</button>')
 return '<div class="switch ranking" role="group" aria-label="Rank '+group+' by" data-ranking="'+group+'">'+buttons.join('')+'</div>'
}
function sortRanking(button,i){
 const group=button.parentElement.dataset.ranking
 if(group==='salespeople')salesMetric=i
 else metric=i
 render()
 $('[data-ranking="'+group+'"] button[aria-pressed=true]').focus({preventScroll:true})
}
function salespersonTable(rows){
 const reps=[...new Set(rows.map(r=>r[3]))].map(name=>[name,sum(rows.filter(r=>r[3]===name))])
 const rank=i=>[...reps].sort((a,b)=>b[1][i]-a[1][i]).map(([name,x],n)=>[n+1,name,money(x[0]),money(x[1]),...stats(x).slice(2,4)])
 const heads=['Rank','Salesperson','Revenue','Gross profit','Margin','Jobs']
 return table('Ranked by '+(salesMetric?'gross profit':'revenue'),heads,rank(salesMetric),rankingControl('salespeople',salesMetric))
}
function exceptionTable(rows){
 const details=rows.filter(r=>r[17]).map(r=>{
 const j=r[18]
 return [j.id,j.branch,j.raw.owner,j.raw.customer,j.status,alerts(j).map((v,i)=>v?['Unpaid '+days(j.invoice,'2026-12-15')+' days','No invoice date','Loss'][i]:'').filter(Boolean).join(', '),money(j.rev),money(j.gp)]
 })
 return table('Exception details',['Job','Branch','Owner','Customer','Status','Follow-up','Revenue','Gross profit'],details)
}
const jobs=JSON.parse($('#payload').textContent)
const data=jobs.filter(j=>j.ok).map(toRow)
$('#workspace').innerHTML='<div class=filters></div><div id=content></div>'
$('nav a[href="#data"]').insertAdjacentHTML('beforebegin','<a href="#salespeople" title="Salespeople"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2 M16 5a4 4 0 0 1 0 7 M18 15q4 1 4 6"/></svg><span>Salespeople</span></a>')
document.head.insertAdjacentHTML('beforeend',`<style>
.filters[hidden]{display:none}
.rank-head{flex-wrap:wrap;justify-content:space-between;gap:12px}
.ranking button{padding:8px 12px;font-weight:600;white-space:nowrap}
.ranking button[aria-pressed=true]{background:#4056c7;color:white;box-shadow:0 1px 4px #00163930}
.ranking button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.ranking button[aria-pressed=false]:hover{color:var(--fg)}
#quality-report .grid:first-of-type tbody tr:last-child{font-weight:700;background:var(--bg)}
#content a{color:var(--blue);font-weight:600}
@media(max-width:540px){.ranking{width:100%}.ranking button{flex:1;justify-content:center}}
</style>`)
let view
function navigate(){
 const links=[...document.querySelectorAll('nav a')]
 const current=links.find(a=>a.hash===location.hash)||links[0]
 view=current.hash.slice(1)
 for(const a of links){
  a.classList.toggle('on',a===current)
  if(a===current)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 $('.crumb b').textContent=current.title
 $('h1').textContent=view==='overview'?'Sales & operations':current.title
 document.title=current.title+' | SAR Logistics'
 $('.filters').hidden=view==='data'
 if(view==='data')$('#content').innerHTML=quality(jobs)
 else render()
 window.scrollTo(0,0)
}
