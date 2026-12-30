import {readFileSync} from 'node:fs'
const shell=readFileSync(process.cwd()+'/lib/shell.html','utf8')
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const script=name=>'<script src="/'+name+'.js"></script>'
const end='</body></html>'
export function login(error=''){
 return shell.split('<body>')[0]+'<body style="padding:16px;margin:0"><article class="login">'+shell.match(/<img class=full[^>]+>/)[0]+
 '<h1>Sign in</h1><p>Sales & operations</p><form action="/login" method="post" style="display:grid;gap:18px"><label>Email<input type=email name=email required autocomplete=username></label><label>Password<input type=password name=password required autocomplete=current-password></label><button class=primary>Sign in</button></form><p role=alert>'+esc(error)+'</p></article>'+end
}
const stages=['New','Quoted','Won','Lost']
function tracker(entries,shipments){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
 const due=e=>['Won','Lost'].includes(e.stage)?'Closed':e.follow_up<today?'Overdue':e.follow_up===today?'Today':'Upcoming'
 const list=(title,headers,rows)=>'<section class=grid><article><h2>'+title+'</h2><div class=scroll><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p>No records here yet.</p>')+'</div></article></section>'
 const field=(key,label,type='text')=>'<label>'+label+'<input required name="'+key+'" type="'+type+'" maxlength=100></label>'
 const cards=['Overdue','Today','Upcoming'].map(tag=>'<article><b>'+tag+'</b><strong class=big>'+entries.filter(e=>due(e)===tag).length+'</strong></article>').join('')
 const fields=field('customer','Customer')+field('contact','Contact')+'<label>Mode<select name=mode><option>Air</option><option>Sea</option></select></label>'+field('origin','Origin')+field('destination','Destination')+field('expected_volume','Expected volume with units')+field('follow_up','Follow-up','date')
 const entry=e=>[due(e),esc(e.customer),esc(e.contact),esc(e.mode),esc(e.origin)+' → '+esc(e.destination),esc(e.expected_volume),
 '<form class=flex method=post action=/change><input type=hidden name=id value="'+esc(e.id)+'"><input aria-label="Follow-up" type=date required name=follow_up value="'+esc(e.follow_up)+'"><select aria-label="Stage" name=stage>'+stages.map(s=>'<option '+(s===e.stage?'selected':'')+'>'+s+'</option>').join('')+'</select><button>Save</button></form>']
 const columns=['Due','Customer','Contact','Mode','Route','Volume','Follow-up and stage']
 return '<p>'+today+' · India time</p><section class="grid alerts">'+cards+'</section><section id=enquiries class=grid><article><h2>New enquiry</h2><form class=entry method=post action=/add>'+fields+'<button class=primary>Add enquiry</button></form></article></section><div id=follow>'+
 list('Due today and overdue',columns,entries.filter(e=>['Overdue','Today'].includes(due(e))).map(entry))+
 list('Upcoming and closed',columns,entries.filter(e=>['Upcoming','Closed'].includes(due(e))).map(entry))+
 '</div><div id=shipments>'+list('My shipments',['Job','Revenue · INR','Status','Invoice','Payment','Attention'],shipments.map(s=>[s.job,s.revenue==null?'—':Number(s.revenue).toLocaleString('en-IN',{minimumFractionDigits:2}),s.status,s.invoice,s.payment||'Unpaid',s.status==='Delivered'&&!s.invoice?'Check invoice':s.invoice&&!s.payment&&Date.parse('2026-12-15')-Date.parse(s.invoice)>60*86400000?'Unpaid over 60 days':'—'].map(esc)))+'</div>'
}
export function page(role,data,entries=[]){
 const sales=role==='sales'
 const title={leadership:'Leadership',zone:'Zonal head',branch:'Branch manager',sales:'Salesperson'}[role]
 if(!title)throw Error('No access')
 const account='<span>'+title+'</span><form method=post action=/logout><button>Sign out</button></form>'
 let html=shell.replace('<footer id="account"></footer>','<footer id="account">'+account+'</footer>')
 if(sales)return html.replace('<h1>Sales & operations</h1>','<h1>My enquiries</h1>').replace('<div id="workspace"></div>',()=>'<div id="workspace">'+tracker(entries,data)+'</div>')+script('ui')+end
 return html+'<script id=payload type="application/json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>'+script('ui')+script('report')+script('charts')+end
}
