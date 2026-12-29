/* APEX 27 v10 — Joint motion registry (سجل حركات المفاصل).
   Fariss order 2026-12-29: model every joint movement like the real one.
   HONESTY / SOURCES:
   - ROM caps are AAOS clinical reference values where AAOS publishes them
     (romSource:'AAOS'); where it does not (scapula glide, TMJ, toes, thumb/little-finger opposition,
     rib elevation, coccyx) the value is a declared clinical approximation
     (romSource:'approx') and the card says so — never dressed as AAOS.
   - Muscle actions follow Snell's Clinical Anatomy as reference standard,
     in APEX own wording; agonist/synergist/antagonist lists are the
     standard prime movers, not copied text.
   - Axes/pivots are DERIVED from the model geometry (anatomical position,
     +X right, +Y up, +Z anterior) and labelled derived in the card.
     Hill parameters (fiber/penn/arm) are documented teaching estimates.
   - A muscle whose action is not a joint movement (face, larynx, tongue,
     breathing, sphincters) gets NO fake joint rotation: the resolver
     returns null and the card falls back to belly contraction. */
(function (global) {
  'use strict';
  var R = function (s) { return new RegExp(s, 'i'); };
  /* M(id, jointAr, jointEn, ar, en, pack, axis, sign, rom, opts)
     axis: base rotation axis in anatomical position; sign: direction for
     the RIGHT side (engine mirrors side-dependent axes for the left).
     opts: from,to, agonist,synergist,antagonist (regex source strings),
     fiber,penn,arm (Hill estimates), band,pivotFrac, seg (moving-segment
     regex source), segMinAbsX, weightDir ('below'|'above'), axial (both
     sides move), translate [x,y,z] at full range, twist (coupled deg),
     romSource, noteAr, noteEn. */
  function M(id, jAr, jEn, ar, en, pack, axis, sign, rom, o) {
    o = o || {};
    return { id: id, joint: [jAr, jEn], ar: ar, en: en, pack: pack,
      axis: axis, sign: sign, rom: rom, from: o.from || 0,
      to: o.to == null ? rom : o.to,
      agonist: R(o.ag || 'a^'), synergist: R(o.syn || 'a^'),
      antagonist: R(o.ant || 'a^'),
      fiberCm: o.fiber || 8, penn: o.penn || 10, armCm: o.arm || 4,
      band: o.band || 0.035, pivotFrac: o.pivotFrac == null ? 0.1 : o.pivotFrac,
      seg: o.seg ? R(o.seg) : null, segMinAbsX: o.segMinAbsX || 0,
      weightDir: o.weightDir || 'below', axial: !!o.axial,
      translate: o.translate || null, twist: o.twist || 0,
      axisTilt: o.axisTilt || 0, romSource: o.romSource || 'AAOS',
      noteAr: o.noteAr || '', noteEn: o.noteEn || '' };
  }
  var ARM_SEG = 'deltoid|biceps brachii|triceps brachii|brachialis|coracobrachialis|anconeus|brachioradialis|pronator|supinator|flexor|extensor|palmaris|lumbrical|interossei of hand|pollicis|digiti|opponens|thenar|hypothenar|humerus|radius|ulna|scapula|clavicle|carpal|metacarpal|phalan|finger|thumb|hand|forearm|arm';
  var HAND_SEG = 'flexor digitorum|extensor digitorum|extensor indicis|extensor digiti|flexor digiti|abductor digiti|lumbrical|interossei of hand|metacarpal|phalan|finger|thumb|pollicis|opponens|palmar';
  var LEG_SEG = 'gluteus|piriformis|obturator|gemellus|quadratus femoris|tensor fasciae|iliopsoas|psoas|iliacus|sartorius|pectineus|adductor|gracilis|rectus femoris|vastus|biceps femoris|semitendinosus|semimembranosus|gastrocnemius|soleus|plantaris|popliteus|tibialis|fibularis|peroneus|flexor|extensor|lumbrical|interossei of foot|femur|patella|tibia|fibula|tarsal|metatarsal|phalan|toe|foot|leg|thigh|calcane|talus';
  var TRUNK_SEG = 'erector|iliocostalis|longissimus|spinalis|semispinalis|multifidus|rotator|interspinal|intertransvers|rectus abdominis|oblique|transversus abdominis|quadratus lumborum|latissimus|trapezius|rhomboid|serratus|pectoralis|intercostal|diaphragm|sternocleidomastoid|scalene|longus|rectus capitis|obliquus capitis|splenius|levator scapulae|psoas|vertebra|sacrum|rib|sternum|head|neck|trunk|abdomin';
  var MOVES = [
    /* ===== Upper limb first (Fariss next course: musculoskeletal) ===== */
    M('scap-elev','حزام الكتف','Shoulder girdle','رفع لوح الكتف','Scapular elevation','trunk',[0,0,1],1,15,{translate:[0,0.035,0],romSource:'approx',ag:'trapezius|levator scapulae',syn:'rhomboid',ant:'serratus anterior|pectoralis minor|latissimus',seg:ARM_SEG,pivotFrac:0.7,fiber:8,arm:5,noteAr:'انزلاق لوح الكتف لأعلى على جدار الصدر',noteEn:'Scapula glides up on the thoracic wall'}),
    M('scap-depress','حزام الكتف','Shoulder girdle','خفض لوح الكتف','Scapular depression','trunk',[0,0,1],1,15,{from:15,to:0,translate:[0,0.035,0],romSource:'approx',ag:'serratus anterior|pectoralis minor|latissimus dorsi|trapezius',ant:'levator scapulae|trapezius',seg:ARM_SEG,pivotFrac:0.7,fiber:8,arm:5}),
    M('scap-protract','حزام الكتف','Shoulder girdle','تقديم لوح الكتف','Scapular protraction','trunk',[0,1,0],-1,20,{translate:[0.02,0,0.035],romSource:'approx',ag:'serratus anterior|pectoralis minor',ant:'rhomboid|trapezius',seg:ARM_SEG,pivotFrac:0.6,fiber:9,arm:6,noteAr:'عضلة الملاكم: اللوح ينزلق للأمام حول الصدر',noteEn:'Boxer muscle: scapula slides forward round the thorax'}),
    M('scap-retract','حزام الكتف','Shoulder girdle','سحب لوح الكتف للخلف','Scapular retraction','trunk',[0,1,0],-1,20,{from:20,to:0,translate:[0.02,0,0.035],romSource:'approx',ag:'rhomboid|trapezius',ant:'serratus anterior|pectoralis minor',seg:ARM_SEG,pivotFrac:0.6,fiber:8,arm:5}),
    M('scap-uprot','حزام الكتف','Shoulder girdle','تدوير لوح الكتف لأعلى','Scapular upward rotation','trunk',[0,0,1],1,60,{romSource:'approx',ag:'serratus anterior|trapezius',ant:'rhomboid|levator scapulae|pectoralis minor',seg:ARM_SEG,pivotFrac:0.65,fiber:9,arm:7,noteAr:'يقترن بإبعاد الذراع: إيقاع لوحي عضدي 2:1',noteEn:'Couples with arm abduction: 2:1 scapulohumeral rhythm'}),
    M('scap-downrot','حزام الكتف','Shoulder girdle','تدوير لوح الكتف لأسفل','Scapular downward rotation','trunk',[0,0,1],1,60,{from:60,to:0,romSource:'approx',ag:'rhomboid|levator scapulae|pectoralis minor',ant:'serratus anterior|trapezius',seg:ARM_SEG,pivotFrac:0.65,fiber:8,arm:6}),
    M('shoulder-flex','الكتف','Shoulder (glenohumeral)','ثني الكتف','Shoulder flexion','arm',[1,0,0],-1,180,{ag:'deltoid|coracobrachialis|biceps brachii|pectoralis major',syn:'serratus anterior|trapezius',ant:'latissimus dorsi|teres major|triceps brachii',seg:ARM_SEG,pivotFrac:0.85,fiber:10,penn:12,arm:5,noteAr:'بعد 120° يشارك لوح الكتف بالتدوير لأعلى',noteEn:'Beyond 120° the scapula upwardly rotates with it'}),
    M('shoulder-ext','الكتف','Shoulder (glenohumeral)','بسط الكتف','Shoulder extension','arm',[1,0,0],1,60,{ag:'latissimus dorsi|teres major|deltoid|triceps brachii',ant:'deltoid|pectoralis major|coracobrachialis',seg:ARM_SEG,pivotFrac:0.85,fiber:11,penn:10,arm:5.5}),
    M('shoulder-abd','الكتف','Shoulder (glenohumeral)','إبعاد الكتف','Shoulder abduction','arm',[0,0,1],1,180,{ag:'deltoid|supraspinatus',syn:'serratus anterior|trapezius',ant:'pectoralis major|latissimus dorsi|teres major|subscapularis',seg:ARM_SEG,pivotFrac:0.85,fiber:9,penn:15,arm:5,noteAr:'المنشّطة فوق الشوكة تبدأ أول 15°',noteEn:'Supraspinatus initiates the first 15°'}),
    M('shoulder-add','الكتف','Shoulder (glenohumeral)','تقريب الكتف','Shoulder adduction','arm',[0,0,1],1,50,{from:50,to:0,ag:'pectoralis major|latissimus dorsi|teres major|subscapularis',ant:'deltoid|supraspinatus',seg:ARM_SEG,pivotFrac:0.85,fiber:11,penn:10,arm:6}),
    M('shoulder-medrot','الكتف','Shoulder (glenohumeral)','تدوير الكتف للداخل','Shoulder medial rotation','arm',[0,1,0],-1,70,{ag:'subscapularis|pectoralis major|latissimus dorsi|teres major|deltoid',ant:'infraspinatus|teres minor',seg:ARM_SEG,pivotFrac:0.85,fiber:9,penn:12,arm:4.5}),
    M('shoulder-latrot','الكتف','Shoulder (glenohumeral)','تدوير الكتف للخارج','Shoulder lateral rotation','arm',[0,1,0],1,90,{ag:'infraspinatus|teres minor|deltoid',ant:'subscapularis|pectoralis major|latissimus dorsi',seg:ARM_SEG,pivotFrac:0.85,fiber:8,penn:12,arm:4}),
    M('elbow-flex','المرفق','Elbow','ثني المرفق','Elbow flexion','arm',[1,0,0],-1,150,{ag:'biceps brachii|brachialis',syn:'brachioradialis',ant:'triceps brachii|anconeus',seg:ARM_SEG,pivotFrac:0.08,fiber:12,penn:0,arm:4.5,noteAr:'ذراع عزم ذات الرأسين تبلغ ذروتها قرب 90°',noteEn:'Biceps moment arm peaks near 90°'}),
    M('elbow-ext','المرفق','Elbow','بسط المرفق','Elbow extension','arm',[1,0,0],-1,150,{from:150,to:0,ag:'triceps brachii',syn:'anconeus',ant:'biceps brachii|brachialis',seg:ARM_SEG,pivotFrac:0.06,fiber:9,penn:15,arm:2.5,noteAr:'النتوء المرفقي يطيل ذراع العزم',noteEn:'Olecranon lengthens the moment arm'}),
    M('forearm-pron','الكعبرة والزند','Radioulnar','كبّ الساعد','Forearm pronation','arm',[0,1,0],-1,80,{ag:'pronator teres|pronator quadratus',syn:'brachioradialis|flexor carpi radialis',ant:'supinator|biceps brachii',seg:ARM_SEG,pivotFrac:0.35,fiber:6,penn:8,arm:2.5,noteAr:'الكعبرة تدور حول الزند الثابت',noteEn:'Radius rotates around the fixed ulna'}),
    M('forearm-sup','الكعبرة والزند','Radioulnar','بسط الساعد (استلقاء)','Forearm supination','arm',[0,1,0],1,80,{ag:'supinator|biceps brachii',syn:'brachioradialis|extensor pollicis longus',ant:'pronator teres|pronator quadratus',seg:ARM_SEG,pivotFrac:0.35,fiber:6,penn:8,arm:3,noteAr:'ذات الرأسين أقوى مبسّطة عند ثني المرفق',noteEn:'Biceps is the strongest supinator with elbow flexed'}),
    M('wrist-flex','الرسغ','Wrist','ثني الرسغ','Wrist flexion','arm',[1,0,0],-1,80,{ag:'flexor carpi radialis|flexor carpi ulnaris|palmaris longus',syn:'flexor digitorum|flexor pollicis longus',ant:'extensor carpi',seg:HAND_SEG,pivotFrac:0.05,fiber:7,penn:10,arm:2}),
    M('wrist-ext','الرسغ','Wrist','بسط الرسغ','Wrist extension','arm',[1,0,0],1,70,{ag:'extensor carpi radialis|extensor carpi ulnaris',syn:'extensor digitorum|extensor indicis|extensor pollicis longus',ant:'flexor carpi',seg:HAND_SEG,pivotFrac:0.05,fiber:7,penn:10,arm:2}),
    M('wrist-radial','الرسغ','Wrist','انحراف الرسغ كعبريًا','Radial deviation','arm',[0,0,1],1,20,{ag:'flexor carpi radialis|extensor carpi radialis|abductor pollicis longus',ant:'flexor carpi ulnaris|extensor carpi ulnaris',seg:HAND_SEG,pivotFrac:0.05,fiber:7,arm:2}),
    M('wrist-ulnar','الرسغ','Wrist','انحراف الرسغ زنديًا','Ulnar deviation','arm',[0,0,1],-1,30,{ag:'flexor carpi ulnaris|extensor carpi ulnaris',ant:'flexor carpi radialis|extensor carpi radialis',seg:HAND_SEG,pivotFrac:0.05,fiber:7,arm:2}),
    M('finger-mcp-flex','أصابع اليد','Finger MCP','ثني مفاصل المشط والسلامى','Finger MCP flexion','arm',[1,0,0],-1,90,{ag:'flexor digitorum|lumbrical[^,]*hand|interossei of hand',ant:'extensor digitorum|extensor indicis|extensor digiti',seg:HAND_SEG,pivotFrac:0.03,band:0.02,fiber:6,arm:1.2,noteAr:'الخراطيمية تثني MCP وتبسط IP معًا',noteEn:'Lumbricals flex MCP while extending IP'}),
    M('finger-mcp-ext','أصابع اليد','Finger MCP','بسط مفاصل المشط والسلامى','Finger MCP extension','arm',[1,0,0],1,45,{ag:'extensor digitorum|extensor indicis|extensor digiti',ant:'flexor digitorum|lumbrical',seg:HAND_SEG,pivotFrac:0.03,band:0.02,fiber:6,arm:1.2}),
    M('finger-abd','أصابع اليد','Finger MCP','إبعاد الأصابع','Finger abduction','arm',[0,0,1],1,20,{romSource:'approx',ag:'interossei of hand|abductor digiti minimi of hand',ant:'interossei of hand',seg:HAND_SEG,pivotFrac:0.03,band:0.02,fiber:4,arm:1,noteAr:'بين العظمية الظهرية تبعّد عن الإصبع الأوسط',noteEn:'Dorsal interossei abduct from the middle finger'}),
    M('finger-add','أصابع اليد','Finger MCP','تقريب الأصابع','Finger adduction','arm',[0,0,1],1,20,{from:20,to:0,romSource:'approx',ag:'interossei of hand',ant:'interossei of hand|abductor digiti',seg:HAND_SEG,pivotFrac:0.03,band:0.02,fiber:4,arm:1,noteAr:'بين العظمية الراحية تقرّب نحو الأوسط',noteEn:'Palmar interossei adduct toward the middle finger'}),
    M('finger-ip-flex','أصابع اليد','Finger IP','ثني بين السلاميات','Finger IP flexion','arm',[1,0,0],-1,100,{ag:'flexor digitorum',ant:'extensor digitorum|lumbrical|interossei of hand',seg:HAND_SEG,pivotFrac:0.02,band:0.015,fiber:6,arm:1}),
    M('finger-ip-ext','أصابع اليد','Finger IP','بسط بين السلاميات','Finger IP extension','arm',[1,0,0],1,30,{from:30,to:0,ag:'extensor digitorum|lumbrical[^,]*hand|interossei of hand',ant:'flexor digitorum',seg:HAND_SEG,pivotFrac:0.02,band:0.015,fiber:5,arm:1}),
    M('finger-opp','مفصل المشط الخامس','Finger CMC','مقابلة الخنصر (ثني المشط الخامس)','Little-finger opposition (5th CMC flexion)','arm',[0.5,0.4,0.75],-1,20,{romSource:'approx',ag:'opponens digiti minimi of hand',ant:'extensor digiti minimi',seg:HAND_SEG,pivotFrac:0.04,band:0.02,fiber:4,arm:1.2,noteAr:'تقويس راحة اليد نحو الإبهام',noteEn:'Cups the palm toward the thumb'}),
    M('thumb-flex','الإبهام','Thumb CMC/MCP','ثني الإبهام','Thumb flexion','arm',[0.4,0,0.9],-1,50,{romSource:'approx',ag:'flexor pollicis|opponens pollicis',ant:'extensor pollicis|abductor pollicis',seg:'pollicis|thumb|thenar|opponens',pivotFrac:0.05,band:0.02,fiber:5,arm:1.5,noteAr:'محور الإبهام مائل: الثني عبر راحة اليد',noteEn:'Thumb axis is oblique: flexion crosses the palm'}),
    M('thumb-ext','الإبهام','Thumb CMC/MCP','بسط الإبهام','Thumb extension','arm',[0.4,0,0.9],-1,50,{from:50,to:0,romSource:'approx',ag:'extensor pollicis|abductor pollicis longus',ant:'flexor pollicis|opponens',seg:'pollicis|thumb|thenar|opponens',pivotFrac:0.05,band:0.02,fiber:6,arm:1.5}),
    M('thumb-abd','الإبهام','Thumb CMC','إبعاد الإبهام','Thumb abduction','arm',[1,0,0.2],-1,70,{romSource:'approx',ag:'abductor pollicis',syn:'extensor pollicis brevis',ant:'adductor pollicis',seg:'pollicis|thumb|thenar|opponens',pivotFrac:0.05,band:0.02,fiber:5,arm:1.8,noteAr:'الإبعاد عمودي على راحة اليد',noteEn:'Abduction is perpendicular to the palm'}),
    M('thumb-add','الإبهام','Thumb CMC','تقريب الإبهام','Thumb adduction','arm',[1,0,0.2],-1,70,{from:70,to:0,romSource:'approx',ag:'adductor pollicis',ant:'abductor pollicis',seg:'pollicis|thumb|thenar|opponens',pivotFrac:0.05,band:0.02,fiber:5,penn:15,arm:2}),
    M('thumb-opp','الإبهام','Thumb CMC','مقابلة الإبهام','Thumb opposition','arm',[0.5,0.6,0.6],-1,60,{romSource:'approx',ag:'opponens pollicis|flexor pollicis brevis|abductor pollicis brevis',ant:'extensor pollicis',seg:'pollicis|thumb|thenar|opponens',pivotFrac:0.05,band:0.02,fiber:4,arm:1.8,noteAr:'حركة مركبة: إبعاد وثني وتدوير إنسي',noteEn:'Composite: abduction + flexion + medial rotation'}),
    /* ===== Lower limb ===== */
    M('hip-flex','الورك','Hip','ثني الورك','Hip flexion','leg',[1,0,0],-1,120,{ag:'iliopsoas|psoas major|iliacus',syn:'rectus femoris|sartorius|tensor fasciae|pectineus',ant:'gluteus maximus|biceps femoris|semitendinosus|semimembranosus',seg:LEG_SEG,pivotFrac:0.18,fiber:10,penn:8,arm:5.5}),
    M('hip-ext','الورك','Hip','بسط الورك','Hip extension','leg',[1,0,0],1,30,{ag:'gluteus maximus',syn:'biceps femoris|semitendinosus|semimembranosus|adductor magnus',ant:'iliopsoas|psoas|rectus femoris',seg:LEG_SEG,pivotFrac:0.3,fiber:13,penn:5,arm:6.5,noteAr:'المدى محدود بالأربطة الأمامية للورك',noteEn:'Range limited by anterior hip ligaments'}),
    M('hip-abd','الورك','Hip','إبعاد الورك','Hip abduction','leg',[0,0,1],1,45,{ag:'gluteus medius|gluteus minimus|tensor fasciae',syn:'sartorius|piriformis',ant:'adductor|gracilis|pectineus',seg:LEG_SEG,pivotFrac:0.25,fiber:8,penn:12,arm:6,noteAr:'ضعفها يسبب مشية ترندلنبرغ',noteEn:'Weakness causes Trendelenburg gait'}),
    M('hip-add','الورك','Hip','تقريب الورك','Hip adduction','leg',[0,0,1],1,30,{from:30,to:0,ag:'adductor (longus|brevis|magnus|minimus)|gracilis|pectineus',ant:'gluteus medius|gluteus minimus|tensor fasciae',seg:LEG_SEG,pivotFrac:0.25,fiber:10,penn:10,arm:6}),
    M('hip-medrot','الورك','Hip','تدوير الورك للداخل','Hip medial rotation','leg',[0,1,0],-1,45,{ag:'gluteus medius|gluteus minimus|tensor fasciae|adductor (longus|brevis|magnus)',ant:'piriformis|obturator|gemellus|quadratus femoris|gluteus maximus',seg:LEG_SEG,pivotFrac:0.25,fiber:8,arm:4.5}),
    M('hip-latrot','الورك','Hip','تدوير الورك للخارج','Hip lateral rotation','leg',[0,1,0],1,45,{ag:'piriformis|obturator|gemellus|quadratus femoris|gluteus maximus|sartorius',ant:'gluteus medius|gluteus minimus|tensor fasciae',seg:LEG_SEG,pivotFrac:0.25,fiber:7,penn:10,arm:4.5}),
    M('knee-flex','الركبة','Knee','ثني الركبة','Knee flexion','leg',[1,0,0],1,135,{twist:-8,ag:'biceps femoris|semitendinosus|semimembranosus',syn:'gastrocnemius|sartorius|gracilis|popliteus',ant:'quadriceps|rectus femoris|vastus',seg:LEG_SEG,pivotFrac:0.1,fiber:9,penn:12,arm:3.8,noteAr:'دوران داخلي مصاحب للساق',noteEn:'Coupled tibial internal rotation'}),
    M('knee-ext','الركبة','Knee','بسط الركبة','Knee extension','leg',[1,0,0],1,135,{from:135,to:0,twist:8,ag:'quadriceps|rectus femoris|vastus',syn:'tensor fasciae',ant:'biceps femoris|semitendinosus|semimembranosus',seg:LEG_SEG,pivotFrac:0.06,fiber:8,penn:15,arm:4.6,noteAr:'آلية القفل اللولبي عند نهاية البسط',noteEn:'Screw-home locking near terminal extension'}),
    M('ankle-dorsi','الكاحل','Ankle','ثني الكاحل ظهريًا','Ankle dorsiflexion','leg',[1,0,0.18],-1,20,{ag:'tibialis anterior',syn:'extensor hallucis|extensor digitorum longus|fibularis tertius',ant:'gastrocnemius|soleus',seg:LEG_SEG,pivotFrac:0.04,fiber:7,penn:10,arm:3.5,noteAr:'محور كاحل مائل',noteEn:'Oblique ankle axis'}),
    M('ankle-plantar','الكاحل','Ankle','ثني الكاحل أخمصيًا','Ankle plantarflexion','leg',[1,0,0.18],1,50,{ag:'gastrocnemius|soleus',syn:'fibularis longus|fibularis brevis|tibialis posterior|flexor hallucis|flexor digitorum longus',ant:'tibialis anterior',seg:LEG_SEG,pivotFrac:0.14,fiber:5,penn:25,arm:5,noteAr:'وتر أخيل مرن يخزن طاقة المشي',noteEn:'Elastic Achilles tendon stores gait energy'}),
    M('foot-inv','القدم','Subtalar','قلب القدم للداخل','Inversion','leg',[0.3,0.2,1],1,35,{ag:'tibialis anterior|tibialis posterior',syn:'flexor hallucis|flexor digitorum longus|extensor hallucis',ant:'fibularis|peroneus',seg:LEG_SEG,pivotFrac:0.05,fiber:7,arm:2.5}),
    M('foot-ev','القدم','Subtalar','قلب القدم للخارج','Eversion','leg',[0.3,0.2,1],-1,15,{ag:'fibularis longus|fibularis brevis|fibularis tertius|peroneus',ant:'tibialis anterior|tibialis posterior',seg:LEG_SEG,pivotFrac:0.05,fiber:7,arm:2.5}),
    M('toe-flex','أصابع القدم','Toe MTP/IP','ثني أصابع القدم','Toe flexion','leg',[1,0,0],1,45,{romSource:'approx',ag:'flexor digitorum|flexor hallucis|lumbrical[^,]*foot|interossei of foot',ant:'extensor digitorum|extensor hallucis',seg:'flexor digitorum|flexor hallucis|extensor digitorum|extensor hallucis|lumbrical|interossei of foot|metatarsal|phalan|toe',pivotFrac:0.03,band:0.02,fiber:6,arm:1.5}),
    M('toe-ext','أصابع القدم','Toe MTP/IP','بسط أصابع القدم','Toe extension','leg',[1,0,0],-1,70,{romSource:'approx',ag:'extensor digitorum|extensor hallucis',ant:'flexor digitorum|flexor hallucis',seg:'flexor digitorum|flexor hallucis|extensor digitorum|extensor hallucis|lumbrical|interossei of foot|metatarsal|phalan|toe',pivotFrac:0.03,band:0.02,fiber:6,arm:1.5}),
    M('toe-abd','أصابع القدم','Toe MTP','إبعاد أصابع القدم','Toe abduction','leg',[0,0,1],1,15,{romSource:'approx',ag:'interossei of foot|abductor hallucis|abductor digiti minimi of foot',ant:'interossei of foot|adductor hallucis',seg:'interossei of foot|abductor hallucis|adductor hallucis|metatarsal|phalan|toe',pivotFrac:0.03,band:0.02,fiber:4,arm:1}),
    M('toe-add','أصابع القدم','Toe MTP','تقريب أصابع القدم','Toe adduction','leg',[0,0,1],1,15,{from:15,to:0,romSource:'approx',ag:'interossei of foot|adductor hallucis',ant:'interossei of foot|abductor hallucis',seg:'interossei of foot|abductor hallucis|adductor hallucis|metatarsal|phalan|toe',pivotFrac:0.03,band:0.02,fiber:4,arm:1}),
    M('toe-tmt-flex','مفصل مشط القدم الخامس','Toe TMT','ثني المشط الخامس للقدم','5th metatarsal flexion (toe opposition)','trunk',[1,0,0.3],1,15,{romSource:'approx',ag:'opponens digiti minimi of foot',ant:'fibularis tertius',seg:'opponens digiti minimi of foot|metatarsal|phalan|toe',pivotFrac:0.05,band:0.02,fiber:4,arm:1,noteAr:'عضلة غير ثابتة؛ جزؤها في النموذج ضمن حزمة الجذع',noteEn:'Inconstant muscle; its model part sits in the trunk pack'}),
    /* ===== Axial: neck, trunk, ribs, jaw ===== */
    M('neck-flex','الرقبة','Neck','ثني الرقبة','Neck flexion','head',[1,0,0],1,45,{axial:true,weightDir:'above',ag:'sternocleidomastoid|scalenus|longus colli|longus capitis|rectus capitis anterior',ant:'splenius|semispinalis|trapezius|erector',seg:TRUNK_SEG,pivotFrac:0.35,fiber:8,arm:4}),
    M('neck-ext','الرقبة','Neck','بسط الرقبة','Neck extension','head',[1,0,0],-1,45,{axial:true,weightDir:'above',ag:'splenius|semispinalis|trapezius|erector|obliquus capitis|rectus capitis posterior',ant:'sternocleidomastoid|longus colli',seg:TRUNK_SEG,pivotFrac:0.35,fiber:8,arm:4.5}),
    M('neck-latflex','الرقبة','Neck','ثني الرقبة جانبيًا','Neck lateral flexion','head',[0,0,1],-1,45,{weightDir:'above',ag:'sternocleidomastoid|scalenus|splenius|levator scapulae|trapezius',ant:'sternocleidomastoid|scalenus',seg:TRUNK_SEG,pivotFrac:0.35,fiber:8,arm:4.5}),
    M('neck-rot','الرقبة','Neck','تدوير الرقبة','Neck rotation','head',[0,1,0],1,60,{weightDir:'above',ag:'sternocleidomastoid|splenius|obliquus capitis|semispinalis|scalenus',ant:'sternocleidomastoid|splenius',seg:TRUNK_SEG,pivotFrac:0.35,fiber:8,arm:4,noteAr:'القصية الترقوية تدير الوجه للجهة المقابلة',noteEn:'SCM turns the face to the opposite side'}),
    M('trunk-flex','الجذع','Trunk','ثني الجذع','Trunk flexion','trunk',[1,0,0],1,60,{axial:true,weightDir:'above',ag:'rectus abdominis|external oblique|internal oblique|abdominal oblique|psoas',syn:'transversus abdominis',ant:'erector|iliocostalis|longissimus|multifidus',seg:TRUNK_SEG,pivotFrac:0.05,fiber:12,arm:8}),
    M('trunk-ext','الجذع','Trunk','بسط الجذع','Trunk extension','trunk',[1,0,0],-1,25,{axial:true,weightDir:'above',ag:'erector|iliocostalis|longissimus|spinalis|multifidus|semispinalis',syn:'gluteus maximus|latissimus',ant:'rectus abdominis|oblique',seg:TRUNK_SEG,pivotFrac:0.1,fiber:10,penn:12,arm:7}),
    M('trunk-latflex','الجذع','Trunk','ثني الجذع جانبيًا','Trunk lateral flexion','trunk',[0,0,1],-1,25,{weightDir:'above',ag:'external oblique|internal oblique|abdominal oblique|quadratus lumborum|erector|iliocostalis|latissimus',ant:'external oblique|internal oblique|abdominal oblique|quadratus lumborum',seg:TRUNK_SEG,pivotFrac:0.1,fiber:10,arm:8}),
    M('trunk-rot','الجذع','Trunk','تدوير الجذع','Trunk rotation','trunk',[0,1,0],1,30,{romSource:'approx',weightDir:'above',ag:'external oblique|internal oblique|abdominal oblique|multifidus|rotator|semispinalis',ant:'external oblique|internal oblique|abdominal oblique|multifidus',seg:TRUNK_SEG,pivotFrac:0.1,fiber:9,arm:7,noteAr:'المائلة الخارجية تدير للجهة المقابلة',noteEn:'External oblique rotates to the opposite side'}),
    M('rib-elev','المفاصل الضلعية الفقرية','Ribs (costovertebral)','رفع الأضلاع (شهيق)','Rib elevation (inspiration)','trunk',[1,0,0],-1,10,{axial:true,translate:[0,0.012,0.008],romSource:'approx',ag:'external intercostal|serratus posterior superior|levatores costarum|levatores breves|levatores longi',syn:'scalenus|pectoralis minor',ant:'internal intercostal|innermost intercostal|transversus thoracis|serratus posterior inferior',seg:'intercostal|rib|costal|sternum|serratus posterior|levatores|transversus thoracis',pivotFrac:0.85,band:0.06,fiber:4,arm:3,noteAr:'حركة مقبض المضخة حول المفاصل الضلعية الفقرية',noteEn:'Pump-handle motion at the costovertebral joints'}),
    M('rib-depress','المفاصل الضلعية الفقرية','Ribs (costovertebral)','خفض الأضلاع (زفير)','Rib depression (expiration)','trunk',[1,0,0],-1,10,{from:10,to:0,axial:true,translate:[0,0.012,0.008],romSource:'approx',ag:'internal intercostal|innermost intercostal|transversus thoracis|serratus posterior inferior',ant:'external intercostal|serratus posterior superior|levatores',seg:'intercostal|rib|costal|sternum|serratus posterior|levatores|transversus thoracis',pivotFrac:0.85,band:0.06,fiber:4,arm:3}),
    M('coccyx-flex','المفصل العجزي العصعصي','Sacrococcygeal','ثني العصعص','Coccyx flexion','trunk',[1,0,0],-1,10,{axial:true,romSource:'approx',ag:'(^| )coccygeus',syn:'levator ani',ant:'gluteus maximus',seg:'coccyx|coccygeus|levator ani',pivotFrac:0.8,band:0.02,fiber:4,arm:2,noteAr:'حركة صغيرة عند المفصل العجزي العصعصي',noteEn:'Small motion at the sacrococcygeal joint'}),
    M('tmj-open','مفصل الفك','TMJ','فتح الفك','Jaw opening (depression)','head',[1,0,0],1,25,{axial:true,translate:[0,-0.012,0.008],romSource:'approx',ag:'pterygoid|digastric|mylohyoid|geniohyoid',ant:'masseter|temporalis|pterygoid',seg:'mandible|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid|hyoid',pivotFrac:0.9,band:0.02,fiber:5,arm:3,noteAr:'دوران ثم انزلاق اللقمة للأمام',noteEn:'Rotation then forward condylar glide'}),
    M('tmj-close','مفصل الفك','TMJ','إغلاق الفك','Jaw closing (elevation)','head',[1,0,0],1,25,{from:25,to:0,axial:true,translate:[0,-0.012,0.008],romSource:'approx',ag:'masseter|temporalis|pterygoid',ant:'pterygoid|digastric',seg:'mandible|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid|hyoid',pivotFrac:0.9,band:0.02,fiber:5,penn:15,arm:3.5}),
    M('tmj-protract','مفصل الفك','TMJ','تقديم الفك','Jaw protraction','head',[0,1,0],1,10,{axial:true,translate:[0,0,0.02],romSource:'approx',ag:'pterygoid|masseter',ant:'temporalis|digastric',seg:'mandible|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid|hyoid',pivotFrac:0.9,band:0.02,fiber:5,arm:3}),
    M('tmj-retract','مفصل الفك','TMJ','سحب الفك للخلف','Jaw retraction','head',[0,1,0],1,10,{from:10,to:0,axial:true,translate:[0,0,0.02],romSource:'approx',ag:'temporalis|digastric|geniohyoid',ant:'pterygoid',seg:'mandible|masseter|temporalis|pterygoid|digastric|mylohyoid|geniohyoid|hyoid',pivotFrac:0.9,band:0.02,fiber:5,arm:3})
  ];
  var BY_ID = {}; MOVES.forEach(function (m) { BY_ID[m.id] = m; });

  /* Muscle -> movement resolver from the Snell action text (OI data).
     Ordered rules: specific joint phrases first. Returns a move id or
     null when the action is not a joint movement (honest fallback). */
  /* Verb forms only: flexor/extensor (muscle names in the text) and
     flexed/extended (posture words) must never read as the action. */
  var FLEX = '(?:flex(?:es|ion)?)\\b', EXT = '(?:extend(?:s)?|extension)\\b',
      ABD = '(?:abduct(?:s|ion)?)\\b', ADD = '(?:adduct(?:s|ion)?)\\b',
      ELEV = '(?:elevat(?:es|ion)?)\\b', DEPR = '(?:depress(?:es|ion)?)\\b',
      ROT = '(?:rotat(?:es|ion)?)\\b';
  function rule(verb, obj, id) { return [new RegExp(verb + '[^.;]*' + obj, 'i'), id]; }
  var RULES = [
    [/oppos\w*[^.;]*thumb|thumb[^.;]*oppos/i, 'thumb-opp'],
    [/oppos\w*[^.;]*(little|5th|fifth) finger/i, 'finger-opp'],
    rule(ABD, 'thumb', 'thumb-abd'), rule(ADD, 'thumb', 'thumb-add'),
    rule(FLEX, 'thumb', 'thumb-flex'), rule(EXT, 'thumb', 'thumb-ext'),
    [/\bpronat\w*/i, 'forearm-pron'], [/\bsupinat\w*/i, 'forearm-sup'],
    rule(ELEV, 'scapula', 'scap-elev'), [/scapula[^.;]*elevat/i, 'scap-elev'],
    rule(DEPR, '(scapula|clavicle)', 'scap-depress'),
    [/protract\w*[^.;]*scapula/i, 'scap-protract'],
    [/retract\w*[^.;]*scapula/i, 'scap-retract'],
    [/upward\w*[^.;]*rotat\w*[^.;]*scapula/i, 'scap-uprot'],
    [/downward\w*[^.;]*rotat\w*[^.;]*scapula/i, 'scap-downrot'],
    rule(ELEV, '\\brib', 'rib-elev'), rule(DEPR, '\\brib', 'rib-depress'),
    rule(FLEX, 'coccyx', 'coccyx-flex'),
    rule(FLEX, '(5th|fifth) metatarsal', 'toe-tmt-flex'),
    rule(FLEX, '(shoulder|\\barm\\b)', 'shoulder-flex'), rule(EXT, '(shoulder|\\barm\\b)', 'shoulder-ext'),
    rule(ABD, '(shoulder|\\barm\\b)', 'shoulder-abd'), rule(ADD, '(shoulder|\\barm\\b)', 'shoulder-add'),
    [/medially rotat\w*[^.;]*(shoulder|arm|humerus)/i, 'shoulder-medrot'],
    [/laterally rotat\w*[^.;]*(shoulder|arm|humerus)/i, 'shoulder-latrot'],
    rule(FLEX, 'elbow', 'elbow-flex'), rule(EXT, 'elbow', 'elbow-ext'),
    [/elbow extension/i, 'elbow-ext'], [/elbow flexion/i, 'elbow-flex'],
    rule(FLEX, 'wrist', 'wrist-flex'), rule(EXT, 'wrist', 'wrist-ext'),
    [/radial deviation/i, 'wrist-radial'], [/ulnar deviation/i, 'wrist-ulnar'],
    rule(ABD, 'wrist', 'wrist-radial'), rule(ADD, 'wrist', 'wrist-ulnar'),
    rule(FLEX, '(mcp|metacarpophalangeal)', 'finger-mcp-flex'),
    rule(EXT, '(mcp|metacarpophalangeal)', 'finger-mcp-ext'),
    rule(FLEX, '(mtp|metatarsophalangeal)', 'toe-flex'),
    rule(EXT, '(mtp|metatarsophalangeal)', 'toe-ext'),
    rule(ABD, 'finger', 'finger-abd'), rule(ADD, 'finger', 'finger-add'),
    rule(FLEX, '(interphalangeal|\\bip\\b)', 'finger-ip-flex'),
    rule(EXT, '(interphalangeal|\\bip\\b)', 'finger-ip-ext'),
    rule(FLEX, 'finger', 'finger-mcp-flex'), rule(EXT, 'finger', 'finger-mcp-ext'),
    rule(FLEX, '(hip|thigh)', 'hip-flex'), rule(EXT, '(hip|thigh)', 'hip-ext'),
    rule(ABD, '(hip|thigh)', 'hip-abd'), rule(ADD, '(hip|thigh)', 'hip-add'),
    [/medially rotat\w*[^.;]*(hip|thigh|femur)/i, 'hip-medrot'],
    [/laterally rotat\w*[^.;]*(hip|thigh|femur)/i, 'hip-latrot'],
    rule(FLEX, 'knee', 'knee-flex'), rule(EXT, 'knee', 'knee-ext'),
    [/\bdorsiflex\w*/i, 'ankle-dorsi'], [/\bplantarflex\w*/i, 'ankle-plantar'],
    [/\binvert\w*|\binversion\b/i, 'foot-inv'], [/\bevert\w*|\beversion\b/i, 'foot-ev'],
    rule(ABD, '(toe|hallux)', 'toe-abd'), rule(ADD, '(toe|hallux)', 'toe-add'),
    rule(FLEX, '(toe|hallux)', 'toe-flex'), rule(EXT, '(toe|hallux)', 'toe-ext'),
    [/toe flexion/i, 'toe-flex'], [/toe extension/i, 'toe-ext'],
    [/laterally flex\w*[^.;]*(neck|head)/i, 'neck-latflex'],
    rule(FLEX, '(neck|head)', 'neck-flex'), rule(EXT, '(neck|head)', 'neck-ext'),
    [new RegExp(ROT + '[^.;]*(head|neck|atlas)', 'i'), 'neck-rot'],
    [/laterally flex\w*[^.;]*(trunk|spine|lumbar|thoracic)/i, 'trunk-latflex'],
    rule(FLEX, '(trunk|spine|vertebral column)', 'trunk-flex'),
    rule(EXT, '(trunk|spine|vertebral column)', 'trunk-ext'),
    [new RegExp(ROT + '[^.;]*(trunk|spine)', 'i'), 'trunk-rot'],
    rule(DEPR, 'mandible', 'tmj-open'), rule(ELEV, 'mandible', 'tmj-close'),
    [/protrud\w*[^.;]*mandible|protract\w*[^.;]*mandible/i, 'tmj-protract'],
    [/retract\w*[^.;]*mandible/i, 'tmj-retract']
  ];
  /* Name-based prime-mover fallback: a muscle listed as agonist of a move
     resolves to that move even when its action text is terse. Tendons and
     the posterior belly of digastric (hyoid, not jaw) get no fake joint. */
  function moveForMuscle(name, actionText) {
    var n = String(name || '');
    /* Clause by clause (';'): the first clause that names a joint action
       wins, and inside it the earliest-listed action wins — so a secondary
       action in a later clause never steals the movement, and
       'laterally flexes' reads as lateral flexion, not forward flexion.
       Scalenes keep their neck movement; rib elevation is secondary. */
    var clauses = String(actionText || '').split(';');
    for (var c = 0; c < clauses.length; c++) {
      var best = null;
      for (var i = 0; i < RULES.length; i++) {
        var id = RULES[i][1];
        if ((id === 'rib-elev' || id === 'rib-depress') && /scalen/i.test(n)) continue;
        var m = RULES[i][0].exec(clauses[c]);
        if (!m) continue;
        var cand = { id: id, at: m.index, end: m.index + m[0].length, ord: i };
        if (!best || cand.at < best.at ||
            (cand.at === best.at && (cand.end < best.end ||
             (cand.end === best.end && cand.ord < best.ord)))) best = cand;
      }
      if (best) return best.id;
    }
    if (/tendon|posterior belly of digastric/i.test(n)) return null;
    for (var j = 0; j < MOVES.length; j++)
      if (MOVES[j].agonist.test(n)) return MOVES[j].id;
    return null;
  }
  /* ALL movements of one muscle, in the order its action text lists them.
     Fariss 2026-12-29: «عند اختيار عضلة فيها كم حركة يسالني عايز ياتو
     حركة» — a multi-action muscle must ASK, never silently play the
     first action. Every clause is read (not just the first), verb lists
     sharing one object («Adducts, medially rotates and flexes the
     shoulder») yield every verb, and candidates sharing one verb token
     («laterally flexes neck» = lateral flexion, not also forward
     flexion) collapse to the most specific rule. Explicit registry move
     (OI data `move`) is kept first when given. No parsed joint action ->
     the single agonist fallback of moveForMuscle, or [] (belly only). */
  /* verb stem per movement id: the LAST occurrence inside a match is the
     verb governing this movement («flexes elbow, supinates forearm,
     flexes shoulder» — shoulder flexion belongs to the second flex). */
  function verbStem(id) {
    if (/dorsi/.test(id)) return /dorsiflex\w*/gi;
    if (/plantar/.test(id)) return /plantarflex\w*/gi;
    if (/latflex/.test(id)) return /flex\w*/gi;
    if (/flex/.test(id)) return /flex\w*/gi;
    if (/ext/.test(id)) return /(?:extend\w*|extension)/gi;
    if (/abd/.test(id)) return /abduct\w*/gi;
    if (/add/.test(id)) return /adduct\w*/gi;
    if (/elev/.test(id)) return /elevat\w*/gi;
    if (/depress/.test(id)) return /depress\w*/gi;
    if (/protract/.test(id)) return /protract\w*/gi;
    if (/retract/.test(id)) return /retract\w*/gi;
    if (/pron/.test(id)) return /pronat\w*/gi;
    if (/sup/.test(id)) return /supinat\w*/gi;
    if (/opp/.test(id)) return /oppos\w*/gi;
    if (/inv/.test(id)) return /(?:invert\w*|inversion)/gi;
    if (/-ev$/.test(id)) return /(?:evert\w*|eversion)/gi;
    if (/radial|ulnar/.test(id)) return /(?:deviation|abduct\w*|adduct\w*)/gi;
    if (/open/.test(id)) return /depress\w*/gi;
    if (/close/.test(id)) return /elevat\w*/gi;
    return /rotat\w*/gi;
  }
  function movesForMuscle(name, actionText, explicitMove) {
    var n = String(name || ''), out = [], seen = {};
    var push = function (id) { if (id && BY_ID[id] && !seen[id]) { seen[id] = 1; out.push(id); } };
    push(explicitMove);
    var text = String(actionText || ''), clauses = text.split(';'), offset = 0;
    clauses.forEach(function (clause) {
      var byVerb = {};
      for (var i = 0; i < RULES.length; i++) {
        var id = RULES[i][1];
        if ((id === 'rib-elev' || id === 'rib-depress') && /scalen/i.test(n)) continue;
        var m = RULES[i][0].exec(clause);
        if (!m) continue;
        var stem = verbStem(id), vm = null, occ = [];
        while ((vm = stem.exec(m[0]))) occ.push(vm.index);
        /* repeated stem: «flexes elbow, supinates forearm, flexes
           shoulder» belongs to the last flex (another verb intervenes);
           «flexes and laterally flexes neck» keeps the first flex as
           forward flexion beside lateral flexion */
        var pick = occ.length ? occ[0] : 0;
        if (occ.length > 1) {
          var between = m[0].slice(occ[0], occ[occ.length - 1]);
          if (/(pronat|supinat|abduct|adduct|extend|elevat|depress|rotat|protract|retract|oppos)/i.test(between))
            pick = occ[occ.length - 1];
        }
        var verbAt = offset + m.index + pick;
        /* collapse only same verb + same joint (alternative readings of
           one action); one verb moving two joints («flexes fingers and
           wrist») keeps both movements */
        var cand = { id: id, at: offset + m.index, end: offset + m.index + m[0].length, verbAt: verbAt, ord: i };
        var key = verbAt + '|' + BY_ID[id].joint[1];
        if (!byVerb[key] || cand.ord < byVerb[key].ord) byVerb[key] = cand;
      }
      Object.keys(byVerb).map(function (k) { return byVerb[k]; })
        .sort(function (a, b) { return a.verbAt - b.verbAt || a.end - b.end || a.ord - b.ord; })
        .forEach(function (c) { push(c.id); });
      offset += clause.length + 1;
    });
    if (!out.length) push(moveForMuscle(n, actionText));
    return out;
  }
  function coverage(oiData) {
    var total = 0, joint = 0, byMove = {};
    Object.keys(oiData || {}).forEach(function (k) {
      total++;
      var id = (oiData[k] && oiData[k].move) || moveForMuscle(k, oiData[k] && oiData[k].a);
      if (id && BY_ID[id]) { joint++; byMove[id] = (byMove[id] || 0) + 1; }
    });
    return { total: total, joint: joint, bellyOnly: total - joint, byMove: byMove,
      moves: MOVES.length,
      joints: MOVES.reduce(function (s, m) { s[m.joint[1]] = 1; return s; }, {}) };
  }
  var api = { MOVES: MOVES, BY_ID: BY_ID, moveForMuscle: moveForMuscle, movesForMuscle: movesForMuscle,
    coverage: coverage, VERSION: '10-joint-motion-3' };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.ApexJointMotion = api;
})(typeof self !== 'undefined' ? self : this);
