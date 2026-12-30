const $=s=>document.querySelector(s),paths=['M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5','M3 3h18v18H3z M9 3v18','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 19V5 M3 19h18 M8 15v-4 M13 15V5 M18 15V9','M12 3L2 21h20z M12 10v4 M12 17v.2','M3 21V5h8v16 M11 10h10v11H1 M6 9h1 M6 13h1 M15 14h2','M4 4h16v17H4z M8 12l3 3 5-6','M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4','M5 4h14 M5 9h14 M6 4h4a5 5 0 010 10H6l9 7','M3 17l7-7 4 4 7-9 M14 5h7v7','M5 19L19 5 M9 7a2 2 0 11-4 0 2 2 0 114 0 M19 17a2 2 0 11-4 0 2 2 0 114 0','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5','M22 12a10 10 0 11-20 0 10 10 0 1120 0 M12 6v6l4 2','M3 4h18v13H3z M12 17v4 M8 21h8','M17 12a5 5 0 11-10 0 5 5 0 1110 0 M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4 4l1 1 M19 19l1 1 M4 20l1-1 M19 5l1-1','M20 15A9 9 0 019 3a9.5 9.5 0 1011 12z']
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}


$('#toggle').innerHTML=icon(1)
const small=matchMedia('(max-width:850px)')
function closeNav(){document.body.classList.remove('mobile')}
$('#toggle').onclick=()=>document.body.classList.toggle(small.matches?'mobile':'narrow')
$('#shade').onclick=closeNav
onkeydown=e=>{if(e.key=='Escape')closeNav()}
small.onchange=()=>document.body.classList.remove('narrow','mobile')
$('nav').innerHTML=(document.querySelector('#enquiries')?['Overview','Enquiries','Follow ups','Shipments']:['Overview','Performance','Exceptions','Branches','Data quality']).map((v,i)=>'<a title="'+v+'" href="#'+v.split(' ')[0].toLowerCase()+'">'+icon(i+2)+'<span>'+v+'</span></a>').join('')
$('nav').onclick=closeNav
function mark(){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==(location.hash||'#overview')))}
onhashchange=mark;mark()
let mode=1,metric=0
const sys=matchMedia('(prefers-color-scheme:dark)')
function theme(i){mode=i;document.body.classList.toggle('dark',i==2||i==0&&sys.matches)
$('#theme').innerHTML=['System','Light','Dark'].map((x,j)=>'<button title="'+x+'" aria-label="'+x+' theme" aria-pressed="'+(j==i)+'" onclick="theme('+j+')" class="'+(i==j?'on':'')+'">'+icon(j+13)+'</button>').join('')}
theme(0);sys.onchange=()=>theme(mode)

$('#brand').onclick=closeNav
