-- 디어리스트 챗 (Dearest Chat) — 본인 + 아내 2인 전용 Supabase 스키마 및 RLS 보안 정책
-- 사용법: Supabase 대시보드 -> SQL Editor -> New query 에 이 파일 전체를 붙여넣고 [Run]을 누르세요.
-- 주의: Authentication -> Providers -> Email 에서 [Allow new users to sign up]을 끄고,
--       Authentication -> Users -> [Add user] 로 본인 계정과 아내분 계정 딱 2개만 생성해 두면 외부인은 절대 접근할 수 없습니다!

-- 1. 작품 테이블 (is_shared = true 면 두 사람 모두 열람·플레이 가능 / 수정·삭제는 작성자 본인만)
create table if not exists public.dearest_stories (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_shared boolean not null default true,
  updated_at bigint not null default 0,
  payload jsonb not null default '{}'::jsonb
);

-- 2. 채팅방 테이블 (본인 계정과 아내분 계정의 채팅 내역 · 장기기억이 100% 분리되어 서로 보이지 않음)
create table if not exists public.dearest_rooms (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  story_id text not null default '',
  updated_at bigint not null default 0,
  payload jsonb not null default '{}'::jsonb
);

-- 3. 페르소나 프로필 테이블 (계정별 완전 격리)
create table if not exists public.dearest_personas (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  updated_at bigint not null default 0,
  payload jsonb not null default '{}'::jsonb
);

-- 4. 개인 환경설정 테이블 (계정별 완전 격리 · PC ↔ 아이폰 간 설정 동기화용)
create table if not exists public.dearest_user_prefs (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  updated_at bigint not null default 0,
  payload jsonb not null default '{}'::jsonb
);

-- Row Level Security (RLS) 활성화
alter table public.dearest_stories enable row level security;
alter table public.dearest_rooms enable row level security;
alter table public.dearest_personas enable row level security;
alter table public.dearest_user_prefs enable row level security;

-- 작품 RLS: 로그인한 두 사람은 공유 작품(is_shared = true) 또는 내 작품을 읽을 수 있음, 쓰기/삭제는 작성자만
drop policy if exists "stories_select_shared_or_own" on public.dearest_stories;
create policy "stories_select_shared_or_own" on public.dearest_stories
  for select to authenticated
  using (is_shared = true or owner_id = auth.uid());

drop policy if exists "stories_insert_own" on public.dearest_stories;
create policy "stories_insert_own" on public.dearest_stories
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "stories_update_own" on public.dearest_stories;
create policy "stories_update_own" on public.dearest_stories
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "stories_delete_own" on public.dearest_stories;
create policy "stories_delete_own" on public.dearest_stories
  for delete to authenticated
  using (owner_id = auth.uid());

-- 채팅방 RLS: 오직 본인(owner_id = auth.uid())만 읽기·쓰기·삭제 가능
drop policy if exists "rooms_all_own" on public.dearest_rooms;
create policy "rooms_all_own" on public.dearest_rooms
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- 페르소나 RLS: 오직 본인만 읽기·쓰기·삭제 가능
drop policy if exists "personas_all_own" on public.dearest_personas;
create policy "personas_all_own" on public.dearest_personas
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- 개인 설정 RLS: 오직 본인만 읽기·쓰기·삭제 가능
drop policy if exists "prefs_all_own" on public.dearest_user_prefs;
create policy "prefs_all_own" on public.dearest_user_prefs
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
