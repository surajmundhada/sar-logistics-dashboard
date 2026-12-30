"""Create private SQL files from the verified snapshot. Never add the output to Git."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'private'/'setup'
out.mkdir(parents=True,exist_ok=True)
sql=(root/'private'/'load.sql').read_text(encoding='utf-8')
migrations=sorted((root/'supabase'/'migrations').glob('*.sql'))
assert len(migrations)==2 and sql.endswith('commit;')
(out/'01-schema.sql').write_text('\n'.join(p.read_text() for p in migrations),encoding='utf8')
(out/'02-snapshot.sql').write_text(sql,encoding='utf8')
(out/'03-check.sql').write_text("""select count(*) as eligible_jobs, sum(revenue) as revenue_inr, sum(gp) as gp_inr,
round(100*sum(gp)/sum(revenue),2) as margin_pct, round(avg(payment-invoice),2) as payment_days
from sar.shipments join sar.shipment_financials using(job) where eligible;
select role,active,count(*) from sar.profiles group by role,active;
""")
print('Private setup files generated in',out)
