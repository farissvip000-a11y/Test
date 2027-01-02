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
    'thenar muscles': ['Recurrent branch of median nerve (C8, T1)', 'Princeps pollicis artery'],
    'abductor pollicis brevis': ['Recurrent branch of median nerve (C8, T1)', 'Princeps pollicis artery'],
    'flexor pollicis brevis': ['Recurrent branch of median nerve (C8, T1)', 'Princeps pollicis artery'],
    'opponens pollicis': ['Recurrent branch of median nerve (C8, T1)', 'Princeps pollicis artery'],
    'adductor pollicis': ['Deep branch of ulnar nerve (C8, T1)', 'Princeps pollicis artery'],
    'abductor digiti minimi': ['Deep branch of ulnar nerve (C8, T1)', 'Ulnar artery branches'],
    'flexor digiti minimi': ['Deep branch of ulnar nerve (C8, T1)', 'Ulnar artery branches'],
    'opponens digiti minimi': ['Deep branch of ulnar nerve (C8, T1)', 'Ulnar artery branches'],
    'palmaris brevis': ['Superficial branch of ulnar nerve (C8, T1)', 'Ulnar artery branches'],
    'interossei': ['Deep branch of ulnar nerve (C8, T1)', 'Palmar metacarpal arteries'],
    'lumbrical': ['Median nerve (lateral) and deep ulnar branch (medial), C8-T1', 'Palmar metacarpal arteries'],
    'palmaris longus': ['Median nerve (C7, C8)', 'Ulnar artery branches'],
    'pronator quadratus': ['Anterior interosseous nerve (C8, T1)', 'Anterior interosseous artery'],
    'flexor digitorum profundus': ['Anterior interosseous (lateral) and ulnar (medial), C8-T1', 'Anterior interosseous and ulnar arteries'],
    'extensor carpi radialis brevis': ['Deep branch of radial nerve (C7, C8)', 'Radial artery branches'],
    'extensor digiti minimi': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'extensor indicis': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'abductor pollicis longus': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'extensor pollicis brevis': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'extensor pollicis longus': ['Posterior interosseous nerve (C7, C8)', 'Posterior interosseous artery'],
    'anconeus': ['Radial nerve (C7, C8, T1)', 'Recurrent interosseous artery'],
    'teres minor': ['Axillary nerve (C5, C6)', 'Posterior circumflex humeral artery'],
    'levator scapulae': ['Dorsal scapular nerve (C5) + C3, C4', 'Transverse cervical artery'],
    'rhomboid minor': ['Dorsal scapular nerve (C4, C5)', 'Dorsal scapular artery'],
    'pectoralis minor': ['Medial pectoral nerve (C8, T1)', 'Thoracoacromial artery branches'],
    'subclavius': ['Nerve to subclavius (C5, C6)', 'Clavicular branch of thoracoacromial artery'],
    'erector spinae': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'multifidus': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'splenius': ['Posterior rami of cervical nerves', 'Occipital artery branches'],
    'semispinalis': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'longus colli': ['C2-C6 branches', 'Ascending cervical artery'],
    'scalenus anterior': ['C4-C6 branches', 'Ascending cervical artery'],
    'scalenus medius': ['C3-C8 branches', 'Ascending cervical artery'],
    'digastric': ['Mylohyoid nerve (anterior belly) and facial nerve (posterior belly)', 'Occipital artery branches'],
    'stylohyoid': ['Facial nerve (CN VII)', 'Occipital artery branches'],
    'geniohyoid': ['C1 via hypoglossal nerve', 'Lingual artery branches'],
    'thyrohyoid': ['C1 via hypoglossal nerve', 'Superior thyroid artery'],
    'sternohyoid': ['Ansa cervicalis (C1-C3)', 'Superior thyroid artery'],
    'sternothyroid': ['Ansa cervicalis (C1-C3)', 'Superior thyroid artery'],
    'omohyoid': ['Ansa cervicalis (C1-C3)', 'Superior thyroid artery'],
    'medial pterygoid': ['Mandibular nerve V3', 'Maxillary artery branches'],
    'lateral pterygoid': ['Mandibular nerve V3', 'Maxillary artery branches'],
    'frontalis': ['Facial nerve (CN VII)', 'Supraorbital and supratrochlear arteries'],
    'occipitalis': ['Facial nerve (CN VII)', 'Occipital artery'],
    'zygomaticus': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'levator labii': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'depressor': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'mentalis': ['Facial nerve (CN VII)', 'Inferior labial artery'],
    'platysma': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'hyoglossus': ['Hypoglossal nerve (CN XII)', 'Lingual artery'],
    'styloglossus': ['Hypoglossal nerve (CN XII)', 'Lingual artery'],
    'palatoglossus': ['Vagus nerve via pharyngeal plexus (CN X)', 'Ascending palatine artery'],
    'gluteus minimus': ['Superior gluteal nerve (L4, L5, S1)', 'Superior gluteal artery'],
    'gemellus': ['Nerve to obturator internus / quadratus femoris (L5-S2)', 'Inferior gluteal artery'],
    'obturator internus': ['Nerve to obturator internus (L5, S1, S2)', 'Internal pudendal artery'],
    'quadratus femoris': ['Nerve to quadratus femoris (L4, L5, S1)', 'Inferior gluteal artery'],
    'adductor brevis': ['Obturator nerve (L2-L4)', 'Profunda femoris artery'],
    'vastus intermedius': ['Femoral nerve (L2-L4)', 'Lateral circumflex femoral artery'],
    'articularis genus': ['Femoral nerve (L2-L4)', 'Lateral circumflex femoral artery'],
    'popliteus': ['Tibial nerve (L4, L5, S1)', 'Popliteal artery branches'],
    'plantaris': ['Tibial nerve (S1, S2)', 'Popliteal artery branches'],
    'flexor digitorum longus': ['Tibial nerve (L5, S1, S2)', 'Posterior tibial artery'],
    'fibularis brevis': ['Superficial fibular nerve (L5, S1, S2)', 'Fibular artery'],
    'fibularis tertius': ['Deep fibular nerve (L5, S1)', 'Anterior tibial artery'],
    'extensor digitorum brevis': ['Deep fibular nerve (L5, S1)', 'Dorsalis pedis artery'],
    'abductor hallucis': ['Medial plantar nerve (S1, S2)', 'Medial plantar artery'],
    'flexor digitorum brevis': ['Medial plantar nerve (S1, S2)', 'Medial plantar artery'],
    'abductor digiti minimi of foot': ['Lateral plantar nerve (S1, S2)', 'Lateral plantar artery'],
    'quadratus plantae': ['Lateral plantar nerve (S1, S2)', 'Lateral plantar artery'],
    'adductor hallucis': ['Deep branch of lateral plantar nerve (S2, S3)', 'Lateral plantar artery'],
    'intercostal': ['Intercostal nerves (T1-T11)', 'Intercostal arteries'],
    'levator ani': ['Nerve to levator ani (S3, S4)', 'Inferior gluteal and internal pudendal arteries'],
    'coccygeus': ['S4, S5 branches', 'Inferior gluteal artery'],
    'sphincter ani externus': ['Inferior rectal nerve (S2-S4)', 'Inferior rectal artery'],
    'bulbospongiosus': ['Perineal branch of pudendal nerve (S2-S4)', 'Perineal artery'],
    'ischiocavernosus': ['Perineal branch of pudendal nerve (S2-S4)', 'Perineal artery'],
    'superior rectus': ['Oculomotor nerve (CN III)', 'Ophthalmic artery branches'],
    'inferior rectus': ['Oculomotor nerve (CN III)', 'Ophthalmic artery branches'],
    'medial rectus': ['Oculomotor nerve (CN III)', 'Ophthalmic artery branches'],
    'lateral rectus': ['Abducens nerve (CN VI)', 'Ophthalmic artery branches'],
    'superior oblique': ['Trochlear nerve (CN IV)', 'Ophthalmic artery branches'],
    'inferior oblique': ['Oculomotor nerve (CN III)', 'Ophthalmic artery branches'],
    'levator palpebrae': ['Oculomotor nerve (CN III)', 'Ophthalmic artery branches'],
    'transversus thoracis': ['Intercostal nerves (T2-T6)', 'Internal thoracic artery branches'],
    'serratus posterior': ['Intercostal nerves', 'Intercostal arteries'],
    'scalenus posterior': ['C6-C8 branches', 'Ascending cervical artery'],
    'longus capitis': ['C1-C3 branches', 'Ascending cervical artery'],
    'rectus capitis anterior': ['C1, C2 branches', 'Ascending cervical artery'],
    'rectus capitis lateralis': ['C1, C2 branches', 'Ascending cervical artery'],
    'rectus capitis posterior': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches'],
    'obliquus capitis': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches'],
    'iliocostalis': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'longissimus': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'spinalis': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'rotator': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'interspinal': ['Posterior rami of spinal nerves', 'Segmental arteries'],
    'intertransversari': ['Posterior and anterior rami of spinal nerves', 'Segmental arteries'],
    'levatores costarum': ['Posterior rami of spinal nerves', 'Intercostal arteries'],
    'levatores breves costarum': ['Posterior rami of spinal nerves', 'Intercostal arteries'],
    'levatores longi costarum': ['Posterior rami of spinal nerves', 'Intercostal arteries'],
    'puborectalis': ['Nerve to levator ani (S3, S4)', 'Inferior gluteal and internal pudendal arteries'],
    'pubo-analis': ['Nerve to levator ani (S3, S4)', 'Inferior gluteal and internal pudendal arteries'],
    'plantar interosseous of foot': ['Lateral plantar nerve (S2, S3)', 'Plantar metatarsal arteries'],
    'quadriceps femoris': ['Femoral nerve (L2-L4)', 'Lateral circumflex femoral artery'],
    'ary-epiglottic': ['Recurrent laryngeal nerve (CN X)', 'Superior thyroid artery branches'],
    'thyro-arytenoid': ['Recurrent laryngeal nerve (CN X)', 'Superior thyroid artery branches'],
    'crico-arytenoid': ['Recurrent laryngeal nerve (CN X)', 'Superior thyroid artery branches'],
    'arytenoid': ['Recurrent laryngeal nerve (CN X)', 'Superior thyroid artery branches'],
    'cricothyroid': ['External branch of superior laryngeal nerve (CN X)', 'Superior thyroid artery branches'],
    'bucinator': ['Facial nerve (CN VII)', 'Buccal artery'],
    'corrugator supercilii': ['Facial nerve (CN VII)', 'Supraorbital artery'],
    'external abdominal oblique': ['Thoracoabdominal nerves (T7-T12)', 'Lower intercostal arteries'],
    'internal abdominal oblique': ['Thoracoabdominal nerves (T7-T12)', 'Lower intercostal arteries'],
    'external anal sphincter': ['Inferior rectal nerve (S2-S4)', 'Inferior rectal artery'],
    'temporoparietalis': ['Facial nerve (CN VII)', 'Superficial temporal artery'],
    'levator anguli oris': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'levator nasolabialis': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'nasalis': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'procerus': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'risorius': ['Facial nerve (CN VII)', 'Facial artery branches'],
    'palatopharyngeus': ['Vagus nerve via pharyngeal plexus (CN X)', 'Ascending palatine artery'],
    'stylopharyngeus': ['Glossopharyngeal nerve (CN IX)', 'Ascending pharyngeal artery'],
    'pharyngeal constrictor': ['Vagus nerve via pharyngeal plexus (CN X)', 'Ascending pharyngeal artery'],
    'pyramidalis': ['T12 branch', 'Inferior epigastric artery'],
    'obliquus inferior capitis': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches'],
    'obliquus superior capitis': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches'],
    'rectus anterior capitis': ['C1, C2 branches', 'Ascending cervical artery'],
    'rectus lateralis capitis': ['C1, C2 branches', 'Ascending cervical artery'],
    'rectus posterior major capitis': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches'],
    'rectus posterior minor capitis': ['Suboccipital nerve (posterior ramus C1)', 'Vertebral artery branches']
  };
  function norm(s) { return String(s || '').toLowerCase().replace(/^(left|right)\s+/, '').replace(/\s+(left|right)$/, '').trim(); }
  var RULES = [
    [/flexor|pronator|palmaris/, 'Median nerve group (forearm flexor compartment rule)', 'Ulnar/radial artery branches'],
    [/extensor|abductor pollicis longus|supinator|brachioradialis/, 'Radial / posterior interosseous nerve (extensor compartment rule)', 'Posterior interosseous artery'],
    [/adductor|gracilis|obturator/, 'Obturator nerve (medial thigh compartment rule)', 'Profunda femoris artery'],
    [/vastus|rectus femoris|sartorius|pectineus|iliacus/, 'Femoral nerve (anterior thigh compartment rule)', 'Femoral artery branches'],
    [/biceps femoris|semitendinosus|semimembranosus/, 'Sciatic nerve divisions (posterior thigh compartment rule)', 'Perforating branches of profunda femoris'],
    [/tibialis anterior|extensor.*(hallucis|digitorum)|fibularis tertius/, 'Deep fibular nerve (anterior leg compartment rule)', 'Anterior tibial artery'],
    [/fibularis (longus|brevis)/, 'Superficial fibular nerve (lateral leg compartment rule)', 'Fibular artery'],
    [/gastrocnemius|soleus|tibialis posterior|flexor (hallucis|digitorum) longus|popliteus|plantaris/, 'Tibial nerve (posterior leg compartment rule)', 'Posterior tibial artery']
  ];
  function supplyFor(en) {
    var n = norm(en);
    var best = null;
    for (var k in SUPPLY) if (n.indexOf(k) >= 0 && (!best || k.length > best.key.length)) best = { nerve: SUPPLY[k][0], artery: SUPPLY[k][1], key: k, source: 'documented' };
    if (best) return best;
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(n)) return { nerve: RULES[i][1], artery: RULES[i][2], key: 'compartment-rule', source: 'compartment rule' };
    return null;
  }
  function landmarkKind(en) {
    var n = norm(en);
    if (/head|capitulum|trochlea|condyle|malleolus/.test(n)) return 'articular end';
    if (/tubercle|tuberosity|trochanter|crest|line|spine|process|epicondyle|ridge/.test(n)) return 'attachment landmark';
    if (/fossa|groove|sulcus|notch|foramen|canal|meatus/.test(n)) return 'depression / passage';
    if (/neck|shaft|body|angle|border|surface|margin/.test(n)) return 'shaft / surface';
    return 'named part';
  }
  function rootName(en) {
    return norm(en).replace(/\b(branch|branches|ramus|artery|vein|nerve|muscle|of|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function traceBranches(parts, sel) {
    var p = parts[sel]; if (!p) return [];
    var root = rootName(p.en || p.name); if (!root) return [];
    var words = root.split(' ').filter(function (w) { return w.length > 3; });
    var selSide = sideOf(p);
    return parts.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) {
      if (o.i === sel) return false;
      var os = sideOf(o.x); if (selSide && os && os !== selSide) return false;
      var n = norm(o.x.en || o.x.name);
      var chain = (o.x.chain || []).map(function (c) { return norm(c.en || c); }).join(' ');
      return n.indexOf(root) >= 0 || chain.indexOf(root) >= 0 ||
        (words.length >= 2 && words.every(function (w) { return n.indexOf(w) >= 0; }));
    }).slice(0, 120);
  }
  function boneLandmarks(parts, sel) {
    var p = parts[sel]; if (!p) return [];
    var base = norm(p.en || p.name).replace(/\b(bone|of|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
    var selSide = sideOf(p);
    return parts.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) {
      if (o.i === sel) return false;
      var os = sideOf(o.x); if (selSide && os && os !== selSide) return false;
      var n = norm(o.x.en || o.x.name);
      return (base && n.indexOf(base) >= 0) || (p.concept && o.x.concept === p.concept);
    }).slice(0, 60);
  }

  function sideOf(part) {
    var raw = String((part && (part.side || part.en || part.name)) || '').toLowerCase();
    if (/\bleft\b|يسار/.test(raw)) return 'left';
    if (/\bright\b|يمين/.test(raw)) return 'right';
    return '';
  }
  var LESIONS = [
    [/axillary/, 'ضعف إبعاد الكتف وخدر منطقة الشارة العسكرية فوق الدالية'],
    [/musculocutaneous/, 'ضعف ثني المرفق واستلقاء الساعد وخدر الساعد الوحشي'],
    [/radial|posterior interosseous/, 'سقوط الرسغ وضعف بسط الأصابع'],
    [/median|anterior interosseous/, 'ضعف مقابلة الإبهام وعلامة اليد القردية عند الإصابة العالية'],
    [/ulnar/, 'يد مخلبية وضعف تبعيد/تقريب الأصابع'],
    [/long thoracic/, 'جناح لوح الكتف عند دفع الحائط'],
    [/accessory/, 'ضعف رفع الكتف وتدوير الرأس للجهة المقابلة'],
    [/femoral/, 'ضعف بسط الركبة وفقد منعكس الرضفة'],
    [/obturator/, 'ضعف تقريب الفخذ'],
    [/superior gluteal/, 'مشية ترندلنبرغ لضعف مبعدات الورك'],
    [/inferior gluteal/, 'ضعف بسط الورك وصعوبة صعود الدرج'],
    [/sciatic|tibial division/, 'ضعف ثني الركبة وحركات القدم بحسب مستوى الإصابة'],
    [/common fibular|deep fibular/, 'سقوط القدم وضعف الانثناء الظهري'],
    [/superficial fibular/, 'ضعف قلب القدم للخارج'],
    [/tibial nerve|medial plantar|lateral plantar/, 'ضعف الانثناء الأخمصي وعضلات باطن القدم'],
    [/phrenic/, 'شلل نصف الحجاب الحاجز وارتفاعه في الأشعة'],
    [/facial/, 'ضعف عضلات تعبير الوجه في نفس الجهة'],
    [/hypoglossal/, 'انحراف اللسان لجهة الإصابة عند إخراجه'],
    [/oculomotor/, 'تدلي الجفن واتساع الحدقة والعين لأسفل وللخارج'],
    [/trochlear/, 'ازدواج رؤية عمودي يزداد عند النظر لأسفل وللداخل'],
    [/abducens/, 'عدم القدرة على تبعيد العين وحول إنسي']
  ];
  function lesionFor(nerve) {
    var n = String(nerve || '').toLowerCase();
    for (var i = 0; i < LESIONS.length; i++) if (LESIONS[i][0].test(n)) return LESIONS[i][1];
    return '';
  }
  function attachmentsFor(name, oi) {
    var key = norm(name).replace(/\b(left|right|bone)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!key || !oi) return [];
    var out = [];
    Object.keys(oi).forEach(function (muscle) {
      var e = oi[muscle] || {};
      var text = norm((e.origin || e.o || '') + ' ' + (e.insertion || e.i || ''));
      if (text.indexOf(key) >= 0) out.push(muscle);
    });
    return out.slice(0, 40);
  }
  var SECTION_GUIDE = {
    'sternal angle': 'زاوية القص: الضلع الثاني، تشعب الرغامى، وقوس الأبهر تقريبًا',
    'transpyloric': 'بواب المعدة، عنق البنكرياس، نقير الكليتين، ونهاية الحبل الشوكي تقريبًا',
    'subcostal': 'الضلع العاشر والقطنية الثالثة تقريبًا',
    'umbilical': 'السرّة والقطنية الثالثة/الرابعة وتشعب الأبهر قريبًا منها',
    'transtubercular': 'حدبتا العرف الحرقفي والعجزية الثانية تقريبًا'
  };
  var BRAIN_TARGETS = ['Corpus callosum','Thalamus','Hypothalamus','Cerebellum','Midbrain','Pons','Medulla','Lateral ventricle','Third ventricle','Fourth ventricle','Caudate nucleus','Putamen','Globus pallidus','Hippocampus','Amygdala','Internal capsule','Insula','Cingulate cortex','Optic chiasm','Circle of Willis','Cerebral cortex'];
  /* Round5: ordered branch tree (depth from documented chain), clinical
     tests + reflexes tied to the supplying nerve, major articulations,
     diaphragm-opening levels, systematic radiology reading checklist.
     Standard textbook facts in APEX wording; unknown stays unstated. */
  function traceTree(parts, sel) {
    var items = traceBranches(parts, sel).map(function (o) {
      var depth = (o.x.chain || []).length;
      return { x: o.x, i: o.i, depth: depth };
    });
    items.sort(function (a, b) { return a.depth - b.depth || String(a.x.en || '').localeCompare(String(b.x.en || '')); });
    var p = parts[sel] || {};
    var ancestors = (p.chain || []).map(function (c) { return c.en || c; });
    var byDepth = {};
    items.forEach(function (o) { byDepth[o.depth] = (byDepth[o.depth] || 0) + 1; });
    return { items: items, ancestors: ancestors, byDepth: byDepth, total: items.length };
  }
  var CLINICAL_TESTS = [
    [/median|anterior interosseous/, 'فحص: مقابلة الإبهام، علامة OK، Phalen وTinel عند الرسغ'],
    [/ulnar/, 'فحص: Froment، تبعيد/تقريب الأصابع ضد مقاومة، Wartenberg'],
    [/radial|posterior interosseous/, 'فحص: بسط الرسغ والأصابع ضد مقاومة'],
    [/axillary/, 'فحص: إبعاد الكتف ضد مقاومة وإحساس منطقة الشارة'],
    [/musculocutaneous/, 'فحص: ثني المرفق واستلقاء الساعد ضد مقاومة'],
    [/long thoracic/, 'فحص: دفع الحائط لملاحظة جناح لوح الكتف'],
    [/accessory/, 'فحص: رفع الكتفين وتدوير الرأس ضد مقاومة'],
    [/femoral/, 'فحص: بسط الركبة ومنعكس الرضفة'],
    [/obturator/, 'فحص: تقريب الفخذ ضد مقاومة'],
    [/superior gluteal/, 'فحص: الوقوف على رجل واحدة (Trendelenburg)'],
    [/common fibular|deep fibular/, 'فحص: الانثناء الظهري للقدم ومشية سقوط القدم'],
    [/tibial nerve|medial plantar|lateral plantar/, 'فحص: الانثناء الأخمصي والوقوف على أطراف الأصابع'],
    [/phrenic/, 'فحص: حركة الحجاب الحاجز بالموجات أو التنظير عند الشك'],
    [/facial/, 'فحص: رفع الحاجبين وإغلاق العينين وإظهار الأسنان'],
    [/hypoglossal/, 'فحص: إخراج اللسان وملاحظة الانحراف'],
    [/oculomotor|trochlear|abducens/, 'فحص: حركات العين في الاتجاهات الستة وحجم الحدقة']
  ];
  function clinicalTestFor(nerve) {
    var n = String(nerve || '').toLowerCase();
    for (var i = 0; i < CLINICAL_TESTS.length; i++) if (CLINICAL_TESTS[i][0].test(n)) return CLINICAL_TESTS[i][1];
    return '';
  }
  var REFLEXES = [
    ['Biceps reflex', 'C5, C6', 'Musculocutaneous nerve'],
    ['Brachioradialis reflex', 'C6', 'Radial nerve'],
    ['Triceps reflex', 'C7, C8', 'Radial nerve'],
    ['Knee (patellar) reflex', 'L3, L4', 'Femoral nerve'],
    ['Ankle (Achilles) reflex', 'S1, S2', 'Tibial nerve'],
    ['Plantar response', 'L5, S1', 'Tibial nerve']
  ];
  var ARTICULATIONS = {
    'humerus': 'الكتف مع لوح الكتف، والمرفق مع الزند والكعبرة',
    'scapula': 'الكتف مع العضد، والأخرمي الترقوي مع الترقوة',
    'clavicle': 'القصي الترقوي مع القص، والأخرمي الترقوي مع لوح الكتف',
    'radius': 'المرفق والكعبرة الزندية القريبة/البعيدة والرسغ',
    'ulna': 'المرفق والكعبرة الزندية القريبة/البعيدة',
    'femur': 'الورك مع الحوض، والركبة مع الظنبوب والرضفة',
    'tibia': 'الركبة مع الفخذ، والكاحل مع القعب، والشظية',
    'fibula': 'الظنبوب قريبًا وبعيدًا، ويساهم في الكاحل',
    'pelvis': 'الورك مع الفخذ، والعجزي الحرقفي مع العجز',
    'hip bone': 'الورك مع الفخذ، والعجزي الحرقفي مع العجز',
    'sacrum': 'العجزي الحرقفي مع الحوض، والقطنية الخامسة، والعصعص',
    'sternum': 'الترقوة والغضاريف الضلعية',
    'rib': 'الفقرات الصدرية والغضروف الضلعي',
    'vertebra': 'الأقراص بين الفقرات والمفاصل الوجيهية والأضلاع في الصدر',
    'skull': 'الفقرة العنقية الأولى (الأطلس) عند اللقمتين القذاليتين',
    'patella': 'الركبة مع الفخذ',
    'talus': 'الكاحل مع الظنبوب والشظية، وتحت القعب مع العقب',
    'calcaneus': 'تحت القعب مع القعب، والعقبي النردي'
  };
  function articulationFor(en) {
    var n = norm(en);
    var best = '';
    for (var k in ARTICULATIONS) if (n.indexOf(k) >= 0 && k.length > best.length) best = k;
    return best ? ARTICULATIONS[best] : '';
  }
  var DIAPHRAGM_LEVELS = {
    'T8': 'T8: الوريد الأجوف السفلي يمر في الحجاب الحاجز',
    'T10': 'T10: المريء يمر في الحجاب الحاجز',
    'T12': 'T12: الأبهر يمر خلف الحجاب الحاجز'
  };
  var RADIOLOGY_CHECKLIST = [
    'ABCDE لصورة الصدر: مجرى الهواء والقصبة، التنفس وحقول الرئة، القلب وحجمه، الحجاب الحاجز والزوايا، كل شيء آخر (عظام وأنابيب)',
    'للعظام: محاذاة، قشرة عظمية متصلة، مفصل فوق وتحت الإصابة، أنسجة رخوة، مقارنة بالجهة الأخرى عند الشك',
    'للمقاطع: حدّد المستوى والجهة أولًا، ثم تتبّع كل عضو من الأعلى للأسفل ولا تقفز للتشخيص'
  ];
  window.ApexAnatomyComplete = { SUPPLY: SUPPLY, supplyFor: supplyFor, traceBranches: traceBranches, traceTree: traceTree, boneLandmarks: boneLandmarks, rootName: rootName, landmarkKind: landmarkKind, sideOf: sideOf, lesionFor: lesionFor, clinicalTestFor: clinicalTestFor, REFLEXES: REFLEXES, articulationFor: articulationFor, ARTICULATIONS: ARTICULATIONS, DIAPHRAGM_LEVELS: DIAPHRAGM_LEVELS, RADIOLOGY_CHECKLIST: RADIOLOGY_CHECKLIST, attachmentsFor: attachmentsFor, SECTION_GUIDE: SECTION_GUIDE, BRAIN_TARGETS: BRAIN_TARGETS };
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
    function hl(items, includeSel) { var a=A(); if(!a||!a.setHighlight) return 0; var idx=items.map(function(o){return o.i;}); if(includeSel&&a.sel>=0) idx.push(a.sel); return a.setHighlight(idx); }
    function list(items, empty) {
      if (!items.length) { if (empty) out.textContent = empty; return; }
      var wrap = el('div'); wrap.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-top:4px';
      items.forEach(function (o) {
        var b = btn((o.x.en || o.x.name) + ' · ' + landmarkKind(o.x.en || o.x.name), function () { if (A()) { A().choose(o.i, true); } });
        b.style.minHeight = '36px'; wrap.appendChild(b);
      });
      out.appendChild(wrap);
    }
    row.append(
      btn('✕ مسح الإبراز', function(){ var a=A(); if(a&&a.setHighlight) a.setHighlight([]); out.textContent='اتمسح الإبراز.'; }),
      btn('🌿 تتبّع الفروع', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عصبًا أو وعاءً أولًا بالضغط عليه.'; return; }
        var tree = traceTree(a.parts, a.sel);
        var items = tree.items;
        var chain = tree.ancestors.join(' ← ');
        hl(items, true);
        var depthTxt = Object.keys(tree.byDepth).sort().map(function(d){return 'عمق ' + d + ': ' + tree.byDepth[d];}).join('، ');
        out.textContent = items.length ? ('أبرزت على المجسم: ' + (a.parts[a.sel].en || '') + ' + ' + items.length + ' فرعًا مرتبًا بالعمق (' + depthTxt + '). ' + (chain ? 'الأسلاف: ' + chain + '. ' : '')) : '';
        list(items, 'لا فروع موثقة في بيانات النموذج لهذا الجزء — لا اختراع.');
      }),
      btn('🩸 الإمداد العصبي والدموي', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عضلة أولًا.'; return; }
        var s = supplyFor(a.parts[a.sel].en || a.parts[a.sel].name);
        if (!s) { out.textContent = 'الإمداد غير موثق هنا لهذه العضلة بعد — لا نخترع.'; return; }
        var keys = (s.nerve + ' ' + s.artery).toLowerCase().replace(/\(.*?\)/g,'').split(/[^a-z]+/).filter(function(w){return w.length>4 && ['nerve','artery','branch','branches','division','group'].indexOf(w)<0;});
        var hits = a.parts.map(function(x,i){return {x:x,i:i};}).filter(function(o){ var n=(o.x.en||'').toLowerCase(); return keys.some(function(w){return n.indexOf(w)>=0;}) && /nerve|artery|plexus/.test(n); }).slice(0,40);
        hl(hits, true);
        out.textContent = 'العصب: ' + s.nerve + ' · الشريان: ' + s.artery + (lesionFor(s.nerve) ? ' · إصابة العصب: ' + lesionFor(s.nerve) : '') + (clinicalTestFor(s.nerve) ? ' · ' + clinicalTestFor(s.nerve) : '') + ' (' + (s.source==='documented'?'موثق':'قاعدة حجرة قياسية') + ' بصياغة APEX)' + (hits.length ? ' — أبرزت ' + hits.length + ' عصبًا/وعاءً محمّلًا على المجسم.' : ' — العصب/الشريان غير محمّل في النظام الحالي فلا إبراز.');
        if (hits.length) list(hits, '');
      }),
      btn('🩺 انعكاسات وفحص', function () {
        out.textContent = '';
        out.appendChild(el('div', 'small', 'الانعكاسات الوترية ومستواها وعصبها:'));
        REFLEXES.forEach(function (r) { out.appendChild(el('div', 'small', r[0] + ' · ' + r[1] + ' · ' + r[2])); });
        var a = A();
        if (a && a.sel >= 0) {
          var s = supplyFor(a.parts[a.sel].en || a.parts[a.sel].name);
          if (s && clinicalTestFor(s.nerve)) out.appendChild(el('div', 'small', 'للمختار: ' + clinicalTestFor(s.nerve)));
          if (s && lesionFor(s.nerve)) out.appendChild(el('div', 'small', 'إصابة عصبه: ' + lesionFor(s.nerve)));
        }
      }),
      btn('📍 علامات العظمة', function () {
        var a = A(); if (!a || a.sel < 0) { out.textContent = 'اختر عظمة أولًا.'; return; }
        var lm = boneLandmarks(a.parts, a.sel); hl(lm, true);
        out.textContent = lm.length ? ('أبرزت ' + lm.length + ' علامة/جزءًا مسمى على المجسم: ') : '';
        list(lm, 'لا أجزاء مسماة مرتبطة في بيانات النموذج.');
        var att = attachmentsFor(a.parts[a.sel].en || a.parts[a.sel].name, window.APEX_MUSCLE_OI);
        if (att.length) out.appendChild(el('div', 'small', 'عضلات ترتبط هنا بحسب Origin/Insertion: ' + att.join('، ')));
        var art = articulationFor(a.parts[a.sel].en || a.parts[a.sel].name);
        if (art) out.appendChild(el('div', 'small', 'مفاصلها: ' + art + '.'));
      }),
      btn('✂️ مقاطع جاهزة', function () {
        var a = A(); if (!a) return;
        out.textContent = '';
        [['Transverse · sternal angle (تقريبي)',1,0.78],['Transverse · transpyloric (تقريبي)',1,0.62],['Transverse · subcostal (تقريبي)',1,0.56],['Transverse · umbilical (تقريبي)',1,0.47],['Transverse · transtubercular (تقريبي)',1,0.38],['Sagittal · median',0,0.5],['Sagittal · parasagittal kidney (تقريبي)',0,0.72],['Coronal · mid-axillary (تقريبي)',2,0.5],['Coronal · transpyloric (تقريبي)',2,0.62],['إيقاف المقطع',-1,0.5]].forEach(function (s) {
          out.appendChild(btn(s[0], function () { a.setClip(s[1] >= 0, s[2], Math.max(0, s[1])); var g=Object.keys(SECTION_GUIDE).filter(function(k){return s[0].indexOf(k)>=0;})[0]; if(g) out.appendChild(el('div','small','عند هذا المستوى: '+SECTION_GUIDE[g]+' (دليل تقريبي).')); }));
        });
        var sl = el('input'); sl.type = 'range'; sl.min = '0'; sl.max = '100'; sl.value = '50';
        sl.setAttribute('aria-label', 'مستوى المقطع');
        sl.oninput = function () { var c = a.clip; a.setClip(true, sl.value / 100, c.clipAxis); };
        out.appendChild(sl); out.appendChild(btn('قلب جهة المقطع', function(){ var c=a.clip; a.setClip(true, 1-c.clipFrac, c.clipAxis); }));
        Object.keys(DIAPHRAGM_LEVELS).forEach(function(k){ out.appendChild(el('div','small',DIAPHRAGM_LEVELS[k])); });
      }),
      btn('🧠 دماغ ومستويات', function () {
        var a = A(); if (!a) return;
        a.openSystem('sensory');
        out.textContent = 'فتحت الحواس/الدماغ. مستويات محورية مشتقة من النموذج (ليست MRI حقيقيًا): ';
        [['Centrum semiovale (تقريبي)',0.88],['Corona radiata / insula (تقريبي)',0.76],['Basal ganglia / thalamus (تقريبي)',0.64],['Midbrain (تقريبي)',0.52],['Pons (تقريبي)',0.42],['Medulla (تقريبي)',0.32]].forEach(function (lv) {
          out.appendChild(btn(lv[0], function () { setTimeout(function () { if (A()) A().setClip(true, lv[1], 1); }, 600); }));
        });
        BRAIN_TARGETS.forEach(function (name) {
          out.appendChild(btn(name, function () {
            setTimeout(function () {
              var aa = A(); if (!aa) return;
              var hits = aa.parts.map(function(x,i){return {x:x,i:i};}).filter(function(o){return norm(o.x.en||o.x.name).indexOf(norm(name))>=0;});
              if (!hits.length) { out.appendChild(el('div','small',name+': غير موجود في الحزمة المحملة — لا اختراع.')); return; }
              hl(hits, false); aa.choose(hits[0].i, true);
            }, 700);
          }));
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
        var op = el('input'); op.type='range'; op.min='10'; op.max='100'; op.value='100'; op.setAttribute('aria-label','شفافية صورتك');
        op.oninput=function(){ img.style.opacity=op.value/100; };
        out.append(file, inv, op);
        var con=el('input'); con.type='range'; con.min='50'; con.max='200'; con.value='100'; con.setAttribute('aria-label','تباين صورتك');
        var bri=el('input'); bri.type='range'; bri.min='50'; bri.max='150'; bri.value='100'; bri.setAttribute('aria-label','سطوع صورتك');
        var rot=0;
        function applyImg(){ img.style.filter='contrast('+(con.value/100)+') brightness('+(bri.value/100)+')'; img.style.transform='rotate('+rot+'deg)'; }
        con.oninput=applyImg; bri.oninput=applyImg;
        out.append(con,bri,btn('تدوير صورتك',function(){rot=(rot+90)%360;applyImg();}),btn('تصفير صورة الأشعة',function(){rot=0;con.value='100';bri.value='100';op.value='100';img.style.opacity='1';applyImg();}));
        [['AP أمامي',0],['PA خلفي',Math.PI],['Lateral جانبي',Math.PI/2],['Oblique مائل',Math.PI/4]].forEach(function(v){
          out.appendChild(btn(v[0], function(){ var aa=A(); if(aa&&aa.goto) aa.goto({yaw:v[1],pitch:0.05,dist:aa.fitDist(),t:aa.bounds.c.slice()}); }));
        });
        out.appendChild(btn('قائمة قراءة منهجية', function(){ RADIOLOGY_CHECKLIST.forEach(function(line){ out.appendChild(el('div','small',line)); }); }));
      })
    );
    box.append(row, out);
    group.appendChild(box);
    mounted = box;
  }
  setInterval(function(){ if(!document.hidden) mount(); }, 6000); /* batt */
  mount();
})();
