#!/usr/bin/env python3
"""Build anatomy/lower-limb.json (schema v2) for APEX 27 v5.215.

Original bilingual study content organised around a 21-chapter / 142-topic
coverage map (reference pages 3-134). No verbatim text, images or PDF content
from any reference book is reproduced; page numbers are a coverage index only.
3D links are exact BodyParts3D element ids (FJ...) resolved against
anatomy/names.json at build time, tagged actual/proxy; absent structures are
declared, never invented.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAMES = json.loads((ROOT / "anatomy/names.json").read_text(encoding="utf-8"))
BY_EN = {}
for eid, m in NAMES.items():
    BY_EN.setdefault((m.get("en") or "").lower(), []).append((eid, m))

UNITS = [
    ("bones", "الأساس العظمي", "Bony foundation", "عظام الحوض والفخذ والساق والقدم: معالم، تحديد جهة، مرتكزات، وزوايا تنقل الحمل.", "Pelvis, femur, leg and foot bones: landmarks, side determination, attachments and load-bearing angles."),
    ("thigh-hip", "الفخذ والورك: لفافة وعضلات ومساحات", "Thigh & hip: fascia, muscles, spaces", "من fascia lata والألوية إلى المثلث الفخذي وقناة المقربات والهامسترنغ.", "From fascia lata and the gluteal region to the femoral triangle, adductor canal and hamstrings."),
    ("knee-leg", "الركبة والحفرة المأبضية والساق", "Knee, popliteal fossa & leg", "الحفرة المأبضية ثم حجرات الساق الثلاث وعضلاتها بالتفصيل.", "The popliteal fossa, then the three leg compartments muscle by muscle."),
    ("ankle-foot", "الكاحل والقدم", "Ankle & foot", "الأربطة الحاجزة، ظهر القدم، وطبقات باطن القدم الأربع.", "Retinacula, dorsum of the foot and the four plantar layers."),
    ("vessels-lymph", "الأوعية واللمف", "Vessels & lymphatics", "شرايين من الفخذي إلى القوس الأخمصي، أوردة سطحية وعميقة، وتصريف لمفي.", "Arteries from femoral to plantar arch, superficial and deep veins, lymph drainage."),
    ("nerves", "الأعصاب والضفائر", "Nerves & plexuses", "الضفيرتان القطنية والعجزية، الأعصاب الطرفية، الإصابات، الجلد والقطاعات الجلدية.", "Lumbar and sacral plexuses, peripheral nerves, lesions, cutaneous supply and dermatomes."),
    ("joints-function", "المفاصل والوظيفة", "Joints & function", "الورك والركبة والكاحل والقدم، الأقواس، نقل الوزن، المشي والتوازن.", "Hip, knee, ankle and foot joints, arches, weight transmission, gait and balance."),
]

# T(id, chapter, pages, unit, ar, en, coreAr, coreEn, detailAr, detailEn,
#   nvAr, nvEn, clinAr, clinEn, trapAr, trapEn, structs, view)
# detail = components|relations|function ; structs = exact BodyParts3D en names,
# '~' prefix = proxy, '' = absent in current packs.
TOPICS = []
def T(*a):
    assert len(a) == 18, a[0]
    TOPICS.append(a)

# ---- Unit 1: bones (chapter 1, topics 1.1-1.21) ----
T("1.1",1,"3","bones","عظم الورك: نظرة عامة وتحديد الجهة","Hip bone: overview & side determination",
"عظم الورك عظم مسطح غير منتظم يتكون من الحرقفة والإسك والعانة تلتقي في الحق، ويصل الطرف السفلي بالجذع عبر المفصل العجزي الحرقفي.","The hip bone is a flat irregular bone of ilium, ischium and pubis meeting at the acetabulum, linking the lower limb to the trunk at the sacroiliac joint.",
"ثلاثة أجزاء: حرقفة علوية، إسك خلفي سفلي، عانة أمامية سفلية، والحق تجويف جانبي عميق|الحق يواجه الخارج والأسفل والأمام، والحدبة الإسكية للأسفل والخلف، والعانة للأمام|نقل وزن الجذع إلى رأس الفخذ وحماية أحشاء الحوض ومرساة عضلات الورك والجذع",
"Ilium above, ischium posteroinferiorly, pubis anteroinferiorly; the acetabulum is a deep lateral socket|Acetabulum faces laterally, downwards and forwards; ischial tuberosity points down and back, pubis forwards|Transmits trunk weight to the femoral head, protects pelvic viscera and anchors hip and trunk muscles",
"تروية من فروع الحرقفي الداخلي والخارجي؛ حس المفاصل من فروع قطنية عجزية","Supplied by internal/external iliac branches; joint sensation from lumbosacral branches",
"كسر الحوض قد ينزف خلف الصفاق بغزارة لأن العظم إسفنجي وغني بالأوعية","Pelvic fractures can bleed heavily into the retroperitoneum because the bone is cancellous and vascular",
"تحديد الجهة: الحق جانبي، العانة أمامية، الحدبة الإسكية سفلية خلفية — لا تعتمد على شكل واحد","Side: acetabulum lateral, pubis anterior, ischial tuberosity inferior/posterior — never rely on one feature",
"hip bone","f")
T("1.2",1,"4-5","bones","الحرقفة: أجزاء وحدود وأسطح","Ilium: parts, borders & surfaces",
"الحرقفة أكبر أجزاء عظم الورك، لها جسم وجناح واسع، وسطحها الخارجي ألوي والداخلي حفرة حرقفية وسطح عجزي حوضي.","The ilium is the largest part of the hip bone, with a body and broad ala; externally gluteal, internally iliac fossa and sacropelvic surfaces.",
"عرف حرقفي بشفتين، شوكتان حرقفيتان أماميتان علوية وسفلية وخلفيتان، ثلمة وركية كبرى، خطوط ألوية ثلاث|الحفرة الحرقفية تحضن العضلة الحرقفية، والسطح الأذني يفصل مع العجز، والحدبة الحرقفية خلفه|مرساة عضلات البطن والظهر والألية، ونقطة قياس سريرية: الشوكة الأمامية العلوية ASIS",
"Iliac crest with two lips, ASIS/AIIS and PSIS/PIIS, greater sciatic notch, three gluteal lines|Iliac fossa cradles iliacus; auricular surface articulates with sacrum, iliac tuberosity behind it|Anchors abdominal, back and gluteal muscles; ASIS is a key clinical landmark",
"تروية حرقفية قطنية وحرقفية منعطفة عميقة","Iliolumbar and deep circumflex iliac supply",
"أخذ طعم عظمي من العرف الحرقفي شائع لقربه من الجلد وغناه بالإسفنجي","Iliac crest bone graft is common: subcutaneous and rich in cancellous bone",
"ASIS عند مستوى S2 تقريبًا وهي بداية الرباط الإربي؛ AIIS منشأ المستقيمة الفخذية","ASIS lies near S2 level and starts the inguinal ligament; AIIS gives origin to rectus femoris",
"hip bone","l")
T("1.3",1,"6","bones","العانة: الجسم والراميان","Pubis: body & rami",
"العانة الجزء الأمامي السفلي، جسمها يلتقي بمقابله في الارتفاق العاني، وراموسها العلوي يصل الحرقفة والسفلي يصل الإسك.","The pubis is the anteroinferior part; its body meets its fellow at the symphysis, superior ramus joins ilium and inferior ramus joins ischium.",
"جسم، راموس علوي فيه حديبة عانية وخط عاني (pecten)، راموس سفلي، وسطح ارتفاقي|الحديبة العانية مرتكز الرباط الإربي، والخط العاني جزء من خط الحوض الطرفي (linea terminalis)|إكمال الحلقة الحوضية الأمامية وحماية المثانة خلفها",
"Body, superior ramus with pubic tubercle and pecten, inferior ramus, symphyseal surface|Pubic tubercle anchors the inguinal ligament; pecten forms part of the pelvic brim|Completes the anterior pelvic ring and shields the bladder behind it",
"فرع عاني من الشريان السدادي واتصال بالحرقفي الخارجي (corona mortis أحيانًا)","Pubic branch of obturator artery, sometimes anastomosing with external iliac (corona mortis)",
"الحديبة العانية علامة لتمييز الفتق الإربي (فوقها وإنسي) عن الفخذي (أسفلها وجانبي)","The pubic tubercle separates inguinal hernia (above/medial) from femoral hernia (below/lateral)",
"لا تخلط بين الحدبة الإسكية (للجلوس) والحديبة العانية (للرباط الإربي)","Do not confuse ischial tuberosity (sitting) with pubic tubercle (inguinal ligament)",
"hip bone","f")
T("1.4",1,"6-7","bones","الإسك: الجسم والحدبة والراموس","Ischium: body, tuberosity & ramus",
"الإسك الجزء الخلفي السفلي القوي، حدبته تحمل وزن الجلوس، وشوكته الإسكية تفصل الثقبتين الوركيتين الكبرى والصغرى.","The ischium is the strong posteroinferior part; its tuberosity bears sitting weight and its spine separates greater and lesser sciatic foramina.",
"جسم، حدبة إسكية خشنة، شوكة إسكية، ثلمة وركية صغرى، راموس يصعد ليلتقي راموس العانة السفلي|العصب الوركي يمر جانبي الحدبة، والعضلة السدادية الداخلية تغطي الثقبة السدادية من الداخل|مرساة الهامسترنغ والمقرب الكبير، وتحمل وزن الجسم جالسًا",
"Body, rough ischial tuberosity, ischial spine, lesser sciatic notch, ramus meeting the inferior pubic ramus|Sciatic nerve passes lateral to the tuberosity; obturator internus lines the obturator foramen internally|Anchors hamstrings and adductor magnus; bears body weight in sitting",
"تروية من الشريان الألوي السفلي والسدادي","Inferior gluteal and obturator supply",
"التهاب الجراب فوق الحدبة الإسكية يسبب ألم جلوس (ischial bursitis)","Ischial bursitis causes pain on sitting",
"الشوكة الإسكية علامة ولادية لتقييم نزول رأس الجنين، وليست مجرد نتوء","The ischial spine is an obstetric landmark for fetal head descent, not just a projection",
"hip bone","b")
T("1.5",1,"7-8","bones","الحق والثقبة السدادية وقناتها","Acetabulum & obturator foramen/canal",
"الحق تجويف كأسي يستقبل رأس الفخذ، والثقبة السدادية أكبر ثقبة في الهيكل يغلقها غشاء وتخترقها قناة صغيرة للأوعية والعصب السدادي.","The acetabulum is the cup receiving the femoral head; the obturator foramen is the largest skeletal foramen, closed by a membrane with a small canal for obturator nerve and vessels.",
"حق: سطح هلالي مفصلي وحفرة حقية وثلمة حقية؛ ثقبة سدادية يحدها العانة والإسك وغشاؤها|الرباط المستعرض يعبر الثلمة الحقية، والقناة السدادية في أعلى الغشاء تحت الراموس العلوي|الحق يثبت رأس الفخذ بعمقه وشفته الغضروفية؛ الغشاء مرساة عضلتين سداديتين",
"Acetabulum: lunate articular surface, acetabular fossa and notch; obturator foramen bounded by pubis/ischium with its membrane|Transverse acetabular ligament bridges the notch; obturator canal sits at the top of the membrane under the superior ramus|The deep socket and labrum stabilise the femoral head; the membrane anchors both obturator muscles",
"فرع حقي من الشريان السدادي يغذي رأس الفخذ عبر رباط الرأس","Acetabular branch of obturator artery reaches the femoral head via ligamentum teres",
"فتق القناة السدادية نادر لكنه يضغط العصب فيسبب ألم إنسي فخذي عند دوران الورك (Howship-Romberg)","Obturator hernia is rare but compresses the nerve: medial thigh pain on hip rotation (Howship-Romberg)",
"حفرة الحق غير مفصلية (دهن ورباط)؛ السطح الهلالي فقط يحمل الحمل","The acetabular fossa is non-articular (fat/ligament); only the lunate surface bears load",
"hip bone","l")
T("1.6",1,"8-10","bones","مرتكزات العضلات والأربطة على عظم الورك","Muscle & ligament attachments on hip bone",
"خريطة المرتكزات تحوّل العظم من شكل إلى خطة عمل: كل خط ونتوء عضلة أو رباط سيظهر لاحقًا في دروس المناطق.","The attachment map turns bone into a plan: every line and prominence is a muscle or ligament met again in regional lessons.",
"العرف: عضلات بطن وظهر؛ السطح الألوي: ألويات ثلاث؛ الحفرة الحرقفية: حرقفية؛ العانة: مقربات؛ الحدبة: هامسترنغ|الرباط الإربي ASIS–حديبة عانية، والعجزي الشوكي والحدبي يصنعان الثقبتين الوركيتين|فهم اتجاه الشد يفسر حركات الورك والحوض والجذع معًا",
"Crest: abdominal/back muscles; gluteal surface: three glutei; iliac fossa: iliacus; pubis: adductors; tuberosity: hamstrings|Inguinal ligament ASIS–pubic tubercle; sacrospinous/sacrotuberous ligaments form the sciatic foramina|Pull directions explain hip, pelvic and trunk movements together",
"كل مرتكز يأخذ عصب عضلته؛ لا عصب مستقل للعظم","Each attachment follows its muscle's nerve; bone has no separate motor supply",
"شد عضلي مفاجئ قد يقلع AIIS عند المراهقين (مستقيمة فخذية) أو الحدبة (هامسترنغ)","Sudden pull can avulse AIIS (rectus femoris) or ischial tuberosity (hamstrings) in adolescents",
"ادرس المرتكز مع العضلة لاحقًا بالإحالة، لا تحفظ قائمتين منفصلتين","Learn each attachment with its muscle by cross-reference, not as two separate lists",
"hip bone","l")
T("1.7",1,"11","bones","مفاصل عظم الورك باختصار","Joints of the hip bone in brief",
"ثلاثة مفاصل: عجزي حرقفي زليلي جزئيًا، ورك كروي، وارتفاق عاني غضروفي ثانوي — وكلها تنقل الحمل بثبات أكثر من الحركة.","Three joints: partly synovial sacroiliac, ball-and-socket hip, and secondary cartilaginous symphysis pubis — all favour load transfer over movement.",
"عجزي حرقفي بسطح أذني وأربطة قوية، ورك بحق عميق، ارتفاق بقرص ليفي غضروفي|الحلقة الحوضية مغلقة؛ كسر في موضعين يهدد ثباتها أكثر من كسر واحد|امتصاص صدمات المشي ونقل الوزن من العمود إلى الطرفين",
"Sacroiliac with auricular surface and strong ligaments, hip with deep socket, symphysis with fibrocartilage disc|The pelvic ring is closed; breaks at two sites threaten stability more than one|Shock absorption in walking and weight transfer from spine to limbs",
"إمداد عصبي قطني عجزي مشترك يفسر ألمًا محالًا متداخلًا","Shared lumbosacral supply explains overlapping referred pain",
"ألم المفصل العجزي الحرقفي يقلد ألم أسفل الظهر وعرق النسا","Sacroiliac pain mimics low back pain and sciatica",
"الارتفاق العاني ليس مفصلًا زليليًا؛ هو غضروفي ثانوي","Symphysis pubis is not synovial; it is secondary cartilaginous",
"hip bone;articular disk of symphysis","f")
T("1.8",1,"11-12","bones","الفخذ: الطرف العلوي وإمداد الرأس","Femur: upper end & head blood supply",
"رأس الفخذ كروي مغطى بغضروف إلا حفرة الرباط، وعنقه زاوي يبعد الجسم عن الحوض، والمدوران مرساة عضلات الورك.","The femoral head is spherical and cartilage-covered except the fovea; the angled neck offsets the shaft from the pelvis and the trochanters anchor hip muscles.",
"رأس، عنق، مدور كبير جانبي وصغير إنسي خلفي، خط بين المدورين أمامًا وعرف خلفًا، حفرة مدورية|المحفظة ترتكز على الخط بين المدورين أمامًا ونصف العنق خلفًا — فرق جراحي مهم|العنق ذراع عزم للمبعدات؛ المدور الكبير نقطة ارتكازها",
"Head, neck, greater trochanter laterally, lesser posteromedially, intertrochanteric line in front and crest behind, trochanteric fossa|Capsule attaches to the intertrochanteric line in front but only mid-neck behind — surgically important|The neck is a lever for abductors; greater trochanter is their insertion",
"أوعية شبكية من المنعطفين الفخذيين الإنسي والجانبي، وفرع صغير عبر رباط الرأس","Retinacular vessels from medial/lateral circumflex femoral arteries, plus a small branch via ligamentum teres",
"كسر عنق الفخذ داخل المحفظة يهدد تروية الرأس وينخره لا وعائيًا","Intracapsular femoral neck fracture threatens head perfusion and causes avascular necrosis",
"المنعطف الإنسي أهم مصدر لتروية الرأس، لا الشريان الفخذي مباشرة","Medial circumflex is the key head supply, not the femoral artery directly",
"femur","f")
T("1.9",1,"13","bones","جسم الفخذ والخط الخشن","Femoral shaft & linea aspera",
"جسم الفخذ أسطواني مثلث المقطع، وخطه الخشن الخلفي مرساة جماعية للمقربات والمتسعات ورأس العضلة ذات الرأسين القصير.","The femoral shaft is cylindrical with triangular section; its posterior linea aspera anchors adductors, vasti and short head of biceps.",
"ثلاثة أسطح وثلاث حدود، خط خشن بشفتين يتفرع أعلى لخطوط وأسفل لخطين فوق اللقمتين|الشريان الفخذي العميق أمام المقربات؛ الثقوب المغذية في الخط الخشن|مقاومة الانحناء والالتواء أثناء الحمل والمشي",
"Three surfaces and borders; linea aspera with two lips splitting above and into supracondylar lines below|Profunda femoris lies before the adductors; nutrient foramina pierce linea aspera|Resists bending and torsion under load and in gait",
"شريان مغذٍ من الفخذي العميق (perforating)","Nutrient artery from profunda femoris perforators",
"كسر الجسم قد ينزف لترًا في الفخذ ويقصر الطرف بشد العضلات","Shaft fracture can lose a litre into the thigh and shorten the limb by muscle pull",
"الخط الخشن خلفي دائمًا — علامة تحديد جهة الفخذ مع المدور الصغير الإنسي","Linea aspera is always posterior — with medial lesser trochanter it sides the femur",
"femur","b")
T("1.10",1,"14","bones","الطرف السفلي للفخذ","Lower end of femur",
"لقمتان إنسية وجانبية تحملان وزن الجسم على الظنبوب، وسطح رضفي أمامي تنزلق عليه الرضفة، وثلمة بين اللقمتين للرباطين الصليبيين.","Medial and lateral condyles bear weight on the tibia, the patellar surface guides the patella, and the intercondylar notch houses the cruciates.",
"لقمتان وفوق لقمتين وحديبة مقربة على الإنسية، سطح رضفي، ثلمة بين لقمتين|اللقمة الإنسية أطول وأبرز؛ السطح الرضفي أوسع جانبيًا لمنع خلع الرضفة|نقل الحمل وتوجيه الركبة كرافعة للرباعية",
"Two condyles, epicondyles, adductor tubercle on the medial side, patellar surface, intercondylar notch|Medial condyle is longer/more prominent; patellar surface is wider laterally to resist patellar dislocation|Load transfer and knee leverage for quadriceps",
"تفاغر ركبي من فروع مأبضية وفخذية","Genicular anastomosis from popliteal and femoral branches",
"كسر فوق اللقمتين قد يجرح الشريان المأبضي خلفه","Supracondylar fracture can injure the popliteal artery behind it",
"حديبة المقرب إنسية — نهاية قناة المقربات وفتحة المقرب الكبير قربها","Adductor tubercle is medial — end of adductor canal and magnus hiatus are nearby",
"femur","f")
T("1.11",1,"15-18","bones","مرتكزات الفخذ","Femoral attachments",
"مرتكزات الفخذ مرتبة بثلاثة مستويات: علوي للورك، جسمي للمقربات والمتسعات، سفلي لأربطة الركبة وعضلات الساق.","Femoral attachments in three levels: proximal for hip, shaft for adductors/vasti, distal for knee ligaments and calf muscles.",
"مدوران: مبعدات ومدورات وحرقفية قطنية؛ خط خشن: مقربات ومتسعات؛ لقمتان: ساقية ومأبضية وأربطة جانبية|المستقيمة الفخذية لا ترتكز على الفخذ بل على الحوض والرضفة — لذلك تعبر مفصلين|كل مرتكز يفسر حركة: ثني/بسط ورك وركبة وتدوير",
"Trochanters: abductors, rotators, iliopsoas; linea aspera: adductors/vasti; condyles: gastrocnemius, popliteus, collaterals|Rectus femoris attaches to pelvis and patella, not femur — hence it crosses two joints|Each attachment explains a movement: hip/knee flexion-extension and rotation",
"أعصاب العضلات المرتكزة: فخذي وسدادي ووركي","Nerves of attached muscles: femoral, obturator, sciatic divisions",
"التهاب جراب المدور الكبير يقلد ألم مفصل الورك","Greater trochanteric bursitis mimics hip joint pain",
"المتسعات الثلاث من الفخذ؛ المستقيمة وحدها من الحوض","Three vasti arise from femur; only rectus arises from pelvis",
"femur","b")
T("1.12",1,"18","bones","زوايا الفخذ والتعظّم","Femoral angles & ossification",
"زاوية العنق والجسم نحو 125 درجة، وزاوية الالتواء الأمامي نحو 15، ومراكز التعظم تظهر بترتيب عمري قابل للسؤال.","Neck-shaft angle is about 125 degrees, anteversion about 15; ossification centres appear in an age order that examiners love.",
"مركز جسمي جنيني، ومراكز ثانوية: رأس ومدور كبير وصغير وطرف سفلي|الطرف السفلي أكبر مشاشة وأسرع نموًا ويسهم بأغلب طول الطرف|الزوايا توازن الثبات ومدى الحركة واتجاه الركبة للأمام",
"Primary shaft centre; secondary centres for head, greater/lesser trochanters and distal end|Distal femur is the largest, fastest-growing physis contributing most limb length|Angles balance stability, range and forward-facing knee",
"تروية المشاشة من أوعية شبكية ومشاشية منفصلة عن الجسم","Epiphyseal supply is separate from shaft supply",
"انزلاق مشاشة رأس الفخذ عند المراهقين يسبب عرجًا وألم ركبة محالًا","Slipped capital femoral epiphysis in adolescents causes limp and referred knee pain",
"Coxa vara زاوية أصغر من 120، وvalga أكبر من 135 — لا تعكسها","Coxa vara is under 120 degrees, valga over 135 — do not reverse them",
"femur","f")
T("1.13",1,"19","bones","الرضفة","Patella",
"الرضفة أكبر عظم سمسمي، داخل وتر الرباعية، تزيد ذراع عزم البسط وتحمي مقدمة الركبة.","The patella is the largest sesamoid, embedded in quadriceps tendon, increasing extension leverage and shielding the knee front.",
"قاعدة علوية وقمة سفلية وسطح خلفي بغضروف سميك ووجهان مفصليان إنسي وجانبي|وتر الرباعية أعلى ورباط الرضفة أسفل إلى حدبة الظنبوب|رفع كفاءة الرباعية خاصة قرب البسط الكامل",
"Base above, apex below, thick posterior cartilage with medial/lateral facets|Quadriceps tendon above, patellar ligament below to tibial tuberosity|Improves quadriceps efficiency, especially near full extension",
"تفاغر ركبي حولها؛ عصب فخذي عبر الرباعية","Genicular anastomosis around it; femoral nerve via quadriceps",
"خلع الرضفة جانبي عادة لأن شد الرباعية وسطح الفخذ يميلان جانبيًا","Patellar dislocation is usually lateral: quadriceps pull and femoral surface angle laterally",
"قمة الرضفة للأسفل وقاعدتها للأعلى — عكس ما يوحي به شكل القلب","Apex points down, base up — opposite to a heart shape guess",
"patella","f")
T("1.14",1,"20-21","bones","الظنبوب: الطرف العلوي","Tibia: upper end",
"الظنبوب عظم الساق الحامل للوزن، لقمتاه تستقبلان الفخذ وبينهما بروز بين لقمي ترتكز عليه الصليبيات والهلالات.","The tibia is the weight-bearing leg bone; its condyles receive the femur and the intercondylar eminence anchors cruciates and menisci.",
"لقمتان إنسية وجانبية، هضبة ظنبوبية، بروز بين لقمي، حدبة ظنبوبية أمامية|السطح المفصلي الجانبي أصغر وأكثر تحدبًا؛ رأس الشظية تحت اللقمة الجانبية|تحمل أغلب حمل الركبة ونقلها للكاحل",
"Medial/lateral condyles, tibial plateau, intercondylar eminence, tibial tuberosity in front|Lateral articular surface is smaller/more convex; fibular head sits below lateral condyle|Carries most knee load to the ankle",
"تفاغر ركبي وشريان ظنبوبي أمامي راجع","Genicular anastomosis and anterior tibial recurrent artery",
"كسر الهضبة الظنبوبية يهدد ثبات الركبة وسطحها المفصلي","Tibial plateau fracture threatens knee stability and articular surface",
"حدبة الظنبوب أمامية وإنسية قليلًا؛ مرتكز رباط الرضفة لا وتر الرباعية مباشرة","Tibial tuberosity is anterior, slightly medial; patellar ligament inserts there, not quadriceps directly",
"tibia","f")
T("1.15",1,"22-23","bones","جسم الظنبوب","Tibial shaft",
"جسم الظنبوب مثلث المقطع، حده الأمامي وسطحه الإنسي تحت الجلد، وخطه النعلي الخلفي منشأ النعلية.","The tibial shaft is triangular; anterior border and medial surface are subcutaneous, and the posterior soleal line gives origin to soleus.",
"ثلاثة حدود وأسطح، خط نعلي وخط عمودي خلفيان، ثقبة مغذية خلفية|الحجرة الأمامية جانبية، والخلفية العميقة خلف الخط النعلي|مقاومة حمل محوري مع سطح إنسي مكشوف للفحص والكدمات",
"Three borders/surfaces, soleal and vertical lines behind, posterior nutrient foramen|Anterior compartment lies laterally, deep posterior below the soleal line|Axial load resistance with an exposed medial surface for examination",
"شريان مغذٍ كبير من الظنبوبي الخلفي","Large nutrient artery from posterior tibial",
"الكسور المفتوحة شائعة لقلة الغطاء العضلي إنسيًا وأماميًا","Open fractures are common: little muscle cover medially/anteriorly",
"السطح الإنسي للظنبوب تحت الجلد؛ الجانبي مغطى بعضلات الحجرة الأمامية","Medial tibial surface is subcutaneous; lateral side is covered by anterior compartment",
"tibia","f")
T("1.16",1,"23","bones","الطرف السفلي للظنبوب وتعظّمه","Lower tibia & ossification",
"الطرف السفلي يكوّن سقف مفصل الكاحل وكعبه الإنسي، ومراكز تعظمه تظهر بترتيب من الطرف العلوي إلى السفلي.","The distal tibia forms the ankle mortise roof and medial malleolus; ossification centres appear proximally before distally.",
"سطح مفصلي سفلي، كعب إنسي، ثلمة شظوية جانبية، أخاديد أوتار خلف الكعب|وتر الظنبوبية الخلفية الأقرب للكعب الإنسي ثم مثنية الأصابع ثم الأوعية والعصب ثم مثنية الإبهام|نقل الحمل للقدم وتثبيت الكعبية في التجويف",
"Inferior articular surface, medial malleolus, fibular notch laterally, tendon grooves behind malleolus|Tibialis posterior hugs medial malleolus, then flexor digitorum, vessels/nerve, flexor hallucis|Load transfer to foot and gripping the talus in the mortise",
"ظنبوبي خلفي خلف الكعب الإنسي — موضع نبض وفحص","Posterior tibial pulse is palpable behind medial malleolus",
"كسر الكعب الإنسي مع الشظية يزعزع تجويف الكاحل كله","Medial malleolar fracture with fibular injury destabilises the whole mortise",
"الكعب الإنسي أعلى وأمامي أكثر من الجانبي","Medial malleolus is higher and more anterior than lateral",
"tibia","f")
T("1.17",1,"24","bones","مرتكزات الظنبوب","Tibial attachments",
"مرتكزات الظنبوب خريطة حجرات الساق: أمامي للباسطات، خلفي للمثنيات، وإنسي علوي لأوتار الإوزة (pes anserinus).","Tibial attachments map the leg compartments: anterior extensors, posterior flexors, and pes anserinus superomedially.",
"حدبة: رباط رضفة؛ سطح إنسي علوي: خياطية ورشيقة ونصف وترية؛ خط نعلي: نعلية؛ خلفي: مثنيات عميقة|الغشاء بين العظمي يفصل الأمامية عن الخلفية العميقة|كل مرتكز يربط حركة ركبة أو كاحل أو أصابع",
"Tuberosity: patellar ligament; upper medial surface: sartorius, gracilis, semitendinosus; soleal line: soleus; posterior: deep flexors|Interosseous membrane separates anterior from deep posterior compartment|Each attachment links knee, ankle or toe movement",
"أعصاب الحجرات: شظوي عميق أمامًا وظنبوبي خلفًا","Compartment nerves: deep fibular in front, tibial behind",
"التهاب أوتار الإوزة يسبب ألمًا إنسيًا تحت الركبة يقلد إصابة هلال","Pes anserine tendinitis causes medial pain below knee mimicking meniscal injury",
"Pes anserinus ثلاث عضلات من ثلاث أعصاب مختلفة — نقطة امتحان كلاسيكية","Pes anserinus: three muscles, three different nerves — a classic exam point",
"tibia","f")
T("1.18",1,"25-27","bones","الشظية: نظرة عامة والطرف العلوي والجسم","Fibula: overview, upper end & shaft",
"الشظية عظم رفيع جانبي لا يحمل وزنًا يذكر، رأسها قرب عنق الشظية يمر حوله العصب الشظوي المشترك.","The fibula is a slender lateral bone bearing little weight; the common fibular nerve winds around its neck.",
"رأس بقمة، عنق، جسم بأربعة حدود وأسطح بسبب الحجرات الثلاث|رأس الشظية أسفل لقمة الظنبوب الجانبية ويرتكز عليه وتر ذات الرأسين والرباط الجانبي|مرساة عضلات وأربطة وتثبيت جانبي للكاحل بطرفه السفلي",
"Head with apex, neck, shaft with four borders/surfaces from three compartments|Fibular head lies below lateral tibial condyle; biceps tendon and lateral collateral ligament attach there|Muscle/ligament anchor and lateral ankle stability via its distal end",
"شريان شظوي فرع من الظنبوبي الخلفي يغذي الجسم","Fibular artery from posterior tibial supplies the shaft",
"كسر عنق الشظية أو جبس ضاغط يصيب العصب الشظوي المشترك فيسبب سقوط قدم","Fibular neck fracture or tight cast injures common fibular nerve causing foot drop",
"الشظية لا تدخل مفصل الركبة رغم قرب رأسها منه","Fibula does not enter the knee joint despite its head lying close",
"fibula","l")
T("1.19",1,"27-28","bones","الطرف السفلي للشظية ومرتكزاتها","Lower fibula & attachments",
"الكعب الجانبي أطول وأخفض من الإنسي ويكوّن الجدار الجانبي لتجويف الكاحل، وخلفه أخدود وتري الشظويتين.","The lateral malleolus is longer and lower than medial, forming the lateral mortise wall, with fibular tendon grooves behind it.",
"كعب جانبي بحفرة كعبية إنسية وأخدود خلفي، مرتكزات حجرات ثلاث على الجسم|الأربطة الجانبية للكاحل من الكعب الجانبي إلى الكعبية والعقبي|منع انزياح الكعبية جانبيًا وتوجيه أوتار الشظويتين",
"Lateral malleolus with medial malleolar fossa and posterior groove; three-compartment attachments on shaft|Lateral ankle ligaments run from lateral malleolus to talus/calcaneus|Prevents lateral talar shift and guides fibular tendons",
"فروع مثقبة من الشريان الشظوي","Perforating branches of fibular artery",
"أغلب التواءات الكاحل انقلابية فتتمزق الأربطة الجانبية الأضعف","Most ankle sprains are inversion injuries tearing weaker lateral ligaments",
"حفرة الكعب الجانبي إنسية لأنها تواجه الكعبية داخل التجويف","Malleolar fossa faces medially toward the talus in the mortise",
"fibula","l")
T("1.20",1,"29-30","bones","عظام رسغ القدم السبع","The seven tarsal bones",
"سبعة عظام: كعبية وعقبي وزورقي ومكعب وثلاثة إسفينية، ترتب صفين وتكوّن أقواس القدم ومفاصلها.","Seven bones: talus, calcaneus, navicular, cuboid and three cuneiforms, in rows forming foot arches and joints.",
"كعبية بلا مرتكز عضلي، عقبي بأكبر حدبة، زورقي بحدبة إنسية، مكعب بأخدود شظوية طويلة، إسفينيات ثلاثة|الكعبية تنقل الحمل للعقبي والزورقي؛ حدبة الزورقي مرتكز الظنبوبية الخلفية|امتصاص الصدمة وتوزيع الحمل على القوسين",
"Talus has no muscle attachment, calcaneus has the great tuberosity, navicular a medial tuberosity, cuboid a fibularis longus groove, three cuneiforms|Talus transfers load to calcaneus and navicular; navicular tuberosity receives tibialis posterior|Shock absorption and load distribution across the arches",
"تروية الكعبية هشة لأن أغلب سطحها غضروفي","Talar blood supply is fragile: most of its surface is cartilage",
"كسر عنق الكعبية قد ينخر جسمها لاعتماده على تروية راجعة","Talar neck fracture can necrose the body, which depends on retrograde flow",
"الكعبية العظم الوحيد بلا مرتكز عضلي أو وتري في الطرف السفلي","Talus is the only lower-limb bone with no muscle/tendon attachment",
"talus;calcaneus;navicular bone of foot;cuboid bone;medial cuneiform bone;intermediate cuneiform bone;lateral cuneiform bone","l")
T("1.21",1,"30","bones","عظام المشط والسلاميات","Metatarsals & phalanges",
"خمسة عظام مشط وسلاميات 2-3-3-3-3، رؤوس المشط تحمل مقدمة القدم وقاعدة الخامس علامة جانبية مهمة.","Five metatarsals and phalanges 2-3-3-3-3; metatarsal heads load the forefoot and the fifth base is a key lateral landmark.",
"مشط أول قصير قوي بسمسميتين، خامس بحدبة قاعدية، سلاميات قريبة ومتوسطة وبعيدة|الشظوية القصيرة ترتكز على قاعدة الخامس، والظنبوبية الأمامية على قاعدة الأول والإسفيني الإنسي|دفع الجسم في نهاية الوقوف (toe-off) وتوازن المقدمة",
"First metatarsal short/strong with two sesamoids, fifth with basal tuberosity, proximal/middle/distal phalanges|Fibularis brevis inserts on fifth base; tibialis anterior on first base and medial cuneiform|Propulsion at toe-off and forefoot balance",
"شرايين مشطية أخمصية من القوس الأخمصي","Plantar metatarsal arteries from plantar arch",
"كسر قاعدة الخامس بالقلع يختلف عن كسر جونز الأبعد وأبطأ التئامًا","Fifth-base avulsion differs from the more distal, slower-healing Jones fracture",
"الإبهام سلاميتان فقط؛ بقية الأصابع ثلاث","Big toe has two phalanges; other toes have three",
"first metatarsal bone;second metatarsal bone;third metatarsal bone;fourth metatarsal bone;fifth metatarsal bone;proximal phalanx of big toe;distal phalanx of big toe;sesamoid bone of foot","t")

# ---- Unit 2: thigh & hip (chapters 2-8) ----
T("2.1",2,"31","thigh-hip","اللفافة السطحية للفخذ وطبقتاها","Superficial fascia of thigh & its layers",
"اللفافة السطحية طبقتان: دهنية سطحية وغشائية عميقة (Scarpa) تتصل بلفافة البطن والصفن/الشفرين وتحدد انتشار السوائل.","Superficial fascia has fatty and membranous (Scarpa) layers continuous with abdomen and scrotum/labia, governing fluid spread.",
"طبقة دهنية بأوعية سطحية، وطبقة غشائية قوية تلتحم باللفافة العميقة أسفل الرباط الإربي|الوريد الصافن الكبير وفروعه وعقد لمفية سطحية داخلها|عزل وحماية ومسار للأوعية والأعصاب الجلدية",
"Fatty layer with superficial vessels; strong membranous layer fusing with deep fascia below the inguinal ligament|Great saphenous vein, tributaries and superficial nodes lie within it|Insulation, protection and a conduit for cutaneous vessels/nerves",
"أعصاب جلدية من الضفيرة القطنية","Cutaneous nerves from lumbar plexus",
"تمزق الإحليل قد ينشر البول في الصفن والفخذ دون الساق لالتصاق Scarpa باللفافة العميقة","Urethral rupture spreads urine to scrotum/thigh but not leg because Scarpa fuses with deep fascia",
"Scarpa لا تنزل إلى الفخذ كطبقة حرة؛ تلتحم أسفل الرباط الإربي","Scarpa does not continue freely into thigh; it fuses below the inguinal ligament",
"~femur","f")
T("2.2",2,"31-32","thigh-hip","اللفافة العميقة Fascia lata","Deep fascia / fascia lata",
"اللفافة العريضة غمد ليفي قوي يحيط بعضلات الفخذ، سميك جانبيًا كسبيل حرقفي ظنبوبي ورقيق إنسيًا فوق المقربات.","Fascia lata is a strong fibrous stocking around thigh muscles, thick laterally as iliotibial tract and thin medially over adductors.",
"مرتكزات: عرف حرقفي ورباط إربي وعانة وعجز وعصعص، وتلتحم باللقمتين والرضفة أسفل|حواجز بين عضلية تنشأ من سطحها الداخلي وتقسم الفخذ حجرات|ضغط عضلي يساعد العود الوريدي وثبات الركبة جانبيًا",
"Attaches to iliac crest, inguinal ligament, pubis, sacrum/coccyx; blends with condyles/patella below|Intermuscular septa arise from its inner surface dividing thigh into compartments|Muscle compression aids venous return and lateral knee stability",
"ثقوب لأوعية وأعصاب جلدية","Perforations for cutaneous vessels/nerves",
"فتحها جراحيًا يحرر ضغط حجرة الفخذ عند متلازمة الحجرة","Surgical release decompresses thigh compartment syndrome",
"هي استمرار للفافة الألوية والعجانية، ليست غشاءً معزولًا حول الفخذ فقط","It continues with gluteal/perineal fascia, not an isolated thigh membrane",
"~tensor fasciae latae","l")
T("2.3",2,"32","thigh-hip","السبيل الحرقفي الظنبوبي","Iliotibial tract",
"شريط ليفي جانبي من العرف الحرقفي إلى لقمة الظنبوب الجانبية (Gerdy)، تشده موترة اللفافة والألوية الكبرى.","A lateral fibrous band from iliac crest to lateral tibial condyle (Gerdy), tensioned by tensor fasciae latae and gluteus maximus.",
"جزء سميك من fascia lata، يستقبل ألياف العضلتين ويمر فوق المدور الكبير ولقمة الفخذ الجانبية|جراب بينه وبين لقمة الفخذ الجانبية يقلل الاحتكاك|ثبات الركبة في البسط والوقوف بجهد عضلي أقل",
"Thickened fascia lata receiving both muscles, passing over greater trochanter and lateral femoral condyle|A bursa between it and lateral femoral condyle reduces friction|Stabilises the extended knee in standing with less muscle effort",
"عصب ألوي علوي لموترة اللفافة","Superior gluteal nerve to tensor fasciae latae",
"احتكاكه بلقمة الفخذ يسبب ألم ركبة جانبي عند العدائين","Friction over femoral condyle causes lateral knee pain in runners",
"ليس عضلة ولا وترًا واحدًا؛ هو تكثف لفافي تشده عضلتان","Not a muscle or single tendon; a fascial thickening tensioned by two muscles",
"iliotibial tract","l")
T("2.4",2,"33","thigh-hip","الفتحة الصافنية واللفافة الغربالية","Saphenous opening & cribriform fascia",
"فتحة في fascia lata أسفل الرباط الإربي يمر منها الوريد الصافن الكبير لينضم للفخذي، تغطيها لفافة غربالية مثقبة.","An opening in fascia lata below the inguinal ligament transmitting great saphenous vein to femoral vein, covered by perforated cribriform fascia.",
"حافة هلالية حادة جانبيًا وأعلى، واللفافة الغربالية تسد الفتحة حول الأوعية|العقد اللمفية السطحية حولها والشريان الفرجي الخارجي السطحي يعبر قربها|بوابة الأوعية السطحية إلى العميقة",
"Sharp falciform margin laterally/above; cribriform fascia plugs the opening around vessels|Superficial inguinal nodes surround it; superficial external pudendal artery crosses nearby|Gateway from superficial to deep vessels",
"فروع فخذية سطحية صغيرة","Small superficial femoral branches",
"الفتق الفخذي يبرز عبر القناة الفخذية إنسي الوريد لا عبر الفتحة الصافنية نفسها","Femoral hernia protrudes through femoral canal medial to vein, not the saphenous opening itself",
"الفتحة في اللفافة العميقة، والوريد يعبرها من السطحي إلى العميق","The opening is in deep fascia; the vein passes superficial-to-deep through it",
"great saphenous vein;femoral vein","f")
T("2.5",2,"33-34","thigh-hip","الحواجز بين العضلية للفخذ","Intermuscular septa of thigh",
"ثلاثة حواجز من fascia lata إلى الخط الخشن تقسم الفخذ حجرات أمامية وإنسية وخلفية لكل منها عصبها.","Three septa from fascia lata to linea aspera divide thigh into anterior, medial and posterior compartments, each with its nerve.",
"حاجز جانبي قوي، وإنسي، وخلفي أضعف، تلتقي عند الخط الخشن|أوعية مثقبة تعبر الحواجز من العميق إلى الخلفية|فصل وظيفي: بسط أمامًا، تقريب إنسيًا، ثني خلفًا",
"Strong lateral septum, medial septum, weaker posterior septum meeting at linea aspera|Perforating vessels cross septa from profunda to posterior compartment|Functional separation: extension front, adduction medially, flexion behind",
"أمامية فخذي، إنسية سداداي، خلفية وركي","Anterior femoral, medial obturator, posterior sciatic",
"الحاجز الجانبي القوي يجعل تحرير حجرة الفخذ الجانبية جراحيًا مهمًا","The strong lateral septum makes lateral thigh release surgically relevant",
"الحجرة الخلفية حدها الأمامي المقرب الكبير نفسه جزئيًا لا حاجز فقط","Posterior compartment is partly bounded by adductor magnus itself, not septum alone",
"~femur","l")
T("2.6",2,"34","thigh-hip","حجرات الفخذ: جدول العضلات والأعصاب","Thigh compartments: muscles & nerves",
"جدول الحجرات مفتاح الفخذ كله: أمامية تبسط الركبة بالعصب الفخذي، إنسية تقرب بالسدادي، خلفية تثني بالوركي.","The compartment table unlocks the thigh: anterior extends knee (femoral), medial adducts (obturator), posterior flexes (sciatic).",
"أمامية: خياطية ورباعية وحرقفية قطنية؛ إنسية: مقربات ورشيقة وعانية؛ خلفية: هامسترنغ|استثناءات: عانية فخذي غالبًا، وجزء وركي من المقرب الكبير ظنبوبي|تنظيم حركي وسريري لتحديد العصب المصاب من الحركة المفقودة",
"Anterior: sartorius, quadriceps, iliopsoas; medial: adductors, gracilis, pectineus; posterior: hamstrings|Exceptions: pectineus mainly femoral; hamstring part of adductor magnus tibial|Motor organisation to localise nerve lesions by lost movement",
"فخذي L2-4، سدادي L2-4، وركي L4-S3","Femoral L2-4, obturator L2-4, sciatic L4-S3",
"إصابة العصب الفخذي تلغي بسط الركبة فينهار الوقوف رغم سلامة الهامسترنغ","Femoral nerve injury abolishes knee extension and standing despite intact hamstrings",
"الخياطية أمامية بالعصب لكنها تثني الركبة — الموقع لا يحدد الفعل دائمًا","Sartorius is anterior/femoral yet flexes knee — position does not always equal action",
"rectus femoris;adductor longus;semitendinosus","f")
T("3.1",3,"34","thigh-hip","الأعصاب الجلدية للمنطقة الألوية","Cutaneous nerves of gluteal region",
"جلد الألية يتغذى من فروع قطنية وعجزية علوية ووسطى وسفلية وفروع من العصب الجلدي الفخذي الخلفي والجانبي.","Gluteal skin is supplied by superior/middle/inferior cluneal nerves plus posterior and lateral femoral cutaneous branches.",
"علوية من L1-3، وسطى من S1-3، سفلية من الجلدي الخلفي، وجانبية من الجلدي الجانبي|لا عصب ألوي حسي رئيسي؛ الألويان العلوي والسفلي حركيان أساسًا|خريطة حسية تفسر ألمًا وحقنًا عضليًا آمنًا",
"Superior L1-3, middle S1-3, inferior from posterior cutaneous, lateral from lateral cutaneous|No main sensory gluteal nerve; superior/inferior gluteal nerves are mainly motor|Sensory map explaining pain and safe intramuscular injection",
"فروع ظهرية قطنية عجزية","Lumbosacral dorsal rami",
"الحقن العضلي في الربع العلوي الخارجي يتجنب العصب الوركي والجلدي الخلفي","Upper outer quadrant injection avoids sciatic and posterior cutaneous nerves",
"العصب الألوي العلوي حركي للمبعدات لا حسي للجلد","Superior gluteal nerve is motor to abductors, not cutaneous",
"~gluteus maximus","b")
T("3.2",3,"35","thigh-hip","تصنيف عضلات الألية وموترة اللفافة","Gluteal classification & tensor fasciae latae",
"عضلات الألية سطحية كبيرة للحركة وعميقة صغيرة للتدوير والثبات، وموترة اللفافة أمامية تشد السبيل الحرقفي.","Gluteal muscles are large superficial movers and small deep rotators/stabilisers; tensor fasciae latae lies anteriorly tensioning the tract.",
"سطحية: كبرى ووسطى وصغرى وموترة؛ عميقة: كمثرية وسداديين وتوأميتين ومربعة فخذية|الموترة بين ASIS والمدور الكبير وتستمر في السبيل الحرقفي|إبعاد وتدوير إنسي للورك وثبات ركبة عبر السبيل",
"Superficial: maximus, medius, minimus, tensor; deep: piriformis, obturators, gemelli, quadratus femoris|Tensor lies between ASIS and greater trochanter continuing into the tract|Hip abduction/medial rotation and knee stability via the tract",
"ألوي علوي L4-S1","Superior gluteal L4-S1",
"ضعفها مع الوسطى والصغرى يسبب ميلان حوض (Trendelenburg)","Weakness with medius/minimus causes pelvic drop (Trendelenburg)",
"الموترة تثني الورك وتبعده وتديره إنسيًا، لا تمدّه","Tensor flexes, abducts and medially rotates hip; it does not extend it",
"tensor fasciae latae","l")
T("3.3",3,"35-36","thigh-hip","العضلة الألوية الكبرى","Gluteus maximus",
"أكبر عضلة في الجسم، باسطة الورك الرئيسة عند القيام وصعود الدرج، وترتكز جزئيًا في السبيل الحرقفي وجزئيًا في حدبة الفخذ الألوية.","The body's largest muscle, main hip extensor for rising and stairs, inserting partly into iliotibial tract and partly gluteal tuberosity.",
"منشأ حرقفي وعجزي وعصعصي ورباط عجزي حدبي، ألياف مائلة للأسفل والجانب|العصب الوركي تحتها في الثلث الإنسي؛ لا تغطي حدبة الإسك جالسًا|بسط وتدوير جانبي للورك وثبات ركبة عبر السبيل",
"Origin ilium, sacrum, coccyx, sacrotuberous ligament; fibres sweep down/laterally|Sciatic nerve lies deep in its medial third; it does not cover ischial tuberosity when sitting|Hip extension/lateral rotation and knee stability via tract",
"ألوي سفلي L5-S2؛ شريان ألوي سفلي وعلوي","Inferior gluteal L5-S2; inferior/superior gluteal arteries",
"ضعفها يجعل صعود الدرج والقيام من كرسي منخفض صعبًا مع ميل الجذع للخلف","Weakness makes stairs and rising from low chair hard, trunk leaning back",
"المشي المستوي يحتاجها قليلًا؛ البسط القوي ضد الجاذبية هو وظيفتها","Level walking needs it little; powerful extension against gravity is its job",
"gluteus maximus","b")
T("3.4",3,"36","thigh-hip","التراكيب تحت الألوية الكبرى","Structures deep to gluteus maximus",
"تحت الكبرى طبقة عصبية وعائية خطرة: عصب وركي وجلدي خلفي وأوعية ألوية وفرجية داخلية وسدادية داخلية.","Deep to maximus lies a danger layer: sciatic and posterior cutaneous nerves, gluteal vessels, internal pudendal and obturator internus.",
"من الأعلى: أوعية وعصب ألوي علوي، كمثرية، ثم عصب وركي وأوعية ألوية سفلية وفرجية|ترتيب الثقبة الكبرى حول الكمثرية مفتاح الخريطة|فهم انتشار خراج وحقن وخطر جراحة الورك الخلفية",
"Above: superior gluteal vessels/nerve, piriformis, then sciatic nerve, inferior gluteal and pudendal vessels|Order around piriformis at greater foramen is the map key|Understanding abscess spread, injections and posterior hip surgery risk",
"ضفيرة عجزية وفروع حرقفي داخلي","Sacral plexus and internal iliac branches",
"خراج تحت الكبرى قد يمتد عبر الثقبة الكبرى إلى الحوض","Submaximus abscess can track through greater foramen into pelvis",
"العصب الوركي إنسي نسبيًا تحت الكبرى، لذلك الحقن علوي خارجي","Sciatic nerve is relatively medial deep to maximus, hence upper-outer injection",
"gluteus maximus;piriformis","b")
T("3.5",3,"37","thigh-hip","الألويتان الوسطى والصغرى","Gluteus medius & minimus",
"المبعدتان الرئيسيتان للورك ومثبتتا الحوض عند الوقوف على طرف واحد، ترتكزان على المدور الكبير.","Main hip abductors and pelvic stabilisers in single-leg stance, inserting on greater trochanter.",
"وسطى سطحية مثلثة، صغرى عميقة مروحية، وبينهما العصب والأوعية الألوية العلوية|وتراهما على السطحين الجانبي والأمامي للمدور الكبير|إبعاد وتدوير إنسي ومنع هبوط الحوض المقابل",
"Medius superficial/triangular, minimus deep/fan-shaped, superior gluteal nerve/vessels between them|Tendons on lateral/anterior greater trochanter|Abduction, medial rotation, preventing opposite pelvic drop",
"ألوي علوي L4-S1","Superior gluteal L4-S1",
"علامة Trendelenburg إيجابية عند ضعفهما أو ألم الورك أو قصر العنق","Trendelenburg sign positive with their weakness, hip pain or short neck",
"الهبوط في الجهة المقابلة للعضلة الضعيفة عند الوقوف على الطرف المصاب","Pelvis drops on the opposite side when standing on the affected limb",
"gluteus medius;gluteus minimus","l")
T("3.6",3,"38-39","thigh-hip","المدوّرات الجانبية الست","The six lateral rotators",
"ست عضلات عميقة صغيرة تدير الفخذ جانبيًا وتثبت رأس الفخذ في الحق: كمثرية وسداديان وتوأميتان ومربعة.","Six small deep muscles laterally rotate femur and stabilise the head in acetabulum: piriformis, obturators, gemelli, quadratus.",
"كمثرية أعلى، توأمية علوية وسدادية داخلية وتوأمية سفلية وسطًا، مربعة أسفل، سدادية خارجية أمامية عميقة|كلها ترتكز حول المدور الكبير والحفرة المدورية|تدوير جانبي وثبات ديناميكي لمفصل الورك",
"Piriformis above; superior gemellus, obturator internus, inferior gemellus in middle; quadratus below; obturator externus deep/anterior|All insert around greater trochanter/trochanteric fossa| Lateral rotation and dynamic hip stability",
"أعصاب ضفيرة عجزية صغيرة؛ سدادية خارجية من السدادي","Small sacral plexus branches; obturator externus from obturator nerve",
"تشنج الكمثرية قد يهيج العصب الوركي (piriformis syndrome) كتشخيص استبعادي","Piriformis spasm may irritate sciatic nerve (piriformis syndrome), a diagnosis of exclusion",
"السدادية الخارجية سدادي العصب رغم كونها مدورة جانبية مع مجموعة عجزية","Obturator externus is obturator-supplied despite grouping with sacral rotators",
"piriformis;obturator internus;obturator externus;gemellus superior;gemellus inferior;quadratus femoris","b")
T("3.7",3,"40","thigh-hip","أربطة المنطقة والثقبتان الوركيتان","Gluteal ligaments & sciatic foramina",
"الرباطان العجزي الشوكي والعجزي الحدبي يحولان الثلمتين الوركيتين إلى ثقبتين تمر منهما تراكيب الحوض والألية.","Sacrospinous and sacrotuberous ligaments convert sciatic notches into foramina transmitting pelvic/gluteal structures.",
"عجزي شوكي للشوكة الإسكية، عجزي حدبي للحدبة، وبينهما الثقبة الصغرى وتحت الشوكي الكبرى|الكمثرية تقسم الثقبة الكبرى فوقها وتحتها|ثبات المفصل العجزي الحرقفي وبوابات عصبية وعائية",
"Sacrospinous to ischial spine, sacrotuberous to tuberosity; lesser foramen between them, greater above sacrospinous|Piriformis divides greater foramen above/below| Sacroiliac stability and neurovascular gateways",
"أوعية فرجية داخلية تعبر حول الشوكة الإسكية","Internal pudendal vessels hook around ischial spine",
"تخدير العصب الفرجي يستهدف قرب الشوكة الإسكية","Pudendal block targets near ischial spine",
"الثقبة الصغرى بوابة خروج وعودة: سدادية داخلية تخرج وفرجية تعود","Lesser foramen is exit and re-entry: obturator internus out, pudendal back in",
"hip bone","b")
T("3.8",3,"41","thigh-hip","التراكيب المارة بالثقبتين الوركيتين","Contents of sciatic foramina",
"فوق الكمثرية أوعية وعصب ألوي علوي، وتحتها عصب وركي وجلدي خلفي وألوي سفلي وفرجي داخلي وسدادي داخلي.","Above piriformis: superior gluteal vessels/nerve; below: sciatic, posterior cutaneous, inferior gluteal, internal pudendal, obturator internus.",
"ترتيب تحت الكمثرية من الجانب للإنس: وركي، جلدي خلفي، أوعية/عصب ألوي سفلي، فرجي، عصب سدادي داخلية|الثقبة الصغرى: وتر سدادية داخلية وأوعية/عصب فرجي وعصب سدادي داخلية|خريطة جراحة وحقن وانتشار عدوى",
"Below piriformis lateral-to-medial: sciatic, posterior cutaneous, inferior gluteal vessels/nerve, pudendal, nerve to obturator internus|Lesser foramen: obturator internus tendon, pudendal vessels/nerve, nerve to obturator internus|Map for surgery, injections and infection spread",
"ضفيرة عجزية وحرقفي داخلي","Sacral plexus and internal iliac",
"إصابة فوق الكمثرية تضعف المبعدات؛ تحتها تهدد الوركي","Injury above piriformis weakens abductors; below threatens sciatic",
"الفرجي يخرج من الكبرى ويعود من الصغرى — لا يمر مرة واحدة","Pudendal exits greater and re-enters lesser — it passes twice",
"piriformis;obturator internus","b")
T("4.1",4,"42","thigh-hip","العضلة القطنية الكبرى","Psoas major",
"أقوى مثنية للورك، من أجسام وأقراص T12-L5 وأنتوءاتها المستعرضة إلى المدور الصغير مع الحرقفية.","Strongest hip flexor, from T12-L5 bodies/discs and transverse processes to lesser trochanter with iliacus.",
"تمر تحت الرباط الإربي جانبي الأوعية الفخذية، والضفيرة القطنية داخلها/خلفها|الحالب والشريان الحرقفي أمامها؛ العصب الفخذي على حدها الجانبي|ثني الورك وثبات قطني ووضعية جذع",
"Passes under inguinal ligament lateral to femoral vessels; lumbar plexus within/behind it|Ureter and iliac artery in front; femoral nerve on lateral border|Hip flexion, lumbar stability and trunk posture",
"فروع مباشرة L1-3","Direct branches L1-3",
"خراج قطني من فقرات صدرية قطنية قد يبرز في الفخذ ككتلة مثلثية","Psoas abscess from thoracolumbar vertebrae can present as groin/thigh mass",
"علامة psoas: ألم عند بسط الورك يوحي بتهيج خلف الصفاق كالزائدة الخلفية","Psoas sign: pain on hip extension suggests retroperitoneal irritation like retrocaecal appendix",
"psoas major","f")
T("4.2",4,"42","thigh-hip","العضلة الحرقفية","Iliacus",
"تملأ الحفرة الحرقفية وتتحد مع القطنية وترًا واحدًا للمدور الصغير، فتعملان وحدة حرقفية قطنية.","Fills iliac fossa and joins psoas into one tendon to lesser trochanter, acting as iliopsoas unit.",
"منشأ حفرة حرقفية وشوكة أمامية سفلية، وجراب كبير بين وترها ومحفظة الورك|العصب الفخذي في الأخدود بينها وبين القطنية|ثني ورك قوي خاصة من وضع الاستلقاء",
"Origin iliac fossa/AIIS; large bursa between tendon and hip capsule|Femoral nerve in groove between it and psoas|Powerful hip flexion especially from lying",
"عصب فخذي L2-4","Femoral nerve L2-4",
"التهاب جراب الحرقفية القطنية يقلد ألم مفصل الورك أو فتقًا","Iliopsoas bursitis mimics hip joint pain or hernia",
"الحرقفية فخذية العصب؛ القطنية فروع قطنية مباشرة","Iliacus is femoral-supplied; psoas gets direct lumbar branches",
"iliacus","f")
T("4.3",4,"43","thigh-hip","الخياطية وحبال الشد SGS","Sartorius & guy ropes",
"أطول عضلة، شريطية مائلة من ASIS إلى أعلى الظنبوب الإنسي، وتكوّن مع الرشيقة ونصف الوترية حبال شد تحمي الركبة إنسيًا.","Longest muscle, a diagonal strap ASIS to upper medial tibia, forming guy ropes with gracilis/semitendinosus protecting medial knee.",
"تعبر الورك والركبة، وتشكل الحد الجانبي للمثلث الفخذي وسقف قناة المقربات|أوتار SGS ترتكز معًا في pes anserinus بجراب تحته|ثني ورك وركبة وتدوير جانبي للفخذ وإنسي للساق (وضع الخياط)",
"Crosses hip and knee; lateral border of femoral triangle and roof of adductor canal|SGS tendons join at pes anserinus with bursa beneath|Hip/knee flexion, lateral thigh rotation, medial leg rotation (tailor position)",
"عصب فخذي","Femoral nerve",
"ضعفها وحده لا يلغي حركة كبيرة لكنه علامة عصب فخذي","Isolated weakness loses little movement but signals femoral nerve",
"ثلاث عضلات SGS من ثلاثة أعصاب: فخذي وسدادي وظنبوبي","SGS three muscles, three nerves: femoral, obturator, tibial",
"sartorius","f")
T("4.4",4,"44","thigh-hip","الرباعية: رؤوسها الأربعة","Quadriceps: four heads",
"المستقيمة تعبر مفصلين، والمتسعات الثلاث من الفخذ تحيط به وتشد الرضفة من اتجاهات متوازنة.","Rectus crosses two joints; three vasti arise from femur and pull patella in balanced directions.",
"مستقيمة من AIIS وحق، جانبية وإنسية ووسطى من جسم الفخذ وخطه الخشن|المتسعة الإنسية المائلة تمنع انزياح الرضفة جانبيًا في آخر البسط|بسط ركبة قوي وثني ورك بالمستقيمة",
"Rectus from AIIS/acetabulum; lateralis, medialis, intermedius from shaft/linea aspera|Oblique medialis prevents lateral patellar shift in terminal extension|Powerful knee extension; rectus also flexes hip",
"عصب فخذي L2-4","Femoral nerve L2-4",
"ضمور المتسعة الإنسية علامة مبكرة لمرض مفصل الركبة","Vastus medialis wasting is an early sign of knee joint disease",
"الوسطى عميقة تحت المستقيمة وتفصلها عضلة مفصلية صغيرة عن المحفظة","Intermedius lies deep to rectus, separated from capsule by articularis genu",
"rectus femoris;vastus lateralis;vastus medialis;vastus intermedius","f")
T("4.5",4,"45","thigh-hip","الرباعية: إدخال وعصب وعمل والمفصلية","Quadriceps insertion, nerve, action & articularis genu",
"تجتمع الرؤوس في وتر رباعية ثم رضفة ثم رباط رضفة لحدبة الظنبوب، والمفصلية تشد المحفظة بعيدًا عند البسط.","Heads join quadriceps tendon, patella, patellar ligament to tibial tuberosity; articularis genu pulls capsule clear in extension.",
"امتدادات متسعات لأربطة جانبية شبكية حول الرضفة|منعكس الركبة L3-4 يختبر قوس العصب الفخذي|بسط ركبة للوقوف والمشي وصعود الدرج",
"Vasti expansions form retinacula around patella|Knee jerk L3-4 tests femoral reflex arc|Knee extension for standing, walking, stairs",
"عصب فخذي؛ دم من منعطف جانبي ومثقبات","Femoral nerve; lateral circumflex and perforating supply",
"تمزق وتر الرباعية أو رباط الرضفة يلغي البسط النشط رغم سلامة العصب","Quadriceps/patellar tendon rupture abolishes active extension despite intact nerve",
"المفصلية جزء من الوسطى وظيفيًا لا رأس خامس مستقل للرباعية","Articularis genu is functionally part of intermedius, not a fifth head",
"rectus femoris;patella","f")
T("5.1",5,"46","thigh-hip","إنسي الفخذ: الطبقات الثلاث","Medial thigh: three layers",
"عضلات إنسي الفخذ طبقات سطحية ووسطى وعميقة حول العصب السدادي وفروعه، كلها تقرب الفخذ أساسًا.","Medial thigh muscles form superficial, middle and deep layers around obturator nerve branches, all mainly adducting thigh.",
"سطحية: عانية ومقربة طويلة ورشيقة؛ وسطى: قصيرة؛ عميقة: كبيرة وسدادية خارجية|فرعا العصب السدادي يفصلان الطبقات: أمامي سطحي وخلفي عميق|تقريب وثبات حوض في المشي أحادي الطرف",
"Superficial: pectineus, adductor longus, gracilis; middle: brevis; deep: magnus, obturator externus|Obturator nerve divisions separate layers: anterior superficial, posterior deep|Adduction and pelvic stability in single-leg gait",
"سدادي L2-4 غالبًا","Mainly obturator L2-4",
"شد المقربة الطويلة شائع عند لاعبي كرة القدم (groin strain)","Adductor longus strain is common in footballers (groin strain)",
"العانية سطحية لكن عصبها فخذي غالبًا استثناءً","Pectineus is superficial but usually femoral-supplied, an exception",
"adductor longus;gracilis;pectineus","f")
T("5.2",5,"46-47","thigh-hip","العضلة الرشيقة","Gracilis",
"شريط إنسي سطحي من العانة إلى pes anserinus، يقرب الفخذ ويثني الركبة ويدير الساق إنسيًا.","Superficial medial strap from pubis to pes anserinus; adducts thigh, flexes knee, medially rotates leg.",
"أكثر عضلات المقربات سطحية وإنسية، تعبر الورك والركبة|حد إنسي للمثلث الفخذي أسفلًا وقناة المقربات|تقريب وثني ركبة ضعيف وحماية إنسية",
"Most superficial/medial adductor crossing hip and knee|Medial boundary of lower femoral triangle/adductor canal region|Adduction, weak knee flexion, medial protection",
"فرع أمامي للسدادي","Anterior division obturator",
"تستخدم رقعة عضلية/وترية لترميم أربطة لطولها وسهولة حصادها","Used as graft/flap for its length and easy harvest",
"هي المقربة الوحيدة العابرة للركبة","It is the only adductor crossing the knee",
"gracilis","f")
T("5.3",5,"47","thigh-hip","العضلة العانية","Pectineus",
"عضلة مسطحة في أرضية المثلث الفخذي من الخط العاني إلى خط الفخذ العاني، تقرب وتثني الورك.","Flat muscle in femoral triangle floor from pectineal line to femur; adducts and flexes hip.",
"بين الحرقفية القطنية جانبيًا والمقربة الطويلة إنسيًا|الأوعية الفخذية أمامها في المثلث|تقريب وثني ورك وتدوير إنسي خفيف",
"Between iliopsoas laterally and adductor longus medially|Femoral vessels lie in front in the triangle|Adduction, hip flexion, slight medial rotation",
"فخذي غالبًا وقد يشارك سدادي إضافي","Mainly femoral, sometimes accessory obturator",
"ألمها يختلط بفتق فخذي أو التهاب ارتفاق عاني عند الرياضيين","Pain overlaps femoral hernia or athletic pubalgia",
"لا تحفظها سدادية لمجرد موقعها الإنسي","Do not label it obturator just for its medial position",
"pectineus","f")
T("5.4",5,"47","thigh-hip","المقربة الطويلة","Adductor longus",
"أبرز مقربة سطحية، وترها عند العانة علامة أربية، وتشكل حدًا إنسيًا للمثلث الفخذي.","Most prominent superficial adductor; its pubic tendon is a groin landmark and medial femoral triangle border.",
"من جسم العانة إلى الثلث الأوسط للخط الخشن، مثلثة الشكل|الشريان الفخذي العميق خلفها جزئيًا|تقريب وثني ورك مساعد",
"From pubic body to middle linea aspera, triangular|Profunda femoris partly behind it|Adduction and assisted hip flexion",
"فرع أمامي سداداي","Anterior obturator division",
"تمزق منشئها سبب كلاسيكي لألم أربية الرياضي","Origin tear is a classic athletic groin pain cause",
"وترها إنسي للحديبة العانية ويساعد تمييز الفتق","Its tendon lies medial to pubic tubercle aiding hernia distinction",
"adductor longus","f")
T("5.5",5,"47-48","thigh-hip","المقربة القصيرة","Adductor brevis",
"عضلة وسطى قصيرة بين فرعي العصب السدادي، من العانة إلى أعلى الخط الخشن.","Short middle-layer muscle between obturator nerve divisions, pubis to upper linea aspera.",
"خلف العانية والطويلة وأمام الكبيرة|فرع سدادي أمامي أمامها وخلفي خلفها — علامتها التشريحية|تقريب وثني ورك خفيف",
"Behind pectineus/longus, in front of magnus|Anterior obturator division in front, posterior behind — its landmark|Adduction and slight hip flexion",
"سدادي، غالبًا فرع أمامي/خلفي متغير","Obturator, division variable",
"نادرًا ما تصاب وحدها؛ ألمها ضمن شد مقربات عام","Rarely injured alone; pain within general adductor strain",
"موقعها بين فرعي العصب أهم امتحانيًا من حجمها","Position between nerve divisions matters more than its size",
"adductor brevis","f")
T("5.6",5,"48","thigh-hip","المقربة الكبيرة بجزأيها","Adductor magnus: two parts",
"أكبر مقربة وعضلة مزدوجة العصب: جزء عاني سداداي وجزء وركي ظنبوبي يبسط الورك كالهامسترنغ.","Largest adductor with dual supply: pubic obturator part and ischial tibial part extending hip like hamstrings.",
"من راموس العانة والإسك والحدبة إلى الخط الخشن وحديبة المقرب، وفتحة مقربة لمرور الأوعية الفخذية|الفتحة عند اتصال وترها بحديبة المقرب قرب نهاية قناة المقربات|تقريب قوي وبسط ورك بالجزء الوركي",
"From pubic/ischial rami and tuberosity to linea aspera/adductor tubercle; adductor hiatus transmits femoral vessels|Hiatus near adductor tubercle at end of adductor canal|Powerful adduction; ischial part extends hip",
"سدادي خلفي + ظنبوبي L4","Posterior obturator + tibial L4",
"فتحتها بوابة الشريان الفخذي ليصبح مأبضيًا خلف الركبة","Its hiatus is the gateway for femoral artery becoming popliteal",
"عضلة واحدة بعصبين ووظيفتين — لا تصنفها مقربة فقط","One muscle, two nerves/functions — not merely an adductor",
"adductor magnus","f")
T("5.7",5,"48","thigh-hip","السدادية الخارجية","Obturator externus",
"عضلة عميقة حول الثقبة السدادية من سطحها الخارجي إلى الحفرة المدورية، تدير الفخذ جانبيًا وتثبت الرأس.","Deep muscle around obturator foramen from its outer surface to trochanteric fossa; laterally rotates and stabilises head.",
"تحت العانية والمقربات، وترها خلف عنق الفخذ|أوعية منعطف إنسي قرب وترها تهدد تروية الرأس عند جراحة/كسر|تدوير جانبي وثبات ورك",
"Deep to pectineus/adductors; tendon behind femoral neck|Medial circumflex vessels near its tendon threaten head supply in surgery/fracture| Lateral rotation and hip stability",
"فرع خلفي سداداي","Posterior obturator division",
"شدها يقلد ألم أربية عميقًا عند الرياضيين","Strain mimics deep groin pain in athletes",
"خارجية المنشأ لكن وترها خلفي — لا تخلطها بالداخلية الحوضية","Externus by origin but posterior tendon — not the pelvic internus",
"obturator externus","b")
T("6.1",6,"49","thigh-hip","المثلث الفخذي: حدود وسقف","Femoral triangle: borders & roof",
"مساحة مثلثة أسفل الرباط الإربي: قاعدتها الرباط وقمتها لقاء الخياطية والمقربة الطويلة، وسقفها جلد ولفافة سطحية وعميقة.","Triangular space below inguinal ligament: base ligament, apex sartorius/adductor longus meeting, roof skin and fasciae.",
"جانبيًا خياطية، إنسيًا مقربة طويلة، قاعدة رباط إربي|وريد صافن وعقد سطحية وفروع جلدية في السقف|نافذة وصول للأوعية الفخذية ونبضها",
"Laterally sartorius, medially adductor longus, base inguinal ligament|Great saphenous vein, superficial nodes, cutaneous branches in roof|Access window to femoral vessels and pulse",
"فروع فخذية جلدية","Femoral cutaneous branches",
"نبض الشريان الفخذي يلمس منتصف الرباط الإربي تقريبًا","Femoral pulse is felt near mid-inguinal point",
"منتصف الرباط الإربي للشريان؛ منتصف ASIS-ارتفاق للوريد/فتق","Mid-inguinal point for artery; midpoint ASIS-symphysis for vein/hernia",
"sartorius;adductor longus;femoral artery","f")
T("6.2",6,"50","thigh-hip","المثلث الفخذي: أرضية وأخدود واتصالات","Femoral triangle: floor, groove & communications",
"الأرضية حرقفية قطنية جانبيًا وعانية ومقربة طويلة إنسيًا، والأخدود بينهما يستقبل الأوعية.","Floor is iliopsoas laterally, pectineus/adductor longus medially, with a groove between receiving vessels.",
"أخدود حرقفي عاني يفصل العضلتين ويوجه الحزمة الوعائية|يتصل أعلى ببطن/حوض خلف الرباط وأسفل بقناة المقربات|مسار آمن نسبيًا لقسطرة فخذية فوق رأس الفخذ",
"Ilipectineal groove separates muscles and guides neurovascular bundle|Communicates above with abdomen/pelvis behind ligament, below with adductor canal|Relatively safe femoral catheter path over femoral head",
"عصب فخذي جانبي خارج الغمد","Femoral nerve lateral, outside sheath",
"ضغط الشريان على رأس الفخذ يوقف نزف الطرف مؤقتًا","Compressing artery against femoral head temporarily controls limb bleeding",
"العصب خارج الغمد الفخذي رغم كونه في المثلث","Nerve lies outside femoral sheath despite being in triangle",
"iliacus;psoas major;pectineus","f")
T("6.3",6,"50-51","thigh-hip","محتويات المثلث الفخذي","Femoral triangle contents",
"من الجانب للإنس NAVY: عصب وشريان ووريد وقناة لمفية، مع فروع سطحية وعميقة وعقد.","Lateral to medial NAVY: Nerve, Artery, Vein, Y-fronts (canal/lymph), with superficial/deep branches and nodes.",
"عصب فخذي وفروعه، شريان ووريد فخذيان وفروعهما، عقد عميقة وقناة فخذية|الوريد إنسي الشريان أسفل الرباط ثم يصبح خلفه أسفل|ترتيب يحفظ موضع وخز وريدي إنسي النبض",
"Femoral nerve/branches, femoral artery/vein and branches, deep nodes, femoral canal|Vein medial to artery below ligament, then posterior lower down|Order guides venipuncture medial to pulse",
"عصب فخذي L2-4","Femoral nerve L2-4",
"وخز جانبي زائد يصيب العصب، وإنسي زائد يدخل القناة/الفتق","Too lateral puncture hits nerve; too medial enters canal/hernia",
"NAVY من الجانب للإنس، والعصب خارج الغمد","NAVY lateral-to-medial; nerve outside sheath",
"femoral artery;femoral vein","f")
T("6.4",6,"51","thigh-hip","الغمد الفخذي","Femoral sheath",
"امتداد قمعي من لفافة البطن حول الشريان والوريد والقناة، بثلاث حجرات، لا يشمل العصب.","Funnel of abdominal fascia around artery, vein and canal in three compartments, excluding nerve.",
"حجرة جانبية شريان، وسطى وريد، إنسية قناة فخذية، وحواجز بينها|طوله قصير أسفل الرباط وينتهي بالتحام جدرانه بالأوعية|يسمح بتمدد الوريد وعود الدم مع تغير ضغط البطن",
"Lateral artery, intermediate vein, medial canal compartments with septa|Short below ligament, ending by blending with vessels|Allows vein expansion and venous return with abdominal pressure changes",
"لا عصب داخل الغمد","No nerve inside sheath",
"فتق فخذي يدخل الحجرة الإنسية فيختنق لضيق حلقته","Femoral hernia enters medial compartment and strangulates at narrow ring",
"الغمد حول الأوعية لا حول العصب — نقطة تتكرر","Sheath surrounds vessels, not nerve — repeatedly tested",
"femoral artery;femoral vein","f")
T("6.5",6,"52","thigh-hip","القناة والحلقة الفخذيتان","Femoral canal & ring",
"القناة الإنسية في الغمد مساحة لمفية محتملة، حلقتها العلوية محدودة بالرباط الإربي والجوبي والعاني والوريد.","Medial sheath compartment is a potential lymph space; its ring is bounded by inguinal, lacunar, pectineal ligaments and vein.",
"فيها عقدة Cloquet ودهن ولمف، وطولها نحو سنتيمتر|الحلقة أضيق عند النساء نسبيًا وأوسع حوضيًا فالفتق أشيع عندهن|تمدد وريدي عند جهد/سعال",
"Contains Cloquet node, fat, lymph; about a centimetre long|Ring relatively wider pelvis in women, hernia commoner|Venous expansion on straining/coughing",
"لمف عميق للحوض","Deep lymph to pelvis",
"فتق فخذي أسفل الرباط وجانبي الحديبة العانية ومعرض للاختناق","Femoral hernia below ligament, lateral to pubic tubercle, prone to strangulation",
"الرباط الجوبي إنسي الحلقة؛ قطعه يحرر فتقًا مختنقًا لكن قرب أوعية شاذة","Lacunar ligament medial to ring; dividing it releases strangulated hernia near aberrant vessels",
"femoral vein","f")
T("7.1",7,"53","thigh-hip","قناة المقربات: موقع وجدران","Adductor canal: site & walls",
"قناة عضلية لفافية تحت الخياطية من قمة المثلث الفخذي إلى فتحة المقرب الكبير، جدرانها متسعة إنسية ومقربات وخياطية.","Musculofascial canal under sartorius from femoral triangle apex to adductor hiatus; walls vastus medialis, adductors, sartorius.",
"أمامي/سقف خياطية ولفافة، جانبي متسعة إنسية، خلفي مقربة طويلة وكبيرة|طولها ثلث الفخذ الأوسط تقريبًا|ممر محمي للأوعية من أمام الفخذ إلى خلف الركبة",
"Roof sartorius/fascia, lateral vastus medialis, posterior adductor longus/magnus|About middle third of thigh|Protected passage for vessels from front of thigh to behind knee",
"عصب صافن داخلها حسي","Saphenous nerve sensory within",
"حصار قناة المقربات يخدر الركبة مع حفظ قوة الرباعية غالبًا","Adductor canal block anaesthetises knee largely sparing quadriceps strength",
"ليست قناة عظمية؛ سقفها خياطية لذلك تسمى تحت خياطية","Not bony; roof is sartorius, hence subsartorial",
"sartorius;vastus medialis;adductor longus","f")
T("7.2",7,"54","thigh-hip","محتويات قناة المقربات","Adductor canal contents",
"شريان ووريد فخذيان وعصب صافن وعصب المتسعة الإنسية وشريان ركبي نازل، بترتيب يتغير نزولًا.","Femoral artery/vein, saphenous nerve, nerve to vastus medialis and descending genicular artery, relations changing downwards.",
"الشريان أمامي ثم جانبي للوريد، والصافن يعبر أمام الشريان من الجانب للإنس|عند الفتحة يخرج الصافن سطحيًا وتدخل الأوعية للمأبضية|نقل الدم وحس إنسي ساق وقدم",
"Artery anterior then lateral to vein; saphenous nerve crosses artery lateral-to-medial|At hiatus saphenous becomes superficial, vessels enter popliteal fossa|Blood conduction and medial leg/foot sensation",
"صافن من فخذي L3-4","Saphenous from femoral L3-4",
"جرح إنسي فخذي قد يصيب الصافن فيفقد حس إنسي الساق دون ضعف حركي","Medial thigh wound may injure saphenous: medial leg numbness, no weakness",
"العصب الفخذي نفسه لا يدخل القناة؛ فرعاه الصافن والمتسعة فقط","Femoral nerve itself does not enter canal; only saphenous/vastus branches",
"femoral artery;femoral vein;sartorius","f")
T("8.1",8,"55","thigh-hip","خلف الفخذ وذات الرأسين الفخذية","Back of thigh & biceps femoris",
"الهامسترنغ تعبر الورك والركبة فتبسط الأول وتثني الثاني، وذات الرأسين جانبية برأسين مختلفي العصب.","Hamstrings cross hip/knee extending one and flexing other; biceps is lateral with two heads of different supply.",
"رأس طويل من حدبة إسكية وقصير من خط خشن، وتر مشترك لرأس الشظية|العصب الشظوي المشترك على حدها الإنسي في الحفرة المأبضية|بسط ورك وثني ركبة وتدوير جانبي للساق مثنية",
"Long head ischial tuberosity, short head linea aspera, common tendon to fibular head|Common fibular nerve on its medial border in popliteal fossa|Hip extension, knee flexion, lateral leg rotation when flexed",
"طويل ظنبوبي، قصير شظوي مشترك","Long tibial, short common fibular",
"شد الهامسترنغ عند عدائين بسبب عملها اللامركزي آخر التأرجح","Hamstring strain in sprinters from eccentric work in late swing",
"الرأس القصير لا يعبر الورك ولا يبسطه","Short head does not cross or extend hip",
"long head of biceps femoris;short head of biceps femoris","b")
T("8.2",8,"56","thigh-hip","نصف الوترية ونصف الغشائية","Semitendinosus & semimembranosus",
"عضلتان إنسيتان خلفيتان: وترية سطحية طويلة الوتر، وغشائية عميقة واسعة الغشاء ترتكز خلف لقمة الظنبوب الإنسية.","Two posteromedial muscles: superficial semitendinosus with long tendon, deep semimembranosus with broad membrane to posterior medial tibia.",
"من حدبة إسكية، وترية إلى pes anserinus وغشائية إلى لقمة إنسية ومحفظة ركبة|تشكلان حدًا إنسيًا للحفرة المأبضية وجراب بينهما وبين الساقية|بسط ورك وثني ركبة وتدوير إنسي للساق",
"From ischial tuberosity; tendinosus to pes anserinus, membranosus to medial condyle/knee capsule|Form medial popliteal border; bursa between them and gastrocnemius|Hip extension, knee flexion, medial leg rotation",
"قسم ظنبوبي من وركي","Tibial division of sciatic",
"كيس بيكر يبرز بين وتريهما والساقية الإنسية خلف الركبة","Baker cyst protrudes between their tendons and medial gastrocnemius",
"نصف الغشائية أعمق وأعرض؛ نصف الوترية سطحية وترية","Membranosus deeper/broader; tendinosus superficial/tendinous",
"semitendinosus;semimembranosus","b")

# ---- Unit 3: knee & leg (chapters 9-10) ----
T("9.1",9,"57","knee-leg","الحفرة المأبضية: حدود وسقف وأرضية ومحتويات","Popliteal fossa: borders, roof, floor, contents",
"مساحة معينية خلف الركبة بين هامسترنغ أعلى ورأسي ساقية أسفل، سقفها لفافة وأرضيتها فخذ ومحفظة ونعلية/مأبضية.","Diamond space behind knee between hamstrings above and gastrocnemius heads below; roof fascia, floor femur/capsule/popliteus.",
"علوي جانبي ذات رأسين، علوي إنسي نصفا، سفلي رأسا ساقية ونعلية|وريد صافن صغير وعصب جلدي ساقي في السقف؛ شريان أعمق ثم وريد ثم عصب ظنبوبي|ممر أوعية وأعصاب من فخذ لساق",
"Superolateral biceps, superomedial semimembranosus/tendinosus, inferior gastrocnemius/plantaris|Small saphenous vein and sural nerve in roof; artery deepest, then vein, then tibial nerve|Neurovascular passage thigh to leg",
"ظنبوبي وشظوي مشترك","Tibial and common fibular",
"نبض مأبضي عميق يلمس بثني الركبة قليلًا وضغط عميق","Deep popliteal pulse felt with knee slightly flexed, deep pressure",
"ترتيب العمق: شريان أعمق من وريد أعمق من عصب","Depth order: artery deepest, then vein, then nerve",
"popliteal artery;popliteal vein;semimembranosus;long head of biceps femoris","b")
T("9.2",9,"58","knee-leg","تعليق على محتويات المأبضية","Popliteal contents in detail",
"العصب الوركي ينقسم أعلى الحفرة لظنبوبي يكمل وسطها وشظوي مشترك يتبع ذات الرأسين لعنق الشظية.","Sciatic divides above fossa into tibial continuing centrally and common fibular following biceps to fibular neck.",
"شريان مأبضي بفروع ركبية وعضلية، وريد يستقبل صافنًا صغيرًا، عقد لمفية عميقة|الشظوي المشترك سطحي جانبيًا حول عنق الشظية|تغذية ركبة وساق وحس/حركة قدم",
"Popliteal artery genicular/muscular branches, vein receiving small saphenous, deep nodes|Common fibular superficial laterally around fibular neck|Knee/leg supply and foot movement/sensation",
"ظنبوبي L4-S3 وشظوي L4-S2","Tibial L4-S3, common fibular L4-S2",
"خلع ركبة قد يمزق الشريان المأبضي المثبت أعلى وأسفل الحفرة","Knee dislocation can tear popliteal artery tethered above/below fossa",
"الشظوي المشترك لا يمر وسط الحفرة بل على حدها الجانبي","Common fibular runs along lateral border, not centre",
"popliteal artery;popliteal vein;small saphenous vein","b")
T("10.1",10,"59","knee-leg","لفافة الساق وحجراتها الثلاث","Fascia cruris & three leg compartments",
"لفافة ساق قوية وحواجز وغشاء بين عظمي تقسم الساق أمامية وجانبية وخلفية سطحية/عميقة لكل عصب وشريان.","Strong fascia cruris, septa and interosseous membrane divide leg into anterior, lateral, posterior superficial/deep compartments with own nerve/artery.",
"أمامية باسطات، جانبية شظويتان، خلفية مثنيات بطبقتين|الظنبوب تحت جلد إنسيًا فلا حجرة عضلية فوقه|تنظيم حركة كاحل وأصابع وخطر ضغط حجري",
"Anterior extensors, lateral fibularis, posterior flexors in two layers|Tibia subcutaneous medially, no muscle compartment over it|Ankle/toe movement organisation and compartment pressure risk",
"شظوي عميق أمامي، سطحي جانبي، ظنبوبي خلفي","Deep fibular anterior, superficial lateral, tibial posterior",
"متلازمة حجرة حادة: ألم شديد عند شد سلبي ونبض قد يبقى — لا تنتظر غيابه","Acute compartment syndrome: severe pain on passive stretch; pulse may persist — do not wait for loss",
"الخلفية حجرة واحدة وظيفيًا بطبقتين يفصلهما حاجز مستعرض","Posterior is one functional compartment, two layers split by transverse septum",
"tibia;fibula;interosseous membrane of leg","f")
T("10.2",10,"59-60","knee-leg","الحجرة الأمامية والظنبوبية الأمامية","Anterior compartment & tibialis anterior",
"باسطات الكاحل والأصابع أمام الغشاء بين العظمي، وأقواها الظنبوبية الأمامية رافعة القدم ومقلبتها للداخل.","Ankle/toe extensors before interosseous membrane; tibialis anterior is strongest dorsiflexor/invertor.",
"من لقمة وسطح ظنبوب جانبي وغشاء إلى إسفيني إنسي وقاعدة مشط أول|وترها أبرز أوتار مقدمة الكاحل إنسيًا|ثني ظهري وقلب داخلي وتحكم بنزول القدم بعد ضرب الكعب",
"From lateral tibial condyle/surface/membrane to medial cuneiform/first metatarsal base|Its tendon is most medial prominent tendon at front of ankle|Dorsiflexion, inversion, controlling foot lowering after heel strike",
"شظوي عميق؛ شريان ظنبوبي أمامي","Deep fibular; anterior tibial artery",
"ضعفها يسبب صفع قدم عند المشي وسقوط أصابع","Weakness causes foot slap and toe drag in gait",
"ترفع القدم وتقلبها داخلًا معًا؛ الشظوية الثالثة ترفع وتقلب خارجًا","Dorsiflexes and inverts; fibularis tertius dorsiflexes and everts",
"tibialis anterior","f")
T("10.3",10,"60-61","knee-leg","باسطتا الإبهام والأصابع الطويلتان","Extensor hallucis & digitorum longus",
"باسطة إبهام بين الظنبوبية الأمامية وباسطة أصابع، وباسطة أصابع تتفرع لأربعة أوتار للأصابع الجانبية.","Extensor hallucis lies between tibialis anterior and extensor digitorum, which splits into four tendons for lateral toes.",
"من شظية وغشاء؛ وتر إبهام لسلامية بعيدة وأوتار أصابع لامتدادات باسطة|شريان وعصب أماميان على الغشاء بين العضلات|بسط أصابع ومساعدة ثني ظهري",
"From fibula/membrane; hallucis tendon to distal phalanx, digitorum tendons to extensor expansions|Anterior vessels/nerve on membrane between muscles|Toe extension and assisted dorsiflexion",
"شظوي عميق","Deep fibular",
"فحص باسطة الإبهام يختبر جذر L5 والعصب الشظوي العميق","Extensor hallucis tests L5 root and deep fibular nerve",
"باسطة الإبهام علامة نبض ظهري القدم: الشريان جانبي وترها","Dorsalis pedis pulse is lateral to extensor hallucis tendon",
"extensor hallucis longus;extensor digitorum longus","f")
T("10.4",10,"62","knee-leg","الشظوية الثالثة","Fibularis (peroneus) tertius",
"جزء سفلي من باسطة الأصابع غالبًا، ترتكز على قاعدة مشط خامس فترفع القدم وتقلبها خارجًا.","Often lower part of extensor digitorum, inserting fifth metatarsal base to dorsiflex and evert foot.",
"من أسفل الشظية وغشاء إلى ظهر قاعدة الخامس|تمر تحت الرباط الباسط السفلي مع باسطة الأصابع|ثني ظهري وقلب خارجي وتوازن مشي",
"From distal fibula/membrane to dorsum fifth base|Under inferior extensor retinaculum with extensor digitorum|Dorsiflexion, eversion, gait balance",
"شظوي عميق لا سطحي","Deep, not superficial, fibular",
"غيابها خلقيًا شائع ولا يسبب عجزًا مهمًا","Congenital absence is common without major deficit",
"اسمها شظوية لكن عصبها عميق وحجرتها أمامية","Named fibularis but deep nerve and anterior compartment",
"fibularis tertius","f")
T("10.5",10,"62-64","knee-leg","الحجرة الجانبية: الشظويتان الطويلة والقصيرة","Lateral compartment: fibularis longus & brevis",
"عضلتا قلب خارجي وثني أخمصي ضعيف، طويلة تعبر باطن القدم لقاعدة المشط الأول وقصيرة لقاعدة الخامس.","Evertors and weak plantarflexors; longus crosses sole to first metatarsal base, brevis to fifth base.",
"طويلة من رأس وجسم شظية علوي، قصيرة من أسفل جسمها، وتراهما خلف كعب جانبي|العصب الشظوي المشترك يخترق الطويلة عند عنق الشظية وينقسم|قلب خارجي ودعم قوس عرضي بالطويلة",
"Longus from fibular head/upper shaft, brevis lower shaft; tendons behind lateral malleolus|Common fibular nerve pierces longus at fibular neck and divides|Eversion; longus supports transverse arch",
"شظوي سطحي؛ دم شظوي وظنبوبي أمامي","Superficial fibular; fibular/anterior tibial supply",
"ضعفهما يزيد التواء كاحل انقلابي متكرر","Weakness worsens recurrent inversion ankle sprains",
"الطويلة ترتكز إنسي القدم رغم بدئها جانبيًا — تعبر الباطن كله","Longus inserts medial foot despite lateral start — crosses whole sole",
"fibularis longus;fibularis brevis","l")
T("10.6",10,"64-66","knee-leg","الخلفية السطحية: الساقية والنعلية الصغيرة","Superficial posterior: gastrocnemius & plantaris",
"الساقية برأسين تعبر الركبة والكاحل فهي عضلة دفع سريع، والنعلية الصغيرة وترية طويلة بقربها.","Two-headed gastrocnemius crosses knee/ankle for rapid push-off; plantaris is a small long-tendoned neighbour.",
"رأسا ساقية من لقمتي فخذ، نعلية من خط فوق لقمي جانبي، وتر مشترك لعقبي|عصب ظنبوبي ووريد صافن صغير بين الرأسين سطحيًا|ثني أخمصي قوي وثني ركبة ضعيف",
"Gastrocnemius heads from femoral condyles, plantaris from lateral supracondylar line, common calcaneal tendon|Tibial nerve and small saphenous vein superficially between heads|Powerful plantarflexion, weak knee flexion",
"ظنبوبي S1-2","Tibial S1-2",
"تمزق رأس إنسي (tennis leg) ألم مفاجئ بطة عند دفع","Medial head tear (tennis leg): sudden calf pain on push-off",
"الساقية تضعف بثني الركبة لأنها تعبرها؛ النعلية لا","Gastrocnemius weakens with knee flexed as it crosses it; soleus does not",
"medial head of gastrocnemius;lateral head of gastrocnemius;plantaris","b")
T("10.7",10,"66","knee-leg","النعلية والوتر العقبي","Soleus & tendo calcaneus",
"النعلية عضلة وقوف واسعة تحت الساقية، ووترها معها أسمك أوتار الجسم لحدبة العقبي.","Soleus is a broad postural muscle under gastrocnemius; combined calcaneal tendon is body's thickest to calcaneal tuberosity.",
"من خط نعلي ورأس شظية وحد إنسي ظنبوب، ألياف ريشية لوتر عقبي|جيوب وريدية داخلها تضخ الدم عند انقباضها (مضخة بطة)|ثني أخمصي مستمر للوقوف والمشي وعود وريدي",
"From soleal line, fibular head, medial tibial border; pennate fibres to calcaneal tendon|Venous sinuses within pump blood on contraction (calf pump)|Sustained plantarflexion for standing/walking and venous return",
"ظنبوبي S1-2","Tibial S1-2",
"تمزق الوتر العقبي: فجوة محسوسة وضعف وقوف على أصابع واختبار ضغط بطة إيجابي","Achilles rupture: palpable gap, weak toe stand, positive calf squeeze test",
"منعكس الكاحل S1 يختبر النعلية/الساقية والعصب الظنبوبي","Ankle jerk S1 tests soleus/gastrocnemius and tibial nerve",
"soleus;calcaneal tendon","b")
T("10.8",10,"67","knee-leg","الخلفية العميقة: المأبضية","Deep posterior: popliteus",
"عضلة مثلثة خلف الركبة تفتح قفلها بتدوير فخذ جانبيًا أو ساق إنسيًا حسب ثبات القدم.","Triangular muscle behind knee unlocking it by rotating femur laterally or tibia medially depending on foot fixation.",
"من لقمة فخذ جانبية داخل محفظة إلى خلف ظنبوب فوق خط نعلي|وترها داخل مفصل الركبة جزئيًا ويفصل هلالًا جانبيًا عن رباط جانبي|بدء ثني ركبة من بسط مقفل وثبات خلفي جانبي",
"From lateral femoral condyle intracapsularly to posterior tibia above soleal line|Tendon partly intracapsular, separates lateral meniscus from lateral collateral ligament|Initiates knee flexion from locked extension; posterolateral stability",
"ظنبوبي L4-S1","Tibial L4-S1",
"إصابتها ضمن ركن خلفي جانبي تسبب عدم ثبات دوراني","Injury in posterolateral corner causes rotational instability",
"هي مفتاح فتح القفل لا عضلة ثني رئيسة","It unlocks knee, not a main flexor",
"popliteus","b")
T("10.9",10,"67-68","knee-leg","الظنبوبية الخلفية","Tibialis posterior",
"أعمق عضلات الساق وداعمة القوس الطولي الإنسي الرئيسة، وترها خلف كعب إنسي لحدبة زورقي.","Deepest leg muscle and main medial longitudinal arch supporter; tendon behind medial malleolus to navicular tuberosity.",
"من غشاء وظنبوب وشظية خلفيين إلى زورقي وإسفينيات وقواعد مشط|أقرب وتر خلف كعب إنسي وأمام أوعية وعصب|قلب داخلي وثني أخمصي ورفع قوس",
"From membrane/posterior tibia/fibula to navicular, cuneiforms, metatarsal bases|Closest tendon behind medial malleolus, before vessels/nerve|Inversion, plantarflexion, arch elevation",
"ظنبوبي L4-5","Tibial L4-5",
"قصورها سبب رئيس لقدم مسطحة مكتسبة عند بالغين","Insufficiency is a leading cause of acquired adult flat foot",
"اختبار رفع كعب أحادي يكشف قصورها بانقلاب كعب للداخل","Single heel raise tests it: heel should invert",
"tibialis posterior","b")
T("10.10",10,"68","knee-leg","مثنية الإبهام الطويلة","Flexor hallucis longus",
"عضلة شظوية خلفية قوية تثني إبهام القدم وتدفع الجسم آخر الوقوف، وترها في أخدود كعبية وعقبي.","Strong posterior fibular muscle flexing big toe and propelling at late stance; tendon grooves talus/calcaneus.",
"من أسفل شظية وغشاء إلى سلامية إبهام بعيدة، تعبر فوق وتر مثنية أصابع في الباطن (عقدة Henry)|أخدودها بين حديبتي كعبية خلفيتين|ثني إبهام وثني أخمصي ودفع",
"From distal fibula/membrane to distal hallux; crosses flexor digitorum tendon in sole (knot of Henry)|Groove between posterior talar tubercles|Hallux flexion, plantarflexion, propulsion",
"ظنبوبي S2-3","Tibial S2-3",
"التهاب وترها عند راقصين يسبب ألم خلف كاحل إنسي عند ثني إبهام","Tendinitis in dancers causes posteromedial ankle pain on hallux flexion",
"رغم اسمها إبهام، منشؤها شظوي جانبي وترها إنسي كاحل","Despite hallux name, fibular origin and medial ankle tendon",
"flexor hallucis longus","b")
T("10.11",10,"68","knee-leg","مثنية الأصابع الطويلة","Flexor digitorum longus",
"مثنية الأصابع الجانبية الأربع من خلف الظنبوب، تتفرع أوتارها في باطن القدم وترتبط بمربعة أخمصية.","Flexor of lateral four toes from posterior tibia, tendons splitting in sole and linked to quadratus plantae.",
"من خط نعلي وسطح ظنبوب خلفي إلى سلاميات بعيدة 2-5|تعبر خلف كعب إنسي بين ظنبوبية خلفية وأوعية|ثني أصابع وقبض أرض وتوازن",
"From soleal line/posterior tibia to distal phalanges 2-5|Behind medial malleolus between tibialis posterior and vessels|Toe flexion, ground grip, balance",
"ظنبوبي S2-3","Tibial S2-3",
"ضعفها يقلل قبض الأصابع ويزيد تشوه مخلبي مع اختلال عضلات داخلية","Weakness reduces toe grip and worsens clawing with intrinsic imbalance",
"ترتيب خلف كعب إنسي: ظنبوبية خلفية، مثنية أصابع، أوعية/عصب، مثنية إبهام","Behind medial malleolus: tibialis posterior, flexor digitorum, vessels/nerve, flexor hallucis",
"flexor digitorum longus","b")

# ---- Unit 4: ankle & foot (chapters 11-12) ----
T("11.1",11,"69","ankle-foot","الرباطان الباسطان للكاحل","Extensor retinacula of ankle",
"شريطان لفافييان يمسكان أوتار الباسطات على مقدمة الكاحل ويمنعان تقوسها عند ثني ظهري.","Two fascial bands holding extensor tendons at front of ankle, preventing bowstringing in dorsiflexion.",
"علوي بين ظنبوب وشظية، سفلي Y الشكل من عقبي إلى كعب إنسي/لفافة أخمصية|تحتهما من إنس لجانب: ظنبوبية أمامية، باسطة إبهام، أوعية/عصب عميق، باسطة أصابع، شظوية ثالثة|توجيه أوتار وحماية أوعية/عصب",
"Superior tibia-fibula; inferior Y-shaped calcaneus to medial malleolus/plantar fascia|Beneath medial-to-lateral: tibialis anterior, extensor hallucis, vessels/deep nerve, extensor digitorum, fibularis tertius|Tendon guidance and neurovascular protection",
"شظوي عميق وشريان ظنبوبي أمامي يصبح ظهري قدم","Deep fibular; anterior tibial becomes dorsalis pedis",
"ضغط حذاء/رباط سفلي قد يضغط عصبًا شظويًا عميقًا فيسبب ألم ظهر قدم","Tight shoe/inferior retinaculum can compress deep fibular nerve causing dorsal foot pain",
"ترتيب الأوتار إنسي-جانبي يحفظ موضع الشريان بين باسطتي إبهام وأصابع","Medial-lateral tendon order locates artery between hallucis/digitorum extensors",
"~tibialis anterior;~extensor hallucis longus","f")
T("11.2",11,"70","ankle-foot","الرباطان الشظويان","Fibular (peroneal) retinacula",
"شريطان خلف كعب جانبي يثبتان وتري الشظويتين في أخدودهما ويمنعان خلعهما أمامًا.","Two bands behind lateral malleolus fixing fibular tendons in their groove, preventing anterior dislocation.",
"علوي من كعب جانبي لعقبي، سفلي من عقبي لعقبي حول حديبة شظوية|الطويلة سطحية/علوية والقصيرة عميقة عند الكعب ثم يتبادلان نسبيًا|توجيه قلب خارجي وحماية وترين",
"Superior lateral malleolus-calcaneus; inferior calcaneus-calcaneus around fibular trochlea|Longus superficial/above, brevis deep at malleolus then relations shift|Eversion guidance and tendon protection",
"شظوي سطحي قريب سطحيًا","Superficial fibular nearby superficially",
"تمزق علوي يخلع أوتار شظوية فوق كعب جانبي عند قلب خارجي","Superior tear dislocates fibular tendons over lateral malleolus on eversion",
"القصيرة أقرب للعظم عند الكعب، الطويلة خارجها","Brevis hugs bone at malleolus, longus outside it",
"~fibularis longus;~fibularis brevis","l")
T("11.3",11,"70","ankle-foot","الرباط المثني ونفق الرسغ القدمي","Flexor retinaculum & tarsal tunnel",
"شريط من كعب إنسي لعقبي يصنع نفقًا لأوتار مثنية وأوعية وعصب ظنبوبي خلف الكعب الإنسي.","Band medial malleolus to calcaneus forming tunnel for flexor tendons, vessels and tibial nerve behind medial malleolus.",
"حجرات ليفية منفصلة لكل وتر وحزمة وعائية عصبية|ترتيب: ظنبوبية خلفية، مثنية أصابع، شريان/وريد/عصب، مثنية إبهام|حماية وتوجيه لباطن القدم",
"Separate fibrous compartments for tendons and neurovascular bundle|Order: tibialis posterior, flexor digitorum, artery/vein/nerve, flexor hallucis|Protection/guidance into sole",
"عصب ظنبوبي ينقسم داخله/أسفله لأخمصيين","Tibial nerve divides in/below it into plantar nerves",
"متلازمة نفق رسغ قدمي: حرقان باطن قدم وعلامة تينل خلف كعب إنسي","Tarsal tunnel syndrome: sole burning, Tinel behind medial malleolus",
"هو نظير رباط مثني رسغ اليد وظيفيًا لا تشريحيًا متماثلًا","Functional analogue of wrist flexor retinaculum, not identical",
"~tibialis posterior;~flexor digitorum longus","m")
T("11.4",11,"70","ankle-foot","الأغماد الزليلية لأوتار الكاحل","Synovial sheaths of ankle tendons",
"أغماد زليلية حول أوتار الكاحل تقلل احتكاكها تحت الأربطة الحاجزة وتمتد بدرجات مختلفة للقدم.","Synovial sheaths around ankle tendons reduce friction under retinacula, extending variably into foot.",
"أغماد باسطة منفصلة غالبًا، شظويتان بغمد مشترك ثم منفصل، مثنيات أغماد منفصلة|غمد مثنية إبهام قد يتصل بمفصل كاحل أحيانًا|انزلاق وتري وتغذية وترية",
"Extensor sheaths mostly separate; fibularis common then separate; flexor sheaths separate|Flexor hallucis sheath may communicate with ankle joint|Tendon gliding and nutrition",
"أوعية صغيرة من شرايين مجاورة","Small vessels from neighbouring arteries",
"التهاب غمد وتري يسبب ألمًا وتورمًا على مسار الوتر وصريرًا","Tenosynovitis causes pain/swelling along tendon and crepitus",
"عدوى غمد قد تنتشر لمفصل متصل، خاصة مثنية إبهام وكاحل","Sheath infection can spread to communicating joint, especially flexor hallucis/ankle",
"~flexor hallucis longus;~fibularis longus","m")
T("12.1",12,"71","ankle-foot","وظائف القدم وظهرها","Foot functions & dorsum",
"القدم منصة مرنة ورافعة صلبة بالتناوب، وظهرها أوتار باسطة وشريان ظهري وأعصاب جلدية وعضلة باسطة أصابع قصيرة.","Foot alternates flexible platform and rigid lever; dorsum has extensor tendons, dorsalis pedis, cutaneous nerves, extensor digitorum brevis.",
"باسطة أصابع قصيرة من عقبي لأصابع 1-4 غالبًا، أوتار طويلة سطحية، وريد قوس ظهري|شريان ظهري جانبي باسطة إبهام؛ عصب شظوي عميق لفراغ أول بين أصابع|رفع أصابع وإحساس ظهر ونبض قدم",
"Extensor digitorum brevis calcaneus to toes 1-4 usually, long tendons superficial, dorsal venous arch|Dorsalis pedis lateral to extensor hallucis; deep fibular to first web space|Toe lift, dorsal sensation, foot pulse",
"شظوي عميق لباسطة قصيرة، سطحي لأغلب جلد ظهر","Deep fibular to brevis, superficial to most dorsal skin",
"غياب نبض ظهري وحده لا يثبت إقفارًا لاختلاف تشريحي؛ قارن بظنبوبي خلفي","Absent dorsalis pedis alone does not prove ischaemia (variant); compare posterior tibial",
"فراغ أول بين إصبعين شظوي عميق؛ بقية ظهر سطحي غالبًا","First web deep fibular; rest of dorsum mainly superficial",
"extensor digitorum longus;extensor hallucis brevis;dorsalis pedis artery","t")
T("12.2",12,"71-72","ankle-foot","اللفافة الأخمصية ووظائفها","Plantar aponeurosis & functions",
"مثلث ليفي سميك من حدبة عقبي لقواعد أصابع، يشد القوس الطولي كوتر قوس ويحمي باطن القدم.","Thick fibrous triangle calcaneal tuberosity to toe bases, tensioning longitudinal arch like a bowstring and protecting sole.",
"جزء مركزي قوي وإنسي/جانبي أرق، حواجز لعضلات باطن|يلتف حول رؤوس مشط عند بسط أصابع فيرفع القوس (windlass)|دعم قوس وامتصاص صدمة وحماية أوعية/أعصاب",
"Strong central part, thinner medial/lateral, septa to intrinsic muscles|Winds around metatarsal heads on toe extension raising arch (windlass)|Arch support, shock absorption, neurovascular protection",
"فروع أخمصية صغيرة","Small plantar branches",
"التهاب لفافة أخمصية: ألم كعب إنسي أول خطوات صباحًا","Plantar fasciitis: medial heel pain with first morning steps",
"ليست عضلة؛ شدها سلبي ببسط الأصابع","Not muscle; tensioned passively by toe extension",
"~calcaneus","b")
T("12.3",12,"72","ankle-foot","الطبقة الأولى لباطن القدم","First plantar layer",
"ثلاث عضلات سطحية تحت اللفافة: مبعدة إبهام ومثنية أصابع قصيرة ومبعدة إصبع صغير.","Three superficial muscles under aponeurosis: abductor hallucis, flexor digitorum brevis, abductor digiti minimi.",
"من عقبي ولفافة إلى إبهام وأصابع وسطى وإصبع صغير بترتيب إنسي-جانبي|أوعية وأعصاب أخمصية عميقة نسبيًا فوقها/بينها|ثني أصابع ودعم قوس طولي",
"Calcaneus/aponeurosis to hallux, middle toes, little toe medial-to-lateral|Plantar vessels/nerves relatively deep to/between them|Toe flexion and longitudinal arch support",
"مبعدة إبهام ومثنية قصيرة أخمصي إنسي، مبعدة صغير جانبي","Abductor hallucis/flexor brevis medial plantar, abductor minimi lateral plantar",
"ضمورها يبرز رؤوس مشط ويؤلم مقدمة قدم","Atrophy exposes metatarsal heads causing forefoot pain",
"مثنية أصابع قصيرة تنشق أوتارها لتمر مثنية طويلة خلالها","Flexor digitorum brevis tendons split for longus to pass through",
"abductor hallucis;flexor digitorum brevis;abductor digiti minimi of foot","b")
T("12.4",12,"73","ankle-foot","الطبقة الثانية لباطن القدم","Second plantar layer",
"أوتار مثنيتين طويلتين ومربعة أخمصية وأربع دوديات تصحح اتجاه شد مثنية الأصابع.","Long flexor tendons, quadratus plantae and four lumbricals correcting flexor digitorum pull direction.",
"مربعة من عقبي لوتر مثنية أصابع، دوديات من أوتارها لامتدادات باسطة|عقدة هنري تقاطع مثنيتي إبهام وأصابع|ثني مفاصل مشطية سلامية وبسط بين سلامية",
"Quadratus calcaneus to flexor digitorum tendon; lumbricals from its tendons to extensor expansions|Knot of Henry: flexor hallucis/digitorum crossing|Flex metatarsophalangeal, extend interphalangeal joints",
"مربعة ودوديات جانبية أخمصي جانبي، إنسية إنسي","Quadratus/lateral lumbricals lateral plantar, medial lumbrical medial plantar",
"اختلال دوديات وبين عظمية يسبب أصابع مخلبية","Lumbrical/interosseous imbalance causes claw toes",
"مربعة أخمصية هي مثنية إضافية (flexor accessorius) تصحح ميل الوتر إنسيًا","Quadratus (flexor accessorius) corrects medial tendon pull",
"flexor accessorius;first lumbrical of foot;second lumbrical of foot;third lumbrical of foot;fourth lumbrical of foot","b")
T("12.5",12,"74","ankle-foot","الطبقة الثالثة لباطن القدم","Third plantar layer",
"مثنية إبهام قصيرة ومثنية إصبع صغير قصيرة ومقربة إبهام برأسين حول مشط أول.","Flexor hallucis brevis, flexor digiti minimi brevis and two-headed adductor hallucis around first metatarsal.",
"مثنية إبهام برأسين وسمسميتين، مقربة رأس مائل وعرضي، مثنية صغير جانبية|قوس أخمصي شرياني وعصب جانبي عميق فوق/بين مقربة|ثني إبهام وصغير وتقريب إبهام ودعم قوس عرضي",
"Flexor hallucis two heads/sesamoids, adductor oblique/transverse heads, flexor minimi lateral|Plantar arch and deep lateral nerve above/between adductor|Hallux/little toe flexion, hallux adduction, transverse arch support",
"مثنية إبهام أخمصي إنسي، مقربة ومثنية صغير جانبي","Flexor hallucis medial plantar; adductor/flexor minimi lateral plantar",
"التهاب سمسميتي إبهام يسبب ألمًا تحت مشط أول عند دفع","Sesamoiditis causes pain under first metatarsal at push-off",
"مقربة إبهام جانبية العصب رغم عملها على إبهام إنسي","Adductor hallucis is lateral plantar despite acting on medial hallux",
"medial head of flexor hallucis brevis;lateral head of flexor hallucis brevis;oblique head of adductor hallucis;transverse head of adductor hallucis;flexor digiti minimi brevis of foot","b")
T("12.6",12,"75","ankle-foot","الطبقة الرابعة لباطن القدم","Fourth plantar layer",
"بين عظمية ظهرية وأخمصية وأوتار شظوية طويلة وظنبوبية خلفية أعمق طبقة قرب عظام مشط.","Dorsal/plantar interossei plus fibularis longus and tibialis posterior tendons, deepest layer near metatarsals.",
"ظهرية أربع تبعد عن إصبع ثان، أخمصية ثلاث تقرب إليه، وتران يعبران باطنًا مائلًا|محور إبعاد/تقريب أصابع هو الإصبع الثاني لا الثالث|تحكم دقيق أصابع ودعم أقواس",
"Four dorsal abduct from second toe, three plantar adduct to it; two tendons cross sole obliquely|Toe abduction/adduction axis is second toe, not third|Fine toe control and arch support",
"أخمصي جانبي فرع عميق غالبًا","Mainly deep branch lateral plantar",
"ضمور بين عظمية علامة اعتلال عصبي محيطي متقدم","Interosseous wasting signals advanced peripheral neuropathy",
"DAB وPAD: ظهرية تبعد، أخمصية تقرب — حول إصبع ثان","DAB/PAD: dorsal abduct, plantar adduct — around second toe",
"first plantar interosseous of foot;second plantar interosseous of foot;third plantar interosseous of foot;fibularis longus;tibialis posterior","b")

# ---- Unit 5: vessels & lymph (chapters 13-15) ----
T("13.1",13,"76-77","vessels-lymph","الشريان الفخذي: مسار وعلاقات وتشريح سطحي","Femoral artery: course, relations, surface anatomy",
"استمرار الحرقفي الخارجي خلف رباط إربي إلى فتحة مقرب كبير، سطحي أعلى وعميق أسفل تحت خياطية.","Continuation of external iliac behind inguinal ligament to adductor hiatus, superficial above and deep below sartorius.",
"في مثلث ثم قناة مقربات؛ وريد إنسي ثم خلفي، عصب جانبي خارج غمد|خط سطحي من منتصف رباط إربي لحديبة مقرب|إمداد طرف سفلي كله تقريبًا ونبض/قسطرة",
"Triangle then adductor canal; vein medial then posterior, nerve lateral outside sheath|Surface line mid-inguinal point to adductor tubercle|Supplies almost whole lower limb; pulse/catheter access",
"فروع جلدية وعضلية","Cutaneous/muscular branches",
"انسداده الحاد: ألم وشحوب وبرودة وغياب نبض وتنميل وضعف (6Ps)","Acute occlusion: pain, pallor, perishing cold, pulselessness, paraesthesia, paralysis",
"يبدأ خلف رباط إربي لا عند حديبة عانية","Begins behind inguinal ligament, not at pubic tubercle",
"femoral artery","f")
T("13.2",13,"77","vessels-lymph","فروع الشريان الفخذي","Femoral artery branches",
"فروع سطحية صغيرة لجلد وبطن وعجان، وعميقة أهمها فخذي عميق وركبي نازل.","Small superficial branches to skin/abdomen/perineum; deep branches chiefly profunda femoris and descending genicular.",
"سطحية: حرقفي منعطف سطحي، شرسوفي سطحي، فرجي خارجي سطحي/عميق؛ عميقة: عميق وركبي نازل وعضلية|فروع سطحية تعبر رباطًا إربيًا أو فتحة صافنية|تغذية جلد أربية وفخذ وركبة",
"Superficial: superficial circumflex iliac, superficial epigastric, external pudendal; deep: profunda, descending genicular, muscular|Superficial branches cross inguinal ligament/saphenous opening|Groin skin, thigh and knee supply",
"تفاغرات مع حرقفي داخلي وخارجي","Anastomoses with internal/external iliac",
"إصابة فرجي خارجي أثناء ربط صافن قد تنزف أو تؤلم عجانًا","External pudendal injury in saphenous ligation can bleed/cause perineal pain",
"الفخذي العميق فرع خلفي جانبي لا استمرار مباشر للسطحي","Profunda is posterolateral branch, not direct continuation of superficial trunk",
"femoral artery;descending genicular artery","f")
T("13.3",13,"78-79","vessels-lymph","الفخذي العميق وفروعه","Profunda femoris & branches",
"شريان الفخذ العضلي الرئيس: منعطفان إنسي وجانبي ومثقبات تخترق مقربة كبيرة للخلفية.","Main muscular artery of thigh: medial/lateral circumflex and perforators piercing adductor magnus to posterior compartment.",
"ينشأ خلفي جانبي أسفل رباط، ينزل على عانية ومقربات وينتهي مثقبًا رابعًا|منعطف إنسي لرأس فخذ، جانبي لرباعية وورك|تغذية عضلات فخذ وعظم وتفاغر بديل",
"Arises posterolaterally below ligament, descends on pectineus/adductors ending as fourth perforator|Medial circumflex to femoral head, lateral to quadriceps/hip|Thigh muscle/bone supply and collateral route",
"مثقبات تتفاغر مع ألوية ومأبضية","Perforators anastomose with gluteal/popliteal",
"انسداد فخذي سطحي قد يعوضه عميق عبر مثقبات وركبية","Superficial femoral occlusion may be compensated via profunda perforators/geniculars",
"المثقبات تخترق مقربة كبيرة لا صغيرة/طويلة أساسًا","Perforators pierce adductor magnus mainly",
"lateral circumflex femoral artery;descending branch of lateral circumflex femoral artery","f")
T("13.4",13,"79","vessels-lymph","شرايين أخرى للفخذ والألوية","Other thigh & gluteal arteries",
"سدادي وألوي علوي وسفلي وفرجي داخلي من حرقفي داخلي تغذي حوضًا وألية وإنسي فخذ وتتفاغر مع فخذي.","Obturator, superior/inferior gluteal and internal pudendal from internal iliac supply pelvis/gluteal/medial thigh and anastomose with femoral.",
"ألوي علوي فوق كمثرية، سفلي تحتها، سدادي لقناة سدادية، فرجي حول شوكة إسكية|شبكة حول ورك وحوض|تغذية ألية وحوض وبدائل عند انسداد",
"Superior gluteal above piriformis, inferior below, obturator to obturator canal, pudendal around ischial spine|Network around hip/pelvis|Gluteal/pelvic supply and collateral backup",
"حرقفي داخلي خلفي/أمامي","Internal iliac posterior/anterior divisions",
"ربط حرقفي داخلي قد يعوضه تفاغر واسع فلا يوقف نزف حوض دائمًا","Internal iliac ligation may fail to stop pelvic bleeding due to collaterals",
"ألوي علوي أكبر فرع خلفي لحرقفي داخلي","Superior gluteal is largest posterior division branch",
"inferior gluteal vein;superior gluteal vein;obturator vein","b")
T("13.5",13,"80","vessels-lymph","التفاغرات حول الورك والمدور","Collateral anastomoses around hip/trochanter",
"تفاغر مدوري وصليبي يصلان حرقفي داخلي بفخذي عميق حول عنق فخذ ومدور كبير.","Trochanteric and cruciate anastomoses link internal iliac to profunda around femoral neck/greater trochanter.",
"مدوري: ألوي علوي ومنعطفان؛ صليبي: ألوي سفلي ومنعطفان ومثقب أول|حول عنق فخذ وخلفه|حماية رأس فخذ وبديل عند انسداد حرقفي/فخذي",
"Trochanteric: superior gluteal + circumflexes; cruciate: inferior gluteal + circumflexes + first perforator|Around/behind femoral neck|Femoral head protection and collateral if iliac/femoral blocked",
"منعطف إنسي محور رئيس","Medial circumflex is key axis",
"كسر عنق يقطع شبكية رغم وجود تفاغر حول مدور","Neck fracture cuts retinacular vessels despite trochanteric collateral",
"الصليبي خلف فخذ علوي، المدوري حول مدور كبير وعنق","Cruciate upper posterior thigh; trochanteric around trochanter/neck",
"lateral circumflex femoral artery;~femur","b")
T("13.6",13,"81-82","vessels-lymph","الشريان المأبضي","Popliteal artery",
"استمرار فخذي من فتحة مقربة لحد نعلية سفلي حيث ينقسم ظنبوبيًا أماميًا وجذعًا خلفيًا.","Continuation of femoral from adductor hiatus to lower popliteus dividing into anterior tibial and tibioperoneal trunk.",
"أعمق محتويات حفرة، على محفظة ركبة ومأبضية، وريد وعصب سطحيان له|مثبت بفتحة مقربة أعلى وقوس نعلية أسفل|إمداد ركبة وساق وقدم وفروع عضلية/ركبية",
"Deepest fossa content on knee capsule/popliteus; vein/nerve superficial to it|Tethered at adductor hiatus above and soleal arch below|Knee/leg/foot supply, muscular/genicular branches",
"خمسة فروع ركبية غالبًا","Usually five genicular branches",
"أم دم مأبضية قد تضغط وريدًا/عصبًا وترسل صمات لقدم","Popliteal aneurysm can compress vein/nerve and embolise to foot",
"انقسامه أسفل مأبضية لا خلف ركبة مباشرة","Divides below popliteus, not directly behind knee",
"popliteal artery","b")
T("13.7",13,"82","vessels-lymph","تفاغر الركبة وتطبيقه","Genicular anastomosis & application",
"شبكة حول ركبة من فروع مأبضية وفخذي ركبي نازل وراجع ظنبوبي أمامي ومنعطف شظوي.","Network around knee from popliteal geniculars, descending genicular, anterior tibial recurrent and circumflex fibular.",
"فروع علوية وسفلية إنسية/جانبية ووسطى لمفصل|حول لقمتي فخذ وظنبوب ورضفة|بديل عند ثني ركبة أو انسداد مأبضي جزئي",
"Superior/inferior medial/lateral and middle genicular branches|Around femoral/tibial condyles and patella|Collateral in knee flexion/partial popliteal occlusion",
"ركبي نازل من فخذي قبل فتحة مقربة","Descending genicular from femoral before hiatus",
"لا يكفي عادة لإنقاذ ساق عند انسداد مأبضي حاد كامل","Usually insufficient to save leg in acute complete popliteal occlusion",
"الركبي الأوسط يخترق محفظة لصليبيات وهلالات","Middle genicular pierces capsule to cruciates/menisci",
"inferior lateral genicular artery;inferior medial genicular artery;lateral superior genicular artery;medial superior genicular artery;middle genicular artery;descending genicular artery","f")
T("13.8",13,"83-84","vessels-lymph","الشريان الظنبوبي الأمامي وفروعه","Anterior tibial artery & branches",
"يخترق غشاء بين عظمي لحجرة أمامية وينزل مع عصب شظوي عميق ليصبح ظهري قدم.","Pierces interosseous membrane to anterior compartment descending with deep fibular nerve to become dorsalis pedis.",
"على غشاء بين ظنبوبية أمامية وباسطة إبهام، فروع عضلية وراجعة وكعبية|عصب يعبره من جانبي لإنسي نزولًا|إمداد حجرة أمامية وظهر قدم",
"On membrane between tibialis anterior/extensor hallucis; muscular, recurrent, malleolar branches|Nerve crosses it lateral-to-medial descending|Anterior compartment and dorsum supply",
"راجع أمامي لتفاغر ركبة","Anterior recurrent to genicular network",
"متلازمة حجرة أمامية تهدده مع عصب عميق فتضعف رفع قدم","Anterior compartment syndrome threatens it/deep nerve weakening dorsiflexion",
"يبدأ خلفيًا ثم يعبر غشاءً لأمام — اسمه بمساره لا منشئه","Starts posteriorly then crosses membrane — named by course",
"anterior tibial artery;anterior tibial recurrent artery","f")
T("13.9",13,"84","vessels-lymph","شريان ظهر القدم","Dorsalis pedis artery",
"استمرار ظنبوبي أمامي على ظهر قدم جانبي وتر باسطة إبهام، ينقسم قوسيًا ومشطيًا أول وأخمصيًا عميقًا.","Continuation of anterior tibial on dorsum lateral to extensor hallucis, giving arcuate, first metatarsal and deep plantar branches.",
"بين باسطتي إبهام وأصابع، عصب عميق جانبيه غالبًا|فرع أخمصي عميق ينزل بين مشطين أولين لقوس أخمصي|نبض قدم وإمداد ظهر وأصابع",
"Between extensor hallucis/digitorum; deep nerve usually lateral|Deep plantar branch dives between first metatarsals to plantar arch|Foot pulse and dorsal/toe supply",
"قوسي ومشطيات ظهرية","Arcuate and dorsal metatarsals",
"فحصه مع ظنبوبي خلفي أساسي في قدم سكرية/إقفار","Checking it with posterior tibial is essential in diabetic/ischaemic foot",
"غيابه خلقيًا ممكن؛ لا تشخص إقفارًا بنبض واحد","Congenital absence possible; do not diagnose ischaemia by one pulse",
"dorsalis pedis artery","t")
T("13.10",13,"85-86","vessels-lymph","الشريان الظنبوبي الخلفي وفروعه","Posterior tibial artery & branches",
"ينزل عميقًا في خلفية ساق مع عصب ظنبوبي خلف كعب إنسي لينقسم أخمصيين إنسي وجانبي.","Descends deep posterior leg with tibial nerve behind medial malleolus dividing into medial/lateral plantar arteries.",
"تحت قوس نعلية، على مثنية أصابع وظنبوبية خلفية، شظوي فرع كبير|نبضه خلف كعب إنسي أمام وتر عقبي|إمداد خلفية ساق وباطن قدم",
"Under soleal arch on flexor digitorum/tibialis posterior; fibular is large branch|Pulse behind medial malleolus before Achilles|Posterior leg and sole supply",
"مغذٍ لظنبوب وفروع كعبية/عقبية","Tibial nutrient and malleolar/calcaneal branches",
"نبضه أهم علامة تروية قدم مع ظهري","Its pulse is key foot perfusion sign with dorsalis pedis",
"ينقسم تحت رباط مثني لا خلف كعب مباشرة دائمًا","Divides under flexor retinaculum, not always directly behind malleolus",
"posterior tibial artery","m")
T("13.11",13,"86","vessels-lymph","الشريان الشظوي وتفاغر الكاحل","Fibular artery & ankle anastomosis",
"فرع ظنبوبي خلفي ينزل قرب شظية يغذي جانبية وخلفية عميقة وينتهي مثقبًا ومتصلًا حول كاحل.","Posterior tibial branch descending near fibula supplying lateral/deep posterior compartments, ending perforating and communicating at ankle.",
"على مثنية إبهام وقرب شظية، فروع عضلية ومغذية ومثقبة عبر غشاء|تفاغر كعب إنسي/جانبي بين ظنبوبيين وشظوي|بديل مهم عند انسداد ظنبوبي",
"On flexor hallucis near fibula; muscular, nutrient, perforating through membrane|Medial/lateral malleolar anastomosis among tibials/fibular|Important collateral in tibial occlusion",
"مثقب يصل لظهري قدم/قوسي","Perforating branch reaches dorsalis pedis/arcuate",
"قد يكون شريان ساق مهيمنًا خلقيًا فإصابته خطرة","May be dominant leg artery congenitally; injury is dangerous",
"لا يصل قدمًا كجذع رئيس عادة؛ ينتهي حول كاحل وعقبي","Usually no main foot trunk; ends around ankle/calcaneus",
"fibular vein","l")
T("13.12",13,"87","vessels-lymph","الشريانان الأخمصيان والقوس الأخمصي","Plantar arteries & plantar arch",
"أخمصي إنسي أصغر لإنسي باطن وإبهام، وجانبي أكبر يكوّن قوسًا مع فرع ظهري عميق لمشطيات أخمصية.","Medial plantar smaller to medial sole/hallux; lateral plantar larger forming arch with deep dorsal branch to plantar metatarsals.",
"قوس تحت أوتار مثنية ومقربة إبهام عند قواعد مشط|مشطيات أخمصية لأصابع وثاقبات لظهر|إمداد باطن وأصابع رئيس",
"Arch under flexor tendons/adductor hallucis at metatarsal bases|Plantar metatarsals to toes, perforators to dorsum|Main sole/toe supply",
"أخمصي جانبي يكمل قوسًا لا إنسي","Lateral plantar completes arch, not medial",
"جرح باطن عميق قد ينزف من قوس ويهدد أصابع","Deep sole wound can bleed from arch and threaten toes",
"القوس الأخمصي شرياني عميق؛ الوريدي سطحي ظهري/أخمصي مختلف","Plantar arch is deep arterial; venous arch differs",
"medial plantar artery;lateral plantar artery;plantar arch;deep plantar artery","b")
T("14.1",14,"88-89","vessels-lymph","القوس الوريدي الظهري والصافن الكبير","Dorsal venous arch & great saphenous vein",
"أطول وريد سطحي من قوس ظهر قدم أمام كعب إنسي لفتحة صافنية ووريد فخذي، بصمامات وروافد.","Longest superficial vein from dorsal arch before medial malleolus to saphenous opening/femoral vein, with valves/tributaries.",
"يصعد إنسي ساق وفخذ مع عصب صافن أسفلًا، روافد سطحية عند أربية|صمامات تمنع رجوعًا ومثقبات تصل عميقًا|عود سطحي ورقعة مجازة جراحية",
"Ascends medial leg/thigh with saphenous nerve below; groin tributaries|Valves prevent reflux; perforators connect deep system|Superficial return and surgical bypass graft",
"روافد شرسوفية وحرقفية وفرجية سطحية","Superficial epigastric/circumflex/pudendal tributaries",
"قصور صماماته سبب دوالي إنسية شائع","Valve incompetence is common cause of medial varicose veins",
"أمام كعب إنسي لا خلفه — عكس ظنبوبي خلفي","Before medial malleolus, not behind — opposite posterior tibial",
"great saphenous vein","m")
T("14.2",14,"89","vessels-lymph","الصافن الصغير","Small saphenous vein",
"من قوس ظهر قدم خلف كعب جانبي لخلف بطة وينضم لمأبضي، مع عصب ربي سطحي قربًا.","From dorsal arch behind lateral malleolus up calf to popliteal vein, near sural nerve.",
"خلف كعب جانبي ثم وسط بطة تحت لفافة عميقة أعلى|انضمامه مأبضي متغير المستوى|عود خلفي سطحي ساق",
"Behind lateral malleolus then mid-calf, deep to fascia above|Popliteal junction level variable|Posterior superficial leg return",
"روافد لصافن كبير ومثقبات","Tributaries to great saphenous/perforators",
"جراحته قد تصيب عصبًا ربيًا فيخدر جانبي قدم","Its surgery can injure sural nerve numbing lateral foot",
"خلف كعب جانبي، بينما كبير أمام إنسي","Behind lateral malleolus; great is before medial",
"small saphenous vein","b")
T("14.3",14,"89","vessels-lymph","الأوردة المثقبة والدوالي والصمامات","Perforating veins, varicosities & valves",
"مثقبات تصل سطحيًا بعميق عبر لفافة بصمامات توجه دمًا للداخل، وقصورها يوسع سطحيًا.","Perforators connect superficial to deep through fascia with valves directing flow inward; incompetence dilates superficial veins.",
"مثقبات إنسي ساق وفخذ وقدم، مضخة عضلية تدفع عميقًا|صمامات سطحية وعميقة ومثقبة تعمل منظومة واحدة|عود ضد جاذبية وحماية جلد",
"Medial leg/thigh/foot perforators; muscle pump drives deep flow|Superficial/deep/perforator valves act as one system|Antigravity return and skin protection",
"مثقبات كوكيت إنسي ساق سفلي","Cockett perforators lower medial leg",
"قرحة وريدية فوق كعب إنسي من ارتفاع ضغط مزمن","Venous ulcer above medial malleolus from chronic hypertension",
"اتجاه مثقبة الطبيعي سطحي إلى عميق لا عكس","Normal perforator flow superficial-to-deep",
"set of perforating veins;great saphenous vein","m")
T("14.4",14,"90","vessels-lymph","الأوردة العميقة","Deep veins",
"أوردة مرافقة للشرايين مزدوجة غالبًا أسفل ركبة، تتجمع مأبضيًا ثم فخذيًا لحرقفي خارجي.","Venae comitantes accompany arteries, often paired below knee, joining popliteal then femoral to external iliac.",
"ظنبوبية وشظوية لمأبضي، فخذي يستقبل عميقًا وصافنًا كبيرًا|صمامات ومضخة بطة/فخذ|عود رئيس وحجم دم كبير",
"Tibial/fibular to popliteal; femoral receives profunda/great saphenous|Valves and calf/thigh pumps|Main venous return, large volume",
"فخذي عميق مرافق عميق شرياني","Deep femoral vein accompanies profunda",
"خثار عميق قد ينصم رئويًا؛ تورم ساق أحادي علامة إنذار","Deep thrombosis can embolise to lung; unilateral swelling is warning",
"وريد فخذي سطحي الاسم قديمًا لا يعني سطحيًا تشريحيًا","Old 'superficial femoral vein' is anatomically deep",
"femoral vein;popliteal vein;deep femoral vein;anterior tibial vein;posterior tibial vein;fibular vein","b")
T("15.1",15,"91","vessels-lymph","التصريف اللمفي السطحي والعميق","Superficial & deep lymph drainage",
"سطحي يتبع صافنين لعقد أربية/مأبضية، وعميق يتبع أوعية عميقة لعقد أربية عميقة وحرقفية.","Superficial follows saphenous veins to inguinal/popliteal nodes; deep follows deep vessels to deep inguinal/iliac nodes.",
"إنسي سطحي لأربية سطحية، خلفي جانبي لمأبضية ثم عميق|صمامات وعقد على مسار أوعية|مناعة وتصريف سائل نسيجي",
"Medial superficial to superficial inguinal; posterolateral to popliteal then deep|Valves/nodes along vessels|Immunity and tissue fluid drainage",
"لمف جلد وعضلات ومفاصل","Skin/muscle/joint lymph",
"التهاب خلوي قدم قد يلتهب عقد أربية مؤلمة","Foot cellulitis can inflame tender inguinal nodes",
"خلف ساق سطحي لمأبضية لا أربية مباشرة دائمًا","Posterior calf superficial drains popliteal, not always directly inguinal",
"","b")
T("15.2",15,"91","vessels-lymph","العقد اللمفاوية: أربية ومأبضية","Lymph nodes: inguinal & popliteal",
"عقد أربية سطحية حول صافن ورباط، عميقة إنسي وريد فخذي، ومأبضية صغيرة حول أوعية مأبضية.","Superficial inguinal nodes around saphenous/ligament, deep medial to femoral vein, small popliteal nodes around popliteal vessels.",
"سطحية مجموعات علوية وسفلية، عميقة منها Cloquet في قناة فخذية|تصرف لحوض وحرقفية خارجية|بوابة عدوى/ورم طرف سفلي وعجان سطحي",
"Superficial upper/lower groups; deep includes Cloquet in femoral canal|Drain to pelvis/external iliac|Gateway for lower limb/superficial perineal infection/tumour",
"لمف عجان وبطن سفلي سطحي لأربية","Superficial perineum/lower abdomen to inguinal",
"عقدة أربية متضخمة قد من قدم أو عجان أو بطن سفلي — افحص كلها","Enlarged inguinal node may arise foot/perineum/lower abdomen — examine all",
"عقد أربية سطحية لا تصرف خصية؛ خصية لأبهرية قطنية","Superficial inguinal do not drain testis; testis to para-aortic",
"","f")

# ---- Unit 6: nerves (chapter 16) ----
T("16.1",16,"92-93","nerves","الضفيرة القطنية: تكوين وفروع وخروج","Lumbar plexus: formation, branches, emergence",
"من فروع أمامية L1-L4 داخل قطنية كبرى، فروعها تخرج حولها لتغذي بطنًا وفخذًا أماميًا وإنسيًا.","From anterior rami L1-L4 within psoas major; branches emerge around it supplying abdomen and anterior/medial thigh.",
"أقسام ظهرية/بطنية تتحد أعصابًا: حرقفي خثلي/أربي، تناسلي فخذي، جلدي جانبي، فخذي، سدادي|فخذي جانبي قطنية، سدادي إنسيها، تناسلي أمامها|حركة/حس فخذ وجلد أربية",
"Dorsal/ventral divisions form iliohypogastric/inguinal, genitofemoral, lateral cutaneous, femoral, obturator|Femoral lateral to psoas, obturator medial, genitofemoral in front|Thigh movement/sensation and groin skin",
"L1-L4 مع مساهمة T12 أحيانًا","L1-L4, sometimes T12 contribution",
"نزف خلف صفاق داخل قطنية قد يصيب ضفيرة فيضعف ثني ورك وبسط ركبة","Retroperitoneal bleed in psoas can injure plexus weakening hip flexion/knee extension",
"فخذي وسدادي كلاهما L2-4 لكن أقسام مختلفة","Femoral/obturator both L2-4 but different divisions",
"~psoas major","f")
T("16.2",16,"93","nerves","فروع قطنية صغيرة","Small lumbar plexus branches",
"حرقفي خثلي وأربي لجلد أربية وبطن، تناسلي فخذي لصفن/شفر وفخذ علوي، جلدي جانبي لجانبي فخذ.","Iliohypogastric/inguinal to groin/abdominal skin, genitofemoral to scrotum/labium/upper thigh, lateral cutaneous to lateral thigh.",
"تمر عبر/حول قطنية وعضلات بطن ورباط إربي بمسارات مختلفة|جلدي جانبي تحت رباط قرب ASIS|حس جلدي وعضلات بطن سفلية صغيرة",
"Pass through/around psoas, abdominal muscles, inguinal ligament differently|Lateral cutaneous under ligament near ASIS|Cutaneous sensation and small lower abdominal muscles",
"L1-L3","L1-L3",
"انحباس جلدي جانبي يسبب حرقان جانبي فخذ (meralgia paraesthetica)","Lateral cutaneous entrapment causes anterolateral thigh burning (meralgia paraesthetica)",
"جلدي جانبي حسي صرف؛ لا ضعف عضلي معه","Lateral cutaneous is purely sensory; no weakness",
"~psoas major","f")
T("16.3",16,"94","nerves","العصب السدادي","Obturator nerve",
"من أقسام بطنية L2-4 يخرج إنسي قطنية لقناة سدادية وينقسم أماميًا وخلفيًا حول مقربة قصيرة.","From ventral divisions L2-4, medial to psoas to obturator canal, splitting anterior/posterior around adductor brevis.",
"أمامي بين طويلة وقصيرة، خلفي خلف قصيرة على كبيرة|فرع جلدي إنسي فخذ سفلي صغير ومتغير|تقريب فخذ وحس إنسي",
"Anterior between longus/brevis, posterior behind brevis on magnus|Small variable cutaneous branch lower medial thigh|Thigh adduction and medial sensation",
"L2-L4 بطني","L2-L4 ventral",
"إصابته أثناء ولادة/جراحة حوض تضعف تقريبًا وتوسع مشية","Injury in childbirth/pelvic surgery weakens adduction, widens gait",
"منعكس مقربات L2-4؛ حسه الجلدي صغير ومتداخل","Adductor reflex L2-4; cutaneous area small/overlapping",
"~adductor brevis;~adductor longus","m")
T("16.4",16,"94","nerves","العصب السدادي الإضافي","Accessory obturator nerve",
"فرع متغير من L3-4 عند بعض الناس ينزل إنسي قطنية لعانية وورك وجلد إنسي فخذ.","Variable L3-4 branch in some people descending medial psoas to pectineus, hip joint and medial thigh skin.",
"قد يغيب أو يلتحم بسدادي/فخذي|يعبر فوق راموس عانة علوي|مساعدة تقريب/ثني وحس مفصل ورك",
"May be absent or join obturator/femoral|Crosses superior pubic ramus|Assists adduction/flexion and hip joint sensation",
"L3-L4","L3-L4",
"يبقي ألم ورك/أربية بعد حصار سدادي إن وجد","Can preserve hip/groin pain after obturator block if present",
"وجوده متغير؛ لا تبنِ تشخيصًا عليه وحده","Variable presence; do not base diagnosis on it alone",
"~pectineus","f")
T("16.5",16,"95-96","nerves","العصب الفخذي وفروعه العضلية والمفصلية","Femoral nerve & muscular/articular branches",
"أكبر فرع قطني، أقسام ظهرية L2-4، يخرج جانبي قطنية تحت رباط لباسطة/مثنية فخذ ومفصلي ورك وركبة.","Largest lumbar branch, dorsal divisions L2-4, lateral to psoas under ligament to thigh extensors/flexors and hip/knee joints.",
"ينقسم أماميًا جلديًا/خياطية وخلفيًا رباعية وصافنًا|لا غمد فخذي حوله؛ جانبي شريان|بسط ركبة وثني ورك ومنعكس ركبة",
"Anterior division cutaneous/sartorius, posterior quadriceps/saphenous|Outside femoral sheath, lateral to artery|Knee extension, hip flexion, knee jerk",
"L2-L4 ظهري","L2-L4 dorsal",
"إصابته بقسطرة/نزف قطنية تلغي بسط ركبة وتضعف مشيًا","Catheter/psoas bleed injury abolishes knee extension, weakens gait",
"حرقفية قطنية ليست كلها فخذية: قطنية فروع مباشرة","Iliopsoas not wholly femoral: psoas direct branches",
"~rectus femoris;~sartorius","f")
T("16.6",16,"96","nerves","فروع فخذي جلدية والصافن وضفيرة رضفية","Femoral cutaneous branches, saphenous & patellar plexus",
"فروع جلدية أمامية/إنسية لفخذ، وصافن أطول حسي لإنسي ساق وقدم، وضفيرة حول رضفة من فروع متعددة.","Anterior/medial cutaneous thigh branches; saphenous longest sensory to medial leg/foot; patellar plexus from several branches.",
"صافن في قناة مقربات ثم سطحي مع وريد كبير عند ركبة/ساق|ضفيرة رضفية أمام ركبة من فخذي وجلدي جانبي/خلفي وسدادي أحيانًا|حس أمام فخذ وإنسي ساق",
"Saphenous in adductor canal then superficial with great vein at knee/leg|Patellar plexus before knee from femoral, lateral/posterior cutaneous, sometimes obturator|Anterior thigh/medial leg sensation",
"L2-L4","L2-L4",
"حصار صافن يخدر إنسي ساق دون ضعف رباعية","Saphenous block numbs medial leg without quadriceps weakness",
"صافن حسي صرف رغم مروره بقناة عضلية","Saphenous purely sensory despite muscular canal course",
"~sartorius;great saphenous vein","m")
T("16.7",16,"97","nerves","الضفيرة العجزية: تكوين وموقع وعلاقات","Sacral plexus: formation, site, relations",
"من جذع قطني عجزي L4-5 وفروع S1-4 على كمثرية داخل حوض، تعطي وركيًا وأعصاب ألية وعجان.","From lumbosacral trunk L4-5 and S1-4 on piriformis in pelvis, giving sciatic, gluteal and perineal nerves.",
"أقسام ظهرية/بطنية تحدد أعصابًا خلفية/أمامية طرف|أمامها أوعية حرقفية داخلية ومستقيم، خلفها كمثرية وعجز|حركة/حس خلف فخذ وساق وقدم وعجان",
"Dorsal/ventral divisions determine posterior/anterior limb nerves|Internal iliac vessels/rectum in front, piriformis/sacrum behind|Posterior thigh/leg/foot and perineal movement/sensation",
"L4-S4","L4-S4",
"ورم/كسر حوض قد يصيبها فيجمع ضعف قدم وعجان","Pelvic tumour/fracture can combine foot and perineal weakness",
"جذع قطني عجزي يصل ضفيرتين ولا يعني اندماجًا كاملًا","Lumbosacral trunk links plexuses, not full fusion",
"~piriformis","b")
T("16.8",16,"98","nerves","فروع ضفيرة عجزية مهمة","Important sacral plexus branches",
"ألوي علوي لمبعدات، سفلي لكبرى، جلدي خلفي لخلف فخذ، وأعصاب صغيرة لمدورات وفرجي لعجان.","Superior gluteal to abductors, inferior to maximus, posterior cutaneous to posterior thigh, small rotator nerves, pudendal to perineum.",
"تخرج ثقبة كبرى فوق/تحت كمثرية وفرجي يعود صغرى|جلدي خلفي سطحي وسط خلف فخذ|إبعاد/بسط ورك وحس خلفي وتحكم عجان",
"Exit greater foramen above/below piriformis; pudendal re-enters lesser|Posterior cutaneous superficial mid posterior thigh|Hip abduction/extension, posterior sensation, perineal control",
"L4-S4 بفروع مختلفة","L4-S4 various branches",
"إصابة ألوي علوي بجراحة ورك تسبب عرج Trendelenburg","Superior gluteal injury in hip surgery causes Trendelenburg limp",
"جلدي خلفي ليس فرعًا من وركي بل ضفيرة مباشرة","Posterior cutaneous is direct plexus branch, not sciatic",
"~gluteus medius;~gluteus maximus;~piriformis","b")
T("16.9",16,"99-100","nerves","العصب الوركي","Sciatic nerve",
"أسمك عصب، قسمان ظنبوبي وشظوي مشترك في غمد واحد من ثقبة كبرى تحت كمثرية لانقسام فوق مأبضية.","Thickest nerve, tibial/common fibular divisions in one sheath from greater foramen below piriformis to division above popliteal fossa.",
"ينزل بين حدبة ومدور كبير تحت كبرى ثم على مقربة كبيرة وهامسترنغ|خط سطحي من منتصف حدبة-مدور لزاوية مأبضية علوية|ثني ركبة وكل حركة ساق/قدم تقريبًا",
"Descends between tuberosity/greater trochanter under maximus, on adductor magnus/hamstrings|Surface line midpoint tuberosity-trochanter to upper popliteal angle|Knee flexion and almost all leg/foot movement",
"L4-S3","L4-S3",
"حقن ألوي خاطئ أو خلع ورك خلفي قد يصيبه فيضعف قدمًا","Misplaced gluteal injection/posterior hip dislocation can weaken foot",
"لا فرع له في ألية؛ فروعه تبدأ خلف فخذ","No gluteal branch; branches begin posterior thigh",
"~piriformis;~adductor magnus;~semitendinosus","b")
T("16.10",16,"101","nerves","العصب الظنبوبي في المأبضية","Tibial nerve in popliteal fossa",
"قسم بطني وركي يكمل وسط مأبضية سطحي أوعية، يعطي ساقية ونعلية ومأبضية وجلدي ربي إنسي.","Ventral sciatic division continuing mid-popliteal superficial to vessels, giving gastrocnemius, soleus, popliteus, medial sural branches.",
"بين رأس ساقية تحت قوس نعلية ليصبح ظنبوبيًا خلفيًا|عصب ربي يتكون غالبًا باتحاد إنسي ظنبوبي وجانبي شظوي|ثني أخمصي وأصابع وحس باطن لاحقًا",
"Between gastrocnemius heads under soleal arch becoming posterior tibial|Sural nerve usually medial tibial + lateral fibular union|Plantar/toe flexion and later sole sensation",
"L4-S3","L4-S3",
"إصابته تلغي ثني أخمصي ومنعكس كاحل وحس باطن","Injury abolishes plantarflexion, ankle jerk, sole sensation",
"سطحي للشريان المأبضي لا عميق له","Superficial to popliteal artery, not deep",
"~medial head of gastrocnemius;~soleus;popliteal artery","b")
T("16.11",16,"102","nerves","العصب الظنبوبي الخلفي","Posterior tibial nerve",
"ينزل عميقًا مع أوعية خلفية تحت نعلية لخلف كعب إنسي وينقسم أخمصيين إنسي وجانبي.","Descends deeply with posterior vessels under soleus to behind medial malleolus dividing medial/lateral plantar nerves.",
"على ظنبوبية خلفية ومثنية أصابع، فرع عقبي إنسي لكعب|في نفق رسغ قدمي مع أوعية|مثنيات عميقة وباطن قدم وحس كعب/باطن",
"On tibialis posterior/flexor digitorum; medial calcaneal branch to heel|In tarsal tunnel with vessels|Deep flexors, intrinsic foot, heel/sole sensation",
"L4-S3","L4-S3",
"انحباس نفق رسغي يحرق باطنًا ويبقي قوة بطة غالبًا","Tarsal tunnel entrapment burns sole, calf strength usually preserved",
"فرع عقبي قد ينشأ قبل نفق فينجو من انحباسه","Calcaneal branch may arise before tunnel and be spared",
"~tibialis posterior;posterior tibial artery","m")
T("16.12",16,"103","nerves","العصبان الأخمصيان الإنسي والجانبي","Medial & lateral plantar nerves",
"إنسي أكبر حسي/حركي لإنسي باطن وعضلات إبهام، وجانبي لجانبي باطن وأغلب عضلات داخلية بفرع عميق.","Medial larger sensory/motor to medial sole/hallux muscles; lateral to lateral sole and most intrinsics via deep branch.",
"إنسي تحت مبعدة إبهام، جانبي يعبر باطنًا وفرعه عميق مع قوس شرياني|يشبهان عصبين متوسط وزندي في يد وظيفيًا|حس باطن وتحكم أصابع وقوس",
"Medial under abductor hallucis; lateral crosses sole, deep branch with arterial arch|Functionally resemble median/ulnar nerves of hand|Sole sensation, toe control, arch",
"S1-S3 غالبًا","Mainly S1-S3",
"ورم مورتون بين مشطين يضغط عصبًا إصبعيًا أخمصيًا فيؤلم مقدمة","Morton neuroma compresses plantar digital nerve causing forefoot pain",
"جانبي يغذي أغلب عضلات قدم داخلية رغم صغر حسه","Lateral supplies most intrinsic foot muscles despite smaller sensory area",
"~abductor hallucis;~flexor digitorum brevis","b")
T("16.13",16,"104","nerves","العصب الشظوي المشترك","Common fibular (peroneal) nerve",
"قسم ظهري وركي يتبع ذات رأسين لعنق شظية سطحيًا وينقسم عميقًا وسطحيًا وجلدي ربي جانبي.","Dorsal sciatic division following biceps to fibular neck superficially, dividing deep/superficial and lateral sural branches.",
"يلتف حول عنق شظية تحت شظوية طويلة، عظم تحته مباشرة|فرع مفصلي ركبة وجلدي جانبي ساق|رفع قدم وقلب خارجي وبسط أصابع",
"Winds fibular neck under fibularis longus, bone directly beneath|Articular knee and lateral sural cutaneous branches|Foot dorsiflexion, eversion, toe extension",
"L4-S2","L4-S2",
"ضغط جبس/وضع ساق متقاطعة يسبب سقوط قدم مؤقتًا","Cast pressure/leg crossing causes temporary foot drop",
"أكثر عصب طرف سفلي عرضة لضغط سطحي عند عنق شظية","Most pressure-vulnerable lower limb nerve at fibular neck",
"~fibularis longus;fibula","l")
T("16.14",16,"105-106","nerves","العصب الشظوي العميق","Deep fibular (anterior tibial) nerve",
"يخترق حاجزًا أماميًا لحجرة باسطة مع شريان ظنبوبي أمامي وينتهي عضلات ظهر قدم وفراغ أول.","Pierces anterior septum to extensor compartment with anterior tibial artery, ending dorsal foot muscles/first web.",
"على غشاء بين عظمي يعبر شريانًا، فرع جانبي لباسطة أصابع قصيرة|إنسي فرع لجلد فراغ أول بين إبهام وثان|ثني ظهري وبسط أصابع",
"On interosseous membrane crossing artery; lateral branch to extensor digitorum brevis|Medial branch to first web skin|Dorsiflexion and toe extension",
"L4-L5 غالبًا","Mainly L4-L5",
"إصابته وحدها تسقط قدمًا مع بقاء قلب خارجي سطحي جزئيًا","Isolated injury drops foot with some eversion preserved",
"حسه الجلدي فراغ أول فقط تقريبًا","Cutaneous supply almost only first web space",
"~tibialis anterior;anterior tibial artery","f")
T("16.15",16,"106","nerves","العصب الشظوي السطحي","Superficial fibular nerve",
"ينزل في حجرة جانبية لشظويتين ثم يخترق لفافة لجلد أسفل ساق وظهر قدم عدا فراغ أول وحواف.","Descends lateral compartment to fibularis muscles then pierces fascia to lower leg/dorsum skin except first web/margins.",
"بين طويلة وقصيرة ثم سطحي ثلث سفلي ساق|فروع جلدية إنسية/وسطى ظهرية|قلب خارجي وحس ظهر قدم",
"Between longus/brevis then superficial lower third leg|Medial/intermediate dorsal cutaneous branches|Eversion and dorsal foot sensation",
"L5-S2","L5-S2",
"انحباس خروجه لفافة يسبب ألم ظهر قدم عند قلب خارجي/ثني أخمصي","Fascial exit entrapment causes dorsal foot pain on eversion/plantarflexion",
"لا يغذي شظوية ثالثة؛ تلك عميق","Does not supply fibularis tertius; deep does",
"~fibularis longus;~fibularis brevis","l")
T("16.16",16,"100,107","nerves","إصابات الأعصاب وسقوط القدم","Nerve lesions & foot drop",
"سقوط قدم قد من شظوي مشترك أو عميق أو جذر L5 أو وركي، والتمييز بالقلب الداخلي وإبعاد ورك وحس.","Foot drop may arise common/deep fibular, L5 root or sciatic; distinguish by inversion, hip abduction and sensation.",
"شظوي مشترك: رفع وقلب خارجي ضعيفان وقلب داخلي سليم؛ L5: قلب داخلي وإبعاد ورك ضعيفان|وركي يضيف ثني ركبة وباطن قدم|تشخيص موضعي قبل علاج/جبيرة",
"Common fibular: dorsiflexion/eversion weak, inversion intact; L5: inversion/hip abduction weak|Sciatic adds knee flexion/sole involvement|Localisation before treatment/splint",
"L4-S3 حسب مستوى","L4-S3 by level",
"مشية خطوية عالية تعوض سقوط أصابع","High-stepping gait compensates toe drag",
"قلب داخلي ظنبوبية خلفية L5؛ سلامته ترجح شظويًا محيطيًا","Inversion tibialis posterior L5; preserved favours peripheral fibular",
"~tibialis anterior;~fibularis longus","l")
T("16.17",16,"107-108","nerves","التعصيب الجلدي منطقةً منطقة","Cutaneous supply region by region",
"خريطة جلد طرف سفلي من قطني أمامًا وعجزي خلفًا وصافن إنسيًا وربي جانبيًا وأخمصيين باطنًا.","Skin map: lumbar in front, sacral behind, saphenous medially, sural laterally, plantar nerves in sole.",
"فخذ أمامي فخذي/جانبي، خلفي جلدي خلفي، ساق إنسي صافن، جانبي سطحي/ربي، باطن أخمصي|تداخل واسع بين مناطق|تحديد عصب/جذر من فقد حس",
"Anterior thigh femoral/lateral, posterior thigh posterior cutaneous, medial leg saphenous, lateral superficial/sural, sole plantar|Wide overlap between territories|Localise nerve/root from sensory loss",
"L1-S3","L1-S3",
"فحص حس باطن وفراغ أول وجانبي قدم يفرق ظنبوبيًا وعميقًا وربيًا","Sole, first web, lateral foot testing separates tibial/deep/sural",
"مناطق جلدية أعصاب محيطية لا تطابق قطاعات جلدية جذرية","Peripheral territories do not match dermatomes",
"","f")
T("16.18",16,"109","nerves","القطاعات الجلدية والعضلية والمنعكسات","Dermatomes, myotomes & reflexes",
"قطاعات جلدية خريطة جذور، وتكملها عضليات ومنعكسات: ركبة L3-4 وكاحل S1 ورفع إبهام L5.","Dermatomes map roots, completed by myotomes/reflexes: knee jerk L3-4, ankle S1, hallux extension L5.",
"L4 إنسي ساق وقدم، L5 ظهر قدم وإبهام، S1 جانبي/باطن قدم وبطة|ثني ورك L2-3، بسط ركبة L3-4، رفع قدم L4-5، ثني أخمصي S1-2|تشخيص جذر مقابل عصب محيطي",
"L4 medial leg/foot, L5 dorsum/hallux, S1 lateral/sole/calf|Hip flexion L2-3, knee extension L3-4, dorsiflexion L4-5, plantarflexion S1-2|Root versus peripheral nerve diagnosis",
"جذور L1-S3","Roots L1-S3",
"انزلاق قرص L4-5 يصيب جذر L5 غالبًا فيضعف رفع إبهام","L4-5 disc prolapse usually affects L5 root weakening hallux extension",
"لا تعتمد جلدًا وحده؛ اجمع حركة ومنعكسًا وألمًا","Never skin alone; combine movement, reflex, pain",
"","b")

# ---- Unit 7: joints & function (chapters 17-21) ----
T("17.1",17,"109-110","joints-function","مفصل الورك: نوع وأسطح مفصلية","Hip joint: type & articular surfaces",
"مفصل كروي زليلي متعدد المحاور، حق عميق بشفة غضروفية يستقبل أكثر من نصف رأس الفخذ.","Multiaxial ball-and-socket synovial joint; deep acetabulum with labrum receives over half femoral head.",
"سطح هلالي حق، شفة تعمق، رباط مستعرض أسفل، رأس فخذ بغضروف إلا حفرة|عنق فخذ خارج حق جزئيًا داخل محفظة أمامًا|حركة واسعة مع ثبات حمل عالٍ",
"Lunate acetabular surface, deepening labrum, transverse ligament below, head cartilage except fovea|Femoral neck partly intracapsular in front|Wide movement with high load stability",
"فروع سدادي ومنعطفين وألوي","Obturator, circumflex, gluteal branches",
"خلع خلفي يقصر طرفًا ويديره إنسيًا ويقربه","Posterior dislocation shortens, internally rotates, adducts limb",
"أعمق وأثبت من كتف؛ ثباته عظمي قبل عضلي","Deeper/more stable than shoulder; bony before muscular stability",
"hip bone;femur","f")
T("17.2",17,"110-111","joints-function","مفصل الورك: محفظة وأربطة","Hip capsule & ligaments",
"محفظة قوية بأربطة حرقفي فخذي أمامي وعاني فخذي إنسي وإسكي فخذي خلفي ورباط رأس داخلي.","Strong capsule with iliofemoral front, pubofemoral medial, ischiofemoral behind, ligamentum teres inside.",
"حرقفي فخذي Y يمنع فرط بسط، عاني يحد إبعادًا، إسكي يحد تدويرًا إنسيًا|ألياف تلتف حول عنق وتشتد ببسط|ثبات وقوف بجهد عضلي قليل",
"Y-shaped iliofemoral prevents hyperextension, pubofemoral limits abduction, ischiofemoral limits medial rotation|Fibres wind around neck tightening in extension|Standing stability with little muscle effort",
"أوعية شبكية داخل محفظة على عنق","Retinacular vessels intracapsular on neck",
"شد حرقفي فخذي يجعل بسط ورك مقفلًا اقتصاديًا وقوفًا","Iliofemoral tension locks hip extension economically in standing",
"رباط رأس ضعيف ميكانيكيًا؛ أهميته وعائية/حسية أكثر","Ligamentum teres mechanically weak; vascular/sensory role greater",
"~hip bone;~femur","f")
T("17.3",17,"112","joints-function","مفصل الورك: غشاء زليلي وعلاقات","Hip synovium & relations",
"غشاء زليلي يبطن محفظة وينعكس على عنق، وعلاقاته أمامًا أوعية/عصب فخذي وخلفًا وركي ومدورات.","Synovium lines capsule reflecting onto neck; relations femoral vessels/nerve in front, sciatic/rotators behind.",
"جراب حرقفي قطني أمامي قد يتصل بمفصل، دهن حقي ورباط رأس داخل|مستقيمة وخياطية أمامًا، سدادي خارجي أسفل، كمثرية/مدورات خلفًا|حماية وتغذية غضروف ومسار انتشار عدوى",
"Iliopsoas bursa in front may communicate; acetabular fat/ligamentum teres inside|Rectus/sartorius front, obturator externus below, piriformis/rotators behind|Cartilage nutrition/protection and infection spread route",
"عصب فخذي وسدادي وألوي علوي/وركي مفصليًا","Femoral, obturator, superior gluteal/sciatic articular branches",
"ألم ورك يحال لركبة عبر عصب فخذي/سدادي مشترك","Hip pain refers to knee via shared femoral/obturator supply",
"فحص ركبة طفل يعرج قد يفوت مرض ورك","Examining knee of limping child can miss hip disease",
"~hip bone;~femur;~iliacus","f")
T("17.4",17,"112-113","joints-function","مفصل الورك: حركات وعضلات","Hip movements & muscles",
"ثني بحرقفية قطنية، بسط بألوية كبرى/هامسترنغ، إبعاد بوسطى/صغرى، تقريب بمقربات، تدوير بمدورات وعضلات أمامية.","Flexion iliopsoas, extension maximus/hamstrings, abduction medius/minimus, adduction adductors, rotation rotators/anterior muscles.",
"مدى ثني أكبر وركبة مثنية، بسط محدود أربطة، تدوير يقاس ورك مثني 90|عضلات تعبر مفصلين يتغير عملها بوضع ركبة|مشي وجلوس وصعود وتوازن حوض",
"Flexion greater with knee flexed, extension ligament-limited, rotation measured hip flexed 90|Two-joint muscles change action with knee position|Gait, sitting, stairs, pelvic balance",
"فخذي ثني، ألوي سفلي/وركي بسط، ألوي علوي إبعاد، سدادي تقريب","Femoral flexion, inferior gluteal/sciatic extension, superior gluteal abduction, obturator adduction",
"تيبس ورك يعوضه قطني بحركة زائدة وألم ظهر","Stiff hip is compensated by lumbar hypermobility/back pain",
"اختبر مدى مع تثبيت حوض وإلا خدعك قطني","Test range fixing pelvis or lumbar motion deceives",
"gluteus medius;gluteus maximus;iliacus;adductor magnus","f")
T("17.5",17,"113-114","joints-function","مفصل الورك: إمداد وتطبيقي","Hip supply & clinical points",
"تروية رأس من منعطف إنسي أساسًا، وألم/خلع/زوايا عنق تطبيقات مركزية.","Head supply mainly medial circumflex; pain, dislocation and neck angles are central applications.",
"شبكية صاعدة على عنق داخل محفظة وفرع رباط رأس صغير|عصب فخذي وسدادي وألوي علوي|حيوية رأس وفحص مشية وطول طرف",
"Ascending retinacular vessels on neck intracapsularly, small ligamentum teres branch|Femoral, obturator, superior gluteal nerves|Head viability, gait/limb length examination",
"منعطف إنسي أهم من جانبي","Medial circumflex more important than lateral",
"كسر عنق مزاح عند مسن قد يستبدل رأسًا لخطر نخر","Displaced neck fracture in elderly may need head replacement for necrosis risk",
"Coxa vara تقصر ذراع مبعدات فتزيد حمل مفصل وعرجًا","Coxa vara shortens abductor lever increasing joint load/limp",
"~femur;~hip bone","f")
T("17.6",17,"114-115","joints-function","مفصل الركبة: نوع وأسطح","Knee joint: type & surfaces",
"مفصل لقمي زليلي معدل برضفة، أسطح فخذ وظنبوب غير متطابقة تحسنها هلالات وأربطة.","Modified condylar synovial joint with patella; incongruent femoral/tibial surfaces improved by menisci/ligaments.",
"لقمتا فخذ وسطح رضفي، هضبة ظنبوب، رضفة خلفية|محور ميكانيكي يمر قرب مركز ركبة وخط حمل إنسي قليلًا|حمل وزن مع ثني وبسط وتدوير محدود مثنية",
"Femoral condyles/patellar surface, tibial plateau, posterior patella|Mechanical axis passes near knee centre, load slightly medial|Weight bearing with flexion/extension, limited rotation flexed",
"تفاغر ركبي","Genicular anastomosis",
"خشونة إنسية أشيع لحمل أكبر على لقمة إنسية","Medial osteoarthritis commoner from greater medial load",
"ليس مفصلًا بسيطًا بمحور ثابت؛ لقمات تتدحرج وتنزلق","Not simple fixed-axis hinge; condyles roll and glide",
"femur;tibia;patella","f")
T("17.7",17,"115-116","joints-function","مفصل الركبة: محفظة وأربطة خارجية","Knee capsule & extrinsic ligaments",
"محفظة واسعة رقيقة تقويها أربطة رضفة وجانبيان ومأبضيان مائل وقوسي وامتدادات عضلية.","Wide thin capsule reinforced by patellar, collateral, oblique/arcuate popliteal ligaments and muscle expansions.",
"جانبي ظنبوبي مسطح ملتصق هلال إنسي، جانبي شظوي حبلي لرأس شظية|مأبضي مائل من نصف غشائية، قوسي حول مأبضية|ثبات جانبي وخلفي وبسط",
"Tibial collateral flat/adherent medial meniscus, fibular collateral cord to fibular head|Oblique popliteal from semimembranosus, arcuate around popliteus|Side/posterior/extension stability",
"فروع ركبية وعصب ظنبوبي/شظوي مفصلي","Genicular branches, tibial/fibular articular nerves",
"إصابة جانبي ظنبوبي مع هلال إنسي وصليبي أمامي ثلاثية تعيسة","Tibial collateral + medial meniscus + ACL unhappy triad",
"جانبي شظوي لا يلتصق هلالًا جانبيًا لوتر مأبضية بينهما","Fibular collateral not adherent lateral meniscus; popliteus tendon intervenes",
"~femur;~tibia;~fibula;patella","f")
T("17.8",17,"117","joints-function","الهلالان والأربطة التاجية","Menisci & coronary ligaments",
"هلالان ليفيان غضروفيان يعمقان هضبة ويوزعان حملًا، إنسي C ثابت وجانبي O متحرك.","Fibrocartilage menisci deepen plateau/distribute load; medial C-shaped fixed, lateral O-shaped mobile.",
"قرنان أمامي/خلفي وجسم، أربطة تاجية تربط محيطًا بهضبة|إنسي ملتصق جانبي ظنبوبي، جانبي يفصله وتر مأبضية|امتصاص صدمة وثبات وتزليق",
"Anterior/posterior horns and body; coronary ligaments bind periphery to plateau|Medial adherent tibial collateral; lateral separated by popliteus tendon|Shock absorption, stability, lubrication",
"محيط هلال وعائي، داخله لا وعائي","Periphery vascular, inner part avascular",
"تمزق إنسي أشيع لثباته وقلة حركته","Medial tear commoner due to fixation/less mobility",
"إصلاح محيطي يلتئم أفضل من استئصال داخلي لا وعائي","Peripheral repair heals better than inner avascular resection",
"~tibia;~femur","f")
T("17.9",17,"118","joints-function","الرباطان الصليبيان والمستعرض ووتر مأبضية","Cruciate/transverse ligaments & popliteus tendon",
"صليبي أمامي يمنع انزياح ظنبوب أمامًا، وخلفي أقوى يمنع خلفًا، ومستعرض يصل هلالين أمامًا.","ACL prevents anterior tibial translation, stronger PCL posterior translation; transverse ligament joins menisci in front.",
"أمامي من أمام هضبة لجانب لقمة جانبية إنسي، خلفي من خلف هضبة لإنسي لقمة إنسية|وتر مأبضية داخل محفظة جانبيًا|ثبات أمامي خلفي ودوراني",
"ACL anterior plateau to inner lateral condyle; PCL posterior plateau to inner medial condyle|Popliteus tendon intracapsular laterally|Anteroposterior/rotational stability",
"ركبي أوسط وعصب ظنبوبي خلفي مفصلي","Middle genicular and posterior tibial articular nerve",
"اختبار لاخمان لأمامي، ودرج خلفي/ترهل خلفي لخلفي","Lachman for ACL; posterior drawer/sag for PCL",
"أمامي يشتد ببسط، خلفي بثني غالبًا","ACL taut in extension, PCL in flexion mainly",
"~femur;~tibia;popliteus","f")
T("17.10",17,"118-119","joints-function","أجربة الركبة وعلاقاتها","Knee bursae & relations",
"أجربة فوق رضفة وتحت جلد وتحت وتر وجراب نصف غشائية ساقية تقلل احتكاكًا وتتصل بعضها بمفصل.","Suprapatellar, subcutaneous, infrapatellar and semimembranosus-gastrocnemius bursae reduce friction, some communicating with joint.",
"فوق رضفة امتداد زليلي، أمام رضفة جلدي، عميق تحت رباط رضفة|شريان/وريد/عصب مأبضي خلفًا، صافن إنسيًا، شظوي جانبيًا|انزلاق أوتار وحماية ركبة",
"Suprapatellar synovial extension, prepatellar subcutaneous, deep infrapatellar under ligament|Popliteal vessels/nerve behind, saphenous medial, fibular lateral|Tendon glide and knee protection",
"تفاغر ركبي حول أجربة","Genicular network around bursae",
"التهاب أمام رضفة من ركوع متكرر (housemaid knee)","Prepatellar bursitis from repeated kneeling (housemaid knee)",
"تورم فوق رضفة قد انصباب مفصل لا جراب مستقل","Suprapatellar swelling may be joint effusion, not separate bursa",
"patella;~semimembranosus;~medial head of gastrocnemius","f")
T("17.11",17,"120","joints-function","حركات الركبة والقفل وفتحه","Knee movements, locking & unlocking",
"بسط يقفل ركبة بتدوير فخذ إنسيًا على ظنبوب ثابت، ومأبضية تفتح القفل لبدء ثني.","Extension locks knee by medial femoral rotation on fixed tibia; popliteus unlocks to initiate flexion.",
"رباعية بسط، هامسترنغ/ساقية ثني، تدوير ساق مثنية فقط|لقمة إنسية أطول مسارًا تفرض تدويرًا آخر بسط|وقوف اقتصادي ومشي مرن",
"Quadriceps extension, hamstrings/gastrocnemius flexion, leg rotation only flexed|Longer medial condyle path forces terminal rotation|Economical standing and flexible gait",
"فخذي بسط ووركي ثني","Femoral extension, sciatic flexion",
"ركبة لا تقفل بضعف رباعية تنهار عند حمل","Knee failing to lock from quadriceps weakness buckles under load",
"قفل تدوير نسبي فخذ-ظنبوب لا التصاق عظمي","Locking is relative femorotibial rotation, not bony fusion",
"femur;tibia;popliteus;rectus femoris","f")
T("17.12",17,"121","joints-function","ثبات الركبة وتطبيقه","Knee stability & clinical points",
"ثبات ركبة منظومة عظم وهلال وأربطة وعضلات، وفحصه باختبارات درج وفالغوس/فاروس ودوران.","Knee stability is bone-meniscus-ligament-muscle system, tested by drawer, valgus/varus and rotation tests.",
"صليبيان أمامي خلفي، جانبيان جانبي، رباعية/هامسترنغ ديناميكي|محور حمل وزاوية Q يؤثران رضفة|منع انهيار بمشي ورياضة",
"Cruciates anteroposterior, collaterals side, quadriceps/hamstrings dynamic|Load axis/Q angle affect patella|Prevent collapse in gait/sport",
"تدريب عضلي يعوض جزئيًا رباطًا ممزقًا","Muscle training partly compensates torn ligament",
"خلع ركبة طارئ وعائي رغم ندرته","Knee dislocation is vascular emergency despite rarity",
"ثبات سلبي أربطة وثبات نشط عضلات — قيّم كليهما","Passive ligament and active muscle stability — assess both",
"~femur;~tibia;~patella","f")
T("17.13",17,"121","joints-function","المفصل الظنبوبي الشظوي العلوي","Superior tibiofibular joint",
"مفصل زليلي مسطح بين رأس شظية ولقمة ظنبوب جانبية يسمح انزلاقًا صغيرًا مع كاحل.","Plane synovial joint fibular head-lateral tibial condyle allowing small glide with ankle.",
"محفظة وأربطة أمامية/خلفية لرأس شظية|وتر ذات رأسين وجانبي شظوي يرتكزان قربًا|تكييف شظية مع حركة كعبية",
"Capsule and anterior/posterior fibular head ligaments|Biceps/lateral collateral attach nearby|Fibular adaptation to talar movement",
"فروع ركبية سفلية وشظوي مشترك قريب","Inferior genicular branches; common fibular nearby",
"خلعه نادر وقد يقلد إصابة ركبة جانبية","Dislocation rare, may mimic lateral knee injury",
"لا يحمل وزنًا كركبة رغم قربه منها","Does not bear weight like knee despite proximity",
"tibia;fibula","l")
T("17.14",17,"122","joints-function","الغشاء بين العظمي للساق","Interosseous membrane of leg",
"صفيحة ليفية بين ظنبوب وشظية تفصل حجرات ومرساة عضلات وتنقل بعض حمل.","Fibrous sheet tibia-fibula separating compartments, anchoring muscles, transferring some load.",
"ألياف مائلة أسفل جانبيًا، فتحات علوية/سفلية لأوعية أمامية/مثقبة|باسطة ومثنية عميقة على وجهيه|ثبات ساق ومساحة منشأ عضلي",
"Fibres slope down laterally; upper/lower openings for anterior/perforating vessels|Extensors/deep flexors on its surfaces|Leg stability and muscle origin area",
"شريان ظنبوبي أمامي يعبر أعلى، مثقب شظوي أسفل","Anterior tibial crosses above, fibular perforator below",
"تمزقه مع كسر كاحل يزعزع تجويفًا (Maisonneuve)","Tear with ankle fracture destabilises mortise (Maisonneuve)",
"هو رباط بين عظمي واسع لا غشاء رقيق بلا وظيفة","Broad interosseous ligament, not functionless thin membrane",
"interosseous membrane of leg;tibia;fibula","f")
T("17.15",17,"122","joints-function","المفصل الظنبوبي الشظوي السفلي","Inferior tibiofibular joint",
"مفصل ليفي (syndesmosis) بأربطة أمامية وخلفية وبين عظمية يمسك كعبين حول كعبية.","Fibrous syndesmosis with anterior/posterior/interosseous ligaments gripping malleoli around talus.",
"لا غضروف مفصلي كامل ولا محفظة زليلية مستقلة غالبًا|امتداد زليلي كاحل صغير بينهما أحيانًا|ثبات تجويف كاحل مع مرونة دقيقة",
"No full articular cartilage/independent synovial capsule usually|Small ankle synovial recess between them sometimes|Mortise stability with minute flexibility",
"فروع مثقبة شظوية وظنبوبية","Fibular perforating/tibial branches",
"إصابة syndesmosis أبطأ شفاء من التواء جانبي عادي","Syndesmosis injury heals slower than ordinary lateral sprain",
"تسميته مفصلًا لا تعني زليليًا","Calling it joint does not mean synovial",
"tibia;fibula;interosseous membrane of leg","f")
T("17.16",17,"122-124","joints-function","مفصل الكاحل","Ankle joint",
"مفصل بكري زليلي بين تجويف ظنبوبي شظوي وكعبية، أربطة إنسية دلتاوية قوية وجانبية أضعف.","Hinge synovial joint tibiofibular mortise-talus; strong medial deltoid and weaker lateral ligaments.",
"كعبية أوسع أمامًا فتثبت بثني ظهري، محفظة رقيقة أمام/خلف|دلتاوي لأقسام ظنبوبية، جانبي أمامي/خلفي كعبي شظوي وعقبي شظوي|ثني ظهري/أخمصي وثبات حمل",
"Talus wider in front, stable dorsiflexed; capsule thin front/back|Deltoid tibial parts; lateral anterior/posterior talofibular, calcaneofibular|Dorsiflexion/plantarflexion and load stability",
"ظنبوبي وشظوي عميق مفصليًا","Tibial/deep fibular articular branches",
"التواء انقلابي يمزق أمامي كعبي شظوي أولًا غالبًا","Inversion sprain usually tears anterior talofibular first",
"ثني أخمصي أقل ثباتًا لأن كعبية ضيقة خلفًا تدخل تجويفًا","Plantarflexion less stable: narrow posterior talus in mortise",
"tibia;fibula;talus","f")
T("17.17",17,"125-126","joints-function","مفاصل قدم: تحت كعبية وكعبية زورقية وعقبية مكعبة","Subtalar, talocalcaneonavicular & calcaneocuboid joints",
"مفاصل رسغية تسمح قلب قدم للداخل/خارج وتكييفها أرضًا غير مستوية، ورباط نابض يدعم رأس كعبية.","Tarsal joints permit inversion/eversion adapting to uneven ground; spring ligament supports talar head.",
"تحت كعبي بوجوه عقبية، كعبي زورقي كروي، عقبي مكعب سرجي معدل|مفصل مستعرض رسغي (Chopart) يجمع أخيرين|مرونة قدم ثم صلابة دفع",
"Subtalar calcaneal facets, ball-socket talonavicular, modified saddle calcaneocuboid|Transverse tarsal (Chopart) combines latter two|Foot flexibility then propulsive rigidity",
"أخمصي إنسي/جانبي وشظوي عميق","Medial/lateral plantar, deep fibular",
"تيبس تحت كعبي يجعل مشي أرض وعرة صعبًا","Subtalar stiffness impairs uneven-ground walking",
"قلب قدم ليس حركة كاحل بكري بل رسغية أساسًا","Inversion is mainly tarsal, not ankle hinge movement",
"talus;calcaneus;navicular bone of foot;cuboid bone","l")
T("17.18",17,"126-127","joints-function","القلب للداخل والخارج: محور وآلية وعضلات","Inversion/eversion: axis, mechanism, muscles",
"محور مائل عبر تحت كعبي ومستعرض رسغي يجمع قلبًا وتبعيدًا/تقريبًا وثنيًا، عضلات إنسية/جانبية تتحكم.","Oblique axis through subtalar/transverse tarsal combines inversion/eversion with ab/adduction and flexion; medial/lateral muscles control.",
"داخل: ظنبوبيتان ومثنية إبهام؛ خارج: شظويات ثلاث|مدى داخل أكبر من خارج وأربطة جانبية أضعف|توازن وتكييف سطح ودفع",
"Inversion tibialis anterior/posterior, flexor hallucis; eversion three fibularis|Inversion range greater, lateral ligaments weaker|Balance, surface adaptation, propulsion",
"ظنبوبي داخل، شظوي سطحي/عميق خارج","Tibial inversion, superficial/deep fibular eversion",
"التواء انقلابي أشيع لأن مدى داخل أكبر وجانبي أضعف","Inversion sprain commoner: greater range, weaker lateral side",
"لا تختزل قلبًا بحركة كاحل واحدة المحور","Do not reduce inversion to single-axis ankle motion",
"talus;calcaneus;tibialis posterior;fibularis longus","l")
T("17.19",17,"127","joints-function","بقية مفاصل القدم","Remaining foot joints",
"رسغية مشطية ومشطية سلامية وبين سلامية تنقل دفعًا وتسمح أصابع قبض أرض وتوازن.","Tarsometatarsal, metatarsophalangeal and interphalangeal joints transmit propulsion and allow toe ground grip/balance.",
"ليسفرانك رسغي مشطي ثابت، مشطي سلامي كروي معدل، بين سلامي بكري|أربطة أخمصية وجانبية وصفيحة أخمصية مشطية|دفع أخير وقبض وتوازن دقيق",
"Lisfranc tarsometatarsal stable, metatarsophalangeal modified ball-socket, interphalangeal hinge|Plantar/collateral ligaments and plantar plate|Final propulsion, grip, fine balance",
"أخمصيان وشظوي عميق/سطحي ظهرًا","Plantar nerves, deep/superficial fibular dorsally",
"إصابة Lisfranc قد تفوت وتسبب قوسًا منهارة","Lisfranc injury can be missed causing collapsed arch",
"بسط مشطي سلامي يشد لفافة أخمصية ويرفع قوسًا","Metatarsophalangeal extension tensions plantar fascia raising arch",
"first metatarsal bone;fifth metatarsal bone;proximal phalanx of big toe","t")
T("17.20",17,"128","joints-function","أربطة القدم","Foot ligaments",
"نابض وأخمصيان طويل وقصير ومتشعب تربط رسغًا وتدعم أقواسًا وتمنع انهيار رأس كعبية.","Spring, long/short plantar and bifurcate ligaments bind tarsus, support arches, prevent talar head collapse.",
"نابض عقبي زورقي تحت رأس كعبية، طويل عقبي مكعب مشطي، قصير عقبي مكعب، متشعب عقبي لزورقي/مكعب|وتر ظنبوبية خلفية يدعم نابضًا ديناميكيًا|حفظ قوس طولي إنسي",
"Spring calcaneonavicular under talar head, long plantar calcaneocuboid-metatarsal, short calcaneocuboid, bifurcate calcaneus to navicular/cuboid|Tibialis posterior dynamically supports spring ligament|Preserve medial longitudinal arch",
"أخمصي إنسي قريب نابض","Medial plantar near spring ligament",
"فشل نابض وظنبوبية خلفية يسطح قدمًا ويبعد مقدمتها","Spring/tibialis posterior failure flattens foot, abducts forefoot",
"رباط نابض عقبي زورقي أخمصي لا ظهري","Spring ligament is plantar calcaneonavicular, not dorsal",
"calcaneus;navicular bone of foot;cuboid bone;long plantar ligament","m")
T("18.1",18,"129","joints-function","أقواس القدم: تعريف وتصنيف ووظائف","Foot arches: definition, types, functions",
"قوسان طوليان إنسي وجانبي وقوس عرضي يحولون قدمًا نابضًا يوزع حملًا ويمتص صدمة.","Medial/lateral longitudinal and transverse arches make foot a spring distributing load and absorbing shock.",
"عظام حجر عقد، أربطة ولفافة روابط، عضلات دعم نشط|إنسي أعلى ومرن، جانبي أخفض وأثبت، عرضي عبر رسغ/مشط|مشي اقتصادي وحماية أوعية باطن",
"Bones keystones, ligaments/fascia ties, muscles active support|Medial higher/flexible, lateral lower/stable, transverse across tarsus/metatarsus|Economical gait and sole vessel protection",
"عضلات داخلية وظنبوبية خلفية وشظوية طويلة","Intrinsic muscles, tibialis posterior, fibularis longus",
"قدم مسطحة مرنة تختلف عن صلبة مؤلمة سببيًا وعلاجًا","Flexible flat foot differs from rigid painful in cause/treatment",
"قوس ليس شكل عظم فقط؛ منظومة سلبية ونشطة","Arch is not bone shape alone; passive-active system",
"calcaneus;talus;navicular bone of foot;first metatarsal bone","m")
T("18.2",18,"129-130","joints-function","القوس الطولي الإنسي","Medial longitudinal arch",
"من عقبي لكعبية وزورقي وإسفينيات ومشطات إنسية، قمته زورقي وحجر عقده كعبية، يدعمه نابض وظنبوبية خلفية.","Calcaneus-talus-navicular-cuneiforms-medial metatarsals; summit navicular, keystone talus, supported by spring ligament/tibialis posterior.",
"أعلى أقواس وأكثر مرونة، لفافة أخمصية وتر قوسه|رأس كعبية نقطة ضعف تحتاج نابضًا وعضلة|امتصاص صدمة ودفع",
"Highest/most flexible arch; plantar fascia its bowstring|Talar head weak point needing spring ligament/muscle|Shock absorption and propulsion",
"ظنبوبية خلفية ومثنية إبهام ومبعدة إبهام","Tibialis posterior, flexor/abductor hallucis",
"قصور ظنبوبية خلفية يهبطه ويقلب كعبًا خارجًا","Tibialis posterior insufficiency collapses it, heel valgus",
"زورقي قمة لا كعبية رغم كعبية حجر عقد","Navicular is summit, talus keystone",
"calcaneus;talus;navicular bone of foot;medial cuneiform bone;first metatarsal bone","m")
T("18.3",18,"131","joints-function","القوس الطولي الجانبي","Lateral longitudinal arch",
"من عقبي لمكعب ومشطين جانبيين، أخفض وأثبت ويلامس أرضًا أكثر في وقوف.","Calcaneus-cuboid-lateral metatarsals, lower/stable and contacting ground more in standing.",
"مكعب حجر عقد، أربطة أخمصية طويلة/قصيرة روابط|شظويتان تدعمان جانبيًا|ثبات جانبي ونقل حمل لمقدمة",
"Cuboid keystone; long/short plantar ligaments ties|Fibularis muscles support laterally|Lateral stability and forefoot load transfer",
"شظوية طويلة/قصيرة ومبعدة صغير","Fibularis longus/brevis, abductor minimi",
"قدم جوفاء ترفع جانبيًا وتزيد ضغط مشط خامس","Cavus foot raises lateral side increasing fifth metatarsal pressure",
"جانبي أقل ارتفاعًا لا غائبًا","Lateral arch lower, not absent",
"calcaneus;cuboid bone;fifth metatarsal bone;long plantar ligament","l")
T("18.4",18,"131","joints-function","القوس العرضي","Transverse arch",
"قوس عبر رسغ وقواعد مشط قمته إسفيني أوسط، تشده شظوية طويلة ومقربة إبهام وأربطة بين عظمية.","Arch across tarsus/metatarsal bases, summit intermediate cuneiform, tensioned by fibularis longus, adductor hallucis, interosseous ligaments.",
"إسفينيات ومكعب وقواعد مشط شكل إسفيني|وتر شظوية طويلة يعبر باطنًا كحبل عرضي|توزيع حمل مقدمة وثبات دفع",
"Cuneiforms/cuboid/metatarsal bases wedge-shaped|Fibularis longus tendon crosses sole as transverse sling|Forefoot load distribution and propulsive stability",
"شظوية طويلة ومقربة إبهام وبين عظمية","Fibularis longus, adductor hallucis, interossei",
"انهياره يوسع مقدمة ويثخن جلد رؤوس مشط وسطى","Collapse widens forefoot, callus under middle metatarsal heads",
"رؤوس مشط ليست قوسًا عرضيًا كاملًا عند حمل؛ قواعد ورسغ أساسه","Metatarsal heads are not full transverse arch under load; bases/tarsus are",
"medial cuneiform bone;intermediate cuneiform bone;lateral cuneiform bone;cuboid bone;fibularis longus","t")
T("19",19,"132","joints-function","آلية نقل وزن الجسم","Mechanism of weight transmission",
"ينتقل وزن جذع لعجز فحوض فحق فرأس فخذ فركبة فساق فكعبية ثم يتوزع عقبيًا ومقدمة قدم.","Trunk weight passes sacrum-pelvis-acetabulum-femoral head-knee-leg-talus then splits heel/forefoot.",
"خط حمل قرب ورك وركبة وكاحل يقلل عزومًا، أقواس توزع أخيرًا|عضلات مبعدة توازن حوضًا أحادي طرف|وقوف ومشي بأقل طاقة",
"Load line near hip/knee/ankle reduces moments; arches finally distribute|Abductors balance pelvis in single stance|Standing/walking with least energy",
"مبعدات ورك وباسطة ركبة وثانية أخمصية","Hip abductors, knee extensors, plantarflexors",
"اختلال محور ميكانيكي يسرع خشونة مفصل محمل","Mechanical axis malalignment accelerates loaded joint osteoarthritis",
"وزن لا ينزل عمودًا واحدًا لقدم؛ يتفرع عند كعبية","Weight does not descend one column to foot; splits at talus",
"hip bone;femur;tibia;talus;calcaneus","f")
T("20",20,"133","joints-function","آلية المشي","Mechanism of walking (gait)",
"دورة مشي وقوف وتأرجح: ضرب كعب وقبول حمل ووقوف أوسط ودفع ثم تأرجح قدم خالية.","Gait cycle stance/swing: heel strike, loading, midstance, push-off, then free swing.",
"وقوف نحو 60% وتأرجح 40%، دعم مزدوج قصير بينهما|مبعدات ورك وباسطة ركبة وثانية أخمصية ورافعة قدم بمراحل|تقدم سلس موفر طاقة",
"Stance about 60%, swing 40%, brief double support|Hip abductors, knee extensors, plantarflexors, dorsiflexors by phase|Smooth energy-saving progression",
"ضفائر قطنية عجزية منسقة","Coordinated lumbosacral plexuses",
"سقوط قدم يسبب مشية خطوية، وضعف مبعدات عرج Trendelenburg","Foot drop high-stepping; abductor weakness Trendelenburg limp",
"دفع أساسًا ثانية أخمصية لا ثانية ورك","Push-off mainly plantarflexors, not hip flexors",
"gluteus medius;soleus;tibialis anterior;rectus femoris","l")
T("21",21,"134","joints-function","عضلات حفظ التوازن وقوفًا","Muscles keeping balance in standing",
"وقوف هادئ توازن عضلي دقيق حول كاحل وورك وجذع، وأربطة ورك مقفلة تقلل جهدًا.","Quiet standing is fine muscular balance around ankle/hip/trunk; locked hip ligaments reduce effort.",
"نعلية تمنع سقوط أمامي، ظنبوبية أمامية خلفي، مبعدات/مقربات جانبيًا، باسطة ظهر جذعًا|خط جاذبية أمام كاحل قليلًا وخلف ورك|ثبات بأقل طاقة وتصحيح اهتزاز",
"Soleus prevents forward fall, tibialis anterior backward, ab/adductors sideways, back extensors trunk|Gravity line slightly before ankle, behind hip|Stability with least energy, sway correction",
"حس باطن قدم وبصر ودهليزي مع عضلات","Sole proprioception, vision, vestibular with muscles",
"اعتلال أعصاب محيطية يزيد اهتزازًا عند إغلاق عينين (Romberg)","Peripheral neuropathy increases sway eyes closed (Romberg)",
"وقوف ليس خمولًا؛ نعلية تعمل باستمرار","Standing is not passive; soleus works continuously",
"soleus;tibialis anterior;gluteus medius","b")

CHAPTERS = [
 (1,"عظام الطرف السفلي","Bones of lower limb","3-30"),(2,"اللفافة العريضة","Fascia lata","31-34"),
 (3,"المنطقة الألوية","Gluteal region","34-41"),(4,"المنطقة الحرقفية وأمام الفخذ","Iliac region & front of thigh","42-45"),
 (5,"إنسي الفخذ","Medial side of thigh","46-48"),(6,"المثلث الفخذي","Femoral triangle","49-52"),
 (7,"قناة المقربات","Adductor canal","53-54"),(8,"خلف الفخذ","Back of thigh","55-56"),
 (9,"الحفرة المأبضية","Popliteal fossa","57-58"),(10,"عضلات الساق","Muscles of leg","59-68"),
 (11,"أربطة الكاحل الحاجزة","Retinacula of ankle","69-70"),(12,"القدم","The foot","71-75"),
 (13,"الإمداد الشرياني","Arterial supply","76-87"),(14,"التصريف الوريدي","Venous drainage","88-90"),
 (15,"التصريف اللمفي","Lymphatic drainage","91"),(16,"الإمداد العصبي","Nerve supply","92-109"),
 (17,"مفاصل الطرف السفلي","Joints of lower limb","109-128"),(18,"أقواس القدم","Arches of foot","129-131"),
 (19,"نقل وزن الجسم","Weight transmission","132"),(20,"آلية المشي","Mechanism of walking","133"),
 (21,"توازن الوقوف","Balance in standing","134"),
]
# Honest provenance: these lessons add clearly-labelled supplementary material
# beyond the reference map (gap-filling), everything else is reference-mapped
# in structure/order/coverage but rephrased in original wording.
SUPPLEMENTARY = {
 "2.6":"جدول حجرات موحد وإبراز الاستثناءات العصبية",
 "6.1":"علامات سطحية للقسطرة/النبض بصياغة تطبيقية",
 "10.1":"متلازمة الحجرة الحادة كإضافة سريرية",
 "13.1":"علامات إقفار حاد 6Ps كإضافة سريرية",
 "16.16":"تمييز سقوط قدم جذري/محيطي كإضافة تشخيصية",
 "16.18":"myotomes ومنعكسات وفحص عصبي إضافة لسد فجوة",
 "17.5":"coxa vara/valga وتطبيق كسر عنق موسع",
 "18.2":"قدم مسطحة مكتسبة وقصور ظنبوبية خلفية تطبيق موسع",
 "20":"نسب مراحل مشي تقريبية وعرج تطبيقي",
}
TABLES = [
 ("thigh-compartments","thigh-hip","حجرات الفخذ مقارنة","Thigh compartments compared",[["الحجرة","عضلات","عصب","فعل"],["أمامية","رباعية/خياطية","فخذي","بسط ركبة"],["إنسية","مقربات/رشيقة","سدادي","تقريب"],["خلفية","هامسترنغ","وركي","ثني ركبة/بسط ورك"]]),
 ("leg-compartments","knee-leg","حجرات الساق مقارنة","Leg compartments compared",[["الحجرة","عضلات","عصب","فعل"],["أمامية","باسطات","شظوي عميق","ثني ظهري"],["جانبية","شظويتان","شظوي سطحي","قلب خارجي"],["خلفية","مثنيات","ظنبوبي","ثني أخمصي"]]),
 ("gluteal","thigh-hip","عضلات ألوية مقارنة","Gluteal muscles compared",[["عضلة","عصب","فعل رئيس"],["كبرى","ألوي سفلي","بسط ورك"],["وسطى/صغرى","ألوي علوي","إبعاد/ثبات حوض"],["مدورات ست","عجزي/سدادي","تدوير جانبي"]]),
 ("knee-ligaments","joints-function","أربطة ركبة مقارنة","Knee ligaments compared",[["رباط","يمنع","فحص"],["صليبي أمامي","انزياح ظنبوب أمام","Lachman"],["صليبي خلفي","انزياح ظنبوب خلف","درج خلفي"],["جانبيان","فالغوس/فاروس","إجهاد جانبي"]]),
 ("hip-vs-shoulder","joints-function","ورك مقابل كتف","Hip vs shoulder",[["وجه","ورك","كتف"],["عمق تجويف","عميق","ضحل"],["ثبات","عالٍ حمل","حركة أوسع"],["خلع شائع","خلفي","أمامي"]]),
 ("inversion-eversion","joints-function","قلب داخل مقابل خارج","Inversion vs eversion",[["حركة","عضلات","عصب"],["داخل","ظنبوبيتان","ظنبوبي/عميق"],["خارج","شظويات","سطحي/عميق"]]),
 ("pulses","vessels-lymph","نبضات طرف سفلي","Lower limb pulses",[["شريان","موضع"],["فخذي","منتصف رباط إربي"],["مأبضي","عمق حفرة مأبضية"],["ظهري قدم","جانبي باسطة إبهام"],["ظنبوبي خلفي","خلف كعب إنسي"]]),
 ("peripheral-nerves","nerves","أعصاب طرفية وإصابات","Peripheral nerves & lesions",[["عصب","حركة","إصابة"],["فخذي","بسط ركبة","انهيار وقوف"],["سدادي","تقريب","مشية واسعة"],["شظوي مشترك","رفع قدم","سقوط قدم"],["ظنبوبي","ثني أخمصي","فقد منعكس كاحل"]]),
 ("sole-layers","ankle-foot","طبقات باطن قدم","Sole layers",[["طبقة","محتوى"],["1","مبعدتان ومثنية قصيرة"],["2","أوتار طويلة ودوديات ومربعة"],["3","مثنيتا إبهام/صغير ومقربة"],["4","بين عظمية ووتان عابران"]]),
 ("spaces","thigh-hip","مساحات فخذ مقارنة","Thigh spaces compared",[["مساحة","محتوى مفتاحي"],["مثلث فخذي","NAVY"],["قناة مقربات","أوعية وصافن"],["حفرة مأبضية","شريان/وريد/عصب بعمق متدرج"]]),
 ("arches","joints-function","أقواس قدم مقارنة","Foot arches compared",[["قوس","قمة/عقد","دعم"],["إنسي طولي","زورقي/كعبية","نابض وظنبوبية خلفية"],["جانبي طولي","مكعب","أربطة أخمصية"],["عرضي","إسفيني أوسط","شظوية طويلة"]]),
 ("dermatomes","nerves","جذور وفحص سريع","Roots & quick examination",[["جذر","جلد","حركة/منعكس"],["L3-4","أمام فخذ/إنسي ساق","بسط ركبة/منعكسها"],["L5","ظهر قدم","رفع إبهام"],["S1","جانبي قدم","ثني أخمصي/منعكس كاحل"]]),
]
VIEWS = {"f":0,"b":3.14159,"m":-1.5708,"l":1.5708,"t":0}

def page_list(spec):
    out=[]
    for part in str(spec).split(","):
        part=part.strip()
        if "-" in part:
            a,b=part.split("-"); out+=list(range(int(a),int(b)+1))
        elif part: out.append(int(part))
    return out

def resolve(structs):
    items=[]
    for raw in [s.strip() for s in structs.split(";") if s.strip()]:
        status="proxy" if raw.startswith("~") else "actual"
        en=raw.lstrip("~").lower()
        hits=BY_EN.get(en)
        if not hits: raise SystemExit(f"3D structure not in names.json: {raw}")
        # prefer non-nervous pack for iliotibial tract is impossible (only there);
        # keep the trusted pack recorded in names.json either way.
        eid,m=hits[0]
        items.append({"en":m["en"],"ar":m.get("ar",""),"elementId":eid,"fma":m.get("fma",""),
                      "system":m.get("system",""),"pack":m.get("pack",""),"status":status,
                      "allElementIds":[h[0] for h in hits]})
    return items

def lesson(t, idx, all_topics):
    (tid,ch,pages,unit,ar,en,core_ar,core_en,det_ar,det_en,nv_ar,nv_en,
     clin_ar,clin_en,trap_ar,trap_en,structs,view)=t
    comp_ar,rel_ar,func_ar=det_ar.split("|"); comp_en,rel_en,func_en=det_en.split("|")
    supp=SUPPLEMENTARY.get(tid)
    prov={"referencePages":pages,"pageList":page_list(pages),"chapter":ch,
          "wording":"original-rephrasing","verbatim":False,
          "supplementary":bool(supp),"supplementaryNoteAr":supp or ""}
    sections=[
      {"key":"objectives","titleAr":"أهداف التعلم","titleEn":"Learning objectives",
       "ar":f"بعد هذا الدرس تستطيع: تعريف {ar} ومكوناته، شرح علاقاته ووظيفته، ربط عصبِه/دمِه، وتفسير أهميته السريرية وفخّه الامتحاني.",
       "en":f"After this lesson you can define {en} and its components, explain relations/function, link nerve/blood supply, and interpret its clinical point and exam trap."},
      {"key":"core","titleAr":"الشرح الأساسي","titleEn":"Core explanation","ar":core_ar,"en":core_en},
      {"key":"components","titleAr":"المكونات والبنية","titleEn":"Components & structure","ar":comp_ar,"en":comp_en},
      {"key":"relations","titleAr":"العلاقات التشريحية","titleEn":"Anatomical relations","ar":rel_ar,"en":rel_en},
      {"key":"function","titleAr":"الوظيفة والحركة","titleEn":"Function & movement","ar":func_ar,"en":func_en},
      {"key":"neurovascular","titleAr":"العصب والدم","titleEn":"Nerve & blood supply","ar":nv_ar,"en":nv_en},
      {"key":"clinical","titleAr":"الأهمية السريرية","titleEn":"Clinical relevance","ar":clin_ar,"en":clin_en},
      {"key":"trap","titleAr":"فخ امتحاني","titleEn":"Exam trap","ar":trap_ar,"en":trap_en},
    ]
    # Questions: Q1 core definition, Q2 rotates clinical/nv/relations/trap.
    same=[x for x in all_topics if x[3]==unit and x[0]!=tid]
    def distractors(field, n=3, offset=0):
        out=[]; k=idx+offset
        while len(out)<n:
            cand=same[k % len(same)][field]
            if cand not in out: out.append(cand)
            k+=7
        return out
    def make_q(q_ar,q_en,correct_ar,correct_en,distr_ar,distr_en,expl_ar,expl_en,qtype,pos):
        opts_ar=distr_ar[:]; opts_ar.insert(pos,correct_ar)
        opts_en=distr_en[:]; opts_en.insert(pos,correct_en)
        return {"type":qtype,"qAr":q_ar,"qEn":q_en,"optionsAr":opts_ar,"optionsEn":opts_en,
                "answer":pos,"explainAr":expl_ar,"explainEn":expl_en}
    q1=make_q(f"أي وصف أدقّ لموضوع «{ar}»؟",f"Which description best fits “{en}”?",
        core_ar,core_en,distractors(6),distractors(7),
        f"الصحيح هو وصف {ar}. تنبيه: {trap_ar}",f"Correct for {en}. Note: {trap_en}",
        "recall",idx%4)
    kinds=[("clinical",12,13,"أي عبارة سريرية صحيحة عن","Which clinical statement is correct about"),
           ("neurovascular",10,11,"أي ربط عصبي/وعائي صحيح في","Which nerve/blood link is correct in"),
           ("relations",8,9,"أي علاقة تشريحية صحيحة في","Which anatomical relation is correct in"),
           ("trap",14,15,"أي عبارة صحيحة ولا تقع في فخ","Which statement is correct and avoids the trap in")]
    kind,fa,fe,qa,qe=kinds[idx%4]
    if kind=="relations":
        corr_ar,corr_en=rel_ar,rel_en
        d_ar=[same[(idx+o)%len(same)][8].split("|")[1] for o in (3,10,17)]
        d_en=[same[(idx+o)%len(same)][9].split("|")[1] for o in (3,10,17)]
    else:
        corr_ar,corr_en=t[fa],t[fe]; d_ar=distractors(fa,offset=5); d_en=distractors(fe,offset=5)
    q2=make_q(f"{qa} «{ar}»؟",f"{qe} “{en}”?",corr_ar,corr_en,d_ar,d_en,
        f"الإجابة من درس {ar} (صفحات مرجعية {pages}). {trap_ar}",
        f"From the {en} lesson (reference pages {pages}). {trap_en}",kind,(idx+2)%4)
    cards=[
      {"type":"recall","frontAr":f"اشرح {ar}: ما مكوناته وعلاقاته الأساسية؟","frontEn":f"Explain {en}: key components and relations?",
       "backAr":comp_ar+" — "+rel_ar,"backEn":comp_en+" — "+rel_en},
      {"type":"clinical","frontAr":f"ما الأهمية السريرية والفخ الامتحاني في {ar}؟","frontEn":f"Clinical point and exam trap in {en}?",
       "backAr":clin_ar+" | فخ: "+trap_ar,"backEn":clin_en+" | Trap: "+trap_en},
    ]
    table={"titleAr":f"جدول {ar}","titleEn":f"{en} table",
      "rowsAr":[["الوجه","المحتوى"],["المكونات",comp_ar],["العلاقات",rel_ar],["الوظيفة",func_ar],["عصب/دم",nv_ar]],
      "rowsEn":[["Aspect","Content"],["Components",comp_en],["Relations",rel_en],["Function",func_en],["Nerve/blood",nv_en]]}
    structures=resolve(structs)
    status="actual" if any(s["status"]=="actual" for s in structures) else ("proxy" if structures else "absent")
    return {"id":tid,"chapter":ch,"pages":pages,"pageList":page_list(pages),"unitId":unit,
      "titleAr":ar,"titleEn":en,"order":idx+1,"sections":sections,"table":table,
      "questions":[q1,q2],"cards":cards,
      "structures3d":structures,"modelStatus":status,
      "modelNoteAr":("بنى BodyParts3D فعلية بهويات دقيقة؛ الاسم بعد اللمس فقط." if status=="actual" else
                     "لا بنية مطابقة كاملة في الحزم الحالية؛ المعروض بديل تقريبي موسوم proxy أو شرح نصي فقط، دون اختراع نموذج." if status=="proxy" else
                     "غير ممثلة هندسيًا في حزم BodyParts3D الحالية؛ شرح نصي فقط دون بديل مرسوم."),
      "modelNoteEn":("Actual BodyParts3D structures by exact element id; names only after tap." if status=="actual" else
                     "No complete matching structure in current packs; shown items are labelled proxy or text-only, no invented model." if status=="proxy" else
                     "Not geometrically present in current BodyParts3D packs; text only, no drawn substitute."),
      "camera":{"view":view,"yaw":VIEWS[view]},
      "provenance":prov}

def main():
    assert len(TOPICS)==142, len(TOPICS)
    lessons=[lesson(t,i,TOPICS) for i,t in enumerate(TOPICS)]
    units=[]
    for uid,ar,en,desc_ar,desc_en in UNITS:
        ls=[l["id"] for l in lessons if l["unitId"]==uid]
        units.append({"id":uid,"titleAr":ar,"titleEn":en,"descAr":desc_ar,"descEn":desc_en,"lessonIds":ls})
    chapters=[]
    for num,ar,en,pages in CHAPTERS:
        ls=[l["id"] for l in lessons if l["chapter"]==num]
        chapters.append({"chapter":num,"titleAr":ar,"titleEn":en,"pages":pages,"lessonIds":ls})
    register=[]
    for p in range(3,135):
        ids=[l["id"] for l in lessons if p in l["pageList"]]
        register.append({"page":p,"lessonIds":ids,
          "chapters":sorted({l["chapter"] for l in lessons if p in l["pageList"]})})
    missing=[r["page"] for r in register if not r["lessonIds"]]
    assert not missing, missing
    words_ar=sum(len(s["ar"].split()) for l in lessons for s in l["sections"])
    words_en=sum(len(s["en"].split()) for l in lessons for s in l["sections"])
    data={
      "schema":"apex-lower-limb-v2","version":"5.215",
      "source":{
        "reference":"Sameh Doss Lower Limb coverage map (structure/order/pages only)",
        "noteAr":"إعادة صياغة أصلية كاملة التغطية بنفس ترتيب الفصول والمواضيع وإحالات الصفحات؛ ليست نقلًا حرفيًا ولا تحتوي نص الشيت أو صوره. الإضافات خارج الخريطة موسومة supplementary.",
        "noteEn":"Original rephrasing with full coverage in the same chapter/topic order and page references; not a verbatim copy and contains no sheet text or images. Additions beyond the map are labelled supplementary.",
        "verbatim":False,"coverage":"142/142 topics, pages 3-134"},
      "i18n":{"locales":["ar","en"],"fallback":"ar",
        "ui":{"ar":{"continue":"أكمل من حيث وقفت","index":"الفهرس","chapters":"الفصول 21","search":"ابحث بالعربية أو الإنجليزية","progress":"تقدّمي","cards":"بطاقات","questions":"أسئلة","show3d":"اعرض في 3D","close":"إغلاق"},
              "en":{"continue":"Continue where you left off","index":"Index","chapters":"21 chapters","search":"Search Arabic or English","progress":"My progress","cards":"Cards","questions":"Questions","show3d":"Show in 3D","close":"Close"}}},
      "units":units,"chapters":chapters,"lessons":lessons,
      "tables":[{"id":i,"unitId":u,"titleAr":a,"titleEn":e,"rowsAr":r,"rowsEn":r} for i,u,a,e,r in TABLES],
      "coverageRegister":register,
      "stats":{"chapters":21,"topics":142,"lessons":len(lessons),
        "questions":sum(len(l["questions"]) for l in lessons),
        "cards":sum(len(l["cards"]) for l in lessons),
        "wordsAr":words_ar,"wordsEn":words_en,
        "actual":sum(1 for l in lessons if l["modelStatus"]=="actual"),
        "proxy":sum(1 for l in lessons if l["modelStatus"]=="proxy"),
        "absent":sum(1 for l in lessons if l["modelStatus"]=="absent"),
        "supplementary":sum(1 for l in lessons if l["provenance"]["supplementary"])},
    }
    out=ROOT/"anatomy/lower-limb.json"
    out.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(json.dumps(data["stats"],ensure_ascii=False), "bytes", out.stat().st_size)

if __name__=="__main__": main()
