/* APEX 27 — الاسم اللاتيني (Terminologia Anatomica) (v10)
 * صياغة بقواعد TA القياسية من اسم المصدر: اسم رئيسي لاتيني
 * (musculus/arteria/vena/nervus/os/ligamentum/articulatio...) مع
 * مطابقة جنس الصفة وعددها، وترتيب الصفات (الوصف/الشكل ثم المنطقة
 * ثم الحجم ثم الموضع/العمق، والمضاف إليه أخيرًا إلا مفعول عضلة
 * الفعل)، وتحويل «X of Y» إلى مضاف إليه لاتيني (ramus arteriae...،
 * pars/caput/lobus + مضاف إليه)، واستثناءات قياسية معروفة
 * (arteria carotis communis، vena cava superior، ren، hepar...).
 * معلَن بصدق: صياغة مشتقة بالقواعد/استثناء قياسي، ليست نقلًا عن
 * قاموس TA الرسمي حرفيًا. ما لا تطابقه قاعدة يبقى كما هو ويُعلَن
 * في unresolved وتكون الصياغة «جزئية» لا كاملة. لا نطق هنا أبدًا.
 * منطق نقي، لا شبكة. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexAnatomyLatin = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* اسم رئيسي إنجليزي -> [لاتيني, جنس m/f/n, جمع؟] */
  var HEAD = {};
  ('muscle:musculus:m muscles:musculi:m1 artery:arteria:f arteries:arteriae:f1 vein:vena:f veins:venae:f1 nerve:nervus:m nerves:nervi:m1 ligament:ligamentum:n ligaments:ligamenta:n1 bone:os:n bones:ossa:n1 joint:articulatio:f joints:articulationes:f1 cartilage:cartilago:f gland:glandula:f glands:glandulae:f1 duct:ductus:m ducts:ductus:m1 canal:canalis:m lobe:lobus:m lobes:lobi:m1 ventricle:ventriculus:m valve:valva:f leaflet:cuspis:f node:nodus:m nodes:nodi:m1 tendon:tendo:m membrane:membrana:f membranes:membranae:f1 sheath:vagina:f sheaths:vaginae:f1 capsule:capsula:f capsules:capsulae:f1 cavity:cavitas:f region:regio:f regions:regiones:f1 surface:facies:f surfaces:facies:f1 border:margo:m angle:angulus:m process:processus:m processes:processus:m1 tubercle:tuberculum:n tuberosity:tuberositas:f crest:crista:f line:linea:f spine:spina:f head:caput:n neck:collum:n body:corpus:n root:radix:f branch:ramus:m branches:rami:m1 trunk:truncus:m arch:arcus:m opening:apertura:f part:pars:f parts:partes:f1 layer:stratum:n fold:plica:f wall:paries:m apex:apex:m base:basis:f fundus:fundus:m horn:cornu:n tail:cauda:f fascia:fascia:f bursa:bursa:f septum:septum:n retinaculum:retinaculum:n aponeurosis:aponeurosis:f plexus:plexus:m ganglion:ganglion:n sinus:sinus:m fossa:fossa:f sulcus:sulcus:m gyrus:gyrus:m foramen:foramen:n atrium:atrium:n organ:organum:n tissue:textus:m vessel:vas:n vessels:vasa:n1 chamber:camera:f space:spatium:n recess:recessus:m groove:sulcus:m notch:incisura:f fissure:fissura:f eminence:eminentia:f prominence:prominentia:f lamina:lamina:f plate:lamina:f cord:funiculus:m tract:tractus:m nucleus:nucleus:m cortex:cortex:m medulla:medulla:f bronchus:bronchus:m bronchi:bronchi:m1 meniscus:meniscus:m menisci:menisci:m1 labrum:labrum:n disc:discus:m discs:disci:m1 segment:segmentum:n segments:segmenta:n1 division:divisio:f belly:venter:m commissure:commissura:f aqueduct:aqueductus:m tooth:dens:m teeth:dentes:m1 vertebra:vertebra:f vertebrae:vertebrae:f1 rib:costa:f ribs:costae:f1 clavicle:clavicula:f mandible:mandibula:f aorta:aorta:f colon:colon:n rectum:rectum:n anus:anus:m omentum:omentum:n mesentery:mesenterium:n pleura:pleura:f trachea:trachea:f larynx:larynx:m pharynx:pharynx:m oesophagus:oesophagus:m esophagus:oesophagus:m intestine:intestinum:n liver:hepar:n kidney:ren:m spleen:lien:m bladder:vesica:f ureter:ureter:m urethra:urethra:f prostate:prostata:f testis:testis:m ovary:ovarium:n uterus:uterus:m vagina:vagina:f penis:penis:m eyeball:bulbus:m eyelid:palpebra:f retina:retina:f cornea:cornea:f iris:iris:f lens:lens:f pupil:pupilla:f auricle:auricula:f triangle:trigonum:n dorsum:dorsum:n sole:planta:f palm:palma:f heel:calx:f knee:genu:n elbow:cubitus:m wrist:carpus:m ankle:tarsus:m finger:digitus:m digits:digiti:m1 thumb:pollex:m skin:cutis:f nail:unguis:m skull:cranium:n pelvis:pelvis:f sacrum:sacrum:n coccyx:coccyx:m sternum:sternum:n heart:cor:n lung:pulmo:m stomach:gaster:m tongue:lingua:f mouth:os:n nostril:naris:f breast:mamma:f trochanter:trochanter:m condyle:condylus:m epicondyle:epicondylus:m malleolus:malleolus:m anastomosis:anastomosis:f network:rete:n tonsil:tonsilla:f thymus:thymus:m pancreas:pancreas:n diaphragm:diaphragma:n peritoneum:peritoneum:n pericardium:pericardium:n myocardium:myocardium:n endocardium:endocardium:n gallbladder:vesica:f duodenum:duodenum:n jejunum:jejunum:n ileum:ileum:n caecum:caecum:n appendix:appendix:f vulva:vulva:f scrotum:scrotum:n perineum:perineum:n')
    .split(' ').forEach(function (e) { var p = e.split(':');
      HEAD[p[0]] = [p[1], p[2][0], p[2][1] ? 1 : 0]; });
  HEAD.phalanx = ['phalanx', 'f']; HEAD.phalanges = ['phalanges', 'f', 1];
  HEAD.cells = ['cellulae', 'f', 1]; HEAD.hairs = ['pili', 'm', 1];
  HEAD.tube = ['tuba', 'f']; HEAD.ring = ['anulus', 'm'];
  HEAD.pad = ['corpus', 'n']; HEAD.fat = ['adeps', 'm'];
  /* صفات غير منتظمة فقط؛ المنتظم بقاعدة لاحقة في wordLatin
     (-al->-alis, -ic->-icus, -ary->-aris, -ous->-us, -oid->-oideus) */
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
    median: 'medianus', cruciate: 'cruciatus', abdominal: 'abdominis',
    carotid: 'carotis', hip: 'coxae', antebrachial: 'antebrachii',
    crural: 'cruris', gluteal: 'gluteus', popliteal: 'popliteus',
    phalangeal: 'phalangeus', metacarpophalangeal: 'metacarpophalangeus',
    metatarsophalangeal: 'metatarsophalangeus',
    interphalangeal: 'interphalangeus', deltoid: 'deltoideus',
    sacroiliac: 'sacroiliacus', 'sacro-iliac': 'sacroiliacus',
    subclavian: 'subclavius', sigmoid: 'sigmoideus',
    parathyroid: 'parathyroideus', coronary: 'coronarius',
    meningeal: 'meningeus', saphenous: 'saphenus', nutrient: 'nutricius',
    communicating: 'communicans', ascending: 'ascendens',
    descending: 'descendens', recurrent: 'recurrens', perforating: 'perforans',
    interosseous: 'interosseus', annular: 'anularis', glenoid: 'glenoidalis',
    sphenoid: 'sphenoidalis', ethmoid: 'ethmoidalis', hyoid: 'hyoideus',
    arytenoid: 'arytenoideus', cricoid: 'cricoideus', thyroid: 'thyroideus',
    pterygoid: 'pterygoideus', xiphoid: 'xiphoideus', sesamoid: 'sesamoideus',
    coracoid: 'coracoideus', cuboid: 'cuboideus', scaphoid: 'scaphoideus',
    pisiform: 'pisiformis', cuneiform: 'cuneiformis', cruciform: 'cruciformis',
    abducens: 'abducens', oculomotor: 'oculomotorius', trochlear: 'trochlearis',
    trigeminal: 'trigeminus', vestibulocochlear: 'vestibulocochlearis',
    glossopharyngeal: 'glossopharyngeus', hypoglossal: 'hypoglossus',
    vagus: 'vagus', canine: 'caninus', incisor: 'incisivus', molar: 'molaris',
    premolar: 'premolaris', first: 'primus', second: 'secundus',
    third: 'tertius', fourth: 'quartus', fifth: 'quintus', sixth: 'sextus',
    seventh: 'septimus', eighth: 'octavus', ninth: 'nonus', tenth: 'decimus',
    eleventh: 'undecimus', twelfth: 'duodecimus', innermost: 'intimus',
    supreme: 'supremus', main: 'principalis', free: 'liber',
    white: 'albus', red: 'ruber', soft: 'mollis', hard: 'durus',
    cavernous: 'cavernosus', spongy: 'spongiosus', tendinous: 'tendineus',
    subtendinous: 'subtendineus', fibrous: 'fibrosus', serous: 'serosus',
    mucous: 'mucosus', venous: 'venosus', arterial: 'arteriosus',
    nervous: 'nervosus', bony: 'osseus', cartilaginous: 'cartilagineus',
    thigh: 'femoris', leg: 'cruris', arm: 'brachii', forearm: 'antebrachii',
    hand: 'manus', foot: 'pedis', wrist: 'carpi', ankle: 'tarsi',
    knee: 'genus', elbow: 'cubiti', shoulder: 'humeri', head: 'capitis',
    neck: 'colli', digit: 'digiti', thumb: 'pollicis', eyeball: 'bulbi',
    eyelid: 'palpebrae', skin: 'cutis', mouth: 'oris', auricle: 'auriculae',
    'gastro-omental': 'gastroomentalis', 'thoraco-acromial': 'thoracoacromialis',
    'crico-arytenoid': 'cricoarytenoideus', 'thyro-arytenoid': 'thyroarytenoideus',
    'ary-epiglottic': 'aryepiglotticus', 'humero-ulnar': 'humeroulnaris',
    'radio-ulnar': 'radioulnaris', 'pubo-analis': 'puboanalis',
    'hemi-azygos': 'hemiazygos', azygos: 'azygos',
    'infra-orbital': 'infraorbitalis', 'supra-orbital': 'supraorbitalis',
    'parieto-occipital': 'parietooccipitalis',
    'temporo-occipital': 'temporooccipitalis',
    'coraco-acromial': 'coracoacromialis', 'ilio-inguinal': 'ilioinguinalis',
    iliac: 'iliacus', obturator: 'obturatorius', lumbrical: 'lumbricalis', rhomboid: 'rhomboideus', cardiac: 'cardiacus', coeliac: 'coeliacus',
    celiac: 'coeliacus', anal: 'analis', oral: 'oralis', parotid: 'parotideus',
    intercuneiform: 'intercuneiformis', investing: 'investiens',
    salivatory: 'salivatorius', olfactory: 'olfactorius',
    ejaculatory: 'ejaculatorius', vermiform: 'vermiformis',
    lentiform: 'lentiformis', ulnopisiform: 'ulnopisiformis',
    sensory: 'sensorius', suspensory: 'suspensorius', alar: 'alaris',
    hypochondriac: 'hypochondriacus', subdivision: 'subdivisio',
    midbrain: 'mesencephalon', eyebrow: 'supercilium', wing: 'ala',
    fibres: 'fibrae', fibers: 'fibrae', eyelashes: 'cilia',
    pyramid: 'pyramis', chiasm: 'chiasma', roots: 'radices',
    'abd.': 'abductor', 'ext.': 'extensor', 'ant.': 'anterior',
    'post.': 'posterior', with: 'cum', and: 'et',
    'meso-appendix': 'mesoappendicularis', 'non-coronary': 'non coronarius'
  };
  /* كلمات مضاف إليه جاهزة لا تُطابَق كصفة */
  var GENITIVE = {};
  ('abdominis carotis coxae antebrachii cruris brachii femoris digitorum ' +
   'digiti pollicis hallucis carpi indicis minimi manus pedis capitis colli ' +
   'cervicis thoracis dorsi oris oculi auriculae scapulae anguli supercilii ' +
   'labii septi nasi palpebrae retinae penis cutis hepatis pulmonis renis ' +
   'cordis thymi humeri radii ulnae tibiae fibulae claviculae mandibulae ' +
   'maxillae aortae venae arteriae nervi musculi ligamenti articulationis ' +
   'ossis partis corporis radicis rami trunci ductus sinus plexus canalis ' +
   'marginis tendinis cartilaginis regionis faciei basis apicis corticis ' +
   'vasis cornus genus dentis bronchi menisci labri disci segmenti lobi ' +
   'ventris divisionis commissurae camerae valvae cuspidis glandulae nodi ' +
   'bursae fasciae capsulae membranae vaginae sulci gyri nuclei funiculi ' +
   'tuberculi cristae lineae spinae fossae incisurae fissurae laminae plicae ' +
   'caudae fundi septi strati spatii atrii organi textus parietis cavitatis ' +
   'tuberositatis eminentiae prominentiae aperturae foraminis ganglii ' +
   'aponeurosis retinaculi plantae palmae trigoni vertebrae costae pelvis ' +
   'sacri cranii sterni lienis vesicae ureteris prostatae testis ovarii ' +
   'uteri bulbi corneae iridis lentis pupillae tarsi cubiti calcis ' +
   'bicipitis tricipitis quadrati deltoidei trapezii masseteris piriformis ' +
   'obturatoris glutei psoatis iliaci sartorii gracilis solei gastrocnemii ' +
   'poplitei anconei brachioradialis supinatoris pronatoris flexoris ' +
   'extensoris abductoris adductoris levatoris depressoris sphincteris ' +
   'tensoris lumborum costarum breves longi ani tympani cerebri cerebelli thalami digitorum hallucis pollicis carpi indicis ' +
   'minimi manus pedis capitis colli thoracis dorsi oris oculi nasi labii ' +
   'septi anguli supercilii scapulae auriculae palpebrae retinae penis cutis'
  ).split(' ').forEach(function (w) { GENITIVE[w] = 1; });
  /* أسماء عضلات فعلية بلا كلمة muscle: تُسبق بـ musculus */
  var MUSCLE_STEM = {};
  ('flexor extensor abductor adductor pronator supinator levator depressor ' +
   'opponens rotator tensor sphincter dilator constrictor corrugator ' +
   'brachioradialis gastrocnemius soleus sartorius gracilis bucinator ' +
   'buccinator risorius mentalis nasalis procerus frontalis occipitalis ' +
   'platysma anconeus popliteus piriformis iliacus psoas deltoid trapezius ' +
   'latissimus rhomboid serratus pectoralis gluteus vastus biceps triceps ' +
   'quadriceps semitendinosus semimembranosus plantaris lumbrical lumbricals ' +
   'interossei masseter temporalis pterygoid digastric mylohyoid geniohyoid ' +
   'stylohyoid sternohyoid omohyoid sternothyroid thyrohyoid ' +
   'sternocleidomastoid scalenus longus splenius iliocostalis longissimus ' +
   'spinalis semispinalis multifidus rotatores interspinales ' +
   'intertransversarii levatores quadratus obturator gemellus coccygeus ' +
   'iliococcygeus pubococcygeus genioglossus hyoglossus palatopharyngeus ' +
   'stylopharyngeus orbicularis zygomaticus pyramidalis subclavius ' +
   'subscapularis supraspinatus infraspinatus teres brachialis ' +
   'coracobrachialis fibularis tibialis rectus obliquus transversus ' +
   'arytenoid cricothyroid thyroarytenoid iliopsoas pectineus'
  ).split(' ').forEach(function (w) { MUSCLE_STEM[w] = 1; });
  /* استثناءات قياسية معروفة (اسم كامل -> TA) */
  var EXCEPTION = {
    'common carotid artery': 'arteria carotis communis',
    'internal carotid artery': 'arteria carotis interna',
    'external carotid artery': 'arteria carotis externa',
    'superior vena cava': 'vena cava superior',
    'inferior vena cava': 'vena cava inferior',
    'abdominal aorta': 'pars abdominalis aortae',
    'ascending aorta': 'pars ascendens aortae',
    'descending aorta': 'pars descendens aortae',
    'thoracic aorta': 'pars thoracica aortae',
    'aortic arch': 'arcus aortae',
    'pulmonary trunk': 'truncus pulmonalis',
    'brachiocephalic trunk': 'truncus brachiocephalicus',
    'hip joint': 'articulatio coxae',
    'shoulder joint': 'articulatio humeri',
    'elbow joint': 'articulatio cubiti',
    'wrist joint': 'articulatio radiocarpalis',
    'knee joint': 'articulatio genus',
    'ankle joint': 'articulatio talocruralis',
    'temporomandibular joint': 'articulatio temporomandibularis',
    'sacroiliac joint': 'articulatio sacroiliaca',
    'sternoclavicular joint': 'articulatio sternoclavicularis',
    'acromioclavicular joint': 'articulatio acromioclavicularis',
    'acetabular labrum': 'labrum acetabuli',
    'glenoid labrum': 'labrum glenoidale',
    'medial meniscus': 'meniscus medialis',
    'lateral meniscus': 'meniscus lateralis',
    'flexor retinaculum of wrist': 'retinaculum musculorum flexorum manus',
    'extensor retinaculum of wrist': 'retinaculum musculorum extensorum manus',
    'flexor retinaculum of ankle': 'retinaculum musculorum flexorum pedis',
    'superior extensor retinaculum of ankle': 'retinaculum musculorum extensorum superius pedis',
    'inferior extensor retinaculum of ankle': 'retinaculum musculorum extensorum inferius pedis',
    'ligament of head of femur': 'ligamentum capitis femoris',
    'transverse ligament of knee': 'ligamentum transversum genus',
    'urinary bladder': 'vesica urinaria',
    'gallbladder': 'vesica biliaris',
    'kidney': 'ren', 'liver': 'hepar', 'spleen': 'lien',
    'mandible': 'mandibula', 'eyeball': 'bulbus oculi',
    'spinal cord': 'medulla spinalis',
    'cauda equina': 'cauda equina',
    'ductus deferens': 'ductus deferens',
    'ascending colon': 'colon ascendens',
    'descending colon': 'colon descendens',
    'transverse colon': 'colon transversum',
    'sigmoid colon': 'colon sigmoideum',
    'small intestine': 'intestinum tenue',
    'large intestine': 'intestinum crassum',
    'greater omentum': 'omentum majus',
    'lesser omentum': 'omentum minus',
    'lacrimal sac': 'saccus lacrimalis',
    'lacrimal lake': 'lacus lacrimalis',
    'lacrimal canaliculus': 'canaliculus lacrimalis',
    'nasolacrimal duct': 'ductus nasolacrimalis',
    'auditory tube': 'tuba auditiva',
    'eustachian tube': 'tuba auditiva',
    'nerve to mylohyoid muscle': 'nervus mylohyoideus',
    'nerve to mylohyoid': 'nervus mylohyoideus',
    'bucinator': 'musculus buccinator',
    'buccinator': 'musculus buccinator',
    'platysma': 'platysma',
    'diaphragm': 'diaphragma',
    'tensor fasciae latae': 'musculus tensor fasciae latae',
    'fascia lata': 'fascia lata',
    'linea alba': 'linea alba',
    'palmar aponeurosis': 'aponeurosis palmaris',
    'plantar aponeurosis': 'aponeurosis plantaris',
    'epicranial aponeurosis': 'aponeurosis epicranialis',
    'iliotibial tract': 'tractus iliotibialis',
    'calcaneal tendon': 'tendo calcaneus',
    'achilles tendon': 'tendo calcaneus',
    'common tendinous ring': 'anulus tendineus communis',
    'superior tarsus': 'tarsus superior palpebrae',
    'inferior tarsus': 'tarsus inferior palpebrae',
    'dorsum of foot': 'dorsum pedis',
    'dorsum of hand': 'dorsum manus',
    'sole of foot': 'planta pedis',
    'angle of mouth': 'angulus oris',
    'gluteal region of skin': 'regio glutealis',
    'dorsum of foot skin': 'cutis dorsi pedis',
    'sole of foot skin': 'cutis plantae pedis',
    'corona ciliaris': 'corona ciliaris',
    'free taenia': 'taenia libera',
    'mesocolic taenia': 'taenia mesocolica',
    'omental taenia': 'taenia omentalis',
    'left coronary leaflet': 'cuspis coronaria sinistra',
    'right coronary leaflet': 'cuspis coronaria dextra',
    'non-coronary leaflet': 'cuspis non coronaria',
    'non coronary leaflet': 'cuspis non coronaria',
    'common flexor tendon sheath': 'vagina communis musculorum flexorum',
    'common extensor tendon sheath': 'vagina communis musculorum extensorum',
    'set of facial hairs': 'pili faciei',
    'infrapatellar fat pad': 'corpus adiposum infrapatellare',
    'central canal': 'canalis centralis',
    'auditory tube': 'tuba auditiva',
    'nasopharynx': 'pars nasalis pharyngis',
    'oropharynx': 'pars oralis pharyngis',
    'laryngopharynx': 'pars laryngea pharyngis',
    'mesocolon': 'mesocolon', 'falx cerebri': 'falx cerebri',
    'pons': 'pons', 'atlas': 'atlas', 'stapes': 'stapes',
    'telencephalon': 'telencephalon', 'perionyx': 'eponychium', 'glans penis': 'glans penis',
    'white matter of telencephalon': 'substantia alba telencephali',
    'triangle of auscultation': 'trigonum auscultationis',
    'tubercle of upper lip': 'tuberculum labii superioris',
    'orbital sulci h-shaped orbital sulci': 'sulci orbitales',
    'tendon sheath - abd. pollicis longus - ext. pollicis brevis':
      'vagina tendinis musculi abductoris pollicis longi et musculi extensoris pollicis brevis',
    'tendon sheath of extensors carpi radialis':
      'vagina tendinis musculorum extensorum carpi radialium'
  };
  /* مضاف إليه عبارات لا تُشتق من HEAD وحده */
  var GEN_PHRASE = {
    hand: 'manus', foot: 'pedis', wrist: 'carpi', ankle: 'tarsi',
    knee: 'genus', elbow: 'cubiti', hip: 'coxae', shoulder: 'humeri',
    arm: 'brachii', forearm: 'antebrachii', leg: 'cruris', thigh: 'femoris',
    head: 'capitis', neck: 'colli', abdomen: 'abdominis', thorax: 'thoracis',
    chest: 'thoracis', back: 'dorsi', digit: 'digiti', digits: 'digitorum',
    finger: 'digiti', fingers: 'digitorum', thumb: 'pollicis',
    'great toe': 'hallucis', toe: 'digiti pedis', toes: 'digitorum pedis',
    femur: 'femoris', humerus: 'humeri', radius: 'radii', ulna: 'ulnae',
    tibia: 'tibiae', fibula: 'fibulae', scapula: 'scapulae',
    patella: 'patellae', talus: 'tali', calcaneus: 'calcanei',
    cuboid: 'cuboidei', navicular: 'navicularis', phalanx: 'phalangis',
    lung: 'pulmonis', eye: 'oculi', eyeball: 'bulbi oculi',
    gallbladder: 'vesicae biliaris', 'urinary bladder': 'vesicae urinariae'
  };
  /* مضاف إليه اسم رئيسي بقاعدة النهاية + استثناءات قليلة */
  var GEN_OVR = { os: 'ossis', caput: 'capitis', corpus: 'corporis',
    radix: 'radicis', margo: 'marginis', tendo: 'tendinis',
    cartilago: 'cartilaginis', regio: 'regionis', divisio: 'divisionis',
    facies: 'faciei', paries: 'parietis', apex: 'apicis', cortex: 'corticis',
    calx: 'calcis', pars: 'partis', dens: 'dentis', cuspis: 'cuspidis',
    vas: 'vasis', foramen: 'foraminis', hepar: 'hepatis', lien: 'lienis',
    ren: 'renis', coccyx: 'coccygis', pharynx: 'pharyngis',
    larynx: 'laryngis', appendix: 'appendicis', diaphragma: 'diaphragmatis',
    pancreas: 'pancreatis', ganglion: 'ganglii', cor: 'cordis',
    pulmo: 'pulmonis', gaster: 'gastris', genu: 'genus', cornu: 'cornus',
    rete: 'retis', ureter: 'ureteris', trochanter: 'trochanteris',
    cavitas: 'cavitatis', tuberositas: 'tuberositatis', iris: 'iridis',
    lens: 'lentis', naris: 'naris', phalanx: 'phalangis',
    ductus: 'ductus', sinus: 'sinus', plexus: 'plexus', processus: 'processus',
    recessus: 'recessus', tractus: 'tractus', textus: 'textus',
    arcus: 'arcus', canalis: 'canalis', basis: 'basis', pelvis: 'pelvis',
    testis: 'testis', cutis: 'cutis', aponeurosis: 'aponeurosis',
    anastomosis: 'anastomosis', penis: 'penis' };
  function genNoun(latin, plural) {
    if (plural) {
      if (latin === 'ossa') return 'ossium';
      if (latin === 'partes') return 'partium';
      if (latin === 'dentes') return 'dentium';
      if (latin === 'facies') return 'facierum';
      if (latin === 'processus') return 'processuum';
      if (latin === 'ductus') return 'ductuum';
      if (latin === 'vasa') return 'vasorum';
      if (/ae$/.test(latin)) return latin.slice(0, -2) + 'arum';
      if (/i$/.test(latin)) return latin.slice(0, -1) + 'orum';
      if (/a$/.test(latin)) return latin.slice(0, -1) + 'orum';
      if (/es$/.test(latin)) return latin.slice(0, -2) + 'ium';
      return latin;
    }
    if (GEN_OVR[latin]) return GEN_OVR[latin];
    if (/a$/.test(latin)) return latin.slice(0, -1) + 'ae';
    if (/um$/.test(latin)) return latin.slice(0, -2) + 'i';
    if (/us$/.test(latin)) return latin.slice(0, -2) + 'i';
    if (/o$/.test(latin)) return latin + 'nis';
    if (/is$/.test(latin)) return latin;
    return latin;
  }
  /* موضع/عمق/جهة: تُرتَّب بعد صفات الوصف والمنطقة والحجم */
  var POSITION = {
    anterior: 1, posterior: 1, superior: 1, inferior: 1, medialis: 1,
    lateralis: 1, internus: 1, externus: 1, superficialis: 1, profundus: 1,
    dexter: 1, sinister: 1, proximalis: 1, distalis: 1, dorsalis: 1,
    ventralis: 1, cranialis: 1, caudalis: 1, intermedius: 1, medius: 1
  };
  var QUALITY = {};
  ('rectus obliquus transversus cruciatus collateralis circumflexus cutaneus ' +
   'cavus longitudinalis anularis cruciformis fibrosus synovialis papillaris ' +
   'segmentalis lobaris coronarius meningeus alveolaris saphenus suralis ' +
   'communicans ascendens descendens recurrens perforans nutricius ' +
   'interosseus intermuscularis subcutaneus proprius accessorius communis'
  ).split(' ').forEach(function (w) { QUALITY[w] = 1; });
  var SIZE = {};
  ('major minor maximus medius minimus longus brevis latissimus magnus'
  ).split(' ').forEach(function (w) { SIZE[w] = 1; });
  var ACTION_NOUN = {
    flexor: 1, extensor: 1, abductor: 1, adductor: 1, levator: 1,
    depressor: 1, opponens: 1, pronator: 1, supinator: 1, rotator: 1,
    tensor: 1, dilator: 1, sphincter: 1, constrictor: 1, corrugator: 1
  };

  function isCode(w) {
    return /^[IVXLCDM]+$/.test(w) || /^[A-Z]\d/.test(w) ||
      /^[A-Z][IVXLCDM]+$/.test(w) || /^\d+$/.test(w) ||
      /^[A-Z]\d+-[A-Z]\d+$/.test(w) ||
      /^[A-Z][IVXLCDM]+\+[A-Z][IVXLCDM]+$/.test(w);
  }
  function agree(word, gender, plural) {
    var w = String(word || '').toLowerCase();
    if (!w || GENITIVE[w] || isCode(w.toUpperCase())) return w;
    if (w === 'dexter') return plural
      ? (gender === 'f' ? 'dextrae' : gender === 'n' ? 'dextra' : 'dextri')
      : (gender === 'f' ? 'dextra' : gender === 'n' ? 'dextrum' : 'dexter');
    if (w === 'sinister') return plural
      ? (gender === 'f' ? 'sinistrae' : gender === 'n' ? 'sinistra' : 'sinistri')
      : (gender === 'f' ? 'sinistra' : gender === 'n' ? 'sinistrum' : 'sinister');
    if (w === 'major') return plural
      ? (gender === 'n' ? 'majora' : 'majores')
      : (gender === 'n' ? 'majus' : 'major');
    if (w === 'minor') return plural
      ? (gender === 'n' ? 'minora' : 'minores')
      : (gender === 'n' ? 'minus' : 'minor');
    if (/(anterior|posterior|superior|inferior)$/.test(w)) {
      return plural ? (gender === 'n' ? w.replace(/ior$/, 'iora') : w.replace(/ior$/, 'iores'))
        : (gender === 'n' ? w.replace(/ior$/, 'ius') : w);
    }
    if (/(ans|ens)$/.test(w))
      return plural ? (gender === 'n' ? w.slice(0, -1) + 'tia' : w.slice(0, -1) + 'tes') : w;
    if (w === 'teres')
      return plural ? (gender === 'n' ? 'teretia' : 'teretes') : 'teres';
    if (/is$/.test(w)) /* medialis, brevis, communis, superficialis */
      return plural ? (gender === 'n' ? w.slice(0, -2) + 'ia' : w.slice(0, -2) + 'es')
        : (gender === 'n' ? w.slice(0, -2) + 'e' : w);
    if (/us$/.test(w)) {
      var s = w.slice(0, -2);
      return plural ? (gender === 'f' ? s + 'ae' : gender === 'n' ? s + 'a' : s + 'i')
        : (gender === 'f' ? s + 'a' : gender === 'n' ? s + 'um' : w);
    }
    if (/a$/.test(w)) {
      var sa = w.slice(0, -1);
      return plural ? (gender === 'f' ? sa + 'ae' : gender === 'n' ? sa + 'a' : sa + 'i')
        : (gender === 'm' ? sa + 'us' : gender === 'n' ? sa + 'um' : w);
    }
    if (/um$/.test(w)) {
      var su = w.slice(0, -2);
      return plural ? (gender === 'f' ? su + 'ae' : gender === 'n' ? su + 'a' : su + 'i')
        : (gender === 'm' ? su + 'us' : gender === 'f' ? su + 'a' : w);
    }
    if (/e$/.test(w) && gender !== 'n') return w.slice(0, -1) + 'is';
    return w;
  }
  /* صفة في المضاف إليه */
  function genAdj(word, gender, plural) {
    var w = String(word || '').toLowerCase();
    if (!w || GENITIVE[w]) return w;
    if (w === 'dexter') return plural
      ? (gender === 'f' ? 'dextrarum' : 'dextrorum')
      : (gender === 'f' ? 'dextrae' : 'dextri');
    if (w === 'sinister') return plural
      ? (gender === 'f' ? 'sinistrarum' : 'sinistrorum')
      : (gender === 'f' ? 'sinistrae' : 'sinistri');
    if (w === 'major' || w === 'minor')
      return plural ? w + 'um' : w + 'is';
    if (/(anterior|posterior|superior|inferior)$/.test(w))
      return plural ? w + 'um' : w + 'is';
    if (/(ans|ens)$/.test(w))
      return plural ? w.slice(0, -1) + 'tium' : w.slice(0, -1) + 'tis';
    if (w === 'teres') return plural ? 'teretium' : 'teretis';
    if (/is$/.test(w)) return plural ? w.slice(0, -2) + 'ium' : w;
    if (/(us|a|um)$/.test(w)) {
      var s = w.replace(/(us|a|um)$/, '');
      return plural ? (gender === 'f' ? s + 'arum' : s + 'orum')
        : (gender === 'f' ? s + 'ae' : s + 'i');
    }
    return w;
  }
  function looksLatin(w) {
    return GENITIVE[w] || MUSCLE_STEM[w] || /^(atlas|perionyx|glans|falx|pons|stapes|incus|malleus|talus|calcaneus|patella|femur|tibia|fibula|humerus|radius|ulna|scapula|clavicula|mandibula|maxilla|sternum|sacrum|coccyx|pelvis|cranium|telencephalon|mesencephalon|diencephalon|cerebellum|cerebrum|thalamus|hypothalamus|hippocampus|amygdala|insula|claustrum|putamen|pallidus|caudate|accumbens)$/.test(w) ||
      /(alis|aris|icus|ica|icum|eus|ea|eum|osus|osa|osum|ivus|iva|ivum|orius|oria|orium|ensis|formis|oides|ideus|idea|ideum|atus|ata|atum|utus|uta|utum|inus|ina|inum|anus|ana|anum|aris|ilis|ilis|ax|ex|ix|ox|ur|or|er|en|o|is|us|a|um|e)$/.test(w);
  }
  /* كلمة واحدة -> {latin, unresolved} بصفة/اسم لاتيني */
  function wordLatin(w, gender, plural, genitive) {
    var lw = w.toLowerCase();
    if (isCode(w)) return { latin: w, unresolved: null };
    if (ADJ[lw]) {
      var a = ADJ[lw];
      if (GENITIVE[a]) return { latin: a, unresolved: null, genitive: true };
      return { latin: genitive ? genAdj(a, gender, plural)
        : agree(a, gender, plural), unresolved: null, stem: a };
    }
    if (GENITIVE[lw]) return { latin: lw, unresolved: null, genitive: true };
    if (HEAD[lw]) { /* اسم رئيسي داخل عبارة: صفة/مضاف بحسب السياق */
      var h = HEAD[lw];
      return { latin: genNoun(h[0], !!h[2]), unresolved: null, noun: true, genitive: true };
    }
    if (ACTION_NOUN[lw] || MUSCLE_STEM[lw])
      return { latin: lw, unresolved: null, noun: true };
    /* لواحق إنجليزية منتظمة -> صفة لاتينية */
    var suf = null;
    if (/eal$/.test(lw)) suf = lw.slice(0, -3) + 'eus';
    else if (/al$/.test(lw) && lw.length > 4) suf = lw.slice(0, -2) + 'alis';
    else if (/ar$/.test(lw) && lw.length > 4) suf = lw.slice(0, -2) + 'aris';
    else if (/ic$/.test(lw) && lw.length > 4) suf = lw.slice(0, -2) + 'icus';
    else if (/ary$/.test(lw)) suf = lw.slice(0, -3) + 'aris';
    else if (/ous$/.test(lw)) suf = lw.slice(0, -3) + 'us';
    else if (/oid$/.test(lw)) suf = lw.slice(0, -3) + 'oideus';
    else if (/ive$/.test(lw)) suf = lw.slice(0, -3) + 'ivus';
    else if (/ant$/.test(lw)) suf = lw.slice(0, -3) + 'ans';
    else if (/ent$/.test(lw)) suf = lw.slice(0, -3) + 'ens';
    if (suf) return { latin: genitive ? genAdj(suf, gender, plural)
      : agree(suf, gender, plural), unresolved: null, stem: suf };
    if (lw.indexOf('-') > 0) { /* مركّب بواصلة: thoraco-acromial */
      var joined = lw.replace(/-/g, '');
      var rj = wordLatin(joined, gender, plural, genitive);
      if (!rj.unresolved) return rj;
    }
    if (looksLatin(lw))
      return { latin: genitive ? genAdj(lw, gender, plural)
        : agree(lw, gender, plural), unresolved: null, stem: lw };
    return { latin: lw, unresolved: lw };
  }
  function orderAdjectives(items) {
    /* items: [{latin, stem, genitive, noun}] — موضع/عمق أخيرًا قبل المضاف */
    return items.map(function (it, i) {
      var cls = it.genitive ? 4
        : (it.stem && POSITION[it.stem]) ? 3
        : (it.stem && SIZE[it.stem]) ? 2
        : (it.stem && QUALITY[it.stem]) ? 0 : 1;
      return { it: it, cls: cls, i: i };
    }).sort(function (a, b) { return a.cls - b.cls || a.i - b.i; })
      .map(function (x) { return x.it; });
  }
  function convertRest(words, gender, plural, genitive) {
    var items = [], unresolved = [];
    words.forEach(function (w) {
      if (w.toLowerCase() === 'of' || w.toLowerCase() === 'the') return;
      if (w.toLowerCase() === 'and') { items.push({ latin: 'et' }); return; }
      var r = wordLatin(w, gender, plural, genitive);
      if (r.unresolved) unresolved.push(r.unresolved);
      items.push(r);
    });
    return { items: items, unresolved: unresolved };
  }
  function joinItems(items) {
    return items.map(function (i) { return i.latin; }).filter(Boolean).join(' ');
  }

  /* عبارة بلا «of»: اسم رئيسي أخيرًا أو عضلة فعلية أو لاتيني الأصل */
  function phraseLatin(phrase, opts) {
    opts = opts || {};
    var words = phrase.split(' ').filter(Boolean);
    if (!words.length) return { latin: '', unresolved: [], head: null };
    var codes = [];
    while (words.length && isCode(words[words.length - 1]))
      codes.unshift(words.pop());
    if (!words.length)
      return { latin: codes.join(' '), unresolved: [], head: null };
    var last = words[words.length - 1].toLowerCase();
    var head = HEAD[last];
    if (head && words.length > 1) {
      var rest = convertRest(words.slice(0, -1), head[1], !!head[2], false);
      var ordered = orderAdjectives(rest.items);
      return { latin: head[0] + (ordered.length ? ' ' + joinItems(ordered) : '') +
          (codes.length ? ' ' + codes.join(' ') : ''),
        unresolved: rest.unresolved, head: head[0], gender: head[1],
        plural: !!head[2] };
    }
    if (head && words.length === 1)
      return { latin: head[0] + (codes.length ? ' ' + codes.join(' ') : ''),
        unresolved: [], head: head[0], gender: head[1], plural: !!head[2] };
    var first = words[0].toLowerCase();
    if (MUSCLE_STEM[first] || ACTION_NOUN[first]) {
      var pluralM = /^(interossei|lumbricals|rotatores|interspinales|intertransversarii|levatores)$/.test(first) ||
        words.some(function (w) { return w.toLowerCase() === 'muscles'; });
      var restM = convertRest(words, 'm', pluralM, false);
      /* كلمة muscles داخل العبارة لا تتكرر */
      restM.items = restM.items.filter(function (i) {
        return i.latin !== 'musculi' && i.latin !== 'musculus'; });
      return { latin: (pluralM ? 'musculi ' : 'musculus ') + joinItems(restM.items) +
          (codes.length ? ' ' + codes.join(' ') : ''),
        unresolved: restM.unresolved, head: pluralM ? 'musculi' : 'musculus',
        gender: 'm', plural: pluralM };
    }
    /* صفات فقط بلا اسم رئيسي (مثل medial meniscus عولج أعلاه) أو لاتيني */
    var all = convertRest(words, opts.gender || 'm', !!opts.plural, false);
    var latin = joinItems(orderAdjectives(all.items));
    return { latin: latin + (codes.length ? ' ' + codes.join(' ') : ''),
      unresolved: all.unresolved, head: null,
      latinOrigin: !all.unresolved.length &&
        words.every(function (w) { return !ADJ[w.toLowerCase()]; }) };
  }
  /* عبارة في المضاف إليه: «left lung» -> pulmonis sinistri */
  function genitivePhrase(phrase) {
    var words = phrase.split(' ').filter(Boolean);
    var codes = [];
    while (words.length && isCode(words[words.length - 1]))
      codes.unshift(words.pop());
    var done = function (r) {
      if (codes.length) r.latin = (r.latin + ' ' + codes.join(' ')).trim();
      return r;
    };
    if (!words.length) return done({ latin: '', unresolved: [] });
    var key = words.join(' ').toLowerCase();
    if (GEN_PHRASE[key]) return done({ latin: GEN_PHRASE[key], unresolved: [] });
    var ofAt = words.map(function (w) { return w.toLowerCase(); }).indexOf('of');
    if (ofAt > 0) { /* head of femur -> capitis femoris */
      var leftG = genitivePhrase(words.slice(0, ofAt).join(' '));
      var rightG = genitivePhrase(words.slice(ofAt + 1).join(' '));
      return done({ latin: (leftG.latin + ' ' + rightG.latin).trim(),
        unresolved: leftG.unresolved.concat(rightG.unresolved) });
    }
    var last = words[words.length - 1].toLowerCase();
    var head = HEAD[last];
    if (head) {
      var rest = convertRest(words.slice(0, -1), head[1], !!head[2], true);
      var genHead = genNoun(head[0], !!head[2]);
      var ordered = orderAdjectives(rest.items);
      return done({ latin: genHead + (ordered.length ? ' ' + joinItems(ordered) : ''),
        unresolved: rest.unresolved });
    }
    if (words.length === 1 && GEN_PHRASE[last])
      return done({ latin: GEN_PHRASE[last], unresolved: [] });
    /* اسم عضلة/تركيب لاتيني: musculi + مضاف إليه الاسم */
    var first = words[0].toLowerCase();
    if (MUSCLE_STEM[first] || ACTION_NOUN[first]) {
      var rest2 = words.map(function (w) {
        var lw = w.toLowerCase();
        if (lw === 'muscle' || lw === 'muscles') return null;
        if (GENITIVE[lw]) return { latin: lw };
        var ovr = { biceps: 'bicipitis', triceps: 'tricipitis',
          quadriceps: 'quadricipitis', deltoid: 'deltoidei',
          trapezius: 'trapezii', masseter: 'masseteris',
          obturator: 'obturatoris', psoas: 'psoatis', iliacus: 'iliaci',
          sartorius: 'sartorii', gracilis: 'gracilis', soleus: 'solei',
          gastrocnemius: 'gastrocnemii', popliteus: 'poplitei',
          anconeus: 'anconei', piriformis: 'piriformis',
          infraspinatus: 'infraspinati', supraspinatus: 'supraspinati',
          subscapularis: 'subscapularis', teres: 'teretis' };
        if (ovr[lw]) return { latin: ovr[lw] };
        if (ACTION_NOUN[lw]) return { latin: lw.replace(/or$/, 'oris') };
        if (ADJ[lw]) return { latin: genAdj(ADJ[lw], 'm', false) };
        if (looksLatin(lw)) return { latin: genAdj(lw, 'm', false) };
        return { latin: lw, unresolved: lw };
      }).filter(Boolean);
      return done({ latin: 'musculi ' + joinItems(rest2),
        unresolved: rest2.filter(function (i) { return i.unresolved; })
          .map(function (i) { return i.unresolved; }) });
    }
    var all = convertRest(words, 'm', false, true);
    return done({ latin: joinItems(orderAdjectives(all.items)),
      unresolved: all.unresolved });
  }

  function clean(en) {
    return String(en || '').replace(/[()]/g, ' ').replace(/\*/g, '').replace(/[.']+$/g, '').replace(/'/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  /* الاسم اللاتيني: {latin, derived, basis, complete, unresolved, head} */
  function latinOf(en, opts) {
    opts = opts || {};
    var name = clean(en);
    if (!name) return null;
    var lower = name.toLowerCase();
    if (EXCEPTION[lower])
      return { latin: EXCEPTION[lower], derived: true, basis: 'exception',
        complete: true, unresolved: [], head: EXCEPTION[lower].split(' ')[0] };
    var words = name.split(' ');
    var lowers = words.map(function (w) { return w.toLowerCase(); });
    var toAt = lowers.indexOf('to');
    if (toAt > 0 && lowers[0] === 'nerve') { /* nerve to X */
      var gTo = genitivePhrase(words.slice(toAt + 1).join(' '));
      var latTo = 'nervus ' + (gTo.latin.indexOf('musculi ') === 0
        ? gTo.latin : 'musculi ' + gTo.latin);
      return { latin: latTo.trim(), derived: true, basis: 'rule',
        complete: !gTo.unresolved.length, unresolved: gTo.unresolved,
        head: 'nervus' };
    }
    var ofAt = lowers.indexOf('of');
    if (ofAt > 0) {
      var left = words.slice(0, ofAt).join(' ');
      var right = words.slice(ofAt + 1).join(' ');
      var lp = phraseLatin(left, opts);
      var gp = genitivePhrase(right);
      var unresolved = lp.unresolved.concat(gp.unresolved);
      /* مفعول عضلة الفعل قبل صفة العمق: flexor digitorum superficialis
         يبقى كما هو لأن الاسم كله بلا of؛ هنا المضاف أخيرًا قياسيًا */
      return { latin: (lp.latin + ' ' + gp.latin).trim(), derived: true,
        basis: 'rule', complete: !unresolved.length,
        unresolved: unresolved, head: lp.head };
    }
    var p = phraseLatin(name, opts);
    if (p.head || !p.latinOrigin)
      return { latin: p.latin, derived: true, basis: 'rule',
        complete: !p.unresolved.length, unresolved: p.unresolved,
        head: p.head };
    /* اسم لاتيني الأصل أصلًا (femur, tibia, corona ciliaris...) */
    return { latin: p.latin, derived: false, basis: 'latin-origin',
      complete: true, unresolved: [], head: null };
  }
  function forPart(part) {
    if (!part) return null;
    var en = part.en || part.concept || part.name || '';
    var l = latinOf(en, { system: part.system, type: part.type });
    if (!l) return null;
    /* عضلة حقيقية باسم لاتيني مفرد: musculus + الاسم (إلا platysma) */
    if (!l.derived && part.system === 'muscles' &&
        !/tendon|fascia|bursa|retinaculum|aponeurosis|septum|sheath|ligament|capsule|membrane|trochlea|tarsus|linea alba|arch/i.test(en) &&
        l.latin !== 'platysma' && l.latin !== 'diaphragma') {
      l = { latin: 'musculus ' + l.latin, derived: true, basis: 'rule',
        complete: true, unresolved: [], head: 'musculus' };
    }
    var noteAr = l.basis === 'exception'
      ? 'اسم لاتيني قياسي معروف (Terminologia Anatomica).'
      : l.basis === 'latin-origin'
        ? 'الاسم لاتيني الأصل كما هو في المصدر.'
        : l.complete
          ? 'صياغة لاتينية بقواعد Terminologia Anatomica من اسم المصدر.'
          : 'صياغة لاتينية جزئية بقواعد TA؛ بقيت كما هي كلمات لم تطابقها قاعدة: ' +
            l.unresolved.join('، ') + '.';
    return { latin: l.latin, derived: l.derived, basis: l.basis,
      complete: l.complete, unresolved: l.unresolved, noteAr: noteAr,
      textAr: 'اللاتيني: ' + l.latin + '.' };
  }
  return { latinOf: latinOf, forPart: forPart, agree: agree,
    version: 'v10' };
});
