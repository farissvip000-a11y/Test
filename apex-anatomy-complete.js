/* APEX Anatomy Complete 3-11: trace branches, neurovascular supply,
   bone landmarks, section presets, brain levels, derived radiology +
   own-image comparison. Honest: derived views are labeled derived,
   absent data is stated, nothing invented. No pronunciation. */
(function () {
  'use strict';
  /* Standard textbook neurovascular supply for major muscles (Snell-level
     facts in APEX wording). Only well-established entries; others stated
     as not documented here rather than guessed. */
  var SUPPLY = {
    'deltoid': ['Axillary nerve (C5, C6)', 'Posterior circumflex humeral artery'],
    'biceps brachii': ['Musculocutaneous nerve (C5, C6)', 'Brachial artery'],
    'brachialis': ['Musculocutaneous nerve (C5, C6)', 'Brachial artery'],
    'triceps brachii': ['Radial nerve (C6-C8)', 'Profunda brachii artery'],
    'brachioradialis': ['Radial nerve (C5, C6)', 'Radial recurrent artery'],
    'pectoralis major': ['Lateral and medial pectoral nerves (C5-T1)', 'Pectoral branch of thoracoacromial artery'],
    'latissimus dorsi': ['Thoracodorsal nerve (C6-C8)', 'Thoracodorsal artery'],
    'trapezius': ['Accessory nerve (CN XI) + C3, C4', 'Transverse cervical artery'],
    'sternocleidomastoid': ['Accessory nerve (CN XI) + C2, C3', 'Occipital and superior thyroid arteries'],
    'masseter': ['Mandibular nerve V3 (masseteric branch)', 'Masseteric artery'],
    'temporalis': ['Mandibular nerve V3 (deep temporal branches)', 'Deep temporal arteries'],
    'diaphragm': ['Phrenic nerve (C3, C4, C5)', 'Pericardiacophrenic and musculophrenic arteries'],
    'rectus abdominis': ['Thoracoabdominal nerves (T7-T12)', 'Superior and inferior epigastric arteries'],
    'external oblique': ['Thoracoabdominal nerves (T7-T12)', 'Lower intercostal arteries'],
    'gluteus maximus': ['Inferior gluteal nerve (L5, S1, S2)', 'Superior and inferior gluteal arteries'],
    'gluteus medius': ['Superior gluteal nerve (L4, L5, S1)', 'Superior gluteal artery'],
    'iliopsoas': ['Femoral nerve (L2, L3) + L1-L3 branches', 'Iliolumbar artery'],
    'sartorius': ['Femoral nerve (L2, L3)', 'Femoral artery branches'],
    'rectus femoris': ['Femoral nerve (L2-L4)', 'Lateral circumflex femoral artery'],
    'vastus lateralis': ['Femoral nerve (L2-L4)', 'Lateral circumflex femoral artery'],
    'vastus medialis': ['Femoral nerve (L2-L4)', 'Femoral artery'],
    'adductor magnus': ['Obturator nerve + tibial division of sciatic (L2-L4)', 'Profunda femoris artery'],
    'biceps femoris': ['Sciatic nerve (L5-S2)', 'Perforating branches of profunda femoris'],
    'semitendinosus': ['Tibial division of sciatic nerve (L5-S2)', 'Perforating branches of profunda femoris'],
    'gastrocnemius': ['Tibial nerve (S1, S2)', 'Sural arteries'],
    'soleus': ['Tibial nerve (S1, S2)', 'Posterior tibial artery'],
    'tibialis anterior': ['Deep fibular nerve (L4, L5)', 'Anterior tibial artery'],
    'fibularis longus': ['Superficial fibular nerve (L5, S1, S2)', 'Fibular artery'],
    'flexor carpi radialis': ['Median nerve (C6, C7)', 'Radial artery branches'],
    'flexor carpi ulnaris': ['Ulnar nerve (C7, C8)', 'Ulnar artery branches'],
    'extensor digitorum': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'coracobrachialis': ['Musculocutaneous nerve (C5-C7)', 'Brachial artery'],
    'pronator teres': ['Median nerve (C6, C7)', 'Ulnar artery branches'],
    'flexor digitorum superficialis': ['Median nerve (C7-T1)', 'Ulnar artery'],
    'flexor pollicis longus': ['Anterior interosseous nerve (C8, T1)', 'Anterior interosseous artery'],
    'extensor carpi radialis longus': ['Radial nerve (C6, C7)', 'Radial artery branches'],
    'extensor carpi ulnaris': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'supinator': ['Posterior interosseous nerve (C7, C8)', 'Recurrent interosseous artery'],
    'serratus anterior': ['Long thoracic nerve (C5-C7)', 'Lateral thoracic artery'],
    'rhomboid major': ['Dorsal scapular nerve (C4, C5)', 'Dorsal scapular artery'],
    'supraspinatus': ['Suprascapular nerve (C5, C6)', 'Suprascapular artery'],
    'infraspinatus': ['Suprascapular nerve (C5, C6)', 'Suprascapular artery'],
    'subscapularis': ['Upper and lower subscapular nerves (C5, C6)', 'Subscapular artery'],
    'teres major': ['Lower subscapular nerve (C5, C6)', 'Subscapular artery'],
    'internal oblique': ['Thoracoabdominal nerves (T7-T12)', 'Lower intercostal arteries'],
    'transversus abdominis': ['Thoracoabdominal nerves (T7-T12)', 'Lower intercostal arteries'],
    'quadratus lumborum': ['T12 and L1-L4 branches', 'Lumbar arteries'],
    'psoas major': ['L1-L3 branches', 'Lumbar arteries'],
    'tensor fasciae latae': ['Superior gluteal nerve (L4, L5, S1)', 'Lateral circumflex femoral artery'],
    'adductor longus': ['Obturator nerve (L2-L4)', 'Profunda femoris artery'],
    'gracilis': ['Obturator nerve (L2, L3)', 'Profunda femoris artery'],
    'pectineus': ['Femoral nerve (L2, L3)', 'Medial circumflex femoral artery'],
    'semimembranosus': ['Tibial division of sciatic nerve (L5-S2)', 'Perforating branches of profunda femoris'],
    'tibialis posterior': ['Tibial nerve (L4, L5)', 'Posterior tibial artery'],
    'flexor hallucis longus': ['Tibial nerve (S1, S2)', 'Fibular artery'],
    'extensor hallucis longus': ['Deep fibular nerve (L5, S1)', 'Anterior tibial artery'],
    'extensor digitorum longus': ['Deep fibular nerve (L5, S1)', 'Anterior tibial artery'],
    'piriformis': ['Nerve to piriformis (S1, S2)', 'Superior gluteal artery'],
    'obturator externus': ['Obturator nerve (L3, L4)', 'Obturator artery'],
    'orbicularis oculi': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'orbicularis oris': ['Facial nerve (CN VII)', 'Superior and inferior labial arteries'],
    'buccinator': ['Facial nerve (CN VII)', 'Buccal artery'],
    'mylohyoid': ['Mylohyoid nerve from V3', 'Submental artery'],
    'genioglossus': ['Hypoglossal nerve (CN XII)', 'Lingual artery'],
    'thenar muscles': ['Recurrent branch of median nerve (C8, T1)', 'Princeps pollicis artery']
  };
  function norm(s) { return String(s || '').toLowerCase().replace(/^(left|right)\s+/, '').replace(/\s+(left|right)$/, '').trim(); }
  function supplyFor(en) {
    var n = norm(en);
    for (var k in SUPPLY) if (n.indexOf(k) >= 0) return { nerve: SUPPLY[k][0], artery: SUPPLY[k][1], key: k };
    return null;
  }
  function rootName(en) {
    return norm(en).replace(/\b(branch|branches|ramus|artery|vein|nerve|muscle|of|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function traceBranches(parts, sel) {
    var p = parts[sel]; if (!p) return [];
    var root = rootName(p.en || p.name); if (!root) return [];
    var words = root.split(' ').filter(function (w) { return w.length > 3; });
    return parts.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) {
      if (o.i === sel) return false;
      var n = norm(o.x.en || o.x.name);
      var chain = (o.x.chain || []).map(function (c) { return norm(c.en || c); }).join(' ');
      return n.indexOf(root) >= 0 || chain.indexOf(root) >= 0 ||
        (words.length >= 2 && words.every(function (w) { return n.indexOf(w) >= 0; }));
    }).slice(0, 60);
  }
  function boneLandmarks(parts, sel) {
    var p = parts[sel]; if (!p) return [];
    var base = norm(p.en || p.name).replace(/\b(bone|of|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
    return parts.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) {
      if (o.i === sel) return false;
      var n = norm(o.x.en || o.x.name);
      return (base && n.indexOf(base) >= 0) || (p.concept && o.x.concept === p.concept);
    }).slice(0, 60);
  }
  window.ApexAnatomyComplete = { SUPPLY: SUPPLY, supplyFor: supplyFor, traceBranches: traceBranches, boneLandmarks: boneLandmarks, rootName: rootName };
  if (typeof document === 'undefined') return;

  var mounted = null;
  function el(tag, cls, text) { var d = document.createElement(tag); if (cls) d.className = cls; if (text != null) d.textContent = text; return d; }
  function btn(text, fn) { var b = el('button', null, text); b.type = 'button'; b.style.minHeight = '44px'; b.onclick = fn; return b; }

  function mount() {
    var group = document.querySelector('.an-tools-group[data-tools-group="view"] .an-tools-body');
    if (!group || group.querySelector('.an-complete')) return;
    var box = el('div', 'an-complete');
    box.style.cssText = 'flex-basis:100%;display:grid;gap:6px;padding:6px 0';
    var out = el('div', 'small'); out.setAttribute('aria-live', 'polite');
    var row = el('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    function A() { return window.__anatomy; }
    function list(items, empty) {
      out.textContent = '';
      if (!items.length) { out.textContent = empty; return; }
      items.forEach(function (o) {
        var b = btn((o.x.en || o.x.name), function () { if (A()) { A().choose(o.i, true); } });
        b.style.minHeight = '36px'; out.appendChild(b);
      });
    }
    row.append(
      btn('🌿 تتبّع الفروع', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عصبًا أو وعاءً أولًا بالضغط عليه.'; return; }
        var items = traceBranches(a.parts, a.sel);
        out.textContent = items.length ? ('فروع/أجزاء مرتبطة بـ ' + (a.parts[a.sel].en || '') + ' (' + items.length + '): ') : '';
        list(items, 'لا فروع موثقة في بيانات النموذج لهذا الجزء — لا اختراع.');
      }),
      btn('🩸 الإمداد العصبي والدموي', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عضلة أولًا.'; return; }
        var s = supplyFor(a.parts[a.sel].en || a.parts[a.sel].name);
        out.textContent = s ? ('العصب: ' + s.nerve + ' · الشريان: ' + s.artery + ' (حقائق قياسية بصياغة APEX)')
          : 'الإمداد غير موثق هنا لهذه العضلة بعد — لا نخترع.';
      }),
      btn('📍 علامات العظمة', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عظمة أولًا.'; return; }
        list(boneLandmarks(a.parts, a.sel), 'لا أجزاء مسماة مرتبطة في بيانات النموذج.');
      }),
      btn('✂️ مقاطع جاهزة', function () {
        var a = A(); if (!a) return;
        out.textContent = '';
        [['مستعرض وسط', 1, 0.5], ['مستعرض علوي', 1, 0.75], ['سهمي وسط', 0, 0.5], ['إكليلي وسط', 2, 0.5], ['إيقاف المقطع', -1, 0.5]].forEach(function (s) {
          out.appendChild(btn(s[0], function () { a.setClip(s[1] >= 0, s[2], Math.max(0, s[1])); }));
        });
        var sl = el('input'); sl.type = 'range'; sl.min = '0'; sl.max = '100'; sl.value = '50';
        sl.setAttribute('aria-label', 'مستوى المقطع');
        sl.oninput = function () { var c = a.clip; a.setClip(true, sl.value / 100, c.clipAxis); };
        out.appendChild(sl); out.appendChild(btn('قلب جهة المقطع', function(){ var c=a.clip; a.setClip(true, 1-c.clipFrac, c.clipAxis); }));
      }),
      btn('🧠 دماغ ومستويات', function () {
        var a = A(); if (!a) return;
        a.openSystem('sensory');
        out.textContent = 'فتحت الحواس/الدماغ. مستويات محورية مشتقة من النموذج (ليست MRI حقيقيًا): ';
        [0.85, 0.7, 0.55, 0.4].forEach(function (f, i) {
          out.appendChild(btn('مستوى ' + (i + 1), function () { setTimeout(function () { if (A()) A().setClip(true, f, 1); }, 600); }));
        });
      }),
      btn('🩻 أشعة مشتقة + صورتك', function () {
        var a = A(); if (!a) return;
        out.textContent = 'وضع أشعة مشتق من المجسم (ليس صورة مريض): عظام فاتحة والباقي معتم. ';
        out.appendChild(btn('تشغيل/إيقاف', function () {
          var on = box.dataset.xray !== '1'; box.dataset.xray = on ? '1' : '0';
          if (on) { window.__apexPrevColor = window.ApexStudioColor;
            window.ApexStudioColor = function (p) {
              var s = String(p.en || p.name || '').toLowerCase();
              var bone = /bone|humerus|femur|tibia|fibula|radius|ulna|rib|vertebra|skull|pelvis|scapula|clavicle|patella|carpal|metacarpal|tarsal|metatarsal|phalan/.test(s);
              return bone ? [0.95, 0.95, 0.92] : [0.18, 0.18, 0.2];
            };
            a.setColorMode('xray-derived');
          } else if (window.__apexPrevColor) { window.ApexStudioColor = window.__apexPrevColor; a.setColorMode('real'); }
        }));
        var file = el('input'); file.type = 'file'; file.accept = 'image/*';
        file.setAttribute('aria-label', 'صورة أشعة أو CT أو MRI من جهازك للمقارنة محليًا');
        var img = el('img'); img.alt = 'صورتك للمقارنة'; img.style.cssText = 'max-width:100%;display:none;border-radius:8px';
        file.onchange = function () {
          var f = file.files && file.files[0]; if (!f) return;
          img.src = URL.createObjectURL(f); img.style.display = 'block';
          out.appendChild(img);
        };
        var inv = btn('عكس الصورة', function () { img.style.filter = img.style.filter ? '' : 'invert(1) contrast(1.15)'; });
        out.append(file, inv);
      })
    );
    box.append(row, out);
    group.appendChild(box);
    mounted = box;
  }
  setInterval(mount, 1200);
  mount();
})();
