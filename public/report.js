const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=p=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(p/100)
const days=(a,b)=>a&&b?(Date.parse(b)-Date.parse(a))/86400000:null
function table(title,heads,rows){
 return '<section class="grid"><article><h2>'+esc(title)+'</h2><div class="scroll"><table><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td class="'+(String(v).length>28?'wrap':'')+'">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></article></section>'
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
 ['Owner spelling',j=>j.raw.owner!==j.raw.salesperson,'Trim and normalize case. Resolve Rahul S and Priya N in Mumbai only. Confirm staff IDs before access.'],
 ['Zone mismatch',j=>j.raw.zone!==j.raw.region,'Map Pune to West. Correct the branch master.'],
 ['Cancelled',j=>j.status==='Cancelled','Exclude from operational KPIs.'],
 ['Cancelled with amounts',j=>j.review?.includes('cancelled with'),'Ask finance to verify reversals or fees. Preserve source amounts.'],
 ['Extreme margin',j=>j.review?.includes('extreme margin'),'Hold GP above the 52.61% outlier threshold. Verify revenue with the branch.'],
 ['Extreme cost',j=>j.review?.includes('extreme cost'),'Hold costs over ₹9,50,170 with margin below −100%. Verify units and decimal places.'],
 ['Retained loss',j=>j.ok&&j.gp<0,'Keep plausible losses. Review pricing and distinguish open estimates from delivered jobs.'],
 ['Missing invoice date',j=>j.ok&&alerts(j)[1],'Keep revenue. Confirm issuance with billing. Exclude from timing.'],
 ['Unpaid over 60 days',j=>j.ok&&alerts(j)[0],'Check receipts with collections. Revenue is not the outstanding balance.']
 ]
 const report=rules.map(([name,test,why])=>{
  const matches=jobs.filter(test)
  return [name,matches.length,matches.slice(0,3).map(j=>j.id+' · row '+j.row+(name==='Exact duplicate'?' / '+j.raw.duplicate:'')).join(', '),why]
 }).filter(r=>r[1])
 return '<section id=data><h2>Data quality · Entire authorized scope</h2><p>Unaffected by dashboard filters. Invoice age uses 15 December 2026. Source totals include duplicate copies and provisional FX. Issue counts overlap. Both outlier thresholds use Q3 + 3 × IQR on the fixed reference population.</p>'+
 table('Reconciliation',['Stage','Jobs','Revenue','GP'],[['Source in INR',...totals(raw)],['Unique',...totals(jobs)],['Active',...totals(jobs.filter(j=>j.status!=='Cancelled'))],['Eligible',...totals(active)]])+
 table('Findings',['Issue','Count','Examples','Action and reason'],report)+
 table('Branch review queue',['Job','Branch','Original date','Reason','Also flagged'],jobs.filter(j=>j.review).map(j=>[j.id,j.branch,j.raw.booking_date,j.review,alerts(j)[0]?'Unpaid over 60 days':'—']))+'</section>'
}
function extra(rows){
 const reps=[...new Set(rows.map(r=>r[3]))].map(name=>[name,sum(rows.filter(r=>r[3]===name))])
 const rank=i=>[...reps].sort((a,b)=>b[1][i]-a[1][i]).map(([name,x],n)=>[n+1,name,money(x[0]),money(x[1]),...stats(x).slice(2,4)])
 const heads=['Rank','Salesperson','Revenue','GP','Margin','Jobs']
 const details=rows.filter(r=>r[17]).map(r=>{
 const j=r[18]
 return [j.id,j.branch,j.raw.owner,j.raw.customer,j.status,alerts(j).map((v,i)=>v?['Unpaid '+days(j.invoice,'2026-12-15')+' days','No invoice date','Loss'][i]:'').filter(Boolean).join(', '),money(j.rev),money(j.gp)]
 })
 return table('Exception details',['Job','Branch','Owner','Customer','Status','Follow-up','Revenue','GP'],details)+
 '<section id=salespeople>'+table('Salespeople by '+(metric?'gross profit':'revenue'),heads,rank(metric))+'<button onclick="metric=1-metric;render()">Rank by '+(metric?'revenue':'GP')+'</button></section>'
}
const jobs=JSON.parse($('#payload').textContent)
const data=jobs.filter(j=>j.ok).map(toRow)
$('#workspace').innerHTML='<div class=filters></div><div id=content></div>'+quality(jobs)
$('nav').insertAdjacentHTML('beforeend','<a href="#salespeople" title="Salespeople">'+icon(3)+'<span>Salespeople</span></a>')
