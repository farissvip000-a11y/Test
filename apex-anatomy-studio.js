/* APEX Anatomy Studio v5.307 (v5.303 tray/drawers; v5.307 Fariss fixes: rebuild on system switch, single compact card, old studio dissolved, anatomical tray icons) — tray/drawers/coloring/customize over the existing
   BodyParts3D viewer. No existing control is removed: original bars/buttons are
   MOVED into drawers. Names stay English, tap-only (viewer rule untouched).
   Coloring: R0 classification map (2,462 items) applied at runtime; modes
   realistic (default — real ivory bone, Fariss: «ألوان العظم حقيقية أهم شيء»)
   / educational / mono. Offline: this file is
   precached critical; anatomy cache untouched. */
(function () {
  'use strict';
  var LS = 'apex.anatomy.studio.v1';
  var prefs = { mode: 'real', modeChosen: false, order: ['systems', 'layers', 'tools'], hidden: {}, focus: false, stageMode: 'explore' };
  try { var p = JSON.parse(localStorage.getItem(LS) || '{}'); if (p && p.order) { prefs = Object.assign(prefs, p); if (!p.modeChosen) prefs.mode = 'real'; } } catch (e) {}
  /* Fariss 2026-12-28 calm bar: exactly four tray buttons, regions live inside Systems. */
  prefs.order = prefs.order.filter(function (id) { return ['systems','layers','tools'].indexOf(id) >= 0; });
  ['systems','layers','tools'].forEach(function (id) { if (prefs.order.indexOf(id) < 0) prefs.order.push(id); }); /* saved 'edu' from before this default was never an explicit choice */
  function save() { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (e) {} }
  var CLASS = {"cats":["artery","bone","cardiovascular","cartilage","digestive","endocrine","female-hra","heart","ligament","lower-exact","lymphatic","muscle","nerve","respiratory","sensory","skin","urinary","vein"],"pal":{"digestive":"#d98a5f","bone":"#ead9b8","nerve":"#e6d28a","ligament":"#d9b96a","sensory":"#7fb3c8","muscle":"#b03a36","endocrine":"#b08cc4","artery":"#d64541","heart":"#8e2f2f","vein":"#3a5f9e","cardiovascular":"#c94f4f","cartilage":"#bcd6e8","respiratory":"#86b8b0","lymphatic":"#7fbc8a","skin":"#d9a37e","urinary":"#9a8cc4","lower-exact":"#7aa2c9"},"m":{"gingiva of upper jaw":[4,-1,-1],"gingiva of lower jaw":[4,15,6],"lower first secondary molar tooth":[1,16,2],"lower first secondary premolar tooth":[1,17,-7],"lower second secondary molar tooth":[1,5,-11],"lower second secondary premolar tooth":[1,10,-3],"lower central secondary incisor tooth":[1,17,2],"lower lateral secondary incisor tooth":[1,2,-4],"lower secondary canine tooth":[1,18,0],"upper first secondary molar tooth":[1,4,-6],"upper first secondary premolar tooth":[1,9,10],"upper second secondary molar tooth":[1,-16,4],"upper second secondary premolar tooth":[1,-16,9],"upper central secondary incisor tooth":[1,0,-1],"upper lateral secondary incisor tooth":[1,-5,-7],"upper secondary canine tooth":[1,-14,4],"anterior chamber of eyeball":[14,13,11],"anterior ethmoidal nerve":[12,-14,8],"check ligament of lateral rectus":[8,-12,-12],"choroid":[1,-8,4],"corona ciliaris":[14,9,-8],"ciliary ganglion":[12,-14,-11],"cornea":[1,11,-6],"frontal nerve":[12,-14,-8],"common tendinous ring":[11,-4,2],"check ligament of medial rectus":[8,-10,-12],"inferior branch of oculomotor nerve":[12,-16,5],"inferior oblique":[11,-1,5],"inferior rectus":[11,-3,4],"infratrochlear nerve":[12,-7,-3],"iris":[1,11,11],"lacrimal canaliculus":[14,-1,-1],"lacrimal gland":[1,-10,10],"lacrimal nerve":[12,18,-6],"lacrimal lake":[14,-11,5],"nasolacrimal duct":[14,7,-1],"lateral rectus":[11,13,-9],"lens":[1,1,7],"levator palpebrae superioris":[11,9,10],"medial rectus":[11,12,-2],"lacrimal sac":[14,-10,-4],"nasociliary nerve":[12,14,3],"communicating branch of nasociliary nerve with left ciliary ganglion":[12,-8,2],"ophthalmic nerve":[12,9,-6],"optic nerve":[12,-2,4],"posterior ethmoidal nerve":[12,16,-9],"optic part of retina":[14,3,-6],"sclera":[1,-14,-5],"long ciliary nerve":[12,-5,6],"subdivision of parasympathetic nervous system":[12,6,-10],"suspensory ligament of lens":[8,17,-7],"superior branch of oculomotor nerve":[12,-8,-4],"superior oblique":[11,-4,10],"superior rectus":[11,8,4],"tarsal plate of upper eyelid":[14,12,2],"supra-orbital nerve":[12,0,7],"supratrochlear nerve":[12,-14,12],"tarsal plate of lower eyelid":[14,-8,4],"trochlea of superior oblique":[8,-2,-10],"trochlear nerve":[12,-7,4],"vitreous body":[1,9,9],"tendon of levator palpebrae superioris":[8,-9,4],"communicating branch of nasociliary nerve with right ciliary ganglion":[12,13,4],"first lumbrical of foot":[11,4,0],"first plantar interosseous of foot":[11,15,-3],"second lumbrical of foot":[11,-12,10],"second plantar interosseous of foot":[11,1,12],"third lumbrical of foot":[11,14,12],"third plantar interosseous of foot":[11,4,-11],"fourth lumbrical of foot":[11,-3,-5],"abductor digiti minimi of foot":[11,17,-10],"flexor digiti minimi brevis of foot":[11,-11,3],"interosseous membrane of leg":[8,1,1],"lateral head of flexor hallucis brevis":[11,17,9],"lateral head of gastrocnemius":[11,-4,5],"long head of biceps femoris":[11,10,1],"medial head of flexor hallucis brevis":[11,-17,8],"medial head of gastrocnemius":[11,-13,6],"oblique head of adductor hallucis":[11,-9,-3],"opponens digiti minimi of foot":[11,8,-8],"abductor hallucis":[11,4,10],"adductor brevis":[11,3,-11],"adductor longus":[11,-15,4],"adductor magnus":[11,4,0],"adductor minimus":[11,5,7],"calcaneal tendon":[8,-11,-8],"extensor digitorum longus":[11,4,1],"extensor hallucis brevis":[11,-12,1],"extensor hallucis longus":[11,-6,11],"fibularis brevis":[11,3,10],"fibularis longus":[11,-7,4],"fibularis tertius":[11,7,7],"flexor accessorius":[11,-12,5],"flexor digitorum brevis":[11,-7,-1],"flexor digitorum longus":[11,6,6],"flexor hallucis longus":[11,-2,-7],"gemellus inferior":[11,9,-11],"gemellus superior":[11,-14,3],"gluteus maximus":[11,-13,8],"gluteus medius":[11,-16,12],"gluteus minimus":[11,-7,7],"gracilis":[11,15,12],"iliacus":[11,-2,-11],"iliotibial tract":[12,14,9],"long plantar ligament":[8,-14,-5],"obturator externus":[11,12,8],"obturator internus":[11,14,-1],"pectineus":[11,3,7],"piriformis":[11,8,3],"plantaris":[11,5,-5],"popliteus":[11,18,5],"psoas major":[11,1,-6],"quadratus femoris":[11,0,-12],"rectus femoris":[11,-5,-10],"sartorius":[11,-11,12],"semimembranosus":[11,-12,-9],"semitendinosus":[11,5,-6],"soleus":[11,5,2],"tensor fasciae latae":[11,-4,-4],"tibialis anterior":[11,15,-9],"tibialis posterior":[11,13,-12],"vastus intermedius":[11,-1,-6],"vastus lateralis":[11,2,-11],"vastus medialis":[11,-11,6],"short head of biceps femoris":[11,-17,2],"transverse head of adductor hallucis":[11,16,4],"abdominal part of pectoralis major":[11,6,-5],"clavicular part of pectoralis major":[11,-11,-8],"decussation":[12,-5,-5],"coccygeus":[11,9,-11],"superficial perineal muscle":[11,-17,4],"external intercostal muscle":[11,11,-5],"external oblique":[11,-10,7],"iliococcygeus":[11,4,4],"innermost intercostal muscle":[11,-6,-9],"internal intercostal muscle":[11,1,8],"pectoralis minor":[11,-16,-5],"pubococcygeus":[11,-11,4],"puborectalis":[11,14,-3],"serratus anterior":[11,-2,-1],"subclavius":[11,15,12],"transversus thoracis":[11,-8,-9],"set of levatores costarum breves":[11,1,-2],"set of levatores costarum longi":[11,0,0],"sternocostal part of pectoralis major":[11,-16,3],"tendinous arch of levator ani":[8,-12,6],"abductor digiti minimi of hand":[11,-7,-1],"acromial part of deltoid":[11,13,-2],"clavicular part of deltoid":[11,6,5],"flexor pollicis brevis":[11,-11,-8],"flexor digiti minimi brevis of hand":[11,16,11],"flexor retinaculum of wrist":[14,15,5],"extensor carpi ulnaris":[14,-4,-5],"humeral head of flexor carpi ulnaris":[11,-6,5],"humeral head of pronator teres":[11,16,-2],"flexor digitorum superficialis":[14,7,-8],"interosseous membrane of forearm":[8,15,5],"lateral head of triceps brachii":[11,17,-1],"long head of biceps brachii":[11,-1,1],"long head of triceps brachii":[11,1,8],"medial head of triceps brachii":[11,-16,8],"oblique head of adductor pollicis":[11,6,-7],"opponens digiti minimi of hand":[11,7,11],"abductor pollicis brevis":[11,-4,1],"abductor pollicis longus":[14,-14,-6],"anconeus":[11,4,-1],"brachialis":[11,-3,4],"brachioradialis":[14,11,-5],"coracobrachialis":[11,-3,2],"extensor carpi radialis brevis":[14,-17,5],"extensor carpi radialis longus":[14,11,7],"extensor digiti minimi":[14,-12,8],"extensor digitorum":[14,-6,-8],"extensor indicis":[14,4,-5],"extensor pollicis brevis":[14,-3,5],"extensor pollicis longus":[14,8,-5],"flexor carpi radialis":[14,-13,1],"flexor digitorum profundus":[14,-3,0],"flexor pollicis longus":[14,15,-8],"infraspinatus muscle":[11,-14,3],"opponens pollicis":[11,-8,0],"palmaris longus":[14,-2,-1],"pronator quadratus":[14,18,0],"subscapularis":[11,3,-7],"supinator":[14,8,-1],"supraspinatus":[11,-14,4],"teres major":[11,-10,-1],"teres minor":[11,5,12],"set of dorsal interossei of hand":[11,-12,-2],"set of lumbricals of hand":[11,-12,9],"set of palmar interossei of hand":[11,14,-3],"short head of biceps brachii":[11,-18,-5],"spinal part of deltoid":[11,-7,6],"superficial head of flexor pollicis brevis":[11,-14,-4],"transverse head of adductor pollicis":[11,-12,12],"ulnar head of pronator teres":[11,7,2],"ulnar head of flexor carpi ulnaris":[11,-17,-4],"ascending part of trapezius":[11,-17,-8],"descending part of trapezius":[11,10,11],"lumbar rotator":[11,-16,5],"cervical rotator":[11,3,-12],"thoracic rotator":[11,-18,10],"iliocostalis cervicis":[11,13,-4],"iliocostalis lumborum":[11,17,-9],"iliocostalis thoracis":[11,18,-8],"levator scapulae":[11,9,10],"longissimus capitis":[11,-4,-6],"longissimus cervicis":[11,5,-12],"longissimus thoracis":[11,-11,-6],"rhomboid major":[11,-5,7],"rhomboid minor":[11,-2,-7],"semispinalis capitis":[11,18,5],"semispinalis cervicis":[11,8,2],"semispinalis thoracis":[11,-4,2],"serratus posterior inferior":[11,6,5],"serratus posterior superior":[11,-10,-4],"spinalis":[11,8,11],"spinalis thoracis":[11,-10,9],"splenius capitis":[11,13,12],"splenius cervicis":[11,-12,-2],"lateral lumbar intertransversarius":[11,11,9],"medial lumbar intertransversarius":[11,7,9],"set of anterior cervical intertransversarii":[11,1,10],"set of interspinales lumborum":[11,-10,-6],"interspinalis thoracis":[11,-14,10],"set of interspinales cervicis":[11,-9,-3],"set of posterior cervical intertransversarii":[11,-13,-10],"transverse part of trapezius":[11,-15,-6],"digastric":[4,-1,-12],"inferior oblique part of longus colli":[11,-2,1],"platysma":[11,-2,-11],"geniohyoid":[11,-2,6],"longus capitis":[11,-18,-6],"mylohyoid":[11,14,-4],"obliquus capitis inferior":[11,9,-6],"obliquus capitis superior":[11,4,1],"omohyoid":[11,12,-4],"rectus capitis anterior":[11,5,-7],"rectus capitis posterior major":[11,-9,12],"rectus capitis posterior minor":[11,-18,-4],"rectus capitis lateralis":[11,-10,-3],"scalenus anterior":[11,-18,1],"scalenus medius":[11,16,-4],"scalenus posterior":[11,-2,-3],"sternocleidomastoid":[11,0,4],"sternohyoid":[11,2,11],"sternothyroid":[5,-4,9],"stylohyoid":[11,-14,-5],"thyrohyoid":[11,16,0],"intermediate tendon":[8,-15,-12],"superior oblique part of longus colli":[11,-18,6],"vertical intermediate part of longus colli":[11,-18,3],"anterior cerebral artery":[0,-1,6],"anterior communicating artery":[0,-17,-10],"anterior inferior cerebellar artery":[0,-11,8],"anterior spinal artery":[0,-16,9],"anterior choroidal artery":[0,5,-7],"anterior temporal artery":[0,-13,12],"insular part of middle cerebral artery":[0,7,-5],"anterior temporal branch of lateral occipital artery":[0,17,-10],"anterolateral central branch of middle cerebral artery":[0,2,8],"artery of central sulcus":[0,17,-7],"artery of postcentral sulcus":[0,5,2],"anterior parietal artery":[0,-1,6],"artery of precentral sulcus":[0,0,11],"precuneal branch of pericallosal artery":[0,12,-4],"basilar artery":[0,-8,-8],"branch of middle cerebral artery to right angular gyrus":[0,-17,-11],"branch of middle cerebral artery to left angular gyrus":[0,-12,-5],"branch of anterior choroidal artery to posterior limb of internal capsule":[0,5,-11],"thalamogeniculate artery":[0,-15,-4],"callosomarginal artery":[0,-16,11],"splenial artery":[0,-15,-9],"hypothalamic branch of posterior communicating artery":[0,5,8],"middle temporal branch of lateral occipital artery":[0,-13,11],"intermediomedial branch of callosomarginal artery":[0,12,-3],"internal carotid artery":[0,5,-3],"lateral branch of superior cerebellar artery":[0,-6,-2],"lateral branch of pontine artery":[0,5,10],"lateral frontobasal artery":[0,-5,-1],"lateral occipital artery":[0,4,-2],"medial branch of superior cerebellar artery":[0,4,8],"medial branch of pontine artery":[0,-14,12],"medial frontobasal artery":[0,-13,-10],"medial occipital artery":[0,-5,-6],"sphenoid part of middle cerebral artery":[0,-11,3],"middle temporal branch of middle cerebral artery":[0,-10,-2],"ophthalmic artery":[0,-1,4],"paracentral branch of callosomarginal artery":[0,-1,12],"pericallosal artery":[0,-6,-1],"posterior inferior cerebellar artery":[0,-3,-5],"polar temporal artery":[0,-10,-3],"posterior communicating artery":[0,-9,0],"postcommunicating part of posterior cerebral artery":[0,-5,3],"posterior parietal artery":[0,8,-4],"posterior temporal branch of middle cerebral artery":[0,-1,-2],"trunk of inferior terminal branch of middle cerebral artery":[0,-15,-7],"set of posterior temporal branches of lateral occipital artery":[0,-10,-9],"thalamoperforating artery":[0,6,-2],"posteromedial central branch of posterior cerebral artery":[0,-8,0],"posteromedial branch of callosomarginal artery":[0,-7,11],"precommunicating part of posterior cerebral artery":[0,-5,2],"prefrontal artery":[0,-4,11],"vertebral artery":[0,-12,12],"superior cerebellar artery":[0,-15,3],"posterior medial choroidal artery":[0,-9,-8],"superior vermian branch of medial branch of superior cerebellar artery":[0,11,-8],"temporo-occipital branch of middle cerebral artery":[0,-17,12],"third ventricle":[7,13,1],"fourth ventricle":[7,1,6],"angular gyrus":[12,13,8],"anterior commissure":[12,5,-1],"brachium of superior colliculus":[12,-14,7],"central canal of spinal cord":[12,-10,-5],"cerebral aqueduct":[12,10,2],"cingulate gyrus":[12,-17,-6],"commissure of fornix of forebrain":[12,18,9],"corpus callosum":[12,-1,-11],"habenula":[12,9,4],"inferior frontal gyrus":[12,4,3],"inferior temporal gyrus":[12,-6,10],"insula":[12,-11,9],"internal capsule":[12,15,8],"amygdala":[12,4,-7],"caudate nucleus":[12,13,0],"region of wall of ventricular system of neuraxis":[12,1,11],"fornix of forebrain":[12,2,7],"globus pallidus":[12,-7,12],"white matter of cerebral hemisphere":[12,0,-4],"hippocampus":[12,10,-12],"hypothalamus":[12,-4,8],"brachium of inferior colliculus":[12,-16,-5],"inferior colliculus":[12,-17,-6],"lamina of cerebral hemisphere":[12,-9,-2],"lateral geniculate body":[12,3,8],"lateral ventricle":[7,-5,-10],"gray matter of diencephalon":[12,6,-9],"segment of hindbrain":[12,4,1],"cardinal segment of brain":[12,-7,8],"optic chiasm":[12,16,-10],"optic tract":[12,-10,12],"peduncle of midbrain":[12,2,-10],"segment of metencephalon":[12,-9,11],"putamen":[12,17,8],"stria medullaris of thalamus":[12,-13,-11],"stria terminalis":[12,16,0],"superior colliculus":[12,2,3],"tuber cinereum":[12,5,0],"cerebellum":[12,0,-6],"thalamus":[12,6,4],"fusiform gyrus":[12,16,0],"parahippocampal gyrus":[12,5,10],"middle frontal gyrus":[12,-13,-7],"middle temporal gyrus":[12,-3,9],"occipital lobe":[12,-12,-3],"orbital gyrus":[12,-1,-1],"circumventricular organ of neuraxis":[12,-16,2],"pituitary gland":[5,-11,-12],"postcentral gyrus":[12,1,6],"commissure of diencephalon":[12,14,3],"precentral gyrus":[12,3,9],"medial geniculate body":[12,-4,-11],"stria of telencephalon":[12,-6,-12],"septum of telencephalon":[12,-5,6],"superior frontal gyrus":[12,4,3],"superior parietal lobule":[12,-1,-9],"anterior part of superior temporal gyrus":[12,-12,11],"posterior part of superior temporal gyrus":[12,17,5],"supramarginal gyrus":[12,8,6],"subdivision of cranial dura mater":[12,7,4],"celiac artery":[0,-18,8],"hepatic portal vein":[17,1,-9],"hepatovenous segment ix":[17,11,10],"tributary of middle hepatic vein":[17,-4,12],"lobe branch of hepatic artery":[0,7,4],"caudate lobe tributary of hepatic biliary tree":[2,5,7],"portal vein":[17,-9,-10],"pancreas":[5,-5,-8],"pancreatic duct":[5,-10,-9],"caudate lobe branch of portal vein":[17,5,-12],"caudate lobe branch of hepatic artery":[0,-17,-5],"superior mesenteric artery":[0,9,5],"descending thoracic aorta":[2,10,0],"abdominal aorta":[2,-13,-6],"bronchial artery":[0,-2,4],"esophageal artery":[0,-14,7],"superior intercostal artery":[0,13,0],"superior epigastric artery":[0,-8,-4],"internal thoracic artery":[0,9,-1],"lateral thoracic artery":[0,15,-5],"first posterior intercostal artery":[0,-15,7],"second posterior intercostal artery":[0,8,-8],"posterior intercostal arteries":[0,9,-1],"subcostal artery":[0,3,4],"musculophrenic artery":[0,17,4],"accessory hemiazygos vein":[17,10,0],"set of anterior intercostal veins":[17,16,-2],"superior intercostal vein":[17,-9,-4],"subcostal vein":[17,7,-1],"musculophrenic vein":[17,14,-10],"internal thoracic vein":[17,2,12],"marginal colic artery":[0,-14,2],"ileal branch of inferior branch of ileocolic artery":[0,-8,-8],"renal artery":[0,9,-8],"anterior segmental artery":[0,-10,-1],"superior segmental branch of renal artery":[0,-8,-10],"inferior segmental branch of renal artery":[0,11,8],"posterior segmental branch of renal artery":[0,-1,-4],"dorsalis pedis artery":[0,-11,-2],"tributary of internal pudendal vein":[17,-15,-10],"descending branch of lateral circumflex femoral artery":[0,18,7],"branch of lateral plantar artery":[0,-8,3],"dorsal venous arch of foot":[17,-7,0],"anterior tibial artery":[0,15,9],"anterior tibial recurrent artery":[0,-13,12],"arcuate artery":[0,4,-1],"deep plantar artery":[0,6,5],"descending genicular artery":[0,-6,0],"dorsal digital artery of foot":[0,-14,9],"femoral artery":[0,-8,-8],"inferior lateral genicular artery":[0,-12,11],"inferior medial genicular artery":[0,11,8],"lateral circumflex femoral artery":[0,-16,-2],"lateral plantar artery":[0,-17,-9],"lateral superior genicular artery":[0,12,-6],"lateral tarsal artery":[0,-14,10],"medial plantar artery":[0,-18,4],"medial superior genicular artery":[0,-2,1],"middle genicular artery":[0,6,1],"plantar arch":[2,8,-4],"popliteal artery":[0,4,-12],"posterior tibial artery":[0,-4,-6],"superficial medial plantar artery":[0,3,3],"set of calcaneal branches of posterior tibial artery":[0,-5,7],"set of common plantar digital arteries":[0,-14,-2],"set of plantar digital arteries proper":[0,11,10],"plantar metatarsal artery":[0,-17,4],"anterior tibial vein":[17,-17,6],"deep femoral vein":[17,-4,-4],"set of perforating veins":[17,-17,-2],"femoral vein":[17,-2,-1],"great saphenous vein":[17,-15,8],"genicular vein":[17,-1,-7],"tributary of plantar venous arch":[17,9,9],"popliteal vein":[17,-13,8],"posterior tibial vein":[17,-5,-11],"set of plantar digital veins":[17,-9,9],"small saphenous vein":[17,0,4],"superficial epigastric vein":[17,13,-12],"plantar venous arch of foot":[17,-5,-3],"fibular vein":[17,-15,4],"set of dorsal digital veins":[17,6,9],"tributary of deep palmar venous arch":[17,-9,-3],"lateral circumflex femoral vein":[17,17,-10],"medial circumflex femoral vein":[17,6,-4],"plantar metatarsal vein":[17,-17,6],"tributary of superficial external pudendal vein":[17,12,-1],"inferior thyroid artery":[0,-8,2],"acromial branch of thoraco-acromial artery":[0,11,-5],"anterior circumflex humeral artery":[0,8,7],"anterior circumflex humeral vein":[17,18,9],"anterior interosseous artery":[0,14,-3],"inferior ulnar collateral artery":[0,15,9],"axillary artery":[0,-9,6],"axillary vein":[17,-9,6],"basilic vein":[17,14,0],"brachial artery":[0,-8,-2],"cephalic vein":[17,4,-11],"circumflex scapular artery":[0,1,4],"circumflex scapular vein":[17,9,3],"common interosseous artery":[0,9,-3],"costocervical trunk":[2,9,8],"deep brachial artery":[0,-3,7],"deep cervical artery":[0,-4,-8],"deep palmar arch":[2,-12,-12],"dorsal venous network of hand":[17,15,-6],"deep palmar venous arch":[17,16,10],"deltoid branch of thoraco-acromial artery":[0,-5,-5],"dorsal carpal branch of radial artery":[0,4,12],"dorsal scapular artery":[0,-16,-12],"lateral thoracic vein":[17,-5,-1],"median antebrachial vein":[17,-7,12],"median cubital vein":[17,6,-8],"dorsal carpal branch of ulnar artery":[0,-16,6],"palmar metacarpal artery":[0,1,5],"palmar metacarpal vein":[17,0,-4],"posterior circumflex humeral artery":[0,-1,8],"posterior ulnar recurrent artery":[0,-14,7],"radial artery":[0,10,12],"radial recurrent artery":[0,-7,-8],"radial vein":[17,-13,12],"recurrent interosseous artery":[0,7,-11],"subscapular artery":[0,-11,8],"subscapular vein":[17,-14,-3],"superficial palmar arterial arch":[0,-6,-2],"superficial palmar venous arch":[17,-5,-12],"suprascapular vein":[17,-17,-1],"suprascapular artery":[0,8,1],"trunk of thoraco-acromial artery":[0,-1,2],"thoracodorsal artery":[0,16,0],"thoracodorsal vein":[17,-4,8],"thyrocervical trunk":[2,16,-4],"superficial cervical artery":[0,-5,-1],"transverse cervical artery":[0,9,-6],"ulnar artery":[0,-8,0],"anterior ulnar recurrent artery":[0,-17,10],"ulnar vein":[17,-16,-3],"radial collateral branch of deep brachial artery":[0,-3,-4],"medial brachial vein":[17,12,-3],"arteria radialis indicis":[0,5,-5],"first common palmar digital artery":[0,-9,11],"second common palmar digital artery":[0,-17,-11],"third common palmar digital artery":[0,5,-6],"proper palmar digital vein of little finger":[17,-2,5],"common palmar digital vein":[17,-16,-1],"proper palmar digital vein of index finger":[17,-4,-7],"proper palmar digital vein of middle finger":[17,17,5],"proper palmar digital vein of ring finger":[17,15,5],"pectoral branch of thoraco-acromial artery":[0,12,2],"middle collateral branch of deep brachial artery":[0,-8,-3],"medial proper palmar digital artery of index finger":[0,15,-8],"lateral proper palmar digital artery of middle finger":[0,2,-5],"lateral proper palmar digital artery of ring finger":[0,-14,10],"lateral proper palmar digital artery of little finger":[0,14,3],"fourth common palmar digital artery":[0,-12,-1],"arteria princeps pollicis":[0,-14,11],"set of dorsal metacarpal arteries":[0,-5,-2],"medial proper palmar digital artery of middle finger":[0,3,-11],"medial proper palmar digital artery of ring finger":[0,6,-8],"superior ulnar collateral artery":[0,-13,10],"hepatovenous segment vii":[17,17,-8],"middle hepatic vein":[17,-18,-5],"hepatic vein":[17,-14,-6],"anterior cusp of pulmonary valve":[2,-9,11],"anterolateral head of lateral papillary muscle of ventricle":[7,8,11],"anterior papillary muscle of ventricle":[7,18,3],"anterior leaflet of mitral valve":[2,13,-12],"anterior leaflet of tricuspid valve":[2,-2,10],"cavity of ventricle":[7,4,8],"cavity of atrium":[7,-6,-5],"posterior cusp of aortic valve":[2,-9,-2],"posterior cusp of pulmonary valve":[2,-7,10],"wall of ventricle":[7,-13,7],"lateral papillary muscle of ventricle":[7,-16,5],"posterior papillary muscle of ventricle":[7,-9,-2],"posterior leaflet of mitral valve":[2,0,-4],"posterior leaflet of tricuspid valve":[2,7,7],"anterior cusp of aortic valve":[2,-7,4],"septal leaflet of tricuspid valve":[2,-8,-7],"septal papillary muscle of ventricle":[7,-11,1],"wall of atrium":[7,2,-7],"cricoid cartilage":[3,-9,7],"inferior lingular bronchial tree":[13,-7,11],"medial basal segmental bronchial tree":[13,-11,-12],"anterior segmental bronchial tree":[13,2,3],"apical segmental bronchial tree":[13,0,-1],"lateral basal segmental bronchial tree":[13,0,0],"posterior basal segmental bronchial tree":[13,-9,-3],"posterior segmental bronchial tree":[13,-9,7],"superior segmental bronchial tree":[13,5,3],"lateral segmental bronchial tree":[13,-12,-2],"main bronchus":[13,-3,-3],"medial segmental bronchial tree":[13,-15,9],"anterior basal segmental bronchial tree":[13,17,-6],"superior lingular bronchial tree":[13,5,-9],"main bronchus proper":[13,-13,-4],"trachea":[13,-8,-1],"major alar cartilage":[3,-13,-12],"lateral nasal cartilage":[3,6,-7],"septal nasal cartilage":[3,18,-10],"spleen":[10,10,-10],"splenic artery":[0,0,3],"esophagus":[4,12,-9],"stomach":[4,-1,-12],"appendix":[4,-2,11],"ascending colon":[4,9,-12],"descending colon":[4,-17,-12],"taenia libera":[11,8,-1],"taenia mesocolica":[11,14,12],"taenia omentalis":[11,15,-6],"rectum":[4,12,3],"transverse colon":[4,14,-4],"duodenum":[4,-7,-7],"proximal part of ileum":[4,-2,-11],"middle part of ileum":[4,10,-1],"distal part of ileum":[4,-6,-4],"ileocecal junction":[4,0,5],"proximal part of jejunum":[4,0,5],"middle part of jejunum":[4,12,7],"distal part of jejunum":[4,-11,-9],"parenchyma of pancreas":[5,18,-7],"pancreatic duct tree":[5,1,10],"trunk of anterior interventricular branch of coronary artery":[0,-6,-9],"first right anterior branch of anterior interventricular branch of coronary artery":[0,-11,-12],"diagonal branch of anterior descending branch of coronary artery":[0,2,-9],"third right anterior branch of anterior interventricular branch of coronary artery":[0,4,-9],"conus branch of anterior interventricular branch of coronary artery":[0,14,6],"second right anterior branch of anterior interventricular branch of coronary artery":[0,-11,-8],"circumflex branch of coronary artery":[0,10,-7],"coronary sinus":[2,-15,12],"great cardiac vein":[17,14,-1],"anterior interventricular vein":[17,-18,9],"marginal branch of coronary artery":[0,-4,10],"conus artery":[0,2,11],"first anterior ventricular branch of coronary artery":[0,6,-5],"middle cardiac vein":[17,-4,-10],"posterior interventricular branch of coronary artery":[0,-10,8],"posterior vein of ventricle":[17,-10,-2],"marginal vein":[17,3,-5],"first posterior ventricular branch of coronary artery":[0,11,3],"trunk of coronary artery":[0,-10,-3],"small cardiac vein":[17,-11,-4],"anterior cardiac vein":[17,14,-12],"septal branch of anterior interventricular artery":[0,-8,6],"first septal branch of posterior interventricular artery":[0,4,6],"second septal branch of posterior interventricular artery":[0,-17,1],"genioglossus":[4,3,-7],"hyoglossus":[4,-14,5],"inferior pharyngeal constrictor":[13,8,-6],"levator veli palatini":[4,3,6],"middle pharyngeal constrictor":[13,-17,6],"palatopharyngeus":[13,0,-11],"pterygomandibular raphe":[8,11,4],"salpingopharyngeus":[13,-3,0],"stylopharyngeus":[13,5,8],"superior pharyngeal constrictor":[13,-12,12],"tensor veli palatini":[4,4,1],"pharyngeal raphe":[8,18,-6],"tongue":[4,0,9],"uvular muscle":[11,5,-8],"stylohyoid ligament":[8,-15,5],"sublingual gland":[4,9,-6],"submandibular gland":[4,-8,4],"subdivision of laryngopharynx":[13,-5,-3],"extrinsic ligament of larynx":[8,5,5],"hyoid bone":[1,-1,5],"cuneiform cartilage":[3,14,5],"aryepiglotticus":[13,-8,10],"arytenoid cartilage":[3,4,0],"corniculate cartilage":[3,18,-4],"conus elasticus":[13,-11,-7],"lateral crico-arytenoid":[13,6,-5],"lateral thyrohyoid ligament":[8,7,-8],"oblique arytenoid":[13,9,2],"oblique part of cricothyroid":[5,9,6],"posterior crico-arytenoid":[13,-13,3],"straight part of cricothyroid":[5,9,-1],"thyro-arytenoid":[13,-14,-3],"thyrohyoid membrane":[1,-17,-10],"vocal ligament":[8,-8,5],"vocalis":[13,-1,9],"median cricothyroid ligament":[8,-1,0],"median thyrohyoid ligament":[8,-16,-4],"intrinsic ligament of larynx":[8,-13,10],"thyroid cartilage":[3,14,12],"transverse arytenoid":[13,-6,11],"skin":[15,6,6],"subdivision of auriculotemporal part of head":[14,-17,-9],"set of facial hairs":[14,-7,0],"hair of head":[15,-4,-4],"subdivision of mouth":[4,2,1],"hair of trunk":[15,10,-5],"caudate lobe of liver":[2,14,-4],"gallbladder":[4,6,-1],"hepatovenous segment ii":[17,-17,-8],"hepatovenous segment iii":[17,13,1],"hepatovenous segment iv":[17,-15,10],"hepatovenous segment v":[17,14,-8],"hepatovenous segment vi":[17,11,-8],"hepatovenous segment viii":[17,16,4],"posterior basal segmental artery":[0,-10,12],"lateral basal segmental artery":[0,9,6],"anterior basal segmental artery":[0,-10,4],"medial basal segmental artery":[0,13,-9],"superior segmental artery":[0,4,-1],"inferior lingular artery":[0,-8,-1],"superior lingular artery":[0,-1,12],"posterior segmental artery":[0,1,2],"apical segmental artery":[0,-14,4],"pulmonary artery":[0,-17,11],"superior pulmonary vein":[17,-12,9],"posterior segmental vein":[17,-18,6],"anterior segmental vein":[17,-11,-10],"inferior lingular vein":[17,-9,11],"apical segmental vein":[17,5,9],"superior lingular vein":[17,-12,11],"inferior pulmonary vein":[17,-8,5],"posterior basal segmental vein":[17,16,7],"lateral basal segmental vein":[17,-3,-11],"anterior basal segmental vein":[17,-2,-11],"pulmonary arterial trunk":[0,4,9],"apical part of apical segmental artery":[0,0,0],"apical part of posterior segmental artery":[0,17,6],"posterior part of posterior segmental artery":[0,8,-3],"upper lobar artery":[0,6,6],"posterior branch of anterior segmental artery":[0,1,1],"anterior branch of anterior segmental artery":[0,-4,1],"anterior part of apical segmental artery":[0,11,12],"anterior branch of lateral segmental artery":[0,14,0],"posterior branch of lateral segmental artery":[0,0,7],"superior branch of medial segmental artery":[0,11,5],"inferior branch of medial segmental artery":[0,-11,2],"lateral branch of superior segmental artery":[0,3,4],"medial branch of superior segmental artery":[0,10,2],"superior branch of superior segmental artery":[0,-15,6],"lateral branch of anterior basal segmental artery":[0,4,9],"basal branch of anterior basal segmental artery":[0,-10,6],"lateral branch of lateral basal segmental artery":[0,-4,9],"mediobasal branch of posterior basal segmental artery":[0,-12,12],"accessory subsuperior branch of posterior basal segmental artery":[0,-8,6],"laterobasal branch of posterior basal segmental artery":[0,-11,-6],"inferior part of anterior segmental vein":[17,1,-3],"superior part of anterior segmental vein":[17,-15,-5],"superior part of medial segmental vein":[17,-18,-3],"trunk of apical segmental vein":[17,-2,8],"inferior part of medial segmental vein":[17,3,8],"anterior part of lateral segmental vein":[17,3,5],"posterior part of lateral segmental vein":[17,13,3],"anterior part of apical segmental vein":[17,17,-8],"superior segmental vein":[17,16,-11],"medial basal segmental vein":[17,8,-3],"apical part of apical segmental vein":[17,14,9],"anterior superior tributary of hepatic biliary tree":[2,8,-10],"anterior inferior tributary of hepatic biliary tree":[2,-2,6],"anterior superior segmental branch of portal vein":[17,-2,0],"anterior inferior segmental branch of portal vein":[17,-18,1],"anterior inferior segmental hepatic artery":[0,-7,0],"anterior superior segmental hepatic artery":[0,-6,-1],"common hepatic artery":[0,-3,-10],"common hepatic duct":[4,-16,3],"cystic duct":[4,-1,3],"hepatic artery proper":[0,4,6],"pre-hepatic portal vein":[17,3,-6],"anterior inferior segmental tributary of middle hepatic vein":[17,15,2],"medial inferior segmental tributary of middle hepatic vein":[17,-10,-11],"lateral superior tributary of hepatic biliary tree":[2,9,-12],"lateral inferior tributary of hepatic biliary tree":[2,2,6],"lateral superior segmental hepatic artery":[0,2,3],"lateral inferior segmental hepatic artery":[0,-3,11],"duct of caudate lobe of liver":[4,-5,9],"trunk of hepatic artery":[0,-14,-7],"hepatic duct":[2,-9,-5],"lateral inferior segmental tributary of hepatic vein":[17,-1,1],"lateral superior segmental tributary of hepatic vein":[17,18,-2],"medial superior segmental tributary of hepatic vein":[17,7,-3],"trunk of portal vein":[17,-7,-6],"medial inferior tributary of hepatic biliary tree":[2,-18,-8],"medial superior tributary of hepatic biliary tree":[2,-16,-10],"medial inferior segmental hepatic artery":[0,-15,7],"medial superior segmental hepatic artery":[0,-10,3],"posterior inferior tributary of hepatic biliary tree":[2,-10,8],"posterior superior tributary of hepatic biliary tree":[2,-15,-10],"posterior inferior segmental branch of portal vein":[17,12,6],"posterior superior segmental branch of portal vein":[17,-5,-11],"posterior inferior segmental hepatic artery":[0,-4,5],"posterior superior segmental hepatic artery":[0,-18,-12],"posterior inferior segmental tributary of hepatic vein":[17,18,6],"posterior superior segmental tributary of hepatic vein":[17,7,-1],"anterior superior segmental tributary of hepatic vein":[17,11,4],"lateral inferior segmental branch of portal vein":[17,6,2],"lateral superior segmental branch of portal vein":[17,-3,0],"medial superior segmental branch of portal vein":[17,5,3],"medial inferior segmental branch of portal vein":[17,18,-10],"adrenal gland":[5,-18,-9],"diaphragm":[13,-7,1],"corpus cavernosum of penis":[16,-5,-12],"corpus spongiosum of penis":[16,7,2],"zone of corpus spongiosum of penis":[16,2,6],"deferent duct":[16,0,-9],"epididymis":[16,9,-1],"seminal vesicle":[16,13,1],"testis":[16,-4,11],"prostate":[16,-7,-7],"ureter":[16,-15,-9],"kidney":[16,5,-12],"urethra":[16,9,-6],"urinary bladder":[16,18,11],"lobe of thymus":[10,-17,-8],"hip bone":[1,-14,9],"process of organ":[1,-18,8],"tenth thoracic vertebra":[1,-14,10],"eleventh thoracic vertebra":[1,-3,-7],"twelfth thoracic vertebra":[1,12,12],"first lumbar vertebra":[1,17,2],"first thoracic vertebra":[1,3,-6],"second lumbar vertebra":[1,-1,-2],"second thoracic vertebra":[1,13,11],"third cervical vertebra":[1,18,-7],"third lumbar vertebra":[1,6,-4],"third thoracic vertebra":[1,12,11],"fourth cervical vertebra":[1,18,12],"fourth lumbar vertebra":[1,-8,4],"fourth thoracic vertebra":[1,13,10],"fifth cervical vertebra":[1,18,4],"fifth lumbar vertebra":[1,-3,-1],"fifth thoracic vertebra":[1,0,6],"sixth cervical vertebra":[1,17,12],"sixth thoracic vertebra":[1,-15,-12],"seventh cervical vertebra":[1,4,-10],"seventh thoracic vertebra":[1,-16,0],"eighth thoracic vertebra":[1,2,11],"ninth thoracic vertebra":[1,-8,3],"atlas":[1,-8,-1],"axis":[1,-12,-1],"body of sternum":[1,-16,5],"distal phalanx of second toe":[1,14,12],"distal phalanx of third toe":[1,-6,6],"distal phalanx of fourth toe":[1,2,9],"distal phalanx of big toe":[1,17,0],"distal phalanx of index finger":[1,6,12],"distal phalanx of little finger":[1,-12,7],"distal phalanx of little toe":[1,-10,5],"distal phalanx of middle finger":[1,-13,-12],"distal phalanx of ring finger":[1,17,-8],"distal phalanx of thumb":[1,-1,6],"ethmoid":[1,-14,6],"frontal bone":[1,-13,3],"intervertebral disk of axis":[1,-15,6],"intervertebral disk of fourth thoracic vertebra":[1,-16,4],"intervertebral disk of fifth thoracic vertebra":[1,0,11],"intervertebral disk of sixth thoracic vertebra":[1,17,-7],"intervertebral disk of seventh thoracic vertebra":[1,15,1],"intervertebral disk of eighth thoracic vertebra":[1,-15,-3],"intervertebral disk of ninth thoracic vertebra":[1,17,-2],"intervertebral disk of tenth thoracic vertebra":[1,7,-12],"intervertebral disk of eleventh thoracic vertebra":[1,-4,2],"articular disk of symphysis":[1,-14,10],"intervertebral disk of first lumbar vertebra":[1,-18,-9],"intervertebral disk of third cervical vertebra":[1,-7,-9],"intervertebral disk of second lumbar vertebra":[1,10,11],"intervertebral disk of third lumbar vertebra":[1,5,12],"intervertebral disk of fourth lumbar vertebra":[1,8,-6],"intervertebral disk of fifth lumbar vertebra":[1,-11,7],"intervertebral disk of fourth cervical vertebra":[1,4,5],"intervertebral disk of fifth cervical vertebra":[1,15,-3],"intervertebral disk of sixth cervical vertebra":[1,4,-4],"intervertebral disk of seventh cervical vertebra":[1,10,12],"intervertebral disk of first thoracic vertebra":[1,2,3],"intervertebral disk of second thoracic vertebra":[1,-5,2],"intervertebral disk of third thoracic vertebra":[1,11,3],"tenth rib":[1,-3,-8],"eleventh rib":[1,-4,6],"twelfth rib":[1,16,5],"first rib":[1,2,10],"second rib":[1,17,-6],"third rib":[1,-14,-7],"fourth rib":[1,-3,-8],"fifth rib":[1,-9,12],"sixth rib":[1,-17,1],"seventh rib":[1,-14,-1],"eighth rib":[1,3,-8],"ninth rib":[1,10,-1],"clavicle":[1,-7,-2],"first costal cartilage":[3,2,-8],"first metacarpal bone":[1,11,6],"first metatarsal bone":[1,-10,10],"second costal cartilage":[3,8,-6],"second metacarpal bone":[1,-17,2],"second metatarsal bone":[1,-8,-7],"third costal cartilage":[3,4,5],"third metacarpal bone":[1,-6,4],"third metatarsal bone":[1,4,-9],"fourth costal cartilage":[3,15,-5],"fourth metacarpal bone":[1,18,9],"fourth metatarsal bone":[1,-2,-10],"fifth costal cartilage":[3,11,-2],"fifth metacarpal bone":[1,12,9],"fifth metatarsal bone":[1,3,4],"sixth costal cartilage":[3,-15,-8],"seventh costal cartilage":[3,13,5],"calcaneus":[1,-14,8],"capitate":[1,0,-3],"cuboid bone":[1,18,-12],"femur":[1,-12,12],"fibula":[1,-18,3],"hamate":[1,10,-6],"humerus":[1,-9,6],"inferior nasal concha":[1,15,-3],"intermediate cuneiform bone":[1,-10,7],"lacrimal bone":[1,-4,-5],"sesamoid bone of foot":[1,4,-5],"lateral cuneiform bone":[1,14,-8],"lunate":[1,-3,9],"maxilla":[1,-1,-2],"medial cuneiform bone":[1,9,0],"nasal bone":[1,8,7],"palatine bone":[1,3,6],"parietal bone":[1,-14,10],"patella":[1,-1,6],"pisiform":[1,-14,-3],"radius":[1,16,1],"scaphoid":[1,-3,9],"scapula":[1,13,-11],"talus":[1,-10,9],"temporal bone":[1,4,-12],"tibia":[1,-10,-10],"trapezium":[1,-16,11],"trapezoid":[1,-3,-8],"triquetral":[1,-17,-11],"ulna":[1,7,6],"zygomatic bone":[1,18,-8],"mandible":[1,-7,-2],"zone of bone organ":[1,8,7],"middle phalanx of ring finger":[1,-1,-9],"middle phalanx of second toe":[1,-6,1],"middle phalanx of third toe":[1,3,7],"middle phalanx of fourth toe":[1,14,10],"middle phalanx of index finger":[1,-9,5],"middle phalanx of little finger":[1,18,-6],"middle phalanx of little toe":[1,3,11],"middle phalanx of middle finger":[1,-8,0],"navicular bone of foot":[1,-18,11],"occipital bone":[1,4,0],"proximal phalanx of big toe":[1,3,-4],"proximal phalanx of third toe":[1,-11,-4],"proximal phalanx of fourth toe":[1,6,-4],"proximal phalanx of index finger":[1,10,10],"proximal phalanx of little finger":[1,-5,4],"proximal phalanx of little toe":[1,12,8],"proximal phalanx of middle finger":[1,-13,7],"proximal phalanx of ring finger":[1,-1,7],"proximal phalanx of thumb":[1,-14,-4],"proximal phalanx of second toe":[1,6,-4],"sacrum":[6,18,-1],"sphenoid bone":[1,-2,-3],"vomer":[1,3,0],"mesentery of small intestine":[4,5,-4],"mesoappendix":[4,2,-10],"transverse mesocolon":[4,-17,-3],"ascending branch of colic artery":[0,17,8],"colic vein":[17,-7,-4],"anterior inferior pancreaticoduodenal artery":[0,-1,-12],"anterior cecal artery":[0,-8,11],"anterior superior pancreaticoduodenal artery":[0,-9,12],"appendicular artery":[0,10,5],"arch of aorta":[2,-10,1],"ascending aorta":[2,3,-10],"ascending branch of inferior branch of ileocolic artery":[0,-14,6],"ileocolic vein":[17,7,3],"azygos vein":[17,6,7],"brachiocephalic artery":[0,1,-11],"bronchial branch of arch of aorta":[2,18,-4],"caudal pancreatic artery":[0,16,7],"celiac trunk":[2,1,10],"superficial dorsal vein of penis":[17,-2,-3],"descending aorta":[2,-18,5],"descending branch of colic artery":[0,-9,0],"dorsal pancreatic artery":[0,7,-1],"set of oesophageal branches of thoracic aorta":[2,-15,8],"trunk of gastroduodenal artery":[0,-8,4],"great pancreatic artery":[0,-15,-1],"hemiazygos vein":[17,-13,7],"ileal artery":[0,0,9],"ileal vein":[17,3,2],"ileocolic artery":[0,14,7],"inferior vena cava":[2,-2,-7],"inferior mesenteric artery":[0,-9,-10],"inferior mesenteric vein":[17,5,-2],"inferior pancreatic artery":[0,2,4],"inferior pancreaticoduodenal artery":[0,13,12],"inferior phrenic vein":[17,-3,-7],"anterior division of renal artery":[0,-6,9],"common iliac artery":[0,11,6],"common iliac vein":[17,14,2],"external iliac artery":[0,-7,3],"inferior suprarenal artery":[0,-14,8],"internal iliac artery":[0,1,0],"internal iliac vein":[17,0,3],"middle suprarenal artery":[0,-6,6],"posterior division of renal artery":[0,-13,-8],"trunk of renal artery":[0,-13,-12],"renal vein":[17,-7,-11],"subclavian artery":[0,15,0],"suprarenal vein":[17,16,5],"ureteric segment of renal artery":[0,7,3],"brachiocephalic vein":[17,5,-7],"common carotid artery":[0,-12,-11],"external iliac vein":[17,10,-2],"internal jugular vein":[17,3,-8],"subclavian vein":[17,5,-4],"ascending lumbar vein":[17,-6,-2],"colic artery":[0,-6,-9],"dorsal artery of penis":[0,-15,-5],"gastric artery":[0,-12,11],"gastric vein":[17,6,-1],"gastro-epiploic artery":[0,6,7],"gastroepiploic vein":[17,-13,-6],"iliolumbar vein":[17,-12,-9],"inferior epigastric artery":[0,7,8],"inferior epigastric vein":[17,-1,-2],"inferior gluteal vein":[17,5,-7],"inferior phrenic artery":[0,-3,8],"internal pudendal vein":[17,-18,-3],"lateral sacral vein":[17,-7,-11],"obturator vein":[17,-16,-2],"superficial epigastric artery":[0,-4,3],"superior epigastric vein":[17,4,6],"superior gluteal vein":[17,9,-2],"testicular artery":[0,-9,-5],"testicular vein":[17,15,10],"marginal artery of colon":[0,8,5],"median sacral vein":[17,16,-2],"middle colic artery":[0,18,-9],"middle colic vein":[17,18,6],"pancreaticoduodenal vein":[17,14,10],"posterior inferior pancreaticoduodenal artery":[0,4,9],"posterior cecal artery":[0,3,-3],"posterior superior pancreaticoduodenal artery":[0,-16,7],"lumbar vein":[17,-5,-3],"lumbar artery":[0,-15,0],"sigmoid artery":[0,-1,7],"sigmoid vein":[17,-16,8],"splenic vein":[17,6,-3],"trunk of superior mesenteric artery":[0,1,4],"superior vena cava":[2,5,9],"superior mesenteric vein":[17,-18,-9],"superior phrenic vein":[17,7,-2],"superior rectal artery":[0,7,-1],"superior rectal vein":[17,-12,6],"interventricular foramen":[12,4,-7],"iliohypogastric nerve":[12,16,-6],"genitofemoral nerve":[12,13,8],"femoral branch of genitofemoral nerve":[12,-13,-8],"genital branch of genitofemoral nerve":[12,-18,-7],"lateral femoral cutaneous nerve":[12,-15,-1],"obturator nerve":[12,6,12],"anterior branch of obturator nerve":[12,15,10],"posterior branch of obturator nerve":[12,-6,-1],"femoral nerve":[12,8,-9],"anterior cutaneous branches of femoral nerve":[12,-18,-10],"saphenous nerve":[12,18,2],"infrapatellar branch of saphenous nerve":[12,17,8],"medial crural cutaneous branches of saphenous nerve":[12,-1,3],"superior gluteal nerve":[12,-11,6],"posterior femoral cutaneous nerve":[12,17,-1],"pudendal nerve":[12,-4,-10],"nerve to piriformis":[12,0,-5],"nerve to quadratus femoris":[12,3,-10],"sciatic nerve":[12,-1,0],"tibial nerve":[12,-8,2],"medial sural cutaneous nerve":[12,5,-8],"sural nerve":[12,-4,-5],"medial plantar nerve":[12,0,-1],"lateral plantar nerve":[12,-18,-5],"common fibular nerve":[12,15,-8],"sural communicating branch of common fibular nerve":[12,8,5],"deep fibular nerve":[12,0,-1],"superficial fibular nerve":[12,-14,9],"medial dorsal cutaneous nerve of foot":[12,17,5],"intermediate dorsal cutaneous nerve of foot":[12,-3,1],"fascia lata":[9,-6,-9],"lateral femoral intermuscular septum":[9,15,12],"medial femoral intermuscular septum":[9,16,-11],"crural fascia":[9,3,-7],"superior extensor retinaculum of ankle":[9,-18,-8],"inferior extensor retinaculum of ankle":[9,9,12],"superior fibular retinaculum":[9,-6,-9],"inferior fibular retinaculum":[9,-13,9],"flexor retinaculum of ankle":[9,17,4],"plantar aponeurosis":[9,-2,5],"suprapatellar bursa":[9,-15,0],"subcutaneous prepatellar bursa":[9,-10,10],"deep infrapatellar bursa":[9,15,-11],"subcutaneous infrapatellar bursa":[9,10,-4],"semimembranosus bursa":[9,-13,12],"iliopectineal bursa":[9,4,-5],"medial patellar retinaculum":[9,-3,5],"lateral patellar retinaculum":[9,-8,-2],"articular capsule of hip joint":[9,2,0],"acetabular labrum":[3,1,-3],"descending part of iliofemoral ligament":[8,13,10],"transverse part of iliofemoral ligament":[8,-10,-1],"pubofemoral ligament":[8,-14,-6],"ischiofemoral ligament":[8,-8,11],"ligament of head of femur":[8,1,-8],"articular capsule of knee joint":[9,14,-9],"superficial part of tibial collateral ligament":[8,11,-4],"deep part of tibial collateral ligament":[8,-14,9],"fibular collateral ligament":[8,8,-10],"oblique popliteal ligament":[8,-6,-12],"arcuate popliteal ligament":[8,-13,7],"medial meniscus":[9,18,-1],"lateral meniscus":[9,7,1],"anterior meniscotibial ligament of medial meniscus":[8,2,7],"posterior meniscotibial ligament of medial meniscus":[8,13,6],"anterior meniscotibial ligament of lateral meniscus":[8,-13,-7],"posterior meniscotibial ligament of lateral meniscus":[8,-8,-10],"anterior cruciate ligament":[8,-18,-6],"posterior cruciate ligament":[8,17,10],"transverse ligament of knee":[8,-6,6],"superior gluteal artery":[0,-12,-9],"inferior gluteal artery":[0,15,3],"medial circumflex femoral artery":[0,10,0],"superomedial superficial inguinal nodes":[9,-4,1],"superolateral superficial inguinal nodes":[9,-12,11],"inferior superficial inguinal nodes":[9,13,1],"proximal deep inguinal node":[9,4,-3],"intermediate deep inguinal node":[9,-7,4],"superficial popliteal nodes":[9,5,0],"deep popliteal nodes":[9,-12,-6],"gluteal region of skin":[9,-6,9],"anterior region of thigh skin":[9,-3,11],"posterior region of thigh skin":[9,12,9],"anterior region of leg skin":[9,-14,-9],"posterior region of leg skin":[9,7,-2],"dorsum of foot skin":[9,9,-3],"sole of foot skin":[9,-12,8],"left areolar tubercles":[6,-17,2],"left nipple":[6,-15,-7],"left areola":[6,-6,11],"left mammary lobes":[6,-7,-1],"left main lactiferous ducts":[6,14,-10],"left main lactiferous sinuses":[6,3,-11],"left suspensory ligaments":[8,-16,10],"right areolar tubercles":[6,1,8],"right nipple":[6,15,-7],"right areola":[6,17,10],"right main lactiferous sinuses":[6,1,12],"right main lactiferous ducts":[6,12,6],"right mammary lobes":[6,4,0],"right suspensory ligaments":[8,-15,12],"vagina":[6,-1,3],"cervicovaginal junction":[6,7,-9],"right ampulla of uterine tube":[6,-17,-11],"right uterine tube infundibulum":[6,-18,5],"left uterine tube infundibulum":[6,11,-8],"left ampulla of uterine tube":[6,-2,8],"uterovesical pouch":[6,14,-1],"right round ligament of uterus":[8,5,-7],"left round ligament of uterus":[8,4,-12],"right uterosacral ligament":[8,-4,0],"left uterosacral ligament":[8,-3,-1],"right cardinal ligament of uterus":[8,10,-4],"left cardinal ligament of uterus":[8,-15,-10],"right suspensory ligament of ovary":[8,3,-4],"left suspensory ligament of ovary":[8,7,12],"left ovarian ligament":[8,-10,-2],"right ovarian ligament":[8,14,-8],"right mesovarium":[6,14,-6],"left mesovarium":[6,-18,-9],"left ovary":[6,13,-4],"right ovary":[6,-11,6],"abdominal ostium of uterine tube":[6,13,4],"body of uterus":[6,11,8],"fundus of uterus":[6,9,7],"lower uterine segment":[6,-3,3],"posterior wall of uterus":[6,-2,-5],"anterior wall of uterus":[6,3,10],"cervix":[6,5,-1],"left uterine artery":[0,15,5],"right uterine artery":[0,-5,-3],"left uterine vein":[17,3,-8],"right uterine vein":[17,0,4],"coccyx":[6,1,6],"left pubis spongy bone":[1,-13,7],"right pubis spongy bone":[1,16,1],"right pubis compact bone":[1,12,1],"left pubis compact bone":[1,14,7],"right ilium compact bone":[1,15,-4],"left ilium compact bone":[1,18,-10],"left ilium spongy bone":[1,-16,-12],"right ilium spongy bone":[1,5,9],"right ischium compact bone":[1,11,10],"left ischium compact bone":[1,-4,2],"right ischium spongy bone":[1,-13,-2],"left ischium spongy bone":[1,-7,10],"right fimbriae of uterine tube":[6,-7,6],"left fimbriae of uterine tube":[6,-9,0]}};
  var CAT_AR = { artery: 'شرايين', bone: 'عظام', cardiovascular: 'قلب وأوعية', cartilage: 'غضاريف', digestive: 'هضمي', endocrine: 'غدد صماء', heart: 'قلب', ligament: 'أربطة', 'lower-exact': 'طرف سفلي دقيق', lymphatic: 'لمفي', muscle: 'عضلات', nerve: 'أعصاب', respiratory: 'تنفسي', sensory: 'حسي', skin: 'جلد', urinary: 'بولي', vein: 'أوردة' };
  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function shift(rgb, hueDeg, lightPct) {
    var r = rgb[0], g = rgb[1], b = rgb[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), h = 0;
    if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    h = (h + hueDeg + 360) % 360; l = Math.max(0.06, Math.min(0.94, l + lightPct / 100));
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, o;
    if (h < 60) o = [c, x, 0]; else if (h < 120) o = [x, c, 0]; else if (h < 180) o = [0, c, x];
    else if (h < 240) o = [0, x, c]; else if (h < 300) o = [x, 0, c]; else o = [c, 0, x];
    return [o[0] + m, o[1] + m, o[2] + m];
  }
  function hashShift(name) { var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0; return [(h % 37) - 18, ((h >> 6) % 25) - 12]; }
  var SYS_CAT = { skeleton: 'bone', muscles: 'muscle', joints: 'ligament', cardiovascular: 'artery', nervous: 'nerve', digestive: 'digestive', respiratory: 'respiratory', urinary: 'urinary', lymphatic: 'lymphatic', sensory: 'sensory', endocrine: 'endocrine', skin: 'skin', 'lower-exact': 'lower-exact' };
  /* Called by viewer patch for every part; returns [r,g,b] or null=keep original. */
  /* Full colour audit 2026-12-28 (Fariss: «ما عايز أي فراغات أو ألوان جايطة»):
     every system/layer/tissue checked against the 2,400 real part names.
     Root causes fixed here: (1) real mode returned the GLB default ivory
     [0.85,0.83,0.78] for EVERY part (channel spread 0.07 passed the old
     0.04 test) — the whole body was one washed-out colour; (2) tissues
     changed colour by layer (lower-exact nerves blue, diaphragm/tongue/
     laryngeal muscles teal/orange, sacrum grey via a female-hra class);
     (3) edu palette had neon cyan/teal/green and four indistinguishable
     reds. Now: tissue identity wins in every layer, real mode uses calm
     realistic tissue colours, edu stays distinct but muted, bone ivory. */
  var REAL_PAL = { digestive: '#c98a6b', bone: '#ead9b8', nerve: '#e6d28a', ligament: '#dcc491',
    sensory: '#a8c4cf', muscle: '#a03a34', endocrine: '#b98a7a', artery: '#c23b36', heart: '#96403a',
    vein: '#4a6396', cardiovascular: '#b84a44', cartilage: '#c3d5e2', respiratory: '#b98a7d',
    lymphatic: '#9dbb96', skin: '#d9a37e', urinary: '#b08a7c', 'lower-exact': '#b9a98c' };
  window.ApexStudioColor = function (part, mode) {
    var real = mode === 'real';
    /* GLB vertex colours are PACK-uniform (10 shade steps of one hue per
       pack: respiratory all pale pink-red [0.83,0.54,0.54], urinary all
       red [0.55,0.30,0.35]) — they carry no tissue identity. The old
       saturated-original early return therefore painted all 328
       respiratory parts (arteries, veins, cartilage, bronchi) one
       pink-red and all 18 urinary parts red, bypassing both palettes.
       Tissue rules + palette always decide, in real mode too. */
    if (mode === 'mono') return [0.62, 0.64, 0.68];
    var pal = real ? REAL_PAL : CLASS.pal;
    var en = String(part.en || part.name || '').toLowerCase().replace(/ \((right|left)\)$/, '');
    var type = String(part.type || '');
    var hs = hashShift(en || part.name || '');
    function tone(hex, hueCap, lightCap) {
      return shift(hexRgb(hex), Math.max(-hueCap, Math.min(hueCap, hs[0])),
                   Math.max(-lightCap, Math.min(lightCap, hs[1])));
    }
    /* Fariss 2026-12-28: in the muscles layer every true muscle stays in one
       calm red family (small shade steps only); tendon/fascia/ligament pale. */
    if (part.layer === 'muscles' || part.cat === 'muscles') {
      if (/tendon|\btendinous\b|aponeurosis/.test(en)) return tone('#d8c9a3', 0, 6);
      if (/fascia|retinaculum|membrane|septum|tract/.test(en)) return tone('#cbb59a', 0, 6);
      if (/ligament|capsule|bursa|cartilage/.test(en)) return tone('#e3cf9f', 0, 6);
      var muscleHex = real ? REAL_PAL.muscle : CLASS.pal.muscle;
      return shift(hexRgb(muscleHex), Math.max(-7, Math.min(7, hs[0])), Math.max(-6, Math.min(6, hs[1])));
    }
    /* Tissue identity in EVERY layer (type from the viewer + name keywords):
       a nerve is nerve-yellow and a ligament straw wherever it appears. */
    if (type === 'غضروف' || /cartilage/.test(en)) return tone(pal.cartilage, 0, 6);
    if (/tendon|\btendinous\b|aponeurosis/.test(en)) return tone('#d8c9a3', 0, 6);
    if (type === 'عصب' || type === 'عصب/جهاز عصبي' || /\bnerve\b|ganglion|plexus/.test(en)) return tone(pal.nerve, 4, 6);
    if (type === 'شريان' || /\bartery\b|arterial/.test(en)) return tone(pal.artery, 4, 6);
    if (/\bvein\b|venous/.test(en)) return tone(pal.vein, 4, 6);
    if (['رباط', 'قيد', 'جراب', 'محفظة', 'هلال', 'لفافة', 'حاجز', 'صفاق', 'مفصل/رباط'].indexOf(type) >= 0 ||
        /ligament|retinaculum|bursa|capsule|meniscus|fascia|septum|membrane|labrum/.test(en))
      return tone(pal.ligament, 0, 6);
    if (type === 'عقدة لمفية' || /lymph|inguinal nodes|popliteal nodes/.test(en)) return tone(pal.lymphatic, 4, 6);
    if (type === 'منطقة جلد' || /region of skin|skin region/.test(en)) return tone(pal.skin, 0, 6);
    if (type === 'عظم' || /^(sacrum|coccyx)$|\bbone\b/.test(en)) return tone(pal.bone, 0, 6);
    if (type === 'عضلة' || /^(diaphragm|tongue|vocalis)$|papillary muscle|pharyngeal constrictor|levator veli palatini|tensor veli palatini|uvular muscle|(extensor|flexor|abductor|adductor|pronator|supinator|opponens) (carpi|digitorum|digiti|pollicis|hallucis)|crico-arytenoid|thyro-arytenoid|transverse arytenoid|oblique arytenoid/.test(en))
      return tone(pal.muscle, 6, 6);
    if (real && /^(kidney|ureter|urinary bladder|urethra|testis|epididymis|prostate|seminal vesicle|deferent duct|corpus (cavernosum|spongiosum) of penis|zone of corpus spongiosum of penis)$/.test(en)) {
      if (en === 'kidney') return tone('#96584c', 0, 6); /* calm reddish-brown parenchyma */
      if (/^(ureter|urinary bladder|urethra)$/.test(en)) return tone('#c09a8e', 0, 6); /* pale rose-tan conduit */
      return tone('#a87f76', 0, 6); /* muted mauve-brown genital tissue */
    }
    var hit = CLASS.m[en];
    if (hit) {
      var cat0 = CLASS.cats[hit[0]];
      if (cat0 === 'female-hra') cat0 = 'urinary'; /* never grey void; female model itself stays cancelled */
      /* bone/cartilage: shade steps only — hue shifts made ivory blue/pink */
      if (cat0 === 'bone' || cat0 === 'cartilage')
        return shift(hexRgb(pal[cat0]), 0, Math.max(-9, Math.min(6, hit[2])));
      return shift(hexRgb(pal[cat0]), Math.max(-6, Math.min(6, hit[1])), Math.max(-6, Math.min(6, hit[2])));
    }
    var cat = SYS_CAT[part.layer] || SYS_CAT[part.cat] || 'bone'; /* every part colored, never blank */
    if (cat === 'bone' || cat === 'cartilage') return tone(pal[cat], 0, 6);
    return tone(pal[cat], 6, 6);
  };
  window.ApexAnatomyStudio = { prefs: prefs, classTotal: Object.keys(CLASS.m).length, cats: CLASS.cats, palette: CLASS.pal, realPalette: REAL_PAL };

  /* MAX round pure helpers (Fariss 2026-12-28 «أكمل طور ماكس»): saved views
     are local-only data, possibly imported from a file, so every field is
     sanitized before it can touch the viewer — unknown systems/layers are
     dropped (never invented, no female model), numbers must be finite and
     clamped, names are plain text (rendered with textContent, never HTML). */
  var ANATOMY_LAYER_KEYS = ['skeleton', 'muscles', 'joints', 'cardiovascular', 'nervous', 'digestive', 'respiratory', 'urinary', 'lymphatic', 'sensory', 'endocrine', 'skin', 'lower-exact'];
  var PLANE_AXES = { transverse: 1, sagittal: 0, coronal: 2 }; /* viewer clipAxis: 0 sagittal x, 1 transverse y, 2 coronal z */
  function finNum(x) { return typeof x === 'number' && isFinite(x); }
  function clampNum(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function viewHash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function sanitizeAnatomyView(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    var known = {}; ANATOMY_LAYER_KEYS.forEach(function (k) { known[k] = true; });
    var cam = null;
    if (v.cam && finNum(v.cam.yaw) && finNum(v.cam.pitch) && finNum(v.cam.dist) && v.cam.dist > 0 &&
        Array.isArray(v.cam.t) && v.cam.t.length === 3 && v.cam.t.every(finNum)) {
      cam = { yaw: v.cam.yaw, pitch: clampNum(v.cam.pitch, -1.55, 1.55), dist: clampNum(v.cam.dist, 0.05, 50), t: v.cam.t.slice() };
    }
    var layers = {}, opacity = {};
    if (v.layers && typeof v.layers === 'object') ANATOMY_LAYER_KEYS.forEach(function (k) { if (k in v.layers) layers[k] = !!v.layers[k]; });
    if (v.opacity && typeof v.opacity === 'object') ANATOMY_LAYER_KEYS.forEach(function (k) {
      if (finNum(v.opacity[k])) opacity[k] = clampNum(v.opacity[k], 0.05, 1);
    });
    var curSys = known[v.curSys] ? v.curSys : null;
    if (!cam && !curSys && !Object.keys(layers).length) return null;
    var clip = null;
    if (v.clip && typeof v.clip === 'object') {
      clip = { on: !!v.clip.on, frac: finNum(v.clip.frac) ? clampNum(v.clip.frac, 0, 1) : 0.5,
               axis: [0, 1, 2].indexOf(v.clip.axis) >= 0 ? v.clip.axis : PLANE_AXES.transverse };
    }
    var peel = null;
    if (Array.isArray(v.peel)) {
      peel = []; var total = 0;
      v.peel.slice(0, 40).forEach(function (layer) {
        if (!Array.isArray(layer) || total >= 600) return;
        var names = layer.filter(function (n) { return typeof n === 'string' && n && n.length <= 160; }).slice(0, 600 - total);
        total += names.length; if (names.length) peel.push(names);
      });
    }
    var name = typeof v.name === 'string' && v.name.trim() ? v.name.trim().slice(0, 80) : 'عرض محفوظ';
    var out = { id: typeof v.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v.id) ? v.id : null,
      name: name, cam: cam, layers: layers, opacity: opacity, curSys: curSys,
      curHidden: !!v.curHidden, clip: clip, peel: peel,
      selName: typeof v.selName === 'string' && v.selName.length <= 160 ? v.selName : null };
    if (!out.id) out.id = 'v' + viewHash(JSON.stringify(out));
    return out;
  }
  /* Peel targets true muscles only: tendon/fascia/ligament parts that ride
     in the muscles layer must not be counted or hidden as «عضلة». */
  function isTrueMuscleName(name) {
    return !/tendon|\btendinous\b|aponeurosis|fascia|retinaculum|membrane|septum|tract|ligament|capsule|bursa|cartilage/i.test(String(name || ''));
  }
  window.ApexAnatomyStudio.maxViews = { sanitize: sanitizeAnatomyView, layerKeys: ANATOMY_LAYER_KEYS.slice(), planeAxes: PLANE_AXES, isTrueMuscleName: isTrueMuscleName };


  var ICONS = {
    systems: '<path d="M12 20.5S4 15.4 4 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.6c0 5.8-8 10.9-8 10.9Z"/><path d="M4 12h4l1.6-2.6L12 14l1.4-2H20"/>',
    regions: '<circle cx="12" cy="3.8" r="2"/><path d="M9 7.2c1.8-.7 4.2-.7 6 0l1.2 5.2-1.7.5-.7-3.4v4.3l1.6 7.2h-2.5L12 15.6 11.1 21H8.6l1.6-7.2V9.5l-.7 3.4-1.7-.5Z"/>',
    layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5Z"/><path d="m3.5 12.5 8.5 4.2 8.5-4.2M3.5 16.5 12 20.7l8.5-4.2"/>',
    tools: '<path d="M20 4c-5 .6-9.6 4.4-11.8 9.6L5 20.5a1.6 1.6 0 0 0 2.3 1.4l4.5-4.2C16.4 15.6 19.4 10 20 4Z"/><path d="m8.2 13.8 2 2M14.5 9.5c1.4-.2 2.8-1 3.8-2.2"/>',
    more: '<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>',
    bone: '<path d="M7 10a2.6 2.6 0 1 1 2.4-3.4L15 12a2.6 2.6 0 1 1 3.4 2.4 2.6 2.6 0 1 1-2.4 3.4L10.4 12.2A2.6 2.6 0 1 1 7 10Z"/>',
    muscle: '<path d="M5 19c6 1 13-4 14-12-1.5-.8-3.5-.5-5 1C11 6 6 9.5 5 14c-.4 1.8-.2 3.6 0 5Z"/><path d="M8 16c3-1 6-4 7-8"/>',
    joint: '<circle cx="9" cy="8" r="3.4"/><circle cx="15.5" cy="16" r="3.4"/><path d="m11.5 10.5 1.8 2.8"/>',
    heart: '<path d="M12 20.5S4 15.4 4 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.6c0 5.8-8 10.9-8 10.9Z"/><path d="M4 12h4l1.6-2.6L12 14l1.4-2H20"/>',
    nerve: '<path d="M9 4a3.5 3.5 0 0 0-3.4 4A4 4 0 0 0 8 15.6V19a2 2 0 0 0 4 0V6.5A3.5 3.5 0 0 0 9 4Z"/><path d="M15 4a3.5 3.5 0 0 1 3.4 4A4 4 0 0 1 16 15.6V19a2 2 0 0 1-4 0"/>',
    lung: '<path d="M11 4v7M11 8c-2.5.3-5 2.6-5.6 6-.4 2.4.6 5 2.6 5 2.2 0 3-2 3-4.5ZM13 8c2.5.3 5 2.6 5.6 6 .4 2.4-.6 5-2.6 5-2.2 0-3-2-3-4.5Z"/>',
    digestive: '<path d="M9 3v5c0 2-2.5 2.4-2.5 5A5.5 5.5 0 0 0 12 18.5c3.4 0 5.5-2.4 5.5-5.5 0-1.8-.8-3-2-4"/>',
    urinary: '<path d="M9 4C6 4 4.5 7 5 10.5 5.4 14 7.5 17 10 17c1.6 0 2-1.4 2-3V7c0-1.7-1.2-3-3-3ZM15 4c3 0 4.5 3 4 6.5C18.6 14 16.5 17 14 17c-1.6 0-2-1.4-2-3V7c0-1.7 1.2-3 3-3Z"/>',
    lymph: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="12" cy="16.5" r="3"/><path d="M10.5 10.5 11 13.8M13.5 10.5 13 13.8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/>',
    gland: '<circle cx="12" cy="12" r="3.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    skin: '<path d="M4 8c3-2.4 13-2.4 16 0v8c-3 2.4-13 2.4-16 0Z"/><path d="M4 12c3 2.4 13 2.4 16 0"/>',
    leg: '<path d="M9 3h6l-1 8 3 4-1 6h-4l-2-6-1-12Z"/>'
  };
  function icon(name, color) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.more) + '</svg>';
  }
  var SYS_ICON = { Skeleton: ['bone', 'bone'], Muscles: ['muscle', 'muscle'], Joints: ['joint', 'ligament'], Cardio: ['heart', 'artery'], Nervous: ['nerve', 'nerve'], Digestive: ['digestive', 'digestive'], Respiratory: ['lung', 'respiratory'], Urinary: ['urinary', 'urinary'], 'Lymphatic ⚠ 3 only': ['lymph', 'lymphatic'], Sensory: ['eye', 'sensory'], Endocrine: ['gland', 'endocrine'], 'Skin ⚠ 3 only': ['skin', 'skin'], 'Lower exact': ['leg', 'lower-exact'] };

  function css() {
    if (document.getElementById('an-studio-css')) return;
    var s = document.createElement('style'); s.id = 'an-studio-css';
    s.textContent = [
      '.an-root.an-studio-root{position:relative;display:block!important;height:calc(100dvh - 64px - env(safe-area-inset-bottom,0px))!important;min-height:420px}',
      '.an-studio-root .an>.an-loading{display:block!important;visibility:visible!important}',
      /* old absolute stage/wrap overlay rules deleted: calm in-flow rows own layout */
      '.an-studio-root .an-card{position:static!important;inset:auto!important;max-height:none!important;overflow:visible!important;padding:8px 10px;font-size:.86rem;background:transparent;box-shadow:none;border:0}',
      '.an-studio-root .an-views{top:64px}',
      '.an-top{position:absolute;top:8px;inset-inline:8px;z-index:9;display:flex;gap:8px;align-items:center;pointer-events:none}',
      '.an-top>*{pointer-events:auto}',
      '.an-top button{flex:none;white-space:nowrap;padding:9px 10px}',
      '.an-top input[type=search]{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--border);border-radius:99px;background:color-mix(in srgb,var(--surface) 88%,transparent);color:var(--text);font-size:16px}',
      '.an-tray{position:absolute;bottom:10px;inset-inline:10px;z-index:10;display:flex;gap:6px;padding:7px;border-radius:22px;background:color-mix(in srgb,var(--surface) 90%,transparent);border:1px solid var(--border);box-shadow:var(--shadow)} /* v5.368 no backdrop blur: repainting blur over the live canvas froze buttons after femur */',
      '.an-tray button{flex:1;min-height:48px;border:0;border-radius:16px;background:transparent;color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:.78rem;cursor:pointer}',
      '.an-tray button svg{width:31px;height:31px;stroke-width:1.9}',
      '.an-tray button{background:transparent!important;border:0!important;box-shadow:none!important}',
      '.an-tray button[aria-pressed=true]{background:transparent!important;color:var(--accent);font-weight:800}',
      '.an-tray button[aria-pressed=true] span{border-bottom:3px solid var(--accent);border-radius:2px;padding-bottom:1px}',
      '.an-drawer{position:absolute;bottom:86px;inset-inline:10px;z-index:9;max-height:46dvh;overflow:auto;border-radius:20px;background:color-mix(in srgb,var(--surface) 96%,transparent);border:1px solid var(--border);box-shadow:var(--shadow);padding:12px}',
      '.an-drawer h3{margin:2px 4px 10px;font-size:.95rem}',
      '.an-drawer .an-bar{display:flex!important;flex-wrap:wrap;gap:8px;overflow:visible}',
      '.an-sysgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:4px}',
      '.an-sysgrid button{min-height:54px;border:0;background:transparent;box-shadow:none;color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:.72rem;cursor:pointer;padding:6px 2px}',
      '.an-sysgrid button svg{width:28px;height:28px}',
      '.an-sysgrid button[aria-pressed=true]{color:var(--accent);font-weight:800}',
      '.an-sysgrid button[aria-pressed=true] span{border-bottom:3px solid var(--accent)}',
      '.an-legend{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:5px 10px}',
      '.an-legend div{display:flex;align-items:center;gap:8px;font-size:.85rem}',
      '.an-legend i{width:16px;height:16px;border-radius:5px;flex:none}',
      '.an-seg{display:flex;gap:6px;flex-wrap:wrap}',
      '.an-seg button{flex:1;min-height:48px;border-radius:14px;border:1px solid var(--border);background:var(--surface2);color:var(--text);cursor:pointer}',
      '.an-seg button[aria-pressed=true]{background:var(--accent);color:var(--on-accent);font-weight:700}',
      '.an-custom{display:grid;gap:6px;margin-top:10px}',
      '.an-custom div{display:flex;align-items:center;gap:8px}',
      '.an-custom span{flex:1}',
      '.an-custom button{min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--border);background:var(--surface2);color:var(--text);cursor:pointer}',
      '.an-focus-exit{position:absolute;bottom:14px;inset-inline-end:14px;z-index:11;width:52px;height:52px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:1.1rem;cursor:pointer}',
      '.an-studio-root.focus .an-tray,.an-studio-root.focus .an-drawer,.an-studio-root.focus .an-top,.an-studio-root.focus .an-views{display:none!important}',
      '.an-entry{outline:2px solid var(--accent)!important;font-weight:800!important}',
      
      '.an-studio-root .apex238-panel{position:absolute!important;bottom:88px;inset-inline:10px;z-index:8;max-height:min(62dvh,560px);overflow:auto;overscroll-behavior:contain;border-radius:18px;border:1px solid var(--border);background:color-mix(in srgb,var(--surface) 96%,transparent);box-shadow:var(--shadow)}',
      '.an-studio-root .apex238-panelbar{position:static!important;flex:none;flex-wrap:wrap;background:var(--surface)}' /* .31 one panel owner: opaque fixed bar, never sticky over card text */,
      '.an-studio-root .apex238-panel .an-card>*{overflow-wrap:anywhere}',
      '@media (min-width:760px) and (orientation:landscape){.an-studio-root .apex238-panel{top:64px;bottom:88px;inset-inline-start:auto;inset-inline-end:10px;width:min(430px,44vw);max-height:none}}' /* v5.368 card never clips its text; panel scrolls as one */,
      '.an-studio-root .apex238-panel .an-card b{font-size:1rem}',
      '.an-studio-root .apex238-panel .an-act{position:static!important;background:none!important;padding:6px 0 2px}' /* .31 actions in flow, never over text */,
      '.an-studio-root.focus .apex238-panel{display:none!important}',
      '.an-layrow{display:flex;align-items:center;gap:6px;min-height:44px;padding:5px 0;border-bottom:1px solid var(--border)}.an-layrow b{flex:1;min-width:84px;font-size:.9rem}.an-layrow button{min-height:44px;min-width:44px;padding:6px 10px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}.an-layrow button[aria-pressed=true]{background:var(--accent);color:var(--on-accent);border-color:var(--accent);font-weight:800}.an-laypresets{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.an-laypresets button{min-height:44px;padding:7px 12px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font-weight:700}.an-layrow{flex-wrap:wrap}.an-viewname{flex:1 1 160px;width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--border);border-radius:14px;background:var(--surface);color:var(--text);font-size:16px}.an-viewmeta{display:block;font-size:.78rem;color:var(--muted);font-weight:400}.an-laypresets button[disabled]{opacity:.45;cursor:default}',
      '.apex235-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.an-drawer .an-bar{position:static!important;inset:auto!important}',
      '@media (min-width:900px) and (orientation:landscape){.an-drawer{inset-inline:auto;inset-inline-start:10px;top:64px;bottom:86px;width:300px;max-height:none}.an-tray{inset-inline:auto;inset-inline-start:10px;width:300px}}',
      '@media (max-width:480px){.an-drawer{max-height:52dvh}.an-tray button{font-size:.72rem}}',
      /* Fariss 2026-12-28: calm restructured bar — nothing floats or covers the model.
         Fixed rows: search / model / open panel (in flow) / four-button bar. */
      '.an-root.an-studio-root>*{flex:none!important}',
      '#view.an-studio-root{padding:0!important}',
      '.an-root.an-studio-root{display:flex!important;flex-direction:column;justify-content:flex-start;padding:0!important;height:calc(100dvh - 60px)!important}',
      '.an-root.an-studio-root .an-top{position:static!important;order:0;flex:none;padding:6px 8px 2px;pointer-events:auto}',
      '.an-root.an-studio-root .an{position:relative!important;inset:auto!important;order:1;flex:1 1 auto!important;min-height:0;max-height:none!important}',
      '.an-root.an-studio-root .an-drawer{position:static!important;order:2;flex:none;max-height:26dvh;margin:4px 8px 0}',
      '.an-tools-body>button,.an-tools-primary>button,.an-seg button{max-width:100%;white-space:normal;overflow-wrap:anywhere;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.an-root.an-studio-root .an-tray button{min-height:44px}.an-root.an-studio-root .an-tray button svg{width:24px;height:24px}.an-root.an-studio-root .an-top{padding:4px 8px 0}',
      'body.anatomy-route .apex-section-bar{min-height:0!important;padding:2px 8px!important}body.anatomy-route .apex-section-bar button{min-height:36px!important;padding:2px 12px!important}.an-root.an-studio-root .an-top input[type=search]{padding:7px 12px}.an-root.an-studio-root .an-top button{padding:7px 12px}',
      '.an-root.an-studio-root .apex238-panel{position:static!important;order:2;flex:none;max-height:30dvh;margin:4px 8px 0}',
      '.an-root.an-studio-root .an-tray{position:static!important;order:3;flex:none;margin:4px 8px 8px}',
      '.an-root.an-studio-root .an-focus-exit{position:static!important;order:3;flex:none;width:auto;height:52px;margin:4px 8px 8px;border-radius:16px}',
      '.an-studio-root .an-views{position:static!important;display:flex;flex-wrap:wrap;gap:6px}',
      '.an-studio-root .an-list{position:static!important;width:auto;max-height:32dvh;border:1px solid var(--border);border-radius:14px}',
      '.an-drawer .an-cube-wrap{position:relative;width:64px;height:84px}',
      /* Fariss 2026-12-29: Tools radical cleanup — 8 primary buttons visible,
         everything else folded into 3 closed groups, no function deleted. */
      '.an-tools-primary{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:8px}',
      '.an-tools-primary>button,.an-tools-primary>label{min-height:48px;display:flex;align-items:center;justify-content:center;gap:6px;text-align:center}',
      '.an-tools-group{border-top:1px solid var(--border)}',
      '.an-tools-group>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:700;padding:0 4px;list-style:none}',
      '.an-tools-group>summary::-webkit-details-marker{display:none}',
      '.an-tools-group>summary::after{content:"▸";margin-inline-start:auto;color:var(--muted)}',
      '.an-tools-group[open]>summary::after{content:"▾"}',
      '.an-tools-body{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 10px;align-items:center}',
      '.an-tools-body>button{min-height:44px}',
      '@media (orientation:landscape) and (max-height:500px){.an-root.an-studio-root .an-tray button{min-height:44px}.an-root.an-studio-root .an-tray button svg{width:18px;height:18px}.an-studio-root .an-drawer,.an-studio-root .apex238-panel{max-height:22dvh}.an-tray button{min-height:44px}.an-tray button svg{width:20px;height:20px}.an-studio-root .apex-section-bar button{min-height:36px;padding:2px 10px}.an-studio-root .an-top>*{min-height:40px}.an-studio-root .an-tray{padding:2px 8px;margin:2px 8px}.an-root.an-studio-root .an-drawer{margin-top:0}.an-root.an-studio-root .an>.an-stage{min-height:140px!important}.an-studio-root .apex-section-bar{min-height:0;padding:0 8px}.an-studio-root .an-top{min-height:40px;padding:0 8px}}'
      ,'@media (orientation:landscape) and (max-height:500px){body.anatomy-route #bottomnav{display:none!important}body.anatomy-route #main{padding-bottom:0!important}.an-root.an-studio-root{height:100dvh!important;min-height:0!important}}'
      /* stage .57 theatre modes: explore/study/move + draggable sheet */
      ,'.an-modes{display:flex;gap:6px;flex:none}'
      ,'.an-modes button{min-height:44px;padding:7px 12px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer;font-weight:700;white-space:nowrap}'
      ,'.an-modes button[aria-pressed=true]{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}'
      ,'.an-sheet-handle{display:flex;align-items:center;gap:8px;min-height:44px;cursor:grab;touch-action:none;user-select:none}'
      ,'.an-sheet-handle i{flex:1;height:5px;border-radius:99px;background:var(--border)}'
      ,'.an-sheet-close{min-width:44px;min-height:44px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}'
      ,'.an-studio-root[data-stage-mode=study] .apex238-panel{max-height:30dvh}'
      ,'.an-studio-root[data-stage-mode=study] .an-drawer{max-height:30dvh}'
      ,'.an-studio-root[data-stage-mode=move] .apex238-panel,.an-studio-root[data-stage-mode=move] .an-drawer{max-height:22dvh}'
      ,'.an-studio-root[data-stage-mode=explore] .apex238-panel{max-height:30dvh}' /* .37 Fariss «بطاقة العضلات وين»: 20dvh hid the card */
      ,'.an-studio-root[data-stage-mode=explore] .an-drawer{max-height:20dvh}'
      ,'.an-studio-root .apex238-panel,.an-studio-root .an-drawer{position:static!important;z-index:auto!important;opacity:1!important}'
      ,'.an-studio-root .apex238-panel .an-act button,.an-studio-root .an-card button{opacity:1!important;min-height:44px;white-space:normal;overflow:visible}'
      ,'.an-studio-root .an-drawer{overflow:auto!important;overscroll-behavior:contain;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}'
      ,'.an-studio-root .apex238-panel{overflow:hidden!important;flex-direction:column}.an-studio-root .apex238-panel.has:not([hidden]){display:flex!important}.an-studio-root .apex238-panel[hidden],.an-studio-root .an-drawer[hidden]{display:none!important}.an-studio-root.apex238-panelfull .apex238-panel{max-height:min(62dvh,560px)!important}' /* .31 single scroll region inside */
      ,'.an-studio-root .apex238-panel>:not(.apex238-panelbar){flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}'
      ,'.an-studio-root .an-list.an-search-suggest{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 118px);inset-inline:8px;width:auto;max-height:55dvh;z-index:90!important;background:var(--surface);border:1px solid var(--border);border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:auto}'
      ,'.an-studio-root .an-list.an-search-suggest[hidden]{display:none!important}'
      ,'.an-studio-root .apex238-panel [data-hbd-link]{position:static;min-height:48px;width:100%}' /* P1: sticky bottom overlapped the tray/nav */
    ].join('\n');
    document.head.appendChild(s);
  }

  var TRAY = { systems: ['الأنظمة', 'systems'], layers: ['الطبقات', 'layers'], tools: ['أدوات', 'tools'] }; /* stage 4: «المزيد» drawer merged into Tools, duplicate deleted */
  var builtFor = null, builtStage = null;
  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }

  function applyMode() {
    if (window.__anatomy && window.__anatomy.setColorMode) window.__anatomy.setColorMode(prefs.mode);
  }
  var lastParts = null;
  var tickN = 0;
  setInterval(function () {
    if (document.hidden || !document.body.classList.contains('anatomy-route')) return; /* perf: no churn off the anatomy route */
    tickN++;
    var a = window.__anatomy;
    if (a && a.parts && a.parts.length && a.parts !== lastParts) { lastParts = a.parts; applyMode(); }
    if (tickN % 5 === 1) enhanceEntry(); /* v5.368 was: full button scan every 700ms */
    var root = document.querySelector('.an-root');
    if (root) { var st = root.querySelector('.an-stage');
      /* perf root: dedupe scans only on stage change / slow cadence */
      if (st !== builtStage || tickN % 5 === 0) dedupe(root);
      /* v5.307: viewer recreates stage/card/bars on every system switch;
         rebuilding only per-root left dead drawers + visible old bars and
         stacked stale cards (femur/sclera/tooth). Rebuild per-stage. */
      if (st && (builtFor !== root || builtStage !== st)) build(root); }
  }, 700);

  function enhanceEntry() {
    if (document.querySelector('.an-entry')) return;
    document.querySelectorAll('button,a').forEach(function (b) {
      if (/التشريح ثلاثي الأبعاد|3D Anatomy/.test(b.textContent || '') && !b.classList.contains('an-entry')) {
        b.classList.add('an-entry'); b.setAttribute('aria-label', 'التشريح — Anatomy Studio');
      }
    });
  }

  /* Exactly one structure card + one spotter; stale panel copies from the
     previous system are removed, the fresh wrap copy wins (replace, never
     accumulate). Fresh lists in wrap/stage likewise replace panel copies. */
  function dedupe(root) {
    var wrap = root.querySelector('.an'); if (!wrap) return;
    var freshCard = wrap.querySelector(':scope > .an-card');
    var cards = root.querySelectorAll('.an-card');
    if (cards.length > 1) { var keep = freshCard || cards[cards.length - 1];
      cards.forEach(function (c) { if (c !== keep) c.remove(); }); }
    var spots = root.querySelectorAll('#decisive-spotter');
    if (spots.length > 1) spots.forEach(function (x, i) { if (i < spots.length - 1) x.remove(); });
    var freshLists = wrap.querySelectorAll('.an-list');
    if (freshLists.length) { var keepSet = new Set(freshLists);
      root.querySelectorAll('.an-list:not([data-anatomy-regions])').forEach(function (n) { if (!keepSet.has(n)) n.remove(); }); /* v5.415 keep regions panel */ }
  }
  function tag(n, id) { if (n) n.dataset.anOrig = id; return n; }

  function build(root) {
    var wrap = root.querySelector('.an'), stage = root.querySelector('.an-stage');
    if (!wrap || !stage) return;
    builtFor = root; builtStage = stage; css();
    root.classList.remove('an-studio'); root.classList.add('an-studio-root');
    root.classList.toggle('focus', !!prefs.focus);
    dedupe(root);
    /* .33: spotter toggle created before the section bar existed sat as
       its own 48px row squeezing the stage; file it into the bar. */
    var spotTgl = root.querySelector(':scope > .an-spotter-toggle');
    var secBar = root.querySelector(':scope > .apex-section-bar');
    if (spotTgl && secBar) secBar.appendChild(spotTgl);
    /* Rescue originals moved into previous drawers (nav bars persist across
       system switches; wrap bars are recreated fresh and win over stale). */
    var rescued = {};
    root.querySelectorAll('[data-an-orig]').forEach(function (n) { rescued[n.dataset.anOrig] = n; });
    /* Fariss 2026-12-29: hidden studio deleted. Controls arrive detached
       via __anatomyControls and are filed into the visible drawers; their
       containers are then removed. Systems render from __anatomyNav data.
       No legacy nav/bars exist under this layer. */
    var ctl = window.__anatomyControls || {};
    var toolBar = tag(ctl.tool || rescued.tool, 'tool');
    var layerBar = tag(ctl.layer || rescued.layer, 'layer');
    var oldBar = tag(ctl.studio || rescued.old, 'old');
    var offBar = tag(ctl.offline || rescued.off, 'off');
    var viewDock = tag(rescued.viewdock, 'viewdock');
    /* P0 cycle 6 root cause: after the first build the search input
       lives in .an-top, not in toolBar — removing .an-top destroyed
       the live search (with its listeners) on every system switch,
       so typing produced no suggestions at all. Rescue it first. */
    var rescuedSearch = root.querySelector(':scope > .an-top input[type=search]');
    root.querySelectorAll(':scope > .an-top,:scope > .an-tray,:scope > .an-drawer,:scope > .an-focus-exit')
      .forEach(function (n) { n.remove(); });
    var search = (toolBar ? toolBar.querySelector('input[type=search]') : null) || rescuedSearch;

    var top = el('div', 'an-top');
    if (search) { search.placeholder = 'ابحث عن تركيب…'; top.appendChild(search); }
    root.appendChild(top); /* calm top: search only; layers/focus live in the bottom bar/menus */

    var drawers = {};
    function drawer(id, title) {
      var d = el('section', 'an-drawer'); d.hidden = true; d.dataset.drawer = id;
      d.appendChild(el('h3', null, title)); root.appendChild(d); drawers[id] = d; return d;
    }
    /* Systems: icon grid driving the original system buttons (no function loss) */
    var dSys = drawer('systems', 'الأنظمة — اضغط لفتح النظام');
    var grid = el('div', 'an-sysgrid'); dSys.appendChild(grid);
    function paintSystems() {
      grid.textContent = '';
      var nav = window.__anatomyNav; if (!nav) return;
      nav.systems.forEach(function (sy) {
        var name = sy.en, label = sy.ar || sy.en, meta = SYS_ICON[name] || ['systems', 'bone'];
        var b = el('button', null, icon(meta[0], CLASS.pal[meta[1]]) + '<span>' + label + '</span> <span dir="ltr" style="font-size:11px;opacity:.65">' + name + '</span>');
        b.type = 'button'; b.setAttribute('aria-pressed', String(sy.k === nav.current));
        b.onclick = function () { nav.open(sy.k); setTimeout(paintSystems, 350); closeDrawers(); };
        grid.appendChild(b);
      });
    }
    var subBox = el('div', 'an-seg'); subBox.dataset.subControls = '1';
    var jointBox = el('div', 'an-seg'); jointBox.dataset.jointControls = '1';
    function paintSub() {
      subBox.textContent = ''; jointBox.textContent = '';
      var nav = window.__anatomyNav; if (!nav) return;
      nav.packs.forEach(function (pk) {
        var b = el('button', null, pk.ar || pk.en); b.type = 'button';
        b.setAttribute('aria-pressed', String(pk.id === nav.pack));
        b.onclick = function () { nav.open(nav.current, pk.id); closeDrawers(); };
        subBox.appendChild(b);
      });
      nav.joints.forEach(function (j) {
        var b = el('button', null, '🦴 ' + (j.ar || j.en)); b.type = 'button';
        b.onclick = function () { nav.focusJoint(j.id); closeDrawers(); };
        jointBox.appendChild(b);
      });
    }
    window.addEventListener('apex-anatomy-nav', function () { paintSystems(); paintSub(); });
    paintSystems(); paintSub();
    /* Stage 4 classification: أنظمة (grid above) / مناطق (packs) / مفاصل (joints).
       The 8 Arabic zone shortcuts duplicated these exact destinations and
       were deleted; the regions panel button keeps its unique function. */
    dSys.appendChild(el('h3', null, 'المناطق'));
    dSys.appendChild(subBox);
    if (ctl.region) dSys.appendChild(ctl.region);
    dSys.appendChild(el('h3', null, 'المفاصل'));
    dSys.appendChild(jointBox);
    /* Layers: depth slider over real layer toggles + original layer bar */
    var dLay = drawer('layers', 'الطبقات — إظهار/تعتيم/إخفاء');
    function syncDepth() { /* منزلق العمق أُلغي: مكرر مع الوصفات والمختار */ }
    window.__apexSyncDepth = syncDepth;
    /* Fariss 2026-12-28: clear Layers button — he chooses which layers show.
       Each system: show / fade / hide, plus one-tap presets. Current system
       hides via part visibility (setLayer keeps the base system), others via
       real layer load/unload. No floating controls: button sits in top bar. */
    var LAYERS = [['skeleton','العظام'],['muscles','العضلات'],['joints','المفاصل والأربطة'],['cardiovascular','القلب والأوعية'],['nervous','الأعصاب'],['digestive','الهضمي'],['respiratory','التنفسي'],['urinary','البولي والتناسلي'],['lymphatic','اللمفي'],['sensory','الحسي'],['endocrine','الغدد الصماء'],['skin','الجلد'],['lower-exact','الطرف السفلي الدقيق']];
    var layStatus = el('p', 'small', 'اختر لكل طبقة: إظهار أو تعتيم أو إخفاء.');
    layStatus.setAttribute('role', 'status');
    var layBox = el('div', null); layBox.dataset.layersChooser = '1';
    var layBusy = false;
    var layVisCache = null;
    function layState(k) {
      var A = window.__anatomy; if (!A) return 'hide';
      var op = (A.layerOpacity && A.layerOpacity()[k]) || 1;
      if (k === A.curSys) {
        if (!layVisCache) { layVisCache = {}; A.parts.forEach(function (x) { if (x.visible) layVisCache[x.layer] = true; }); }
        var vis = !!layVisCache[k];
        if (!vis) return 'hide';
        return op < 0.95 ? 'fade' : 'show';
      }
      if (!A.layers || !A.layers()[k]) return 'hide';
      return op < 0.95 ? 'fade' : 'show';
    }
    function paintLayers() {
      layVisCache = null; /* one parts scan per paint, not one per layer */
      layBox.textContent = '';
      LAYERS.forEach(function (L) {
        var k = L[0], st = layState(k);
        var row = el('div', 'an-layrow');
        row.appendChild(el('b', null, L[1]));
        /* زر واحد دوّار لكل طبقة بدل ثلاثة (فارس: أزرار كثيرة بلا فائدة) */
        var NEXT = { show: 'fade', fade: 'hide', hide: 'show' };
        var MODE_AR = { show: '👁 إظهار', fade: '◐ تعتيم', hide: '✕ إخفاء' };
        var b = el('button', null, MODE_AR[st]); b.type = 'button';
        b.dataset.layer = k; b.dataset.mode = st;
        b.setAttribute('aria-label', L[1] + ': ' + MODE_AR[st] + ' — اضغط للتبديل');
        b.setAttribute('aria-pressed', String(st !== 'hide'));
        b.disabled = layBusy;
        b.onclick = function () { applyLayer(k, NEXT[layState(k)]); };
        row.appendChild(b);
        layBox.appendChild(row);
      });
    }
    window.__apexPaintLayers = paintLayers;
    async function applyLayer(k, mode) {
      var A = window.__anatomy; if (!A || layBusy) return;
      layBusy = true; paintLayers();
      layStatus.textContent = 'جارٍ تطبيق الطبقة…';
      try {
        if (mode === 'hide') {
          if (A.setLayerOpacity) A.setLayerOpacity(k, 1);
          if (k === A.curSys) A.parts.forEach(function (x) { if (x.layer === k) x.visible = false; });
          else if (A.setLayer) await A.setLayer(k, false);
        } else {
          if (k === A.curSys) A.parts.forEach(function (x) { if (x.layer === k) x.visible = true; });
          else if (A.setLayer) await A.setLayer(k, true);
          if (A.setLayerOpacity) A.setLayerOpacity(k, mode === 'fade' ? 0.3 : 1);
        }
        layStatus.textContent = 'تم. اختر الطبقات كما تريد.';
      } catch (e) { layStatus.textContent = 'تعذّر تطبيق الطبقة — أعد المحاولة.'; }
      layBusy = false; paintLayers();
      window.dispatchEvent(new Event('resize'));
    }
    var presets = el('div', 'an-laypresets');
    [['عضلات + عظام', { skeleton: 'show', muscles: 'show' }],
     ['عضلات فقط', { muscles: 'show' }],
     ['عظام فقط', { skeleton: 'show' }],
     ['أوعية + أعصاب', { cardiovascular: 'show', nervous: 'show', skeleton: 'fade' }],
     ['إظهار الكل', null]].forEach(function (pr) {
      var b = el('button', null, pr[0]); b.type = 'button';
      b.onclick = async function () {
        if (layBusy) return;
        for (var i = 0; i < LAYERS.length; i++) {
          var k = LAYERS[i][0];
          var mode = pr[1] ? (pr[1][k] || 'hide') : 'show';
          if (layState(k) !== mode) await applyLayer(k, mode);
        }
        paintLayers();
      };
      presets.appendChild(b);
    });
    dLay.append(presets, layStatus, layBox);
    paintLayers();
    /* MAX round: saved views + derived muscle peel (declared approximate).
       Local-only (localStorage / file export-import), BodyParts3D parts only,
       nothing invented, one tap-label rule untouched, controls stay inside
       the Layers drawer (never floating over the model). */
    var VIEWS_KEY = 'apex.anatomy.views.v1';
    layStatus.dataset.layersStatus = '1';
    function setStatus(msg) {
      window.__apexAnatomyStatus = { msg: msg, at: Date.now() };
      layStatus.textContent = msg;
      var live = document.querySelector('[data-layers-status]');
      if (live && live !== layStatus) live.textContent = msg; /* drawer rebuilt after a system switch */
    }
    if (window.__apexAnatomyStatus && Date.now() - window.__apexAnatomyStatus.at < 15000)
      layStatus.textContent = window.__apexAnatomyStatus.msg;
    function syncClipUI() {
      var A = window.__anatomy, c = A && A.clip ? A.clip : null;
      document.querySelectorAll('[data-clip-plane]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(!!(c && c.clipOn && +b.dataset.clipPlane === c.clipAxis)));
      });
      if (c) document.querySelectorAll('input[type=range]').forEach(function (r) {
        var l = r.getAttribute('aria-label') || '';
        if (l.indexOf('مستوى المقطع') >= 0 || l.indexOf('Section level') >= 0) r.value = String(Math.round(c.clipFrac * 100));
      });
      if (window.__apexPaintPlanes) window.__apexPaintPlanes();
    }
    function loadViews() {
      try {
        var v = JSON.parse(localStorage.getItem(VIEWS_KEY) || '[]');
        if (!Array.isArray(v)) return [];
        return v.map(sanitizeAnatomyView).filter(Boolean).slice(0, 30);
      } catch (e) { return []; }
    }
    function storeViews(views) {
      try { localStorage.setItem(VIEWS_KEY, JSON.stringify(views.slice(0, 30))); return true; } catch (e) { return false; }
    }
    function peelStack() {
      if (!Array.isArray(window.__apexPeelStack)) window.__apexPeelStack = [];
      window.__apexPeelStack = window.__apexPeelStack.map(function (e) {
        if (Array.isArray(e)) return { sys: null, names: e.filter(function (n) { return typeof n === 'string'; }) };
        if (e && Array.isArray(e.names)) return { sys: ANATOMY_LAYER_KEYS.indexOf(e.sys) >= 0 ? e.sys : null,
          tier: [1,2,3,4].indexOf(e.tier) >= 0 ? e.tier : 1,
          region: typeof e.region === 'string' ? e.region : 'all',
          names: e.names.filter(function (n) { return typeof n === 'string'; }) };
        return null;
      }).filter(function (e) { return e && e.names.length; });
      return window.__apexPeelStack;
    }
    var viewsBox = el('div', null); viewsBox.dataset.savedViews = '1';
    var viewNameDraft = '', editingViewId = null, confirmDeleteId = null, lastDeletedView = null;
    function layerLabel(k) { var hit = LAYERS.filter(function (L) { return L[0] === k; })[0]; return hit ? hit[1] : ''; }
    function paintViews() {
      viewsBox.textContent = '';
      viewsBox.appendChild(el('h3', null, 'العروض المحفوظة'));
      var nameIn = el('input', 'an-viewname'); nameIn.type = 'text'; nameIn.maxLength = 80;
      nameIn.placeholder = 'اسم العرض (اختياري) — مثال: عضلات الساعد من الأمام';
      nameIn.setAttribute('aria-label', 'اسم العرض المحفوظ'); nameIn.value = viewNameDraft;
      nameIn.oninput = function () { viewNameDraft = nameIn.value; };
      viewsBox.appendChild(nameIn);
      var tools = el('div', 'an-laypresets');
      var saveB = el('button', null, '💾 احفظ العرض الحالي'); saveB.type = 'button';
      saveB.onclick = function () {
        var A = window.__anatomy;
        if (!A || !A.cam || !A.parts || !A.parts.length) { setStatus('المجسم غير جاهز بعد — انتظر اكتمال التحميل ثم احفظ العرض.'); return; }
        var c = A.clip || null;
        var view = sanitizeAnatomyView({
          id: 'v' + Date.now().toString(36) + viewHash(viewNameDraft + A.curSys),
          name: viewNameDraft.trim() || ('عرض ' + new Date().toLocaleString('ar')),
          cam: { yaw: A.cam.yaw, pitch: A.cam.pitch, dist: A.cam.dist, t: A.cam.t.slice() },
          layers: A.layers ? A.layers() : {}, opacity: A.layerOpacity ? A.layerOpacity() : {},
          curSys: A.curSys,
          curHidden: A.parts.some(function (x) { return x.layer === A.curSys; }) &&
                     !A.parts.some(function (x) { return x.layer === A.curSys && x.visible; }),
          clip: c ? { on: !!c.clipOn, frac: c.clipFrac, axis: c.clipAxis } : null,
          peel: peelStack().filter(function (e) { return !e.sys || e.sys === A.curSys; })
                           .map(function (e) { return e.names.slice(); }),
          selName: A.sel >= 0 && A.parts[A.sel] ? A.parts[A.sel].name : null });
        if (!view) { setStatus('تعذّر حفظ العرض — حالة المجسم غير مكتملة.'); return; }
        var views = loadViews(); views.unshift(view);
        var trimmed = views.length > 30;
        if (!storeViews(views)) { setStatus('تعذّر الحفظ على الجهاز (مساحة التخزين ممتلئة؟) — لم يُحفظ العرض.'); return; }
        viewNameDraft = ''; lastDeletedView = null;
        setStatus('حُفظ «' + view.name + '» على جهازك (كاميرا وطبقات ومقطع وتقشير).' + (trimmed ? ' حُذف أقدم عرض لأن الحد 30.' : ''));
        paintViews();
      };
      var exportB = el('button', null, 'تصدير العروض'); exportB.type = 'button';
      exportB.onclick = function () {
        var views = loadViews();
        if (!views.length) { setStatus('لا عروض محفوظة لتصديرها بعد.'); return; }
        var blob = new Blob([JSON.stringify({ app: 'APEX Anatomy', kind: 'saved-views', version: 1, views: views }, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = 'apex-anatomy-views.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        setStatus('صُدّرت ' + views.length + ' عروض إلى ملف على جهازك.');
      };
      var importIn = el('input'); importIn.type = 'file'; importIn.accept = 'application/json,.json'; importIn.hidden = true;
      importIn.setAttribute('aria-label', 'استيراد العروض من ملف');
      var importB = el('button', null, 'استيراد العروض'); importB.type = 'button';
      importB.onclick = function () { importIn.click(); };
      importIn.onchange = function () {
        var f = importIn.files && importIn.files[0]; importIn.value = '';
        if (!f) return;
        if (f.size > 512 * 1024) { setStatus('ملف العروض كبير جدًا (الحد 512KB) — لم يُستورد شيء.'); return; }
        f.text().then(function (txt) {
          var data; try { data = JSON.parse(txt); } catch (e) { setStatus('الملف ليس JSON صالحًا — لم يُستورد شيء.'); return; }
          var arr = Array.isArray(data) ? data : (data && Array.isArray(data.views) ? data.views : null);
          if (!arr) { setStatus('لا عروض في هذا الملف — لم يُستورد شيء.'); return; }
          var clean = arr.map(sanitizeAnatomyView).filter(Boolean);
          var views = loadViews(), seen = {};
          views.forEach(function (v) { seen[v.id] = true; });
          var added = clean.filter(function (v) { return !seen[v.id]; });
          var merged = added.concat(views).slice(0, 30);
          if (!storeViews(merged)) { setStatus('تعذّر حفظ العروض المستوردة على الجهاز.'); return; }
          setStatus('استُورد ' + Math.min(added.length, merged.length) + ' عرضًا' +
            (clean.length < arr.length ? '، وتُرك ' + (arr.length - clean.length) + ' غير صالح' : '') + '.');
          paintViews();
        }).catch(function () { setStatus('تعذّرت قراءة ملف العروض.'); });
      };
      tools.append(saveB, exportB, importB, importIn);
      viewsBox.appendChild(tools);
      if (lastDeletedView) {
        var undoRow = el('div', 'an-layrow');
        var undoTxt = el('b', null); undoTxt.textContent = 'حُذف «' + lastDeletedView.name + '».';
        var undoB = el('button', null, 'تراجع'); undoB.type = 'button';
        undoB.onclick = function () {
          var views = loadViews(); views.unshift(lastDeletedView);
          if (storeViews(views)) { setStatus('استُعيد «' + lastDeletedView.name + '».'); lastDeletedView = null; paintViews(); }
          else setStatus('تعذّرت استعادة العرض المحذوف على الجهاز.');
        };
        undoRow.append(undoTxt, undoB); viewsBox.appendChild(undoRow);
      }
      var views = loadViews();
      if (!views.length) viewsBox.appendChild(el('p', 'small', 'لا عروض محفوظة بعد — اضبط المجسم والطبقات والمقطع كما تريد، ثم احفظ العرض لترجع إليه بضغطة.'));
      views.forEach(function (v) {
        var row = el('div', 'an-layrow');
        if (editingViewId === v.id) {
          var editIn = el('input', 'an-viewname'); editIn.type = 'text'; editIn.maxLength = 80; editIn.value = v.name;
          editIn.setAttribute('aria-label', 'الاسم الجديد للعرض');
          var okB = el('button', null, 'حفظ الاسم'); okB.type = 'button';
          okB.onclick = function () {
            var list = loadViews(), hit = list.filter(function (x) { return x.id === v.id; })[0];
            if (hit && editIn.value.trim()) { hit.name = editIn.value.trim().slice(0, 80); storeViews(list); setStatus('أصبح اسم العرض «' + hit.name + '».'); }
            editingViewId = null; paintViews();
          };
          var cancelB = el('button', null, 'إلغاء'); cancelB.type = 'button';
          cancelB.onclick = function () { editingViewId = null; paintViews(); };
          row.append(editIn, okB, cancelB); viewsBox.appendChild(row); return;
        }
        var title = el('b', null); title.textContent = v.name;
        var peelN = (v.peel || []).reduce(function (s, l) { return s + l.length; }, 0);
        var meta = el('span', 'an-viewmeta');
        meta.textContent = [layerLabel(v.curSys), v.clip && v.clip.on ? 'مقطع' : '', peelN ? 'تقشير ' + peelN : '']
          .filter(Boolean).join(' · ');
        if (meta.textContent) title.appendChild(meta);
        var go = el('button', null, 'استعد'); go.type = 'button';
        go.onclick = function () { restoreView(v); };
        var ren = el('button', null, '✏️'); ren.type = 'button';
        ren.setAttribute('aria-label', 'إعادة تسمية ' + v.name); ren.title = 'إعادة تسمية';
        ren.onclick = function () { editingViewId = v.id; confirmDeleteId = null; paintViews(); };
        var del = el('button', null, confirmDeleteId === v.id ? 'تأكيد الحذف؟' : 'حذف'); del.type = 'button';
        del.onclick = function () {
          if (confirmDeleteId !== v.id) { confirmDeleteId = v.id; paintViews(); return; }
          confirmDeleteId = null;
          var list = loadViews(), idx = list.findIndex(function (x) { return x.id === v.id; });
          if (idx < 0) { paintViews(); return; }
          lastDeletedView = list.splice(idx, 1)[0];
          if (!storeViews(list)) { lastDeletedView = null; setStatus('تعذّر حذف العرض على الجهاز.'); }
          else setStatus('حُذف «' + lastDeletedView.name + '» — يمكنك التراجع من القائمة.');
          paintViews();
        };
        row.append(title, go, ren, del); viewsBox.appendChild(row);
      });
    }
    async function restoreView(v) {
      if (window.__apexViewRestoring) { setStatus('جارٍ استعادة عرض آخر — انتظر لحظة.'); return; }
      window.__apexViewRestoring = true;
      setStatus('جارٍ استعادة «' + v.name + '»…');
      try {
        var A = window.__anatomy;
        if (!A) throw new Error('no viewer');
        if (v.curSys && v.curSys !== A.curSys) {
          if (!A.openSystem) throw new Error('no openSystem');
          await A.openSystem(v.curSys); /* real load, not a fixed timer */
          A = window.__anatomy;
          if (!A || A.curSys !== v.curSys || !A.parts || !A.parts.length) {
            setStatus('تعذّر فتح نظام العرض «' + layerLabel(v.curSys) + '» — لم تُستعد بقية الحالة.'); return;
          }
        }
        var curLayers = A.layers ? A.layers() : {};
        for (var i = 0; i < ANATOMY_LAYER_KEYS.length; i++) {
          var k = ANATOMY_LAYER_KEYS[i];
          if (k === A.curSys || !A.setLayer) continue;
          var want = !!(v.layers && v.layers[k]);
          if (!!curLayers[k] !== want) await A.setLayer(k, want);
        }
        A = window.__anatomy;
        if (v.curSys && A.curSys !== v.curSys) { setStatus('تغيّر النظام أثناء الاستعادة فتوقفت — أعد الضغط على «استعد».'); return; }
        var curOp = A.layerOpacity ? A.layerOpacity() : {};
        ANATOMY_LAYER_KEYS.forEach(function (k2) {
          var wantOp = v.opacity && finNum(v.opacity[k2]) ? v.opacity[k2] : 1;
          if (A.setLayerOpacity && Math.abs((curOp[k2] || 1) - wantOp) > 0.001) A.setLayerOpacity(k2, wantOp);
        });
        var peelSet = {};
        if (Array.isArray(v.peel)) {
          v.peel.forEach(function (l) { l.forEach(function (n) { peelSet[n] = true; }); });
          A.parts.forEach(function (x) { if (x.layer === 'muscles') x.visible = !peelSet[x.name]; });
          window.__apexPeelStack = peelStack().filter(function (e) { return e.sys && e.sys !== A.curSys; })
            .concat(v.peel.filter(function (l) { return l.length; })
              .map(function (l) { return { sys: A.curSys, names: l.slice() }; }));
        }
        if (v.curHidden) A.parts.forEach(function (x) { if (x.layer === A.curSys) x.visible = false; });
        else if (!A.parts.some(function (x) { return x.layer === A.curSys && x.visible; }))
          A.parts.forEach(function (x) { if (x.layer === A.curSys && !peelSet[x.name]) x.visible = true; });
        if (v.clip && A.setClip) A.setClip(v.clip.on, v.clip.frac, v.clip.axis);
        if (v.cam && A.goto) A.goto(v.cam); /* after layers: setLayer refits the camera */
        var selMsg = '';
        if (v.selName) {
          var si = A.parts.findIndex(function (x) { return x.name === v.selName && x.visible; });
          if (si >= 0 && A.choose) A.choose(si, false);
          else selMsg = ' التركيب المحفوظ غير ظاهر الآن فلم يُحدَّد.';
        }
        syncClipUI();
        if (window.__apexPaintLayers) window.__apexPaintLayers();
        setStatus('استُعيد «' + v.name + '».' + selMsg);
        window.dispatchEvent(new Event('resize'));
      } catch (e) { setStatus('تعذّرت استعادة العرض — أعد المحاولة.'); }
      finally { window.__apexViewRestoring = false; }
    }
    paintViews();
    window.__apexPaintViews = paintViews;
    var peelBox = el('div', null); peelBox.dataset.musclePeel = '1';
    peelBox.appendChild(el('h3', null, 'تقشير العضلات — طبقات عمق مصنفة تشريحيًا (تقريبية)'));
    var peelCount = el('p', 'small', ''); peelCount.dataset.peelCount = '1';
    var peelPreviewEl = el('p', 'small', ''); peelPreviewEl.dataset.peelPreview = '1';
    var peelRegion = el('select', null); peelRegion.dataset.peelRegion = '1';
    peelRegion.setAttribute('aria-label', 'منطقة التقشير');
    [['all','الجسم كله'],['head','الرأس والرقبة'],['trunk','الجذع'],
     ['upper','الطرف العلوي'],['lower','الطرف السفلي']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; peelRegion.appendChild(op);
    });
    var peelBtns = el('div', 'an-laypresets');
    var peelB = el('button', null, 'قشّر طبقة عمق كاملة'); peelB.type = 'button';
    peelB.title = 'يخفي طبقة العمق التالية كاملة (سطحية ثم متوسطة ثم عميقة ثم الأعمق)';
    var peelOneB = el('button', null, 'قشّر عضلة واحدة'); peelOneB.type = 'button';
    var unpeelB = el('button', null, 'استعد آخر طبقة'); unpeelB.type = 'button';
    var unpeelAllB = el('button', null, 'استعد كل التقشير'); unpeelAllB.type = 'button';
    var peelEngine = null, peelEngineParts = null;
    function engine() {
      var A = window.__anatomy;
      if (!A || !A.parts || !window.ApexAnatomyPeel) return null;
      if (!peelEngine || peelEngineParts !== A.parts) {
        peelEngine = window.ApexAnatomyPeel.create(A.parts, {});
        peelEngineParts = A.parts;
        peelEngine.restoreStack(peelStack().map(function (e) {
          return { tier: e.tier || 1, region: e.region || 'all', names: e.names };
        }));
        peelEngine.setRegion(peelRegion.value || 'all');
      }
      return peelEngine;
    }
    function syncPeelStack() {
      var A = window.__anatomy, e = engine(); if (!e) return;
      window.__apexPeelStack = e.stack().map(function (l) {
        return { sys: A ? A.curSys : null, tier: l.tier, region: l.region, names: l.names };
      });
    }
    function paintPeel() {
      var e = engine();
      if (!e) { peelCount.textContent = 'التقشير يجهز مع تحميل المجسم.'; return; }
      var st = e.status();
      peelCount.textContent = st.textAr + ' (طبقات: سطحية ' + st.visibleByTier[1] +
        ' · متوسطة ' + st.visibleByTier[2] + ' · عميقة ' + st.visibleByTier[3] +
        ' · الأعمق ' + st.visibleByTier[4] + ' ظاهرة)';
      peelPreviewEl.textContent = 'معاينة: ' + e.preview().messageAr;
      peelB.disabled = !st.nextTier; peelOneB.disabled = !st.nextTier;
      unpeelB.disabled = !st.layers; unpeelAllB.disabled = !st.layers;
    }
    function afterPeel(r) {
      if (r) setStatus(r.messageAr);
      syncPeelStack(); paintPeel(); paintLayers();
      window.dispatchEvent(new Event('resize'));
    }
    peelRegion.onchange = function () {
      var e = engine(); if (e) e.setRegion(peelRegion.value);
      paintPeel();
    };
    peelB.onclick = function () { var e = engine(); if (e) afterPeel(e.peelLayer()); };
    peelOneB.onclick = function () { var e = engine(); if (e) afterPeel(e.peelOne()); };
    unpeelB.onclick = function () { var e = engine(); if (e) afterPeel(e.unpeel(false)); };
    unpeelAllB.onclick = function () { var e = engine(); if (e) afterPeel(e.unpeel(true)); };
    peelBtns.append(peelB, peelOneB, unpeelB, unpeelAllB);
    peelBox.append(peelRegion, peelCount, peelPreviewEl, peelBtns);
    paintPeel();
    window.__apexPaintPeel = paintPeel;
    window.__apexPaintLayers = function () { paintLayers(); paintPeel(); paintViews(); syncDepth(); };
    dLay.append(peelBox, viewsBox);
    /* stage 4: original layer bar duplicated the layer chooser rows — deleted, chooser is the one control */
    if (layerBar && layerBar !== toolBar) layerBar.remove();
    /* Tools: every original toolbar/studio control, moved as-is */
    var dTools = drawer('tools', 'أدوات');
    if (toolBar) dTools.appendChild(toolBar);
    /* Old studio dissolved: its controls live here, no title/entry of its own. */
    if (oldBar) dTools.appendChild(oldBar);
    if (offBar) dTools.appendChild(offBar);
    if (viewDock) dTools.appendChild(viewDock);
    var spotter = root.querySelector('#decisive-spotter'); if (spotter) dTools.appendChild(tag(spotter, 'spotter'));
    /* Calm bar: view-direction buttons + structure list live inside Tools, never over the model. */
    var viewsBox2 = ctl.views || wrap.querySelector('.an-views');
    if (viewsBox2) dTools.appendChild(viewsBox2);
    if (ctl.cube) dTools.appendChild(ctl.cube);
    var listBox = wrap.querySelector('.an-list:not([data-anatomy-regions])');
    if (listBox) dTools.appendChild(listBox);
    wrap.querySelectorAll(':scope > div').forEach(function (d) {
      if (d !== stage && !d.classList.contains('an-card') && !d.classList.contains('an-list') && !d.classList.contains('an-sel-actions') && !d.hasAttribute('data-anatomy-regions')) dTools.appendChild(d); /* selection action dock stays in-flow under the stage, never filed into Tools */
    });
    /* Fariss 2026-12-29: "الأزرار كثيرة شديد" — Tools had 34 visible buttons.
       Radical cleanup: only the 8 most-used stay visible; every other
       control is folded into 3 closed groups (study / organs / view+data).
       Fariss 2026-12-29: source containers are DELETED after filing —
       no hidden studio remains. Late modules append into the visible
       tools well (.apex235-tools in the view group) and are re-filed. */
    var toolsPrimary = el('div', 'an-tools-primary');
    var toolsGroups = {};
    [['study', '📚 دراسة واختبارات'], ['organs', '🫀 أعضاء ووظائف'], ['view', '🎛 العرض والبيانات'], ['unverified', '🔒 قيد التحقق — مخفية حتى تثبت']].forEach(function (g) {
      var det = el('details', 'an-tools-group'); det.dataset.toolsGroup = g[0];
      var sum = el('summary', null, g[1]);
      var body = el('div', 'an-tools-body');
      det.append(sum, body); toolsGroups[g[0]] = { det: det, body: body };
    });
    dTools.appendChild(toolsPrimary);
    Object.keys(toolsGroups).forEach(function (k) { dTools.appendChild(toolsGroups[k].det); });
    var toolsWell = el('div', 'apex235-tools'); toolsWell.dataset.anatomyToolsWell = '1';
    toolsGroups.view.body.appendChild(toolsWell);
    var UNVERIFIED = /هيكل حي|قلب بشري ينبض|أشعة مشتقة|علاج الضعيف|اصنع تطبيقك|مختبر طبي|انعكاسات وفحص/;
    var DUPLICATE = /^(الطبقات|المقطع|مستعرض|سهمي|إكليلي|الحركة المتناسقة|أزل طبقة|استعد الطبقات|[APRLSI])$/;
    var PRIMARY = [/^[^a-zA-Z]*الأسماء/, /عزل النظام/, /ملاحظة على نقطة/, /اختبرني/, /^[^a-zA-Z]*القائمة/, /الجودة/, /التقط صورة/, /تأطير النموذج/];
    var STUDY = /اختبار|امتحان|درس|حالة مريض|تحديات|اكتب الاسم|سبوتر|جذور|أسئلة|بطاقات|مختبر|اصنع|عربي\/إنجليزي|الطرف السفلي|spotter/i;
    var ORGANS = /رحلة الدم|مكونات الدم|داخل الأعضاء|قلب|CBC|أعضاء أكثر|وظائف|لمفي|عضلات أثناء|kidney|blood/i;
    function toolsText(n) { return (n.textContent || '').replace(/\s+/g, ' ').trim(); }
    function fileTool(n) {
      if (n && n.classList && n.classList.contains('an-sheet-handle')) return; /* .35: drawer ✕ handle stays on top, never filed */
      if (!n || n === toolsPrimary || (n.closest('.an-tools-primary,.an-tools-group') && n.parentElement !== toolsWell)) return; /* well children are unfiled late arrivals */
      var t = toolsText(n);
      if (n.tagName === 'BUTTON' && DUPLICATE.test(t.replace(/^[^\p{L}\p{N}]+/u, '').trim())) { n.remove(); return; } /* stage 4 duplicate of tray/planes/entry/peel/views */
      if (UNVERIFIED.test(t) && (n.tagName === 'BUTTON' || t.length < 120)) {
        /* late modules re-add their chip if it leaves the well, so well
           arrivals are hidden in place; filed ones sit in the closed group */
        if (n.parentElement === toolsWell) { n.hidden = true; n.dataset.unverifiedHidden = '1'; }
        else toolsGroups.unverified.body.appendChild(n);
        return; }
      if ((n.classList && n.classList.contains('an-cube-wrap')) || (n.querySelector && n.querySelector('.an-cube-wrap'))) { n.remove(); return; } /* stage 4: A/P/R/L/S/I cube duplicates أمامي/خلفي/جانب/علوي */
      if (n.classList && (n.classList.contains('an-views') || (n.classList.contains('an-list') && !n.hasAttribute('data-anatomy-regions')))) {
        toolsGroups.view.body.appendChild(n); return;
      }
      if (n.id === 'decisive-spotter') { toolsGroups.study.body.appendChild(n); return; }
      for (var i = 0; i < PRIMARY.length; i++) {
        if ((n.tagName === 'BUTTON' || n.tagName === 'LABEL' || t.length < 40) &&
            PRIMARY[i].test(t) && toolsPrimary.children.length < 8 &&
            !toolsPrimary.querySelector('[data-primary="' + i + '"]')) {
          n.dataset.primary = String(i); toolsPrimary.appendChild(n); return;
        }
      }
      if (n.querySelectorAll) n.querySelectorAll('button').forEach(function (b) {
        if (UNVERIFIED.test(toolsText(b))) { b.hidden = true; b.dataset.unverifiedHidden = '1'; }
      });
      if (STUDY.test(t)) toolsGroups.study.body.appendChild(n);
      else if (ORGANS.test(t)) toolsGroups.organs.body.appendChild(n);
      else toolsGroups.view.body.appendChild(n);
    }
    var filingTools = false;
    function organizeTools() {
      if (filingTools || !dTools.isConnected) return;
      filingTools = true;
      try {
        [toolBar, oldBar, offBar, viewDock].forEach(function (bar) {
          if (!bar) return;
          Array.prototype.slice.call(bar.children).forEach(fileTool);
          bar.remove(); /* container deleted — no hidden source studio */
        });
        Array.prototype.slice.call(toolsWell.children).forEach(fileTool);
        Array.prototype.slice.call(dTools.children).forEach(function (n) {
          if (n === toolsPrimary || n.tagName === 'H3' || n.classList.contains('an-tools-group') || n.classList.contains('an-sheet-handle')) return;
          fileTool(n);
        });
        /* stage 4: hide unverified wherever late modules planted them
           (hide only, never move — moving makes their module re-add) */
        dTools.querySelectorAll('button').forEach(function (b) {
          if (UNVERIFIED.test(toolsText(b)) && !b.closest('[data-tools-group="unverified"]')) {
            b.hidden = true; b.dataset.unverifiedHidden = '1';
          }
        });
        /* keep primary in the declared importance order (only move if wrong,
           re-appending every pass would retrigger the observer forever) */
        var primKids = Array.prototype.slice.call(toolsPrimary.children);
        var primSorted = primKids.slice().sort(function (a, b) {
          var pa = a.dataset.primary == null ? 9 : +a.dataset.primary;
          var pb = b.dataset.primary == null ? 9 : +b.dataset.primary;
          return pa - pb;
        });
        if (primKids.some(function (n, i) { return n !== primSorted[i]; })) {
          primSorted.forEach(function (n) { toolsPrimary.appendChild(n); });
        }
        /* the primary list toggle must also unfold its group */
        var listBtn = toolsPrimary.querySelector('[data-primary="4"]');
        if (listBtn && !listBtn.dataset.unfolds) {
          listBtn.dataset.unfolds = '1';
          listBtn.addEventListener('click', function () { toolsGroups.view.det.open = true; });
        }
      } finally { filingTools = false; }
    }
    organizeTools();
    [400, 1200, 3000].forEach(function (ms) { setTimeout(organizeTools, ms); });
    if (window.MutationObserver) {
      var toolsMo = new MutationObserver(function (muts) {
        if (!dTools.isConnected) { toolsMo.disconnect(); return; }
        if (filingTools) return;
        /* only react to nodes landing OUTSIDE the filed areas (late modules
           appending into the hidden source bars); our own filing moves
           must never retrigger organizing. */
        var fresh = muts.some(function (m) {
          return Array.prototype.some.call(m.addedNodes, function (n) {
            return n.nodeType === 1 && ((n.parentElement && n.parentElement.classList.contains('apex235-tools')) ||
              !n.closest('.an-tools-primary,.an-tools-group'));
          });
        });
        if (fresh) setTimeout(organizeTools, 60);
      });
      toolsMo.observe(dTools, { childList: true, subtree: true });
    }
    /* More (cleaned by Fariss order): focus, colors, clip planes only.
       No explanatory paragraphs, no mono mode, nothing unimportant. */
    var dMore = toolsGroups.view.body; /* stage 4: merged, no «المزيد» drawer */
    if (prefs.mode === 'mono') { prefs.mode = 'edu'; save(); }
    var seg = el('div', 'an-seg');
    [['edu', 'تعليمي ملون'], ['real', 'واقعي']].forEach(function (m) {
      var b = el('button', null, m[1]); b.type = 'button';
      b.setAttribute('aria-pressed', String(prefs.mode === m[0]));
      b.onclick = function () {
        prefs.mode = m[0]; prefs.modeChosen = true; save(); applyMode(); paintLegend();
        seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      };
      seg.appendChild(b);
    });
    var focusBtn = el('button', 'an-chip', '⛶ وضع التركيز'); focusBtn.type = 'button';
    focusBtn.style.cssText = 'width:100%;min-height:48px;margin-bottom:10px';
    focusBtn.onclick = function () { setFocus(true); };
    dMore.appendChild(focusBtn);
    var colorHead = el('h3', null, 'الألوان'); colorHead.style.cssText='width:100%;margin:8px 4px 4px'; dMore.appendChild(colorHead);
    dMore.appendChild(seg);
    function paintLegend() { /* دليل الألوان أُلغي: صفوف بلا فعل */ }
    var planes = el('div', null);
    planes.appendChild(el('h3', null, 'المقطع'));
    var planeSeg = el('div', 'an-seg'); planeSeg.dataset.planeButtons = '1';
    var planeBtns = [];
    [[PLANE_AXES.transverse, 'مستعرض Transverse'], [PLANE_AXES.sagittal, 'سهمي Sagittal'], [PLANE_AXES.coronal, 'إكليلي Coronal']]
      .forEach(function (pl) {
        var b = el('button', null, pl[1]); b.type = 'button'; b.dataset.planeAxis = String(pl[0]);
        b.setAttribute('aria-pressed', 'false');
        b.onclick = function () { applyPlane(pl[0]); };
        planeBtns.push(b); planeSeg.appendChild(b);
      });
    var planeOffB = el('button', null, 'إيقاف المقطع'); planeOffB.type = 'button';
    planeOffB.setAttribute('aria-pressed', 'true');
    planeOffB.onclick = function () { applyPlane(null); };
    planeSeg.appendChild(planeOffB);
    var planeStatus = el('p', 'small', ''); planeStatus.setAttribute('role', 'status');
    function paintPlanes() {
      var A = window.__anatomy, c = A && A.clip ? A.clip : null;
      planeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(!!(c && c.clipOn && +b.dataset.planeAxis === c.clipAxis)));
      });
      planeOffB.setAttribute('aria-pressed', String(!(c && c.clipOn)));
    }
    function applyPlane(axis) {
      var A = window.__anatomy;
      if (!A || !A.setClip) { planeStatus.textContent = 'المقطع غير متاح بعد — انتظر تحميل المجسم.'; return; }
      var frac = A.clip && finNum(A.clip.clipFrac) ? A.clip.clipFrac : 0.5;
      A.setClip(axis !== null, frac, axis === null ? (A.clip ? A.clip.clipAxis : PLANE_AXES.transverse) : axis);
      syncClipUI(); paintPlanes();
      closeDrawers(); /* reveal the sliced model — the drawer must not cover it */
      window.dispatchEvent(new Event('resize'));
    }
    window.__apexPaintPlanes = paintPlanes;
    planes.append(planeSeg, planeStatus);
    dMore.appendChild(planes); paintPlanes();
    if (ctl.foot) dMore.appendChild(ctl.foot);
    paintPlanes();
    var tray = el('nav', 'an-tray'); tray.setAttribute('aria-label', 'صينية التشريح'); root.appendChild(tray);
    function closeDrawers() {
      Object.keys(drawers).forEach(function (k) { drawers[k].hidden = true; });
      tray.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    }
    function paintTray() {
      tray.textContent = '';
      prefs.order.forEach(function (id) {
        if (prefs.hidden[id]) return;
        var b = el('button', null, icon(TRAY[id][1]) + '<span>' + TRAY[id][0] + '</span>');
        b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.dataset.tray = id;
        b.onclick = function () {
          /* .33 root (Fariss video): a stuck apex-hbd-open class hid every
             drawer (display:none) while aria-pressed toggled — buttons
             looked dead for seconds. Hiding now derives from the panel's
             presence; clear any stale class defensively. */
          if (!document.getElementById('apex-hbd-panel')) document.body.classList.remove('apex-hbd-open');
          var open = !drawers[id].hidden; closeDrawers();
          if (!open) { var pp=root.querySelector('.apex238-panel'); if(pp){ pp.hidden=true; pp.dataset.heldByDrawer='1'; } drawers[id].hidden = false; b.setAttribute('aria-pressed', 'true');
            /* perf: drawer paints first; heavy painters run after the tap
               frame so the button responds instantly (no quality change). */
            requestAnimationFrame(function () { if (drawers[id].hidden) return;
              if (id === 'systems') { paintSystems(); paintSub(); }
              if (id === 'layers') { paintLayers(); syncDepth(); paintPeel(); paintViews(); }
              if (id === 'tools') paintPlanes();
            }); }
        };
        tray.appendChild(b);
      });
    }

    /* stage .57: theatre modes + draggable/closable explanation sheet */
    var MODES = [['explore','استكشاف'],['study','دراسة'],['move','حرّك العضلة']];
    if (MODES.every(function(m){return m[0]!==prefs.stageMode;})) prefs.stageMode='explore';
    var modeBar = el('div','an-modes'); modeBar.setAttribute('role','group'); modeBar.setAttribute('aria-label','وضع المسرح');
    function paintModes(){ modeBar.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.stageMode===prefs.stageMode)); }); }
    function applyStageMode(){
      root.dataset.stageMode = prefs.stageMode; paintModes();
      root.querySelectorAll('.an-drawer,.apex238-panel').forEach(function(n){ n.style.maxHeight=''; });
      window.dispatchEvent(new Event('resize'));
    }
    MODES.forEach(function(m){
      var b=el('button',null,m[1]); b.type='button'; b.dataset.stageMode=m[0];
      b.setAttribute('aria-pressed', String(prefs.stageMode===m[0]));
      b.onclick=function(){
        prefs.stageMode=m[0]; save(); applyStageMode();
        if(m[0]==='move'){ closeDrawers();
          /* Fariss: زر حركة لازم يعمل حركة حقيقية فوراً للعضلة المختارة */
          var A=window.__anatomy, selName=null;
          if(A && A.sel>=0 && A.parts && A.parts[A.sel]) selName=A.parts[A.sel].en||A.parts[A.sel].name;
          if(!selName){ var card=root.querySelector('.an-card b, .apex238-panel b'); if(card) selName=card.textContent.trim(); }
          var panel=root.querySelector('.apex238-panel'); if(panel){ panel.hidden=true; panel.dataset.heldByDrawer='1'; }
          if(window.APEX_HBD && window.APEX_HBD.playForMuscle) window.APEX_HBD.playForMuscle(selName);
          else if(window.APEX_HBD && window.APEX_HBD.openForMuscle && selName) window.APEX_HBD.openForMuscle(selName);
        }
        if(m[0]==='explore') closeDrawers();
      };
      modeBar.appendChild(b);
    });
    top.appendChild(modeBar);
    function sheetHandle(sheet, onClose){
      if(!sheet || sheet.querySelector(':scope > .an-sheet-handle')) return;
      var h=el('div','an-sheet-handle','<i></i>'); h.setAttribute('role','separator'); h.setAttribute('tabindex','0'); h.setAttribute('aria-orientation','horizontal'); h.setAttribute('aria-label','اسحب أو استخدم الأسهم لتغيير ارتفاع اللوحة');
      var x=el('button','an-sheet-close','✕'); x.type='button'; x.setAttribute('aria-label','إغلاق اللوحة');
      x.onclick=function(ev){ ev.stopPropagation(); onClose(); window.dispatchEvent(new Event('resize')); };
      h.appendChild(x); sheet.insertBefore(h, sheet.firstChild);
      var startY=0,startH=0;
      h.addEventListener('keydown',function(ev){
        if(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown') return; ev.preventDefault();
        var cur=sheet.getBoundingClientRect().height;
        var nh=Math.max(90,Math.min(innerHeight*0.62,cur+(ev.key==='ArrowUp'?24:-24)));
        sheet.style.setProperty('max-height',nh+'px','important'); sheet.style.height=nh+'px';
        window.dispatchEvent(new Event('resize'));
      });
      h.addEventListener('pointerdown',function(ev){
        if(ev.target===x) return; startY=ev.clientY; startH=sheet.getBoundingClientRect().height;
        h.setPointerCapture(ev.pointerId);
        function mv(e){ var nh=Math.max(90,Math.min(innerHeight*0.62,startH+(startY-e.clientY))); sheet.style.setProperty('max-height',nh+'px','important'); sheet.style.height=nh+'px'; }
        function up(){ h.removeEventListener('pointermove',mv); h.removeEventListener('pointerup',up); window.dispatchEvent(new Event('resize')); }
        h.addEventListener('pointermove',mv); h.addEventListener('pointerup',up);
      });
    }
    Object.keys(drawers).forEach(function(k){ sheetHandle(drawers[k], function(){ drawers[k].hidden=true; var tb=tray.querySelector('button[data-tray="'+k+'"]'); if(tb) tb.setAttribute('aria-pressed','false'); }); });
    var panelWatch=setInterval(function(){
      if(!document.body.contains(root)){ clearInterval(panelWatch); return; }
      var panel=root.querySelector('.apex238-panel');
      if(panel){ sheetHandle(panel,function(){ panel.hidden=true; delete panel.dataset.heldByDrawer; });
        /* .35: hidden was set true by drawer/move/close and never reset,
           killing the one-owner guard forever. A fresh card (.has) with
           no drawer open reopens the panel. */
        if(panel.hidden && panel.dataset.heldByDrawer && panel.classList.contains('has') &&
           !root.querySelector('.an-drawer:not([hidden])')){ panel.hidden=false; delete panel.dataset.heldByDrawer; } }
    },200); /* .37: 900ms made the card feel missing */
    applyStageMode();
    paintTray();
    var exit = el('button', 'an-focus-exit', '✕'); exit.type = 'button'; exit.hidden = !prefs.focus;
    exit.setAttribute('aria-label', 'خروج من وضع التركيز');
    exit.onclick = function () { setFocus(false); };
    root.appendChild(exit);
    function setFocus(on) {
      prefs.focus = on; save(); root.classList.toggle('focus', on); exit.hidden = !on;
      if (on) { closeDrawers();
        /* true fullscreen for the model (Fariss meeting order); guarded */
        try { if (root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().catch(function () {}); } catch (e) {}
      } else {
        try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) {}
      }
      window.dispatchEvent(new Event('resize'));
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 350);
    }
    stage.addEventListener('dblclick', function () { if (prefs.focus) setFocus(false); });
    applyMode();
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
  }
})();
