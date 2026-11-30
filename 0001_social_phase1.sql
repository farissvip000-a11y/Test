-- =====================================================================
-- APEX SOCIAL — Phase 1: accounts, profiles, friends, notifications.
-- Run ONCE on a FRESH Supabase project (SQL Editor). Not included: challenges,
-- tribes, groups, chat. Clients never write tables directly: all writes go
-- through SECURITY DEFINER functions that check auth.uid().
-- =====================================================================

-- ---------- Internal helpers (not callable by clients) ----------
create or replace function public._me() returns uuid
language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- ---------- Tables ----------
create table if not exists public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  display_name      text not null check (char_length(display_name) between 2 and 40),
  username          text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  apex_id           text unique not null check (apex_id ~ '^APX-[A-Z0-9]{6}$'),
  avatar_url        text check (avatar_url is null or char_length(avatar_url) <= 500),
  specialty         text check (specialty is null or char_length(specialty) <= 60),
  university        text check (university is null or char_length(university) <= 80),
  batch_year        int check (batch_year is null or batch_year between 1950 and 2100),
  points            int not null default 0,   -- written by server functions only
  wins              int not null default 0,   -- written by server functions only
  status_visible    boolean not null default true,
  last_seen_visible boolean not null default true,
  last_seen_at      timestamptz,
  created_at        timestamptz not null default now()
);

create table if not exists public.friendships (
  id          bigint generated always as identity primary key,
  requester   uuid not null references public.profiles(id) on delete cascade,
  addressee   uuid not null references public.profiles(id) on delete cascade,
  status      text not null check (status in ('pending', 'accepted')),
  created_at  timestamptz not null default now(),
  accepted_at timestamptz,
  check (requester <> addressee)
);
create unique index if not exists friendships_pair_uq
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee_idx on public.friendships (addressee, status);
create index if not exists friendships_requester_idx on public.friendships (requester, status);

create table if not exists public.blocks (
  blocker    uuid not null references public.profiles(id) on delete cascade,
  blocked    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table if not exists public.reports (
  id         bigint generated always as identity primary key,
  reporter   uuid not null references auth.users(id) on delete cascade,
  reported   uuid not null references auth.users(id) on delete cascade,
  reason     text not null check (char_length(reason) between 5 and 300),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('friend_request', 'friend_accepted')),
  actor_id   uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.rate_limits (
  user_id      uuid not null references auth.users(id) on delete cascade,
  action       text not null,
  window_start timestamptz not null default now(),
  hits         int not null default 0,
  primary key (user_id, action)
);

create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  user_id    uuid,
  action     text not null,
  target     text,
  created_at timestamptz not null default now()
);

-- ---------- Helpers that need the tables ----------
create or replace function public._rate(p_action text, p_max int, p_window interval)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); v_hits int;
begin
  insert into public.rate_limits as rl (user_id, action, window_start, hits)
  values (me, p_action, now(), 1)
  on conflict (user_id, action) do update
    set window_start = case when rl.window_start < now() - p_window then now() else rl.window_start end,
        hits         = case when rl.window_start < now() - p_window then 1 else rl.hits + 1 end
  returning hits into v_hits;
  if v_hits > p_max then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
end $$;

create or replace function public._audit(p_action text, p_target text)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_log (user_id, action, target)
  values (auth.uid(), p_action, left(p_target, 200));
$$;

create or replace function public._new_apex_id() returns text
language plpgsql set search_path = public as $$
declare c text;
begin
  loop
    c := 'APX-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.profiles where apex_id = c);
  end loop;
  return c;
end $$;

create or replace function public._make_username(p_name text) returns text
language plpgsql set search_path = public as $$
declare base text; cand text; n int := 0;
begin
  base := left(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9_]', '', 'g'), 14);
  if char_length(base) < 3 then
    base := 'user' || substr(md5(random()::text), 1, 6);
  end if;
  cand := base;
  while exists (select 1 from public.profiles where username = cand) loop
    n := n + 1;
    cand := base || n::text;
  end loop;
  return cand;
end $$;

