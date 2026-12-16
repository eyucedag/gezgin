begin;
select plan(4);
select has_function('public', 'admin_rank_places', array['text', 'text']);
select is(
  (select has_function_privilege('anon', 'public.admin_rank_places(text,text)', 'execute')),
  false, 'anon cannot execute');
select is(
  (select has_function_privilege('authenticated', 'public.admin_rank_places(text,text)', 'execute')),
  true, 'authenticated can execute (admin check inside)');
select is(pg_get_function_result('public.admin_rank_places(text,text)'::regprocedure) like '%visits integer%', true, 'returns visits');
select * from finish();
rollback;
