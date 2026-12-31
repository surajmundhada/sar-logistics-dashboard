"""Offline export for this fictional assessment only. Never run on live customer data."""
import json
import re
from pathlib import Path

out = Path('public')
source = Path('private/lead.html').read_text()
rows = json.loads(re.search(r'<script id=payload[^>]*>(.*?)</script>', source)[1])
aliases = 'Aster Blair Casey Devon Eden Finn Gray Harper Indy Jules Kai Lane Morgan Nova Oak Parker Quinn Reese Sage Taylor Uma Vale Winter Zen'.split()
owners = sorted({j['raw']['owner'] for j in rows})
assert len(owners) == len(aliases)
names = dict(zip(owners, aliases))
clients = {}
jobs = []
for i, j in enumerate(rows, 1):
    raw = j['raw']
    job = {k:j[k] for k in 'row rev gp ok date paid invoice branch method review status'.split()}
    job['id'] = f'JOB-{i:04}'
    fields = {k:raw[k] for k in 'mode region direction zone duplicate provisional currency booking_date'.split()}
    fields['owner'] = names[raw['owner']]
    fields['salesperson'] = fields['owner'] if raw['owner'] == raw['salesperson'] else 'variant'
    fields['customer'] = clients.setdefault(raw['customer'], f'Client {len(clients)+1:03}')
    jobs.append(dict(job, raw=fields))

active = [j for j in jobs if j['ok']]
assert (len(active), sum(j['rev'] for j in active), sum(j['gp'] for j in active)) == (1328,34386503764,5235352508)
root = Path('.')
shell=(root/'lib/shell.html').read_text()
shell=shell.replace('<meta charset=utf-8>',"""<meta charset=utf-8><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">""")
shell=shell.replace('</style>',  '''
.demo{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
 margin-top:16px;background:var(--card);border:1px solid var(--line);padding:12px 16px;border-radius:12px;font-size:14px}
.demo a{background:#4056c7;color:#fff;padding:9px 14px;border-radius:8px;font-weight:600}
.full{width:auto}
</style>''')
shell=shell.replace('</header>','</header><div class="demo"><b>Assessment · Names and job IDs masked</b>DEMO_LINK</div>')
shell=shell.replace('<footer id="account"></footer>','<footer id="account">Public assessment</footer>')
payload = json.dumps(jobs, separators=(',',':')).replace('<',r'\u003c')
for j in rows:
    for key in ['job_no','customer','salesperson','owner']:
        value = j['raw'][key]
        if value:
            assert json.dumps(value) not in payload, key

def scripts(*names):
    return ''.join(f'<script src="/{name}.js"></script>' for name in names) + '</body></html>'

links = '<a href="/enquiries.html">Try sales CRM →</a><a href="/?signin=1">Staff sign in</a>'
(out/'review.html').write_text(shell.replace('DEMO_LINK', links) +
    '<script type="application/json" id="payload">'+payload+'</script>'+scripts('ui','report','charts'))
sales = shell.replace('DEMO_LINK','<a href="/review.html">← Dashboard</a>').replace('Sales & operations','My enquiries')
sales = sales.replace('Assessment · Names and job IDs masked','CRM sandbox · Sample data')
sales = sales.replace('<div id="workspace">','<p>Use fictional entries. Changes stay in this browser.</p><div id="workspace">')
(out/'enquiries.html').write_text(sales + scripts('demo-crm','ui'))
