(function() {
  "use strict";
  var SCOPES = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/drive.appdata",
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/tasks",
    "https://www.googleapis.com/auth/gmail.send"
  ].join(" ");
  var SECRET_RE = /(token|secret|password|passwd|api[-_]?key|gemini|session|verifier|credential|private[-_]?sheet|auth|client[-_]?id)/i;
  var SNAPSHOT_KEY = "apex_google_prerestore_snapshot";
  var BACKUP_SCOPE = "localStorage settings/progress only; library files, flashcards and media stored in IndexedDB are NOT included";
  function isSecretKey(k) {
    return SECRET_RE.test(String(k || ""));
  }
  function collectBackup(store) {
    var out = {};
    for (var i = 0; i < store.length; i++) {
      var k = store.key(i);
      if (!k || !/^apex/i.test(k) || k === SNAPSHOT_KEY || isSecretKey(k)) continue;
      var v = store.getItem(k);
      if (v != null && v.length < 2e6) out[k] = v;
    }
    return { kind: "apex27-google-backup", v: 1, at: (/* @__PURE__ */ new Date()).toISOString(), scope: BACKUP_SCOPE, data: out };
  }
  function applyBackup(bundle, store) {
    if (!bundle || bundle.kind !== "apex27-google-backup" || !bundle.data) throw new Error("invalid backup");
    var n = 0;
    Object.keys(bundle.data).forEach(function(k) {
      var v = bundle.data[k];
      if (/^apex/i.test(k) && k !== SNAPSHOT_KEY && !isSecretKey(k) && typeof v === "string" && v.length < 2e6) {
        store.setItem(k, v);
        n++;
      }
    });
    return n;
  }
  function savePreRestoreSnapshot(store) {
    var snap = collectBackup(store);
    store.setItem(SNAPSHOT_KEY, JSON.stringify(snap));
    return snap;
  }
  function restorePreRestoreSnapshot(store) {
    var raw = store.getItem(SNAPSHOT_KEY);
    if (!raw) throw new Error("\u0644\u0627 \u0644\u0642\u0637\u0629 \u0642\u0628\u0644\u064A\u0629 \u0645\u062D\u0641\u0648\u0638\u0629");
    return applyBackup(JSON.parse(raw), store);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { SCOPES, BACKUP_SCOPE, SNAPSHOT_KEY, isSecretKey, collectBackup, applyBackup, savePreRestoreSnapshot, restorePreRestoreSnapshot };
    return;
  }
  if (window.ApexGoogle) return;
  var CID = "apex_google_client_id", TOK = "apex_google_token", AUTO = "apex_google_autobackup", LAST = "apex_google_last_backup";
  var token = sessionStorage.getItem(TOK) || "", profile = null, gisReady = null;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(label, fn, primary) {
    var b = el("button", "btn " + (primary ? "" : "ghost ") + "small", label);
    b.type = "button";
    b.onclick = function() {
      Promise.resolve().then(fn).catch(function(e) {
        status("\u2716 " + (e.message || e));
      });
    };
    return b;
  }
  var statusEl = null;
  function status(m) {
    if (statusEl) statusEl.textContent = m;
  }
  function loadGis() {
    if (gisReady) return gisReady;
    gisReady = new Promise(function(res, rej) {
      if (window.google && google.accounts) return res();
      var s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = res;
      s.onerror = function() {
        rej(new Error("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 Google Identity \u2014 \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A"));
      };
      document.head.appendChild(s);
    });
    return gisReady;
  }
  function signIn() {
    var cid = (localStorage.getItem(CID) || "").trim();
    if (!cid) throw new Error("\u0627\u0644\u0635\u0642 Client ID \u0623\u0648\u0644\u064B\u0627 (\u0627\u0644\u062E\u0637\u0648\u0627\u062A \u0628\u0627\u0644\u0623\u0633\u0641\u0644)");
    return loadGis().then(function() {
      return new Promise(function(res, rej) {
        var tc = google.accounts.oauth2.initTokenClient({
          client_id: cid,
          scope: SCOPES,
          callback: function(r) {
            if (r.error) return rej(new Error(r.error_description || r.error));
            token = r.access_token;
            sessionStorage.setItem(TOK, token);
            res(r);
          },
          error_callback: function(e) {
            rej(new Error(e && e.message || "\u0623\u064F\u0644\u063A\u064A \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644"));
          }
        });
        tc.requestAccessToken({ prompt: token ? "" : "consent" });
      });
    }).then(fetchProfile);
  }
  function api(url, opt) {
    opt = opt || {};
    opt.headers = Object.assign({ Authorization: "Bearer " + token }, opt.headers || {});
    return fetch(url, opt).then(function(r) {
      if (r.status === 401) {
        token = "";
        sessionStorage.removeItem(TOK);
        throw new Error("\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u062C\u0644\u0633\u0629 \u2014 \u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646 \u062C\u062F\u064A\u062F");
      }
      if (!r.ok) return r.text().then(function(t) {
        throw new Error("Google " + r.status + ": " + t.slice(0, 160));
      });
      return r.status === 204 ? null : r.json().catch(function() {
        return null;
      });
    });
  }
  function fetchProfile() {
    return api("https://openidconnect.googleapis.com/v1/userinfo").then(function(p) {
      profile = p;
      render();
      status("\u2705 \u0645\u0633\u062C\u0651\u0644: " + (p.email || p.name || ""));
      maybeAutoBackup();
      return p;
    });
  }
  function driveUpload(name, json, appData) {
    var boundary = "apex" + Date.now();
    var meta = { name, mimeType: "application/json" };
    if (appData) meta.parents = ["appDataFolder"];
    var body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" + json + "\r\n--" + boundary + "--";
    return api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
      method: "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body
    });
  }
  function backupNow(appData) {
    var b = collectBackup(localStorage);
    var name = "apex27-backup-" + b.at.slice(0, 10) + ".json";
    return driveUpload(name, JSON.stringify(b), appData).then(function() {
      localStorage.setItem(LAST, b.at);
      status("\u2705 \u0646\u0633\u062E\u0629 \u0625\u0639\u062F\u0627\u062F\u0627\u062A/\u062A\u0642\u062F\u0645 \u0641\u064A Drive (" + Object.keys(b.data).length + " \u0645\u0641\u062A\u0627\u062D\u060C \u0628\u0644\u0627 \u0623\u0633\u0631\u0627\u0631\u061B \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0648\u0633\u0627\u0626\u0637 \u0644\u0627 \u062A\u064F\u0646\u0633\u062E \u0628\u0639\u062F)");
      render();
    });
  }
  function maybeAutoBackup() {
    if (!token || localStorage.getItem(AUTO) !== "1") return;
    var last = localStorage.getItem(LAST) || "";
    if (last.slice(0, 10) === (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) return;
    backupNow(true).catch(function() {
    });
  }
  function listBackups() {
    return api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=name contains 'apex27-backup'&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc").then(function(r) {
      return r && r.files || [];
    });
  }
  function restore(id) {
    return fetch("https://www.googleapis.com/drive/v3/files/" + id + "?alt=media", { headers: { Authorization: "Bearer " + token } }).then(function(r) {
      if (!r.ok) throw new Error("Drive " + r.status);
      return r.json();
    }).then(function(b) {
      if (!confirm("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u0646\u0633\u062E\u0629\u061F \u062A\u064F\u0643\u062A\u0628 \u0641\u0648\u0642 \u0625\u0639\u062F\u0627\u062F\u0627\u062A APEX \u0627\u0644\u062D\u0627\u0644\u064A\u0629 (\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0627\u0644\u0633\u0631\u064A\u0629 \u0644\u0627 \u062A\u064F\u0645\u0633\u060C \u0648\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0644\u0627 \u062A\u062A\u0623\u062B\u0631). \u062A\u064F\u062D\u0641\u0638 \u0644\u0642\u0637\u0629 \u0645\u062D\u0644\u064A\u0629 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0623\u0648\u0644\u064B\u0627 \u0648\u064A\u0645\u0643\u0646 \u0627\u0644\u0631\u062C\u0648\u0639 \u0644\u0647\u0627 \u0645\u0646 \u0646\u0641\u0633 \u0627\u0644\u0628\u0637\u0627\u0642\u0629.")) return;
      savePreRestoreSnapshot(localStorage);
      var n = applyBackup(b, localStorage);
      status("\u2705 \u0627\u0633\u062A\u064F\u0639\u064A\u062F " + n + " \u0645\u0641\u062A\u0627\u062D (\u0648\u062D\u064F\u0641\u0638\u062A \u0644\u0642\u0637\u0629 \u0642\u0628\u0644\u064A\u0629 \u0644\u0644\u0631\u062C\u0648\u0639) \u2014 \u0623\u0639\u062F \u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642");
      render();
    });
  }
  function addEvent(title, when, mins) {
    var start = new Date(when), end = new Date(start.getTime() + (mins || 60) * 6e4);
    return api("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: title, description: "APEX 27", start: { dateTime: start.toISOString() }, end: { dateTime: end.toISOString() }, reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 15 }] } })
    }).then(function() {
      status("\u2705 \u0623\u064F\u0636\u064A\u0641 \u0644\u062A\u0642\u0648\u064A\u0645 \u0642\u0648\u0642\u0644: " + title);
    });
  }
  function listEvents() {
    var now = (/* @__PURE__ */ new Date()).toISOString();
    return api("https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=" + encodeURIComponent(now) + "&maxResults=10&singleEvents=true&orderBy=startTime").then(function(r) {
      return r && r.items || [];
    });
  }
  function taskList() {
    return api("https://tasks.googleapis.com/tasks/v1/users/@me/lists").then(function(r) {
      var id = r && r.items && r.items[0] && r.items[0].id;
      if (!id) throw new Error("\u0644\u0627 \u0642\u0627\u0626\u0645\u0629 \u0645\u0647\u0627\u0645");
      return id;
    });
  }
  function addTask(title) {
    return taskList().then(function(id) {
      return api("https://tasks.googleapis.com/tasks/v1/lists/" + id + "/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title })
      });
    }).then(function() {
      status("\u2705 \u0623\u064F\u0636\u064A\u0641\u062A \u0644\u0645\u0647\u0627\u0645 \u0642\u0648\u0642\u0644: " + title);
    });
  }
  function listTasks() {
    return taskList().then(function(id) {
      return api("https://tasks.googleapis.com/tasks/v1/lists/" + id + "/tasks?showCompleted=false&maxResults=20");
    }).then(function(r) {
      return r && r.items || [];
    });
  }
  function sendReport() {
    if (!profile || !profile.email) throw new Error("\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0623\u0648\u0644\u064B\u0627");
    var b = collectBackup(localStorage);
    var text = "APEX 27 \u2014 \u062A\u0642\u0631\u064A\u0631\n\u0627\u0644\u062A\u0627\u0631\u064A\u062E: " + b.at + "\n\u0645\u0641\u0627\u062A\u064A\u062D \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629: " + Object.keys(b.data).length + "\n\u0622\u062E\u0631 \u0646\u0633\u062E\u0629 Drive: " + (localStorage.getItem(LAST) || "\u0644\u0627 \u064A\u0648\u062C\u062F") + "\n\u062D\u062F\u0648\u062F \u0627\u0644\u0646\u0633\u062E: \u0625\u0639\u062F\u0627\u062F\u0627\u062A/\u062A\u0642\u062F\u0645 localStorage \u0641\u0642\u0637\u061B \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0648\u0633\u0627\u0626\u0637 \u0644\u0627 \u062A\u064F\u0646\u0633\u062E \u0628\u0639\u062F.\n";
    var raw = btoa(unescape(encodeURIComponent("To: " + profile.email + "\r\nSubject: =?UTF-8?B?" + btoa(unescape(encodeURIComponent("APEX 27 \u062A\u0642\u0631\u064A\u0631"))) + "?=\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n" + text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return api("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw })
    }).then(function() {
      status("\u2705 \u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u062A\u0642\u0631\u064A\u0631 \u0644\u0628\u0631\u064A\u062F\u0643 " + profile.email);
    });
  }
  function disconnect() {
    var done = function() {
      token = "";
      profile = null;
      sessionStorage.removeItem(TOK);
      render();
      status("\u062A\u0645 \u0642\u0637\u0639 \u0627\u0644\u0631\u0628\u0637");
    };
    if (token && window.google && google.accounts) google.accounts.oauth2.revoke(token, done);
    else done();
  }
  var host = null;
  function render() {
    if (!host) return;
    host.innerHTML = "";
    var card = el("div", "card mb");
    card.id = "apex-google-card";
    var head = el("div", "pf-top");
    var grow = el("div", "grow");
    grow.append(el("b", null, "\u062D\u0633\u0627\u0628 \u0642\u0648\u0642\u0644 \u2014 \u0643\u0644 \u0627\u0644\u062E\u062F\u0645\u0627\u062A"), el(
      "div",
      "small muted",
      profile ? (profile.name || "") + " \xB7 " + (profile.email || "") : "\u062F\u0631\u0627\u064A\u0641 (\u0646\u0633\u062E \u0625\u0639\u062F\u0627\u062F\u0627\u062A/\u062A\u0642\u062F\u0645) \xB7 \u062A\u0642\u0648\u064A\u0645 \xB7 \u0645\u0647\u0627\u0645 \xB7 \u0628\u0631\u064A\u062F \xB7 \u0645\u0644\u0641\u0643 \u0627\u0644\u0634\u062E\u0635\u064A. \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0627\u0644\u0633\u0631\u064A\u0629 \u0644\u0627 \u062A\u064F\u0631\u0641\u0639 \u0623\u0628\u062F\u064B\u0627."
    ));
    head.append(grow);
    if (profile && profile.picture) {
      var img = el("img");
      img.src = profile.picture;
      img.alt = "";
      img.style.cssText = "width:40px;height:40px;border-radius:50%";
      head.append(img);
    }
    card.append(head);
    statusEl = el("div", "small muted mt-s");
    card.append(statusEl);
    card.append(el(
      "div",
      "small mt-s",
      "\u26A0\uFE0F \u062D\u062F\u0648\u062F \u0627\u0644\u0646\u0633\u062E: \u064A\u0634\u0645\u0644 \u0625\u0639\u062F\u0627\u062F\u0627\u062A APEX \u0648\u062A\u0642\u062F\u0645\u0643 \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0641\u064A localStorage \u0641\u0642\u0637. \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0627\u0644\u0648\u0633\u0627\u0626\u0637 (IndexedDB) \u0644\u0627 \u062A\u064F\u0646\u0633\u062E \u0628\u0639\u062F \u2014 \u0644\u0627 \u062A\u0639\u062A\u0645\u062F \u0639\u0644\u064A\u0647 \u0648\u062D\u062F\u0647 \u0644\u062D\u0641\u0638 \u0645\u0643\u062A\u0628\u062A\u0643."
    ));
    if (localStorage.getItem(SNAPSHOT_KEY)) {
      var snapRow = el("div", "row wrap mt");
      snapRow.append(btn("\u0627\u0644\u0631\u062C\u0648\u0639 \u0644\u0644\u0642\u0637\u0629 \u0645\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629", function() {
        if (!confirm("\u0627\u0644\u0631\u062C\u0648\u0639 \u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\u0643 \u0642\u0628\u0644 \u0622\u062E\u0631 \u0627\u0633\u062A\u0639\u0627\u062F\u0629\u061F")) return;
        var n = restorePreRestoreSnapshot(localStorage);
        status("\u2705 \u0631\u064F\u062C\u0639 \u0628\u0640" + n + " \u0645\u0641\u062A\u0627\u062D \u0645\u0646 \u0627\u0644\u0644\u0642\u0637\u0629 \u0627\u0644\u0642\u0628\u0644\u064A\u0629 \u2014 \u0623\u0639\u062F \u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642");
      }));
      card.append(snapRow);
    }
    var cidIn = el("input");
    cidIn.placeholder = "Google OAuth Client ID (\u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643)";
    cidIn.value = localStorage.getItem(CID) || "";
    cidIn.dir = "ltr";
    cidIn.style.width = "100%";
    cidIn.onchange = function() {
      localStorage.setItem(CID, cidIn.value.trim());
      status("\u062D\u064F\u0641\u0638 Client ID \u0645\u062D\u0644\u064A\u064B\u0627");
    };
    var row1 = el("div", "row wrap mt");
    row1.append(cidIn);
    card.append(row1);
    var row2 = el("div", "row wrap mt");
    row2.append(btn(token ? "\u062A\u062C\u062F\u064A\u062F \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644" : "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062D\u0633\u0627\u0628 \u0642\u0648\u0642\u0644", signIn, true));
    if (token) row2.append(btn("\u0642\u0637\u0639 \u0627\u0644\u0631\u0628\u0637", disconnect));
    card.append(row2);
    if (token) {
      var auto = el("label", "row gap-s mt-s");
      var cb = el("input");
      cb.type = "checkbox";
      cb.checked = localStorage.getItem(AUTO) === "1";
      cb.onchange = function() {
        localStorage.setItem(AUTO, cb.checked ? "1" : "0");
      };
      auto.append(cb, el("span", null, "\u0646\u0633\u062E \u064A\u0648\u0645\u064A \u0639\u0646\u062F \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 (\u0644\u064A\u0633 \u0646\u0633\u062E\u064B\u0627 \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629)"));
      card.append(auto);
      var r3 = el("div", "row wrap mt");
      r3.append(
        btn("\u0646\u0633\u062E \u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0644\u062F\u0631\u0627\u064A\u0641 \u0627\u0644\u0622\u0646", function() {
          return backupNow(true);
        }, true),
        btn("\u0646\u0633\u062E\u0629 \u0638\u0627\u0647\u0631\u0629 \u0641\u064A \u062F\u0631\u0627\u064A\u0641", function() {
          return backupNow(false);
        }),
        btn("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0645\u0646 \u062F\u0631\u0627\u064A\u0641", function() {
          return listBackups().then(function(files) {
            if (!files.length) return status("\u0644\u0627 \u0646\u0633\u062E \u0641\u064A \u062F\u0631\u0627\u064A\u0641 \u0628\u0639\u062F");
            var list = el("div", "mt-s");
            files.forEach(function(f) {
              var rr = el("div", "row wrap mt-s");
              rr.append(
                el("span", "small grow", f.name + " \xB7 " + (f.modifiedTime || "").slice(0, 16).replace("T", " ")),
                btn("\u0627\u0633\u062A\u0639\u0627\u062F\u0629", function() {
                  return restore(f.id);
                })
              );
              list.append(rr);
            });
            card.append(list);
          });
        }),
        btn("\u0625\u0631\u0633\u0627\u0644 \u062A\u0642\u0631\u064A\u0631 \u0644\u0628\u0631\u064A\u062F\u064A", sendReport)
      );
      card.append(r3);
      var titleIn = el("input");
      titleIn.placeholder = "\u0639\u0646\u0648\u0627\u0646 \u062C\u0644\u0633\u0629/\u0645\u0647\u0645\u0629 (\u0645\u062B\u0627\u0644: \u0645\u0631\u0627\u062C\u0639\u0629 Musculoskeletal)";
      var whenIn = el("input");
      whenIn.type = "datetime-local";
      var minsIn = el("input");
      minsIn.type = "number";
      minsIn.value = "60";
      minsIn.min = "5";
      minsIn.style.width = "80px";
      var r4 = el("div", "row wrap mt");
      r4.append(titleIn, whenIn, minsIn);
      card.append(r4);
      var r5 = el("div", "row wrap mt");
      r5.append(btn("\u0625\u0636\u0627\u0641\u0629 \u0644\u0644\u062A\u0642\u0648\u064A\u0645", function() {
        if (!titleIn.value.trim() || !whenIn.value) throw new Error("\u0627\u0643\u062A\u0628 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0648\u0627\u0644\u0648\u0642\u062A");
        return addEvent(titleIn.value.trim(), whenIn.value, Number(minsIn.value) || 60);
      }), btn("\u0625\u0636\u0627\u0641\u0629 \u0644\u0644\u0645\u0647\u0627\u0645", function() {
        if (!titleIn.value.trim()) throw new Error("\u0627\u0643\u062A\u0628 \u0627\u0644\u0639\u0646\u0648\u0627\u0646");
        return addTask(titleIn.value.trim());
      }), btn("\u0645\u0648\u0627\u0639\u064A\u062F\u064A \u0648\u0645\u0647\u0627\u0645\u064A", function() {
        return Promise.all([listEvents(), listTasks()]).then(function(x) {
          var box = el("div", "mt-s small");
          box.append(el("b", null, "\u0627\u0644\u062A\u0642\u0648\u064A\u0645:"));
          x[0].forEach(function(e) {
            box.append(el("div", null, "\u2022 " + (e.summary || "") + " \u2014 " + (e.start && (e.start.dateTime || e.start.date) || "").slice(0, 16).replace("T", " ")));
          });
          box.append(el("b", null, "\u0627\u0644\u0645\u0647\u0627\u0645:"));
          x[1].forEach(function(t) {
            box.append(el("div", null, "\u2022 " + (t.title || "")));
          });
          card.append(box);
        });
      }));
      card.append(r5);
    }
    card.append(el(
      "div",
      "small muted mt-s",
      "\u0627\u0644\u0625\u0639\u062F\u0627\u062F \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629: Google Cloud Console \u2190 \u0645\u0634\u0631\u0648\u0639 \u2190 \u062A\u0641\u0639\u064A\u0644 Drive/Calendar/Tasks/Gmail API \u2190 OAuth Client ID \u0646\u0648\u0639 Web \u2190 Authorized origin: " + location.origin + " \u2190 \u0627\u0644\u0635\u0642 Client ID \u0641\u0648\u0642. \u0628\u062F\u0648\u0646 \u0625\u0639\u062F\u0627\u062F \u064A\u0639\u0645\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0643\u0627\u0645\u0644\u064B\u0627 \u0643\u0627\u0644\u0639\u0627\u062F\u0629."
    ));
    host.append(card);
  }
  function mount() {
    if (document.getElementById("apex-google-card")) return;
    var cards = document.querySelectorAll(".card");
    for (var i = 0; i < cards.length; i++) {
      if (/الربط بحساب Google|Link your Google account/.test(cards[i].textContent || "")) {
        host = el("div");
        cards[i].after(host);
        render();
        if (token && !profile) fetchProfile().catch(function() {
          render();
        });
        return;
      }
    }
  }
  window.ApexGoogle = { signIn, backupNow, restore, addEvent, addTask, sendReport, disconnect };
  window.apexGoogleOpen = mount;
  var mountTimers = [];
  function scheduleMount() {
    if (document.getElementById("apex-google-card")) return;
    mountTimers.forEach(clearTimeout);
    mountTimers = [];
    [0, 350, 1e3].forEach(function(ms) {
      mountTimers.push(setTimeout(mount, ms));
    });
  }
  document.addEventListener("DOMContentLoaded", scheduleMount);
  document.addEventListener("click", scheduleMount, true);
  window.addEventListener("hashchange", scheduleMount);
  scheduleMount();
})();