-- ---------- Profile created automatically on first Google sign-in ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  nm := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
                 nullif(trim(new.raw_user_meta_data->>'name'), ''),
                 split_part(coalesce(new.email, 'student'), '@', 1));
  nm := left(nm, 40);
  if char_length(nm) < 2 then nm := 'طالب'; end if;
  insert into public.profiles (id, display_name, username, apex_id)
  values (new.id, nm, public._make_username(split_part(coalesce(new.email, ''), '@', 1)), public._new_apex_id())
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Profile ----------
create or replace function public.get_my_profile() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); p public.profiles;
begin
  select * into p from public.profiles where id = me;
  if not found then
    insert into public.profiles (id, display_name, username, apex_id)
    values (me, 'طالب',
            public._make_username(coalesce((select split_part(email, '@', 1) from auth.users where id = me), '')),
            public._new_apex_id())
    returning * into p;
  end if;
  if p.last_seen_at is null or p.last_seen_at < now() - interval '5 minutes' then
    update public.profiles set last_seen_at = now() where id = me;
  end if;
  return to_jsonb(p);
end $$;

create or replace function public.update_profile(
  p_display_name text, p_username text, p_specialty text, p_university text,
  p_batch_year int, p_avatar_url text, p_status_visible boolean, p_last_seen_visible boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := public._me();
  nm text := trim(coalesce(p_display_name, ''));
  un text := lower(trim(coalesce(p_username, '')));
  p public.profiles;
begin
  perform public.get_my_profile();
  perform public._rate('update_profile', 30, interval '1 hour');
  if char_length(nm) not between 2 and 40 then raise exception 'invalid_name'; end if;
  if un !~ '^[a-z0-9_]{3,20}$' then raise exception 'invalid_username'; end if;
  if p_avatar_url is not null and p_avatar_url <> '' and (
       char_length(p_avatar_url) > 500
       or position('/storage/v1/object/public/avatars/' in p_avatar_url) = 0) then
    raise exception 'invalid_avatar';
  end if;
  if p_batch_year is not null and p_batch_year not between 1950 and 2100 then
    raise exception 'invalid_batch';
  end if;
  begin
    update public.profiles set
      display_name      = nm,
      username          = un,
      specialty         = nullif(trim(coalesce(p_specialty, '')), ''),
      university        = nullif(trim(coalesce(p_university, '')), ''),
      batch_year        = p_batch_year,
      avatar_url        = nullif(p_avatar_url, ''),
      status_visible    = coalesce(p_status_visible, status_visible),
      last_seen_visible = coalesce(p_last_seen_visible, last_seen_visible)
    where id = me
    returning * into p;
  exception when unique_violation then
    raise exception 'username_taken';
  end;
  if p.id is null then raise exception 'not_found'; end if;
  return to_jsonb(p);
end $$;

-- ---------- Search (never reveals blocked relations) ----------
create or replace function public.search_users(p_query text)
returns table (user_id uuid, display_name text, username text, apex_id text, avatar_url text, university text)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := public._me();
  q text := lower(trim(coalesce(p_query, '')));
  qlike text;
begin
  if char_length(q) < 3 or char_length(q) > 40 then raise exception 'query_too_short'; end if;
  perform public._rate('search', 60, interval '1 hour');
  qlike := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return query
  select p.id, p.display_name, p.username, p.apex_id, p.avatar_url, p.university
  from public.profiles p
  where p.id <> me
    and (upper(p.apex_id) = upper(q)
         or p.username like qlike || '%'
         or lower(p.display_name) like '%' || qlike || '%')
    and not exists (
      select 1 from public.blocks b
      where (b.blocker = me and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me))
  order by (upper(p.apex_id) = upper(q)) desc, p.username nulls last
  limit 10;
end $$;

-- ---------- Friends ----------
create or replace function public.send_friend_request(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); f public.friendships;
begin
  if p_user is null or p_user = me then raise exception 'request_not_allowed'; end if;
  perform public._rate('friend_request', 20, interval '1 hour');
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'request_not_allowed';
  end if;
  if exists (select 1 from public.blocks b
             where (b.blocker = me and b.blocked = p_user) or (b.blocker = p_user and b.blocked = me)) then
    raise exception 'request_not_allowed';
  end if;
  if (select count(*) from public.friendships where requester = me and status = 'pending') >= 50 then
    raise exception 'too_many_pending';
  end if;
  begin
    insert into public.friendships (requester, addressee, status)
    values (me, p_user, 'pending') returning * into f;
  exception when unique_violation then
    raise exception 'already_related';
  end;
  insert into public.notifications (user_id, kind, actor_id) values (p_user, 'friend_request', me);
  perform public._audit('friend_request', p_user::text);
  return to_jsonb(f);
end $$;

create or replace function public.respond_request(p_friendship bigint, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); f public.friendships;
begin
  perform public._rate('respond_request', 100, interval '1 hour');
  select * into f from public.friendships
  where id = p_friendship and addressee = me and status = 'pending';
  if not found then raise exception 'not_found'; end if;
  if coalesce(p_accept, false) then
    update public.friendships set status = 'accepted', accepted_at = now() where id = f.id;
    insert into public.notifications (user_id, kind, actor_id) values (f.requester, 'friend_accepted', me);
    perform public._audit('friend_accept', f.requester::text);
    return jsonb_build_object('status', 'accepted');
  end if;
  delete from public.friendships where id = f.id;
  perform public._audit('friend_reject', f.requester::text);
  return jsonb_build_object('status', 'rejected');
end $$;

create or replace function public.cancel_request(p_friendship bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  delete from public.friendships
  where id = p_friendship and requester = me and status = 'pending';
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('status', 'cancelled');
end $$;

create or replace function public.remove_friend(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  delete from public.friendships
  where status = 'accepted'
    and ((requester = me and addressee = p_user) or (requester = p_user and addressee = me));
  if not found then raise exception 'not_found'; end if;
  perform public._audit('friend_remove', p_user::text);
  return jsonb_build_object('status', 'removed');
end $$;

create or replace function public.block_user(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  if p_user is null or p_user = me then raise exception 'request_not_allowed'; end if;
  perform public._rate('block', 30, interval '1 hour');
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'not_found'; end if;
  insert into public.blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
  delete from public.friendships
  where (requester = me and addressee = p_user) or (requester = p_user and addressee = me);
  perform public._audit('block', p_user::text);
  return jsonb_build_object('status', 'blocked');
end $$;

create or replace function public.unblock_user(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  delete from public.blocks where blocker = me and blocked = p_user;
  perform public._audit('unblock', p_user::text);
  return jsonb_build_object('status', 'unblocked');
end $$;

create or replace function public.report_user(p_user uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); r text := trim(coalesce(p_reason, ''));
begin
  perform public._rate('report', 5, interval '1 day');
  if char_length(r) not between 5 and 300 then raise exception 'request_not_allowed'; end if;
  if p_user is null or p_user = me or not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'request_not_allowed';
  end if;
  insert into public.reports (reporter, reported, reason) values (me, p_user, r);
  perform public._audit('report', p_user::text);
  return jsonb_build_object('status', 'reported');
end $$;

create or replace function public.list_friends()
returns table (friendship_id bigint, user_id uuid, display_name text, username text,
               apex_id text, avatar_url text, last_seen_at timestamptz, is_online boolean)
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  return query
  select f.id,
         p.id,
         p.display_name,
         p.username,
         p.apex_id,
         p.avatar_url,
         case when p.last_seen_visible then p.last_seen_at end,
         coalesce(p.status_visible and p.last_seen_at > now() - interval '5 minutes', false)
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = me then f.addressee else f.requester end
  where f.status = 'accepted' and (f.requester = me or f.addressee = me)
  order by p.display_name;
end $$;

create or replace function public.list_requests()
returns table (friendship_id bigint, direction text, user_id uuid, display_name text,
               username text, apex_id text, avatar_url text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  return query
  select f.id,
         case when f.addressee = me then 'incoming' else 'outgoing' end,
         p.id,
         p.display_name,
         p.username,
         p.apex_id,
         p.avatar_url,
         f.created_at
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester = me then f.addressee else f.requester end
  where f.status = 'pending' and (f.requester = me or f.addressee = me)
  order by f.created_at desc;
end $$;

create or replace function public.list_blocked()
returns table (user_id uuid, display_name text, username text)
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  return query
  select p.id, p.display_name, p.username
  from public.blocks b join public.profiles p on p.id = b.blocked
  where b.blocker = me
  order by p.display_name;
end $$;

-- ---------- Stats (computed on server) ----------
create or replace function public.get_my_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me(); r jsonb;
begin
  perform public.get_my_profile();
  select jsonb_build_object(
    'friends',  (select count(*) from public.friendships
                 where status = 'accepted' and (requester = me or addressee = me)),
    'incoming', (select count(*) from public.friendships
                 where status = 'pending' and addressee = me),
    'unread',   (select count(*) from public.notifications
                 where user_id = me and read_at is null),
    'points',   p.points,
    'wins',     p.wins,
    'level',    (p.points / 100) + 1)
  into r
  from public.profiles p where p.id = me;
  return r;
end $$;

-- ---------- Notifications ----------
create or replace function public.list_notifications(p_limit int default 30)
returns table (notification_id bigint, kind text, actor_name text, actor_username text,
               created_at timestamptz, read_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  return query
  select n.id, n.kind, p.display_name, p.username, n.created_at, n.read_at
  from public.notifications n
  left join public.profiles p on p.id = n.actor_id
  where n.user_id = me
  order by n.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
end $$;

create or replace function public.mark_notifications_read() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := public._me();
begin
  update public.notifications set read_at = now() where user_id = me and read_at is null;
  return jsonb_build_object('status', 'ok');
end $$;

-- ---------- Account deletion (removes the auth user; cascades to profile) ----------
create or replace function public.delete_my_account(p_confirm text) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := public._me();
begin
  if p_confirm is distinct from 'DELETE' then raise exception 'confirmation_required'; end if;
  update public.audit_log set user_id = null where user_id = me;
  delete from auth.users where id = me;
  return jsonb_build_object('deleted', true);
end $$;

-- ---------- Housekeeping (run manually or with pg_cron; not callable by clients) ----------
create or replace function public.cleanup_social_data() returns void
language sql security definer set search_path = public as $$
  delete from public.rate_limits where window_start < now() - interval '1 day';
  delete from public.notifications where created_at < now() - interval '90 days';
  delete from public.audit_log where created_at < now() - interval '180 days';
$$;

-- ---------- Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.friendships   enable row level security;
alter table public.blocks        enable row level security;
alter table public.reports       enable row level security;
alter table public.notifications enable row level security;
alter table public.rate_limits   enable row level security;
alter table public.audit_log     enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships
  for select to authenticated using (requester = auth.uid() or addressee = auth.uid());

drop policy if exists blocks_select_own on public.blocks;
create policy blocks_select_own on public.blocks
  for select to authenticated using (blocker = auth.uid());

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = auth.uid());
-- reports, rate_limits, audit_log: no policies = invisible to clients.

-- Clients may not write tables directly.
revoke all on public.profiles, public.friendships, public.blocks, public.reports,
              public.notifications, public.rate_limits, public.audit_log
  from anon, authenticated;
grant select on public.profiles, public.friendships, public.blocks, public.notifications to authenticated;

-- ---------- Function privileges ----------
revoke all on function public._me(), public._rate(text, int, interval),
  public._audit(text, text), public._new_apex_id(), public._make_username(text),
  public.handle_new_user(), public.cleanup_social_data()
  from public, anon, authenticated;

revoke all on function
  public.get_my_profile(), public.update_profile(text, text, text, text, int, text, boolean, boolean),
  public.search_users(text), public.send_friend_request(uuid), public.respond_request(bigint, boolean),
  public.cancel_request(bigint), public.remove_friend(uuid), public.block_user(uuid),
  public.unblock_user(uuid), public.report_user(uuid, text), public.list_friends(),
  public.list_requests(), public.list_blocked(), public.get_my_stats(),
  public.list_notifications(int), public.mark_notifications_read(), public.delete_my_account(text)
  from public, anon;

grant execute on function
  public.get_my_profile(), public.update_profile(text, text, text, text, int, text, boolean, boolean),
  public.search_users(text), public.send_friend_request(uuid), public.respond_request(bigint, boolean),
  public.cancel_request(bigint), public.remove_friend(uuid), public.block_user(uuid),
  public.unblock_user(uuid), public.report_user(uuid, text), public.list_friends(),
  public.list_requests(), public.list_blocked(), public.get_my_stats(),
  public.list_notifications(int), public.mark_notifications_read(), public.delete_my_account(text)
  to authenticated;

-- ---------- Avatar storage (public read, owner-only write, 256 KB limit) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 262144, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 262144,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

select 'APEX SOCIAL phase 1 schema installed' as status;
