begin;
create function public.get_class_pilot_status() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare caller uuid := class_private.actor();
begin
  return exists (select 1 from class_private.class_pilot where profile_id = caller);
end $$;
revoke execute on function public.get_class_pilot_status() from public, anon, authenticated;
grant execute on function public.get_class_pilot_status() to authenticated;
commit;
