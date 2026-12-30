begin;
create schema sar;
revoke all on schema sar from public,anon,authenticated;
grant usage on schema sar to authenticated;
create table sar.zones(id text primary key);
create table sar.branches(id text primary key,zone text not null references sar.zones);
create table sar.salespeople(id uuid primary key default gen_random_uuid(),label text not null,
 branch text not null references sar.branches);
create table sar.profiles(
 uid uuid primary key references auth.users on delete cascade,
 role text not null,zone text references sar.zones,branch text references sar.branches,
 rep uuid unique references sar.salespeople,active boolean not null default false,
 check(case role
 when 'leadership' then num_nonnulls(zone,branch,rep)=0
 when 'zone' then zone is not null and branch is null and rep is null
 when 'branch' then branch is not null and zone is null and rep is null
 when 'sales' then rep is not null and branch is null and zone is null
 else false end));
create table sar.fx_rates(currency text, rate_date date,inr_per_unit numeric not null check(inr_per_unit>0),
 source text not null,primary key(currency,rate_date));
create table sar.shipments(
 job text primary key,branch text not null references sar.branches,
 rep uuid references sar.salespeople,owner_verified boolean not null default false,
 check(not owner_verified or rep is not null),
 booked date, invoice date,payment date,status text not null,
 customer text not null,mode text not null,direction text not null,
 origin text not null,destination text not null,source_row integer not null,raw_record jsonb not null,
 date_method text not null);
create table sar.shipment_financials(
 job text primary key references sar.shipments on delete cascade,
 currency text not null,rate_date date,foreign key(currency,rate_date) references sar.fx_rates,
 revenue numeric(18,2),cost numeric(18,2),gp numeric(19,2) generated always as (revenue-cost) stored,
 eligible boolean not null default false,
 check(not eligible or (revenue is not null and cost is not null and (currency='INR' or rate_date is not null))));
create table sar.shipment_issues(
 job text references sar.shipments on delete cascade,code text,kind text not null
 check(kind in ('fixed','review','exception','excluded')),reason text not null,primary key(job,code));
create index on sar.shipments(branch,booked);
create index on sar.shipments(rep,booked);
create function sar.my_rep() returns uuid language sql stable security definer set search_path='' as $$
 select rep from sar.profiles where uid=auth.uid() and active and role='sales'
$$;
create function sar.manages(b text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from sar.profiles p join sar.branches br on br.id=b
 where p.uid=auth.uid() and p.active and (p.role='leadership' or (p.role='branch' and p.branch=b)
 or (p.role='zone' and p.zone=br.zone)))
$$;
create table public.enquiries(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null default sar.my_rep() references sar.salespeople,
 customer text not null check(length(trim(customer)) between 1 and 200),
 contact text not null check(length(trim(contact)) between 1 and 200),
 mode text not null check(mode in ('Air','Sea')),
 origin text not null check(length(trim(origin)) between 1 and 100),
 destination text not null check(length(trim(destination)) between 1 and 100),
 expected_volume text not null check(length(trim(expected_volume)) between 1 and 100),
 follow_up date not null,stage text not null default 'New' check(stage in ('New','Quoted','Won','Lost')),
 created_at timestamptz not null default now());
create index on public.enquiries(owner_id,follow_up);
alter table public.enquiries enable row level security;
revoke all on public.enquiries from public,anon,authenticated;
grant select,insert(customer,contact,mode,origin,destination,expected_volume,follow_up),
 update(stage,follow_up) on public.enquiries to authenticated;
create policy read_own on public.enquiries for select to authenticated using(owner_id=(select sar.my_rep()));
create policy add_own on public.enquiries for insert to authenticated with check(owner_id=(select sar.my_rep()));
create policy change_own on public.enquiries for update to authenticated
 using(owner_id=(select sar.my_rep())) with check(owner_id=(select sar.my_rep()));
revoke all on all tables in schema sar from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['zones','branches','salespeople','profiles','fx_rates','shipments','shipment_financials','shipment_issues']
 loop execute format('alter table sar.%I enable row level security',t); end loop;
end $$;
grant select on sar.shipments,sar.shipment_financials,sar.shipment_issues to authenticated;
create policy jobs on sar.shipments for select to authenticated using(sar.manages(branch));
create policy amounts on sar.shipment_financials for select to authenticated
 using(exists(select from sar.shipments s where s.job=shipment_financials.job));
create policy issues on sar.shipment_issues for select to authenticated
 using(exists(select from sar.shipments s where s.job=shipment_issues.job));
-- No margin-based filtering of the salesperson feed.
create function public.my_shipments() returns table(job text,revenue numeric,status text,invoice date,payment date)
 language sql stable security definer set search_path='' as $$
 select s.job,f.revenue,s.status,s.invoice,s.payment from sar.shipments s
 left join sar.shipment_financials f using(job)
 where s.owner_verified and s.rep=sar.my_rep()
$$;
revoke all on all functions in schema sar from public,anon,authenticated;
grant execute on function sar.my_rep(),sar.manages(text) to authenticated;
revoke all on function public.my_shipments() from public,anon,authenticated;
grant execute on function public.my_shipments() to authenticated;
commit;
