"""Regression audit for the supplied SAR snapshot. Run python audit.py beside shipments.csv and the FX JSON."""
import csv, json, re, sqlite3, statistics
from datetime import date, datetime
from collections import Counter
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path

if not __debug__: raise RuntimeError("Run without -O to enable checks")
snap=date(2026,12,15)
def read(path):
    with open(path,encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f))
def write(path,rows):
    with open(path,'w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
def parse(t,fmt='%d/%m/%Y'):
    return datetime.strptime(t,fmt).date() if t else None
def upper(vals):
    q,_,h=statistics.quantiles(vals,n=4,method='inclusive')
    return h+3*(h-q)
def money(v):return D(v).quantize(D('.01'),rounding=ROUND_HALF_UP)
raw=read('shipments.csv')
fx=json.loads(Path('sar-fx-2026-09-to-11.json').read_text())['rates']
assert len(fx)==60 and all(set(v)=={'USD','AED'} for v in fx.values())
zones={b:z for z,names in {'West':'Pune Ahmedabad Mumbai','South':'Bengaluru Chennai Kochi','North':'Delhi Ludhiana Jaipur','East':'Bhubaneswar Kolkata Guwahati'}.items() for b in names.split()}
ports={'Air':('AMD BOM MAA CCU BLR DEL','PVG LHR HKG DXB JFK FRA SIN NRT'),'Sea':('INMUN INCOK INNSA INMAA INCCU INVTZ','VNSGN CNSHA DEHAM NLRTM AEJEA SGSIN GBFXT USNYC')}
seen={}
duplicates=[]
jobs=[]
for line,x in enumerate(raw,2):
    assert len(x)==16 and None not in x and all(v is not None and (v.strip() or k in ('invoice_date','payment_date')) for k,v in x.items())
    key=tuple(x.values())
    if key in seen:
        duplicates.append(dict(job_no=x['job_no'],removed_row=line,retained_row=seen[key]))
        continue
    seen[key]=line
    assert re.fullmatch('SAR[0-9]{5}',x['job_no'])
    home,away=ports[x['mode']]
    assert x['direction'] in ['Import','Export']
    if x['direction']=='Import':home,away=away,home
    assert x['origin'] in home.split() and x['destination'] in away.split()
    i,p=map(parse,[x['invoice_date'],x['payment_date']])
    assert (not p or i and i<=p<=snap) and (not i or i<=snap)
    opts=set()
    for fmt in ('%d/%m/%Y','%m/%d/%Y'):
        try:opts.add(parse(x['booking_date'],fmt))
        except ValueError:pass
    window={t for t in opts if date(2026,9,1)<=t<=date(2026,11,30)}
    assert window
    fits={t for t in window if not i or t<=i}
    reason=[]
    if not fits:reason.append('invoice before booking')
    if len(fits)>1:reason.append('ambiguous booking')
    day=next(iter(fits)) if len(fits)==1 else None
    method='unresolved' if not day else 'calendar' if len(opts)==1 else 'period' if len(window)==1 else 'invoice order'
    # Only use day-first estimates for reconciling held FX amounts, never for KPIs.
    c=x['currency']
    assert c in ('INR','USD','AED')
    rd=max(t for t in fx if t<=(day or parse(x['booking_date'])).isoformat()) if c!='INR' else ''
    rate=D(fx[rd][c]) if rd else D(1)
    v,k=[D(x[f]) for f in ('revenue','cost')]
    assert min(v,k)>=0 and rate>0 and x['status'] in ('Booked','In transit','Delivered','Cancelled')
    rev,cost=money(v*rate),money(k*rate)
    cancel=x['status']=='Cancelled'
    if cancel and (v or k):reason.append('cancelled with amounts')
    if not cancel:assert min(v,k)>0
    name=' '.join(x['salesperson'].split()).title()
    if x['branch']=='Mumbai':name={'Rahul S':'Rahul Sharma','Priya N':'Priya Nair'}.get(name,name)
    jobs.append(dict(**x,source_row=line,clean_owner=name,clean_zone=zones[x['branch']],booking_iso=day or '',date_method=method,
        rate_date=rd,rate=rate,provisional_fx=bool(rd and not day),revenue_inr=rev,cost_inr=cost,gp_inr=rev-cost,
        margin=(v-k)/v if v else None,cancelled=cancel,reasons=reason,age=(snap-i).days if i and not p else None,
        days_to_pay=(p-i).days if p else None))
assert len(raw)==1530 and len(jobs)==len(set(j['job_no'] for j in jobs))==1500,'Check conflicting job numbers'
assert len({re.sub('[^a-z0-9]','',j['customer'].lower()) for j in jobs})==len({j['customer'] for j in jobs})==80
active=[j for j in jobs if not j['cancelled']]
hi=upper([j['margin'] for j in active])
for j in active:
    if j['margin']>hi:j['reasons'].append('extreme margin')
pool=[j for j in active if not j['reasons']]
assert len(pool)==1333
cut=upper([j['cost_inr'] for j in pool])
assert cut==950170 and round(100*hi,2)==D('52.61')
for j in jobs:
    if not j['cancelled'] and j['cost_inr']>cut and j['margin']<-1:j['reasons'].append('extreme cost')
    j['review_reason']=' | '.join(j.pop('reasons'))
    j['needs_review']=bool(j['review_reason'])
    j['eligible']=not (j['cancelled'] or j['needs_review'])
    g=j['gp_inr']
    j['profitability']='Cancelled' if j['cancelled'] else 'Under review' if j['needs_review'] else 'Profit' if g>0 else 'Loss' if g<0 else 'Break-even'
    j['loss_inr']=max(0,-g) if j['eligible'] else None
    j['billing']='Cancelled' if j['cancelled'] else 'Paid' if j['payment_date'] else 'Invoiced unpaid' if j['invoice_date'] else 'Delivered no invoice' if j['status']=='Delivered' else 'Pending invoice'
    j['exceptions']=' | '.join(k for k,test in [('negative GP',g<0),('missing invoice',j['billing']=='Delivered no invoice'),('unpaid over 60',(j['age'] or 0)>60)] if test)
    j['business_exception']=bool(j['exceptions'])
u=[j for j in jobs if j['eligible']]
print('review',Counter(j['review_reason'] for j in jobs))
print('dates',Counter(j['date_method'] for j in jobs))
for t in [jobs,u]:
    print(len(t),Counter(j['exceptions'] for j in t),Counter(j['billing'] for j in t),Counter(j['currency'] for j in t),sum(j['salesperson']!=j['clean_owner'] for j in t),sum(j['zone']!=j['clean_zone'] for j in t))
print('overlaps',[(j['job_no'],j['review_reason'],j['exceptions']) for j in jobs if j['needs_review'] and j['business_exception']])
print('FX',sum(j['provisional_fx'] for j in jobs),[j['job_no'] for j in jobs if j['provisional_fx']])
print('zones',[(j['job_no'],j['eligible']) for j in jobs if j['zone']!=j['clean_zone']])

assert len({j['clean_owner'] for j in jobs})==24
assert sum(j['needs_review'] for j in jobs)==71 and sum(j['cancelled'] and j['needs_review'] for j in jobs)==14
assert sum(j['clean_zone']!=j['zone'] for j in u)==6
assert sum(j['business_exception'] for j in u)==200
assert sum(j['loss_inr'] for j in u)==691710
assert sum(j['revenue_inr'] for j in u if j['billing']=='Delivered no invoice')==4110500
assert sum(j['revenue_inr'] for j in u if (j['age'] or 0)>60)==D('46378750.49')
assert sum(j['age']==60 for j in u)==9
assert sum(j['age'] is not None and j['age']>60 for j in u)==171
print('double flags',[j['job_no'] for j in u if '|' in j['exceptions']])
# Cross-check the snapshot using integer paise and SQL, reading the original fields again.
db=sqlite3.connect(':memory:')
db.execute('create table ledger(id text,rev integer,cost integer,days integer,aged integer)')
byid={j['job_no']:j for j in jobs}
for x in raw:
    j=byid[x['job_no']]
    if not j['eligible']:continue
    def paise(s):
        value=int(D(s)*100)
        scaled=int(D(j['rate'])*1000000)
        return (value*scaled+500000)//1000000
    def iso(t):return '-'.join(t.split('/')[::-1]) if t else None
    db.execute("insert into ledger select ?,?,?,julianday(?)-julianday(?),? is null and ? < '2026-10-16'",(x['job_no'],paise(x['revenue']),paise(x['cost']),iso(x['payment_date']),iso(x['invoice_date']),iso(x['payment_date']),iso(x['invoice_date'])))
sql=db.execute('select count(*),sum(rev),sum(cost),sum(rev-cost),sum(days),count(days),sum(aged) from (select distinct * from ledger)').fetchone()
assert sql==(1328,34386503764,29151151256,5235352508,18650,434,171)
def summary(key,val,t):
    v,c,g=[sum(j[k] for j in t) for k in ['revenue_inr','cost_inr','gp_inr']]
    days=[j['days_to_pay'] for j in t if j['days_to_pay'] is not None]
    assert v-c==g
    return dict(group=key,value=val,jobs=len(t),revenue=v,cost=c,gp=g,margin_pct=money(100*g/v) if v else '',paid=len(days),days=sum(days),avg_days=money(D(sum(days))/len(days)) if days else '',exceptions=sum(j['business_exception'] for j in t))
result=[summary('total','eligible',u)]
assert tuple(result[0][k]*100 for k in ['revenue','cost','gp'])==sql[1:4]
for key in ['month','clean_zone','branch','clean_owner','mode','direction']:
    for j in u:j['month']=j['booking_iso'].strftime('%Y-%m')
    part=[summary(key,val,[j for j in u if j[key]==val]) for val in sorted(set(j[key] for j in u))]
    for k in ('jobs','revenue','cost','gp','paid','days','exceptions'):assert sum(t[k] for t in part)==result[0][k]
    result.extend(part)
print('SQL',sql,'groups',len(result))
bridge=[]
t=[byid[x['job_no']] for x in raw]
for title,part in [('raw',t),('unique',jobs),('non-cancelled',active),('dates resolved',[j for j in active if j['booking_iso']]),('margin checked',pool),('cost checked',u)]:
    row=summary('stage',title,part)
    bridge.append({k:row[k] for k in ('value','jobs','revenue','cost','gp')})
print(bridge)
for j in jobs:j['month']=str(j['booking_iso'])[:7]
if Path('sar-fx-audit.csv').exists():
    old=read('sar-fx-audit.csv')
    assert len(old)==120
    for x in old:
        j=byid[x['job_no']]
        assert x['rate_date']==j['rate_date'] and D(x['inr_per_unit'])==j['rate']
        assert all(D(x[k])==j[k] for k in ('revenue_inr','cost_inr','gp_inr'))
    print('Prior 120-row FX audit reconciled')
print('customer count',len(set(j['customer'] for j in u)))
if __name__=='__main__':
    write('jobs.csv',jobs)
    write('duplicates.csv',duplicates)
    write('expected.csv',result)
    write('bridge.csv',bridge)
