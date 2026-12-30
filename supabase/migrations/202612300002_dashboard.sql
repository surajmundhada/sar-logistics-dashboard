begin;
create function public.my_role() returns text language sql stable security definer set search_path='' as $$
 select role from sar.profiles where uid=auth.uid() and active
$$;
-- Caller privileges apply to both sides of the join. No owner-controlled filters.
create function public.dashboard() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',s.job,'row',s.source_row,'branch',s.branch,'date',s.booked,'invoice',s.invoice,'paid',s.payment,
 'status',s.status,'method',s.date_method,'raw',s.raw_record,'fx',f.rate_date,
 'rev',(f.revenue*100)::bigint,'gp',(f.gp*100)::bigint,'ok',f.eligible,
 'review',(select string_agg(i.reason,', ' order by i.code) from sar.shipment_issues i
 where i.job=s.job and i.kind='review')) order by s.job),'[]'::jsonb)
 from sar.shipments s join sar.shipment_financials f using(job)
 where public.my_role() in ('branch','zone','leadership') and sar.manages(s.branch)
$$;
revoke all on function public.my_role(),public.dashboard() from public,anon,authenticated;
grant execute on function public.my_role(),public.dashboard() to authenticated;
commit;
