/* APEX 27 v5.149 — switchable Zolai transport layer.
   Deputy position: unified transport now, secure Relay later.
   First adapter (Fariss choice): GitHub Issues in private apex-mailbox,
   token scoped Issues read/write only, stored on Fariss device only.
   Replies are inert text: this layer never executes commands/proposals. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexZolaiTransport = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var MAX_BODY_BYTES = 48000;      // safely under GitHub issue/comment limits
  var MAX_REPLY_CHARS = 20000;
  var TITLE_PREFIX = '[APEX-ZOLAI] ';
  var REPLY_MARKER = 'apex-zolai-reply';

  function byteLen(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(s)).length;
    return unescape(encodeURIComponent(String(s))).length;
  }
  function normRepo(r) {
    r = String(r || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
    return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r) ? r : '';
  }
  function safeId(id) { return String(id || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80); }
  function issueTitle(id) { return TITLE_PREFIX + safeId(id); }
  function idFromTitle(t) {
    t = String(t || '');
    return t.indexOf(TITLE_PREFIX) === 0 ? safeId(t.slice(TITLE_PREFIX.length)) : '';
  }
  function encodeEnvelope(env) {
    var id = safeId(env && env.id);
    if (!id) throw new Error('missing-message-id');
    var json = JSON.stringify(env);
    var body = '<!-- apex-zolai-message:' + id + ' -->\n' +
      'رسالة من فارس داخل APEX لزولاي. الرد: تعليق على هذه القضية يبدأ بالعلامة ' +
      '`<!-- ' + REPLY_MARKER + ':' + id + ' -->` ثم نص الرد فقط.\n\n' +
      '```json\n' + json + '\n```\n';
    if (byteLen(body) > MAX_BODY_BYTES) {
      var e = new Error('message-too-large'); e.code = 'too-large'; throw e;
    }
    return body;
  }
  // Reply contract (v5.149): a comment whose body starts with
  // <!-- apex-zolai-reply:<message_id> --> followed by plain Arabic text.
  // No JSON envelope is required or expected. Marker comments that fail
  // id/text validation are reported as rejected for review, never dropped.
  // Parse an inert reply comment. Returns null unless marker matches id.
  // Strips any ⟦APEX⟧ envelope so reply text can never trigger actions.
  function parseReply(comment, expectId) {
    if (!comment || typeof comment.body !== 'string') return null;
    var m = comment.body.match(new RegExp('<!--\\s*' + REPLY_MARKER + ':([A-Za-z0-9_.-]+)\\s*-->'));
    if (!m) return null;
    var id = safeId(m[1]);
    if (expectId && id !== safeId(expectId)) return null;
    var text = comment.body.slice(m.index + m[0].length)
      .replace(/⟦APEX⟧\{[\s\S]*$/, '')
      .replace(/```(?:json)?[\s\S]*?```/g, function (b) {
        return /"proposals"|"gemini_task"|"read_request"|"type"\s*:/.test(b) ? '' : b;
      })
      .trim().slice(0, MAX_REPLY_CHARS);
    if (!text) return null;
    return { replyTo: id, text: text, commentId: comment.id || null, inert: true };
  }
  function redact(s) {
    return String(s || '')
      .replace(/github_pat_[A-Za-z0-9_]+/g, '[redacted]')
      .replace(/ghp_[A-Za-z0-9]+/g, '[redacted]')
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]');
  }

  function createGitHubIssuesAdapter(opts) {
    opts = opts || {};
    var repo = normRepo(opts.repo);
    var token = String(opts.token || '');
    var fetchFn = opts.fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
    function configured() { return !!(repo && token && fetchFn); }
    function req(path, init) {
      init = init || {};
      init.cache = 'no-store'; // replies must never come from a stale HTTP cache
      init.headers = Object.assign({
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28'
      }, init.headers || {});
      return fetchFn('https://api.github.com/repos/' + repo + path, init).then(function (r) {
        if (!r.ok) { var e = new Error('mailbox HTTP ' + r.status); e.status = r.status; e.code = 'http'; throw e; }
        return r.status === 204 ? null : r.json();
      });
    }
    return {
      name: 'github-issues',
      configured: configured,
      // Idempotent-ish: if an issue with this message id exists, reuse it.
      send: function (env) {
        if (!configured()) return Promise.reject(new Error('mailbox-not-configured'));
        var body;
        try { body = encodeEnvelope(env); } catch (e) { return Promise.reject(e); }
        var id = safeId(env.id);
        return req('/issues?state=all&per_page=30&sort=created&direction=desc')
          .then(function (list) {
            var found = (Array.isArray(list) ? list : []).filter(function (i) {
              return i && !i.pull_request && idFromTitle(i.title) === id;
            })[0];
            if (found) return { ref: found.number, reused: true };
            return req('/issues', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: issueTitle(id), body: body })
            }).then(function (created) { return { ref: created && created.number, reused: false }; })
              .catch(function (e) {
                // Network/5xx after POST starts is ambiguous: the issue may
                // already exist. Caller marks unknown and checks by title
                // before any retry, so no duplicate is created.
                if (!e || !e.status || e.status >= 500) { var u = e || new Error('mailbox-unknown'); u.unknown = true; u.phase = 'create'; throw u; }
                throw e;
              });
          });
      },
      // Explicit diagnostic only. Reads repo + Issues; never reveals token.
      // Write permission cannot be proven without creating an issue, so it
      // is reported honestly as unproven until the first real send.
      testConnection: function () {
        if (!configured()) return Promise.reject(new Error('mailbox-not-configured'));
        return req('').then(function (repoInfo) {
          return req('/issues?state=all&per_page=1').then(function () {
            return {
              repo: repo,
              private: !!(repoInfo && repoInfo.private),
              issuesEnabled: !!(repoInfo && repoInfo.has_issues),
              canReadIssues: true,
              writePermission: (repoInfo && repoInfo.permissions && repoInfo.permissions.push) ? 'likely' : 'unproven'
            };
          });
        });
      },
      // pending: [{id, ref}] -> [{replyTo,text,commentId,inert}]
      poll: function (pending) {
        if (!configured()) return Promise.resolve([]);
        var items = (pending || []).filter(function (p) { return p && p.id; }).slice(0, 10);
        if (!items.length) return Promise.resolve([]);
        var byRef = {};
        items.forEach(function (p) { if (p.ref) byRef[p.ref] = p; });
        var needList = items.some(function (p) { return !p.ref; });
        var listP = needList
          ? req('/issues?state=all&per_page=30&sort=created&direction=desc')
          : Promise.resolve([]);
        return listP.then(function (list) {
          (Array.isArray(list) ? list : []).forEach(function (i) {
            if (!i || i.pull_request) return;
            var id = idFromTitle(i.title);
            items.forEach(function (p) { if (!p.ref && p.id === id) { p.ref = i.number; byRef[i.number] = p; } });
          });
          var refs = Object.keys(byRef);
          var diag = { refs: refs.length, comments: 0, markers: 0, matched: 0, rejected: 0 };
          return Promise.all(refs.map(function (ref) {
            return req('/issues/' + encodeURIComponent(ref) + '/comments?per_page=100&sort=created&direction=desc')
              .then(function (comments) {
                var list = Array.isArray(comments) ? comments : [];
                diag.comments += list.length;
                var ok = [], rej = [];
                list.forEach(function (c) {
                  var hasMarker = !!(c && typeof c.body === 'string' && c.body.indexOf(REPLY_MARKER + ':') >= 0);
                  if (hasMarker) diag.markers++;
                  var r = parseReply(c, byRef[ref].id);
                  if (r) { ok.push(r); diag.matched++; }
                  else if (hasMarker) { rej.push({ commentId: c.id || null, ref: ref, expectId: byRef[ref].id, reason: 'marker-id-or-text-invalid' }); diag.rejected++; }
                });
                return { ok: ok, rej: rej };
              })
              .catch(function (e) { return { __error: e }; });
          })).then(function (groups) {
            var out = [], rejected = [], firstErr = null;
            groups.forEach(function (g) {
              if (g && g.__error) { if (!firstErr) firstErr = g.__error; return; }
              out = out.concat((g && g.ok) || []); rejected = rejected.concat((g && g.rej) || []);
            });
            if (!out.length && !rejected.length && firstErr) throw firstErr; // surface Arabic error in APEX, never silent
            out.diagnostics = diag; out.rejected = rejected;
            return out;
          });
        });
      }
    };
  }

  // Switchable registry: Relay/Supabase adapters plug in here later
  // without touching UI or message records.
  function createTransport() {
    var adapters = {}, active = null;
    return {
      register: function (adapter) { if (adapter && adapter.name) adapters[adapter.name] = adapter; return this; },
      use: function (name) { active = adapters[name] || null; return !!active; },
      activeName: function () { return active ? active.name : null; },
      configured: function () { return !!(active && active.configured()); },
      send: function (env) {
        if (!active) return Promise.reject(new Error('no-transport'));
        return active.send(env);
      },
      poll: function (pending) {
        if (!active) return Promise.resolve([]);
        return active.poll(pending);
      },
      testConnection: function () {
        if (!active || !active.testConnection) return Promise.reject(new Error('no-transport'));
        return active.testConnection();
      }
    };
  }

  // Poll scheduler: visible panel only, exponential backoff on error.
  function createPoller(opts) {
    opts = opts || {};
    var base = opts.baseMs || 20000, max = opts.maxMs || 300000;
    var delay = base, timer = null, stopped = true, running = false;
    function schedule(ms) {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, ms == null ? delay : ms);
      if (timer && timer.unref) timer.unref();
    }
    function tick() {
      if (stopped || running) return;
      if (opts.visible && !opts.visible()) { schedule(Math.min(base, 5000)); return; }
      running = true;
      Promise.resolve()
        .then(function () { return opts.poll(); })
        .then(function () { delay = base; })
        .catch(function () { delay = Math.min(max, delay * 2); })
        .then(function () { running = false; schedule(); });
    }
    return {
      start: function () { if (!stopped) { this.kick(); return; } stopped = false; delay = base; tick(); },
      stop: function () { stopped = true; if (timer) clearTimeout(timer); timer = null; },
      kick: function () { if (stopped || running) return; if (timer) clearTimeout(timer); timer = null; tick(); },
      delay: function () { return delay; }
    };
  }

  return {
    version: '5.149',
    MAX_BODY_BYTES: MAX_BODY_BYTES,
    normRepo: normRepo, safeId: safeId, issueTitle: issueTitle, idFromTitle: idFromTitle,
    encodeEnvelope: encodeEnvelope, parseReply: parseReply, redact: redact,
    createGitHubIssuesAdapter: createGitHubIssuesAdapter,
    createTransport: createTransport, createPoller: createPoller
  };
});
