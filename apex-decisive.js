(function(global) {
  "use strict";
  var VERSION = "5.205";
  var STATE_KEY = "decisive-state-v1";
  function isObj(v) {
    return v != null && typeof v === "object" && !Array.isArray(v);
  }
  function arr(v) {
    return Array.isArray(v) ? v : [];
  }
  function str(v) {
    return v == null ? "" : String(v);
  }
  function trim(v) {
    return str(v).trim();
  }
  function clamp(n, a, b) {
    n = Number(n);
    return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a;
  }
  function timeMs(v) {
    if (v == null || v === "") return 0;
    if (v instanceof Date) return v.getTime();
    var n = Number(v);
    return isFinite(n) ? n : Date.parse(String(v));
  }
  function hash(text) {
    var h = 2166136261;
    text = str(text);
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function citationOf(rec) {
    return isObj(rec && rec.citation) ? rec.citation : null;
  }
  function citeLabel(c) {
    if (!c) return "";
    var l = trim(c.label || c.title || c.sourceTitle || c.sourceId);
    if (l) return l;
    var loc = isObj(c.locator) ? c.locator : c;
    var rng = function(v) {
      var m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(trim(v));
      return m ? m[1] + "\u2013" + m[2] : null;
    };
    if (rng(loc.page)) return "\u0635\u0641\u062D\u0629 " + rng(loc.page);
    if (rng(loc.slide)) return "\u0634\u0631\u064A\u062D\u0629 " + rng(loc.slide);
    if (/^(?:[0-9]+[a-z]|[a-z][0-9]+|[a-z]+-[0-9]+|[ivxlcdm]+)$/i.test(trim(loc.page))) return "\u0635\u0641\u062D\u0629 " + trim(loc.page);
    if (/^(?:[0-9]+[a-z]|[a-z][0-9]+|[a-z]+-[0-9]+|[ivxlcdm]+)$/i.test(trim(loc.slide))) return "\u0634\u0631\u064A\u062D\u0629 " + trim(loc.slide);
    if (loc.page > 0) return "\u0635\u0641\u062D\u0629 " + Math.round(loc.page) + (loc.pageEnd > loc.page ? "\u2013" + Math.round(loc.pageEnd) : "");
    if (loc.slide > 0) return "\u0634\u0631\u064A\u062D\u0629 " + Math.round(loc.slide) + (loc.slideEnd > loc.slide ? "\u2013" + Math.round(loc.slideEnd) : "");
    if (loc.figure > 0 || /^[0-9]+[a-z]$/i.test(trim(loc.figure))) return "\u0634\u0643\u0644 " + trim(loc.figure) + (loc.figureEnd > loc.figure ? "\u2013" + Math.round(loc.figureEnd) : "");
    if (loc.table > 0 || /^[0-9]+[a-z]$/i.test(trim(loc.table))) return "\u062C\u062F\u0648\u0644 " + trim(loc.table) + (loc.tableEnd > loc.table ? "\u2013" + Math.round(loc.tableEnd) : "");
    if (loc.equation > 0 || trim(loc.equation)) return "\u0645\u0639\u0627\u062F\u0644\u0629 " + trim(loc.equation);
    if (loc.paragraph > 0) return "\u0641\u0642\u0631\u0629 " + Math.round(loc.paragraph);
    if (loc.line > 0) return "\u0633\u0637\u0631 " + Math.round(loc.line);
    if (loc.footnote > 0) return "\u062D\u0627\u0634\u064A\u0629 " + Math.round(loc.footnote);
    if (loc.reference > 0) return "\u0645\u0631\u062C\u0639 " + Math.round(loc.reference);
    if (loc.day > 0) return "\u064A\u0648\u0645 " + Math.round(loc.day);
    if (loc.week > 0) return "\u0623\u0633\u0628\u0648\u0639 " + Math.round(loc.week);
    if (loc.volume > 0) return "\u0645\u062C\u0644\u062F " + Math.round(loc.volume);
    if (loc.issue > 0) return "\u0639\u062F\u062F " + Math.round(loc.issue);
    if (rng(loc.lesson)) return "\u062F\u0631\u0633 " + rng(loc.lesson);
    if (rng(loc.unit)) return "\u0648\u062D\u062F\u0629 " + rng(loc.unit);
    if (loc.lesson > 0) return "\u062F\u0631\u0633 " + Math.round(loc.lesson);
    if (loc.question > 0) return "\u0633\u0624\u0627\u0644 " + Math.round(loc.question);
    if (loc.unit > 0 || /^[ivxlcdm]+$/i.test(trim(loc.unit))) return "\u0648\u062D\u062F\u0629 " + trim(loc.unit);
    if (loc.part > 0 || /^[ivxlcdm]+$/i.test(trim(loc.part))) return "\u062C\u0632\u0621 " + trim(loc.part);
    if (rng(loc.chapter)) return "\u0641\u0635\u0644 " + rng(loc.chapter);
    if (loc.chapter > 0 || /^(?:[ivxlcdm]+|[0-9]+[a-z])$/i.test(trim(loc.chapter))) return "\u0641\u0635\u0644 " + trim(loc.chapter) + (loc.chapterEnd > loc.chapter ? "\u2013" + trim(loc.chapterEnd) : "");
    if (trim(loc.section)) return "\u0642\u0633\u0645 " + (rng(loc.section) || trim(loc.section));
    if (loc.appendix > 0 || trim(loc.appendix)) return "\u0645\u0644\u062D\u0642 " + trim(loc.appendix);
    if (loc.session > 0) return "\u062C\u0644\u0633\u0629 " + Math.round(loc.session);
    if (loc.lecture > 0) return "\u0645\u062D\u0627\u0636\u0631\u0629 " + Math.round(loc.lecture);
    if (loc.chart > 0) return "\u0645\u062E\u0637\u0637 " + Math.round(loc.chart);
    if (loc.graph > 0) return "\u0631\u0633\u0645 \u0628\u064A\u0627\u0646\u064A " + Math.round(loc.graph);
    if (loc.diagram > 0) return "\u0631\u0633\u0645 \u062A\u0648\u0636\u064A\u062D\u064A " + Math.round(loc.diagram);
    if (loc.answer > 0) return "\u0625\u062C\u0627\u0628\u0629 " + Math.round(loc.answer);
    if (loc.option > 0) return "\u062E\u064A\u0627\u0631 " + Math.round(loc.option);
    if (loc.note > 0) return "\u0645\u0644\u0627\u062D\u0638\u0629 " + Math.round(loc.note);
    if (loc.book > 0) return "\u0643\u062A\u0627\u0628 " + Math.round(loc.book);
    if (loc.author > 0) return "\u0645\u0624\u0644\u0641 " + Math.round(loc.author);
    if (loc.edition > 0) return "\u0637\u0628\u0639\u0629 " + Math.round(loc.edition);
    if (loc.module > 0 || /^[a-z]$/i.test(trim(loc.module))) return "\u0648\u062D\u062F\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 " + trim(loc.module);
    if (loc.topic > 0) return "\u0645\u0648\u0636\u0648\u0639 " + Math.round(loc.topic);
    if (loc.verse > 0) return "\u0622\u064A\u0629 " + Math.round(loc.verse);
    if (loc.step > 0) return "\u062E\u0637\u0648\u0629 " + Math.round(loc.step);
    if (loc.phase > 0) return "\u0637\u0648\u0631 " + Math.round(loc.phase);
    if (loc.stage > 0) return "\u0645\u0631\u062D\u0644\u0629 " + Math.round(loc.stage);
    if (loc.level > 0) return "\u0645\u0633\u062A\u0648\u0649 " + Math.round(loc.level);
    if (loc.grade > 0) return "\u0635\u0641 " + Math.round(loc.grade);
    if (loc.term > 0 || loc.semester > 0) return "\u0641\u0635\u0644 \u062F\u0631\u0627\u0633\u064A " + Math.round(loc.term || loc.semester);
    if (loc.year > 0) return "\u0639\u0627\u0645 " + Math.round(loc.year);
    if (loc.month > 0) return "\u0634\u0647\u0631 " + Math.round(loc.month);
    if (loc.hour > 0) return "\u0633\u0627\u0639\u0629 " + Math.round(loc.hour);
    if (loc.image > 0) return "\u0635\u0648\u0631\u0629 " + Math.round(loc.image);
    if (loc.audio > 0) return "\u0645\u0642\u0637\u0639 \u0635\u0648\u062A\u064A " + Math.round(loc.audio);
    if (loc.video > 0) return "\u0641\u064A\u062F\u064A\u0648 " + Math.round(loc.video);
    if (loc.exercise > 0) return "\u062A\u0645\u0631\u064A\u0646 " + Math.round(loc.exercise);
    if (loc.activity > 0) return "\u0646\u0634\u0627\u0637 " + Math.round(loc.activity);
    if (loc.case > 0) return "\u062D\u0627\u0644\u0629 " + Math.round(loc.case);
    if (loc.example > 0) return "\u0645\u062B\u0627\u0644 " + Math.round(loc.example);
    if (loc.definition > 0) return "\u062A\u0639\u0631\u064A\u0641 " + Math.round(loc.definition);
    if (loc.row > 0) return "\u0635\u0641 " + Math.round(loc.row);
    if (loc.column > 0) return "\u0639\u0645\u0648\u062F " + Math.round(loc.column);
    if (loc.word > 0) return "\u0643\u0644\u0645\u0629 " + Math.round(loc.word);
    if (loc.file > 0 || trim(loc.file)) return "\u0645\u0644\u0641 " + trim(loc.file);
    if (loc.document > 0 || trim(loc.document)) return "\u0645\u0633\u062A\u0646\u062F " + trim(loc.document);
    if (loc.version > 0 || trim(loc.version)) return "\u0625\u0635\u062F\u0627\u0631 " + trim(loc.version);
    if (loc.citation > 0) return "\u0627\u0633\u062A\u0634\u0647\u0627\u062F " + Math.round(loc.citation);
    if (loc.source > 0) return "\u0645\u0635\u062F\u0631 " + Math.round(loc.source);
    if (loc.attachment > 0) return "\u0645\u0631\u0641\u0642 " + Math.round(loc.attachment);
    if (loc.supplement > 0 || trim(loc.supplement)) return "\u0645\u0644\u062D\u0642 " + trim(loc.supplement);
    if (loc.heading > 0 || trim(loc.heading)) return "\u0639\u0646\u0648\u0627\u0646 " + trim(loc.heading);
    if (loc.sheet > 0 || trim(loc.sheet)) return "\u0648\u0631\u0642\u0629 " + trim(loc.sheet);
    if (loc.cell > 0 || trim(loc.cell)) return "\u062E\u0644\u064A\u0629 " + trim(loc.cell);
    if (loc.tab > 0 || trim(loc.tab)) return "\u062A\u0628\u0648\u064A\u0628 " + trim(loc.tab);
    if (loc.bookmark > 0) return "\u0625\u0634\u0627\u0631\u0629 \u0645\u0631\u062C\u0639\u064A\u0629 " + Math.round(loc.bookmark);
    if (loc.highlight > 0) return "\u062A\u0645\u064A\u064A\u0632 " + Math.round(loc.highlight);
    if (loc.comment > 0) return "\u062A\u0639\u0644\u064A\u0642 " + Math.round(loc.comment);
    if (loc.bibliography > 0) return "\u0642\u0627\u0626\u0645\u0629 \u0645\u0631\u0627\u062C\u0639 " + Math.round(loc.bibliography);
    if (loc.block > 0) return "\u0643\u062A\u0644\u0629 " + Math.round(loc.block);
    if (loc.item > 0) return "\u0639\u0646\u0635\u0631 " + Math.round(loc.item);
    if (loc.entry > 0) return "\u0645\u062F\u062E\u0644 " + Math.round(loc.entry);
    if (loc.record > 0) return "\u0633\u062C\u0644 " + Math.round(loc.record);
    if (loc.field > 0 || trim(loc.field)) return "\u062D\u0642\u0644 " + trim(loc.field);
    if (loc.panel > 0) return "\u0644\u0648\u062D\u0629 " + Math.round(loc.panel);
    if (loc.box > 0) return "\u0645\u0631\u0628\u0639 " + Math.round(loc.box);
    if (loc.list > 0) return "\u0642\u0627\u0626\u0645\u0629 " + Math.round(loc.list);
    if (loc.point > 0) return "\u0646\u0642\u0637\u0629 " + Math.round(loc.point);
    if (loc.bullet > 0) return "\u0646\u0642\u0637\u0629 \u062A\u0639\u062F\u0627\u062F " + Math.round(loc.bullet);
    if (loc.caption > 0 || trim(loc.caption)) return "\u062A\u0639\u0644\u064A\u0642 \u062A\u0648\u0636\u064A\u062D\u064A " + trim(loc.caption);
    if (loc.tag > 0 || trim(loc.tag)) return "\u0648\u0633\u0645 " + trim(loc.tag);
    if (loc.category > 0 || trim(loc.category)) return "\u062A\u0635\u0646\u064A\u0641 " + trim(loc.category);
    if (loc.group > 0 || trim(loc.group)) return "\u0645\u062C\u0645\u0648\u0639\u0629 " + trim(loc.group);
    if (loc.set > 0) return "\u0645\u062C\u0645\u0648\u0639\u0629 " + Math.round(loc.set);
    if (loc.series > 0) return "\u0633\u0644\u0633\u0644\u0629 " + Math.round(loc.series);
    var extra188 = "view:\u0639\u0631\u0636,clip:\u0645\u0642\u0637\u0639,scene:\u0645\u0634\u0647\u062F,episode:\u062D\u0644\u0642\u0629,season:\u0645\u0648\u0633\u0645,photo:\u0635\u0648\u0631\u0629,endnote:\u062D\u0627\u0634\u064A\u0629 \u0623\u062E\u064A\u0631\u0629,folder:\u0645\u062C\u0644\u062F,card:\u0628\u0637\u0627\u0642\u0629,choice:\u0627\u062E\u062A\u064A\u0627\u0631,subject:\u0645\u0627\u062F\u0629,course:\u0645\u0642\u0631\u0631,exam:\u0627\u0645\u062A\u062D\u0627\u0646,quiz:\u0627\u062E\u062A\u0628\u0627\u0631,patient:\u0645\u0631\u064A\u0636,visit:\u0632\u064A\u0627\u0631\u0629,date:\u062A\u0627\u0631\u064A\u062E,rotation:\u062F\u0648\u0631\u0629 \u0633\u0631\u064A\u0631\u064A\u0629,ward:\u0639\u0646\u0628\u0631,bed:\u0633\u0631\u064A\u0631,room:\u063A\u0631\u0641\u0629,floor:\u0637\u0627\u0628\u0642,building:\u0645\u0628\u0646\u0649,hospital:\u0645\u0633\u062A\u0634\u0641\u0649,clinic:\u0639\u064A\u0627\u062F\u0629,lab:\u0645\u062E\u062A\u0628\u0631,result:\u0646\u062A\u064A\u062C\u0629,value:\u0642\u064A\u0645\u0629,reading:\u0642\u0631\u0627\u0621\u0629,measurement:\u0642\u064A\u0627\u0633,dose:\u062C\u0631\u0639\u0629,drug:\u062F\u0648\u0627\u0621,organ:\u0639\u0636\u0648,system:\u062C\u0647\u0627\u0632,region:\u0645\u0646\u0637\u0642\u0629,side:\u062C\u0647\u0629,surface:\u0633\u0637\u062D,border:\u062D\u062F,nerve:\u0639\u0635\u0628,artery:\u0634\u0631\u064A\u0627\u0646,vein:\u0648\u0631\u064A\u062F,muscle:\u0639\u0636\u0644\u0629,bone:\u0639\u0638\u0645,joint:\u0645\u0641\u0635\u0644,ligament:\u0631\u0628\u0627\u0637,tendon:\u0648\u062A\u0631,gland:\u063A\u062F\u0629,duct:\u0642\u0646\u0627\u0629,lobe:\u0641\u0635,segment:\u0642\u0637\u0627\u0639,layer:\u0637\u0628\u0642\u0629,membrane:\u063A\u0634\u0627\u0621,cavity:\u062A\u062C\u0648\u064A\u0641,opening:\u0641\u062A\u062D\u0629,canal:\u0642\u0646\u0627\u0629,tract:\u0645\u0633\u0644\u0643,pathway:\u0645\u0633\u0627\u0631,center:\u0645\u0631\u0643\u0632,nucleus:\u0646\u0648\u0627\u0629,cortex:\u0642\u0634\u0631\u0629,medulla:\u0644\u0628,ganglion:\u0639\u0642\u062F\u0629,plexus:\u0636\u0641\u064A\u0631\u0629,fascia:\u0644\u0641\u0627\u0641\u0629,septum:\u062D\u0627\u062C\u0632,valve:\u0635\u0645\u0627\u0645,chamber:\u062D\u062C\u0631\u0629,atrium:\u0623\u0630\u064A\u0646,ventricle:\u0628\u0637\u064A\u0646,bronchus:\u0642\u0635\u0628\u0629,alveolus:\u062D\u0648\u064A\u0635\u0644\u0629,nephron:\u0646\u0641\u0631\u0648\u0646,glomerulus:\u0643\u0628\u064A\u0628\u0629,tubule:\u0623\u0646\u0628\u0648\u0628,villus:\u0632\u063A\u0627\u0628\u0629,crypt:\u062E\u0628\u064A\u0629,follicle:\u062C\u0631\u064A\u0628,islet:\u062C\u0632\u064A\u0631\u0629,acinus:\u0639\u0646\u0628\u0629,lobule:\u0641\u0635\u064A\u0635,sinus:\u062C\u064A\u0628,fossa:\u062D\u0641\u0631\u0629,foramen:\u062B\u0642\u0628\u0629,meatus:\u0635\u0645\u0627\u062E,hiatus:\u0641\u0631\u062C\u0629,sulcus:\u062A\u0644\u0645,gyrus:\u062A\u0644\u0641\u064A\u0641,fig:\u0634\u0643\u0644,picture:\u0635\u0648\u0631\u0629,illustration:\u0631\u0633\u0645 \u062A\u0648\u0636\u064A\u062D\u064A,journal:\u0645\u062C\u0644\u0629,article:\u0645\u0642\u0627\u0644,paper:\u0648\u0631\u0642\u0629 \u0628\u062D\u062B\u064A\u0629,study:\u062F\u0631\u0627\u0633\u0629,trial:\u062A\u062C\u0631\u0628\u0629 \u0633\u0631\u064A\u0631\u064A\u0629,guideline:\u062F\u0644\u064A\u0644 \u0625\u0631\u0634\u0627\u062F\u064A,protocol:\u0628\u0631\u0648\u062A\u0648\u0643\u0648\u0644,age:\u0627\u0644\u0639\u0645\u0631,weight:\u0627\u0644\u0648\u0632\u0646,height:\u0627\u0644\u0637\u0648\u0644,bmi:\u0645\u0624\u0634\u0631 \u0643\u062A\u0644\u0629 \u0627\u0644\u062C\u0633\u0645,temperature:\u0627\u0644\u062D\u0631\u0627\u0631\u0629,pulse:\u0627\u0644\u0646\u0628\u0636,pressure:\u0627\u0644\u0636\u063A\u0637,rate:\u0627\u0644\u0645\u0639\u062F\u0644,score:\u0627\u0644\u0646\u062A\u064A\u062C\u0629,attempt:\u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629,explanation:\u0627\u0644\u0634\u0631\u062D,tissue:\u0646\u0633\u064A\u062C,protein:\u0628\u0631\u0648\u062A\u064A\u0646,gene:\u062C\u064A\u0646,enzyme:\u0625\u0646\u0632\u064A\u0645,hormone:\u0647\u0631\u0645\u0648\u0646,receptor:\u0645\u0633\u062A\u0642\u0628\u0644,channel:\u0642\u0646\u0627\u0629 \u0623\u064A\u0648\u0646\u064A\u0629,pump:\u0645\u0636\u062E\u0629,vessel:\u0648\u0639\u0627\u0621,capillary:\u0634\u0639\u064A\u0631\u0629,lymph:\u0644\u0645\u0641,node:\u0639\u0642\u062F\u0629 \u0644\u0645\u0641\u064A\u0629,spleen:\u0637\u062D\u0627\u0644,liver:\u0643\u0628\u062F,kidney:\u0643\u0644\u064A\u0629,heart:\u0642\u0644\u0628,lung:\u0631\u0626\u0629,brain:\u062F\u0645\u0627\u063A,skin:\u062C\u0644\u062F,eye:\u0639\u064A\u0646,ear:\u0623\u0630\u0646,tooth:\u0633\u0646,rib:\u0636\u0644\u0639,vertebra:\u0641\u0642\u0631\u0629,skull:\u062C\u0645\u062C\u0645\u0629,pelvis:\u062D\u0648\u0636,femur:\u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630,tibia:\u0638\u0646\u0628\u0648\u0628,humerus:\u0639\u0636\u062F,radius:\u0643\u0639\u0628\u0631\u0629,ulna:\u0632\u0646\u062F,carpal:\u0631\u0633\u063A\u064A,tarsal:\u0631\u0635\u063A\u064A,phalanx:\u0633\u0644\u0627\u0645\u064A\u0629,metacarpal:\u0645\u0634\u0637 \u0627\u0644\u064A\u062F,metatarsal:\u0645\u0634\u0637 \u0627\u0644\u0642\u062F\u0645,clavicle:\u062A\u0631\u0642\u0648\u0629,scapula:\u0644\u0648\u062D \u0627\u0644\u0643\u062A\u0641,sternum:\u0642\u0635,sacrum:\u0639\u062C\u0632,coccyx:\u0639\u0635\u0639\u0635,patella:\u0631\u0636\u0641\u0629,fibula:\u0634\u0638\u064A\u0629,mandible:\u0641\u0643 \u0633\u0641\u0644\u064A,maxilla:\u0641\u0643 \u0639\u0644\u0648\u064A,zygomatic:\u0648\u062C\u0646\u064A,temporal:\u0635\u062F\u063A\u064A,parietal:\u062C\u062F\u0627\u0631\u064A,frontal:\u062C\u0628\u0647\u064A,occipital:\u0642\u0630\u0627\u0644\u064A,sphenoid:\u0648\u062A\u062F\u064A,ethmoid:\u063A\u0631\u0628\u0627\u0644\u064A,lacrimal:\u062F\u0645\u0639\u064A,nasal:\u0623\u0646\u0641\u064A,vomer:\u0645\u064A\u0643\u0639\u0629,palatine:\u062D\u0646\u0643\u064A,turbinate:\u0645\u062D\u0627\u0631\u0629,hyoid:\u0644\u0627\u0645\u064A,malleus:\u0645\u0637\u0631\u0642\u0629,incus:\u0633\u0646\u062F\u0627\u0646,stapes:\u0631\u0643\u0627\u0628,sentence:\u062C\u0645\u0644\u0629,chunk:\u0645\u0642\u0637\u0639,deck:\u0645\u062C\u0645\u0648\u0639\u0629 \u0628\u0637\u0627\u0642\u0627\u062A,cartilage:\u063A\u0636\u0631\u0648\u0641,dermatome:\u0642\u0637\u0627\u0639 \u062C\u0644\u062F\u064A,myotome:\u0642\u0637\u0627\u0639 \u0639\u0636\u0644\u064A,suture:\u062F\u0631\u0632,fontanelle:\u064A\u0627\u0641\u0648\u062E,meniscus:\u0647\u0644\u0627\u0644\u0629,labrum:\u0634\u0641\u0629 \u0645\u0641\u0635\u0644\u064A\u0629,capsule:\u0645\u062D\u0641\u0638\u0629,bursa:\u062C\u0631\u0627\u0628,aponeurosis:\u0635\u0641\u0627\u0642 \u0639\u0636\u0644\u064A,retinaculum:\u0642\u064A\u062F,perineum:\u0639\u062C\u0627\u0646,diaphragm:\u062D\u062C\u0627\u0628 \u062D\u0627\u062C\u0632,pleura:\u062C\u0646\u0628\u0629,pericardium:\u062A\u0627\u0645\u0648\u0631,peritoneum:\u0635\u0641\u0627\u0642,omentum:\u062B\u0631\u0628,mesentery:\u0645\u0633\u0627\u0631\u064A\u0642,epicondyle:\u0644\u0642\u064A\u0645\u0629,malleolus:\u0643\u0639\u0628,olecranon:\u0632\u062C,acromion:\u0623\u062E\u0631\u0645,coracoid:\u063A\u0631\u0627\u0628\u064A,glenoid:\u062D\u0642\u0627\u0646\u064A,acetabulum:\u062D\u0642,trochlea:\u0628\u0643\u0631\u0629,capitulum:\u0631\u0624\u064A\u0633,condyle:\u0644\u0642\u0645\u0629,tuberosity:\u0623\u062D\u062F\u0648\u0628\u0629,tubercle:\u062D\u062F\u064A\u0628\u0629,crest:\u0639\u0631\u0641,spine:\u0634\u0648\u0643\u0629,process:\u0646\u0627\u062A\u0626,apex:\u0642\u0645\u0629,base:\u0642\u0627\u0639\u062F\u0629,fundus:\u0642\u0627\u0639,neck:\u0639\u0646\u0642,body:\u062C\u0633\u0645,head:\u0631\u0623\u0633,tail:\u0630\u064A\u0644,root:\u062C\u0630\u0631,trunk:\u062C\u0630\u0639,branch:\u0641\u0631\u0639,ramus:\u0641\u0631\u0639,fasciculus:\u062D\u0632\u0645\u0629,lemniscus:\u0641\u062A\u064A\u0644,peduncle:\u0633\u0648\u064A\u0642\u0629,colliculus:\u0623\u0643\u064A\u0645\u0629,thalamus:\u0645\u0647\u0627\u062F,hypothalamus:\u0648\u0637\u0627\u0621,cerebellum:\u0645\u062E\u064A\u062E,pons:\u062C\u0633\u0631,midbrain:\u062F\u0645\u0627\u063A \u0623\u0648\u0633\u0637,insula:\u062C\u0632\u064A\u0631\u0629,cingulate:\u062D\u0632\u0627\u0645\u064A,hippocampus:\u062D\u0635\u064A\u0646,amygdala:\u0644\u0648\u0632\u0629,striatum:\u0645\u062E\u0637\u0637,pallidum:\u0634\u0627\u062D\u0628\u0629,putamen:\u0628\u0637\u0627\u0645\u0629,caudate:\u0645\u0630\u0646\u0628\u0629,claustrum:\u0639\u0627\u0626\u0642,trochanter:\u0645\u062F\u0648\u0631,formula:\u0635\u064A\u063A\u0629,title:\u0639\u0646\u0648\u0627\u0646,legend:\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0634\u0643\u0644,axis:\u0645\u062D\u0648\u0631,epiphysis:\u0645\u0634\u0627\u0634\u0629,diaphysis:\u062C\u0633\u0645 \u0627\u0644\u0639\u0638\u0645,metaphysis:\u0643\u0631\u062F\u0648\u0633,periosteum:\u0633\u0645\u062D\u0627\u0642,endosteum:\u0628\u0637\u0627\u0646\u0629 \u0627\u0644\u0639\u0638\u0645,marrow:\u0646\u062E\u0627\u0639,synovium:\u063A\u0634\u0627\u0621 \u0632\u0644\u064A\u0644\u064A,disc:\u0642\u0631\u0635,systole:\u0627\u0646\u0642\u0628\u0627\u0636,diastole:\u0627\u0646\u0628\u0633\u0627\u0637,breath:\u0646\u0641\u0633,heartbeat:\u0646\u0628\u0636\u0629 \u0642\u0644\u0628,cycle:\u062F\u0648\u0631\u0629,subtopic:\u0645\u0648\u0636\u0648\u0639 \u0641\u0631\u0639\u064A,concept:\u0645\u0641\u0647\u0648\u0645,rule:\u0642\u0627\u0639\u062F\u0629,law:\u0642\u0627\u0646\u0648\u0646,principle:\u0645\u0628\u062F\u0623,theory:\u0646\u0638\u0631\u064A\u0629,hypothesis:\u0641\u0631\u0636\u064A\u0629,conclusion:\u062E\u0627\u062A\u0645\u0629,discussion:\u0645\u0646\u0627\u0642\u0634\u0629,method:\u0637\u0631\u064A\u0642\u0629,abstract:\u0645\u0644\u062E\u0635,introduction:\u0645\u0642\u062F\u0645\u0629,summary:\u0645\u0644\u062E\u0635,review:\u0645\u0631\u0627\u062C\u0639\u0629,scenario:\u0633\u064A\u0646\u0627\u0631\u064A\u0648,vignette:\u062D\u0627\u0644\u0629 \u0633\u0631\u064A\u0631\u064A\u0629,stem:\u0646\u0635 \u0627\u0644\u0633\u0624\u0627\u0644,subheading:\u0639\u0646\u0648\u0627\u0646 \u0641\u0631\u0639\u064A,map:\u062E\u0631\u064A\u0637\u0629,vital:\u0639\u0644\u0627\u0645\u0629 \u062D\u064A\u0648\u064A\u0629,finding:\u0645\u0648\u062C\u0648\u062F\u0629,symptom:\u0639\u0631\u0636,sign:\u0639\u0644\u0627\u0645\u0629,diagnosis:\u062A\u0634\u062E\u064A\u0635,treatment:\u0639\u0644\u0627\u062C,mechanism:\u0622\u0644\u064A\u0629,type:\u0646\u0648\u0639,class:\u0635\u0646\u0641,annotation:\u062A\u0639\u0644\u064A\u0642 \u062A\u0648\u0636\u064A\u062D\u064A,window:\u0646\u0627\u0641\u0630\u0629,screen:\u0634\u0627\u0634\u0629,pages:\u0635\u0641\u062D\u0627\u062A,slides:\u0634\u0631\u0627\u0626\u062D,lines:\u0623\u0633\u0637\u0631,start:\u0628\u062F\u0627\u064A\u0629,end:\u0646\u0647\u0627\u064A\u0629,notes:\u0645\u0644\u0627\u062D\u0638\u0627\u062A,doc:\u0645\u0633\u062A\u0646\u062F,url:\u0631\u0627\u0628\u0637,link:\u0631\u0627\u0628\u0637,track:\u0645\u0633\u0627\u0631 \u0635\u0648\u062A\u064A,cue:\u0625\u0634\u0627\u0631\u0629,subtitle:\u062A\u0631\u062C\u0645\u0629,frame:\u0625\u0637\u0627\u0631,offset:\u0625\u0632\u0627\u062D\u0629,position:\u0645\u0648\u0636\u0639,index:\u0641\u0647\u0631\u0633,quote:\u0627\u0642\u062A\u0628\u0627\u0633,excerpt:\u0645\u0642\u062A\u0637\u0641,publisher:\u0646\u0627\u0634\u0631,isbn:ISBN,doi:DOI,pmid:PMID,arxiv:arXiv,editor:\u0645\u062D\u0631\u0631,translator:\u0645\u062A\u0631\u062C\u0645,abbreviation:\u0627\u062E\u062A\u0635\u0627\u0631,symbol:\u0631\u0645\u0632,keyword:\u0643\u0644\u0645\u0629 \u0645\u0641\u062A\u0627\u062D\u064A\u0629,duration:\u0645\u062F\u0629,angle:\u0632\u0627\u0648\u064A\u0629,distance:\u0645\u0633\u0627\u0641\u0629,depth:\u0639\u0645\u0642,width:\u0639\u0631\u0636,length:\u0637\u0648\u0644,area:\u0645\u0633\u0627\u062D\u0629,diameter:\u0642\u0637\u0631,circumference:\u0645\u062D\u064A\u0637,mass:\u0643\u062A\u0644\u0629,density:\u0643\u062B\u0627\u0641\u0629,concentration:\u062A\u0631\u0643\u064A\u0632,dosage:\u062C\u0631\u0639\u0629,frequency:\u062A\u0631\u062F\u062F,wavelength:\u0637\u0648\u0644 \u0645\u0648\u062C\u064A,amplitude:\u0633\u0639\u0629,voltage:\u062C\u0647\u062F,current:\u062A\u064A\u0627\u0631,resistance:\u0645\u0642\u0627\u0648\u0645\u0629,startTime:\u0648\u0642\u062A \u0627\u0644\u0628\u062F\u0627\u064A\u0629,endTime:\u0648\u0642\u062A \u0627\u0644\u0646\u0647\u0627\u064A\u0629,percent:\u0646\u0633\u0628\u0629 \u0645\u0626\u0648\u064A\u0629,percentage:\u0646\u0633\u0628\u0629 \u0645\u0626\u0648\u064A\u0629,ratio:\u0646\u0633\u0628\u0629,status:\u062D\u0627\u0644\u0629,priority:\u0623\u0648\u0644\u0648\u064A\u0629,difficulty:\u0635\u0639\u0648\u0628\u0629,importance:\u0623\u0647\u0645\u064A\u0629,respiratoryRate:\u0645\u0639\u062F\u0644 \u0627\u0644\u062A\u0646\u0641\u0633,oxygen:\u0623\u0643\u0633\u062C\u064A\u0646,glucose:\u062C\u0644\u0648\u0643\u0648\u0632,cholesterol:\u0643\u0648\u0644\u0633\u062A\u0631\u0648\u0644,hemoglobin:\u0647\u064A\u0645\u0648\u062C\u0644\u0648\u0628\u064A\u0646,platelets:\u0635\u0641\u0627\u0626\u062D \u062F\u0645\u0648\u064A\u0629,wbc:\u0643\u0631\u064A\u0627\u062A \u0628\u064A\u0636\u0627\u0621,rbc:\u0643\u0631\u064A\u0627\u062A \u062D\u0645\u0631\u0627\u0621,creatinine:\u0643\u0631\u064A\u0627\u062A\u064A\u0646\u064A\u0646,urea:\u064A\u0648\u0631\u064A\u0627,sodium:\u0635\u0648\u062F\u064A\u0648\u0645,potassium:\u0628\u0648\u062A\u0627\u0633\u064A\u0648\u0645,calcium:\u0643\u0627\u0644\u0633\u064A\u0648\u0645,magnesium:\u0645\u063A\u0646\u064A\u0633\u064A\u0648\u0645,phosphate:\u0641\u0648\u0633\u0641\u0627\u062A,bilirubin:\u0628\u064A\u0644\u064A\u0631\u0648\u0628\u064A\u0646,albumin:\u0623\u0644\u0628\u0648\u0645\u064A\u0646,vitamin:\u0641\u064A\u062A\u0627\u0645\u064A\u0646,mineral:\u0645\u0639\u062F\u0646,character:\u062D\u0631\u0641,byte:\u0628\u0627\u064A\u062A,mark:\u0639\u0644\u0627\u0645\u0629,round:\u062C\u0648\u0644\u0629".split(",");
    for (var ei = 0; ei < extra188.length; ei++) {
      var kv = extra188[ei].split(":");
      if (trim(loc[kv[0]]) && trim(loc[kv[0]]) !== "0") return kv[1] + " " + trim(loc[kv[0]]);
    }
    if (loc.second != null && loc.second !== "" && isFinite(Number(loc.second)) && Number(loc.second) >= 0) return "\u0639\u0646\u062F " + formatTimestamp(Number(loc.second));
    if (loc.minute != null && loc.minute !== "" && isFinite(Number(loc.minute)) && Number(loc.minute) >= 0) return "\u0639\u0646\u062F " + formatTimestamp(Number(loc.minute) * 60);
    var sec = loc.startSec != null ? loc.startSec : loc.timestamp != null ? loc.timestamp : loc.time;
    if (typeof sec === "string" && sec.indexOf(":") >= 0) {
      var ps = parseTimestamp(sec);
      return ps != null ? "\u0639\u0646\u062F " + formatTimestamp(ps) : "";
    }
    return sec >= 0 && sec != null && sec !== "" ? "\u0639\u0646\u062F " + formatTimestamp(sec) + (loc.endSec > sec ? "\u2013" + formatTimestamp(loc.endSec) : "") : "";
  }
  function citationTarget(c) {
    if (!isObj(c)) return null;
    var label = citeLabel(c);
    var route = trim(c.route);
    if (route) {
      route = route.replace(/^#\//, "").replace(/^\//, "");
      if (/^[a-z][a-z0-9/_-]*(\?[a-z0-9=&_%-]*)?$/i.test(route) && route.indexOf("..") < 0)
        return { route, label, page: null };
      return null;
    }
    var loc = isObj(c.locator) ? c.locator : {};
    var page = c.page != null ? c.page : loc.page != null ? loc.page : loc.slide != null ? loc.slide : null;
    page = page == null ? null : Math.round(Number(page));
    if (page != null && (!Number.isFinite(page) || page < 1 || page > 1e5)) page = null;
    var docId = trim(c.docId || c.documentId || c.sourceDocId || (isObj(c.openTarget) ? c.openTarget.sourceId : "") || (page != null ? c.sourceId : ""));
    if (!docId || /[\s/\\?#]/.test(docId)) return null;
    return {
      route: "library/doc/" + encodeURIComponent(docId) + (page ? "?page=" + page : ""),
      label,
      docId,
      page
    };
  }
  function plain(html) {
    return trim(str(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " "));
  }
  function buildTodaySession(input) {
    input = isObj(input) ? input : {};
    var minutes = [15, 30, 60].indexOf(Number(input.minutes)) >= 0 ? Number(input.minutes) : 30;
    var now = Number(input.now) || Date.now();
    var cards = arr(input.cards).filter(isObj);
    var buried = function(c) {
      return c.buriedUntil && timeMs(c.buriedUntil) > now;
    };
    var due = cards.filter(function(c) {
      return !c.suspended && !buried(c) && c.state !== "new" && timeMs(c.due) <= now;
    }).sort(function(a, b) {
      return timeMs(a.due) - timeMs(b.due);
    });
    var fresh = cards.filter(function(c) {
      return !c.suspended && !buried(c) && c.state === "new";
    });
    var examWeak = arr(input.examWeak).filter(isObj);
    var weak = arr(input.weakTopics).filter(function(t) {
      return t && t.learningLoop && t.learningLoop.retest;
    });
    var dedupeBy = function(list, keyOf) {
      var seen = /* @__PURE__ */ new Set();
      return list.filter(function(x) {
        var k = keyOf(x);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };
    due = dedupeBy(due, function(c) {
      return typeof c.id + ":" + String(c.id);
    });
    fresh = dedupeBy(fresh, function(c) {
      return typeof c.id + ":" + String(c.id);
    });
    examWeak = dedupeBy(examWeak, function(w) {
      return typeof w.qid + ":" + String(w.qid);
    });
    weak = dedupeBy(weak, function(t) {
      return String(t.learningLoop.learningId);
    });
    var budget = { due: Math.round(minutes * 0.55), retest: Math.round(minutes * 0.3), fresh: 0 };
    budget.fresh = Math.max(0, minutes - budget.due - budget.retest);
    var items = [];
    due.slice(0, Math.max(1, Math.floor(budget.due / 1.5))).forEach(function(c) {
      items.push({ id: "due:" + c.id, kind: "fsrs-due", refId: c.id, title: plain(c.fields && c.fields.front) || c.id, minutes: 1.5, citation: citationOf(c), route: "flashcards/review/all" });
    });
    examWeak.slice(0, Math.max(1, Math.floor(budget.retest / 3))).forEach(function(w) {
      items.push({
        id: "exam-retest:" + w.qid,
        kind: "exam-retest",
        refId: w.qid,
        title: "\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631: " + plain(w.title || w.question && w.question.text || w.qid),
        minutes: 3,
        route: "exams",
        offline: true,
        misses: Number(w.misses || 1),
        provenWeak: !!w.provenWeak,
        question: w.question || null,
        citation: citationOf(w.question || w)
      });
    });
    weak.slice(0, Math.max(1, Math.floor(budget.retest / 5))).forEach(function(t) {
      items.push({
        id: "retest:" + t.learningLoop.learningId,
        kind: "weakness-retest",
        refId: t.id,
        learningId: t.learningLoop.learningId,
        title: "\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631: " + t.name,
        minutes: 5,
        route: "brain",
        requiresApproval: true,
        autoExecute: false,
        evidence: t.learningLoop.evidence,
        diagnosis: t.learningLoop.diagnosis
      });
    });
    fresh.slice(0, Math.max(1, Math.floor(budget.fresh / 2))).forEach(function(c) {
      items.push({ id: "new:" + c.id, kind: "new", refId: c.id, title: plain(c.fields && c.fields.front) || c.id, minutes: 2, citation: citationOf(c), route: "flashcards/review/all" });
    });
    var done = isObj(input.progress) && isObj(input.progress.done) ? input.progress.done : {};
    items.forEach(function(x) {
      x.done = !!done[x.id];
    });
    var counts = { due: 0, examRetest: 0, weaknessRetest: 0, fresh: 0 };
    items.forEach(function(x) {
      if (x.kind === "fsrs-due") counts.due++;
      else if (x.kind === "exam-retest") counts.examRetest++;
      else if (x.kind === "weakness-retest") counts.weaknessRetest++;
      else if (x.kind === "new") counts.fresh++;
    });
    return {
      id: "today-" + new Date(now).toISOString().slice(0, 10) + "-" + minutes,
      minutes,
      budget,
      items,
      counts,
      completed: items.filter(function(x) {
        return x.done;
      }).length,
      total: items.length,
      safeFinish: true,
      localOnly: true,
      offline: true,
      oneButton: true,
      emptyReason: items.length ? "" : "\u0644\u0627 \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0633\u062A\u062D\u0642\u0629 \u0648\u0644\u0627 \u0623\u062E\u0637\u0627\u0621 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0644\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631\u0647\u0627 \u0628\u0639\u062F\u061B \u0623\u0636\u0641 \u0645\u0635\u062F\u0631\u064B\u0627 \u0623\u0648 \u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629."
    };
  }
  function completeSessionItem(session, itemId, progress) {
    var next = isObj(progress) ? JSON.parse(JSON.stringify(progress)) : {};
    next.done = isObj(next.done) ? next.done : {};
    Object.defineProperty(next.done, itemId, { value: true, enumerable: true, writable: true, configurable: true });
    next.updatedAt = Date.now();
    next.sessionId = session && session.id;
    return next;
  }
  function examWeakness(attempts, questions, opts) {
    opts = isObj(opts) ? opts : {};
    var qById = /* @__PURE__ */ Object.create(null);
    arr(questions).filter(isObj).forEach(function(q) {
      qById[q.id] = q;
    });
    var byQ = /* @__PURE__ */ Object.create(null);
    arr(attempts).filter(isObj).slice().sort(function(a, b) {
      return (isFinite(timeMs(a.ts)) ? timeMs(a.ts) : 0) - (isFinite(timeMs(b.ts)) ? timeMs(b.ts) : 0);
    }).forEach(function(at) {
      var snap = /* @__PURE__ */ Object.create(null);
      arr(at.snapshot).filter(isObj).forEach(function(q) {
        snap[q.id] = q;
      });
      arr(at.detail).filter(isObj).forEach(function(d) {
        if (d.correct !== false || d.answer == null || d.answer === "" || typeof d.answer === "boolean") return;
        var qid = trim(d.qid);
        if (!qid) return;
        var row = byQ[qid] || (byQ[qid] = { qid, misses: 0, lastTs: 0, examTitle: "", subjectId: at.subjectId || null, snapshotQ: null });
        row.misses++;
        row.lastTs = Math.max(row.lastTs, isFinite(timeMs(at.ts)) ? timeMs(at.ts) : 0);
        row.examTitle = trim(at.title) || row.examTitle;
        if (snap[qid]) row.snapshotQ = snap[qid];
      });
    });
    var items = Object.keys(byQ).map(function(qid) {
      var r = byQ[qid], q = qById[qid] || r.snapshotQ;
      if (!q || !trim(q.text)) return null;
      return {
        id: "exam:" + qid,
        qid,
        misses: r.misses,
        provenWeak: r.misses >= 2,
        lastTs: r.lastTs,
        examTitle: r.examTitle,
        title: trim(q.text).slice(0, 240),
        question: {
          id: q.id,
          text: q.text,
          type: q.type || "mcq",
          options: arr(q.options),
          correct: q.correct,
          answers: arr(q.answers),
          explanation: trim(q.explanation),
          citation: citationOf(q),
          docId: q.docId || q.sourceDocId || null,
          page: q.page == null ? null : q.page,
          subjectId: q.subjectId || r.subjectId || null
        }
      };
    }).filter(Boolean).sort(function(a, b) {
      return b.provenWeak - a.provenWeak || b.misses - a.misses || b.lastTs - a.lastTs;
    });
    if ((typeof opts.limit === "number" || typeof opts.limit === "string" && opts.limit.trim() !== "") && isFinite(Number(opts.limit))) items = items.slice(0, Math.max(0, Number(opts.limit)));
    return {
      items,
      total: items.length,
      provenCount: items.filter(function(x) {
        return x.provenWeak;
      }).length,
      offline: true,
      localOnly: true
    };
  }
  function todaySessionPlan(data, state, opts) {
    data = isObj(data) ? data : {};
    state = isObj(state) ? state : {};
    opts = isObj(opts) ? opts : {};
    var weak = examWeakness(data.attempts, data.questions);
    return buildTodaySession({
      minutes: opts.minutes,
      now: opts.now,
      cards: data.cards,
      examWeak: weak.items,
      weakTopics: opts.weakTopics || [],
      progress: state.todayProgress
    });
  }
  var ERROR_CAUSES = ["knowledge", "understanding", "rush", "interpretation"];
  var ERROR_CAUSE_AR = { knowledge: "\u0645\u0639\u0631\u0641\u0629", understanding: "\u0641\u0647\u0645", rush: "\u062A\u0633\u0631\u0639", interpretation: "\u062A\u0641\u0633\u064A\u0631" };
  var LEGACY_CAUSES = {};
  var LC191 = { knowledge: "knowledge-gap,\u0646\u0633\u064A\u0627\u0646,forget,\u062A\u062E\u0645\u064A\u0646,\u0646\u0633\u064A\u062A,\u0645\u0627 \u0639\u0631\u0641\u062A,\u0645\u0627 \u0642\u0631\u064A\u062A,\u0645\u0627 \u0642\u0631\u064A\u062A \u0627\u0644\u062F\u0631\u0633,\u0645\u0639\u0644\u0648\u0645\u0629 \u0646\u0627\u0642\u0635\u0629,\u0642\u0644\u0629 \u0645\u0630\u0627\u0643\u0631\u0629,\u0645\u0627 \u0630\u0627\u0643\u0631\u062A,not studied,forgot,did not study,never learned,\u0645\u0627 \u062F\u0631\u0633\u062A\u0647\u0627", understanding: "reasoning,\u0633\u0648\u0621 \u0641\u0647\u0645,\u0639\u062F\u0645 \u0641\u0647\u0645,concept,\u062E\u0644\u0637\u062A,\u062E\u0644\u0637\u062A \u0628\u064A\u0646,\u0645\u0627 \u0641\u0647\u0645\u062A,\u062D\u0641\u0638 \u0628\u062F\u0648\u0646 \u0641\u0647\u0645,\u062A\u0634\u0627\u0628\u0647,\u0623\u0633\u0645\u0627\u0621 \u0645\u062A\u0634\u0627\u0628\u0647\u0629,mixed up,\u0641\u0647\u0645\u062A \u063A\u0644\u0637,confused,misunderstood,confused terms,\u062E\u0644\u0637\u062A \u0628\u064A\u0646 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A,similar options,\u062E\u064A\u0627\u0631\u0627\u062A \u0645\u062A\u0634\u0627\u0628\u0647\u0629,\u062E\u0644\u0637 \u0628\u064A\u0646 \u0627\u0644\u0645\u0641\u0627\u0647\u064A\u0645,conceptual error,misunderstood concept,confused two concepts,misconception,concept gap,weak basics,\u0645\u0641\u0647\u0648\u0645 \u062E\u0627\u0637\u0626,\u0636\u0639\u0641 \u0623\u0633\u0627\u0633\u064A\u0627\u062A,\u0627\u0644\u062A\u0628\u0633 \u0639\u0644\u064A,\u062A\u0634\u0627\u0628\u0647\u062A \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A,tricky option,confused two,swapped,reversed,\u0639\u0643\u0633\u062A,\u0642\u0644\u0628\u062A,swapped sides,left right,\u064A\u0645\u064A\u0646 \u064A\u0633\u0627\u0631,conceptual,\u0645\u0641\u0647\u0648\u0645,confusion,\u062E\u0644\u0637,similar,tricky,\u0641\u0647\u0645 \u062E\u0627\u0637\u0626", rush: "time,recall-slip,\u0625\u0647\u0645\u0627\u0644,\u0627\u0647\u0645\u0627\u0644,\u0627\u0633\u062A\u0639\u062C\u0627\u0644,\u062A\u0633\u0631\u0639,careless,silly,\u0636\u064A\u0642 \u0648\u0642\u062A,\u0646\u0641\u0627\u062F \u0627\u0644\u0648\u0642\u062A,\u063A\u0644\u0637 \u062D\u0633\u0627\u0628,\u062D\u0633\u0627\u0628,\u0628\u0633\u0631\u0639\u0629,\u062C\u0627\u0648\u0628\u062A \u0628\u0633\u0631\u0639\u0629,\u0627\u0633\u062A\u0639\u062C\u0644\u062A,\u062A\u0631\u062F\u062F\u062A,\u063A\u064A\u0631\u062A \u0625\u062C\u0627\u0628\u062A\u064A,\u062A\u0634\u062A\u062A,\u0645\u0627 \u0631\u0643\u0632\u062A,\u062D\u0633\u0627\u0628 \u063A\u0644\u0637,\u062E\u0637\u0623 \u062D\u0633\u0627\u0628\u064A,\u062A\u062D\u0648\u064A\u0644 \u0648\u062D\u062F\u0627\u062A,\u0636\u063A\u0637 \u0627\u0644\u0648\u0642\u062A,\u062A\u0648\u062A\u0631,\u0642\u0644\u0642,\u0642\u0631\u0627\u0621\u0629 \u0633\u0631\u064A\u0639\u0629,\u0633\u0631\u0639\u0629,\u0639\u062C\u0644\u0629,\u0639\u062F\u0645 \u062A\u0631\u0643\u064A\u0632,time pressure,ran out of time,\u062E\u0644\u0635 \u0627\u0644\u0648\u0642\u062A,\u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u0648\u0642\u062A,slip,\u0632\u0644\u0629,misclick,\u0636\u063A\u0637\u062A \u063A\u0644\u0637,tired,\u062A\u0639\u0628\u0627\u0646,distracted,calculation,arithmetic error,panic,\u0647\u0644\u0639\u062A,anxious,\u062A\u0648\u062A\u0631\u062A,overthinking,overthought,\u0641\u0643\u0631\u062A \u0632\u064A\u0627\u062F\u0629,second guessed,second-guessed myself,changed my answer,careless mistake,silly mistake,calculation error,time management,\u0633\u0647\u0648,\u0646\u0641\u062F \u0627\u0644\u0648\u0642\u062A,read too fast,rushed,in a hurry,silly error,careless error,math error,calculation mistake,\u062A\u0633\u0631\u0639\u062A,\u0642\u0631\u0623\u062A \u0628\u0633\u0631\u0639\u0629,unit error,decimal error,miscalculation,conversion error,\u062D\u0633\u0627\u0628 \u062E\u0627\u0637\u0626,spelling error,spelling,typo,grammar error,punctuation,sign error,negative sign,transposed digits,copied wrong,transcription error,\u0646\u0633\u062E \u062E\u0627\u0637\u0626,\u0625\u0634\u0627\u0631\u0629 \u0633\u0627\u0644\u0628\u0629,\u062E\u0637\u0623 \u0625\u0645\u0644\u0627\u0626\u064A,\u062E\u0637\u0623 \u0646\u062D\u0648\u064A,anxiety,fatigue,sleepy,\u0625\u0631\u0647\u0627\u0642,\u062A\u0639\u0628,\u0646\u0639\u0627\u0633,\u062C\u0648\u0639,\u0635\u062F\u0627\u0639,\u0639\u062F\u0645 \u0627\u0646\u062A\u0628\u0627\u0647,blanked,brain freeze,\u062A\u062C\u0645\u062F\u062A,\u0644\u0645 \u064A\u0643\u0641 \u0627\u0644\u0648\u0642\u062A,lost focus,\u0641\u0642\u062F\u062A \u0627\u0644\u062A\u0631\u0643\u064A\u0632,changed answer,\u0648\u062D\u062F\u0627\u062A,decimal,\u0641\u0627\u0635\u0644\u0629,\u0625\u0634\u0627\u0631\u0629,\u0628\u062F\u0648\u0646 \u062A\u0631\u0643\u064A\u0632,arithmetic,\u062C\u0645\u0639,\u0636\u0631\u0628,\u0642\u0633\u0645\u0629,unit conversion,\u0627\u062E\u062A\u0631\u062A \u0628\u0627\u0644\u063A\u0644\u0637,clicked wrong,stress,\u0648\u0642\u062A,\u0646\u0648\u0645,\u0645\u0644\u0644,boredom,distraction,\u0634\u0631\u0648\u062F,\u062A\u0641\u0643\u064A\u0631 \u0632\u0627\u0626\u062F,\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u062C\u0627\u0628\u0629,\u0630\u0639\u0631,\u062E\u0648\u0641,\u0639\u0637\u0634,\u0636\u0648\u0636\u0627\u0621,\u0625\u0632\u0639\u0627\u062C,\u0645\u0642\u0627\u0637\u0639\u0629,\u0647\u0627\u062A\u0641,noise,interruption,phone,notification,hunger,thirst,headache,illness,sick,\u0645\u0631\u0636,\u0623\u0644\u0645,\u062D\u0645\u0649,\u062F\u0648\u0627\u0631,\u063A\u062B\u064A\u0627\u0646,\u0625\u062C\u0647\u0627\u062F,skipped,\u062A\u062E\u0637\u064A\u062A,\u062A\u0631\u0643\u062A \u0627\u0644\u0633\u0624\u0627\u0644,\u0625\u0634\u0639\u0627\u0631\u0627\u062A,\u0627\u0646\u0642\u0637\u0627\u0639 \u0627\u0644\u0643\u0647\u0631\u0628\u0627\u0621,power cut,internet,\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A,\u0632\u062D\u0645\u0629,\u0627\u0632\u062F\u062D\u0627\u0645,crowd,heat,\u062D\u0631,\u0628\u0631\u062F,cold,\u0643\u0633\u0648\u0644,\u0643\u0633\u0644,\u0646\u0639\u0633\u0627\u0646,\u062C\u0639\u0627\u0646,\u0639\u0637\u0634\u0627\u0646,\u0645\u0631\u0647\u0642,\u0645\u0635\u062F\u0639,\u062F\u0648\u062E\u0629,\u0642\u0644\u0642\u0627\u0646,\u0645\u0634\u062A\u062A,\u0633\u0631\u062D\u0627\u0646,\u0628\u0637\u064A\u0621,\u0625\u0634\u0627\u0631\u0629 \u062E\u0627\u0637\u0626\u0629,\u0648\u062D\u062F\u0629 \u062E\u0627\u0637\u0626\u0629,lazy,bored,hungry,thirsty,exhausted,dizzy,stressed,nervous,daydreaming,slow,too slow,\u0645\u0631\u064A\u0636,\u0635\u062F\u0627\u0639 \u0634\u062F\u064A\u062F,\u0636\u063A\u0637 \u0646\u0641\u0633\u064A,\u0627\u0643\u062A\u0626\u0627\u0628,\u0642\u0644\u0629 \u0646\u0648\u0645,\u0644\u0645 \u0623\u0646\u0645,\u0625\u0631\u0647\u0627\u0642 \u0630\u0647\u0646\u064A,\u0645\u0634\u0627\u0643\u0644 \u0639\u0627\u0626\u0644\u064A\u0629,\u0638\u0631\u0648\u0641 \u0635\u0639\u0628\u0629,\u0627\u0646\u0634\u063A\u0644\u062A,\u062A\u0623\u062E\u0631\u062A,\u0632\u062D\u0645\u0629 \u0645\u0631\u0648\u0631,\u0646\u0645\u062A \u0632\u064A\u0627\u062F\u0629,\u062C\u0648\u0639 \u0634\u062F\u064A\u062F,\u0623\u0644\u0645 \u0634\u062F\u064A\u062F,\u062D\u0645\u0649 \u0634\u062F\u064A\u062F\u0629,sleepless,insomnia,migraine,fever,traffic,overslept,\u0636\u063A\u0637,\u062A\u0631\u062F\u062F,\u0634\u0643,\u062D\u064A\u0631\u0629,\u0627\u0631\u062A\u0628\u0627\u0643,\u0642\u064A\u0621,\u0625\u0633\u0647\u0627\u0644,\u0633\u0639\u0627\u0644,\u0632\u0643\u0627\u0645,afraid,pressured,hurried,hesitant,unsure,unfocused,busy,ill,feverish,nauseous,vomiting,diarrhea,cough,allergy,sloppy,procrastination,delay,late,fast,quick,exhaustion,drowsy,restless,overwhelmed,burnout,sleep deprivation,mental exhaustion,physical exhaustion,\u0625\u062C\u0647\u0627\u062F \u0630\u0647\u0646\u064A,\u0625\u0646\u0647\u0627\u0643,\u062E\u0645\u0648\u0644,\u0643\u0633\u0644 \u0634\u062F\u064A\u062F,overloaded,overwork,pain,depression,social media,family,work,travel,weather,electricity,\u062A\u0623\u062E\u064A\u0631,\u0627\u0646\u0634\u063A\u0627\u0644,\u0639\u0627\u0626\u0644\u0629,\u0639\u0645\u0644,\u0633\u0641\u0631,\u0637\u0642\u0633,\u0643\u0647\u0631\u0628\u0627\u0621,\u0625\u0646\u062A\u0631\u0646\u062A,sickness,notifications,social,friends,children,baby,commute,blackout,no internet,slow internet,money,finances,exams,deadline,shift,night shift,ramadan,fasting,\u062A\u0634\u062A\u064A\u062A,\u0623\u0635\u062F\u0642\u0627\u0621,\u0623\u0637\u0641\u0627\u0644,\u0645\u0648\u0627\u0635\u0644\u0627\u062A,\u0644\u0627 \u0625\u0646\u062A\u0631\u0646\u062A,\u0645\u0627\u0644,\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A,\u0645\u0648\u0639\u062F \u0646\u0647\u0627\u0626\u064A,\u0645\u0646\u0627\u0648\u0628\u0629,\u0623\u0631\u0642,\u0642\u0644\u0629 \u0627\u0644\u0646\u0648\u0645,\u0635\u064A\u0627\u0645,tiredness,gaming,tv,wifi,debt,job,injury,surgery,hospital,wedding,funeral,holiday,vacation,sleep,oversleeping,queue,waiting,\u0632\u0648\u0627\u062C,\u0639\u0637\u0644\u0629,\u062A\u0623\u062E\u0631,\u0627\u0646\u062A\u0638\u0627\u0631,commuting,childcare,eldercare,rent,bills,loan,mortgage,divorce,bereavement,grief,loneliness,bullying,equipment,flooding,earthquake,war,visa,passport,accident,fracture,pregnancy,breastfeeding,\u0637\u0644\u0627\u0642,\u062D\u0632\u0646,\u0648\u062D\u062F\u0629,\u062A\u0646\u0645\u0631,\u0641\u0642\u0631,\u0625\u062F\u0645\u0627\u0646,\u062A\u062F\u062E\u064A\u0646,\u062D\u0627\u062F\u062B,\u0643\u0633\u0631,\u062D\u0645\u0644,\u0631\u0636\u0627\u0639\u0629,moving,renovation,elderly,caregiving,housework,cooking,cleaning,shopping,cancelled,postponed,rescheduled,emergency,crisis,conflict,argument,nightshift,overtime,workload,\u0639\u0631\u0633,\u062C\u0646\u0627\u0632\u0629,\u0646\u0642\u0644,\u0627\u0646\u0642\u0637\u0627\u0639,\u0631\u0636\u064A\u0639,\u062C\u0631\u0627\u062D\u0629,\u0645\u0633\u062A\u0634\u0641\u0649,\u0637\u0648\u0627\u0631\u0626,disease,flu,doctor,dentist,therapy,medication,recovery,childbirth,toddler,kids,parents,mother,father,wife,husband,partner,friend,guests,visitors,party,birthday,trip,flight,train,bus,meeting,project,exam,test,assignment,homework,school,university,class,lecture,lab,research,thesis,presentation,interview,application,documents,paperwork,bank,groceries,laundry,dishes,gardening,repairs,maintenance,packing,painting,furniture,car,vehicle,breakdown,battery,fuel,rain,storm,snow,power outage,internet outage,computer,broken,lost,stolen,alarm,traffic jam,urgent,fight,nap,rest,exercise,gym,sports,running,swimming,yoga,meditation,prayer,eid,christmas,new year,\u0625\u0635\u0627\u0628\u0629,\u0637\u0628\u064A\u0628,\u0623\u0633\u0646\u0627\u0646,\u0639\u0644\u0627\u062C,\u062F\u0648\u0627\u0621,\u0639\u0645\u0644\u064A\u0629,\u0648\u0644\u0627\u062F\u0629,\u0637\u0641\u0644,\u0648\u0627\u0644\u062F,\u0648\u0627\u0644\u062F\u0629,\u0632\u0648\u062C\u0629,\u0632\u0648\u062C,\u0635\u062F\u064A\u0642,\u0636\u064A\u0648\u0641,\u062D\u0641\u0644\u0629,\u0639\u064A\u062F \u0645\u064A\u0644\u0627\u062F,\u0625\u062C\u0627\u0632\u0629,\u0631\u062D\u0644\u0629,\u0637\u0627\u0626\u0631\u0629,\u0642\u0637\u0627\u0631,\u0634\u063A\u0644,\u0627\u062C\u062A\u0645\u0627\u0639,\u0645\u0648\u0639\u062F,\u0645\u0634\u0631\u0648\u0639,\u0627\u0645\u062A\u062D\u0627\u0646,\u0648\u0627\u062C\u0628,\u0645\u062F\u0631\u0633\u0629,\u062C\u0627\u0645\u0639\u0629,\u0645\u062D\u0627\u0636\u0631\u0629,\u0628\u062D\u062B,\u0645\u0642\u0627\u0628\u0644\u0629,\u062A\u0623\u0634\u064A\u0631\u0629,\u062C\u0648\u0627\u0632,\u0623\u0648\u0631\u0627\u0642,\u0641\u0648\u0627\u062A\u064A\u0631,\u0625\u064A\u062C\u0627\u0631,\u0641\u0644\u0648\u0633,\u062F\u064A\u0646,\u0628\u0646\u0643,\u062A\u0633\u0648\u0642,\u0637\u0628\u062E,\u062A\u0646\u0638\u064A\u0641,\u063A\u0633\u064A\u0644,\u0635\u062D\u0648\u0646,\u062D\u062F\u064A\u0642\u0629,\u062A\u0635\u0644\u064A\u062D,\u0635\u064A\u0627\u0646\u0629,\u062A\u0639\u0628\u0626\u0629,\u062F\u0647\u0627\u0646,\u0623\u062B\u0627\u062B,\u0633\u064A\u0627\u0631\u0629,\u0639\u0637\u0644,\u0628\u0646\u0632\u064A\u0646,\u0645\u0637\u0631,\u0639\u0627\u0635\u0641\u0629,\u062B\u0644\u062C,\u0643\u0645\u0628\u064A\u0648\u062A\u0631,\u062A\u0644\u0641\u0648\u0646,\u0636\u0627\u0639,\u0633\u0631\u0642\u0629,\u0645\u0646\u0628\u0647,\u0625\u0644\u063A\u0627\u0621,\u062A\u0623\u062C\u064A\u0644,\u0639\u0627\u062C\u0644,\u0623\u0632\u0645\u0629,\u062E\u0644\u0627\u0641,\u0634\u062C\u0627\u0631,\u0631\u0627\u062D\u0629,\u0631\u064A\u0627\u0636\u0629,\u062C\u064A\u0645,\u062C\u0631\u064A,\u0633\u0628\u0627\u062D\u0629,\u0635\u0644\u0627\u0629,\u0631\u0645\u0636\u0627\u0646,\u0639\u064A\u062F,dissertation,unpacking,flat tire,relaxation", interpretation: "misread,source-unclear,\u0642\u0631\u0627\u0621\u0629 \u062E\u0627\u0637\u0626\u0629,\u0633\u0648\u0621 \u0642\u0631\u0627\u0621\u0629,misreading,\u0642\u0631\u0623\u062A \u063A\u0644\u0637,\u0642\u0631\u0627\u062A \u063A\u0644\u0637,\u0645\u0634\u0643\u0644\u0629 \u062A\u0631\u062C\u0645\u0629,\u062A\u0631\u062C\u0645\u0629,\u0645\u0627 \u0641\u0647\u0645\u062A \u0627\u0644\u0633\u0624\u0627\u0644,did not read,\u0645\u0627 \u0634\u0641\u062A \u0627\u0644\u0633\u0624\u0627\u0644,translation,language,\u0644\u063A\u0629,\u0645\u0634\u0643\u0644\u0629 \u0644\u063A\u0629,misread the question,\u0642\u0631\u0623\u062A \u0627\u0644\u0633\u0624\u0627\u0644 \u062E\u0637\u0623,language barrier,language issue,\u062D\u0627\u062C\u0632 \u0627\u0644\u0644\u063A\u0629,trick question,\u0633\u0624\u0627\u0644 \u062E\u0627\u062F\u0639,negation,\u0646\u0641\u064A \u0641\u064A \u0627\u0644\u0633\u0624\u0627\u0644,except question,\u0633\u0624\u0627\u0644 \u0627\u0644\u0627\u0633\u062A\u062B\u0646\u0627\u0621,\u0644\u0645 \u0623\u0642\u0631\u0623 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A,did not read options,language difficulty,\u0635\u0639\u0648\u0628\u0629 \u0627\u0644\u0644\u063A\u0629,misread stem,misread options,did not read stem,english difficulty,\u0635\u0639\u0648\u0628\u0629 \u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629,distractor,tricky wording,negation missed,except missed,did not read question,ambiguous,\u063A\u0627\u0645\u0636,\u0635\u064A\u0627\u063A\u0629 \u063A\u0627\u0645\u0636\u0629,poorly worded,\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0633\u0624\u0627\u0644,wrong key,\u0645\u0641\u062A\u0627\u062D \u062E\u0627\u0637\u0626,misinterpreted,\u0642\u0631\u0623\u062A \u062E\u0637\u0623,\u0642\u0631\u0623\u062A \u0627\u0644\u0633\u0624\u0627\u0644 \u063A\u0644\u0637,\u0641\u0647\u0645\u062A \u0627\u0644\u0633\u0624\u0627\u0644 \u063A\u0644\u0637,wording,\u0635\u064A\u0627\u063A\u0629,english,\u062E\u062F\u0627\u0639,\u0641\u062E,trap,except,\u0627\u0633\u062A\u062B\u0646\u0627\u0621,\u0646\u0641\u064A,\u062A\u0631\u062C\u0645\u0629 \u062E\u0627\u0637\u0626\u0629,reading,\u0642\u0631\u0627\u0621\u0629" };
  for (var lk in LC191) LC191[lk].split(",").forEach(function(x) {
    LEGACY_CAUSES[x] = lk;
  });
  function normalizeCause(c) {
    c = trim(c);
    if (ERROR_CAUSES.indexOf(c) >= 0) return c;
    if (Object.prototype.hasOwnProperty.call(LEGACY_CAUSES, c)) return LEGACY_CAUSES[c];
    for (var k in ERROR_CAUSE_AR) if (ERROR_CAUSE_AR[k] === c) return k;
    return "knowledge";
  }
  var CONFIDENCE_GRADES = { low: { ar: "\u0645\u0646\u062E\u0641\u0636\u0629", value: 30 }, mid: { ar: "\u0645\u062A\u0648\u0633\u0637\u0629", value: 60 }, high: { ar: "\u0639\u0627\u0644\u064A\u0629", value: 90 } };
  function normalizeConfidence(input) {
    input = isObj(input) ? input : {};
    var g = trim(input.confidenceGrade || input.grade || (typeof input.confidence === "string" ? input.confidence : ""));
    var g2 = g.replace(/\s*(جدًا|جدا|خالص)$/, "");
    var ga = {};
    var GC191 = { high: "\u0639\u0627\u0644\u064A,\u0645\u062A\u0623\u0643\u062F,\u0645\u062A\u0627\u0643\u062F,\u0623\u0643\u064A\u062F,\u0627\u0643\u064A\u062F,\u0648\u0627\u062B\u0642,\u0639\u0627\u0644\u064A\u0629,\u062B\u0642\u0629 \u0639\u0627\u0644\u064A\u0629,high,sure,certain,confident,very sure,high confidence,\u0645\u062A\u0623\u0643\u062F \u062A\u0645\u0627\u0645\u0627,\u0645\u062A\u0623\u0643\u062F \u062A\u0645\u0627\u0645\u064B\u0627,definitely,full confidence,\u062B\u0642\u0629 \u0643\u0627\u0645\u0644\u0629,very confident,absolutely sure,\u0648\u0627\u062B\u0642 \u062A\u0645\u0627\u0645\u0627,\u0648\u0627\u062B\u0642 \u062A\u0645\u0627\u0645\u064B\u0627,completely sure,100% sure,quite confident,extremely confident,totally sure,absolutely confident,100 percent sure,extremely sure,totally confident,completely confident,absolutely certain,100% confident,really confident,quite certain,super confident,highly confident,strongly confident,very certain,almost certain,nearly certain,\u0648\u0627\u062B\u0642 \u0644\u0644\u063A\u0627\u064A\u0629,totally certain,utterly confident,dead certain,100 percent certain,\u0645\u062A\u0623\u0643\u062F \u0645\u0626\u0629 \u0628\u0627\u0644\u0645\u0626\u0629,\u0648\u0627\u062B\u0642 \u0645\u0626\u0629 \u0628\u0627\u0644\u0645\u0626\u0629,\u062B\u0642\u0629 \u062A\u0627\u0645\u0629,\u064A\u0642\u064A\u0646 \u062A\u0627\u0645,completely certain,fully confident,positive,\u064A\u0642\u064A\u0646,\u0645\u062A\u064A\u0642\u0646,certainty,\u0628\u0627\u0644\u062A\u0623\u0643\u064A\u062F,super sure,really sure,\u062B\u0642\u0629 \u0643\u0628\u064A\u0631\u0629,\u062B\u0642\u0629 \u0642\u0648\u064A\u0629,\u0645\u062A\u0623\u0643\u062F \u0645\u0631\u0629,\u064A\u0642\u064A\u0646 \u0643\u0627\u0645\u0644,\u0645\u062A\u064A\u0642\u0646 \u062A\u0645\u0627\u0645\u0627,almost certainly,\u0634\u0628\u0647 \u0645\u0624\u0643\u062F,\u0645\u0624\u0643\u062F \u062A\u0642\u0631\u064A\u0628\u0627,\u0623\u0638\u0646 \u0628\u0642\u0648\u0629", low: "\u0645\u0646\u062E\u0641\u0636,\u0634\u0627\u0643\u0643,\u0634\u0643,\u062A\u062E\u0645\u064A\u0646,\u0645\u062A\u0631\u062F\u062F,\u0645\u0634 \u0645\u062A\u0623\u0643\u062F,\u0645\u0648 \u0645\u062A\u0623\u0643\u062F,\u0645\u0634 \u0648\u0627\u062B\u0642,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F,\u0645\u0646\u062E\u0641\u0636\u0629,\u062B\u0642\u0629 \u0645\u0646\u062E\u0641\u0636\u0629,low,unsure,uncertain,hesitant,doubtful,not sure,low confidence,\u0645\u0627 \u0645\u062A\u0623\u0643\u062F,not confident,no confidence,\u0628\u062F\u0648\u0646 \u062B\u0642\u0629,\u062E\u0645\u0646\u062A,\u062E\u0645\u0651\u0646\u062A,guessing,pure guess,unlikely,not at all confident,zero confidence,\u0635\u0641\u0631 \u062B\u0642\u0629,no idea,\u0644\u0627 \u0623\u0639\u0631\u0641,\u0644\u0627 \u0627\u0639\u0631\u0641,\u063A\u064A\u0631 \u0648\u0627\u062B\u0642,not confident at all,very unsure,\u0634\u0643 \u0643\u0628\u064A\u0631,very uncertain,no confidence at all,zero percent,\u0644\u0627 \u0623\u0639\u0631\u0641 \u0625\u0637\u0644\u0627\u0642\u0627,\u0644\u0627 \u0627\u0639\u0631\u0641 \u0627\u0637\u0644\u0627\u0642\u0627,no clue,\u0644\u0627 \u0623\u062F\u0631\u064A,\u0644\u0627 \u0627\u062F\u0631\u064A,very doubtful,not very confident,a bit unsure,somewhat unsure,\u063A\u064A\u0631 \u0648\u0627\u062B\u0642 \u0625\u0637\u0644\u0627\u0642\u0627,\u063A\u064A\u0631 \u0648\u0627\u062B\u0642 \u0625\u0637\u0644\u0627\u0642\u064B\u0627,clueless,not sure at all,rather unsure,totally unsure,completely lost,\u0645\u0634 \u0639\u0627\u0631\u0641 \u062E\u0627\u0644\u0635,\u0645\u0634 \u0639\u0627\u0631\u0641,\u0645\u0627 \u0639\u0627\u0631\u0641,\u063A\u064A\u0631 \u0648\u0627\u062B\u0642 \u0623\u0628\u062F\u0627,wild guess,slightly unsure,not very sure,\u0645\u062A\u0634\u0643\u0643,doubt,guess,random,\u0639\u0634\u0648\u0627\u0626\u064A,\u0645\u0627 \u0628\u0639\u0631\u0641,\u062E\u0627\u064A\u0641,\u0642\u0644\u0642,\u0628\u0627\u0644\u062D\u0638,\u062D\u0638,\u0639\u0634\u0648\u0627\u0626\u064A\u0627,\u0645\u0627 \u0639\u0646\u062F\u064A \u0641\u0643\u0631\u0629,\u0644\u0627 \u0641\u0643\u0631\u0629,no idea at all,extremely unsure,quite unsure,a little unsure,\u062B\u0642\u0629 \u0642\u0644\u064A\u0644\u0629,\u062B\u0642\u0629 \u0636\u0639\u064A\u0641\u0629,\u0645\u0627 \u0648\u0627\u062B\u0642,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F \u0623\u0628\u062F\u0627,\u0645\u0627 \u0639\u0646\u062F\u064A \u0623\u064A \u0641\u0643\u0631\u0629,\u062A\u062E\u0645\u064A\u0646 \u0643\u0627\u0645\u0644,\u0628\u0627\u0644\u0635\u062F\u0641\u0629,zero idea,total guess,pure luck,not really sure,barely sure,\u0627\u062D\u062A\u0645\u0627\u0644 \u0636\u0639\u064A\u0641,probably not,\u0644\u0633\u062A \u0645\u062A\u0623\u0643\u062F\u0627,\u0644\u0633\u062A \u0648\u0627\u062B\u0642\u0627,\u062A\u0631\u062F\u062F \u0643\u0628\u064A\u0631,\u062D\u064A\u0631\u0629 \u0643\u0628\u064A\u0631\u0629,quite uncertain,fairly unsure,somewhat uncertain,slightly confident,barely confident,hardly confident,minimal confidence,\u0634\u0643\u0648\u0643 \u0643\u0628\u064A\u0631\u0629,very low confidence,extremely low confidence,almost no confidence,\u062B\u0642\u0629 \u0634\u0628\u0647 \u0645\u0639\u062F\u0648\u0645\u0629,\u0634\u0643\u0648\u0643 \u0643\u062B\u064A\u0631\u0629,\u062A\u0631\u062F\u062F \u0634\u062F\u064A\u062F,\u062D\u064A\u0631\u0629 \u0634\u062F\u064A\u062F\u0629,minimally confident,barely sure at all,skeptical,\u0645\u0634\u0643\u0643,\u0644\u0627 \u062B\u0642\u0629,\u062B\u0642\u0629 \u0645\u0646\u0639\u062F\u0645\u0629,wavering,torn,conflicted,\u0634\u0627\u0643,\u062B\u0642\u0629 \u0645\u0639\u062F\u0648\u0645\u0629,\u0623\u0634\u0643,\u0639\u0646\u062F\u064A \u0634\u0643,\u0627\u062D\u062A\u0645\u0627\u0644 \u0628\u0633\u064A\u0637,\u0627\u062D\u062A\u0645\u0627\u0644 \u0636\u0626\u064A\u0644,not too sure,hardly sure,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F \u062A\u0645\u0627\u0645\u0627,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F \u062A\u0645\u0627\u0645\u064B\u0627,\u062D\u0627\u0626\u0631,\u0645\u062D\u062A\u0627\u0631,not fully sure,not entirely sure,not completely sure,somewhat doubtful,rather doubtful,quite doubtful,deeply unsure,utterly unsure,completely clueless,totally clueless,don't know,dont know,do not know,unknown,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F \u0643\u0644\u064A\u0627,\u063A\u064A\u0631 \u0645\u062A\u0623\u0643\u062F \u0643\u0644\u064A\u064B\u0627,\u062B\u0642\u062A\u064A \u0635\u0641\u0631,\u062A\u062E\u0645\u064A\u0646 \u0639\u0634\u0648\u0627\u0626\u064A,\u0625\u062C\u0627\u0628\u0629 \u0639\u0634\u0648\u0627\u0626\u064A\u0629,pretty unsure,fairly doubtful,completely uncertain,totally uncertain,highly doubtful,unsure at all,zero certainty,no certainty,guessing randomly,random guess,\u062B\u0642\u062A\u064A \u0636\u0639\u064A\u0641\u0629,\u0645\u0627 \u0623\u0639\u0631\u0641,\u062D\u062F\u0633,\u0638\u0646,really unsure,not at all sure,not quite sure,not totally sure,not fully certain,not entirely certain,not completely certain,extremely uncertain,rather uncertain,extremely doubtful,very skeptical,very hesitant,ambivalent,undecided,indecisive,blind guess,guesswork,not a clue,\u062B\u0642\u062A\u064A \u0645\u0639\u062F\u0648\u0645\u0629,\u0645\u0634 \u0639\u0627\u0631\u0641\u0629,\u062A\u062E\u0645\u064A\u0646 \u0645\u062D\u0636,\u0645\u062C\u0631\u062F \u062A\u062E\u0645\u064A\u0646,\u0645\u062C\u0631\u062F \u062D\u062F\u0633,\u0645\u062C\u0631\u062F \u0638\u0646,\u0634\u0643\u0648\u0643,\u062D\u064A\u0631\u0629,\u062D\u064A\u0631\u0627\u0646,\u0636\u0627\u064A\u0639,\u062A\u0627\u064A\u0647,\u0645\u0634 \u0641\u0627\u0647\u0645,\u0645\u0634 \u0641\u0627\u0647\u0645\u0629,\u063A\u064A\u0631 \u0648\u0627\u0636\u062D,\u063A\u064A\u0631 \u0645\u0624\u0643\u062F,\u0623\u0634\u0643 \u0643\u062B\u064A\u0631\u0627,\u0623\u0634\u0643 \u0641\u064A \u0630\u0644\u0643,\u0627\u062D\u062A\u0645\u0627\u0644 \u0635\u063A\u064A\u0631,\u0641\u0631\u0635\u0629 \u0636\u0639\u064A\u0641\u0629,\u0641\u0631\u0635\u0629 \u0635\u063A\u064A\u0631\u0629,don't have a clue,haven't a clue", mid: "\u0645\u062A\u0648\u0633\u0637,\u0646\u0635 \u0646\u0635,\u0645\u062A\u0648\u0633\u0637\u0629,medium,almost sure,\u0634\u0628\u0647 \u0645\u062A\u0623\u0643\u062F,\u062B\u0642\u0629 \u0645\u062A\u0648\u0633\u0637\u0629,maybe,\u0631\u0628\u0645\u0627,\u0623\u0638\u0646,\u0627\u0638\u0646,probably,likely,quite sure,fairly confident,somewhat sure,\u0646\u0635 \u0648\u0646\u0635,fairly sure,kind of sure,pretty confident,fifty fifty,coin flip,\u063A\u0627\u0644\u0628\u0627,\u0639\u0644\u0649 \u0627\u0644\u0623\u0631\u062C\u062D" };
    for (var gk in GC191) GC191[gk].split(",").forEach(function(x) {
      ga[x] = gk;
    });
    ga = ga[g2];
    if (ga) return { value: CONFIDENCE_GRADES[ga].value, grade: ga };
    for (var k in CONFIDENCE_GRADES) if (k === g.toLowerCase() || CONFIDENCE_GRADES[k].ar === g)
      return { value: CONFIDENCE_GRADES[k].value, grade: k };
    var cv = input.confidence;
    if (typeof cv === "string") cv = cv.replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    });
    if (g === "50/50") return { value: 50, grade: "mid" };
    var frac = typeof cv === "string" && /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(cv.trim());
    var rawConf = frac && +frac[2] > 0 ? frac[1] / frac[2] * 100 : typeof cv === "number" ? cv > 0 && cv <= 1 ? cv * 100 : cv : typeof cv === "string" && cv.trim() ? (function(n) {
      return n > 0 && n <= 1 && !/%|\u066A/.test(cv) ? n * 100 : n;
    })(Number(cv.trim().replace(/[%\u066A]$/, "").replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }))) : NaN;
    var value = clamp(Number.isFinite(rawConf) ? rawConf : 60, 0, 100);
    return { value, grade: value >= 80 ? "high" : value >= 50 ? "mid" : "low" };
  }
  function errorPriority(correct, confidence) {
    return !correct && confidence >= 80 ? "high-confidence-error" : !correct ? "error" : "correct";
  }
  function recordError(input) {
    input = isObj(input) ? input : {};
    var cause = normalizeCause(input.cause);
    var conf = normalizeConfidence(input);
    return {
      id: "err-" + hash([input.refId, input.questionId || "", trim(input.title), input.at || "", cause, conf.value].join("|")),
      refId: trim(input.refId),
      questionId: trim(input.questionId || input.refId),
      topicId: trim(input.topicId),
      title: trim(input.title).slice(0, 240),
      cause,
      causeAr: ERROR_CAUSE_AR[cause],
      confidence: conf.value,
      confidenceGrade: conf.grade,
      correct: !!input.correct,
      at: input.at != null && input.at !== "" && isFinite(timeMs(input.at)) ? timeMs(input.at) : Date.now(),
      citation: citationOf(input),
      docId: input.docId || null,
      page: input.page == null ? null : input.page,
      examTitle: trim(input.examTitle),
      cardId: input.cardId || null,
      priority: errorPriority(!!input.correct, conf.value),
      reviewState: "unreviewed",
      medicalApproved: false
    };
  }
  function classifyError(errors, id, cause, grade) {
    return arr(errors).map(function(e) {
      if (!isObj(e) || e.id !== id) return e;
      var c = normalizeCause(cause), conf = normalizeConfidence({ confidenceGrade: grade, confidence: e.confidence });
      var next = Object.assign({}, e, {
        cause: c,
        causeAr: ERROR_CAUSE_AR[c],
        confidence: conf.value,
        confidenceGrade: conf.grade,
        classifiedAt: Date.now()
      });
      next.priority = errorPriority(!!next.correct, conf.value);
      return next;
    });
  }
  function escHtml(t) {
    return str(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function correctAnswerText(q) {
    q = isObj(q) ? q : {};
    var ci = typeof q.correct === "number" && Number.isInteger(q.correct) ? q.correct : typeof q.correct === "string" && /^-?\d+$/.test(q.correct.trim()) ? Number(q.correct) : typeof q.correct === "string" && /^[a-hA-H]$/.test(q.correct.trim()) ? q.correct.trim().toLowerCase().charCodeAt(0) - 97 : typeof q.correct === "string" && "\u0623\u0628\u062C\u062F\u0647\u0648\u0632\u062D".indexOf(q.correct.trim().replace("\u0647\u0640", "\u0647")) >= 0 && q.correct.trim().length <= 2 ? "\u0623\u0628\u062C\u062F\u0647\u0648\u0632\u062D".indexOf(q.correct.trim().replace("\u0647\u0640", "\u0647")) : null;
    if ((q.type === "mcq" || arr(q.options).length) && ci != null && arr(q.options)[ci] != null)
      return trim(q.options[ci]);
    if (q.type === "tf") {
      var tfs = trim(q.correct).toLowerCase();
      var tv = typeof q.correct === "boolean" ? q.correct : ["true", "t", "yes", "\u0635\u062D", "\u0635\u062D\u064A\u062D", "\u0635\u0648\u0627\u0628", "\u0646\u0639\u0645"].indexOf(tfs) >= 0 ? true : ["false", "f", "no", "\u062E\u0637\u0623", "\u062E\u0637\u0627", "\u062E\u0627\u0637\u0626", "\u0644\u0627"].indexOf(tfs) >= 0 ? false : null;
      return tv == null ? "" : tv ? "\u0635\u062D" : "\u062E\u0637\u0623";
    }
    if (arr(q.answers).length) return q.answers.map(trim).filter(Boolean).join(" / ");
    return trim(q.answer);
  }
  function errorToCard(error, question, opts) {
    error = isObj(error) ? error : {};
    question = isObj(question) ? question : {};
    opts = isObj(opts) ? opts : {};
    var now = Number(opts.now) || Date.now();
    var cause = normalizeCause(error.cause);
    var conf = normalizeConfidence(error);
    var cit = citationOf(question) || citationOf(error);
    var refParts = [
      "\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621",
      "\u0633\u0628\u0628: " + ERROR_CAUSE_AR[cause],
      "\u062B\u0642\u0629: " + CONFIDENCE_GRADES[conf.grade].ar + " (" + conf.value + "%)"
    ];
    if (trim(error.examTitle)) refParts.push("\u0627\u0645\u062A\u062D\u0627\u0646: " + trim(error.examTitle));
    if (citeLabel(cit)) refParts.push("\u0645\u0631\u062C\u0639: " + citeLabel(cit));
    else if (question.docId || error.docId) refParts.push("\u0645\u0635\u062F\u0631: " + (question.docId || error.docId) + ((question.page != null ? question.page : error.page) != null ? " \xB7 \u0635\u0641\u062D\u0629 " + (question.page != null ? question.page : error.page) : ""));
    var back = correctAnswerText(question);
    if (trim(question.explanation)) back += (back ? "\n" : "") + trim(question.explanation);
    var key = hash(error.id || error.refId || question.id || plain(question.text) + "|" + trim(error.title) + "|" + back);
    return {
      deckId: opts.deckId || null,
      noteId: "note-err-" + key,
      guid: "err" + key,
      ord: 0,
      type: "basic",
      fields: {
        front: escHtml(plain(question.text) || error.title || ""),
        back: escHtml(back),
        extra: escHtml(refParts.join(" \xB7 "))
      },
      tags: ["error-notebook", "cause-" + cause],
      docId: question.docId || error.docId || null,
      page: question.page != null ? question.page : error.page == null ? null : error.page,
      questionId: question.id || error.questionId || error.refId || null,
      errorId: error.id || null,
      sourceKind: "exam-error",
      citation: cit,
      dedupeKey: "error-card:" + (error.id || key),
      state: "new",
      step: 0,
      due: now,
      interval: 0,
      ease: 2500,
      reps: 0,
      lapses: 0,
      reviewState: "unreviewed",
      medicalApproved: false
    };
  }
  function rankErrors(errors) {
    return arr(errors).filter(isObj).slice().sort(function(a, b) {
      var pa = a.priority === "high-confidence-error" ? 0 : a.correct ? 2 : 1;
      var pb = b.priority === "high-confidence-error" ? 0 : b.correct ? 2 : 1;
      var conf = function(e) {
        var c = Number(e.confidence);
        return isFinite(c) ? c : 0;
      };
      var at = function(e) {
        var t = timeMs(e.at);
        return isFinite(t) ? t : 0;
      };
      return pa - pb || conf(b) - conf(a) || at(b) - at(a);
    });
  }
  function calibration(errors) {
    var rows = arr(errors).filter(isObj);
    var confOf = function(e) {
      var v = e.confidence;
      if (typeof v !== "number" && !(typeof v === "string" && v.trim() !== "")) return null;
      var c = Number(v);
      return isFinite(c) ? clamp(c, 0, 100) : null;
    };
    var buckets = [[0, 49], [50, 69], [70, 84], [85, 100]].map(function(r) {
      var inB = rows.filter(function(e) {
        var c = confOf(e);
        return c != null && c >= r[0] && c <= r[1];
      });
      return {
        range: r[0] + "\u2013" + r[1],
        n: inB.length,
        accuracy: inB.length ? Math.round(100 * inB.filter(function(e) {
          return e.correct;
        }).length / inB.length) : null
      };
    });
    var evidenced = buckets.reduce(function(s, b) {
      return s + b.n;
    }, 0);
    return {
      n: evidenced,
      buckets,
      highConfidenceErrors: rows.filter(function(e) {
        var c = confOf(e);
        return e.priority === "high-confidence-error" || !e.correct && c != null && c >= 80;
      }).length,
      verdict: evidenced < 10 ? "\u0623\u062F\u0644\u0629 \u063A\u064A\u0631 \u0643\u0627\u0641\u064A\u0629 \u0644\u0644\u0645\u0639\u0627\u064A\u0631\u0629" : "\u0645\u0639\u0627\u064A\u0631\u0629 \u062A\u0642\u062F\u064A\u0631\u064A\u0629 \u0645\u0646 \u0645\u062D\u0627\u0648\u0644\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0641\u0642\u0637"
    };
  }
  function undoError(errors, id) {
    return arr(errors).filter(function(e) {
      return e.id !== id;
    });
  }
  var SYSTEM_TAGS = [
    ["cardiovascular", /قلب|اوعيه|شريان|شرايين|وريد|اورده|cardio|heart|arter|vein/i],
    ["respiratory", /ريه|ريتين|ريات|تنفس|قصبه|lung|respir|bronch/i],
    ["nervous", /عصب|اعصاب|دماغ|نخاع|neuro|nerve|brain/i],
    ["musculoskeletal", /عضل|عظم|عظام|مفصل|مفاصل|muscle|bone|joint|msk/i],
    ["digestive", /هضم|كبد|امعاء|معده|digest|liver|gut|gastr/i],
    ["renal", /كلي|بولي|renal|kidney|nephr/i],
    ["endocrine", /هرمون|غده|غدد|endocrine|hormone|gland/i],
    ["immune", /مناع|التهاب|immune|inflamm/i]
  ];
  function systemTags(text) {
    var folded = str(text).replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[إأآٱ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A");
    return SYSTEM_TAGS.filter(function(x) {
      return x[1].test(folded);
    }).map(function(x) {
      return x[0];
    });
  }
  function buildCurriculumMap(input) {
    input = isObj(input) ? input : {};
    var subjects = /* @__PURE__ */ new Map();
    arr(input.subjects).filter(isObj).forEach(function(s) {
      subjects.set(s.id, s.name);
    });
    var indexBy = function(list, keyOf) {
      var m = /* @__PURE__ */ new Map();
      list.forEach(function(x, i) {
        var k = keyOf(x);
        if (k === void 0 && keyOf.length > 1) return;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(i);
      });
      return m;
    };
    var cards = arr(input.cards), questions = arr(input.questions);
    var proposals = arr(input.proposals).map(function(p) {
      return isObj(p && p.value) ? p.value : p;
    });
    var cardByTopic = indexBy(cards, function(c) {
      return c && c.topicId;
    });
    var cardByDoc = indexBy(cards, function(c) {
      return c && c.docId;
    });
    var cardByCite = indexBy(cards, function(c) {
      var cit = citationOf(c);
      return cit ? cit.sourceId : void 0;
    });
    var qByTopic = indexBy(questions, function(q) {
      return q && q.topicId;
    });
    var qBySubject = indexBy(questions, function(q) {
      return q && q.subjectId;
    });
    var qByDoc = indexBy(questions, function(q) {
      return q && q.sourceDocId;
    });
    var anatomyByDoc = indexBy(proposals, function(p) {
      return p && p.kind === "anatomy" && p.citation ? p.citation.sourceId : void 0;
    });
    var pick = function(list, buckets, limit) {
      var bs = buckets.filter(function(b) {
        return b && b.length;
      });
      var pos = bs.map(function() {
        return 0;
      }), out = [], last = -1;
      while (out.length < limit) {
        var best = Infinity, bi = -1;
        for (var j = 0; j < bs.length; j++) {
          if (pos[j] < bs[j].length && bs[j][pos[j]] < best) {
            best = bs[j][pos[j]];
            bi = j;
          }
        }
        if (bi < 0) break;
        pos[bi]++;
        if (best !== last) {
          out.push(list[best]);
          last = best;
        }
      }
      return out;
    };
    var concepts = arr(input.topics).filter(isObj).slice(0, 500).map(function(t) {
      var relatedCards = pick(cards, [
        cardByTopic.get(t.id),
        t.docId ? cardByDoc.get(t.docId) : null,
        t.docId ? cardByCite.get(t.docId) : null
      ], 50);
      var relatedQs = pick(questions, [
        qByTopic.get(t.id),
        qBySubject.get(t.subjectId),
        t.docId ? qByDoc.get(t.docId) : null
      ], 50);
      var anatomy = (t.docId ? pick(proposals, [anatomyByDoc.get(t.docId)], Infinity) : []).map(function(p) {
        return p.payload && p.payload.structureId;
      }).filter(Boolean);
      return {
        id: t.id,
        name: t.name,
        subject: subjects.get(t.subjectId) || t.subjectName || "",
        systems: systemTags([t.name, subjects.get(t.subjectId)].join(" ")),
        prerequisites: arr(t.prerequisites).slice(0, 12),
        sourceIds: arr(t.docs).concat(t.docId ? [t.docId] : []).filter(Boolean),
        cardIds: relatedCards.map(function(c) {
          return c.id;
        }).slice(0, 50),
        questionIds: relatedQs.map(function(q) {
          return q.id;
        }).slice(0, 50),
        anatomyStructureIds: anatomy,
        objective: trim(t.objective || t.name),
        mastery: t.mastery || null,
        reviewState: "unreviewed",
        medicalApproved: false
      };
    });
    var bySystem = {};
    concepts.forEach(function(c) {
      (c.systems.length ? c.systems : ["unclassified"]).forEach(function(s) {
        (bySystem[s] = bySystem[s] || []).push(c.id);
      });
    });
    return {
      concepts,
      bySystem,
      total: concepts.length,
      gaps: concepts.filter(function(c) {
        return !c.sourceIds.length || !c.cardIds.length || !c.questionIds.length;
      }).map(function(c) {
        return { id: c.id, name: c.name, missing: [!c.sourceIds.length && "source", !c.cardIds.length && "cards", !c.questionIds.length && "questions"].filter(Boolean) };
      })
    };
  }
  function citedChunks(chunks) {
    return arr(chunks).filter(function(c) {
      return isObj(c) && trim(c.text) && isObj(c.citation);
    }).slice(0, 40);
  }
  function sentencesOf(chunks) {
    var out = [];
    citedChunks(chunks).forEach(function(c) {
      trim(c.text).split(/(?<=[.!؟?])\s+|\n+/).map(trim).filter(function(s) {
        return s.length >= 18;
      }).slice(0, 8).forEach(function(s) {
        out.push({ text: s.slice(0, 500), citation: c.citation });
      });
    });
    return out.slice(0, 60);
  }
  function mechanismLab(chunks) {
    var causal = sentencesOf(chunks).filter(function(s) {
      return /يؤدي|يسبب|بسبب|لذلك|ثم|يزيد|ينقص|يحفز|يثبط|because|therefore|causes|leads|increases|decreases|stimulates|inhibits/i.test(s.text);
    });
    var steps = (causal.length >= 3 ? causal : sentencesOf(chunks)).slice(0, 7).map(function(s, i) {
      return { id: "step-" + (i + 1), order: i + 1, text: s.text, citation: s.citation, hiddenByDefault: i > 0 };
    });
    return {
      kind: "mechanism",
      steps,
      valid: steps.length >= 3,
      tasks: ["\u0631\u062A\u0651\u0628 \u0627\u0644\u062E\u0637\u0648\u0627\u062A", "\u0623\u062E\u0641\u0650 \u062E\u0637\u0648\u0629 \u0648\u0627\u0633\u062A\u0631\u062C\u0639\u0647\u0627", "\u0645\u0627\u0630\u0627 \u0644\u0648 \u062A\u063A\u064A\u0651\u0631\u062A \u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u0623\u0648\u0644\u0649\u061F \u0623\u062C\u0628 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0641\u0642\u0637"],
      disclaimer: "\u0633\u0644\u0633\u0644\u0629 \u0633\u0628\u0628\u064A\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631\u060C \u0644\u064A\u0633\u062A \u0645\u062D\u0627\u0643\u0627\u0629 \u0641\u0633\u064A\u0648\u0644\u0648\u062C\u064A\u0629 \u0648\u0644\u0627 \u0627\u0639\u062A\u0645\u0627\u062F\u064B\u0627 \u0637\u0628\u064A\u064B\u0627.",
      medicalApproved: false
    };
  }
  function checkMechanismOrder(lab, orderedIds) {
    var expected = arr(lab && lab.steps).map(function(s) {
      return s.id;
    });
    var got = arr(orderedIds);
    return {
      correct: expected.length > 0 && expected.length === got.length && expected.every(function(id, i) {
        return id === got[i];
      }),
      score: expected.length ? got.filter(function(id, i) {
        return id === expected[i];
      }).length + "/" + expected.length : "0/0"
    };
  }
  function integrationLab(chunks) {
    var rows = sentencesOf(chunks);
    function pick(re) {
      return rows.find(function(s) {
        return re.test(s.text);
      }) || null;
    }
    var fields = [
      ["structure", "\u0627\u0644\u0628\u0646\u064A\u0629", pick(/بنية|تركيب|يتكون|structure|composed/i)],
      ["function", "\u0627\u0644\u0648\u0638\u064A\u0641\u0629", pick(/وظيفة|يعمل|يضخ|ينقل|function|pumps|transports/i)],
      ["mechanism", "\u0627\u0644\u0622\u0644\u064A\u0629", pick(/يؤدي|يسبب|يحفز|يثبط|because|causes|stimulates/i)],
      ["difference", "\u0641\u0631\u0642/\u0645\u0642\u0627\u0631\u0646\u0629", pick(/بينما|مقارنة|يختلف|whereas|compared|differs/i)]
    ].map(function(x) {
      return {
        key: x[0],
        label: x[1],
        text: x[2] ? x[2].text : "",
        citation: x[2] ? x[2].citation : null,
        status: x[2] ? "cited-unreviewed" : "missing-from-source"
      };
    });
    return {
      kind: "integration-comparison",
      fields,
      valid: fields.some(function(f) {
        return f.citation;
      }),
      disclaimer: "\u0643\u0644 \u062D\u0642\u0644 \u0628\u0625\u062D\u0627\u0644\u0629 \u0623\u0648 \u0645\u0648\u0633\u0648\u0645 \u0645\u0641\u0642\u0648\u062F\u061B \u063A\u064A\u0631 \u0645\u0631\u0627\u062C\u0639 \u0637\u0628\u064A\u064B\u0627 \u0648\u0644\u0627 \u064A\u0635\u0644\u062D \u0642\u0631\u0627\u0631\u064B\u0627 \u0639\u0644\u0627\u062C\u064A\u064B\u0627.",
      medicalApproved: false
    };
  }
  function dataLab(input) {
    input = isObj(input) ? input : {};
    var text = trim(input.text).replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }).replace(/\u066B/g, ".").replace(/\u066C/g, "");
    var scan = text.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, " ").replace(/\b\d{1,2}-\d{1,2}-\d{4}\b/g, " ").replace(/\b\d{1,2}\/(?:\d{1,2}\/)?\d{4}\b/g, " ").replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, " ").replace(/\bp\s*[<>=≤≥]\s*\d+(?:\.\d+)?/gi, " ").replace(/±\s*\d+(?:\.\d+)?/g, " ").replace(/\b\d{2,3}\s*\/\s*\d{2,3}\b/g, " ").replace(/\b(\d+)\s*\/\s*(\d+)\b/g, function(m, a, b) {
      return Number(b) > 0 && Number(a) < 100 && Number(b) < 100 ? String(Number(a) / Number(b)) : " ";
    }).replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d)[-\u2013\u2014]\s*(?=\d)/g, "$1 ").replace(/(\d)\s+[-\u2013\u2014]\s+(?=\d)/g, "$1 ");
    var nums = (scan.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || []).map(Number).filter(Number.isFinite).slice(0, 100);
    var unit = (text.match(/\b(mmHg|mg\/dL|mmol\/L|g\/dL|bpm|ml|mL|L|kg|cm|mm)\b/) || [])[1] || (/%|٪/.test(text) ? "%" : "") || trim(input.unit);
    var trend = nums.length < 2 ? "insufficient" : nums[nums.length - 1] > nums[0] ? "increasing" : nums[nums.length - 1] < nums[0] ? "decreasing" : "flat";
    var claim = trim(input.claim);
    var overclaim = /يثبت|يؤكد قطع|دائمًا|أبدًا|proves|always|never|causes/i.test(claim) && nums.length < 10;
    return {
      kind: "data-interpretation",
      values: nums,
      unit,
      axes: { x: trim(input.xAxis), y: trim(input.yAxis) },
      trend,
      min: nums.length ? Math.min.apply(null, nums) : null,
      max: nums.length ? Math.max.apply(null, nums) : null,
      conclusionLimit: nums.length < 3 ? "\u0644\u0627 \u0627\u0633\u062A\u0646\u062A\u0627\u062C \u0645\u0646 \u0623\u0642\u0644 \u0645\u0646 3 \u0642\u064A\u0645" : "\u0648\u0635\u0641 \u0627\u062A\u062C\u0627\u0647 \u0641\u0642\u0637\u061B \u0644\u0627 \u0633\u0628\u0628\u064A\u0629 \u062F\u0648\u0646 \u062A\u0635\u0645\u064A\u0645 \u062F\u0631\u0627\u0633\u0629 \u0645\u0646\u0627\u0633\u0628",
      overclaim,
      citation: citationOf(input),
      medicalApproved: false
    };
  }
  function spotterPlan(catalog, state) {
    var items = arr(catalog).filter(isObj).map(function(x) {
      var s = isObj(state) && Object.prototype.hasOwnProperty.call(state, x.id) && isObj(state[x.id]) ? state[x.id] : {};
      return {
        id: x.id,
        labelAr: x.labelAr,
        labelEn: x.labelEn,
        source: "BodyParts3D",
        attribution: "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0",
        nameHiddenUntilReveal: true,
        due: isFinite(timeMs(s.due)) ? timeMs(s.due) : 0,
        intervalDays: Math.max(0, Number(s.intervalDays) || 0),
        reps: Math.max(0, Number(s.reps) || 0)
      };
    }).sort(function(a, b) {
      return a.due - b.due;
    }).slice(0, 50);
    return { items, timerSec: 60, aiAnatomyAllowed: false, uploadAllowed: false };
  }
  function gradeSpotter(state, id, grade, now) {
    var next = isObj(state) ? JSON.parse(JSON.stringify(state)) : {};
    if (["again", "hard", "good", "easy"].indexOf(grade) < 0) return next;
    var own = Object.prototype.hasOwnProperty.call(next, id);
    var cur = own && isObj(next[id]) ? next[id] : { intervalDays: 0, reps: 0 };
    var mult = grade === "again" ? 0 : grade === "hard" ? 1.2 : grade === "easy" ? 2.5 : 1.8;
    var prevInterval = Number(cur.intervalDays);
    cur.intervalDays = grade === "again" ? 0 : Math.max(1, Math.round((isFinite(prevInterval) && prevInterval > 0 ? prevInterval : 1) * mult));
    cur.due = (now != null && now !== "" && isFinite(timeMs(now)) ? timeMs(now) : Date.now()) + cur.intervalDays * 864e5;
    var prevReps = Number(cur.reps);
    cur.reps = (isFinite(prevReps) && prevReps > 0 ? Math.floor(prevReps) : 0) + 1;
    cur.lastGrade = grade;
    Object.defineProperty(next, id, { value: cur, enumerable: true, writable: true, configurable: true });
    return next;
  }
  var ANATOMY_SYSTEMS = {
    skeleton: ["\u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0639\u0638\u0645\u064A", "skeletal"],
    muscles: ["\u0627\u0644\u0639\u0636\u0644\u064A", "muscular"],
    cardio: ["\u0627\u0644\u0642\u0644\u0628\u064A \u0627\u0644\u0648\u0639\u0627\u0626\u064A", "cardiovascular"],
    nervous: ["\u0627\u0644\u0639\u0635\u0628\u064A", "nervous"],
    digestive: ["\u0627\u0644\u0647\u0636\u0645\u064A", "digestive"],
    respiratory: ["\u0627\u0644\u062A\u0646\u0641\u0633\u064A", "respiratory"],
    urinary: ["\u0627\u0644\u0628\u0648\u0644\u064A", "urinary"],
    endocrine: ["\u0627\u0644\u0635\u0645\u0627\u0621", "endocrine"],
    joints: ["\u0627\u0644\u0645\u0641\u0627\u0635\u0644", "joints"],
    lymphatic: ["\u0627\u0644\u0644\u0645\u0641\u064A", "lymphatic"]
  };
  function anatomyTouchCard(part) {
    part = isObj(part) ? part : {};
    var nameAr = trim(part.ar || part.labelAr), nameEn = trim(part.en || part.labelEn);
    var parent = isObj(part.parent) ? part.parent : arr(part.chain)[0] || null;
    var sysKey = trim(part.system || part.cat || part.layer);
    var sys = Object.prototype.hasOwnProperty.call(ANATOMY_SYSTEMS, sysKey) ? ANATOMY_SYSTEMS[sysKey] : null;
    var cls = arr(part.classes).filter(isObj)[0] || null;
    var ar = [], en = [];
    if (nameAr) ar.push(nameAr + (nameEn ? " (" + nameEn + ")" : ""));
    if (trim(part.type)) ar.push("\u0646\u0648\u0639\u0647: " + trim(part.type));
    if (parent && trim(parent.ar)) ar.push("\u062C\u0632\u0621 \u0645\u0646 " + trim(parent.ar));
    if (sys) ar.push("\u0636\u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632 " + sys[0]);
    if (trim(part.side)) ar.push("\u0627\u0644\u062C\u0647\u0629: " + trim(part.side));
    if (nameEn) en.push(nameEn + (nameAr ? " (" + nameAr + ")" : ""));
    if (cls && trim(cls.en)) en.push("classified as " + trim(cls.en));
    if (parent && trim(parent.en)) en.push("part of the " + trim(parent.en));
    if (sys) en.push("in the " + sys[1] + " system");
    if (trim(part.side)) en.push("side: " + trim(part.side));
    return {
      valid: !!(nameAr || nameEn),
      nameAr,
      nameEn,
      explainAr: ar.join("\u060C ") + (ar.length ? "." : ""),
      explainEn: en.join(", ") + (en.length ? "." : ""),
      noteAr: "\u0634\u0631\u062D \u0645\u0648\u0636\u0639\u064A \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A BodyParts3D (\u0627\u0644\u0627\u0633\u0645 \u0648\u0627\u0644\u0627\u0646\u062A\u0645\u0627\u0621 \u0648\u0627\u0644\u062C\u0647\u0627\u0632)\u061B \u0644\u064A\u0633 \u0634\u0631\u062D \u0648\u0638\u064A\u0641\u0629 \u0648\u0644\u0627 \u0627\u0639\u062A\u0645\u0627\u062F\u064B\u0627 \u0637\u0628\u064A\u064B\u0627.",
      noteEn: "Positional explanation from BodyParts3D data (name, part-of, system); not a function claim or medical approval.",
      attribution: "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0",
      fma: trim(part.fma),
      review: trim(part.review),
      reveal: "after-tap-only",
      medicalApproved: false
    };
  }
  function examReport(exam) {
    var qs = arr(exam && exam.questions), answers = isObj(exam && exam.answers) ? exam.answers : {};
    var rows = qs.filter(isObj).map(function(q) {
      var given = Object.prototype.hasOwnProperty.call(answers, q.id) ? answers[q.id] : void 0;
      var answered = given != null && given !== "";
      var correct = false;
      if (answered && (q.type === "mcq" || q.options)) {
        var gi = typeof given === "number" || typeof given === "string" && given.trim() !== "" ? Number(given) : NaN;
        var ci = typeof q.correct === "number" || typeof q.correct === "string" && q.correct.trim() !== "" ? Number(q.correct) : NaN;
        correct = Number.isInteger(gi) && Number.isInteger(ci) && gi === ci && (!Array.isArray(q.options) || gi >= 0 && gi < q.options.length);
      } else if (answered) {
        correct = trim(given).toLowerCase() === trim(q.correct).toLowerCase() && trim(q.correct) !== "";
      }
      return { id: q.id, topic: trim(q.topicId || q.subjectId || q.topic || "general"), correct: !!correct, answered, citation: citationOf(q) };
    });
    return {
      total: rows.length,
      answered: rows.filter(function(r) {
        return r.answered;
      }).length,
      correct: rows.filter(function(r) {
        return r.correct;
      }).length,
      errors: rows.filter(function(r) {
        return r.answered && !r.correct;
      }),
      byTopic: rows.reduce(function(a, r) {
        if (!Object.prototype.hasOwnProperty.call(a, r.topic))
          Object.defineProperty(a, r.topic, { value: { total: 0, correct: 0 }, enumerable: true, writable: true, configurable: true });
        a[r.topic].total++;
        if (r.correct) a[r.topic].correct++;
        return a;
      }, {})
    };
  }
  var DAY_MS = 864e5;
  function activeCards(cards, now) {
    return arr(cards).filter(function(c) {
      return isObj(c) && !c.suspended && !(c.buriedUntil && timeMs(c.buriedUntil) > now);
    });
  }
  function simulateLoad(cards, opts) {
    var now = opts.now, horizon = opts.horizonDays;
    var dueByDay = [], i;
    for (i = 0; i <= horizon; i++) dueByDay.push([]);
    var backlog = 0, freshPool = 0;
    cards.forEach(function(c) {
      if (c.state === "new") {
        freshPool++;
        return;
      }
      var off = Math.floor(((c.due == null || c.due === "" ? now : timeMs(c.due)) - now) / DAY_MS);
      if (off < 0) {
        backlog++;
        off = 0;
      }
      if (off <= horizon) dueByDay[off].push(Math.max(1, Number(c.interval) || 1));
    });
    var days = [], totalReviews = 0, totalNew = 0, peak = 0, overloadDays = 0;
    for (var d = 0; d <= horizon; d++) {
      var reviews = dueByDay[d].length;
      var fresh = d < horizon ? Math.min(opts.newPerDay, freshPool) : 0;
      freshPool -= fresh;
      dueByDay[d].forEach(function(ivl) {
        var next = d + Math.max(1, Math.round(ivl * opts.growth));
        if (next <= horizon) dueByDay[next].push(Math.max(1, Math.round(ivl * opts.growth)));
      });
      for (i = 0; i < fresh; i++) if (d + 1 <= horizon) dueByDay[d + 1].push(1);
      var minutes = Math.round((reviews * opts.secPerReview + fresh * opts.secPerNew) / 60);
      totalReviews += reviews;
      totalNew += fresh;
      peak = Math.max(peak, minutes);
      if (minutes > opts.dailyMinutes) overloadDays++;
      days.push({
        offset: d,
        date: new Date(now + d * DAY_MS).toISOString().slice(0, 10),
        reviews,
        fresh,
        minutes,
        overload: minutes > opts.dailyMinutes
      });
    }
    return {
      days,
      backlog,
      totalReviews,
      totalNew,
      peakMinutes: peak,
      overloadDays,
      avgMinutes: days.length ? Math.round(days.reduce(function(a, x) {
        return a + x.minutes;
      }, 0) / days.length) : 0,
      freshRemaining: freshPool
    };
  }
  function examLoadSimulator(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var examAt = Number(input.examAt) || (input.examDate ? Date.parse(input.examDate) : NaN);
    if (!Number.isFinite(examAt) || examAt <= now)
      return { valid: false, reason: "\u0627\u062E\u062A\u0631 \u062A\u0627\u0631\u064A\u062E \u0627\u0645\u062A\u062D\u0627\u0646 \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644 \u0623\u0648\u0644\u064B\u0627.", offline: true };
    var horizon = Math.min(365, Math.max(1, Math.ceil((examAt - now) / DAY_MS)));
    var base = {
      now,
      horizonDays: horizon,
      dailyMinutes: clamp(input.dailyMinutes || 90, 10, 600),
      secPerReview: clamp(input.secPerReview || 45, 10, 300),
      secPerNew: clamp(input.secPerNew || 90, 20, 600),
      growth: clamp(input.growth || 2.2, 1.2, 4)
    };
    var cards = activeCards(input.cards, now);
    var newPerDay = Math.round(clamp(input.newPerDay == null ? 20 : input.newPerDay, 0, 500));
    function run(n) {
      return simulateLoad(cards, Object.assign({}, base, { newPerDay: n }));
    }
    var current = run(newPerDay);
    var scenarios = [
      { key: "pause-new", label: "\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062C\u062F\u064A\u062F \u0645\u0624\u0642\u062A\u064B\u0627", newPerDay: 0 },
      { key: "half-new", label: "\u0646\u0635\u0641 \u0627\u0644\u062C\u062F\u064A\u062F", newPerDay: Math.floor(newPerDay / 2) },
      { key: "current", label: "\u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u062D\u0627\u0644\u064A", newPerDay }
    ].map(function(s) {
      var r = s.key === "current" ? current : run(s.newPerDay);
      return Object.assign({}, s, {
        peakMinutes: r.peakMinutes,
        avgMinutes: r.avgMinutes,
        overloadDays: r.overloadDays,
        totalReviews: r.totalReviews,
        totalNew: r.totalNew,
        fits: r.overloadDays === 0
      });
    });
    var lo = 0, hi = 500, recommended = 0;
    if (run(0).peakMinutes <= base.dailyMinutes) {
      while (lo <= hi) {
        var mid = Math.floor((lo + hi) / 2);
        if (run(mid).peakMinutes <= base.dailyMinutes) {
          recommended = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
    } else recommended = 0;
    var verdict = current.overloadDays === 0 ? "\u0627\u0644\u062D\u0645\u0644 \u0636\u0645\u0646 \u0648\u0642\u062A\u0643 \u0627\u0644\u064A\u0648\u0645\u064A \u062D\u0633\u0628 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A." : current.backlog > 0 && scenarios[0].overloadDays > 0 ? "\u062D\u062A\u0649 \u0628\u0644\u0627 \u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u0627\u0644\u062D\u0645\u0644 \u0641\u0648\u0642 \u0648\u0642\u062A\u0643: \u062E\u0641\u0651\u0641 \u0627\u0644\u0645\u062A\u0623\u062E\u0631\u0627\u062A \u0623\u0648 \u0632\u062F \u0627\u0644\u062F\u0642\u0627\u0626\u0642 \u0627\u0644\u064A\u0648\u0645\u064A\u0629." : "\u062E\u0641\u0651\u0636 \u0627\u0644\u062C\u062F\u064A\u062F \u0625\u0644\u0649 " + recommended + "/\u064A\u0648\u0645 \u0623\u0648 \u0632\u062F \u0648\u0642\u062A\u0643 \u0627\u0644\u064A\u0648\u0645\u064A \u0644\u0627\u062D\u062A\u0648\u0627\u0621 \u0627\u0644\u0630\u0631\u0648\u0629.";
    return {
      valid: true,
      horizonDays: horizon,
      examDate: new Date(examAt).toISOString().slice(0, 10),
      dailyMinutes: base.dailyMinutes,
      newPerDay,
      backlog: current.backlog,
      days: current.days,
      peakMinutes: current.peakMinutes,
      avgMinutes: current.avgMinutes,
      overloadDays: current.overloadDays,
      totalReviews: current.totalReviews,
      totalNew: current.totalNew,
      scenarios,
      recommendedNewPerDay: recommended,
      verdict,
      assumptions: {
        secPerReview: base.secPerReview,
        secPerNew: base.secPerNew,
        growth: base.growth,
        model: "\u0645\u0631\u0627\u062C\u0639\u0629 \u062C\u064A\u062F\u0629 \u062A\u0646\u0645\u0651\u064A \u0627\u0644\u0641\u0627\u0635\u0644 \xD7" + base.growth + "\u061B \u0627\u0644\u062C\u062F\u064A\u062F \u064A\u0639\u0648\u062F \u063A\u062F\u064B\u0627. \u062A\u0642\u062F\u064A\u0631 \u0639\u0628\u0621 \u0641\u0642\u0637\u060C \u0644\u0627 \u062A\u0646\u0628\u0624 \u0628\u062F\u0631\u062C\u0629."
      },
      offline: true,
      localOnly: true
    };
  }
  function backlogReliefPlan(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var cap = Math.round(clamp(input.dailyCap || 60, 5, 2e3));
    var overdue = activeCards(input.cards, now).filter(function(c) {
      return c.state !== "new" && timeMs(c.due) < now - 36e5;
    }).sort(function(a, b) {
      return Number(b.lapses || 0) - Number(a.lapses || 0) || timeMs(a.due) - timeMs(b.due) || String(a.id).localeCompare(String(b.id));
    });
    var todayStart = new Date(now);
    todayStart.setHours(9, 0, 0, 0);
    var updates = [], perDay = [];
    overdue.forEach(function(c, i) {
      var day = Math.floor(i / cap);
      perDay[day] = (perDay[day] || 0) + 1;
      if (day === 0) return;
      updates.push({
        id: c.id,
        fromDue: timeMs(c.due),
        toDue: todayStart.getTime() + day * DAY_MS,
        dayOffset: day,
        lapses: Number(c.lapses || 0)
      });
    });
    return {
      totalOverdue: overdue.length,
      cap,
      daysNeeded: perDay.length,
      perDay,
      updates,
      moved: updates.length,
      staysToday: Math.min(cap, overdue.length),
      note: "\u062A\u0623\u062C\u064A\u0644 \u0645\u0648\u0632\u0651\u0639 \u0644\u0644\u0645\u062A\u0623\u062E\u0631\u0627\u062A \u0641\u0642\u0637\u061B \u0644\u0627 \u062D\u0630\u0641 \u0648\u0644\u0627 \u0645\u0633\u0627\u0633 \u0628\u0627\u0644\u062C\u062F\u064A\u062F/\u0627\u0644\u0645\u0648\u0642\u0648\u0641/\u0627\u0644\u0645\u062F\u0641\u0648\u0646\u060C \u0648\u0642\u0627\u0628\u0644 \u0644\u0644\u062A\u0631\u0627\u062C\u0639."
    };
  }
  function reliefById(plan) {
    var m = /* @__PURE__ */ new Map();
    arr(plan && plan.updates).forEach(function(u) {
      if (isObj(u) && u.id != null) m.set(typeof u.id + ":" + u.id, u);
    });
    return m;
  }
  function applyReliefToCards(cards, plan) {
    var byId = reliefById(plan);
    return arr(cards).map(function(c) {
      var u = isObj(c) ? byId.get(typeof c.id + ":" + c.id) : null;
      var to = u ? timeMs(u.toDue) : NaN;
      return u && isFinite(to) && to > 0 ? Object.assign({}, c, { due: to, reliefMovedAt: Date.now() }) : c;
    });
  }
  function undoRelief(cards, plan) {
    var byId = reliefById(plan);
    return arr(cards).map(function(c) {
      var u = isObj(c) ? byId.get(typeof c.id + ":" + c.id) : null;
      var from = u ? timeMs(u.fromDue) : NaN;
      return u && isFinite(from) && from > 0 ? Object.assign({}, c, { due: from }) : c;
    });
  }
  function normalizeRect(r) {
    r = isObj(r) ? r : {};
    var num = function(v) {
      if (typeof v === "number") return isFinite(v) ? v : 0;
      if (typeof v === "string" && v.trim()) {
        var pct = /%$/.test(v.trim());
        var n = Number(v.trim().replace(/%$/, "").replace(/[\u0660-\u0669]/g, function(d) {
          return d.charCodeAt(0) - 1632;
        }).replace(/\u066B/g, "."));
        return isFinite(n) ? pct ? n / 100 : n : 0;
      }
      return 0;
    };
    if (r.w == null && r.h == null && (r.x2 != null || r.y2 != null)) {
      var cx = num(r.x1 != null ? r.x1 : r.x), cy = num(r.y1 != null ? r.y1 : r.y);
      r = Object.assign({}, r, { x: cx, y: cy, w: num(r.x2) - cx, h: num(r.y2) - cy });
    }
    var x = clamp(num(r.x), 0, 1), y = clamp(num(r.y), 0, 1);
    var w = clamp(num(r.w), -1, 1), h = clamp(num(r.h), -1, 1);
    if (w < 0) {
      x += w;
      w = -w;
    }
    if (h < 0) {
      y += h;
      h = -h;
    }
    x = clamp(x, 0, 0.98);
    y = clamp(y, 0, 0.98);
    w = clamp(w, 0.02, 1 - x);
    h = clamp(h, 0.02, 1 - y);
    return {
      x: +x.toFixed(4),
      y: +y.toFixed(4),
      w: +w.toFixed(4),
      h: +h.toFixed(4),
      label: trim(r.label).slice(0, 120)
    };
  }
  function occlusionFront(imageDataUrl, rects, title) {
    var masks = rects.map(function(r, i) {
      var cx = ((r.x + r.w / 2) * 100).toFixed(1), cy = ((r.y + r.h / 2) * 100).toFixed(1);
      return '<rect x="' + (r.x * 100).toFixed(1) + '" y="' + (r.y * 100).toFixed(1) + '" width="' + (r.w * 100).toFixed(1) + '" height="' + (r.h * 100).toFixed(1) + '" fill="#1f2430" opacity="0.94"></rect><text x="' + cx + '" y="' + cy + '" fill="#ffffff" font-size="6" text-anchor="middle">' + (i + 1) + "\u061F</text>";
    }).join("");
    return '<div class="apex-occ-wrap"><img src="' + imageDataUrl + '" alt="' + escHtml(title || "\u0635\u0648\u0631\u0629 \u0645\u062E\u0641\u064A\u0629 \u0627\u0644\u0623\u062C\u0632\u0627\u0621") + '"><svg class="apex-occ-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + masks + "</svg></div><p>" + escHtml(title || "\u0645\u0627 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0645\u062E\u0641\u064A\u0629\u061F") + "</p>";
  }
  function occlusionCard(input) {
    input = isObj(input) ? input : {};
    var img = str(input.imageDataUrl);
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img))
      return { valid: false, reason: "\u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629\u061B \u0627\u0644\u062A\u0642\u0637 \u0644\u0642\u0637\u0629 3D \u0623\u0648 \u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629." };
    if (img.length > 12e5)
      return { valid: false, reason: "\u0627\u0644\u0635\u0648\u0631\u0629 \u0643\u0628\u064A\u0631\u0629 \u062C\u062F\u064B\u0627 \u0644\u0628\u0637\u0627\u0642\u0629\u061B \u0635\u063A\u0651\u0631\u0647\u0627 \u0623\u0648\u0644\u064B\u0627 (\u062A\u064F\u0636\u063A\u0637 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0641\u064A \u0627\u0644\u0648\u0627\u062C\u0647\u0629)." };
    var rects = arr(input.rects).map(normalizeRect).slice(0, 20);
    if (!rects.length) return { valid: false, reason: "\u0627\u0631\u0633\u0645 \u0645\u0633\u062A\u0637\u064A\u0644 \u0625\u062E\u0641\u0627\u0621 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644." };
    var now = Number(input.now) || Date.now();
    var title = trim(input.title).slice(0, 160) || "\u0645\u0627 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0645\u062E\u0641\u064A\u0629\u061F";
    var labels = rects.map(function(r, i) {
      return i + 1 + ". " + (r.label || "\u062C\u0632\u0621 \u0645\u062E\u0641\u064A");
    }).join("<br>");
    var attribution = trim(input.attribution) || "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0";
    var key = hash(img + JSON.stringify(rects));
    return { valid: true, card: {
      deckId: input.deckId || null,
      noteId: "note-occ-" + key,
      guid: "occ" + key,
      ord: 0,
      type: "basic",
      imageCard: 1,
      occlusion: 1,
      fields: {
        front: occlusionFront(img, rects, title),
        back: '<div class="apex-occ-wrap"><img src="' + img + '" alt="' + escHtml(title) + '"></div><p>' + escHtml(labels).replace(/&lt;br&gt;/g, "<br>") + "</p>",
        extra: escHtml(attribution + " \xB7 \u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629 \u0645\u0646 \u0644\u0642\u0637\u0629 \u0645\u062D\u0644\u064A\u0629\u061B \u063A\u064A\u0631 \u0645\u0631\u0627\u062C\u0639 \u0637\u0628\u064A\u064B\u0627.")
      },
      tags: ["image-occlusion"],
      sourceKind: "image-occlusion",
      occlusionRects: rects,
      attribution,
      dedupeKey: "occlusion:" + key,
      state: "new",
      step: 0,
      due: now,
      interval: 0,
      ease: 2500,
      reps: 0,
      lapses: 0,
      reviewState: "unreviewed",
      medicalApproved: false
    } };
  }
  var AR_STOP = { "\u0627\u0644\u062A\u064A": 1, "\u0627\u0644\u0630\u064A": 1, "\u0647\u0630\u0627": 1, "\u0647\u0630\u0647": 1, "\u0639\u0644\u0649": 1, "\u0625\u0644\u0649": 1, "\u0645\u0646": 1, "\u0641\u064A": 1, "\u0623\u0646": 1, "\u0625\u0646": 1, "\u0645\u0627": 1, "\u0644\u0627": 1, "\u0644\u0645": 1, "\u0647\u0648": 1, "\u0647\u064A": 1, "\u0643\u0627\u0646": 1, "\u064A\u0643\u0648\u0646": 1, "\u0628\u064A\u0646": 1, "\u0639\u0646\u062F": 1, "\u0628\u0639\u062F": 1, "\u0642\u0628\u0644": 1, "\u0623\u064A\u0636\u0627": 1, "\u0623\u064A\u0636\u064B\u0627": 1, "\u0643\u0645\u0627": 1, "\u0639\u0628\u0631": 1, "\u0646\u062D\u0648": 1, "\u0630\u0648": 1, "\u0630\u0627\u062A": 1, "\u0643\u0644": 1, "\u0623\u064A": 1, "\u063A\u064A\u0631": 1, "\u0644\u062F\u0649": 1 };
  function highlightToCloze(text, opts) {
    opts = isObj(opts) ? opts : {};
    var src = trim(str(text).replace(/\{\{|\}\}/g, "")).slice(0, 2e3);
    var max = Math.round(clamp(opts.max || 3, 1, 6));
    if (src.length < 12) return { valid: false, reason: "\u0627\u0644\u0646\u0635 \u0642\u0635\u064A\u0631 \u062C\u062F\u064B\u0627 \u0644\u0627\u0642\u062A\u0631\u0627\u062D \u0641\u0631\u0627\u063A\u0627\u062A.", clozeText: src, terms: [] };
    var found = [];
    function add(term, score, why) {
      term = trim(term).replace(/^[،؛:.()«»"']+|[،؛:.()«»"']+$/g, "");
      if (term.length < 2 || term.length > 60) return;
      var at = src.indexOf(term);
      if (at < 0) return;
      if (found.some(function(f) {
        return f.term === term || f.term.indexOf(term) >= 0 || term.indexOf(f.term) >= 0;
      })) return;
      found.push({ term, score, why, at });
    }
    var NUM = "[\\d\\u0660-\\u0669]+(?:[.,\\u066B][\\d\\u0660-\\u0669]+)?", UNIT = "\\s?(?:mmHg|mg\\/dL|mmol\\/L|g\\/dL|bpm|%|\\u066A|mg|mcg|\xB5g|ml|mL|L|kg|cm|mm|\u0645\u0644\u063A|\u0645\u063A|\u0645\u0644|\u0643\u063A|\u0633\u0645|\u0645\u0645)";
    (src.match(new RegExp(NUM + "\\s?[-\u2013\\/]\\s?" + NUM + UNIT, "g")) || []).forEach(function(t) {
      add(t, 95, "\u0642\u064A\u0645\u0629 \u0648\u0648\u062D\u062F\u0629");
    });
    (src.match(new RegExp(NUM + UNIT, "g")) || []).forEach(function(t) {
      add(t, 90, "\u0642\u064A\u0645\u0629 \u0648\u0648\u062D\u062F\u0629");
    });
    (src.match(/[«"“]([^»"”]{2,50})[»"”]/g) || []).forEach(function(t) {
      add(t.slice(1, -1), 80, "\u0645\u0635\u0637\u0644\u062D \u0645\u0642\u062A\u0628\u0633");
    });
    (src.match(/\b[A-Z][a-z]+(?:\s[A-Z]?[a-z]+){0,2}\b/g) || []).forEach(function(t) {
      add(t, 70, "\u0645\u0635\u0637\u0644\u062D \u0644\u0627\u062A\u064A\u0646\u064A");
    });
    var defRe = /(?:يسمى|تسمى|يُسمى|هو|هي|يعني|عبارة عن)\s+([\u0600-\u06FF]{3,}(?:\s+[\u0600-\u06FF]{3,})?)/g, m;
    while (m = defRe.exec(src)) add(m[1], 75, "\u062A\u0639\u0631\u064A\u0641");
    src.split(/\s+/).forEach(function(w) {
      var clean = w.replace(/[^\u0600-\u06FF]/g, "");
      if (clean.length >= 6 && !AR_STOP[clean]) add(clean, 40 + Math.min(20, clean.length), "\u0643\u0644\u0645\u0629 \u0645\u0641\u062A\u0627\u062D\u064A\u0629");
    });
    var picked = found.sort(function(a, b) {
      return b.score - a.score || a.at - b.at;
    }).slice(0, max).sort(function(a, b) {
      return a.at - b.at;
    });
    if (!picked.length) return { valid: false, reason: "\u0644\u0645 \u0623\u062C\u062F \u0645\u0635\u0637\u0644\u062D\u064B\u0627 \u0648\u0627\u0636\u062D\u064B\u0627\u061B \u062D\u062F\u0651\u062F \u0627\u0644\u0641\u0631\u0627\u063A \u064A\u062F\u0648\u064A\u064B\u0627.", clozeText: src, terms: [] };
    var out = src;
    picked.slice().sort(function(a, b) {
      return b.at - a.at;
    }).forEach(function(f) {
      var n = picked.indexOf(f) + 1;
      out = out.slice(0, f.at) + "{{c" + n + "::" + f.term + "::" + f.term.slice(0, 1) + "\u2026}}" + out.slice(f.at + f.term.length);
    });
    return {
      valid: true,
      clozeText: out,
      terms: picked.map(function(f) {
        return { term: f.term, why: f.why };
      }),
      note: "\u0627\u0642\u062A\u0631\u0627\u062D \u062D\u062A\u0645\u064A \u0628\u0644\u0627 AI\u061B \u0639\u062F\u0651\u0644\u0647 \u0642\u0628\u0644 \u0627\u0644\u062D\u0641\u0638."
    };
  }
  function clozeCardsFromHighlight(input) {
    input = isObj(input) ? input : {};
    var hl = isObj(input.highlight) ? input.highlight : {};
    var text = trim(input.clozeText || hl.text);
    var nums = [], re = /\{\{c(\d+)::/g, m;
    while (m = re.exec(text)) if (+m[1] >= 1 && nums.indexOf(+m[1]) < 0) nums.push(+m[1]);
    if (!nums.length) return { valid: false, reason: "\u0644\u0627 \u0641\u0631\u0627\u063A\u0627\u062A {{c1::...}} \u0641\u064A \u0627\u0644\u0646\u0635.", cards: [] };
    var now = Number(input.now) || Date.now();
    var ref = [
      "\u062A\u0638\u0644\u064A\u0644",
      input.docName ? "\u0645\u0635\u062F\u0631: " + trim(input.docName) : "",
      hl.page != null ? "\u0635\u0641\u062D\u0629 " + hl.page : ""
    ].filter(Boolean).join(" \xB7 ");
    var key = hash((hl.id || "") + text);
    return { valid: true, cards: nums.sort(function(a, b) {
      return a - b;
    }).map(function(n) {
      return {
        deckId: input.deckId || null,
        noteId: "note-hlcloze-" + key,
        guid: "hlc" + key,
        ord: n,
        type: "cloze",
        fields: { cloze: escHtml(text).replace(/\{\{c(\d+)::/g, "{{c$1::"), extra: escHtml(ref) },
        tags: ["highlight", "cloze"],
        docId: input.docId || hl.docId || null,
        page: hl.page == null ? null : hl.page,
        hlId: hl.id || null,
        hlGroup: hl.group || null,
        sourceKind: "highlight-cloze",
        dedupeKey: "hl-cloze:" + key + ":" + n,
        state: "new",
        step: 0,
        due: now,
        interval: 0,
        ease: 2500,
        reps: 0,
        lapses: 0,
        reviewState: "unreviewed",
        medicalApproved: false
      };
    }) };
  }
  function presenterSession(input) {
    input = isObj(input) ? input : {};
    var raw = Array.isArray(input.slides) ? input.slides : str(input.outline).split(/\n+/).map(function(ln) {
      var parts = ln.split("|");
      var title = trim(parts[0]).replace(/^#{1,6}\s+/, "").replace(/^[-*•>]\s+/, "").replace(/^[\d\u0660-\u0669]{1,3}[.)]\s+/, "").replace(/^\*\*(.+)\*\*$/, "$1").trim();
      return { title, notes: trim(parts.slice(1).join("|")) };
    });
    var slides = raw.filter(isObj).map(function(s, i) {
      var t = trim(s.title || s.text).replace(/^#{1,6}\s+/, "").replace(/^[-*•>]\s*/, "").replace(/^[\d\u0660-\u0669]{1,3}[.)]\s+/, "").replace(/^\*\*(.+)\*\*$/, "$1").trim();
      return {
        index: i + 1,
        title: t.slice(0, 300),
        body: trim(s.body).slice(0, 1e3),
        notes: trim(s.notes).slice(0, 1e3)
      };
    }).filter(function(s) {
      return s.title || s.body;
    }).slice(0, 200);
    var current = Math.round(clamp(typeof input.current === "boolean" ? 0 : input.current || 0, 0, Math.max(0, slides.length - 1)));
    return {
      valid: slides.length > 0,
      slides,
      total: slides.length,
      current,
      slide: slides[current] || null,
      next: slides[current + 1] || null,
      progress: slides.length ? Math.round(100 * (current + 1) / slides.length) : 0,
      reason: slides.length ? "" : "\u0627\u0644\u0635\u0642 \u0645\u062E\u0637\u0637 \u0634\u0631\u0627\u0626\u062D: \u0633\u0637\u0631 \u0644\u0643\u0644 \u0634\u0631\u064A\u062D\u0629\u060C \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0628\u0639\u062F |"
    };
  }
  function presenterMove(session, delta) {
    var total = session && session.total || 0;
    var step = typeof delta === "number" || typeof delta === "string" && delta.trim() !== "" ? Number(delta) || 0 : 0;
    var cur0 = session && typeof session.current === "number" ? session.current : 0;
    var current = Math.round(clamp(cur0 + step, 0, Math.max(0, total - 1)));
    return presenterSession({ slides: session && session.slides, current });
  }
  function formatTimestamp(sec) {
    sec = (typeof sec === "number" || typeof sec === "string" && sec.trim() !== "") && isFinite(Number(sec)) ? Math.max(0, Math.round(Number(sec))) : 0;
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var mm = (m < 10 ? "0" : "") + m, ss = (s < 10 ? "0" : "") + s;
    return (h ? h + ":" : "") + mm + ":" + ss;
  }
  function parseTimestamp(text) {
    var folded = trim(text).replace(/^\[\s*(.*?)\s*\]$|^\((.*?)\)$/, "$1$2").replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }).replace(/^(?:t=|@)\s*/, "").replace(/ثواني|ثانية|ثوانٍ/g, "s").replace(/دقائق|دقيقة/g, "m").replace(/ساعات|ساعة/g, "h");
    var m = /^(\d+):([0-5]\d):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(folded);
    if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + (m[4] ? Number("0." + m[4]) : 0);
    m = /^(\d+):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(folded);
    if (m) return Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number("0." + m[3]) : 0);
    m = /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in)?)?\s*(?:(\d+(?:\.\d+)?)\s*s?)?$/i.exec(folded);
    if (m && (m[1] || m[2] || m[3])) return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    return null;
  }
  function parseTranscript(text) {
    var segments = [], errors = [];
    str(text).split(/\n+/).map(trim).filter(Boolean).slice(0, 500).forEach(function(ln, i) {
      var m = /^[\[(]?([\d\u0660-\u0669\u06F0-\u06F9]+(?::[\d\u0660-\u0669\u06F0-\u06F9]+){1,2})(?:\.(\d{1,3}))?[\])]?\s*[-–:]?\s*(.*)$/.exec(ln);
      if (!m || parseTimestamp(m[1]) == null) {
        errors.push({ line: i + 1, text: ln.slice(0, 80) });
        return;
      }
      var sec = parseTimestamp(m[1]) + (m[2] ? Number("0." + m[2]) : 0);
      if (segments.length && sec < segments[segments.length - 1].startSec)
        errors.push({ line: i + 1, text: ln.slice(0, 80), reason: "out-of-order" });
      segments.push({ startSec: sec, text: trim(m[3]).slice(0, 2e3) });
    });
    return { segments, errors, valid: segments.length > 0 && !errors.some(function(e) {
      return e.reason === "out-of-order";
    }) };
  }
  function retimeTranscript(segments, edits) {
    edits = isObj(edits) ? edits : {};
    var problems = [];
    var out = arr(segments).map(function(s, i) {
      s = isObj(s) ? s : {};
      var hasEdit = edits[i] != null && trim(edits[i]) !== "";
      var v = hasEdit ? parseTimestamp(edits[i]) : null;
      if (hasEdit && v == null) problems.push({ index: i, reason: "\u0637\u0627\u0628\u0639 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D: " + trim(edits[i]).slice(0, 40) });
      var orig = typeof s.startSec === "number" && isFinite(s.startSec) ? Math.max(0, s.startSec) : 0;
      return { startSec: v != null ? v : orig, text: trim(s.text) };
    });
    out.forEach(function(s, i) {
      if (i && s.startSec < out[i - 1].startSec)
        problems.push({ index: i, reason: "\u0627\u0644\u0637\u0627\u0628\u0639 " + formatTimestamp(s.startSec) + " \u0642\u0628\u0644 \u0627\u0644\u0633\u0627\u0628\u0642 " + formatTimestamp(out[i - 1].startSec) });
    });
    return {
      segments: out,
      problems,
      valid: problems.length === 0,
      text: out.map(function(s) {
        return "[" + formatTimestamp(s.startSec) + "] " + s.text;
      }).join("\n")
    };
  }
  function trustAudit(input) {
    input = isObj(input) ? input : {};
    var records = arr(input.records).filter(isObj);
    var cited = records.filter(function(r) {
      return citationOf(r);
    }).length;
    var reviewed = records.filter(function(r) {
      return r.reviewState === "human-reviewed" || r.medicalApproved === true;
    }).length;
    var storage = isObj(input.storage) ? input.storage : {};
    var lastExportAt = isFinite(timeMs(input.lastExportAt)) ? timeMs(input.lastExportAt) : 0;
    var nowMs = isFinite(timeMs(input.now)) && timeMs(input.now) > 0 ? timeMs(input.now) : Date.now();
    var ageDays = lastExportAt > 0 ? Math.max(0, Math.floor((nowMs - lastExportAt) / 864e5)) : null;
    return {
      records: records.length,
      cited,
      uncited: records.length - cited,
      humanReviewed: reviewed,
      unreviewed: records.length - reviewed,
      states: {
        citedUnreviewed: records.filter(function(r) {
          return citationOf(r) && !r.medicalApproved;
        }).length,
        uncitedUnreviewed: records.filter(function(r) {
          return !citationOf(r) && !r.medicalApproved;
        }).length
      },
      storage: {
        persisted: !!storage.persisted,
        usage: typeof storage.usage === "number" && isFinite(storage.usage) && storage.usage > 0 ? storage.usage : 0,
        quota: typeof storage.quota === "number" && isFinite(storage.quota) && storage.quota > 0 ? storage.quota : 0,
        honestLabel: storage.persisted ? "\u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062F\u0627\u0626\u0645\u061B \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0645\u0627 \u0632\u0627\u0644 \u0636\u0631\u0648\u0631\u064A\u064B\u0627" : "\u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u063A\u064A\u0631 \u0645\u0636\u0645\u0648\u0646 \u0627\u0644\u062F\u064A\u0645\u0648\u0645\u0629\u061B \u0635\u062F\u0651\u0631 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629"
      },
      exportReminder: ageDays == null || ageDays >= 7,
      exportAgeDays: ageDays,
      cleanImportChecklist: ["\u0645\u0639\u0627\u064A\u0646\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642", "\u0627\u0633\u062A\u0628\u0639\u0627\u062F \u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D", "\u0641\u062D\u0635 \u0627\u0644\u0625\u062D\u0627\u0644\u0627\u062A \u0648\u0627\u0644\u062B\u0646\u0627\u0626\u064A\u0627\u062A \u0627\u0644\u0645\u0641\u0642\u0648\u062F\u0629", "\u062A\u0637\u0628\u064A\u0642 \u0630\u0631\u064A \u0648\u062A\u0631\u0627\u062C\u0639"],
      medicalApprovedByDefault: false
    };
  }
  function idb() {
    return new Promise(function(resolve, reject) {
      if (!global.indexedDB) return reject(new Error("IndexedDB unavailable"));
      var req = global.indexedDB.open("fariss-uni");
      req.onsuccess = function() {
        resolve(req.result);
      };
      req.onerror = function() {
        reject(req.error);
      };
    });
  }
  function loadState() {
    return idb().then(function(db) {
      return new Promise(function(resolve) {
        try {
          var tx = db.transaction("stats", "readonly"), req = tx.objectStore("stats").get(STATE_KEY);
          req.onsuccess = function() {
            resolve(isObj(req.result && req.result.value) ? req.result.value : {});
          };
          req.onerror = function() {
            resolve({});
          };
        } catch (e) {
          resolve({});
        }
      });
    }).catch(function() {
      try {
        return JSON.parse(global.localStorage.getItem(STATE_KEY) || "{}");
      } catch (e) {
        return {};
      }
    });
  }
  function saveState(state) {
    var clean = JSON.parse(JSON.stringify(state || {}));
    return idb().then(function(db) {
      return new Promise(function(resolve) {
        try {
          var tx = db.transaction("stats", "readwrite");
          tx.objectStore("stats").put({ key: STATE_KEY, value: clean, updated: Date.now() });
          tx.oncomplete = function() {
            resolve(true);
          };
          tx.onerror = function() {
            resolve(false);
          };
        } catch (e) {
          resolve(false);
        }
      });
    }).catch(function() {
      try {
        global.localStorage.setItem(STATE_KEY, JSON.stringify(clean));
        return true;
      } catch (e) {
        return false;
      }
    });
  }
  function loadData() {
    var stores = ["cards", "questions", "documents", "subjects", "topics", "evidence", "tasks", "stats", "attempts", "decks"];
    return idb().then(function(db) {
      return Promise.all(stores.map(function(name) {
        return new Promise(function(resolve) {
          try {
            var req = db.transaction(name, "readonly").objectStore(name).getAll();
            req.onsuccess = function() {
              resolve([name, req.result || []]);
            };
            req.onerror = function() {
              resolve([name, []]);
            };
          } catch (e) {
            resolve([name, []]);
          }
        });
      })).then(function(pairs) {
        var out = {};
        pairs.forEach(function(p) {
          out[p[0]] = p[1];
        });
        return out;
      });
    }).catch(function() {
      return {};
    });
  }
  function putRecord(store, rec) {
    return idb().then(function(db) {
      return new Promise(function(resolve) {
        try {
          var tx = db.transaction(store, "readwrite");
          tx.objectStore(store).put(rec);
          tx.oncomplete = function() {
            resolve(true);
          };
          tx.onerror = function() {
            resolve(false);
          };
        } catch (e) {
          resolve(false);
        }
      });
    }).catch(function() {
      return false;
    });
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(label, fn, cls) {
    var b = el("button", "btn sm " + (cls || ""), label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function citeNode(citation) {
    var label = citeLabel(citation);
    var target = citationTarget(citation);
    if (!target) {
      var sp = el("span", "small muted", label);
      sp.dir = "auto";
      return sp;
    }
    var b = btn("\u{1F4C4} " + label, function() {
      location.hash = "#/" + target.route;
    }, "ghost");
    b.setAttribute("aria-label", "\u0627\u0641\u062A\u062D \u0627\u0644\u0645\u0635\u062F\u0631: " + label + (target.page ? " \u2014 \u0635\u0641\u062D\u0629 " + target.page : ""));
    b.title = b.getAttribute("aria-label");
    b.dir = "auto";
    return b;
  }
  function card(title, note) {
    var c = el("div", "card mb");
    c.append(el("div", "card-title", title));
    if (note) {
      var d = el("details", "small muted");
      d.append(el("summary", null, "\u0643\u064A\u0641 \u064A\u0639\u0645\u0644\u061F"), el("p", "small muted", note));
      c.append(d);
    }
    return c;
  }
  function line(parent, text, cls) {
    var p = el("p", cls || "small", text);
    p.dir = "auto";
    parent.append(p);
    return p;
  }
  function analyticsFor(data) {
    if (!global.ApexStudio || !global.ApexStudio.analyzeLearning) return null;
    var proposals = arr(data.stats).filter(function(r) {
      return String(r.key).indexOf("source-link-proposal:") === 0 || String(r.key).indexOf("source-proposal:") === 0;
    });
    return global.ApexStudio.analyzeLearning({
      topics: data.topics || [],
      cards: data.cards || [],
      questions: data.questions || [],
      proposals,
      tasks: data.tasks || [],
      dailyMinutes: 90
    });
  }
  function mountToday(host, data, state, save) {
    var analytics = analyticsFor(data);
    var c = card("\u062C\u0644\u0633\u0629 \u0627\u0644\u064A\u0648\u0645 \u0628\u0636\u063A\u0637\u0629 \u0648\u0627\u062D\u062F\u0629", "\u0632\u0631 \u0648\u0627\u062D\u062F \u064A\u062C\u0645\u0639 \u0628\u0637\u0627\u0642\u0627\u062A FSRS \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629 \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0636\u0639\u0641 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0646 \u0645\u062D\u0627\u0648\u0644\u0627\u062A\u0643 \u0627\u0644\u0645\u062D\u0644\u064A\u0629. \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0628\u0627\u0644\u0643\u0627\u0645\u0644\u061B \u0627\u0644\u062A\u0642\u062F\u0645 \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.");
    var mins = document.createElement("select");
    mins.setAttribute("aria-label", "\u0645\u062F\u0629 \u0627\u0644\u062C\u0644\u0633\u0629 \u0628\u0627\u0644\u062F\u0642\u0627\u0626\u0642");
    [15, 30, 60].forEach(function(m) {
      var o = el("option", "", m + " \u062F\u0642\u064A\u0642\u0629");
      o.value = m;
      if (m === 30) o.selected = true;
      mins.append(o);
    });
    var plan0 = todaySessionPlan(data, state, { minutes: 30, weakTopics: analytics ? analytics.weakTopics : [] });
    line(c, "\u0627\u0644\u0645\u0633\u062A\u062D\u0642 \u0627\u0644\u0622\u0646: FSRS " + plan0.counts.due + " \xB7 \u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A " + plan0.counts.examRetest + " \xB7 \u0636\u0639\u0641 \u0645\u062B\u0628\u062A " + plan0.counts.weaknessRetest + " \xB7 \u062C\u062F\u064A\u062F " + plan0.counts.fresh + " \xB7 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u2713", "small muted");
    var out = el("div");
    var startBtn = btn("\u25B6 \u0627\u0628\u062F\u0623 \u062C\u0644\u0633\u0629 \u0627\u0644\u064A\u0648\u0645", function() {
      var session = todaySessionPlan(data, state, { minutes: Number(mins.value), weakTopics: analytics ? analytics.weakTopics : [] });
      out.textContent = "";
      line(out, "\u0627\u0644\u062E\u0637\u0629 (" + session.minutes + "\u062F): \u0645\u0633\u062A\u062D\u0642 " + session.counts.due + " \xB7 \u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631 " + (session.counts.examRetest + session.counts.weaknessRetest) + " \xB7 \u062C\u062F\u064A\u062F " + session.counts.fresh + " \xB7 \u0623\u0646\u062C\u0632\u062A " + session.completed + "/" + session.total + " \xB7 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u2713");
      if (!session.items.length) line(out, session.emptyReason, "small muted");
      var dueLeft = session.items.filter(function(x) {
        return x.kind === "fsrs-due" || x.kind === "new";
      }).length;
      if (dueLeft) out.append(btn("\u0631\u0627\u062C\u0639 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0629 (" + dueLeft + ")", function() {
        location.hash = "#/flashcards/review/all";
      }));
      session.items.forEach(function(item) {
        var row = el("div", "row wrap gap-s");
        var kindAr = item.kind === "fsrs-due" ? "FSRS \u0645\u0633\u062A\u062D\u0642" : item.kind === "exam-retest" ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u062E\u062A\u0628\u0627\u0631" : item.kind === "weakness-retest" ? "\u0636\u0639\u0641 \u0645\u062B\u0628\u062A" : "\u062C\u062F\u064A\u062F";
        row.append(el("span", "chip", kindAr), el("span", "grow", item.title));
        if (item.kind === "exam-retest") row.append(el(
          "span",
          "small muted",
          item.provenWeak ? "\u0623\u062E\u0637\u0623\u062A \u0641\u064A\u0647\u0627 " + item.misses + " \u0645\u0631\u0627\u062A" : "\u062E\u0637\u0623 \u0648\u0627\u062D\u062F \u062D\u062A\u0649 \u0627\u0644\u0622\u0646"
        ));
        if (item.citation) row.append(citeNode(item.citation));
        var doneBtn = btn(item.done ? "\u062A\u0645 \u2713" : "\u0625\u0646\u0647\u0627\u0621", function() {
          state.todayProgress = completeSessionItem(session, item.id, state.todayProgress);
          save();
          doneBtn.textContent = "\u062A\u0645 \u2713";
          doneBtn.disabled = true;
        }, item.done ? "ghost" : "");
        if (item.done) doneBtn.disabled = true;
        row.append(doneBtn);
        out.append(row);
        if (item.kind === "exam-retest" && item.question && arr(item.question.options).length) {
          var qBox = el("div", "small");
          item.question.options.forEach(function(opt, oi) {
            qBox.append(btn(opt, function() {
              var ok = oi === Number(item.question.correct);
              line(qBox, ok ? "\u0635\u062D\u064A\u062D \u2713" : "\u062E\u0637\u0623 \u2014 \u0627\u0644\u0635\u062D\u064A\u062D: " + correctAnswerText(item.question), "small");
              if (item.question.explanation) line(qBox, item.question.explanation, "small muted");
              if (ok && !item.done) doneBtn.click();
            }, "ghost"));
          });
          out.append(qBox);
        }
      });
    });
    c.append(mins, startBtn, out);
    host.append(c);
    mountExamLoad(host, data, state, save);
  }
  function numInput(label, value, min, max) {
    var wrap = el("label", "small");
    wrap.append(el("span", "", label + " "));
    var inp = document.createElement("input");
    inp.type = "number";
    inp.value = value;
    inp.min = min;
    inp.max = max;
    inp.setAttribute("aria-label", label);
    inp.style.width = "5.5em";
    wrap.append(inp);
    return { wrap, inp };
  }
  function mountExamLoad(host, data, state, save) {
    var c = card(
      "\u0645\u062D\u0627\u0643\u064A \u0639\u0628\u0621 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0648\u062A\u062E\u0641\u064A\u0641 \u0627\u0644\u0645\u062A\u0623\u062E\u0631\u0627\u062A",
      "\u064A\u062D\u0627\u0643\u064A \u0639\u0628\u0621 FSRS \u064A\u0648\u0645\u064B\u0627 \u0628\u064A\u0648\u0645 \u062D\u062A\u0649 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u0646 \u0645\u0648\u0627\u0639\u064A\u062F \u0628\u0637\u0627\u0642\u0627\u062A\u0643 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629\u060C \u0648\u064A\u0642\u062A\u0631\u062D \u0633\u0642\u0641 \u0628\u0637\u0627\u0642\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u064A\u0646\u0627\u0633\u0628 \u0648\u0642\u062A\u0643. \u062A\u0642\u062F\u064A\u0631 \u0639\u0628\u0621 \u0628\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A \u0645\u0639\u0644\u0646\u0629\u060C \u0644\u0627 \u062A\u0646\u0628\u0624 \u0628\u062F\u0631\u062C\u0629. \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646."
    );
    var saved = isObj(state.examLoad) ? state.examLoad : {};
    var dateInp = document.createElement("input");
    dateInp.type = "date";
    dateInp.setAttribute("aria-label", "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646");
    if (saved.examDate) dateInp.value = saved.examDate;
    var minsF = numInput("\u062F\u0642\u0627\u0626\u0642/\u064A\u0648\u0645", saved.dailyMinutes || 90, 10, 600);
    var newF = numInput("\u062C\u062F\u064A\u062F/\u064A\u0648\u0645", saved.newPerDay == null ? 20 : saved.newPerDay, 0, 500);
    var capF = numInput("\u0633\u0642\u0641 \u0627\u0644\u0645\u062A\u0623\u062E\u0631\u0627\u062A/\u064A\u0648\u0645", saved.dailyCap || 60, 5, 2e3);
    var row = el("div", "row wrap gap-s");
    row.append(dateInp, minsF.wrap, newF.wrap, capF.wrap);
    var out = el("div");
    var plan0 = backlogReliefPlan({ cards: data.cards, dailyCap: Number(capF.inp.value) });
    line(c, "\u0645\u062A\u0623\u062E\u0631\u0627\u062A \u0627\u0644\u0622\u0646: " + plan0.totalOverdue + " \u0628\u0637\u0627\u0642\u0629" + (plan0.totalOverdue > plan0.cap ? " \u2014 \u0641\u0648\u0642 \u0633\u0642\u0641\u0643 \u0627\u0644\u064A\u0648\u0645\u064A\u060C \u0627\u0644\u062A\u062E\u0641\u064A\u0641 \u064A\u0648\u0632\u0639\u0647\u0627 \u0639\u0644\u0649 " + plan0.daysNeeded + " \u0623\u064A\u0627\u0645." : " \u2014 \u0636\u0645\u0646 \u0633\u0642\u0641\u0643 \u0627\u0644\u064A\u0648\u0645\u064A."), "small muted");
    row.append(btn("\u062D\u0627\u0643\u0650 \u0627\u0644\u0639\u0628\u0621", function() {
      var opts = {
        cards: data.cards,
        examDate: dateInp.value,
        dailyMinutes: Number(minsF.inp.value),
        newPerDay: Number(newF.inp.value)
      };
      state.examLoad = {
        examDate: dateInp.value,
        dailyMinutes: opts.dailyMinutes,
        newPerDay: opts.newPerDay,
        dailyCap: Number(capF.inp.value)
      };
      save();
      var r = examLoadSimulator(opts);
      out.textContent = "";
      if (!r.valid) {
        line(out, r.reason, "small");
        return;
      }
      line(out, "\u062D\u062A\u0649 " + r.examDate + " (" + r.horizonDays + " \u064A\u0648\u0645): \u0630\u0631\u0648\u0629 " + r.peakMinutes + "\u062F/\u064A\u0648\u0645 \xB7 \u0645\u062A\u0648\u0633\u0637 " + r.avgMinutes + "\u062F \xB7 \u0623\u064A\u0627\u0645 \u0641\u0648\u0642 \u0637\u0627\u0642\u062A\u0643 " + r.overloadDays + " \xB7 \u0645\u0631\u0627\u062C\u0639\u0627\u062A " + r.totalReviews + " \xB7 \u062C\u062F\u064A\u062F " + r.totalNew + " \xB7 \u0645\u062A\u0623\u062E\u0631\u0627\u062A " + r.backlog);
      line(out, r.verdict);
      r.scenarios.forEach(function(s) {
        line(out, s.label + " (" + s.newPerDay + "/\u064A\u0648\u0645): \u0630\u0631\u0648\u0629 " + s.peakMinutes + "\u062F \xB7 \u0645\u062A\u0648\u0633\u0637 " + s.avgMinutes + "\u062F \xB7 \u0641\u0648\u0642 \u0627\u0644\u0637\u0627\u0642\u0629 " + s.overloadDays + " \u064A\u0648\u0645" + (s.fits ? " \u2713 \u064A\u0646\u0627\u0633\u0628 \u0648\u0642\u062A\u0643" : ""), "small muted");
      });
      line(out, "\u0633\u0642\u0641 \u062C\u062F\u064A\u062F \u0645\u0642\u062A\u0631\u062D \u0644\u0648\u0642\u062A\u0643: " + r.recommendedNewPerDay + "/\u064A\u0648\u0645", "small");
      var worst = r.days.slice().sort(function(a, b) {
        return b.minutes - a.minutes;
      }).slice(0, 5);
      line(out, "\u0623\u062B\u0642\u0644 \u0627\u0644\u0623\u064A\u0627\u0645: " + worst.map(function(d) {
        return d.date + " (" + d.minutes + "\u062F\u060C " + d.reviews + " \u0645\u0631\u0627\u062C\u0639\u0629)";
      }).join(" \xB7 "), "small muted");
      line(out, r.assumptions.model + " \u0627\u0641\u062A\u0631\u0627\u0636: \u0645\u0631\u0627\u062C\u0639\u0629 " + r.assumptions.secPerReview + "\u062B\u060C \u062C\u062F\u064A\u062F " + r.assumptions.secPerNew + "\u062B.", "small muted");
    }));
    c.append(row, out);
    var reliefOut = el("div");
    if (isObj(state.reliefUndo) && arr(state.reliefUndo.updates).length) {
      reliefOut.append(btn("\u062A\u0631\u0627\u062C\u0639 \u0639\u0646 \u0622\u062E\u0631 \u062A\u062E\u0641\u064A\u0641 (" + state.reliefUndo.updates.length + " \u0628\u0637\u0627\u0642\u0629)", function() {
        var restored = undoRelief(data.cards, state.reliefUndo);
        var byId = {};
        restored.forEach(function(x) {
          byId[x.id] = x;
        });
        Promise.all(state.reliefUndo.updates.map(function(u) {
          return putRecord("cards", byId[u.id]);
        })).then(function() {
          data.cards = restored;
          state.reliefUndo = null;
          save();
          line(reliefOut, "\u062A\u0645 \u0627\u0644\u062A\u0631\u0627\u062C\u0639: \u0639\u0627\u062F\u062A \u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0643\u0645\u0627 \u0643\u0627\u0646\u062A.", "small");
        });
      }, "ghost"));
    }
    reliefOut.append(btn("\u0639\u0627\u064A\u0646 \u062A\u062E\u0641\u064A\u0641 \u0627\u0644\u0645\u062A\u0623\u062E\u0631\u0627\u062A", function() {
      var plan = backlogReliefPlan({ cards: data.cards, dailyCap: Number(capF.inp.value) });
      line(reliefOut, plan.totalOverdue ? "\u0627\u0644\u062E\u0637\u0629: " + plan.staysToday + " \u062A\u0628\u0642\u0649 \u0627\u0644\u064A\u0648\u0645 (\u0627\u0644\u0623\u062E\u0637\u0631 \u0623\u0648\u0644\u064B\u0627)\u060C \u0648" + plan.moved + " \u062A\u062A\u0648\u0632\u0639 \u0639\u0644\u0649 " + Math.max(0, plan.daysNeeded - 1) + " \u0623\u064A\u0627\u0645 \u0644\u0627\u062D\u0642\u0629 \u0628\u0633\u0642\u0641 " + plan.cap + "/\u064A\u0648\u0645. " + plan.note : "\u0644\u0627 \u0645\u062A\u0623\u062E\u0631\u0627\u062A \u0644\u062A\u062E\u0641\u064A\u0641\u0647\u0627.", "small");
      if (!plan.moved) return;
      reliefOut.append(btn("\u0637\u0628\u0651\u0642 \u0627\u0644\u062A\u062E\u0641\u064A\u0641 \u0627\u0644\u0622\u0646", function() {
        var next = applyReliefToCards(data.cards, plan);
        var byId = {};
        next.forEach(function(x) {
          byId[x.id] = x;
        });
        Promise.all(plan.updates.map(function(u) {
          return putRecord("cards", byId[u.id]);
        })).then(function(oks) {
          if (oks.every(Boolean)) {
            data.cards = next;
            state.reliefUndo = { updates: plan.updates, at: Date.now() };
            save();
            line(reliefOut, "\u0637\u064F\u0628\u0651\u0642: \u0646\u064F\u0642\u0644\u062A " + plan.moved + " \u0628\u0637\u0627\u0642\u0629. \u0632\u0631 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u064A\u0638\u0647\u0631 \u0628\u0639\u062F \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0635\u0641\u062D\u0629.", "small");
          } else line(reliefOut, "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u0639\u0636 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A\u061B \u0644\u0645 \u064A\u064F\u0633\u062C\u0644 \u062A\u0631\u0627\u062C\u0639.", "small");
        });
      }));
    }, "ghost"));
    c.append(reliefOut);
    host.append(c);
  }
  function mountBrain(host, data, state, save) {
    var analytics = analyticsFor(data);
    var errors = rankErrors(state.errors || []), cal = calibration(state.errors || []);
    var c = card("\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621 \u0648\u0645\u0639\u0627\u064A\u0631\u0629 \u0627\u0644\u062B\u0642\u0629", "\u062F\u0627\u062E\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u062A\u062D\u0644\u064A\u0644\u0627\u062A: \u0627\u0644\u062E\u0637\u0623 \u0639\u0627\u0644\u064A \u0627\u0644\u062B\u0642\u0629 \u0623\u0648\u0644\u064B\u0627\u060C \u0645\u0639 \u0633\u0628\u0628 \u0648\u0623\u062F\u0644\u0629 \u0648\u062A\u0631\u0627\u062C\u0639. \u0644\u0627 \u0627\u0639\u062A\u0645\u0627\u062F \u0637\u0628\u064A \u062A\u0644\u0642\u0627\u0626\u064A.");
    line(c, "\u0623\u062E\u0637\u0627\u0621 \u0645\u0633\u062C\u0644\u0629: " + errors.length + " \xB7 \u0639\u0627\u0644\u064A\u0629 \u0627\u0644\u062B\u0642\u0629: " + cal.highConfidenceErrors + " \xB7 " + cal.verdict);
    cal.buckets.forEach(function(b) {
      line(c, "\u062B\u0642\u0629 " + b.range + ": n=" + b.n + " \xB7 \u062F\u0642\u0629 " + (b.accuracy == null ? "\u2014" : b.accuracy + "%"), "small muted");
    });
    var qById = {};
    arr(data.questions).forEach(function(q) {
      qById[q.id] = q;
    });
    function convertBtn(e, row) {
      if (e.cardId) return btn("\u0628\u0637\u0627\u0642\u0629 FSRS \u2713", function() {
      }, "ghost");
      return btn("\u062D\u0648\u0651\u0644 \u0644\u0628\u0637\u0627\u0642\u0629 \u0628\u0645\u0631\u062C\u0639", function() {
        var q = qById[e.questionId || e.refId] || { id: e.refId, text: e.title, citation: e.citation, docId: e.docId, page: e.page };
        var existing = arr(data.cards).find(function(x) {
          return x.errorId && x.errorId === e.id;
        });
        var deck = arr(data.decks).find(function(d) {
          return d.name === "\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621";
        }) || { id: "deck-errors-" + hash("error-notebook"), name: "\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621", parentId: null, created: Date.now() };
        var cardRec = errorToCard(e, q, { deckId: deck.id });
        cardRec.id = "card-" + hash(cardRec.dedupeKey);
        var done = function(msg) {
          e.cardId = cardRec.id;
          state.errors = rankErrors(state.errors || []);
          save();
          line(row, msg, "small muted");
        };
        if (existing) {
          done("\u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0635\u0644\u064B\u0627 \u0641\u064A \u0645\u062C\u0645\u0648\u0639\u0629 \xAB\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621\xBB \u2014 \u0644\u0645 \u062A\u064F\u0643\u0631\u0631.");
          return;
        }
        putRecord("decks", deck).then(function() {
          return putRecord("cards", cardRec);
        }).then(function(ok) {
          if (ok) {
            data.cards = arr(data.cards).concat(cardRec);
            done("\u0623\u064F\u0646\u0634\u0626\u062A \u0628\u0637\u0627\u0642\u0629 FSRS \u0628\u0645\u0631\u062C\u0639\u0647\u0627 \u0641\u064A \u0645\u062C\u0645\u0648\u0639\u0629 \xAB\u062F\u0641\u062A\u0631 \u0627\u0644\u0623\u062E\u0637\u0627\u0621\xBB.");
          } else line(row, "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0645\u062D\u0644\u064A\u064B\u0627\u061B \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627.", "small muted");
        });
      }, "ghost");
    }
    errors.slice(0, 8).forEach(function(e) {
      var row = el("div", "row wrap gap-s");
      row.append(
        el("span", "chip " + (e.priority === "high-confidence-error" ? "err" : ""), e.priority),
        el("span", "grow", e.title || e.refId),
        el("span", "small muted", (e.causeAr || ERROR_CAUSE_AR[normalizeCause(e.cause)]) + " \xB7 \u062B\u0642\u0629 " + e.confidence + "%")
      );
      row.append(convertBtn(e, row));
      row.append(btn("\u062A\u0631\u0627\u062C\u0639", function() {
        state.errors = undoError(state.errors, e.id);
        save();
        row.remove();
      }, "ghost"));
      c.append(row);
    });
    var weak = examWeakness(data.attempts, data.questions, { limit: 6 });
    if (weak.items.length) {
      line(c, "\u0623\u062E\u0637\u0627\u0621 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u0643 \u0627\u0644\u0623\u062E\u064A\u0631\u0629 \u2014 \u0635\u0646\u0651\u0641 \u0628\u0646\u0642\u0631\u0629 \u0633\u0628\u0628 + \u0646\u0642\u0631\u0629 \u062B\u0642\u0629:", "small");
      weak.items.forEach(function(w) {
        var row = el("div");
        line(row, w.title + " \xB7 " + (w.provenWeak ? "\u0623\u062E\u0637\u0623\u062A " + w.misses + " \u0645\u0631\u0627\u062A (\u0636\u0639\u0641 \u0645\u062B\u0628\u062A)" : "\u062E\u0637\u0623 \u0648\u0627\u062D\u062F") + (w.examTitle ? " \xB7 " + w.examTitle : ""), "small");
        var picked = null, causeBtns = [];
        ERROR_CAUSES.forEach(function(code) {
          var b = btn(ERROR_CAUSE_AR[code], function() {
            picked = code;
            causeBtns.forEach(function(x) {
              x.setAttribute("aria-pressed", String(x === b));
            });
          }, "ghost");
          b.setAttribute("aria-pressed", "false");
          causeBtns.push(b);
          row.append(b);
        });
        ["low", "mid", "high"].forEach(function(g) {
          row.append(btn("\u062B\u0642\u0629 " + CONFIDENCE_GRADES[g].ar, function() {
            if (!picked) {
              line(row, "\u0627\u062E\u062A\u0631 \u0633\u0628\u0628 \u0627\u0644\u062E\u0637\u0623 \u0623\u0648\u0644\u064B\u0627 (\u0645\u0639\u0631\u0641\u0629/\u0641\u0647\u0645/\u062A\u0633\u0631\u0639/\u062A\u0641\u0633\u064A\u0631).", "small muted");
              return;
            }
            var rec = recordError({
              refId: w.qid,
              questionId: w.qid,
              title: w.title,
              cause: picked,
              confidenceGrade: g,
              correct: false,
              at: w.lastTs || Date.now(),
              citation: w.question.citation,
              docId: w.question.docId,
              page: w.question.page,
              examTitle: w.examTitle,
              topicId: w.question.subjectId
            });
            state.errors = rankErrors((state.errors || []).filter(function(x) {
              return x.id !== rec.id;
            }).concat(rec));
            save();
            line(row, "\u0633\u064F\u062C\u0644: " + rec.causeAr + " \xB7 \u062B\u0642\u0629 " + CONFIDENCE_GRADES[g].ar + " \u2014 \u062D\u062F\u0651\u062B \u0627\u0644\u0635\u0641\u062D\u0629 \u0644\u0631\u0624\u064A\u062A\u0647 \u0641\u064A \u0627\u0644\u062F\u0641\u062A\u0631 \u0648\u062A\u062D\u0648\u064A\u0644\u0647 \u0644\u0628\u0637\u0627\u0642\u0629.", "small muted");
          }, "ghost"));
        });
        c.append(row);
      });
    } else line(c, "\u0644\u0627 \u0623\u062E\u0637\u0627\u0621 \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A \u0645\u0633\u062C\u0644\u0629 \u0628\u0639\u062F\u061B \u062D\u0644 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627 \u0648\u0633\u062A\u0638\u0647\u0631 \u0623\u062E\u0637\u0627\u0624\u0647 \u0647\u0646\u0627 \u0644\u0644\u062A\u0635\u0646\u064A\u0641 \u0628\u0646\u0642\u0631\u0629.", "small muted");
    host.append(c);
    var map = buildCurriculumMap({
      topics: data.topics,
      subjects: data.subjects,
      cards: data.cards,
      questions: data.questions,
      proposals: arr(data.stats).filter(function(r) {
        return String(r.key).indexOf("source") >= 0;
      })
    });
    var mc = card("\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0646\u0647\u062C \u0648\u0645\u062D\u0648\u0631 \u0627\u0644\u062C\u0647\u0627\u0632", "\u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0648\u0627\u0644\u0645\u0635\u062F\u0631 \u0648\u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0645\u0639\u0631\u0641\u064A\u0629: \u0645\u0641\u0647\u0648\u0645 \u2190 \u0645\u0635\u062F\u0631/\u0628\u0637\u0627\u0642\u0629/\u0633\u0624\u0627\u0644/\u062A\u0634\u0631\u064A\u062D/\u0647\u062F\u0641\u060C \u0645\u0639 \u0641\u062C\u0648\u0627\u062A \u0635\u0631\u064A\u062D\u0629.");
    line(mc, "\u0645\u0641\u0627\u0647\u064A\u0645: " + map.total + " \xB7 \u0623\u062C\u0647\u0632\u0629: " + Object.keys(map.bySystem).join("\u060C ") + " \xB7 \u0641\u062C\u0648\u0627\u062A: " + map.gaps.length);
    map.concepts.slice(0, 10).forEach(function(x) {
      line(mc, x.name + " \xB7 " + (x.systems.join("/") || "\u063A\u064A\u0631 \u0645\u0635\u0646\u0641") + " \xB7 \u0645\u0635\u0627\u062F\u0631 " + x.sourceIds.length + " \xB7 \u0628\u0637\u0627\u0642\u0627\u062A " + x.cardIds.length + " \xB7 \u0623\u0633\u0626\u0644\u0629 " + x.questionIds.length + " \xB7 \u062A\u0634\u0631\u064A\u062D " + x.anatomyStructureIds.length + " \xB7 \u063A\u064A\u0631 \u0645\u0631\u0627\u062C\u0639 \u0637\u0628\u064A\u064B\u0627", "small muted");
    });
    if (analytics) line(mc, "\u062D\u0644\u0642\u0627\u062A \u062A\u0639\u0644\u0645 \u0645\u062B\u0628\u062A\u0629 \u0627\u0644\u0636\u0639\u0641: " + analytics.weakTopics.length + " (\u0644\u0627 \u0648\u0635\u0641 \u0636\u0639\u0641 \u0642\u0628\u0644 \u062D\u062F \u0627\u0644\u0623\u062F\u0644\u0629).", "small muted");
    host.append(mc);
    mountHighlightCloze(host, data, state, save);
  }
  function mountHighlightCloze(host, data, state, save) {
    var c = card(
      "Cloze \u0645\u0646 \u0627\u0644\u062A\u0638\u0644\u064A\u0644 \u0628\u0636\u063A\u0637\u0629",
      "\u064A\u0642\u062A\u0631\u062D \u0641\u0631\u0627\u063A\u0627\u062A \u062D\u062A\u0645\u064A\u064B\u0627 \u0628\u0644\u0627 AI \u0645\u0646 \u0646\u0635 \u062A\u0638\u0644\u064A\u0644\u0627\u062A\u0643 (\u0642\u064A\u0645 \u0648\u0648\u062D\u062F\u0627\u062A \u0648\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0648\u062A\u0639\u0631\u064A\u0641\u0627\u062A)\u060C \u062A\u0639\u062F\u0651\u0644\u0647\u0627 \u062B\u0645 \u062A\u062D\u0641\u0638\u0647\u0627 \u0628\u0637\u0627\u0642\u0627\u062A FSRS \u0628\u0645\u0631\u062C\u0639 \u0627\u0644\u0645\u0633\u062A\u0646\u062F \u0648\u0627\u0644\u0635\u0641\u062D\u0629."
    );
    var area = document.createElement("textarea");
    area.placeholder = "\u0627\u0644\u0635\u0642 \u0646\u0635 \u062A\u0638\u0644\u064A\u0644 \u0647\u0646\u0627\u060C \u0623\u0648 \u0627\u062E\u062A\u0631 \u0645\u0646 \u062A\u0638\u0644\u064A\u0644\u0627\u062A\u0643 \u0628\u0627\u0644\u0623\u0633\u0641\u0644";
    area.setAttribute("aria-label", "\u0646\u0635 \u0627\u0644\u062A\u0638\u0644\u064A\u0644");
    area.rows = 3;
    var out = el("div"), picked = null;
    function propose(text, hl, doc) {
      picked = { hl: hl || {}, doc: doc || null };
      var r = highlightToCloze(text);
      area.value = r.clozeText;
      out.textContent = "";
      line(out, r.valid ? "\u0627\u0642\u062A\u0631\u0627\u062D: " + r.terms.map(function(t) {
        return t.term + " (" + t.why + ")";
      }).join(" \xB7 ") + " \u2014 " + r.note : r.reason, "small muted");
    }
    c.append(
      area,
      btn("\u0627\u0642\u062A\u0631\u062D \u0641\u0631\u0627\u063A\u0627\u062A", function() {
        propose(area.value, picked && picked.hl, picked && picked.doc);
      }, "ghost"),
      btn("\u0627\u062D\u0641\u0638 \u0628\u0637\u0627\u0642\u0627\u062A Cloze", function() {
        var deck = arr(data.decks).find(function(d) {
          return d.name === "\u062A\u0638\u0644\u064A\u0644\u0627\u062A";
        }) || { id: "deck-hl-" + hash("highlights"), name: "\u062A\u0638\u0644\u064A\u0644\u0627\u062A", parentId: null, created: Date.now() };
        var made = clozeCardsFromHighlight({
          clozeText: area.value,
          highlight: picked && picked.hl,
          docId: picked && picked.doc && picked.doc.id,
          docName: picked && picked.doc && picked.doc.name,
          deckId: deck.id
        });
        if (!made.valid) {
          line(out, made.reason, "small");
          return;
        }
        var fresh = made.cards.filter(function(x) {
          return !arr(data.cards).some(function(y) {
            return y.dedupeKey === x.dedupeKey;
          });
        });
        if (!fresh.length) {
          line(out, "\u0647\u0630\u0647 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0635\u0644\u064B\u0627 \u2014 \u0644\u0645 \u062A\u064F\u0643\u0631\u0631.", "small muted");
          return;
        }
        fresh.forEach(function(x) {
          x.id = "card-" + hash(x.dedupeKey);
        });
        putRecord("decks", deck).then(function() {
          return Promise.all(fresh.map(function(x) {
            return putRecord("cards", x);
          }));
        }).then(function(oks) {
          if (oks.every(Boolean)) {
            data.cards = arr(data.cards).concat(fresh);
            line(out, "\u062D\u064F\u0641\u0638\u062A " + fresh.length + " \u0628\u0637\u0627\u0642\u0629 Cloze \u0628\u0645\u0631\u062C\u0639\u0647\u0627 \u0641\u064A \u0645\u062C\u0645\u0648\u0639\u0629 \xAB\u062A\u0638\u0644\u064A\u0644\u0627\u062A\xBB.", "small");
          } else line(out, "\u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0628\u0639\u0636 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A.", "small");
        });
      }),
      out
    );
    var shown = 0;
    arr(data.documents).forEach(function(doc) {
      arr(doc.highlights).forEach(function(hl) {
        if (!trim(hl.text) || shown >= 8) return;
        shown++;
        var row = el("div", "row wrap gap-s");
        row.append(
          el("span", "grow small", trim(hl.text).slice(0, 90) + (hl.page != null ? " \xB7 \u0635" + hl.page : "")),
          btn("Cloze", function() {
            propose(hl.text, hl, doc);
          }, "ghost")
        );
        c.append(row);
      });
    });
    if (!shown) line(c, "\u0644\u0627 \u062A\u0638\u0644\u064A\u0644\u0627\u062A \u0645\u062D\u0641\u0648\u0638\u0629 \u0628\u0639\u062F\u061B \u0638\u0644\u0651\u0644 \u0641\u064A \u0642\u0627\u0631\u0626 PDF \u0623\u0648 \u0627\u0644\u0635\u0642 \u0646\u0635\u064B\u0627 \u0628\u0627\u0644\u0623\u0639\u0644\u0649.", "small muted");
    host.append(c);
  }
  function mountLabs(host, ctx, state, save) {
    var chunks = citedChunks(ctx && ctx.chunks);
    var mech = mechanismLab(chunks), integ = integrationLab(chunks);
    var c = card("\u0645\u062E\u062A\u0628\u0631\u0627\u062A \u0627\u0644\u0645\u0635\u062F\u0631 \u062F\u0627\u062E\u0644 Studio/\u0627\u0644\u0633\u0628\u0648\u0631\u0629", "\u0622\u0644\u064A\u0627\u062A \u0648\u0631\u0628\u0637 \u0639\u0644\u0648\u0645 \u0648\u062A\u0641\u0633\u064A\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0646 \u0645\u0642\u0627\u0637\u0639 \u0645\u0648\u062B\u0642\u0629 \u0641\u0642\u0637\u061B \u0644\u0627 \u0645\u062D\u0627\u0643\u0627\u0629 \u0641\u0633\u064A\u0648\u0644\u0648\u062C\u064A\u0629 \u0648\u0644\u0627 \u0627\u0639\u062A\u0645\u0627\u062F \u0637\u0628\u064A.");
    line(c, "\u0645\u062E\u062A\u0628\u0631 \u0627\u0644\u0622\u0644\u064A\u0627\u062A: " + (mech.valid ? mech.steps.length + " \u062E\u0637\u0648\u0627\u062A \u0645\u0648\u062B\u0642\u0629" : "\u064A\u0644\u0632\u0645 3 \u062E\u0637\u0648\u0627\u062A \u0645\u0648\u062B\u0642\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644"));
    mech.steps.forEach(function(s, i) {
      var p = line(c, i + 1 + ". " + (i === 0 ? s.text : "\u062E\u0637\u0648\u0629 \u0645\u062E\u0641\u064A\u0629 \u2014 \u0627\u0633\u062A\u0631\u062C\u0639\u0647\u0627 \u062B\u0645 \u0627\u0643\u0634\u0641") + " ", "small");
      p.append(citeNode(s.citation));
      if (i > 0) p.append(btn("\u0627\u0643\u0634\u0641", function() {
        p.textContent = i + 1 + ". " + s.text + " ";
        p.append(citeNode(s.citation));
      }, "ghost"));
    });
    line(c, mech.disclaimer, "small muted");
    line(c, "\u0645\u062E\u062A\u0628\u0631 \u0627\u0644\u0631\u0628\u0637 \u0648\u0627\u0644\u0645\u0642\u0627\u0631\u0646\u0629:");
    integ.fields.forEach(function(f) {
      var p = line(c, f.label + ": " + (f.text || "\u0645\u0641\u0642\u0648\u062F \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631") + " \xB7 " + f.status + " ", "small muted");
      if (f.citation) p.append(citeNode(f.citation));
    });
    var dataInput = document.createElement("textarea");
    dataInput.placeholder = "\u0627\u0644\u0635\u0642 \u0642\u064A\u0645\u064B\u0627 \u0648\u0648\u062D\u062F\u0627\u062A \u0648\u0645\u062D\u0627\u0648\u0631\u060C \u0645\u062B\u0627\u0644: 120 130 125 mmHg";
    dataInput.setAttribute("aria-label", "\u0628\u064A\u0627\u0646\u0627\u062A \u0644\u0644\u0631\u0633\u0645");
    var claim = document.createElement("input");
    claim.placeholder = "\u0627\u062F\u0639\u0627\u0624\u0643 \u0639\u0646 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A";
    claim.setAttribute("aria-label", "\u0627\u062F\u0639\u0627\u0621 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A");
    var out = el("div");
    c.append(dataInput, claim, btn("\u0641\u0633\u0651\u0631 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u062D\u062F\u0648\u062F\u0647\u0627", function() {
      var r = dataLab({ text: dataInput.value, claim: claim.value, citation: chunks[0] && chunks[0].citation });
      out.textContent = "";
      line(out, "\u0642\u064A\u0645: " + r.values.join("\u060C ") + " " + r.unit + " \xB7 \u0627\u062A\u062C\u0627\u0647: " + r.trend + " \xB7 " + r.conclusionLimit + (r.overclaim ? " \xB7 \u062A\u062D\u0630\u064A\u0631: \u0627\u062F\u0639\u0627\u0621 \u064A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" : ""));
    }), out);
    host.append(c);
    mountStudioTools(host, state, save);
  }
  function mountStudioTools(host, state, save) {
    var c = card(
      "\u0648\u0636\u0639 \u0645\u0642\u062F\u0645 \u0627\u0644\u0634\u0631\u0627\u0626\u062D",
      "\u0633\u0637\u0631 \u0644\u0643\u0644 \u0634\u0631\u064A\u062D\u0629 \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0628\u0639\u062F |. \u0639\u0631\u0636 \u0643\u0628\u064A\u0631 \u0645\u0639 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u0648\u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u0645\u0624\u0642\u062A\u061B \u0627\u0644\u0623\u0633\u0647\u0645/\u0627\u0644\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u062A\u0646\u0642\u0644 \u0648Esc \u0644\u0644\u062E\u0631\u0648\u062C."
    );
    var outline = document.createElement("textarea");
    outline.rows = 4;
    outline.placeholder = "\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 | \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u0642\u062F\u0645\n\u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629 | \u2026";
    outline.setAttribute("aria-label", "\u0645\u062E\u0637\u0637 \u0627\u0644\u0634\u0631\u0627\u0626\u062D");
    if (state.presenterOutline) outline.value = state.presenterOutline;
    var stage = el("div"), pOut = el("div");
    c.append(outline, btn("\u25B6 \u0627\u0628\u062F\u0623 \u0627\u0644\u0639\u0631\u0636", function() {
      state.presenterOutline = outline.value;
      save();
      var session = presenterSession({ outline: outline.value });
      pOut.textContent = "";
      stage.textContent = "";
      if (!session.valid) {
        line(pOut, session.reason, "small");
        return;
      }
      var started = Date.now(), timer = line(stage, "", "small muted");
      var iv = setInterval(function() {
        timer.textContent = "\u0627\u0644\u0645\u0624\u0642\u062A: " + formatTimestamp((Date.now() - started) / 1e3);
      }, 1e3);
      var view = el("div");
      stage.append(view);
      function draw() {
        view.textContent = "";
        line(view, "\u0634\u0631\u064A\u062D\u0629 " + session.slide.index + "/" + session.total + " \xB7 " + session.progress + "%", "small muted");
        var h = el("h2", "", session.slide.title);
        h.dir = "auto";
        view.append(h);
        if (session.slide.body) line(view, session.slide.body);
        if (session.slide.notes) line(view, "\u0645\u0644\u0627\u062D\u0638\u0627\u062A: " + session.slide.notes, "small muted");
        line(view, session.next ? "\u0627\u0644\u062A\u0627\u0644\u064A: " + session.next.title : "\u0622\u062E\u0631 \u0634\u0631\u064A\u062D\u0629", "small muted");
        view.append(
          btn("\u0627\u0644\u0633\u0627\u0628\u0642", function() {
            session = presenterMove(session, -1);
            draw();
          }, "ghost"),
          btn("\u0627\u0644\u062A\u0627\u0644\u064A", function() {
            session = presenterMove(session, 1);
            draw();
          })
        );
      }
      stage.tabIndex = 0;
      stage.setAttribute("aria-label", "\u0645\u0633\u0631\u062D \u0627\u0644\u0639\u0631\u0636");
      stage.onkeydown = function(e) {
        if (e.key === "ArrowLeft" || e.key === " ") {
          session = presenterMove(session, 1);
          draw();
          e.preventDefault();
        } else if (e.key === "ArrowRight") {
          session = presenterMove(session, -1);
          draw();
        } else if (e.key === "Escape") {
          clearInterval(iv);
          stage.textContent = "";
        }
      };
      draw();
      stage.focus();
      if (stage.requestFullscreen) stage.requestFullscreen().catch(function() {
      });
    }), stage, pOut);
    host.append(c);
    var tc = card(
      "\u062A\u0641\u0631\u064A\u063A \u0628\u0637\u0648\u0627\u0628\u0639 \u0632\u0645\u0646\u064A\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u062D\u0631\u064A\u0631",
      "\u0627\u0644\u0635\u0642 \u0623\u0633\u0637\u0631\u064B\u0627 \u0628\u0635\u064A\u063A\u0629 [mm:ss] \u0646\u0635\u060C \u0639\u062F\u0651\u0644 \u0623\u064A \u0637\u0627\u0628\u0639\u060C \u0648\u0633\u064A\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0632\u0645\u0646\u064A \u0648\u064A\u0635\u062F\u0651\u0631 \u0627\u0644\u0646\u0635 \u0627\u0644\u0645\u0635\u062D\u062D \u0644\u0644\u0646\u0633\u062E."
    );
    var tArea = document.createElement("textarea");
    tArea.rows = 5;
    tArea.placeholder = "[00:05] \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0634\u0631\u062D\n[01:20] \u0627\u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u062B\u0627\u0646\u064A\u0629";
    tArea.setAttribute("aria-label", "\u0646\u0635 \u0627\u0644\u062A\u0641\u0631\u064A\u063A \u0628\u0637\u0648\u0627\u0628\u0639\u0647");
    var tOut = el("div"), rowsBox = el("div");
    tc.append(tArea, btn("\u062D\u0644\u0651\u0644 \u0627\u0644\u0637\u0648\u0627\u0628\u0639", function() {
      var parsed = parseTranscript(tArea.value);
      tOut.textContent = "";
      rowsBox.textContent = "";
      if (!parsed.valid) {
        line(tOut, "\u0644\u0627 \u0623\u0633\u0637\u0631 \u0628\u0637\u0648\u0627\u0628\u0639 \u0635\u0627\u0644\u062D\u0629 [mm:ss].", "small");
        return;
      }
      if (parsed.errors.length) line(tOut, "\u0623\u0633\u0637\u0631 \u0644\u0645 \u062A\u064F\u0641\u0647\u0645: " + parsed.errors.map(function(e) {
        return e.line;
      }).join("\u060C "), "small muted");
      var inputs = parsed.segments.map(function(s) {
        var row = el("div", "row wrap gap-s");
        var inp = document.createElement("input");
        inp.value = formatTimestamp(s.startSec);
        inp.style.width = "6em";
        inp.setAttribute("aria-label", "\u0637\u0627\u0628\u0639 \u0632\u0645\u0646\u064A");
        row.append(inp, el("span", "grow small", s.text.slice(0, 100)));
        rowsBox.append(row);
        return inp;
      });
      rowsBox.append(btn("\u062A\u062D\u0642\u0642 \u0648\u0635\u062F\u0651\u0631 \u0627\u0644\u0645\u0635\u062D\u062D", function() {
        var edits = {};
        inputs.forEach(function(inp, i) {
          edits[i] = inp.value;
        });
        var r = retimeTranscript(parsed.segments, edits);
        tOut.textContent = "";
        if (!r.valid) {
          r.problems.forEach(function(p) {
            line(tOut, "\u26A0 " + p.reason, "small");
          });
          return;
        }
        var exp = document.createElement("textarea");
        exp.rows = 5;
        exp.value = r.text;
        exp.setAttribute("aria-label", "\u0627\u0644\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0645\u0635\u062D\u062D");
        tOut.append(exp, btn("\u0627\u0646\u0633\u062E \u0627\u0644\u0645\u0635\u062D\u062D", function() {
          if (navigator.clipboard) navigator.clipboard.writeText(r.text);
          line(tOut, "\u0646\u064F\u0633\u062E \u0627\u0644\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0645\u0635\u062D\u062D.", "small muted");
        }, "ghost"));
      }));
    }, "ghost"), rowsBox, tOut);
    host.append(tc);
  }
  function mountSpotter(host, data, state, save) {
    var catalog = global.ApexStudio && global.ApexStudio.anatomyCatalog ? global.ApexStudio.anatomyCatalog() : [];
    var plan = spotterPlan(catalog, state.spotter || {});
    var c = card("\u0645\u062D\u0637\u0629 Spotter \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0634\u0631\u064A\u062D", "BodyParts3D \u0623\u0648 \u0635\u0648\u0631\u0629 \u0641\u0627\u0631\u0633 \u0627\u0644\u0645\u062D\u0644\u064A\u0629 \u0641\u0642\u0637\u061B \u0627\u0644\u0627\u0633\u0645 \u0645\u062E\u0641\u064A \u062D\u062A\u0649 \u0627\u0644\u0643\u0634\u0641\u060C \u0645\u0624\u0642\u062A 60 \u062B\u0627\u0646\u064A\u0629\u060C \u062C\u062F\u0648\u0644\u0629 FSRS \u0645\u062D\u0644\u064A\u0629\u060C \u0644\u0627 \u0631\u0641\u0639 \u0635\u0648\u0631 \u0648\u0644\u0627 \u062A\u0634\u0631\u064A\u062D AI.");
    var current = plan.items[0];
    if (current) {
      let resetRound = function() {
        if (iv) {
          clearInterval(iv);
          iv = null;
        }
        left = 60;
        timer.textContent = "\u0627\u0644\u0645\u0624\u0642\u062A: 60 \u062B\u0627\u0646\u064A\u0629";
        nameLine.textContent = "\u0627\u0644\u0627\u0633\u0645 \u0645\u062E\u0641\u064A \u2014 \u062D\u062F\u0651\u062F \u0627\u0644\u0628\u0646\u064A\u0629 \u062B\u0645 \u0627\u0643\u0634\u0641";
      };
      var idx = 0;
      line(c, "\u0627\u0644\u0645\u062D\u0637\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629: \u0628\u0646\u064A\u0629 BodyParts3D \u0645\u062E\u0641\u064A\u0629 \u0627\u0644\u0627\u0633\u0645 \xB7 " + current.attribution);
      var timer = line(c, "\u0627\u0644\u0645\u0624\u0642\u062A: 60 \u062B\u0627\u0646\u064A\u0629", "small muted"), left = 60, iv = null;
      var nameLine = line(c, "\u0627\u0644\u0627\u0633\u0645 \u0645\u062E\u0641\u064A \u2014 \u062D\u062F\u0651\u062F \u0627\u0644\u0628\u0646\u064A\u0629 \u062B\u0645 \u0627\u0643\u0634\u0641", "small muted");
      var status = line(c, "", "small muted");
      c.append(
        btn("\u0627\u0628\u062F\u0623 \u0627\u0644\u0645\u0624\u0642\u062A", function() {
          if (iv) return;
          iv = setInterval(function() {
            left--;
            timer.textContent = "\u0627\u0644\u0645\u0624\u0642\u062A: " + Math.max(0, left) + " \u062B\u0627\u0646\u064A\u0629";
            if (left <= 0) {
              clearInterval(iv);
              iv = null;
            }
          }, 1e3);
        }, "ghost"),
        btn("\u0627\u0643\u0634\u0641 \u0627\u0644\u0627\u0633\u0645", function() {
          nameLine.textContent = current.labelAr + " \xB7 " + current.labelEn;
        }, "ghost"),
        btn("\u0645\u062D\u0637\u0629 \u062C\u062F\u064A\u062F\u0629 \u21BB", function() {
          idx = (idx + 1) % Math.max(1, plan.items.length);
          current = plan.items[idx] || current;
          resetRound();
          status.textContent = "\u0645\u062D\u0637\u0629 \u062C\u062F\u064A\u062F\u0629: \u0627\u0644\u0645\u0624\u0642\u062A \u0648\u0627\u0644\u0627\u0633\u0645 \u0635\u064F\u0641\u0651\u0631\u0627.";
        }, "ghost")
      );
      [["again", "\u0623\u0639\u062F\u0647\u0627 \u0642\u0631\u064A\u0628\u064B\u0627"], ["hard", "\u0635\u0639\u0628"], ["good", "\u062C\u064A\u062F"], ["easy", "\u0633\u0647\u0644"]].forEach(function(pair) {
        c.append(btn(pair[1], function() {
          state.spotter = gradeSpotter(state.spotter || {}, current.id, pair[0]);
          save();
          idx = (idx + 1) % Math.max(1, plan.items.length);
          current = plan.items[idx] || current;
          resetRound();
          status.textContent = "\u0633\u064F\u062C\u0644\u062A \u062C\u062F\u0648\u0644\u0629 FSRS (" + pair[1] + ") \u0648\u0627\u0646\u062A\u0642\u0644\u062A \u0644\u0644\u0645\u062D\u0637\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u0628\u0645\u0624\u0642\u062A \u0645\u0635\u0641\u0651\u0631 \u0648\u0627\u0633\u0645 \u0645\u062E\u0641\u064A.";
        }, "ghost"));
      });
    } else line(c, "\u0644\u0627 \u0643\u062A\u0627\u0644\u0648\u062C BodyParts3D \u0645\u062A\u0627\u062D \u0628\u0639\u062F.", "small muted");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*";
    file.setAttribute("aria-label", "\u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629 \u0644\u0644\u0645\u062D\u0637\u0629");
    var img = document.createElement("img");
    img.alt = "\u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629 \u0645\u062E\u0641\u064A\u0629 \u0627\u0644\u0627\u0633\u0645";
    img.style.maxWidth = "100%";
    img.hidden = true;
    file.addEventListener("change", function() {
      var f = file.files && file.files[0];
      if (!f) return;
      img.src = URL.createObjectURL(f);
      img.hidden = false;
      line(c, "\u0627\u0644\u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637 \u0648\u0644\u0645 \u062A\u064F\u0631\u0641\u0639.", "small muted");
    });
    c.append(file, img);
    host.append(c);
    mountOcclusion(host, data, state, save);
  }
  function downscaleToDataUrl(source, done) {
    var img = new Image();
    img.onload = function() {
      var scale = Math.min(1, 900 / Math.max(1, img.naturalWidth));
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.naturalWidth * scale);
      cv.height = Math.round(img.naturalHeight * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      done(cv.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = function() {
      done(null);
    };
    img.src = source;
  }
  function mountOcclusion(host, data, state, save) {
    var c = card(
      "\u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629 \u0645\u0646 \u0644\u0642\u0637\u0629 3D (Image Occlusion)",
      "\u0627\u0644\u062A\u0642\u0637 \u0644\u0642\u0637\u0629 \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0623\u0639\u0644\u0627\u0647 (\u0632\u0631 \u{1F4F8}) \u062B\u0645 \u062D\u0645\u0651\u0644\u0647\u0627 \u0647\u0646\u0627\u060C \u0623\u0648 \u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629. \u0627\u0633\u062D\u0628 \u0645\u0633\u062A\u0637\u064A\u0644\u0627\u062A \u0641\u0648\u0642 \u0627\u0644\u0623\u0633\u0645\u0627\u0621/\u0627\u0644\u0623\u062C\u0632\u0627\u0621\u060C \u0633\u0645\u0650\u0651 \u0643\u0644 \u0645\u0633\u062A\u0637\u064A\u0644\u060C \u0648\u0627\u062D\u0641\u0638 \u0628\u0637\u0627\u0642\u0629 FSRS: \u0627\u0644\u0648\u062C\u0647 \u0645\u062E\u0641\u064A \u0648\u0627\u0644\u0638\u0647\u0631 \u0645\u0643\u0634\u0648\u0641 \u0645\u0639 \u0625\u0633\u0646\u0627\u062F BodyParts3D. \u0643\u0644 \u0634\u064A\u0621 \u0645\u062D\u0644\u064A."
    );
    var wrap = el("div", "apex-occ-wrap");
    wrap.style.touchAction = "none";
    wrap.style.cursor = "crosshair";
    var img = document.createElement("img");
    img.alt = "\u0644\u0642\u0637\u0629 \u0644\u0644\u0625\u062E\u0641\u0627\u0621";
    img.style.maxWidth = "100%";
    img.hidden = true;
    var overlay = el("div");
    overlay.style.cssText = "position:absolute;inset:0;";
    wrap.append(img, overlay);
    var rects = [], dataUrl = null, drag = null;
    var list = el("div"), out = el("div");
    var titleInp = document.createElement("input");
    titleInp.placeholder = "\u0633\u0624\u0627\u0644 \u0627\u0644\u0628\u0637\u0627\u0642\u0629: \u0645\u0627 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0645\u062E\u0641\u064A\u0629\u061F";
    titleInp.setAttribute("aria-label", "\u0633\u0624\u0627\u0644 \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0625\u062E\u0641\u0627\u0621");
    function drawRects() {
      overlay.textContent = "";
      list.textContent = "";
      rects.forEach(function(r, i) {
        var m = el("div", "", i + 1 + "\u061F");
        m.style.cssText = "position:absolute;background:rgba(31,36,48,.94);color:#fff;display:flex;align-items:center;justify-content:center;border-radius:6px;left:" + r.x * 100 + "%;top:" + r.y * 100 + "%;width:" + r.w * 100 + "%;height:" + r.h * 100 + "%;";
        overlay.append(m);
        var row = el("div", "row wrap gap-s");
        var lab = document.createElement("input");
        lab.placeholder = "\u0627\u0633\u0645 \u0627\u0644\u062C\u0632\u0621 " + (i + 1);
        lab.value = r.label || "";
        lab.setAttribute("aria-label", "\u0627\u0633\u0645 \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u062E\u0641\u064A " + (i + 1));
        lab.addEventListener("input", function() {
          rects[i].label = lab.value;
        });
        row.append(el("span", "chip", String(i + 1)), lab, btn("\u062D\u0630\u0641", function() {
          rects.splice(i, 1);
          drawRects();
        }, "ghost"));
        list.append(row);
      });
    }
    function pos(e) {
      var b = wrap.getBoundingClientRect();
      return {
        x: clamp((e.clientX - b.left) / Math.max(1, b.width), 0, 1),
        y: clamp((e.clientY - b.top) / Math.max(1, b.height), 0, 1)
      };
    }
    wrap.addEventListener("pointerdown", function(e) {
      if (!dataUrl) return;
      drag = pos(e);
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener("pointerup", function(e) {
      if (!drag) return;
      var p = pos(e);
      var r = normalizeRect({
        x: Math.min(drag.x, p.x),
        y: Math.min(drag.y, p.y),
        w: Math.abs(p.x - drag.x),
        h: Math.abs(p.y - drag.y),
        label: ""
      });
      drag = null;
      if (r.w > 0.03 && r.h > 0.03) {
        rects.push(r);
        drawRects();
      }
    });
    function setImage(url, note) {
      downscaleToDataUrl(url, function(small) {
        if (!small) {
          line(out, "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629.", "small");
          return;
        }
        dataUrl = small;
        img.src = small;
        img.hidden = false;
        rects = [];
        drawRects();
        line(out, note + " \u0627\u0633\u062D\u0628 \u0645\u0633\u062A\u0637\u064A\u0644\u0627\u062A \u0641\u0648\u0642 \u0645\u0627 \u062A\u0631\u064A\u062F \u0625\u062E\u0641\u0627\u0621\u0647.", "small muted");
      });
    }
    var file2 = document.createElement("input");
    file2.type = "file";
    file2.accept = "image/*";
    file2.setAttribute("aria-label", "\u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629 \u0644\u0644\u0625\u062E\u0641\u0627\u0621");
    file2.addEventListener("change", function() {
      var f = file2.files && file2.files[0];
      if (f) setImage(URL.createObjectURL(f), "\u0635\u0648\u0631\u0629 \u0645\u062D\u0644\u064A\u0629 \u062C\u0627\u0647\u0632\u0629.");
    });
    c.append(
      btn("\u062D\u0645\u0651\u0644 \u0622\u062E\u0631 \u0644\u0642\u0637\u0629 3D", function() {
        var snap = global.__apexLast3dSnapshot;
        if (!snap || !snap.data) {
          line(out, "\u0644\u0627 \u0644\u0642\u0637\u0629 \u0628\u0639\u062F: \u0627\u0636\u063A\u0637 \u{1F4F8} \u0627\u0644\u062A\u0642\u0637 \u0635\u0648\u0631\u0629 \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0623\u0648\u0644\u064B\u0627\u060C \u062B\u0645 \u0639\u062F \u0647\u0646\u0627.", "small");
          return;
        }
        setImage(URL.createObjectURL(new Blob([snap.data], { type: snap.mime || "image/png" })), "\u0644\u0642\u0637\u0629 3D \u062C\u0627\u0647\u0632\u0629.");
      }, "ghost"),
      file2,
      wrap,
      titleInp,
      list,
      btn("\u0627\u062D\u0641\u0638 \u0628\u0637\u0627\u0642\u0629 \u0625\u062E\u0641\u0627\u0621 FSRS", function() {
        var deck = arr(data.decks).find(function(d) {
          return d.name === "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0635\u0648\u0631";
        }) || { id: "deck-occ-" + hash("image-occlusion"), name: "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0635\u0648\u0631", parentId: null, created: Date.now() };
        var made = occlusionCard({ imageDataUrl: dataUrl, rects, title: titleInp.value, deckId: deck.id });
        if (!made.valid) {
          line(out, made.reason, "small");
          return;
        }
        if (arr(data.cards).some(function(x) {
          return x.dedupeKey === made.card.dedupeKey;
        })) {
          line(out, "\u0647\u0630\u0647 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0635\u0644\u064B\u0627 \u2014 \u0644\u0645 \u062A\u064F\u0643\u0631\u0631.", "small muted");
          return;
        }
        made.card.id = "card-" + hash(made.card.dedupeKey);
        putRecord("decks", deck).then(function() {
          return putRecord("cards", made.card);
        }).then(function(ok) {
          if (ok) {
            data.cards = arr(data.cards).concat(made.card);
            line(out, "\u062D\u064F\u0641\u0638\u062A \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0625\u062E\u0641\u0627\u0621 \u0641\u064A \u0645\u062C\u0645\u0648\u0639\u0629 \xAB\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0635\u0648\u0631\xBB \u0648\u0633\u062A\u0638\u0647\u0631 \u0641\u064A \u0645\u0631\u0627\u062C\u0639\u0629 FSRS.", "small");
          } else line(out, "\u062A\u0639\u0630\u0631 \u0627\u0644\u062D\u0641\u0638 \u0645\u062D\u0644\u064A\u064B\u0627.", "small");
        });
      }),
      out
    );
    host.append(c);
  }
  function mountTrust(host, data, state, save) {
    var records = arr(data.cards).concat(arr(data.questions));
    var c = card("\u0637\u0628\u0642\u0629 \u0627\u0644\u062B\u0642\u0629 \u0648\u062D\u0645\u0627\u064A\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A", "\u062F\u0627\u062E\u0644 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631: \u0645\u062F\u0642\u0642 \u0623\u062F\u0644\u0629 \u0648\u062D\u0627\u0644\u0627\u062A \u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u062D\u0645\u0627\u064A\u0629 \u062A\u062E\u0632\u064A\u0646 \u0635\u0627\u062F\u0642\u0629 \u0648\u062A\u0630\u0643\u064A\u0631 \u062A\u0635\u062F\u064A\u0631 \u0648\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0646\u0638\u064A\u0641.");
    var out = el("div");
    c.append(out);
    function draw(storage) {
      var audit = trustAudit({ records, storage, lastExportAt: state.lastExportAt });
      out.textContent = "";
      line(out, "\u0633\u062C\u0644\u0627\u062A: " + audit.records + " \xB7 \u0645\u0648\u062B\u0642\u0629 \u0628\u0625\u062D\u0627\u0644\u0629: " + audit.cited + " \xB7 \u0628\u0644\u0627 \u0625\u062D\u0627\u0644\u0629: " + audit.uncited + " \xB7 \u0645\u0631\u0627\u062C\u0639\u0629 \u0628\u0634\u0631\u064A\u0629: " + audit.humanReviewed + " \xB7 \u063A\u064A\u0631 \u0645\u0631\u0627\u062C\u0639\u0629: " + audit.unreviewed);
      line(out, audit.storage.honestLabel + (audit.storage.quota ? " \xB7 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 " + Math.round(audit.storage.usage / 1048576) + "/" + Math.round(audit.storage.quota / 1048576) + "MB" : ""), "small muted");
      line(out, audit.exportReminder ? "\u062A\u0630\u0643\u064A\u0631: \u0635\u062F\u0651\u0631 \u0646\u0633\u062E\u0629 \u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u0627\u0644\u0622\u0646." : "\u0622\u062E\u0631 \u062A\u0635\u062F\u064A\u0631 \u062D\u062F\u064A\u062B \u0646\u0633\u0628\u064A\u064B\u0627\u061B \u0648\u0627\u0635\u0644 \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u062F\u0648\u0631\u064A.", audit.exportReminder ? "small" : "small muted");
      line(out, "\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0646\u0638\u064A\u0641: " + audit.cleanImportChecklist.join(" \u2190 "), "small muted");
    }
    draw({});
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function(e) {
      var p = navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
      p.then(function(persisted) {
        draw({ persisted, usage: e.usage, quota: e.quota });
      });
    }).catch(function() {
    });
    var offBox = el("div");
    c.append(offBox);
    (function() {
      function has(url) {
        if (!window.caches || !caches.match) return Promise.resolve(null);
        return caches.match(url, { ignoreSearch: true }).then(function(r) {
          return !!r;
        }).catch(function() {
          return null;
        });
      }
      Promise.all([has("./index.html"), has("./pdfjs-src.js"), has("./apex-quality.js"), has("./apex-studio.js")]).then(function(hits) {
        var persistedP = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(function() {
          return null;
        }) : Promise.resolve(null);
        return persistedP.then(function(persisted) {
          var r = offlineReadiness({
            shellCached: hits[0],
            pdfCached: hits[1],
            qualityCached: hits[2],
            studioCached: hits[3],
            persisted,
            swActive: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
            online: navigator.onLine
          });
          offBox.textContent = "";
          line(offBox, "\u062C\u0627\u0647\u0632\u064A\u0629 \u0627\u0644\u0623\u0648\u0641\u0644\u0627\u064A\u0646: " + r.ready + "/" + r.total + " (" + r.score + "%)" + (r.online ? " \xB7 \u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646" : " \xB7 \u063A\u064A\u0631 \u0645\u062A\u0635\u0644 \u0627\u0644\u0622\u0646"));
          r.items.forEach(function(it) {
            line(offBox, (it.state === "ready" ? "\u2713 " : it.state === "missing" ? "\u25CB " : "? ") + it.labelAr + (it.detail ? " \u2014 " + it.detail : ""), "small muted");
          });
        });
      }).catch(function() {
        line(offBox, "\u062A\u0639\u0630\u0651\u0631 \u0642\u064A\u0627\u0633 \u062C\u0627\u0647\u0632\u064A\u0629 \u0627\u0644\u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632.", "small muted");
      });
    })();
    c.append(btn("\u0627\u0637\u0644\u0628 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062F\u0627\u0626\u0645", function() {
      if (!navigator.storage || !navigator.storage.persist) {
        line(c, "\u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0644\u0627 \u064A\u062F\u0639\u0645 \u0637\u0644\u0628 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062F\u0627\u0626\u0645.", "small muted");
        return;
      }
      navigator.storage.persist().then(function(ok) {
        line(c, ok ? "\u0648\u0627\u0641\u0642 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0639\u0644\u0649 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062F\u0627\u0626\u0645." : "\u0631\u0641\u0636 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0623\u0648 \u0644\u0645 \u064A\u0636\u0645\u0646 \u0627\u0644\u062F\u064A\u0645\u0648\u0645\u0629\u061B \u0627\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0636\u0631\u0648\u0631\u064A.", "small muted");
      });
    }, "ghost"), btn("\u0633\u062C\u0651\u0644 \u0623\u0646\u0646\u064A \u0635\u062F\u0651\u0631\u062A \u0627\u0644\u0622\u0646", function() {
      state.lastExportAt = Date.now();
      save();
      draw({});
    }, "ghost"));
    host.append(c);
  }
  function offlineReadiness(input) {
    input = isObj(input) ? input : {};
    function item(id, ar, en, state, detail) {
      return {
        id,
        labelAr: ar,
        labelEn: en,
        state: state === true ? "ready" : state === false ? "missing" : "unknown",
        detail: detail || ""
      };
    }
    var lec = isObj(input.lectures) ? input.lectures : {};
    var ana = isObj(input.anatomy) ? input.anatomy : {};
    function num(v) {
      return typeof v === "number" && isFinite(v) && v >= 0 ? v : null;
    }
    var anaDown = num(ana.downloaded), anaTotal = num(ana.total);
    var lecReady = num(lec.ready), lecTotal = num(lec.total);
    var items = [
      item("shell", "\u0647\u064A\u0643\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 (index + \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629)", "App shell", input.shellCached),
      item(
        "pdf",
        "\u0642\u0627\u0631\u0626 PDF (pdfjs)",
        "PDF reader (pdfjs)",
        input.pdfCached,
        input.pdfCached === false ? "\u064A\u064F\u062D\u0645\u064E\u0651\u0644 \u0639\u0646\u062F \u0623\u0648\u0644 \u0641\u062A\u062D PDF \u0628\u0627\u062A\u0635\u0627\u0644" : ""
      ),
      item("quality", "\u0627\u0644\u0628\u062D\u062B \u0648\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A (apex-quality)", "Search & cards module", input.qualityCached),
      item("studio", "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0634\u0631\u0627\u0626\u062D (apex-studio)", "Slide studio module", input.studioCached),
      item(
        "anatomy",
        "\u0623\u0646\u0638\u0645\u0629 \u0627\u0644\u062A\u0634\u0631\u064A\u062D BodyParts3D \u0627\u0644\u0645\u062D\u0645\u0651\u0644\u0629",
        "Downloaded BodyParts3D systems",
        anaDown != null ? anaDown > 0 : null,
        anaDown != null ? Math.min(anaDown, anaTotal != null ? anaTotal : anaDown) + (anaTotal != null ? "/" + anaTotal : "") : ""
      ),
      item(
        "lectures",
        "\u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0627\u062A \u0627\u0644\u0635\u0648\u062A\u064A\u0629 \u0627\u0644\u062C\u0627\u0647\u0632\u0629 \u0623\u0648\u0641\u0644\u0627\u064A\u0646",
        "Offline-ready audio lectures",
        lecReady != null && lecTotal != null && lecTotal > 0 ? lecReady >= lecTotal : null,
        lecReady != null ? Math.min(lecReady, lecTotal != null ? lecTotal : lecReady) + "/" + (lecTotal || 0) : ""
      ),
      item("persisted", "\u062A\u062E\u0632\u064A\u0646 \u062F\u0627\u0626\u0645 (\u0644\u0627 \u064A\u062D\u0630\u0641\u0647 \u0627\u0644\u0645\u062A\u0635\u0641\u062D)", "Persistent storage", input.persisted),
      item("sw", "\u0639\u0627\u0645\u0644 \u0627\u0644\u062E\u062F\u0645\u0629 (Service Worker) \u0646\u0634\u0637", "Service worker active", input.swActive)
    ];
    var ready = items.filter(function(i) {
      return i.state === "ready";
    }).length;
    var missing = items.filter(function(i) {
      return i.state === "missing";
    }).map(function(i) {
      return i.id;
    });
    return {
      items,
      ready,
      total: items.length,
      missing,
      score: Math.round(ready / items.length * 100),
      online: input.online === true,
      allReady: missing.length === 0 && ready === items.length
    };
  }
  function mount(kind, host, ctx) {
    if (!host || !document) return Promise.resolve(false);
    host.textContent = "";
    return Promise.all([loadData(), loadState()]).then(function(pair) {
      var data = pair[0], state = pair[1] || {};
      var save = function() {
        saveState(state);
      };
      if (kind === "today") mountToday(host, data, state, save);
      else if (kind === "brain") mountBrain(host, data, state, save);
      else if (kind === "labs") mountLabs(host, ctx || {}, state, save);
      else if (kind === "spotter") mountSpotter(host, data, state, save);
      else if (kind === "trust") mountTrust(host, data, state, save);
      else return false;
      host.dataset.decisive = kind;
      return true;
    }).catch(function(e) {
      host.append(el("p", "small muted", "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u062A\u0639\u0645\u064A\u0642 \u0647\u0630\u0647 \u0627\u0644\u0648\u062D\u062F\u0629 \u0645\u062D\u0644\u064A\u064B\u0627: " + (e && e.message || e)));
      return false;
    });
  }
  var api = {
    VERSION,
    ERROR_CAUSES,
    ERROR_CAUSE_AR,
    CONFIDENCE_GRADES,
    normalizeCause,
    normalizeConfidence,
    buildTodaySession,
    examWeakness,
    todaySessionPlan,
    completeSessionItem,
    recordError,
    classifyError,
    correctAnswerText,
    errorToCard,
    anatomyTouchCard,
    rankErrors,
    calibration,
    undoError,
    systemTags,
    buildCurriculumMap,
    mechanismLab,
    checkMechanismOrder,
    integrationLab,
    dataLab,
    spotterPlan,
    gradeSpotter,
    examReport,
    trustAudit,
    examLoadSimulator,
    backlogReliefPlan,
    applyReliefToCards,
    undoRelief,
    normalizeRect,
    occlusionCard,
    highlightToCloze,
    clozeCardsFromHighlight,
    presenterSession,
    presenterMove,
    formatTimestamp,
    parseTimestamp,
    parseTranscript,
    retimeTranscript,
    citeLabel,
    citationTarget,
    offlineReadiness,
    loadState,
    saveState,
    mount
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (global) global.ApexDecisive = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
