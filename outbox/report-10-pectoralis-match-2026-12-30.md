# APEX pectoralis match root fix — 2026-12-30 (trial, DEVICE UNVERIFIED)
Build 10.20261230.15, Test only, Apexx untouched.
Fariss device: «العضلة pectoralis major غير موجودة في استوديو الحركة»
despite 259/259. Root hardening in matchMuscle: case/space/order/
side (EN+AR)/suffix ('muscle','the') insensitive; named heads map
sternocostal->Lower, clavicular->Upper, abdominal->Lower; word-order
fallback over muscles/noMovement/aliases; muscle map fetch versioned
by build so a stale cached map cannot resurrect the unmatched bug.
Test pectoralis-match 12/12: pectoralis major / Pectoralis major /
shouted+muscle / reversed order all reach part question (2 parts);
Sternocostal head -> Lower; Biceps still 5; unknown still null.
