#!/usr/bin/env python3
"""Real-key Gemini reliability tests for APEX 27 (Fariss authorized, budget <=300 requests).

Uses the Secure Vault surrogate (custom.gemini, query_param:key). The real key
never appears in this process's output: only status codes and response shapes
are printed. Every API request is counted in COUNT_FILE.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry, ensure_allowed_url  # noqa: E402

BASE = "https://generativelanguage.googleapis.com/v1beta"
COUNT_FILE = Path("/tmp/gemini-req-count.txt")
RESULTS_FILE = Path("/tmp/gemini-results.jsonl")


def bump(n: int = 1) -> int:
    c = int(COUNT_FILE.read_text()) if COUNT_FILE.exists() else 0
    c += n
    COUNT_FILE.write_text(str(c))
    return c


def count() -> int:
    return int(COUNT_FILE.read_text()) if COUNT_FILE.exists() else 0


def _url(path: str) -> str:
    entry = dynamic_credential_entry("custom.gemini")
    sur = str(entry["surrogate"]).strip()
    sep = "&" if "?" in path else "?"
    url = f"{BASE}{path}{sep}key={sur}"  # RAW surrogate (percent-quoted form is not swapped)
    ensure_allowed_url(url, ["generativelanguage.googleapis.com"])
    return url


def call(path: str, body: dict | None = None, timeout: float = 120.0):
    """One counted API request. Returns (status, parsed_json_or_text, latency_s)."""
    bump()
    url = _url(path)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    opener = urllib.request.build_opener(urllib.request.ProxyHandler())
    t0 = time.time()
    try:
        with opener.open(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            status = r.status
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        status = e.code
    lat = time.time() - t0
    try:
        return status, json.loads(raw), lat
    except Exception:
        return status, raw, lat


def log(rec: dict) -> None:
    with RESULTS_FILE.open("a") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")


def gen(model: str, prompt: str, system: str | None = None, max_tokens: int = 9000, json_mode: bool = False):
    body: dict = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
                  "generationConfig": {"maxOutputTokens": max_tokens}}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"
    return call(f"/models/{model}:generateContent", body)


def text_of(resp) -> str:
    try:
        parts = resp["candidates"][0]["content"]["parts"]
        return "".join(p.get("text", "") for p in parts if not p.get("thought"))
    except Exception:
        return ""


def finish_of(resp) -> str:
    try:
        return resp["candidates"][0].get("finishReason", "")
    except Exception:
        return ""


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "models"
    if cmd == "models":
        st, resp, lat = call("/models?pageSize=200")
        print("status", st, "latency", round(lat, 2), "count", count())
        if st == 200:
            names = [m.get("name", "").replace("models/", "") for m in resp.get("models", [])]
            lite = [n for n in names if "flash-lite" in n or "flash_lite" in n]
            flash = [n for n in names if "flash" in n and "lite" not in n and "image" not in n and "tts" not in n and "live" not in n]
            print("flash-lite:", lite)
            print("flash:", flash[:12])
        else:
            print(json.dumps(resp)[:400])
