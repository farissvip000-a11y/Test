# APEX SOCIAL — Supabase Live-Test Checklist

The social client (`social.js`) talks to Fariss's Supabase project through
PostgREST + RPCs. Client hardening shipped in round 1 (escaping, session
refresh, duplicate guards), but **server-side safety can only be proven
against the live project**. This checklist is the test script. It needs
Fariss's Supabase project and two test accounts; do not run it against
real student accounts.

Setup: create test users A and B (two emails), sign in as A in one
browser/profile and B in another. Keep the Supabase dashboard open
(Table Editor + SQL editor) to inspect rows after each step.

## 1. RLS per table (SQL editor)

For every table the client touches (`profiles`, `friendships`,
`challenges`, `challenge_entries`, `tribes`, `tribe_members`, `messages`,
`reports`, `notifications`, `xp_events` — confirm the exact list against
the live schema first):

- [ ] RLS is **enabled** on the table (`rowsecurity = true` in `pg_tables`).
- [ ] With the **anon key only** (no login), `select` returns nothing
      (or only explicitly public columns, e.g. tribe names if intended).
- [ ] Policies compare against `auth.uid()` — no policy is `using (true)`
      for select/update/delete on user-owned rows.
- [ ] `update`/`delete` policies include `with check` so a user cannot
      reassign a row's owner column to someone else.
- [ ] Storage bucket for avatars: public read (if intended), write only
      to the owner's folder (`(storage.foldername(name))[1] = auth.uid()::text`).

## 2. Two-account behaviour script

Profile & privacy
- [ ] A sets profile private → B cannot see A's stats/XP in search or
      profile view; B sees only name/avatar (or nothing, per product rule).
- [ ] B tries to update A's profile via a direct REST call (curl with B's
      token, A's id) → 0 rows affected / 403.

Friends
- [ ] A sends B a friend request → B sees it; A cannot accept their own
      request; B declines → A sees declined, no friendship row.
- [ ] A re-sends, B accepts → both see each other; unfriend from B →
      friendship gone for both, no orphan rows.
- [ ] Block: A blocks B → B cannot send A requests/messages/challenges;
      A does not appear in B's search.

Challenges
- [ ] A creates a challenge, invites B → B sees it; C (third account or
      anon) cannot read it by guessing the id.
- [ ] Scores: B submits a score; B cannot edit A's score row; final
      ranking is computed server-side or from rows B cannot forge
      (check the RPC recomputes from source data, not a client-sent total).
- [ ] Expired challenge rejects late submissions.

Tribes/groups
- [ ] Private tribe: B cannot join without invite/approval; public tribe:
      B joins, A (owner) can remove B; B cannot promote themselves.
- [ ] Tribe messages: non-members get 0 rows; removed member loses access
      immediately (no cached client leak matters — server must deny).

Messages
- [ ] A→B message visible to A and B only; B cannot mark A's sent
      message as edited/deleted for A (per product rule); message length
      limits enforced server-side (oversized payload rejected).

Reports & moderation
- [ ] B reports A → report row created with reporter = B (client cannot
      forge reporter id); A cannot read reports about themselves.
- [ ] Duplicate report spam: rapid repeat reports are rate-limited or
      de-duplicated server-side.

## 3. Session & offline behaviour (client, round-1 fixes)

- [ ] Expire A's access token (wait or revoke) → next action refreshes
      silently and succeeds; revoke the refresh token → app shows the
      bilingual "session expired" message and returns to sign-in, no raw
      `http_401` text.
- [ ] Double-tap every primary button (send request, join, submit score)
      → exactly one row/action results (client guard + server uniqueness).
- [ ] Go offline, perform 2–3 queued actions, reconnect → each action is
      applied once, in order; killing the tab mid-flush and reopening
      does not duplicate them.
- [ ] Post content with `<script>alert(1)</script>` and
      `<img src=x onerror=alert(1)>` in name, tribe title and message →
      renders as inert text for the other account.
- [ ] Avatar URL set to `javascript:alert(1)` or an `http://` URL →
      client refuses to render it as an image (round-1 scheme check).

## 4. Sign-off

Record date, tester, Supabase project ref, and pass/fail per section in
BUILD-NOTES-APEX-R1.md (or its successor). Any ❌ in sections 1–2 blocks
inviting real students; section 3 failures are client bugs to fix in
`social.js` with a regression note.
