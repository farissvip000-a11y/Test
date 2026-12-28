/* APEX 27 — الاسم اللاتيني (Terminologia Anatomica) (v10)
 * الأسماء الإنجليزية التشريحية مشتقة أصلًا من اللاتينية؛ هنا تُعاد
 * صياغتها بقواعد TA القياسية: musculus/arteria/vena/nervus/os/
 * ligamentum/articulatio... مع مطابقة جنس الصفة للاسم الرئيسي.
 * معلَن بصدق: صياغة TA مشتقة بالقواعد من اسم المصدر، ليست نقلًا عن
 * قاموس TA الرسمي حرفيًا؛ ما لا تطابقه قاعدة يبقى كما هو ويُعلَن.
 * منطق نقي، لا شبكة. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexAnatomyLatin = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* اسم رئيسي إنجليزي -> [لاتيني, جنس m/f/n] */
  var HEAD = {
    muscle: ['musculus', 'm'], muscles: ['musculi', 'm'],
    artery: ['arteria', 'f'], arteries: ['arteriae', 'f'],
    vein: ['vena', 'f'], veins: ['venae', 'f'],
    nerve: ['nervus', 'm'], nerves: ['nervi', 'm'],
    ligament: ['ligamentum', 'n'], ligaments: ['ligamenta', 'n'],
    bone: ['os', 'n'], bones: ['ossa', 'n'],
    joint: ['articulatio', 'f'], joints: ['articulationes', 'f'],
    cartilage: ['cartilago', 'f'], gland: ['glandula', 'f'],
    duct: ['ductus', 'm'], canal: ['canalis', 'm'],
    lobe: ['lobus', 'm'], lobes: ['lobi', 'm'],
    ventricle: ['ventriculus', 'm'], valve: ['valva', 'f'],
    node: ['nodus', 'm'], nodes: ['nodi', 'm'],
    tendon: ['tendo', 'm'], membrane: ['membrana', 'f'],
    cavity: ['cavitas', 'f'], region: ['regio', 'f'],
    surface: ['facies', 'f'], border: ['margo', 'm'],
    angle: ['angulus', 'm'], process: ['processus', 'm'],
    tubercle: ['tuberculum', 'n'], tuberosity: ['tuberositas', 'f'],
    crest: ['crista', 'f'], line: ['linea', 'f'], spine: ['spina', 'f'],
    head: ['caput', 'n'], neck: ['collum', 'n'], body: ['corpus', 'n'],
    root: ['radix', 'f'], branch: ['ramus', 'm'], branches: ['rami', 'm'],
    trunk: ['truncus', 'm'], arch: ['arcus', 'm'],
    opening: ['apertura', 'f'], part: ['pars', 'f'], parts: ['partes', 'f'],
    layer: ['stratum', 'n'], fold: ['plica', 'f'], wall: ['paries', 'm'],
    apex: ['apex', 'm'], base: ['basis', 'f'], fundus: ['fundus', 'm'],
    horn: ['cornu', 'n'], tail: ['cauda', 'f'], capsule: ['capsula', 'f'],
    fascia: ['fascia', 'f'], bursa: ['bursa', 'f'], septum: ['septum', 'n'],
    retinaculum: ['retinaculum', 'n'], aponeurosis: ['aponeurosis', 'f'],
    plexus: ['plexus', 'm'], ganglion: ['ganglion', 'n'],
    sinus: ['sinus', 'm'], fossa: ['fossa', 'f'], sulcus: ['sulcus', 'm'],
    gyrus: ['gyrus', 'm'], foramen: ['foramen', 'n'],
    atrium: ['atrium', 'n'], organ: ['organum', 'n'],
    tissue: ['textus', 'm'], vessel: ['vas', 'n'], vessels: ['vasa', 'n'],
    chamber: ['camera', 'f'], space: ['spatium', 'n'],
    recess: ['recessus', 'm'], groove: ['sulcus', 'm'],
    notch: ['incisura', 'f'], fissure: ['fissura', 'f'],
    eminence: ['eminentia', 'f'], prominence: ['prominentia', 'f'],
    lamina: ['lamina', 'f'], plate: ['lamina', 'f'],
    cord: ['funiculus', 'm'], tract: ['tractus', 'm'],
    nucleus: ['nucleus', 'm'], cortex: ['cortex', 'm'],
    medulla: ['medulla', 'f'], capsule2: ['capsula', 'f']
  };
  /* صفات إنجليزية شائعة -> لاتينية (جذر واحد، النهاية حسب الجنس) */
  var ADJ = {
    right: 'dexter', left: 'sinister', upper: 'superior', lower: 'inferior',
    anterior: 'anterior', posterior: 'posterior', superior: 'superior',
    inferior: 'inferior', medial: 'medialis', lateral: 'lateralis',
    internal: 'internus', external: 'externus', superficial: 'superficialis',
    deep: 'profundus', long: 'longus', short: 'brevis', large: 'major',
    small: 'minor', great: 'major', greater: 'major', lesser: 'minor',
    common: 'communis', proper: 'proprius', accessory: 'accessorius',
    transverse: 'transversus', oblique: 'obliquus', straight: 'rectus',
    round: 'teres', flat: 'planus', middle: 'medius', central: 'centralis',
    brachial: 'brachialis', median: 'medianus', cruciate: 'cruciatus',
    abdominal: 'abdominis', carotid: 'carotis', hip: 'coxae',
    femoral: 'femoralis', radial: 'radialis', ulnar: 'ulnaris',
    tibial: 'tibialis', fibular: 'fibularis', peroneal: 'fibularis',
    axillary: 'axillaris', cervical: 'cervicalis', thoracic: 'thoracicus',
    lumbar: 'lumbalis', sacral: 'sacralis', pelvic: 'pelvicus',
    digital: 'digitalis', palmar: 'palmaris', plantar: 'plantaris',
    dorsal: 'dorsalis', ventral: 'ventralis', cranial: 'cranialis',
    caudal: 'caudalis', proximal: 'proximalis', distal: 'distalis',
    articular: 'articularis', muscular: 'muscularis', cutaneous: 'cutaneus',
    hepatic: 'hepaticus', renal: 'renalis', pulmonary: 'pulmonalis',
    cardiac: 'cardiacus', gastric: 'gastricus', splenic: 'splenicus',
    pancreatic: 'pancreaticus', ovarian: 'ovaricus', uterine: 'uterinus',
    vaginal: 'vaginalis', vesical: 'vesicalis', rectal: 'rectalis',
    anal: 'analis', nasal: 'nasalis', oral: 'oralis', ocular: 'ocularis',
    optic: 'opticus', auditory: 'auditivus', olfactory: 'olfactorius',
    facial: 'facialis', temporal: 'temporalis', frontal: 'frontalis',
    parietal: 'parietalis', occipital: 'occipitalis', sphenoid: 'sphenoidalis',
    ethmoid: 'ethmoidalis', maxillary: 'maxillaris', mandibular: 'mandibularis',
    vertebral: 'vertebralis', costal: 'costalis', sternal: 'sternalis',
    clavicular: 'clavicularis', scapular: 'scapularis', humeral: 'humeralis',
    carpal: 'carpalis', metacarpal: 'metacarpalis', tarsal: 'tarsalis',
    metatarsal: 'metatarsalis', phalangeal: 'phalangeus',
    gluteal: 'gluteus', inguinal: 'inguinalis', popliteal: 'popliteus',
    cubital: 'cubitalis', antebrachial: 'antebrachii', crural: 'cruris'
  };
  function agree(word, gender) {
    var w = word.toLowerCase();
    if (/(is|e|ior|us)$/.test(w) && !/us$/.test(w)) return w;
    if (/us$/.test(w)) return gender === 'f' ? w.slice(0, -2) + 'a'
      : gender === 'n' ? w.slice(0, -2) + 'um' : w;
    if (/a$/.test(w)) return gender === 'm' ? w.slice(0, -1) + 'us'
      : gender === 'n' ? w.slice(0, -1) + 'um' : w;
    if (/um$/.test(w)) return gender === 'm' ? w.slice(0, -2) + 'us'
      : gender === 'f' ? w.slice(0, -2) + 'a' : w;
    return w;
  }
  function clean(en) {
    return String(en || '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  /* الاسم اللاتيني: {latin, derived:bool, note} */
  function latinOf(en) {
    var name = clean(en);
    if (!name) return null;
    var words = name.split(' ');
    var last = words[words.length - 1].toLowerCase();
    var head = HEAD[last];
    if (head && words.length > 1) {
      var rest = words.slice(0, -1).map(function (w) {
        var lw = w.toLowerCase();
        if (ADJ[lw]) return agree(ADJ[lw], head[1]);
        if (lw === 'of') return '';
        return agree(lw, head[1]);
      }).filter(Boolean);
      /* المضاف إليه أخيرًا كما في TA: obliquus externus abdominis */
      rest.sort(function (a, b) {
        var g = /^(abdominis|antebrachii|cruris|coxae|carotis)$/;
        return (g.test(a) ? 1 : 0) - (g.test(b) ? 1 : 0);
      });
      return { latin: head[0] + (rest.length ? ' ' + rest.join(' ') : ''),
        derived: true, head: head[0] };
    }
    /* اسم لاتيني الأصل أصلًا (femur, tibia, humerus...): يبقى كما هو */
    return { latin: name.toLowerCase(), derived: false, head: null };
  }
  function forPart(part) {
    if (!part) return null;
    var en = part.en || part.concept || part.name || '';
    var l = latinOf(en);
    if (!l) return null;
    return { latin: l.latin, derived: l.derived,
      noteAr: l.derived
        ? 'صياغة لاتينية بقواعد Terminologia Anatomica من اسم المصدر.'
        : 'الاسم لاتيني الأصل كما هو في المصدر.',
      textAr: 'اللاتيني: ' + l.latin + '.' };
  }
  return { latinOf: latinOf, forPart: forPart,
    version: 'v10' };
});
