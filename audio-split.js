// Split an AAC/ADTS byte stream into pieces of about segSec seconds, on frame boundaries (no decoding).
function splitAdts(bytes, segSec) {
  const RATES = [96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000,7350];
  const frames = []; let p = 0, t = 0;
  while (p + 7 <= bytes.length) {
    if (bytes[p] !== 0xff || (bytes[p + 1] & 0xf0) !== 0xf0) { p++; continue; }   // resync on sync word
    const rate = RATES[(bytes[p + 2] >> 2) & 0x0f] || 44100;
    const len = ((bytes[p + 3] & 0x03) << 11) | (bytes[p + 4] << 3) | (bytes[p + 5] >> 5);
    if (len < 7 || p + len > bytes.length) break;
    frames.push({ start: p, len, t }); t += 1024 / rate; p += len;
  }
  const out = []; let cur = null;
  for (const f of frames) {
    if (!cur || f.t - cur.t0 >= segSec) { if (cur) out.push(cur); cur = { t0: f.t, from: f.start, to: f.start + f.len }; }
    else cur.to = f.start + f.len;
  }
  if (cur) out.push(cur);
  return out.map((c) => ({ offset: c.t0, bytes: bytes.subarray(c.from, c.to) }));
}
module.exports = { splitAdts };
