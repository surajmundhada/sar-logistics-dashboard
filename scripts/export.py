"""Run from private/ after copying the locked FX snapshot here."""
import audit as a
import uuid, json
from pathlib import Path
from datetime import datetime
def iso(value):
    return datetime.strptime(value,"%d/%m/%Y").date().isoformat() if value else None
def rep(j):
    return str(uuid.uuid5(uuid.NAMESPACE_URL,"sar-demo/"+j["branch"]+"/"+j["clean_owner"]))
def literal(x):
    if x is None:return 'NULL'
    return "'"+str(x).replace("'","''")+"'"
def insert(table,cols,rows):
    vals=sorted(set(tuple(literal(v) for v in r) for r in rows))
    for i in range(0,len(vals),200):
        out.write("insert into sar."+table+"("+cols+") values\n"+",\n".join("("+",".join(r)+")" for r in vals[i:i+200])+" on conflict do nothing;\n")
js=a.jobs
dupes={d['job_no']:d['removed_row'] for d in a.duplicates}
assert len(dupes)==30
def raw(j):
    return json.dumps({**a.raw[j['source_row']-2],"owner":j["clean_owner"],"region":j["clean_zone"],"duplicate":dupes.get(j["job_no"]),"rate":str(j['rate']),"provisional":j["provisional_fx"]})
def issues():
    for j in js:
        for key,kind in [('review_reason','review'),('exceptions','exception')]:
            for s in filter(None,j[key].split(' | ')):yield j['job_no'],s,kind,s
        if j['cancelled']:yield j['job_no'],'cancelled','excluded','Not active'
        if j['job_no'] in dupes:yield j['job_no'],'duplicate','fixed','Exact repeat'
        if j['clean_zone']!=j['zone']:yield j['job_no'],'zone','fixed','Branch mapping'
        if j['salesperson']!=j['clean_owner']:yield j['job_no'],'owner','fixed','Normalized label'
with Path('load.sql').open('w',encoding='utf8') as out:
    out.write("begin; set local standard_conforming_strings=on;\n")
    insert('zones','id',[(z,) for z in a.zones.values()])
    insert('branches','id,zone',a.zones.items())
    insert('salespeople','id,label,branch',[(rep(j),j['clean_owner'],j['branch']) for j in js])
    insert('fx_rates','currency,rate_date,inr_per_unit,source',[(c,d,v,'FBIL via Frankfurter') for d,r in a.fx.items() for c,v in r.items()])
    insert('shipments','job,branch,rep,booked,invoice,payment,status,customer,mode,direction,origin,destination,source_row,raw_record,date_method',[
        (j['job_no'],j['branch'],rep(j),j['booking_iso'] or None,iso(j['invoice_date']),iso(j['payment_date']),j['status'],j['customer'],j['mode'],j['direction'],j['origin'],j['destination'],j['source_row'],raw(j),j['date_method']) for j in js])
    insert('shipment_financials','job,currency,rate_date,revenue,cost,eligible',[(j['job_no'],j['currency'],j['rate_date'] or None,j['revenue_inr'],j['cost_inr'],j['eligible']) for j in js])
    insert('shipment_issues','job,code,kind,reason',issues())
    out.write("""do $$ begin
    if (select count(*) from sar.shipments)<>1500 or
      (select count(*)<>1328 or sum(revenue)<>343865037.64 or sum(gp)<>52353525.08 from sar.shipment_financials where eligible)
    then raise exception 'Snapshot mismatch'; end if;
    end $$; commit;""")
