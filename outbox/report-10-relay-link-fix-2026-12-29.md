# Relay link fix — Fariss screenshot 2026-12-29
Relay primary+alternate health 200 (0.43s/0.50s), CORS OPTIONS 204 both.
Root cause in client: register tried primary 3x30s before alternate, every auto-retry restarted on primary, health probed primary only.
Fix: fail-fast network switch between bases, register 1 try/base 12s, rotate starting base each attempt, health probe both. No user data touched; intent/cfg preserved.
Test muse-register-autoretry-v10 14/14 PASS. Precache gate PASS 118, SW 10. DEVICE UNVERIFIED.
