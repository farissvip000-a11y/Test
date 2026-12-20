import fs from 'node:fs';
import {NodeIO, Document} from '@gltf-transform/core';
import {KHRDracoMeshCompression, EXTMeshoptCompression, KHRMeshQuantization} from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions([KHRDracoMeshCompression,EXTMeshoptCompression,KHRMeshQuantization])
 .registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});

// [file, baseName, en, ar, type]
const S=[
 // nerves
 ['nervous-lite.glb','Iliohypogastric nerve','iliohypogastric nerve','العصب الحرقفي الخثلي','عصب'],
 ['nervous-lite.glb','Genitofemoral nerve','genitofemoral nerve','العصب التناسلي الفخذي','عصب'],
 ['nervous-lite.glb','Femoral branch of genitofemoral nerve','femoral branch of genitofemoral nerve','الفرع الفخذي للعصب التناسلي الفخذي','عصب'],
 ['nervous-lite.glb','Genital branch of genitofemoral nerve','genital branch of genitofemoral nerve','الفرع التناسلي للعصب التناسلي الفخذي','عصب'],
 ['nervous-lite.glb','Lateral femoral cutaneous nerve','lateral femoral cutaneous nerve','العصب الجلدي الفخذي الوحشي','عصب'],
 ['nervous-lite.glb','Obturator nerve','obturator nerve','العصب السدادي','عصب'],
 ['nervous-lite.glb','Anterior branch of obturator nerve','anterior branch of obturator nerve','الفرع الأمامي للعصب السدادي','عصب'],
 ['nervous-lite.glb','Posterior branch of obturator nerve','posterior branch of obturator nerve','الفرع الخلفي للعصب السدادي','عصب'],
 ['nervous-lite.glb','Femoral nerve','femoral nerve','العصب الفخذي','عصب'],
 ['nervous-lite.glb','Anterior cutaneous branches of femoral nerve','anterior cutaneous branches of femoral nerve','الفروع الجلدية الأمامية للعصب الفخذي','عصب'],
 ['nervous-lite.glb','Saphenous nerve','saphenous nerve','العصب الصافن','عصب'],
 ['nervous-lite.glb','Infrapatellar branch of saphenous nerve','infrapatellar branch of saphenous nerve','الفرع تحت الرضفي للعصب الصافن','عصب'],
 ['nervous-lite.glb','Medial crural cutaneous branches of saphenous nerve','medial crural cutaneous branches of saphenous nerve','الفروع الجلدية الساقية الإنسية للعصب الصافن','عصب'],
 ['nervous-lite.glb','Superior gluteal nerve','superior gluteal nerve','العصب الألوي العلوي','عصب'],
 ['nervous-lite.glb','Posterior femoral cutaneous nerve','posterior femoral cutaneous nerve','العصب الجلدي الفخذي الخلفي','عصب'],
 ['nervous-lite.glb','Pudendal nerve','pudendal nerve','العصب الفرجي','عصب'],
 ['nervous-lite.glb','Nerve to piriformis muscle','nerve to piriformis','عصب العضلة الكمثرية','عصب'],
 ['nervous-lite.glb','Nerve to quadratus femoris muscle','nerve to quadratus femoris','عصب العضلة المربعة الفخذية','عصب'],
 ['nervous-lite.glb','Sciatic nerve','sciatic nerve','العصب الوركي','عصب'],
 ['nervous-lite.glb','Tibial nerve','tibial nerve','العصب الظنبوبي','عصب'],
 ['nervous-lite.glb','Medial sural cutaneous nerve','medial sural cutaneous nerve','العصب الجلدي الربلي الإنسي','عصب'],
 ['nervous-lite.glb','Sural nerve','sural nerve','العصب الربلي','عصب'],
 ['nervous-lite.glb','Medial plantar nerve','medial plantar nerve','العصب الأخمصي الإنسي','عصب'],
 ['nervous-lite.glb','Lateral plantar nerve','lateral plantar nerve','العصب الأخمصي الوحشي','عصب'],
 ['nervous-lite.glb','Common fibular nerve','common fibular nerve','العصب الشظوي المشترك','عصب'],
 ['nervous-lite.glb','Sural communicating branch of common fibular nerve','sural communicating branch of common fibular nerve','الفرع الموصّل الربلي للعصب الشظوي المشترك','عصب'],
 ['nervous-lite.glb','Deep fibular nerve','deep fibular nerve','العصب الشظوي العميق','عصب'],
 ['nervous-lite.glb','Superficial fibular nerve','superficial fibular nerve','العصب الشظوي السطحي','عصب'],
 ['nervous-lite.glb','Medial dorsal cutaneous nerve of foot','medial dorsal cutaneous nerve of foot','العصب الجلدي الظهري الإنسي للقدم','عصب'],
 ['nervous-lite.glb','Intermediate dorsal cutaneous nerve of foot','intermediate dorsal cutaneous nerve of foot','العصب الجلدي الظهري المتوسط للقدم','عصب'],
 // fascia / retinacula / bursae
 ['muscles-lite.glb','Fascia lata','fascia lata','اللفافة العريضة','لفافة'],
 ['muscles-lite.glb','Lateral femoral intermuscular septum','lateral femoral intermuscular septum','الحاجز بين العضلات الفخذي الوحشي','حاجز'],
 ['muscles-lite.glb','Medial femoral intermuscular septum','medial femoral intermuscular septum','الحاجز بين العضلات الفخذي الإنسي','حاجز'],
 ['muscles-lite.glb','Crural fascia','crural fascia','لفافة الساق','لفافة'],
 ['muscles-lite.glb','Superior extensor retinaculum of ankle','superior extensor retinaculum of ankle','القيد الباسط العلوي للكاحل','قيد'],
 ['muscles-lite.glb','Inferior extensor retinaculum of ankle','inferior extensor retinaculum of ankle','القيد الباسط السفلي للكاحل','قيد'],
 ['muscles-lite.glb','Superior fibular retinaculum','superior fibular retinaculum','القيد الشظوي العلوي','قيد'],
 ['muscles-lite.glb','Inferior fibular retinaculum','inferior fibular retinaculum','القيد الشظوي السفلي','قيد'],
 ['muscles-lite.glb','Flexor retinaculum of ankle','flexor retinaculum of ankle','القيد القابض للكاحل','قيد'],
 ['muscles-lite.glb','Plantar aponeurosis','plantar aponeurosis','الصفاق الأخمصي','صفاق'],
 ['muscles-lite.glb','Suprapatellar bursa','suprapatellar bursa','الجراب فوق الرضفي','جراب'],
 ['muscles-lite.glb','Subcutaneous prepatellar bursa','subcutaneous prepatellar bursa','الجراب تحت الجلد أمام الرضفة','جراب'],
 ['muscles-lite.glb','Deep infrapatellar bursa','deep infrapatellar bursa','الجراب العميق تحت الرضفة','جراب'],
 ['muscles-lite.glb','Subcutaneous infrapatellar bursa','subcutaneous infrapatellar bursa','الجراب تحت الجلد تحت الرضفة','جراب'],
 ['muscles-lite.glb','Semimembranosus bursa','semimembranosus bursa','جراب العضلة نصف الغشائية','جراب'],
 ['muscles-lite.glb','(Iliopectineal bursa)','iliopectineal bursa','الجراب الحرقفي المشطي','جراب'],
 ['muscles-lite.glb','Medial patellar retinaculum','medial patellar retinaculum','القيد الرضفي الإنسي','قيد'],
 ['muscles-lite.glb','Lateral patellar retinaculum','lateral patellar retinaculum','القيد الرضفي الوحشي','قيد'],
 // joints / ligaments / menisci
 ['joints-lite.glb','Articular capsule of hip joint','articular capsule of hip joint','محفظة مفصل الورك','محفظة'],
 ['joints-lite.glb','Acetabular labrum','acetabular labrum','شفا الحق','غضروف'],
 ['joints-lite.glb','Descending part of iliofemoral ligament','descending part of iliofemoral ligament','الجزء النازل من الرباط الحرقفي الفخذي','رباط'],
 ['joints-lite.glb','Transverse part of iliofemoral ligament','transverse part of iliofemoral ligament','الجزء المستعرض من الرباط الحرقفي الفخذي','رباط'],
 ['joints-lite.glb','Pubofemoral ligament','pubofemoral ligament','الرباط العاني الفخذي','رباط'],
 ['joints-lite.glb','Ischiofemoral ligament','ischiofemoral ligament','الرباط الإسكي الفخذي','رباط'],
 ['joints-lite.glb','Ligament of head of femur','ligament of head of femur','رباط رأس الفخذ','رباط'],
 ['joints-lite.glb','Articular capsule of knee joint','articular capsule of knee joint','محفظة مفصل الركبة','محفظة'],
 ['joints-lite.glb','Superficial part of tibial collateral ligament','superficial part of tibial collateral ligament','الجزء السطحي من الرباط الجانبي الظنبوبي','رباط'],
 ['joints-lite.glb','Deep part of tibial collateral ligament','deep part of tibial collateral ligament','الجزء العميق من الرباط الجانبي الظنبوبي','رباط'],
 ['joints-lite.glb','Fibular collateral ligament','fibular collateral ligament','الرباط الجانبي الشظوي','رباط'],
 ['joints-lite.glb','Oblique popliteal ligament','oblique popliteal ligament','الرباط المأبضي المائل','رباط'],
 ['joints-lite.glb','Arcuate popliteal ligament','arcuate popliteal ligament','الرباط المأبضي القوسي','رباط'],
 ['joints-lite.glb','Medial meniscus','medial meniscus','الهلال الإنسي','هلال'],
 ['joints-lite.glb','Lateral meniscus','lateral meniscus','الهلال الوحشي','هلال'],
 ['joints-lite.glb','Anterior meniscotibial ligament (Medial meniscus)','anterior meniscotibial ligament of medial meniscus','الرباط الهلالي الظنبوبي الأمامي للهلال الإنسي','رباط'],
 ['joints-lite.glb','Posterior meniscotibial ligament (Medial meniscus)','posterior meniscotibial ligament of medial meniscus','الرباط الهلالي الظنبوبي الخلفي للهلال الإنسي','رباط'],
 ['joints-lite.glb','Anterior meniscotibial ligament (Lateral meniscus)','anterior meniscotibial ligament of lateral meniscus','الرباط الهلالي الظنبوبي الأمامي للهلال الوحشي','رباط'],
 ['joints-lite.glb','Posterior meniscotibial ligament (Lateral meniscus)','posterior meniscotibial ligament of lateral meniscus','الرباط الهلالي الظنبوبي الخلفي للهلال الوحشي','رباط'],
 ['joints-lite.glb','Anterior cruciate ligament','anterior cruciate ligament','الرباط الصليبي الأمامي','رباط'],
 ['joints-lite.glb','Posterior cruciate ligament','posterior cruciate ligament','الرباط الصليبي الخلفي','رباط'],
 ['joints-lite.glb','Transverse ligament of knee','transverse ligament of knee','الرباط المستعرض للركبة','رباط'],
 // arteries missing in BP3D
 ['vessels-lite.glb','Superior gluteal artery','superior gluteal artery','الشريان الألوي العلوي','شريان'],
 ['vessels-lite.glb','Inferior gluteal artery','inferior gluteal artery','الشريان الألوي السفلي','شريان'],
 ['vessels-lite.glb','Medial circumflex femoral artery','medial circumflex femoral artery','الشريان المنعطف الفخذي الإنسي','شريان'],
 ['vessels-lite.glb','Lateral circumflex femoral artery','lateral circumflex femoral artery','الشريان المنعطف الفخذي الوحشي','شريان'],
 // lymph nodes
 ['lymph.glb','Superomedial superficial inguinal nodes','superomedial superficial inguinal nodes','العقد الأربية السطحية العلوية الإنسية','عقدة لمفية'],
 ['lymph.glb','Superolateral superficial inguinal nodes','superolateral superficial inguinal nodes','العقد الأربية السطحية العلوية الوحشية','عقدة لمفية'],
 ['lymph.glb','Inferior superficial inguinal nodes','inferior superficial inguinal nodes','العقد الأربية السطحية السفلية','عقدة لمفية'],
 ['lymph.glb','(Proximal deep inguinal node)','proximal deep inguinal node','العقدة الأربية العميقة القريبة','عقدة لمفية'],
 ['lymph.glb','(Intermediate deep inguinal node)','intermediate deep inguinal node','العقدة الأربية العميقة المتوسطة','عقدة لمفية'],
 ['lymph.glb','Superficial popliteal nodes','superficial popliteal nodes','العقد المأبضية السطحية','عقدة لمفية'],
 ['lymph.glb','Deep popliteal nodes','deep popliteal nodes','العقد المأبضية العميقة','عقدة لمفية'],
 // skin regions (cutaneous supply surface, labelled region not dermatome)
 ['skin.glb','Gluteal region','gluteal region of skin','منطقة الجلد الألوية','منطقة جلد'],
 ['skin.glb','Anterior region of thigh','anterior region of thigh skin','منطقة جلد مقدمة الفخذ','منطقة جلد'],
 ['skin.glb','Posterior region of thigh','posterior region of thigh skin','منطقة جلد خلف الفخذ','منطقة جلد'],
 ['skin.glb','Anterior region of leg','anterior region of leg skin','منطقة جلد مقدمة الساق','منطقة جلد'],
 ['skin.glb','Posterior region of leg','posterior region of leg skin','منطقة جلد خلف الساق','منطقة جلد'],
 ['skin.glb','Dorsum of foot','dorsum of foot skin','جلد ظهر القدم','منطقة جلد'],
 ['skin.glb','Sole','sole of foot skin','جلد أخمص القدم','منطقة جلد'],
];
const COLORS={'عصب':[0.95,0.8,0.25],'لفافة':[0.75,0.85,0.95],'حاجز':[0.7,0.8,0.9],'قيد':[0.85,0.9,0.95],'صفاق':[0.8,0.88,0.95],'جراب':[0.6,0.85,0.9],'محفظة':[0.9,0.85,0.7],'رباط':[0.92,0.88,0.75],'هلال':[0.65,0.8,0.95],'غضروف':[0.65,0.8,0.95],'شريان':[0.85,0.25,0.25],'عقدة لمفية':[0.45,0.8,0.45],'منطقة جلد':[0.9,0.75,0.65]};
const docs={};
for(const f of [...new Set(S.map(s=>s[0]))]) docs[f]=await io.read('/tmp/za/'+f);
const out=new Document(); const buf=out.createBuffer(); const scene=out.createScene('lower-exact');
const meta=[]; let seq=0, tris=0; const missing=[];
for(const [file,base,en,ar,type] of S){
 for(const side of ['r','l']){
  const src=docs[file].getRoot().listNodes().find(n=>n.getName()===base+'.'+side && n.getMesh());
  if(!src){missing.push(base+'.'+side);continue;}
  seq++; const id='ZA'+String(seq).padStart(3,'0');
  const M=src.getWorldMatrix();
  const posArr=[],nrmArr=[],idxArr=[]; let vo=0;
  for(const prim of src.getMesh().listPrimitives()){
    const p=prim.getAttribute('POSITION'), n=prim.getAttribute('NORMAL'), ix=prim.getIndices();
    const pa=p.getArray(), na=n?n.getArray():null, ia=ix?ix.getArray():null;
    for(let v=0;v<p.getCount();v++){
      let x=pa[v*3],y=pa[v*3+1],z=pa[v*3+2];
      let wx=M[0]*x+M[4]*y+M[8]*z+M[12], wy=M[1]*x+M[5]*y+M[9]*z+M[13], wz=M[2]*x+M[6]*y+M[10]*z+M[14];
      // Z-Anatomy -> BodyParts3D raw frame: mirror x (side sign), y-0.06, z+0.10
      posArr.push(-wx, wy-0.06, wz+0.10);
      if(na){let a=na[v*3],b=na[v*3+1],c=na[v*3+2];
        let nx=M[0]*a+M[4]*b+M[8]*c, ny=M[1]*a+M[5]*b+M[9]*c, nz=M[2]*a+M[6]*b+M[10]*c;
        const l=Math.hypot(nx,ny,nz)||1; nrmArr.push(-nx/l,ny/l,nz/l);}
      else nrmArr.push(0,1,0);
    }
    if(ia) for(let t=0;t<ia.length;t+=3) idxArr.push(vo+ia[t],vo+ia[t+2],vo+ia[t+1]); // mirror flips winding
    else for(let t=0;t<p.getCount();t+=3) idxArr.push(vo+t,vo+t+2,vo+t+1);
    vo+=p.getCount();
  }
  tris+=idxArr.length/3;
  const col=COLORS[type]||[0.85,0.83,0.78];
  const colArr=new Float32Array(vo*3); for(let v=0;v<vo;v++) colArr.set(col,v*3);
  const prim=out.createPrimitive()
    .setAttribute('POSITION',out.createAccessor().setType('VEC3').setArray(new Float32Array(posArr)).setBuffer(buf))
    .setAttribute('NORMAL',out.createAccessor().setType('VEC3').setArray(new Float32Array(nrmArr)).setBuffer(buf))
    .setAttribute('COLOR_0',out.createAccessor().setType('VEC3').setArray(colArr).setBuffer(buf))
    .setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(idxArr)).setBuffer(buf));
  const node=out.createNode(id).setMesh(out.createMesh(id).addPrimitive(prim));
  scene.addChild(node);
  meta.push({id,en,ar:ar+' — '+(side==='r'?'يمين':'يسار'),side:side==='r'?'right':'left',type,sourceName:base+'.'+side,sourceFile:file});
 }
}
console.log('nodes',seq,'tris',tris,'missing',missing);
await io.write(process.argv[2],out);
fs.writeFileSync(process.argv[3],JSON.stringify(meta,null,1));
