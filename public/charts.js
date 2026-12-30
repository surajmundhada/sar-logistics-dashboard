const labels=['months','zones','branches','salespeople','modes','directions']
const vals=i=>[...new Set(data.map(r=>r[i]))].sort(i?undefined:(a,b)=>['Sep','Oct','Nov'].indexOf(a)-['Sep','Oct','Nov'].indexOf(b))
$('.filters').innerHTML=labels.map((l,i)=>'<select aria-label="'+l+'"><option value="">'+(i?'All '+l:'Sep – Nov 2026')+'</option>'+vals(i).map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>').join('')+'<button onclick="resetAll()">Reset</button>'
const filters=[...document.querySelectorAll('select')]
function resetAll(){filters.forEach(f=>f.value='');render()}
filters.forEach(f=>f.onchange=render)
function sum(rows){return Array.from({length:12},(_,i)=>rows.reduce((a,r)=>a+r[i+6],0))}
function cash(v){if(v<0)return "−"+cash(-v);return '₹'+(v>=1e9?(Math.round(v/1e7)/100).toFixed(2)+' Cr':v>=1e7?(Math.round(v/1e5)/100).toFixed(2)+' L':(v/100).toLocaleString('en-IN',{maximumFractionDigits:2}))}
function stats(d){return [cash(d[0]),cash(d[1]),d[0]?(100*d[1]/d[0]).toFixed(2)+'%':'—',d[2].toLocaleString('en-IN'),d[4]?(d[3]/d[4]).toFixed(2)+' days':'—']}
function render(){
const rows=data.filter(r=>filters.every((f,i)=>!f.value||f.value==r[i])),d=sum(rows)
if(!rows.length){$('#content').innerHTML='<article style="margin-top:24px">No jobs match these filters. <button onclick="resetAll()">Reset filters</button></article>';return}
if(view==='salespeople'){
 $('#content').innerHTML='<p>Gross profit (GP) = revenue − cost. Margin is gross profit as a percentage of revenue.</p>'+salespersonTable(rows)
 return
}
const split=i=>vals(i).map(v=>[v,sum(rows.filter(r=>r[i]==v))]).filter(x=>x[1][2])
let m=split(0),z=split(1).sort((a,b)=>b[1][metric]-a[1][metric]),max=Math.max(...m.map(x=>x[1][0])),min=Math.min(0,...m.map(x=>x[1][1])),range=max-min
let cards=['Revenue','Gross profit','Gross margin','Eligible jobs','Payment time'].map((l,i)=>'<article style="--tone:'+['white','var(--teal)','var(--blue)','var(--amber)','var(--blue)'][i]+'"><div class=flex><i>'+icon(8+i)+'</i>'+l+'</div><b class=big>'+stats(d)[i]+'</b><p>'+['Recorded in INR','GP = revenue − cost','Gross profit ÷ revenue × 100','After review checks',d[4]+' paid invoices'][i]+'</p></article>').join('')
let chart=m.map(([label,x])=>'<div class=col>'+x.slice(0,2).map(v=>'<div class=bar style="position:relative;bottom:'+(-100*min/range+100*Math.min(v,0)/range)+'%;height:'+Math.abs(v)*100/range+'%"><b>'+((max>=1e9?v/1e9:v/1e7).toFixed(2))+'</b></div>').join('')+'<label>'+label+'</label></div>').join('')
let zones=z.map(([l,x])=>'<div class=zone><div class=flex><b>'+esc(l)+'</b><span class=end>'+x[2]+' jobs</span><b>'+cash(x[metric])+'</b></div><div class=track><div style="width:'+100*Math.abs(x[metric])/Math.max(1,...z.map(y=>Math.abs(y[1][metric])))+'%;background:'+(x[metric]<0?'var(--red)':metric?'var(--teal)':'var(--blue)')+'"></div></div></div>').join('')
let flags=['Unpaid over 60 days','Missing invoice dates','Loss-making jobs'].map((l,i)=>'<article style="--tone:var(--'+['amber','blue','red'][i]+')"><div class=flex><i>'+icon([12,6,4][i])+'</i><b>'+l+'</b><strong class=end>'+d[5+2*i]+'</strong></div><p>'+cash(d[6+2*i])+' '+['in associated revenue','potentially unbilled','in recorded losses'][i]+'</p></article>').join('')
let table=split(2).sort((a,b)=>b[1][0]-a[1][0]).map(([l,x])=>'<tr><td>'+[esc(l),...stats(x),x[11]].join('</td><td>')+'</td></tr>').join('')
const summary='<section class="metrics grid">'+cards+'</section>'
const performanceView='<section class="graphs grid"><article><h2>Monthly performance</h2><p><b style="color:var(--blue)">● Revenue</b>　<b style="color:var(--teal)">● Gross profit</b>　 INR '+(max>=1e9?'crore':'lakh')+'</p><div class=plot>'+chart+'</div></article><article><div class="flex rank-head"><h2>Zone ranking</h2>'+rankingControl('zones',metric)+'</div>'+zones+'</article></section>'
const exceptions='<section class=exceptions><div class="attention flex"><h2>'+d[11]+' jobs with exceptions</h2><span class=tag> · '+(d[5]+d[7]+d[9]-d[11])+' with multiple flags</span><a class=end href="'+(view==='exceptions'?'#branches">View branches':'#exceptions">View details')+' →</a></div><div class="alerts grid">'+flags+'</div></section>'
const branches='<section class=grid><article><h2>Branch performance</h2><div class=scroll><table><thead><tr><th>Branch</th><th>Revenue</th><th>Gross profit</th><th>Margin</th><th>Jobs</th><th>Avg. payment</th><th>With alerts</th></tr></thead><tbody>'+table+'</tbody></table></div></article></section>'
const content=$('#content')
switch(view){
 case 'performance': content.innerHTML=performanceView+branches;break
 case 'branches': content.innerHTML=branches;break
 case 'exceptions': content.innerHTML=exceptions+exceptionTable(rows);break
 default: content.innerHTML=summary+performanceView+exceptions
}
}
onhashchange=navigate
navigate()
