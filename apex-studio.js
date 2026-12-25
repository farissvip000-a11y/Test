(function(global) {
  "use strict";
  var VERSION = "1.0.0";
  function isObj(v) {
    return v != null && typeof v === "object" && !Array.isArray(v);
  }
  function str(v) {
    return v == null ? "" : String(v);
  }
  function trim(v) {
    return str(v).trim();
  }
  function arr(v) {
    return Array.isArray(v) ? v : v == null ? [] : [v];
  }
  function clone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }
  function own(map, key) {
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : void 0;
  }
  function hashId(text) {
    var h = 2166136261, s = str(text);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function escapeXml(s) {
    return str(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  }
  function issue(code, message, extra) {
    var o = { code, message };
    if (extra) Object.keys(extra).forEach(function(k) {
      o[k] = extra[k];
    });
    return o;
  }
  var PLACEHOLDER_RE = /\[\s*S\s*\d+\s*\]|\[\s*(?:source|citation|ref(?:erence)?|insert[^\]]*|todo|tbd|xxx+|your\s+[^\]]*|name\s+here|placeholder|date|topic|answer|organ|student[^\]]*|image|figure|title|text|content|description|summary|اسم|أدخل|ادخل|الاسم|التاريخ)[^\]]*\]|\{\{[^}]{1,60}\}\}|\{(?:name|title|organ|topic|text|value|answer|question|student|patient|insert|\d+)\}|<(?:placeholder|insert[^>]*|name|title|organ|topic|text|value|answer|question|الاسم|اسم[^>]*)>|_{2,}[a-zA-Z][\w]*_{2,}|_{3,}|\(\s*(?:اسم\s+(?:الطالب|الطالبة)|your\s+name[^)]*)\s*\)|اكتب\s+اسمك\s+هنا|(?:ادخل|أدخل)\s+(?:الاسم|اسمك)|%\d+\$[sd]|%[sd]\b|\b(?:TODO(?!\s+list\b)|TBD|XXX+(?!\s+(?:chromosome|syndrome)\b))\b\s*[:\-]?|lorem\s+ipsum(?!\s+is\b)|coming\s+soon|under\s+construction|to\s+be\s+(?:added|completed|filled)|insert\s+here|(?<!\bis\s)placeholder\s+text(?!\s+is\b)|قيد\s+(?:الإنشاء|الانشاء|التطوير|الإعداد)|سيتم\s+(?:إضافته|اضافته|إضافتها|اضافتها)\s+لاحق|(?:أدخل|ادخل|اكتب)\s+هنا(?!\s+اسمك)|نص\s+(?:تجريبي(?!\s+(?:ناجح|ناجحة|مفيد))|نائب)|work\s+in\s+progress|under\s+development|to\s+be\s+(?:determined|announced)|coming\s+later|draft\s+only|sample\s+text(?!\s+(?:is|analysis)\b)|fill\s+in\s+the\s+blank|your\s+text\s+here(?!\s+is\b)|قريباً|قريبا|سيضاف\s+لاحق|لم\s+يكتمل|غير\s+مكتمل|مسودة\s+أولية|نموذج\s+تجريبي|محتوى\s+تجريبي|املأ\s+الفراغ|اكتب\s+إجابتك\s+هنا|to\s+be\s+written|not\s+yet\s+available|(?:insert|add)\s+image\s+here|awaiting\s+content|content\s+pending|(?:image|figure)\s+placeholder|placeholder\s+image|dummy\s+text|صورة\s+هنا(?!\s+(?:تظهر|توضح|تبين|تعرض))|الشكل\s+هنا|(?:أضف|اضف|أدرج|ادرج)\s+صورة|غير\s+متوفر\s+حالي|لم\s+يضف\s+بعد|نص\s+وهمي|(?:content|details)\s+to\s+follow|more\s+to\s+come|will\s+be\s+(?:added|updated)\s+soon|(?:section|page)\s+incomplete|to\s+be\s+(?:confirmed|decided|reviewed)|(?:pending|awaiting)\s+(?:review|approval)|(?:image|figure|diagram)\s+missing|(?:chart|table|diagram|graph|video|audio|link)\s+here|(?:dummy|sample)\s+content|(?:example|test)\s+text|صورة\s+مفقودة|الشكل\s+مفقود|(?:جدول|رسم|مخطط|فيديو|رابط)\s+هنا|بانتظار\s+(?:المراجعة|الاعتماد)|(?:محتوى|قسم|صفحة)\s+ناقص(?:ة)?|(?:details|information)\s+pending|to\s+be\s+inserted|insert\s+content|add\s+content\s+here|(?:write|type)\s+here(?!\s+is\b)|enter\s+text\s+here|(?:your\s+answer|answer|name|date|title|description|summary)\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|ضع\s+النص\s+هنا|(?:الاسم|التاريخ|العنوان|ملخص|وصف)\s+هنا(?!\s+(?:دقيق|يوضح|يشرح|يبين|واضح))|إجابتك\s+هنا|أضف\s+المحتوى|سيتم\s+الإعلان\s+لاحق|لم\s+يتوفر\s+بعد|insert\s+(?:text|title)(?!\s+into\b)|enter\s+name(?!\s+of\b)|type\s+your\s+answer|to\s+be\s+specified|(?:أدخل|ادخل)\s+(?:النص|العنوان)|(?:عنوان|اسم)\s+هنا(?!\s+(?:واضح|دقيق|يوضح|يشرح|يبين|غني))|سيتم\s+تحديث(?:ه|ها)|قيد\s+التحديث|لم\s+يحدد\s+بعد|يحدد\s+لاحق|صورة\s+توضيحية\s+هنا|نموذج\s+إجابة\s+هنا|محتوى\s+هنا(?!\s+(?:غني|واضح|دقيق|يوضح|يشرح|يبين))|(?:عنوان|اسم|وصف|ملخص)\s+(?:\S+\s+)?هنا(?!\s+(?:دقيق|يوضح|يشرح|يبين|واضح))|insert\s+image(?!\s+of)|enter\s+title(?!\s+of\b)|enter\s+text(?!\s+(?:into|in|of)\b)|add\s+text\s+here(?!\s+to\b)|(?:title|text|content)\s+goes\s+here(?!\s+in\b)|(?:النص|المحتوى)\s+(?:يأتي\s+)?هنا(?!\s+(?:يوضح|يشرح|يبين|تظهر))|(?:عنوان|اسم|وصف|ملخص)\s+تجريبي|(?:headline|caption|label|note|notes|example|sample)\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|(?:heading|caption|label)\s+goes\s+here|your\s+headline\s+here|insert\s+heading\s+here(?!\s+into\b)|dolor\s+sit\s+amet|\btba\b(?!\s+is\b)|(?:عنوان|محتوى|نص|صورة)\s+مؤقت[ةه]?(?!\s+(?:للتجربة|يوضح|يشرح))|(?:عنوان|نص)\s+الشريحة(?=\s*(?:$|\n))|ضع\s+وصف[اًا]?\s+هنا|(?:شرح|ملاحظة)\s+هنا(?!\s+(?:يوضح|يشرح|يبين))|(?:text|content|conclusion|introduction|body|footer|header|bullet)\s+here(?!\s+(?:is|describes|marks|shows|that|to)\b)|filler\s+text(?!\s+is\b)|عنوان\s+(?:فرعي|رئيسي)(?=\s*(?:$|\n))|(?:نص|مقدمة|خاتمة)\s+هنا(?!\s+(?:يوضح|يشرح|يبين|تظهر|دقيق))|click\s+to\s+add\s+(?:title|text)(?!\s+attribute\b)|heading\s+here(?!\s+(?:is|describes|marks|shows|that)\b)|sample\s+title(?!\s+(?:is|analysis)\b)|(?:^|\n)\s*placeholder\s*(?=$|\n)|(?:^|\n)\s*\?{3,}\s*(?=$|\n)|النقطة\s+(?:الأولى|الثانية|الثالثة)(?=\s*(?:$|\n))|مثال\s+هنا(?!\s+(?:واضح|دقيق|يوضح|يشرح|يبين))|(?:نص|عنوان|محتوى)\s+افتراضي[ةه]?(?!\s+(?:ناجح|ناجحة|مفيد))|(?:نص\s+الشرح|شرح\s+الشريحة)(?=\s*(?:$|\n))|click here to add(?: (?:title|text))?|double click to edit|edit this text(?! is\b)|\bFIXME\b(?! list\b)|(?:^|\n)\s*(?:untitled(?: slide)?|new slide|slide title|\.{3,}|-{3,}|\*{3,})\s*(?=$|\n)|(?:أضف|اضف) (?:عنوان|نص)ا?ً?(?=\s*(?:$|\n))|اكتب (?:العنوان|النص)(?=\s*(?:$|\n))|(?:^|\n)\s*(?:عنوان جديد|نص جديد|بدون عنوان|شريحة بدون عنوان)\s*(?=$|\n)|(?:click|tap) to edit(?=\s*(?:$|\n))|edit title(?=\s*(?:$|\n))|add subtitle(?=\s*(?:$|\n))|سيتم الإضافة(?=\s*(?:$|\n))|لا يوجد عنوان(?=\s*(?:$|\n))|(?:اضغط|انقر)\s+هنا\s+للإضافة(?=\s*(?:$|\n))|انقر\s+لإضافة\s+عنوان(?=\s*(?:$|\n))|(?:أضف|اضف)\s+(?:وصف|ملخص)ا?ً?(?=\s*(?:$|\n))|لم\s+يتم\s+الإضافة(?=\s*(?:$|\n))|بانتظار\s+الإضافة(?=\s*(?:$|\n))|(?:أدخل|ادخل)\s+وصف(?=\s*(?:$|\n))|اكتب\s+الوصف(?=\s*(?:$|\n))|سيتم\s+الإضافة\s+لاحق[اًا]?(?=\s*(?:$|\n))|(?:tap|press) to add(?=\s*(?:$|\n))|add (?:text|content|image|photo|file|link)(?=\s*(?:$|\n))|(?:insert|enter) description(?=\s*(?:$|\n))|no (?:title|description|content)(?=\s*(?:$|\n))|(?:^|\n)\s*(?:empty|blank|draft)\s*(?=$|\n)|(?:اضغط|انقر)\s+للإضافة(?=\s*(?:$|\n))|(?:أضف|اضف)\s+محتوى(?=\s*(?:$|\n))|(?:أدخل|ادخل)\s+(?:عنوان|نص)(?=\s*(?:$|\n))|بدون\s+وصف(?=\s*(?:$|\n))|مثال\s+نصي(?=\s*(?:$|\n))|سيتم\s+الاضافة(?:\s+لاحق[اًا]?)?(?=\s*(?:$|\n))|لم\s+يتم\s+الاضافة(?=\s*(?:$|\n))|بانتظار\s+الاضافة(?=\s*(?:$|\n))|(?:click to add|tap here|press here|add here|enter here|wip|to do|tbd|todo)(?=\s*(?:$|\n))|(?:اضغط هنا|انقر هنا|قيد الإضافة|قيد الاضافة|يضاف لاحق(?:ًا|اً|ا)?)(?=\s*(?:$|\n))|(?:قريب(?:ًا|اً|ا)?|سيتم\s+(?:إضافته|اضافته|إضافتها|اضافتها)|محتوى\s+قادم|قيد\s+(?:العمل|التحضير|التجهيز)|جار(?:ي|ٍ)?\s+(?:العمل|الإعداد|التحضير)|تحت\s+(?:الإعداد|الاعداد)|سيتم\s+(?:الرفع|النشر)|يُ?رفع\s+لاحق(?:ًا|اً|ا)?|المحتوى\s+غير\s+جاهز|غير\s+جاهز\s+بعد|لم\s+يجهز\s+بعد|نعمل\s+عليه|يتم\s+(?:إعداده|اعداده)|in progress|fill in|fill me|edit me|change me|replace me|stay tuned|watch this space|more details soon|to be uploaded|will be uploaded|upload pending|pending upload|not ready yet|not yet ready|under preparation|in preparation|being prepared|being written|being drafted|coming up|content coming|more soon|available soon|soon available|work pending|تحت التطوير|جار التطوير|جاري التطوير|يتم التحضير|يتم التجهيز|سيتم الإعداد|سيتم التحضير|لا يوجد محتوى بعد|لا محتوى بعد|فارغ حاليا|فارغ حاليًا|انتظرونا|ترقبوا|in development|being developed|being built|no content yet|awaiting upload|will be added|added soon|check back later|check back soon|coming shortly|arriving soon|launching soon|opening soon|under maintenance|maintenance mode|temporarily unavailable|service unavailable|قيد البناء|يتم الإعداد|يتم البناء|سيتم البناء|سيتم الإنشاء|سيتم التطوير|ستتم الإضافة|سوف يتم الإعداد|لم يتم الإعداد بعد|غير متوفر بعد|غير متاح بعد|لا يوجد شيء بعد|لا شيء هنا بعد|صفحة فارغة|محتوى فارغ|بدون محتوى|انتظر قليلا|انتظر قليلاً|لحظة من فضلك|جاري التحميل|يتم التحميل|جار التحميل|please wait|wait a moment|one moment|just a moment|hold on|not available yet|being created|being made|being updated|being revised|being reviewed|under review|under revision|stay tuned for more|check again later|try again later|come back later|come back soon|visit again later|temporarily down|temporarily closed|closed for maintenance|down for maintenance|scheduled maintenance|system maintenance|site maintenance|page not found|not found|no results|no results found|nothing found|nothing here|empty page|no data|no data available|data not available|information not available|full details soon|(?<![A-Za-z])xxx)(?=\s*(?:$|\n))|(?:^|\n)\s*N\/A\s*(?=$|\n)/gi;
  function hasPlaceholder(text) {
    PLACEHOLDER_RE.lastIndex = 0;
    return PLACEHOLDER_RE.test(str(text));
  }
  function stripPlaceholders(text) {
    return str(text).replace(PLACEHOLDER_RE, "").replace(/[ \t]{2,}/g, " ").replace(/\s+([.,;:!?؟،؛])/g, "$1").trim();
  }
  function normalizeSearchText(text) {
    return str(text).replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[إأآٱ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/[\u0660-\u0669]/g, function(d) {
      return String(d.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(d) {
      return String(d.charCodeAt(0) - 1776);
    }).toLowerCase();
  }
  var BROKEN_PLURAL = {};
  "\u0634\u0631\u0627\u064A\u064A\u0646:\u0634\u0631\u064A\u0627\u0646,\u0631\u062C\u0644\u0627\u0646:\u0631\u062C\u0644,\u0631\u062C\u0644\u064A\u0646:\u0631\u062C\u0644,\u0627\u0644\u0633\u0646\u0647:\u0644\u0633\u0627\u0646,\u0627\u0648\u0631\u062F\u0647:\u0648\u0631\u064A\u062F,\u0639\u0638\u0627\u0645:\u0639\u0638\u0645,\u0627\u0639\u0635\u0627\u0628:\u0639\u0635\u0628,\u063A\u062F\u062F:\u063A\u062F\u0647,\u0627\u0637\u0628\u0627\u0621:\u0637\u0628\u064A\u0628,\u0627\u0645\u0631\u0627\u0636:\u0645\u0631\u0636,\u0627\u0639\u0636\u0627\u0621:\u0639\u0636\u0648,\u0627\u0646\u0633\u062C\u0647:\u0646\u0633\u064A\u062C,\u062E\u0644\u0627\u064A\u0627:\u062E\u0644\u064A\u0647,\u0627\u062F\u0648\u064A\u0647:\u062F\u0648\u0627\u0621,\u0627\u0639\u0631\u0627\u0636:\u0639\u0631\u0636,\u0627\u0633\u0628\u0627\u0628:\u0633\u0628\u0628,\u0646\u062A\u0627\u064A\u062C:\u0646\u062A\u064A\u062C\u0647,\u0648\u0638\u0627\u064A\u0641:\u0648\u0638\u064A\u0641\u0647,\u0643\u0644\u064A:\u0643\u0644\u064A\u0647,\u0639\u0636\u0644:\u0639\u0636\u0644\u0647,\u0627\u0648\u0639\u064A\u0647:\u0648\u0639\u0627\u0621,\u0627\u0645\u0639\u0627\u0621:\u0645\u0639\u064A,\u0642\u0644\u0648\u0628:\u0642\u0644\u0628,\u0639\u064A\u0648\u0646:\u0639\u064A\u0646,\u0627\u0633\u0646\u0627\u0646:\u0633\u0646,\u0627\u0636\u0644\u0627\u0639:\u0636\u0644\u0639,\u0645\u0641\u0627\u0635\u0644:\u0645\u0641\u0635\u0644,\u0627\u0631\u0628\u0637\u0647:\u0631\u0628\u0627\u0637,\u0627\u0648\u062A\u0627\u0631:\u0648\u062A\u0631,\u063A\u0636\u0627\u0631\u064A\u0641:\u063A\u0636\u0631\u0648\u0641,\u0627\u063A\u0634\u064A\u0647:\u063A\u0634\u0627\u0621,\u0627\u062D\u0645\u0627\u0636:\u062D\u0645\u0636,\u0627\u0645\u0644\u0627\u062D:\u0645\u0644\u062D,\u0645\u0639\u0627\u062F\u0646:\u0645\u0639\u062F\u0646,\u0639\u0646\u0627\u0635\u0631:\u0639\u0646\u0635\u0631,\u0627\u0643\u0628\u0627\u062F:\u0643\u0628\u062F,\u0627\u062F\u0645\u063A\u0647:\u062F\u0645\u0627\u063A,\u0627\u0630\u0627\u0646:\u0627\u0630\u0646,\u062F\u0647\u0648\u0646:\u062F\u0647\u0646,\u0633\u0648\u0627\u064A\u0644:\u0633\u0627\u064A\u0644,\u0636\u063A\u0648\u0637:\u0636\u063A\u0637,\u0643\u0644\u064A\u062A\u064A\u0646:\u0643\u0644\u064A\u0647,\u0643\u0644\u064A\u062A\u0627\u0646:\u0643\u0644\u064A\u0647,\u0631\u064A\u062A\u064A\u0646:\u0631\u064A\u0647,\u0631\u064A\u062A\u0627\u0646:\u0631\u064A\u0647,\u0639\u064A\u0646\u064A\u0646:\u0639\u064A\u0646,\u064A\u062F\u064A\u0646:\u064A\u062F,\u0641\u062D\u0648\u0635\u0627\u062A:\u0641\u062D\u0635,\u062A\u062D\u0627\u0644\u064A\u0644:\u062A\u062D\u0644\u064A\u0644,\u0641\u0637\u0631\u064A\u0627\u062A:\u0641\u0637\u0631,\u0643\u0633\u0648\u0631:\u0643\u0633\u0631,\u062C\u0631\u0648\u062D:\u062C\u0631\u062D,\u062D\u0631\u0648\u0642:\u062D\u0631\u0642,\u0628\u0643\u062A\u064A\u0631\u064A\u0627:\u0628\u0643\u062A\u064A\u0631\u064A,\u0627\u0648\u0631\u0627\u0645:\u0648\u0631\u0645,\u0645\u0646\u0627\u0639\u0647:\u0645\u0646\u0627\u0639\u064A,\u0627\u0644\u062A\u0647\u0627\u0628\u0627\u062A:\u0627\u0644\u062A\u0647\u0627\u0628,\u062A\u0647\u0627\u0628\u0627\u062A:\u0627\u0644\u062A\u0647\u0627\u0628,\u0627\u0644\u064A\u0627\u0641:\u0644\u064A\u0641\u0647,\u064A\u0627\u0641:\u0644\u064A\u0641,\u0627\u062C\u0647\u0632\u0647:\u062C\u0647\u0627\u0632,\u0645\u0631\u0627\u062D\u0644:\u0645\u0631\u062D\u0644\u0647,\u0645\u062E\u0627\u0637\u0631:\u062E\u0637\u0631,\u0639\u0648\u0627\u0645\u0644:\u0639\u0627\u0645\u0644,\u0627\u0633\u064A\u0644\u0647:\u0633\u0648\u0627\u0644,\u0645\u0631\u0627\u062C\u0639:\u0645\u0631\u062C\u0639,\u0645\u0635\u0627\u062F\u0631:\u0645\u0635\u062F\u0631,\u0631\u0633\u0648\u0645\u0627\u062A:\u0631\u0633\u0645,\u062C\u062F\u0627\u0648\u0644:\u062C\u062F\u0648\u0644,\u0644\u0642\u0627\u062D\u0627\u062A:\u0644\u0642\u0627\u062D,\u0628\u0637\u064A\u0646\u0627\u062A:\u0628\u0637\u064A\u0646,\u0641\u0642\u0631\u0627\u062A:\u0641\u0642\u0631\u0647,\u0627\u0646\u0648\u0627\u0639:\u0646\u0648\u0639,\u0627\u0634\u0643\u0627\u0644:\u0634\u0643\u0644,\u0627\u0633\u0628\u0627\u0628:\u0633\u0628\u0628,\u0645\u062D\u0627\u0644\u064A\u0644:\u0645\u062D\u0644\u0648\u0644,\u0635\u0641\u0627\u064A\u062D:\u0635\u0641\u064A\u062D\u0647,\u062A\u062C\u0627\u0648\u064A\u0641:\u062A\u062C\u0648\u064A\u0641,\u0642\u0646\u0648\u0627\u062A:\u0642\u0646\u0627\u0647,\u0641\u062A\u062D\u0627\u062A:\u0641\u062A\u062D\u0647,\u062C\u062F\u0631\u0627\u0646:\u062C\u062F\u0627\u0631,\u0627\u0633\u0637\u062D:\u0633\u0637\u062D,\u062D\u0648\u0627\u0641:\u062D\u0627\u0641\u0647,\u0632\u0648\u0627\u064A\u0627:\u0632\u0627\u0648\u064A\u0647,\u0641\u0631\u0648\u0639:\u0641\u0631\u0639,\u062C\u0630\u0648\u0631:\u062C\u0630\u0631,\u0633\u064A\u0642\u0627\u0646:\u0633\u0627\u0642,\u0631\u0648\u0648\u0633:\u0631\u0627\u0633,\u0627\u0639\u0646\u0627\u0642:\u0639\u0646\u0642,\u0627\u062C\u0633\u0627\u0645:\u062C\u0633\u0645,\u0630\u064A\u0648\u0644:\u0630\u064A\u0644,\u0627\u062C\u0646\u062D\u0647:\u062C\u0646\u0627\u062D,\u0642\u0631\u0648\u0646:\u0642\u0631\u0646,\u062D\u0628\u0627\u0644:\u062D\u0628\u0644,\u0634\u0631\u0627\u064A\u0637:\u0634\u0631\u064A\u0637,\u0627\u0643\u064A\u0627\u0633:\u0643\u064A\u0633,\u062C\u064A\u0648\u0628:\u062C\u064A\u0628,\u062B\u0642\u0648\u0628:\u062B\u0642\u0628,\u0634\u0642\u0648\u0642:\u0634\u0642,\u0627\u062E\u0627\u062F\u064A\u062F:\u0627\u062E\u062F\u0648\u062F,\u0646\u0648\u064A:\u0646\u0648\u0627\u0647,\u0634\u0641\u0627\u0647:\u0634\u0641\u0647,\u062E\u062F\u0648\u062F:\u062E\u062F,\u062C\u0641\u0648\u0646:\u062C\u0641\u0646,\u0631\u0645\u0648\u0634:\u0631\u0645\u0634,\u062D\u0648\u0627\u062C\u0628:\u062D\u0627\u062C\u0628,\u0643\u0648\u0627\u062D\u0644:\u0643\u0627\u062D\u0644,\u0645\u0639\u0627\u0635\u0645:\u0645\u0639\u0635\u0645,\u0635\u062F\u0648\u0631:\u0635\u062F\u0631,\u0628\u0637\u0648\u0646:\u0628\u0637\u0646,\u0638\u0647\u0648\u0631:\u0638\u0647\u0631,\u0631\u0642\u0627\u0628:\u0631\u0642\u0628\u0647,\u0648\u062C\u0648\u0647:\u0648\u062C\u0647,\u062C\u0628\u0627\u0647:\u062C\u0628\u0647\u0647,\u0627\u0646\u0648\u0641:\u0627\u0646\u0641,\u062D\u0646\u0627\u062C\u0631:\u062D\u0646\u062C\u0631\u0647,\u0627\u0637\u062D\u0644\u0647:\u0637\u062D\u0627\u0644,\u0645\u0628\u0627\u064A\u0636:\u0645\u0628\u064A\u0636,\u0627\u062B\u062F\u0627\u0621:\u062B\u062F\u064A,\u0627\u0637\u0631\u0627\u0641:\u0637\u0631\u0641,\u0627\u0635\u0627\u0628\u0639:\u0627\u0635\u0628\u0639,\u0627\u0638\u0627\u0641\u0631:\u0638\u0641\u0631,\u0627\u0643\u062A\u0627\u0641:\u0643\u062A\u0641,\u0627\u0642\u062F\u0627\u0645:\u0642\u062F\u0645,\u0627\u0631\u062D\u0627\u0645:\u0631\u062D\u0645,\u0636\u0644\u0648\u0639:\u0636\u0644\u0639,\u0627\u062D\u0634\u0627\u0621:\u062D\u0634\u0627,\u0627\u0647\u062F\u0627\u0628:\u0647\u062F\u0628,\u0633\u0645\u0648\u0645:\u0633\u0645,\u062C\u0631\u0627\u062B\u064A\u0645:\u062C\u0631\u062B\u0648\u0645\u0647,\u062F\u064A\u062F\u0627\u0646:\u062F\u0648\u062F\u0647,\u0648\u062C\u0646\u062A\u0627\u0646:\u0648\u062C\u0646\u0647,\u0641\u062E\u0630\u0627\u0646:\u0641\u062E\u0630,\u0633\u0627\u0642\u0627\u0646:\u0633\u0627\u0642,\u0630\u0631\u0627\u0639\u0627\u0646:\u0630\u0631\u0627\u0639,\u0631\u0643\u0628\u062A\u0627\u0646:\u0631\u0643\u0628\u0647,\u0634\u0641\u062A\u0627\u0646:\u0634\u0641\u0647,\u062E\u0635\u064A\u062A\u0627\u0646:\u062E\u0635\u064A\u0647,\u0645\u0628\u064A\u0636\u0627\u0646:\u0645\u0628\u064A\u0636,\u0639\u064A\u0646\u0627\u0646:\u0639\u064A\u0646,\u0627\u0630\u0646\u0627\u0646:\u0627\u0630\u0646,\u064A\u062F\u0627\u0646:\u064A\u062F,\u0642\u062F\u0645\u0627\u0646:\u0642\u062F\u0645,\u0643\u062A\u0641\u0627\u0646:\u0643\u062A\u0641,\u062B\u0646\u0627\u064A\u0627:\u062B\u0646\u064A\u0647,\u062A\u0644\u0627\u0641\u064A\u0641:\u062A\u0644\u0641\u064A\u0641,\u0628\u0637\u064A\u0646\u0627\u0646:\u0628\u0637\u064A\u0646,\u0627\u0630\u064A\u0646\u0627\u0646:\u0627\u0630\u064A\u0646,\u062D\u0627\u062C\u0628\u0627\u0646:\u062D\u0627\u062C\u0628,\u062C\u0641\u0646\u0627\u0646:\u062C\u0641\u0646,\u0645\u0646\u062E\u0631\u0627\u0646:\u0645\u0646\u062E\u0631,\u0648\u0631\u0643\u0627\u0646:\u0648\u0631\u0643,\u0627\u0628\u0647\u0627\u0645\u0627\u0646:\u0627\u0628\u0647\u0627\u0645,\u0641\u0643\u0627\u0646:\u0641\u0643,\u062E\u062F\u0627\u0646:\u062E\u062F,\u0635\u062F\u063A\u0627\u0646:\u0635\u062F\u063A,\u0643\u0648\u0639\u0627\u0646:\u0643\u0648\u0639,\u0631\u0633\u063A\u0627\u0646:\u0631\u0633\u063A,\u0643\u0627\u062D\u0644\u0627\u0646:\u0643\u0627\u062D\u0644,\u0648\u062C\u0646\u062A\u064A\u0646:\u0648\u062C\u0646\u0647,\u0634\u0641\u062A\u064A\u0646:\u0634\u0641\u0647,\u062E\u0635\u064A\u062A\u064A\u0646:\u062E\u0635\u064A\u0647,\u0631\u0643\u0628\u062A\u064A\u0646:\u0631\u0643\u0628\u0647,\u0641\u062E\u0630\u064A\u0646:\u0641\u062E\u0630,\u0628\u0637\u064A\u0646\u064A\u0646:\u0628\u0637\u064A\u0646,\u0648\u0631\u0643\u064A\u0646:\u0648\u0631\u0643,\u0627\u0634\u0648\u0627\u0643:\u0634\u0648\u0643\u0647,\u0627\u0646\u064A\u0627\u0628:\u0646\u0627\u0628,\u0627\u0636\u0631\u0627\u0633:\u0636\u0631\u0633,\u0642\u0648\u0627\u0637\u0639:\u0642\u0627\u0637\u0639,\u0627\u0634\u0639\u0627\u0631:\u0634\u0639\u0631,\u0627\u0638\u0644\u0627\u0641:\u0638\u0644\u0641,\u062D\u0648\u0627\u0641\u0631:\u062D\u0627\u0641\u0631,\u0645\u062E\u0627\u0644\u0628:\u0645\u062E\u0644\u0628,\u0645\u0646\u0627\u0642\u064A\u0631:\u0645\u0646\u0642\u0627\u0631,\u0642\u0634\u0648\u0631:\u0642\u0634\u0631\u0647,\u0632\u0639\u0627\u0646\u0641:\u0632\u0639\u0646\u0641\u0647,\u062E\u064A\u0627\u0634\u064A\u0645:\u062E\u064A\u0634\u0648\u0645,\u0627\u064A\u062F\u064A:\u064A\u062F,\u0627\u0631\u062C\u0644:\u0631\u062C\u0644,\u0627\u0641\u062E\u0627\u0630:\u0641\u062E\u0630,\u0643\u0639\u0648\u0628:\u0643\u0639\u0628,\u0627\u0643\u0641:\u0643\u0641,\u0645\u0631\u0627\u0641\u0642:\u0645\u0631\u0641\u0642,\u0627\u0628\u0637\u0627\u0646:\u0627\u0628\u0637,\u0627\u0628\u0627\u0637:\u0627\u0628\u0637,\u0627\u062D\u0628\u0627\u0644:\u062D\u0628\u0644,\u062C\u0645\u0627\u062C\u0645:\u062C\u0645\u062C\u0645\u0647,\u0641\u0643\u0648\u0643:\u0641\u0643,\u0648\u062C\u0646\u0627\u062A:\u0648\u062C\u0646\u0647,\u0645\u0646\u0627\u062E\u0631:\u0645\u0646\u062E\u0631,\u0631\u064A\u0627\u062A:\u0631\u064A\u0647,\u0642\u0636\u0628\u0627\u0646:\u0642\u0636\u064A\u0628,\u0645\u0647\u0627\u0628\u0644:\u0645\u0647\u0628\u0644,\u0627\u0630\u0631\u0639:\u0630\u0631\u0627\u0639,\u0627\u0634\u0631\u0637\u0647:\u0634\u0631\u064A\u0637,\u0627\u064A\u0627\u062F:\u064A\u062F,\u0627\u0639\u064A\u0646:\u0639\u064A\u0646,\u0627\u0630\u064A\u0627\u0644:\u0630\u064A\u0644,\u0627\u062C\u0641\u0627\u0646:\u062C\u0641\u0646,\u0627\u0646\u0648\u064A\u0647:\u0646\u0648\u0627\u0647,\u0627\u0634\u0641\u0627\u0631:\u0634\u0641\u0631,\u0627\u0635\u062F\u0627\u063A:\u0635\u062F\u063A,\u0627\u0643\u0648\u0627\u0639:\u0643\u0648\u0639,\u0627\u0631\u0633\u0627\u063A:\u0631\u0633\u063A,\u0627\u0643\u0648\u0627\u062D\u0644:\u0643\u0627\u062D\u0644,\u0627\u0648\u0631\u0627\u0643:\u0648\u0631\u0643,\u0627\u0636\u0644\u0639:\u0636\u0644\u0639,\u0627\u0642\u0641\u0627\u0635:\u0642\u0641\u0635,\u0627\u062D\u0648\u0627\u0636:\u062D\u0648\u0636,\u0627\u062C\u0633\u0627\u062F:\u062C\u0633\u062F,\u0627\u0631\u0648\u0627\u062D:\u0631\u0648\u062D,\u0627\u0646\u0641\u0633:\u0646\u0641\u0633,\u0627\u0643\u0628\u062F:\u0643\u0628\u062F,\u0627\u0637\u062D\u0627\u0644:\u0637\u062D\u0627\u0644,\u0627\u0631\u0648\u0633:\u0631\u0627\u0633,\u0636\u0644\u0639\u0627\u0646:\u0636\u0644\u0639,\u0634\u0631\u064A\u0627\u0646\u0627\u0646:\u0634\u0631\u064A\u0627\u0646,\u0648\u0631\u064A\u062F\u0627\u0646:\u0648\u0631\u064A\u062F,\u0639\u0635\u0628\u0627\u0646:\u0639\u0635\u0628,\u063A\u062F\u062A\u0627\u0646:\u063A\u062F\u0647,\u062E\u0644\u064A\u062A\u0627\u0646:\u062E\u0644\u064A\u0647,\u0646\u0633\u064A\u062C\u0627\u0646:\u0646\u0633\u064A\u062C,\u0639\u0638\u0645\u0627\u0646:\u0639\u0638\u0645,\u0635\u0645\u0627\u0645\u0627\u0646:\u0635\u0645\u0627\u0645,\u0642\u0635\u0628\u062A\u0627\u0646:\u0642\u0635\u0628\u0647,\u062D\u0648\u064A\u0635\u0644\u062A\u0627\u0646:\u062D\u0648\u064A\u0635\u0644\u0647,\u0643\u0628\u064A\u0628\u062A\u0627\u0646:\u0643\u0628\u064A\u0628\u0647,\u0636\u0644\u0639\u064A\u0646:\u0636\u0644\u0639,\u0634\u0631\u064A\u0627\u0646\u064A\u0646:\u0634\u0631\u064A\u0627\u0646,\u0648\u0631\u064A\u062F\u064A\u0646:\u0648\u0631\u064A\u062F,\u0639\u0635\u0628\u064A\u0646:\u0639\u0635\u0628,\u063A\u062F\u062A\u064A\u0646:\u063A\u062F\u0647,\u062E\u0644\u064A\u062A\u064A\u0646:\u062E\u0644\u064A\u0647,\u0646\u0633\u064A\u062C\u064A\u0646:\u0646\u0633\u064A\u062C,\u0639\u0638\u0645\u064A\u0646:\u0639\u0638\u0645,\u0635\u0645\u0627\u0645\u064A\u0646:\u0635\u0645\u0627\u0645,\u0642\u0635\u0628\u062A\u064A\u0646:\u0642\u0635\u0628\u0647,\u062D\u0648\u064A\u0635\u0644\u062A\u064A\u0646:\u062D\u0648\u064A\u0635\u0644\u0647,\u0643\u0628\u064A\u0628\u062A\u064A\u0646:\u0643\u0628\u064A\u0628\u0647,\u0627\u062C\u0648\u0628\u0647:\u062C\u0648\u0627\u0628,\u062F\u0631\u0648\u0633:\u062F\u0631\u0633,\u0643\u062A\u0628:\u0643\u062A\u0627\u0628,\u0631\u0633\u0648\u0645:\u0631\u0633\u0645,\u0627\u0645\u062B\u0644\u0647:\u0645\u062B\u0627\u0644,\u0645\u0631\u0636\u064A:\u0645\u0631\u064A\u0636,\u0637\u0644\u0627\u0628:\u0637\u0627\u0644\u0628,\u0633\u0646\u0648\u0627\u062A:\u0633\u0646\u0647,\u0627\u064A\u0627\u0645:\u064A\u0648\u0645,\u062F\u0642\u0627\u064A\u0642:\u062F\u0642\u064A\u0642\u0647,\u062B\u0648\u0627\u0646\u064A:\u062B\u0627\u0646\u064A\u0647,\u0627\u0642\u0633\u0627\u0645:\u0642\u0633\u0645,\u0627\u062C\u0632\u0627\u0621:\u062C\u0632\u0621,\u0641\u0635\u0648\u0644:\u0641\u0635\u0644,\u0627\u0628\u0648\u0627\u0628:\u0628\u0627\u0628,\u0639\u0646\u0627\u0648\u064A\u0646:\u0639\u0646\u0648\u0627\u0646,\u0648\u062D\u062F\u0627\u062A:\u0648\u062D\u062F\u0647,\u0627\u0633\u0627\u0628\u064A\u0639:\u0627\u0633\u0628\u0648\u0639,\u0634\u0647\u0648\u0631:\u0634\u0647\u0631,\u0644\u064A\u0627\u0644\u064A:\u0644\u064A\u0644\u0647,\u0645\u0631\u0627\u062A:\u0645\u0631\u0647,\u0627\u062E\u0637\u0627\u0621:\u062E\u0637\u0627,\u062E\u0635\u0627\u064A\u0635:\u062E\u0627\u0635\u064A\u0647,\u0637\u0631\u0642:\u0637\u0631\u064A\u0642\u0647,\u0648\u0633\u0627\u064A\u0644:\u0648\u0633\u064A\u0644\u0647,\u0627\u062F\u0648\u0627\u062A:\u0627\u062F\u0627\u0647,\u0645\u0631\u0627\u0643\u0632:\u0645\u0631\u0643\u0632,\u0627\u0646\u0627\u0628\u064A\u0628:\u0627\u0646\u0628\u0648\u0628,\u0641\u0635\u0648\u0635:\u0641\u0635,\u0627\u0633\u0645\u0627\u0621:\u0627\u0633\u0645,\u062A\u0645\u0627\u0631\u064A\u0646:\u062A\u0645\u0631\u064A\u0646,\u0645\u0648\u0627\u0636\u064A\u0639:\u0645\u0648\u0636\u0648\u0639,\u0646\u0642\u0627\u0637:\u0646\u0642\u0637\u0647,\u0627\u0641\u0643\u0627\u0631:\u0641\u0643\u0631\u0647,\u0645\u0641\u0627\u0647\u064A\u0645:\u0645\u0641\u0647\u0648\u0645,\u0642\u0648\u0627\u0646\u064A\u0646:\u0642\u0627\u0646\u0648\u0646,\u0627\u0644\u0648\u0627\u0646:\u0644\u0648\u0646,\u0627\u062D\u062C\u0627\u0645:\u062D\u062C\u0645,\u0627\u0648\u0632\u0627\u0646:\u0648\u0632\u0646,\u0627\u0637\u0648\u0627\u0644:\u0637\u0648\u0644,\u062E\u0637\u0648\u0637:\u062E\u0637,\u062F\u0648\u0627\u064A\u0631:\u062F\u0627\u064A\u0631\u0647,\u0631\u0648\u0627\u0628\u0637:\u0631\u0627\u0628\u0637,\u0634\u0631\u0627\u064A\u062D:\u0634\u0631\u064A\u062D\u0647,\u0642\u0648\u0627\u064A\u0645:\u0642\u0627\u064A\u0645\u0647,\u0627\u0648\u0631\u0627\u0642:\u0648\u0631\u0642\u0647,\u0628\u0630\u0648\u0631:\u0628\u0630\u0631\u0647,\u062B\u0645\u0627\u0631:\u062B\u0645\u0631\u0647,\u0627\u0632\u0647\u0627\u0631:\u0632\u0647\u0631\u0647,\u062C\u0648\u0627\u0646\u0628:\u062C\u0627\u0646\u0628,\u062C\u0644\u0648\u062F:\u062C\u0644\u062F,\u0639\u0631\u0648\u0642:\u0639\u0631\u0642,\u0645\u062C\u0627\u0631\u064A:\u0645\u062C\u0631\u064A,\u0645\u0633\u0627\u0644\u0643:\u0645\u0633\u0644\u0643,\u0645\u062F\u0627\u0631\u0633:\u0645\u062F\u0631\u0633\u0647,\u0635\u064A\u0627\u062F\u0644\u0647:\u0635\u064A\u062F\u0644\u064A,\u0627\u0633\u0627\u062A\u0630\u0647:\u0627\u0633\u062A\u0627\u0630,\u062A\u0644\u0627\u0645\u064A\u0630:\u062A\u0644\u0645\u064A\u0630,\u0632\u0645\u0644\u0627\u0621:\u0632\u0645\u064A\u0644,\u0627\u0635\u062F\u0642\u0627\u0621:\u0635\u062F\u064A\u0642,\u0627\u0628\u0646\u0627\u0621:\u0627\u0628\u0646,\u0628\u0646\u0627\u062A:\u0628\u0646\u062A,\u0646\u0633\u0627\u0621:\u0645\u0631\u0627\u0647,\u0631\u062C\u0627\u0644:\u0631\u062C\u0644,\u0627\u0637\u0641\u0627\u0644:\u0637\u0641\u0644,\u0639\u0644\u0645\u0627\u0621:\u0639\u0627\u0644\u0645,\u0627\u062F\u0628\u0627\u0621:\u0627\u062F\u064A\u0628,\u0634\u0639\u0631\u0627\u0621:\u0634\u0627\u0639\u0631,\u0627\u062E\u0648\u0647:\u0627\u062E,\u0634\u064A\u0648\u062E:\u0634\u064A\u062E,\u0642\u0631\u0627\u0621:\u0642\u0627\u0631\u064A,\u0645\u0635\u0627\u0639\u062F:\u0645\u0635\u0639\u062F,\u0646\u0648\u0627\u0641\u0630:\u0646\u0627\u0641\u0630\u0647,\u0645\u0641\u0627\u062A\u064A\u062D:\u0645\u0641\u062A\u0627\u062D,\u0627\u0642\u0641\u0627\u0644:\u0642\u0641\u0644,\u062D\u0642\u0627\u064A\u0628:\u062D\u0642\u064A\u0628\u0647,\u0627\u0642\u0644\u0627\u0645:\u0642\u0644\u0645,\u062F\u0641\u0627\u062A\u0631:\u062F\u0641\u062A\u0631,\u0643\u0631\u0627\u0633\u064A:\u0643\u0631\u0633\u064A,\u0648\u0633\u0627\u064A\u062F:\u0648\u0633\u0627\u062F\u0647,\u0627\u063A\u0637\u064A\u0647:\u063A\u0637\u0627\u0621,\u0627\u062D\u0630\u064A\u0647:\u062D\u0630\u0627\u0621,\u0647\u0648\u0627\u062A\u0641:\u0647\u0627\u062A\u0641,\u062D\u0648\u0627\u0633\u064A\u0628:\u062D\u0627\u0633\u0648\u0628,\u0627\u0632\u0631\u0627\u0631:\u0632\u0631,\u0627\u0633\u0644\u0627\u0643:\u0633\u0644\u0643,\u0645\u0635\u0627\u0628\u064A\u062D:\u0645\u0635\u0628\u0627\u062D,\u0645\u0631\u0627\u0648\u062D:\u0645\u0631\u0648\u062D\u0647,\u0633\u0644\u0627\u0644\u0645:\u0633\u0644\u0645,\u0633\u0641\u0646:\u0633\u0641\u064A\u0646\u0647,\u062C\u0633\u0648\u0631:\u062C\u0633\u0631,\u0627\u0646\u0647\u0627\u0631:\u0646\u0647\u0631,\u0628\u062D\u0627\u0631:\u0628\u062D\u0631,\u062C\u0628\u0627\u0644:\u062C\u0628\u0644,\u0648\u062F\u064A\u0627\u0646:\u0648\u0627\u062F\u064A,\u0635\u062D\u0627\u0631\u064A:\u0635\u062D\u0631\u0627\u0621,\u062D\u062F\u0627\u064A\u0642:\u062D\u062F\u064A\u0642\u0647,\u0627\u0634\u062C\u0627\u0631:\u0634\u062C\u0631\u0647,\u0648\u0631\u0648\u062F:\u0648\u0631\u062F\u0647,\u0641\u0648\u0627\u0643\u0647:\u0641\u0627\u0643\u0647\u0647,\u062B\u064A\u0627\u0628:\u062B\u0648\u0628,\u0645\u0644\u0627\u0628\u0633:\u0645\u0644\u0628\u0633,\u0645\u062D\u0627\u0645\u0648\u0646:\u0645\u062D\u0627\u0645\u064A,\u0642\u0636\u0627\u0647:\u0642\u0627\u0636\u064A,\u0648\u0632\u0631\u0627\u0621:\u0648\u0632\u064A\u0631,\u0631\u0648\u0633\u0627\u0621:\u0631\u064A\u064A\u0633,\u0645\u0644\u0648\u0643:\u0645\u0644\u0643,\u0627\u0645\u0631\u0627\u0621:\u0627\u0645\u064A\u0631,\u062C\u0646\u0648\u062F:\u062C\u0646\u062F\u064A,\u0636\u0628\u0627\u0637:\u0636\u0627\u0628\u0637,\u0639\u0645\u0627\u0644:\u0639\u0627\u0645\u0644,\u062A\u062C\u0627\u0631:\u062A\u0627\u062C\u0631,\u0628\u0627\u062D\u062B\u0648\u0646:\u0628\u0627\u062D\u062B,\u0644\u0627\u0639\u0628\u0648\u0646:\u0644\u0627\u0639\u0628,\u0641\u0627\u0639\u0644\u0648\u0646:\u0641\u0627\u0639\u0644,\u0648\u0627\u0635\u0644\u0648\u0646:\u0648\u0627\u0635\u0644,\u0641\u0627\u064A\u0632\u0648\u0646:\u0641\u0627\u064A\u0632,\u0628\u0627\u064A\u0639\u0648\u0646:\u0628\u0627\u064A\u0639,\u0644\u0627\u062C\u064A\u0648\u0646:\u0644\u0627\u062C\u064A,\u0648\u0627\u0644\u062F\u0648\u0646:\u0648\u0627\u0644\u062F,\u0641\u0644\u0627\u062D\u0648\u0646:\u0641\u0644\u0627\u062D,\u0648\u0627\u0644\u062F\u0627\u062A:\u0648\u0627\u0644\u062F\u0647,\u0627\u0645\u0647\u0627\u062A:\u0627\u0645,\u0627\u0628\u0627\u0621:\u0627\u0628,\u0627\u062E\u0648\u0627\u062A:\u0627\u062E\u062A,\u0627\u0639\u0645\u0627\u0645:\u0639\u0645,\u0639\u0645\u0627\u062A:\u0639\u0645\u0647,\u0627\u062E\u0648\u0627\u0644:\u062E\u0627\u0644,\u062E\u0627\u0644\u0627\u062A:\u062E\u0627\u0644\u0647,\u0627\u062C\u062F\u0627\u062F:\u062C\u062F,\u062C\u062F\u0627\u062A:\u062C\u062F\u0647,\u0627\u062D\u0641\u0627\u062F:\u062D\u0641\u064A\u062F,\u0627\u0632\u0648\u0627\u062C:\u0632\u0648\u062C,\u0627\u064A\u062A\u0627\u0645:\u064A\u062A\u064A\u0645,\u0627\u0631\u0627\u0645\u0644:\u0627\u0631\u0645\u0644\u0647,\u0627\u0642\u0627\u0631\u0628:\u0642\u0631\u064A\u0628,\u062C\u064A\u0631\u0627\u0646:\u062C\u0627\u0631,\u0636\u064A\u0648\u0641:\u0636\u064A\u0641,\u062C\u0631\u062D\u064A:\u062C\u0631\u064A\u062D,\u0642\u062A\u0644\u064A:\u0642\u062A\u064A\u0644,\u0627\u0633\u0631\u064A:\u0627\u0633\u064A\u0631,\u0641\u0642\u0631\u0627\u0621:\u0641\u0642\u064A\u0631,\u0627\u063A\u0646\u064A\u0627\u0621:\u063A\u0646\u064A,\u0627\u0647\u062F\u0627\u0641:\u0647\u062F\u0641,\u0627\u0645\u0627\u0643\u0646:\u0645\u0643\u0627\u0646,\u0627\u0648\u0642\u0627\u062A:\u0648\u0642\u062A,\u0642\u0648\u0627\u0639\u062F:\u0642\u0627\u0639\u062F\u0647,\u0632\u0648\u0627\u0631:\u0632\u0627\u064A\u0631,\u0639\u0645\u0644\u0627\u0621:\u0639\u0645\u064A\u0644,\u0632\u0628\u0627\u064A\u0646:\u0632\u0628\u0648\u0646,\u062E\u0628\u0631\u0627\u0621:\u062E\u0628\u064A\u0631,\u062D\u0643\u0645\u0627\u0621:\u062D\u0643\u064A\u0645,\u0645\u0643\u0627\u062A\u0628:\u0645\u0643\u062A\u0628,\u0634\u0648\u0627\u0631\u0639:\u0634\u0627\u0631\u0639,\u062E\u0636\u0631\u0648\u0627\u062A:\u062E\u0636\u0627\u0631,\u0627\u0637\u0639\u0645\u0647:\u0637\u0639\u0627\u0645,\u0627\u0648\u0644\u0627\u062F:\u0648\u0644\u062F,\u0627\u0633\u0642\u0641:\u0633\u0642\u0641,\u0627\u0634\u0639\u0647:\u0634\u0639\u0627\u0639,\u0633\u0643\u0631\u064A\u0627\u062A:\u0633\u0643\u0631,\u0627\u0641\u0648\u0627\u0647:\u0641\u0645,\u0645\u0648\u0627\u062F:\u0645\u0627\u062F\u0647,\u062C\u0632\u064A\u064A\u0627\u062A:\u062C\u0632\u064A\u0621,\u0645\u0646\u0627\u0637\u0642:\u0645\u0646\u0637\u0642\u0647,\u062D\u062F\u0648\u062F:\u062D\u062F,\u0636\u0641\u0627\u064A\u0631:\u0636\u0641\u064A\u0631\u0647,\u0643\u0647\u0648\u0641:\u0643\u0647\u0641,\u062A\u0644\u0627\u0644\u064A\u0641:\u062A\u0644\u0641\u064A\u0641,\u0627\u0645\u0634\u0627\u0637:\u0645\u0634\u0637,\u0627\u0644\u0648\u0627\u062D:\u0644\u0648\u062D,\u0627\u0642\u0648\u0627\u0633:\u0642\u0648\u0633,\u0627\u0642\u0646\u064A\u0647:\u0642\u0646\u0627\u0647,\u062A\u0631\u0627\u0642\u064A:\u062A\u0631\u0642\u0648\u0647,\u062F\u0647\u0627\u0644\u064A\u0632:\u062F\u0647\u0644\u064A\u0632,\u0627\u0633\u0646\u0627\u062E:\u0633\u0646\u062E,\u0641\u0635\u064A\u0635\u0627\u062A:\u0641\u0635\u064A\u0635,\u0645\u062D\u0627\u0648\u0631:\u0645\u062D\u0648\u0631,\u0645\u0634\u0627\u0628\u0643:\u0645\u0634\u0628\u0643,\u0633\u0631\u0631:\u0633\u0631\u0647,\u0628\u0631\u0627\u0628\u062E:\u0628\u0631\u0628\u062E,\u062C\u0632\u0631:\u062C\u0632\u064A\u0631\u0647,\u0627\u0646\u0641\u0627\u0642:\u0646\u0641\u0642,\u0627\u0639\u0634\u0627\u0628:\u0639\u0634\u0628\u0647,\u062B\u062F\u064A\u064A\u0627\u062A:\u062B\u062F\u064A,\u0634\u0639\u0648\u0631:\u0634\u0639\u0631,\u0633\u062D\u0627\u064A\u0627:\u0633\u062D\u0627\u0621,\u0648\u0631\u0648\u0643:\u0648\u0631\u0643,\u0630\u0642\u0648\u0646:\u0630\u0642\u0646,\u0634\u0631\u062C\u064A\u0627\u062A:\u0634\u0631\u062C,\u0628\u0648\u0627\u0633\u064A\u0631:\u0628\u0627\u0633\u0648\u0631,\u0641\u062A\u0648\u0642:\u0641\u062A\u0642,\u0642\u0631\u0648\u062D:\u0642\u0631\u062D\u0647,\u0627\u0644\u062A\u0648\u0627\u0621\u0627\u062A:\u0627\u0644\u062A\u0648\u0627\u0621,\u0646\u062F\u0648\u0628:\u0646\u062F\u0628\u0647,\u0628\u062B\u0648\u0631:\u0628\u062B\u0631\u0647,\u062F\u0645\u0627\u0645\u0644:\u062F\u0645\u0644,\u062B\u0627\u0644\u064A\u0644:\u062B\u0648\u0644\u0648\u0644,\u0641\u062C\u0648\u0627\u062A:\u0641\u062C\u0648\u0647,\u0644\u0648\u0632\u0627\u062A:\u0644\u0648\u0632\u0647".split(",").forEach(function(p) {
    var i = p.indexOf(":");
    BROKEN_PLURAL[p.slice(0, i)] = p.slice(i + 1);
  });
  var BROKEN_FORMS = {};
  Object.keys(BROKEN_PLURAL).forEach(function(pl) {
    (BROKEN_FORMS[BROKEN_PLURAL[pl]] = BROKEN_FORMS[BROKEN_PLURAL[pl]] || []).push(pl);
  });
  function stemToken(tok) {
    if (/^[\u0600-\u06FF]+$/.test(tok)) {
      var t = tok;
      t = t.replace(/^(وال|فال|بال|كال|لل|ال)/, function(m) {
        var r = t.slice(m.length);
        return BROKEN_PLURAL[t] ? m : r.length >= 3 || BROKEN_FORMS[r] || BROKEN_PLURAL[r] ? "" : m;
      });
      if (BROKEN_PLURAL[t]) t = BROKEN_PLURAL[t];
      else {
        if (!BROKEN_FORMS[t]) t = t.replace(/^(و|ف|ب|ل)(?=[\u0600-\u06FF]{4,})/, "");
        if (BROKEN_PLURAL[t]) t = BROKEN_PLURAL[t];
      }
      for (var i = 0; i < 3; i++) {
        var b = t.replace(/(ات|ون|ين|ها|هم|هن|نا|كم|كن|ه)$/, function(m) {
          return t.length - m.length >= 3 ? "" : m;
        });
        if (b === t) break;
        t = BROKEN_PLURAL[b] || b;
      }
      return t;
    }
    if (!/^[a-z][a-z'-]*$/.test(tok) || tok.length < 5) return tok;
    if (/ies$/.test(tok)) return tok.slice(0, -3) + "y";
    if (/(?:s|x|z|ch|sh)es$/.test(tok)) return tok.slice(0, -2);
    if (/ss$/.test(tok)) return tok;
    return tok.replace(/(ing|edly|ed|s)$/, function(m, suf, off, whole) {
      return whole.length - suf.length >= 3 ? "" : m;
    });
  }
  var _stemCache = typeof Map !== "undefined" ? /* @__PURE__ */ new Map() : null;
  function stemCached(tok) {
    if (!_stemCache) return stemToken(tok);
    var hit = _stemCache.get(tok);
    if (hit !== void 0) return hit;
    var out = stemToken(tok);
    if (_stemCache.size > 2e4) _stemCache.clear();
    _stemCache.set(tok, out);
    return out;
  }
  function tokenize(text) {
    return normalizeSearchText(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(stemCached);
  }
  var SOURCE_KINDS = {
    pdf: "pdf",
    pptx: "pptx",
    ppt: "pptx",
    slides: "pptx",
    docx: "docx",
    doc: "docx",
    txt: "text",
    text: "text",
    note: "text",
    notes: "text",
    md: "text",
    audio: "audio",
    mp3: "audio",
    wav: "audio",
    m4a: "audio",
    ogg: "audio",
    opus: "audio",
    aac: "audio",
    flac: "audio",
    wma: "audio",
    video: "video",
    mp4: "video",
    mov: "video",
    mkv: "video",
    webm: "video",
    avi: "video",
    m4v: "video",
    "3gp": "video",
    wmv: "video",
    flv: "video",
    mpeg: "video",
    mpg: "video",
    image: "image",
    png: "image",
    jpg: "image",
    jpeg: "image",
    webp: "image",
    heic: "image",
    heif: "image",
    gif: "image",
    bmp: "image",
    svg: "image",
    tiff: "image",
    tif: "image",
    jfif: "image",
    avif: "image",
    ico: "image",
    dcm: "image",
    nii: "image",
    epub: "text",
    csv: "text",
    tsv: "text",
    xls: "text",
    xlsx: "text",
    odt: "text",
    rtf: "text",
    srt: "text",
    vtt: "text",
    json: "text",
    web: "web",
    url: "web",
    html: "web",
    htm: "web",
    xml: "text",
    yaml: "text",
    yml: "text",
    odp: "pptx",
    key: "pptx",
    ods: "text",
    numbers: "text",
    pages: "docx",
    djvu: "text",
    mobi: "text",
    azw3: "text",
    oga: "audio",
    fb2: "text",
    azw: "text",
    tex: "text",
    ipynb: "text",
    cbz: "image",
    cbr: "image",
    psd: "image",
    eps: "image",
    chm: "web",
    xps: "pdf",
    ps: "pdf",
    mid: "audio",
    midi: "audio",
    aiff: "audio",
    aif: "audio",
    amr: "audio",
    mhtml: "web",
    mht: "web",
    webloc: "web",
    eml: "text",
    ics: "text",
    vcf: "text",
    bib: "text",
    ris: "text",
    nbib: "text",
    log: "text",
    ini: "text",
    py: "text",
    js: "text",
    lit: "text",
    pdb: "text",
    xmind: "text",
    colpkg: "text",
    geojson: "text",
    one: "text",
    msg: "text",
    indd: "text",
    pub: "text",
    kml: "text",
    gpx: "text",
    glb: "image",
    gltf: "image",
    stl: "image",
    obj: "image",
    cb7: "image",
    cbt: "image",
    nrrd: "image",
    mha: "image",
    vtk: "image",
    ply: "image",
    drawio: "image",
    ai: "image",
    sketch: "image",
    oxps: "pdf",
    rst: "text",
    adoc: "text",
    fasta: "text",
    cif: "text",
    parquet: "text",
    sqlite: "text",
    avro: "text",
    fastq: "text",
    qmd: "text",
    toml: "text",
    sqlite3: "text",
    dicom: "image",
    hdf5: "text",
    bam: "text",
    org: "text",
    fig: "image",
    vsdx: "image",
    cba: "image",
    xd: "image",
    blend: "image",
    fbx: "image",
    dae: "image",
    "3ds": "image",
    hdr: "image",
    exr: "image",
    raw: "image",
    cr2: "image",
    nef: "image",
    dng: "image",
    tga: "image",
    ppm: "image",
    pgm: "image",
    pbm: "image",
    pnm: "image",
    xbm: "image",
    xpm: "image",
    dds: "image",
    ktx: "image",
    ktx2: "image",
    jxl: "image",
    emf: "image",
    wmf: "image",
    ora: "image",
    kra: "image",
    xcf: "image",
    cdr: "image",
    skp: "image",
    dwg: "image",
    dxf: "image",
    step: "image",
    stp: "image",
    iges: "image",
    igs: "image",
    usd: "image",
    usdz: "image",
    max: "image",
    c4d: "image",
    nifti: "image",
    mrc: "image",
    jp2: "image",
    j2k: "image",
    jpf: "image",
    jpx: "image",
    jpm: "image",
    mj2: "image",
    apng: "image",
    flif: "image",
    bpg: "image",
    pcx: "image",
    sgi: "image",
    sun: "image",
    ras: "image",
    xwd: "image",
    cin: "image",
    dpx: "image",
    fits: "image",
    fit: "image",
    fts: "image",
    cur: "image",
    ani: "image",
    icns: "image",
    pam: "image",
    basis: "image",
    astc: "image",
    pvr: "image",
    mng: "image",
    "3g2": "video",
    f4v: "video",
    rm: "video",
    rmvb: "video",
    asf: "video",
    vob: "video",
    mts: "video",
    m2ts: "video",
    ogv: "video",
    awb: "audio",
    dvf: "audio",
    ra: "audio",
    voc: "audio",
    vox: "audio",
    cda: "audio",
    aa: "audio",
    aax: "audio",
    act: "audio",
    alac: "audio",
    ape: "audio",
    au: "audio",
    dss: "audio",
    gsm: "audio",
    mmf: "audio",
    mpc: "audio",
    mogg: "audio",
    rf64: "audio",
    shn: "audio",
    tta: "audio",
    wv: "audio",
    markdown: "text",
    arrow: "text",
    feather: "text",
    h5: "text",
    mat: "text",
    sav: "text",
    dta: "text",
    por: "text",
    sas7bdat: "text",
    pst: "text",
    db: "text",
    sql: "text",
    ts: "text",
    css: "text",
    sh: "text",
    r: "text",
    jl: "text",
    graphql: "text",
    ass: "text",
    lrc: "text",
    sam: "text",
    gff: "text",
    bed: "text",
    wig: "text",
    bigwig: "text",
    cram: "text",
    tbi: "text",
    orc: "text",
    proto: "text",
    x3d: "text",
    vrml: "text",
    cdf: "text",
    nc: "text",
    grib: "text",
    he5: "text",
    root: "text",
    crai: "text",
    fa: "text",
    fq: "text",
    mol: "text",
    sdf: "text",
    xyz: "text",
    smi: "text",
    gff3: "text",
    gtf: "text",
    bedgraph: "text",
    bw: "text",
    faa: "text",
    fna: "text",
    embl: "text",
    gb: "text",
    gbk: "text",
    onnx: "text",
    pt: "text",
    pth: "text",
    ckpt: "text",
    safetensors: "text",
    gguf: "text",
    mdb: "text",
    accdb: "text",
    xpt: "text"
  };
  "lock,env,gitignore,dockerfile,makefile,license,readme,cfg,mjs,cjs,json5,woff,woff2,ttf,otf,eot,less,scss,sass,vue,jsx,tsx,php,rb,go,rs,java,c,cpp,h,swift,kt,scala,pl,lua,cs,asp,aspx,jsp,erb,ejs,hbs,twig,jinja,conf,config,properties,gradle,cmake,tf,tfvars,hcl,gql,prisma,patch,diff,wiki,textile,creole,mediawiki,opml,atom,rss,sbv,ttml,dfxp,sami,nfo,diz,asc,faq,textbundle,fountain,shortcut,asciidoc,bat,ps1,ssa,sub,musicxml,kar,hpp,zsh,fish,rmd,hs,ml,clj,ex,erl,dart,svelte,bash,nb,groovy,kts,m,mm,pm,vim,el,lisp,cl,scm,rkt,fs,fsx,vb,pas,d,nim,zig,v,sol,move,cairo,nix,dhall,purs,elm,idr,agda,lean,vhd,vhdl,sv,svh,cu,cuh,metal,glsl,hlsl,wgsl,comp,vert,frag,exs,hrl,gleam,res,cr,ada,f90,f95,for,cob,cbl,asm,s,awk,sed,tcl,raku,mk,thrift,pp,pug,njk,liquid,astro,cts,coffee,litcoffee,iced,re,rei,mli,sml,fun,sig,qml,ui,storyboard,xib,plist,strings,sum,mod,work,bazel,bzl,star,sky,jsonnet,libsonnet,cue,rego,sentinel,policy,hcl2,cmd,styl,sbt,cabal,wat,ispc,vala,odin,hare,cljs,cljc,edn,lhs,fsi,sc,gvy,gy,gsh,lidr,lagda,ucf,qsf,sdc,xdc,tk,rakumod,rakutest,pod6,pm6,pl6,nqp,ls,jsonc,jsonl,ndjson,rdata,rds,sce,sci,mac,sage,gap,sing,do,ado,sps,gss,wf1".split(",").forEach(function(e) {
    SOURCE_KINDS[e] = "text";
  });
  "mgz,czi,lif,nd2,svs".split(",").forEach(function(e) {
    SOURCE_KINDS[e] = "image";
  });
  function numOrNull(v) {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (typeof v === "string" && v.trim() !== "") {
      var n = Number(normalizeSearchText(v).trim());
      return Number.isFinite(n) ? n : null;
    }
    return null;
  }
  function unitText(u) {
    return isObj(u) ? trim(u.text != null ? u.text : u.content != null ? u.content : u.body) : trim(u);
  }
  function normalizeSource(input, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    if (!isObj(input)) {
      return {
        id: "",
        kind: "text",
        title: "",
        lang: "",
        units: [],
        text: "",
        charCount: 0,
        valid: false,
        errors: [issue("source_not_object", "Source must be an object.")],
        warnings
      };
    }
    var kind = own(SOURCE_KINDS, trim(input.kind || input.type).toLowerCase()) || "";
    if (!kind) {
      var hint = trim(input.url || input.fileName || input.filename || input.name || input.title).toLowerCase();
      var ext = (hint.match(/\.([a-z0-9]{1,16})(?:[?#].*)?$/) || [])[1] || hint.split("/").pop();
      kind = own(SOURCE_KINDS, ext) || (/youtube\.com|youtu\.be|vimeo\.com/.test(hint) ? "video" : "");
      if (kind) warnings.push(issue("kind_inferred", "Source kind inferred as " + kind + " from its name/URL."));
    }
    if (!kind) {
      kind = "text";
      warnings.push(issue("unknown_kind_defaulted", "Unknown source kind; treated as text."));
    }
    var title = stripPlaceholders(trim(input.title || input.name || opts.title || ""));
    if (!title) warnings.push(issue("missing_title", "Source has no title; citations will use its id."));
    var rawUnits = null, unitKind = "offset";
    if (Array.isArray(input.pages)) {
      rawUnits = input.pages;
      unitKind = "page";
    } else if (Array.isArray(input.slides)) {
      rawUnits = input.slides;
      unitKind = "slide";
    } else if (Array.isArray(input.segments)) {
      rawUnits = input.segments;
      unitKind = "time";
    } else if (Array.isArray(input.units)) {
      rawUnits = input.units;
      unitKind = kind === "pdf" ? "page" : kind === "pptx" ? "slide" : kind === "audio" || kind === "video" ? "time" : "offset";
    }
    var units = [];
    if (rawUnits) {
      rawUnits.forEach(function(u, i) {
        var text = unitText(u);
        if (!text) {
          warnings.push(issue("empty_unit_skipped", "Empty unit skipped.", { unitIndex: i }));
          return;
        }
        var unit = { index: units.length, text };
        var o = isObj(u) ? u : {};
        var nested = isObj(o.locator) ? o.locator : {};
        var page = numOrNull(o.page != null ? o.page : o.pageNumber != null ? o.pageNumber : nested.page);
        var slide = numOrNull(o.slide != null ? o.slide : o.slideNumber != null ? o.slideNumber : nested.slide);
        var start = numOrNull(o.startSec != null ? o.startSec : o.start != null ? o.start : o.fromSec != null ? o.fromSec : nested.startSec);
        var end = numOrNull(o.endSec != null ? o.endSec : o.end != null ? o.end : o.toSec != null ? o.toSec : nested.endSec);
        if (unitKind === "page") unit.page = page != null && page > 0 ? Math.round(page) : i + 1;
        if (unitKind === "slide") unit.slide = slide != null && slide > 0 ? Math.round(slide) : i + 1;
        if (page != null && page > 0 && unit.page == null) unit.page = Math.round(page);
        if (slide != null && slide > 0 && unit.slide == null) unit.slide = Math.round(slide);
        if (start != null && start >= 0) unit.startSec = start;
        if (end != null && (unit.startSec == null || end >= unit.startSec)) unit.endSec = end;
        else if (end != null) warnings.push(issue("end_before_start_dropped", "Segment end before start; end dropped.", { unitIndex: i }));
        units.push(unit);
      });
    } else {
      var whole = trim(input.text != null ? input.text : input.content != null ? input.content : input.body);
      var pp = whole ? whole.split(/^(?:-{2,}\s*)?(page|صفحة|slide|شريحة)\s*([\d\u0660-\u0669]+)\s*(?:-{2,}|[:\-])?\s*$/im) : null;
      if (pp && pp.length > 3) {
        if (trim(pp[0])) units.push({ index: 0, text: trim(pp[0]) });
        for (var pi = 1; pi < pp.length; pi += 3) {
          var ptxt = trim(pp[pi + 2] || "");
          if (!ptxt) continue;
          var punit = { index: units.length, text: ptxt }, pnum = numOrNull(pp[pi + 1]);
          if (pnum > 0) punit[/slide|شريحة/.test(pp[pi]) ? "slide" : "page"] = Math.round(pnum);
          units.push(punit);
        }
      } else if (whole) {
        var parts = whole.split("\f");
        parts.forEach(function(p, i) {
          var text = trim(p);
          if (!text) return;
          var unit = { index: units.length, text };
          if (kind === "pdf" && parts.length > 1) unit.page = i + 1;
          if (kind === "pptx" && parts.length > 1) unit.slide = i + 1;
          units.push(unit);
        });
      }
    }
    if (!units.length) errors.push(issue("source_empty", "Source has no readable text."));
    var text2 = units.map(function(u) {
      return u.text;
    }).join("\n\n");
    var id = trim(input.id || input.sourceId) || "src-" + hashId(kind + "|" + title + "|" + text2.slice(0, 4e3) + "|" + text2.length);
    var lang = trim(input.lang || input.language) || (/[\u0600-\u06FF]/.test(text2) ? "ar" : "en");
    return {
      id,
      kind,
      title: title || id,
      lang,
      units,
      text: text2,
      charCount: text2.length,
      valid: errors.length === 0,
      errors,
      warnings
    };
  }
  function splitSentences(text) {
    var guarded = str(text).replace(/\b(e)\.(g)\.|\b(i)\.(e)\./g, "$1$3$2$4").replace(/\b(Dr|Mr|Mrs|Ms|Prof|vs|etc|Fig|No)\./g, "$1").replace(/\b([A-Z])\.(?=\s+[A-Z])/g, "$1");
    var parts = guarded.match(/[^.!?؟\n]+[.!?؟]*\s*/g);
    if (parts) parts = parts.map(function(p) {
      return p.replace(/\u0001/g, ".");
    });
    return (parts || [str(text)]).map(function(p) {
      return p;
    }).filter(function(p) {
      return trim(p);
    });
  }
  function splitUnitText(text, maxChars) {
    var pieces = [], buf = "", bufStart = 0, cursor = 0;
    function flush() {
      if (trim(buf)) pieces.push({ text: trim(buf), charStart: bufStart, charEnd: bufStart + buf.length });
      buf = "";
    }
    var segments = [];
    str(text).split(/\n{2,}/).forEach(function(para) {
      splitSentences(para).forEach(function(s) {
        segments.push(s);
      });
    });
    segments.forEach(function(seg) {
      var at = str(text).indexOf(seg.trim().slice(0, 40), cursor);
      var segStart = at >= 0 ? at : cursor;
      cursor = segStart + seg.trim().length;
      if (seg.length > maxChars) {
        flush();
        var rest = seg.trim(), base = segStart;
        while (rest.length > maxChars) {
          var cut = rest.lastIndexOf(" ", maxChars);
          if (cut < maxChars * 0.4) cut = maxChars;
          pieces.push({ text: trim(rest.slice(0, cut)), charStart: base, charEnd: base + cut });
          base += cut;
          rest = rest.slice(cut).trim();
        }
        if (rest) {
          buf = rest;
          bufStart = base;
        }
        return;
      }
      if (buf && buf.length + seg.length > maxChars) flush();
      if (!buf) bufStart = segStart;
      buf += seg;
    });
    flush();
    return pieces;
  }
  function locatorOf(source, unit, piece) {
    var loc = { type: "offset", unitIndex: unit.index, charStart: piece.charStart, charEnd: piece.charEnd };
    if (unit.page != null) {
      loc.type = "page";
      loc.page = unit.page;
    } else if (unit.slide != null) {
      loc.type = "slide";
      loc.slide = unit.slide;
    } else if (unit.startSec != null) {
      loc.type = "time";
      var span = Math.max(1, unit.text.length);
      var dur = unit.endSec != null ? Math.max(0, unit.endSec - unit.startSec) : null;
      if (dur != null && (piece.charStart > 0 || piece.charEnd < unit.text.length)) {
        loc.startSec = Math.round((unit.startSec + dur * (piece.charStart / span)) * 10) / 10;
        loc.endSec = Math.round((unit.startSec + dur * (piece.charEnd / span)) * 10) / 10;
        loc.timeEstimated = true;
      } else {
        loc.startSec = unit.startSec;
        if (unit.endSec != null) loc.endSec = unit.endSec;
      }
    }
    return loc;
  }
  function chunkSource(input, opts) {
    opts = opts || {};
    var preNorm = input && Array.isArray(input.units) && input.id && input.units.every(function(u) {
      return isObj(u) && typeof u.index === "number" && typeof u.text === "string";
    });
    var source = preNorm ? input : normalizeSource(input, opts);
    var askedChars = typeof opts.maxChars === "number" ? opts.maxChars : typeof opts.maxChars === "string" && opts.maxChars.trim() !== "" ? Number(normalizeSearchText(opts.maxChars).trim()) : NaN;
    var maxChars = isFinite(askedChars) && askedChars > 0 ? Math.max(20, Math.min(8e3, Math.round(askedChars))) : 900;
    var chunks = [];
    (source.units || []).forEach(function(unit) {
      splitUnitText(unit.text, maxChars).forEach(function(piece) {
        var idx = chunks.length;
        chunks.push({
          id: source.id + "#c" + idx,
          sourceId: source.id,
          sourceTitle: source.title,
          index: idx,
          text: piece.text,
          locator: locatorOf(source, unit, piece)
        });
      });
    });
    return chunks;
  }
  function formatTime(sec) {
    var s = (typeof sec === "number" || typeof sec === "string" && sec.trim() !== "") && isFinite(Number(sec)) ? Math.max(0, Math.round(Number(sec))) : 0;
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    var mm = (h && m < 10 ? "0" : "") + m, ss = (r < 10 ? "0" : "") + r;
    return h ? h + ":" + mm + ":" + ss : m + ":" + ss;
  }
  function validPosInt(v) {
    var n = numOrNull(v);
    return n != null && Number.isInteger(n) && n > 0 ? n : null;
  }
  function cleanLocator(locator) {
    var loc = isObj(locator) ? clone(locator) : {};
    if (loc.page != null) {
      var pg = validPosInt(loc.page);
      if (pg) loc.page = pg;
      else delete loc.page;
    }
    if (loc.slide != null) {
      var sl = validPosInt(loc.slide);
      if (sl) loc.slide = sl;
      else delete loc.slide;
    }
    if (loc.startSec != null) {
      var ss = numOrNull(loc.startSec);
      if (ss != null && ss >= 0) loc.startSec = ss;
      else delete loc.startSec;
    }
    if (loc.endSec != null) {
      var es = numOrNull(loc.endSec);
      if (es != null && es >= 0) loc.endSec = es;
      else delete loc.endSec;
    }
    if (loc.startSec != null && loc.endSec != null && Number(loc.endSec) < Number(loc.startSec)) delete loc.endSec;
    if (loc.type === "page" && loc.page == null) loc.type = "offset";
    if (loc.type === "slide" && loc.slide == null) loc.type = "offset";
    return loc;
  }
  function formatLocator(locator, lang) {
    var loc = cleanLocator(locator);
    var ar = lang === "ar";
    if (loc.page != null) return ar ? "\u0635 " + loc.page : "p. " + loc.page;
    if (loc.slide != null) return ar ? "\u0634\u0631\u064A\u062D\u0629 " + loc.slide : "slide " + loc.slide;
    if (loc.startSec != null) {
      var t = formatTime(loc.startSec) + (loc.endSec != null ? "\u2013" + formatTime(loc.endSec) : "");
      return (ar ? "\u0639\u0646\u062F " : "at ") + t + (loc.timeEstimated ? ar ? " (\u062A\u0642\u0631\u064A\u0628\u064A)" : " (approx.)" : "");
    }
    if (trim(loc.section)) return ar ? "\u0642\u0633\u0645 " + trim(loc.section) : "section " + trim(loc.section);
    if (loc.chapter != null && trim(loc.chapter) !== "") return ar ? "\u0641\u0635\u0644 " + trim(loc.chapter) : "chapter " + trim(loc.chapter);
    if (loc.unitIndex != null) return ar ? "\u0645\u0648\u0636\u0639 " + (loc.unitIndex + 1) : "section " + (loc.unitIndex + 1);
    return ar ? "\u0645\u0648\u0636\u0639 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F" : "position unspecified";
  }
  function makeCitation(chunk, opts) {
    opts = opts || {};
    if (!isObj(chunk) || !trim(chunk.sourceId) || !isObj(chunk.locator)) return null;
    var lang = opts.lang || (/[\u0600-\u06FF]/.test(str(chunk.sourceTitle)) ? "ar" : "en");
    var title = stripPlaceholders(trim(chunk.sourceTitle || opts.title || chunk.sourceId));
    var loc = cleanLocator(chunk.locator);
    var citation = {
      id: "cit-" + hashId(chunk.sourceId + "|" + str(chunk.id) + "|" + JSON.stringify(loc)),
      sourceId: chunk.sourceId,
      chunkId: trim(chunk.id) || null,
      title,
      locator: loc,
      label: title + " \u2014 " + formatLocator(loc, lang),
      lang
    };
    citation.openTarget = openTarget(citation);
    return citation;
  }
  function openTarget(citation) {
    if (!isObj(citation) || !trim(citation.sourceId) || !isObj(citation.locator)) return null;
    return {
      type: "source",
      action: "open-source",
      sourceId: citation.sourceId,
      chunkId: citation.chunkId || null,
      locator: clone(citation.locator),
      executed: false
    };
  }
  function registryMaps(registry) {
    var sources = [], chunks = [];
    if (Array.isArray(registry)) chunks = registry;
    else if (isObj(registry)) {
      sources = arr(registry.sources);
      chunks = arr(registry.chunks);
      sources.forEach(function(s) {
        if (s && Array.isArray(s.chunks)) chunks = chunks.concat(s.chunks);
      });
    }
    var bySource = /* @__PURE__ */ Object.create(null), byChunk = /* @__PURE__ */ Object.create(null);
    sources.forEach(function(s) {
      if (s && s.id) bySource[s.id] = s;
    });
    chunks.forEach(function(c) {
      if (!c) return;
      if (c.id) byChunk[c.id] = c;
      if (c.sourceId && !bySource[c.sourceId]) bySource[c.sourceId] = { id: c.sourceId, title: c.sourceTitle || "" };
    });
    return { bySource, byChunk, hasChunks: chunks.length > 0 };
  }
  function locatorMatches(cited, real) {
    if (!isObj(cited) || !isObj(real)) return false;
    if (real.page != null) return numOrNull(cited.page) != null && numOrNull(cited.page) === numOrNull(real.page);
    if (real.slide != null) return numOrNull(cited.slide) != null && numOrNull(cited.slide) === numOrNull(real.slide);
    if (real.startSec != null) {
      var s = Number(cited.startSec);
      if (!Number.isFinite(s)) return false;
      var lo = real.startSec - 1, hi = (real.endSec != null ? real.endSec : real.startSec) + 1;
      return s >= lo && s <= hi;
    }
    return Number(cited.unitIndex) === Number(real.unitIndex);
  }
  function validateCitation(citation, registry) {
    var errors = [];
    if (!isObj(citation)) return { valid: false, errors: [issue("citation_not_object", "Citation must be an object.")] };
    if (hasPlaceholder(citation.label) || hasPlaceholder(citation.title)) {
      errors.push(issue("placeholder_citation", "Placeholder citation like [S1] is not a real citation."));
    }
    if (!trim(citation.sourceId)) errors.push(issue("missing_source_id", "Citation has no sourceId."));
    if (!isObj(citation.locator)) errors.push(issue("missing_locator", "Citation has no locator."));
    if (errors.length) return { valid: false, errors };
    var maps = registryMaps(registry);
    var source = maps.bySource[citation.sourceId];
    if (!source) {
      errors.push(issue("unknown_source", "Cited source is not in the registry (invented citation).", { sourceId: citation.sourceId }));
      return { valid: false, errors };
    }
    if (citation.chunkId) {
      var chunk = maps.byChunk[citation.chunkId];
      if (!chunk) {
        errors.push(issue("unknown_chunk", "Cited chunk is not in the registry (invented citation).", { chunkId: citation.chunkId }));
      } else {
        if (chunk.sourceId !== citation.sourceId) {
          errors.push(issue("chunk_source_mismatch", "Cited chunk belongs to a different source."));
        }
        if (!locatorMatches(citation.locator, chunk.locator)) {
          errors.push(issue("locator_mismatch", "Cited locator does not match the chunk locator (invented position)."));
        }
      }
    } else if (maps.hasChunks) {
      var landed = Object.keys(maps.byChunk).some(function(id) {
        var c = maps.byChunk[id];
        return c.sourceId === citation.sourceId && locatorMatches(citation.locator, c.locator);
      });
      if (!landed) errors.push(issue("locator_not_in_source", "Cited locator does not exist in the source (invented position)."));
    }
    return { valid: errors.length === 0, errors };
  }
  function snippetFor(text, queryTokens, maxLen) {
    var raw = str(text);
    var norm = normalizeSearchText(raw);
    var at = -1;
    queryTokens.forEach(function(t) {
      var i = norm.indexOf(t);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    });
    if (at < 0) at = 0;
    var start = Math.max(0, at - 60);
    var snip = raw.slice(start, start + (maxLen || 220)).trim();
    return (start > 0 ? "\u2026" : "") + snip + (start + snip.length < raw.length ? "\u2026" : "");
  }
  var chunkIndexCache = typeof WeakMap !== "undefined" ? /* @__PURE__ */ new WeakMap() : null;
  function chunkIndex(chunk) {
    var hit = chunkIndexCache && chunkIndexCache.get(chunk);
    if (hit && hit.text === chunk.text && hit.title === (chunk.sourceTitle || "")) return hit;
    var norm = normalizeSearchText(chunk.text);
    var freq = /* @__PURE__ */ Object.create(null);
    norm.split(/[^\p{L}\p{N}]+/u).filter(Boolean).forEach(function(t) {
      var s = stemCached(t);
      freq[s] = (freq[s] || 0) + 1;
    });
    var entry = {
      text: chunk.text,
      title: chunk.sourceTitle || "",
      norm,
      freq,
      titleTokens: chunk.sourceTitle ? tokenize(chunk.sourceTitle) : []
    };
    if (chunkIndexCache) chunkIndexCache.set(chunk, entry);
    return entry;
  }
  function searchChunks(chunks, query, opts) {
    opts = opts || {};
    var qTokens = tokenize(query);
    if (!qTokens.length || !Array.isArray(chunks)) return [];
    var qSet = /* @__PURE__ */ Object.create(null);
    qTokens.forEach(function(t) {
      qSet[t] = true;
    });
    var phrase = normalizeSearchText(trim(query));
    if (opts.limit != null && isFinite(Number(opts.limit)) && Number(opts.limit) <= 0) return [];
    var limit = Math.max(1, Math.min(100, Math.round(typeof opts.limit === "boolean" ? NaN : Number(opts.limit)) || 10));
    var results = [];
    chunks.forEach(function(chunk, i) {
      if (!isObj(chunk) || !trim(chunk.text)) return;
      var ix = chunkIndex(chunk);
      var norm = ix.norm;
      var anyStem = false;
      for (var qi = 0; qi < qTokens.length; qi++) {
        if (norm.indexOf(qTokens[qi]) >= 0) {
          anyStem = true;
          break;
        }
      }
      if (!anyStem) {
        for (var qj = 0; qj < qTokens.length && !anyStem; qj++) {
          var qt = qTokens[qj], forms = (BROKEN_FORMS[qt] || []).concat(/^[a-z]+$/.test(qt) ? [qt + "s", qt + "es", qt.replace(/y$/, "ies")] : []);
          for (var fi = 0; fi < forms.length; fi++) if (norm.indexOf(forms[fi]) >= 0) {
            anyStem = true;
            break;
          }
        }
      }
      if (!anyStem) return;
      var matched = [], seenTok = /* @__PURE__ */ Object.create(null);
      qTokens.forEach(function(t) {
        if (ix.freq[t] && !seenTok[t]) {
          seenTok[t] = true;
          matched.push(t);
        }
      });
      if (!matched.length) return;
      var score = 0;
      matched.forEach(function(t) {
        score += 2 + Math.min(3, ix.freq[t] - 1) * 0.5;
      });
      score += matched.length / qTokens.length * 4;
      if (phrase.length > 2 && norm.indexOf(phrase) >= 0) score += 5;
      if (ix.titleTokens.some(function(t) {
        return qSet[t];
      })) score += 1;
      results.push({
        chunk,
        score: Math.round(score * 100) / 100,
        matchedTerms: matched,
        _order: typeof chunk.index === "number" ? chunk.index : i
      });
    });
    results.sort(function(a, b) {
      return b.score - a.score || a._order - b._order;
    });
    return results.slice(0, limit).map(function(r) {
      var citation = makeCitation(r.chunk, opts);
      return {
        chunkId: r.chunk.id || null,
        sourceId: r.chunk.sourceId,
        score: r.score,
        matchedTerms: r.matchedTerms,
        snippet: snippetFor(r.chunk.text, qTokens),
        locator: clone(r.chunk.locator),
        label: citation ? citation.label : formatLocator(r.chunk.locator, opts.lang)
      };
    });
  }
  var PROPOSAL_KINDS = {
    card: "flashcard",
    flashcard: "flashcard",
    cards: "flashcard",
    question: "exam-question",
    "exam-question": "exam-question",
    exam: "exam-question",
    mcq: "exam-question",
    anatomy: "anatomy",
    structure: "anatomy"
  };
  function linkProposal(input) {
    input = isObj(input) ? input : {};
    var errors = [];
    var kind = own(PROPOSAL_KINDS, trim(input.kind || input.type).toLowerCase()) || "";
    if (!kind) errors.push(issue("unknown_proposal_kind", "Proposal kind must be card, question or anatomy."));
    var citation = isObj(input.citation) ? clone(input.citation) : isObj(input.chunk) ? makeCitation(input.chunk, input) : null;
    if (!citation) errors.push(issue("missing_citation", "Proposal needs a chunk or citation so it stays source-grounded."));
    else if (input.registry) {
      var v = validateCitation(citation, input.registry);
      if (!v.valid) errors = errors.concat(v.errors);
    }
    var payload = isObj(input.payload) ? clone(input.payload) : {};
    if (kind === "flashcard" && !trim(payload.front || payload.question)) {
      errors.push(issue("missing_card_front", "Flashcard proposal needs payload.front."));
    }
    if (kind === "exam-question" && !trim(payload.text || payload.question)) {
      errors.push(issue("missing_question_text", "Exam-question proposal needs payload.text."));
    }
    if (kind === "anatomy" && !trim(payload.structureId || payload.structure || payload.name)) {
      errors.push(issue("missing_structure", "Anatomy proposal needs payload.structureId."));
    }
    return {
      id: "prop-" + hashId(kind + "|" + JSON.stringify(citation) + "|" + JSON.stringify(payload)),
      kind: kind || trim(input.kind || input.type).toLowerCase(),
      status: "awaiting-approval",
      requiresApproval: true,
      autoExecute: false,
      executed: false,
      citation,
      payload,
      valid: errors.length === 0,
      errors
    };
  }
  var STUDIO_OUTPUT_KINDS = {
    report: "report",
    summary: "summary",
    flashcards: "flashcards",
    cards: "flashcards",
    questions: "questions",
    exam: "questions",
    mindmap: "mindmap",
    "mind-map": "mindmap",
    map: "mindmap",
    audio: "audio",
    "audio-summary": "audio",
    video: "video",
    "video-summary": "video",
    infographic: "infographic",
    info: "infographic",
    poster: "infographic"
  };
  var MEDIA_LIMITS = {
    audio: { maxItems: 12, maxChars: 9e3, maxDurationSec: 900, maxBytes: 25 * 1024 * 1024, memoryBudgetBytes: 32 * 1024 * 1024 },
    video: { maxItems: 8, maxChars: 5200, maxDurationSec: 480, maxBytes: 50 * 1024 * 1024, memoryBudgetBytes: 64 * 1024 * 1024, width: 640, height: 360, fps: 10 },
    infographic: { maxItems: 8, maxChars: 3600, maxBytes: 512 * 1024, memoryBudgetBytes: 4 * 1024 * 1024, width: 1080, maxHeight: 1920 }
  };
  function wrapSvgText(text, maxChars, maxLines) {
    var words = trim(text).split(/\s+/).filter(Boolean), lines = [], line = "";
    words.forEach(function(w) {
      if ((line + " " + w).trim().length > maxChars && line) {
        lines.push(line);
        line = w;
      } else line = (line + " " + w).trim();
    });
    if (line) lines.push(line);
    return lines.slice(0, maxLines || 4);
  }
  function infographicSvg(title, items, lang) {
    var width = MEDIA_LIMITS.infographic.width;
    var cardH = 178, height = Math.min(MEDIA_LIMITS.infographic.maxHeight, 190 + items.length * cardH + 70);
    var rtl = lang === "ar";
    var parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '" role="img">',
      '<rect width="100%" height="100%" fill="#f7f5ff"/>',
      '<text x="' + (rtl ? width - 56 : 56) + '" y="78" font-family="Arial, sans-serif" font-size="42" font-weight="700" fill="#241b4d" text-anchor="' + (rtl ? "end" : "start") + '">' + escapeXml(trim(title).slice(0, 90)) + "</text>",
      '<text x="' + (rtl ? width - 56 : 56) + '" y="122" font-family="Arial, sans-serif" font-size="24" fill="#5b5470" text-anchor="' + (rtl ? "end" : "start") + '">' + escapeXml(rtl ? "\u0645\u0633\u062A\u062E\u0631\u062C \u0645\u062D\u0644\u064A\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0645\u0639 \u0625\u062D\u0627\u0644\u0627\u062A" : "Extracted locally from source with citations") + "</text>"
    ];
    items.forEach(function(item, i) {
      var y = 160 + i * cardH;
      parts.push('<rect x="48" y="' + y + '" width="' + (width - 96) + '" height="' + (cardH - 22) + '" rx="24" fill="#ffffff" stroke="#ddd6fe"/>');
      parts.push('<circle cx="' + (rtl ? width - 96 : 96) + '" cy="' + (y + 48) + '" r="28" fill="#6d28d9"/><text x="' + (rtl ? width - 96 : 96) + '" y="' + (y + 57) + '" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">' + (i + 1) + "</text>");
      wrapSvgText(item.text || item.body || "", 58, 3).forEach(function(line, j) {
        parts.push('<text x="' + (rtl ? width - 150 : 150) + '" y="' + (y + 48 + j * 34) + '" font-family="Arial, sans-serif" font-size="27" fill="#241b4d" text-anchor="' + (rtl ? "end" : "start") + '">' + escapeXml(line) + "</text>");
      });
      parts.push('<text x="' + (rtl ? width - 150 : 150) + '" y="' + (y + cardH - 42) + '" font-family="Arial, sans-serif" font-size="21" fill="#6d28d9" text-anchor="' + (rtl ? "end" : "start") + '">' + escapeXml(trim(item.citation && item.citation.label).slice(0, 110)) + "</text>");
    });
    parts.push('<text x="56" y="' + (height - 28) + '" font-family="Arial, sans-serif" font-size="20" fill="#5b5470">APEX 27 \xB7 Zolai directed \xB7 local extractive \xB7 human medical review: no</text></svg>');
    return parts.join("");
  }
  function outputSentences(chunks, maxItems) {
    var seen = {}, out = [];
    (chunks || []).forEach(function(chunk) {
      if (!isObj(chunk) || !trim(chunk.text)) return;
      splitSentences(chunk.text).forEach(function(sent) {
        var t = stripPlaceholders(trim(sent));
        if (t.length < 25 || t.length > 420) return;
        var key = normalizeSearchText(t).slice(0, 80);
        if (seen[key]) return;
        seen[key] = true;
        out.push({ text: t, chunk });
      });
    });
    out.sort(function(a, b) {
      var score = function(x) {
        return (/\d/.test(x.text) ? 2 : 0) + (/[:：]/.test(x.text) ? 1 : 0) + (/(هو|هي|يعني|is|are|means|defined)/i.test(x.text) ? 1 : 0) + Math.min(2, x.text.length / 160);
      };
      return score(b) - score(a);
    });
    return out.slice(0, maxItems);
  }
  function keyTermOf(text) {
    var m = trim(text).match(/^([^:：\-–—]{2,60})[:：\-–—]\s*(.+)$/);
    if (m) return { term: trim(m[1]), rest: trim(m[2]) };
    var words = trim(text).split(/\s+/).filter(function(w) {
      return w.length > 3;
    });
    return { term: words.slice(0, 3).join(" "), rest: trim(text) };
  }
  function buildStudioOutput(input) {
    input = isObj(input) ? input : {};
    var kind = own(STUDIO_OUTPUT_KINDS, trim(input.kind || input.type).toLowerCase()) || "";
    var errors = [];
    if (!kind) errors.push(issue("unknown_output_kind", "Studio output kind must be report, summary, flashcards, questions, mindmap, audio, video or infographic."));
    var chunks = Array.isArray(input.chunks) ? input.chunks : input.source ? chunkSource(input.source, input) : [];
    chunks = chunks.filter(function(c) {
      return isObj(c) && trim(c.text) && trim(c.sourceId) && isObj(c.locator);
    });
    if (!chunks.length) errors.push(issue("no_source_chunks", "Studio output needs real source chunks with locators; nothing is invented."));
    var maxItems = Math.max(1, Math.min(40, Math.round(typeof input.maxItems === "boolean" ? NaN : Number(input.maxItems)) || 12));
    var lang = input.lang || "ar";
    var title = stripPlaceholders(trim(input.title || chunks[0] && chunks[0].sourceTitle || "Studio output"));
    var items = [];
    if (kind && chunks.length) {
      if (kind === "report") {
        chunks.slice(0, maxItems).forEach(function(chunk, i) {
          var sents2 = outputSentences([chunk], 4);
          if (!sents2.length) return;
          items.push({
            heading: (lang === "ar" ? "\u0642\u0633\u0645 " : "Section ") + (i + 1) + " \u2014 " + formatLocator(chunk.locator, lang),
            body: sents2.map(function(s) {
              return s.text;
            }).join(" "),
            citation: makeCitation(chunk, { lang })
          });
        });
      } else if (kind === "summary") {
        outputSentences(chunks, maxItems).forEach(function(s) {
          items.push({ text: s.text, citation: makeCitation(s.chunk, { lang }) });
        });
      } else if (kind === "flashcards") {
        outputSentences(chunks, maxItems).forEach(function(s) {
          var kt = keyTermOf(s.text);
          items.push({ front: kt.term, back: s.text, citation: makeCitation(s.chunk, { lang }) });
        });
      } else if (kind === "questions") {
        var sents = outputSentences(chunks, maxItems + 6);
        sents.slice(0, maxItems).forEach(function(s, i) {
          var kt = keyTermOf(s.text);
          var distractors = [];
          for (var j = 0; j < sents.length && distractors.length < 3; j++) {
            var other = keyTermOf(sents[(i + 1 + j) % sents.length].text).term;
            if (other && other !== kt.term && distractors.indexOf(other) < 0) distractors.push(other);
          }
          var options = [kt.term].concat(distractors);
          var pos = parseInt(hashId(s.text), 16) % options.length;
          options.splice(0, 1);
          options.splice(pos, 0, kt.term);
          items.push({
            text: (lang === "ar" ? "\u062D\u0633\u0628 \u0627\u0644\u0645\u0635\u062F\u0631\u060C \u0645\u0627 \u0627\u0644\u0645\u0635\u0637\u0644\u062D \u0627\u0644\u0630\u064A \u064A\u0646\u0637\u0628\u0642 \u0639\u0644\u064A\u0647: " : "According to the source, which term fits: ") + kt.rest.slice(0, 220),
            options,
            correct: pos,
            explanation: s.text,
            citation: makeCitation(s.chunk, { lang })
          });
        });
      } else if (kind === "mindmap") {
        chunks.slice(0, Math.min(8, maxItems)).forEach(function(chunk) {
          var sents2 = outputSentences([chunk], 3);
          if (!sents2.length) return;
          items.push({
            heading: formatLocator(chunk.locator, lang),
            children: sents2.map(function(s) {
              return keyTermOf(s.text).term;
            }),
            citation: makeCitation(chunk, { lang })
          });
        });
      } else if (kind === "audio" || kind === "video" || kind === "infographic") {
        var limit = MEDIA_LIMITS[kind];
        var mediaMax = Math.min(maxItems, limit.maxItems);
        var usedChars = 0;
        outputSentences(chunks, mediaMax * 2).forEach(function(s) {
          if (items.length >= mediaMax || usedChars + s.text.length > limit.maxChars) return;
          usedChars += s.text.length;
          var seconds = Math.max(4, Math.min(90, Math.ceil(s.text.length / 13)));
          items.push({
            heading: (kind === "audio" ? lang === "ar" ? "\u0645\u0642\u0637\u0639 \u0635\u0648\u062A\u064A " : "Audio segment " : kind === "video" ? lang === "ar" ? "\u0645\u0634\u0647\u062F " : "Scene " : lang === "ar" ? "\u0628\u0637\u0627\u0642\u0629 " : "Card ") + (items.length + 1),
            text: s.text,
            body: s.text,
            script: s.text,
            narration: s.text,
            durationSec: seconds,
            citation: makeCitation(s.chunk, { lang })
          });
        });
      }
    }
    if (kind && chunks.length && !items.length) {
      errors.push(issue("no_extractable_items", "No extractable items were found in the source chunks."));
    }
    var mediaPlan = null, svg = "";
    if (own(MEDIA_LIMITS, kind)) {
      var ml = MEDIA_LIMITS[kind];
      var totalChars = items.reduce(function(a, item) {
        return a + trim(item.text || item.body).length;
      }, 0);
      var duration = items.reduce(function(a, item) {
        return a + (Number(item.durationSec) || 0);
      }, 0);
      if (kind === "infographic") svg = infographicSvg(title, items, lang);
      mediaPlan = {
        renderer: kind === "audio" ? "local-speech-or-existing-tts-after-approval" : kind === "video" ? "local-canvas-mediarecorder-after-approval" : "local-svg-after-approval",
        requiresApprovalBeforeSave: true,
        requiresApprovalBeforeSend: true,
        externalSend: false,
        itemCount: items.length,
        totalChars,
        estimatedDurationSec: kind === "infographic" ? 0 : duration,
        estimatedBytes: kind === "infographic" ? svg.length : kind === "audio" ? Math.min(ml.maxBytes, duration * 16e3) : Math.min(ml.maxBytes, duration * 18e4),
        limits: clone(ml)
      };
    }
    var output = {
      id: "studio-" + hashId(kind + "|" + title + "|" + chunks.map(function(c) {
        return c.id;
      }).join(",")),
      kind: kind || trim(input.kind || input.type).toLowerCase(),
      title,
      lang,
      items,
      mediaPlan,
      svg: svg || void 0,
      status: "awaiting-approval",
      requiresApproval: true,
      autoExecute: false,
      executed: false,
      externalSend: false,
      attribution: { directedBy: "Zolai", producedBy: "local-extractive", humanMedicalReview: false, externalReview: false },
      valid: errors.length === 0,
      errors
    };
    if (input.registry) {
      var v = validateStudioOutput(output, input.registry);
      if (!v.valid) {
        output.valid = false;
        output.errors = output.errors.concat(v.errors);
      }
    }
    return output;
  }
  function validateStudioOutput(output, registry) {
    var errors = [];
    if (!isObj(output)) return { valid: false, errors: [issue("output_not_object", "Studio output must be an object.")] };
    if (!own(STUDIO_OUTPUT_KINDS, trim(output.kind).toLowerCase())) {
      errors.push(issue("unknown_output_kind", "Unknown studio output kind."));
    }
    if (output.externalSend !== false) errors.push(issue("external_send_not_allowed", "Studio outputs must never auto-send externally."));
    var items = arr(output.items);
    if (!items.length) errors.push(issue("no_items", "Studio output has no items."));
    if (items.length > 40) errors.push(issue("too_many_items", "Studio output exceeds the 40-item cap."));
    items.forEach(function(item, i) {
      if (!isObj(item)) {
        errors.push(issue("item_not_object", "Studio output item must be an object.", { index: i }));
        return;
      }
      var text = [item.text, item.body, item.front, item.back, item.heading].filter(Boolean).join(" ");
      if (hasPlaceholder(text)) errors.push(issue("placeholder_in_output", "Placeholder citation in studio output item.", { index: i }));
      if (!isObj(item.citation)) {
        errors.push(issue("item_without_citation", "Every studio output item must carry a source citation.", { index: i }));
      } else if (registry) {
        var v = validateCitation(item.citation, registry);
        if (!v.valid) errors = errors.concat(v.errors);
      }
      if (output.kind === "questions" && (!Array.isArray(item.options) || item.options.length < 2 || !item.options[item.correct])) {
        errors.push(issue("bad_question_options", "Question item needs at least two options and a valid correct index.", { index: i }));
      }
    });
    if (own(MEDIA_LIMITS, output.kind)) {
      var ml = MEDIA_LIMITS[output.kind], plan = output.mediaPlan;
      if (!isObj(plan)) errors.push(issue("missing_media_plan", "Media output needs a bounded local media plan."));
      else {
        if (plan.externalSend !== false || plan.requiresApprovalBeforeSave !== true || plan.requiresApprovalBeforeSend !== true) {
          errors.push(issue("media_approval_gate_missing", "Media output must require approval before save/send and never auto-send."));
        }
        if (items.length > ml.maxItems) errors.push(issue("media_too_many_items", "Media output exceeds its item cap."));
        if (Number(plan.totalChars) > ml.maxChars) errors.push(issue("media_text_too_large", "Media script exceeds its character cap."));
        if (Number(plan.estimatedDurationSec) > ml.maxDurationSec) errors.push(issue("media_duration_too_large", "Media output exceeds its duration cap."));
        if (Number(plan.estimatedBytes) > ml.maxBytes) errors.push(issue("media_bytes_too_large", "Media output exceeds its byte cap."));
      }
      if (output.kind === "infographic") {
        var svg = str(output.svg);
        if (!/^<svg[\s>]/.test(svg) || svg.length > ml.maxBytes) errors.push(issue("bad_infographic_svg", "Infographic SVG is missing or exceeds its byte cap."));
        if (/<\s*(script|foreignObject|iframe|object|embed|image|a)\b|\son\w+\s*=|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg)) {
          errors.push(issue("unsafe_infographic_svg", "Infographic SVG contains executable or external content."));
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }
  function approveStudioOutput(output, opts) {
    opts = opts || {};
    if (!isObj(output) || output.status !== "awaiting-approval") {
      return { valid: false, errors: [issue("not_awaiting_approval", "Only an awaiting-approval output can be approved.")] };
    }
    var approved = clone(output);
    approved.status = "approved";
    approved.approvedBy = trim(opts.approvedBy) || "Fariss in-app";
    approved.savePlan = approved.kind === "flashcards" ? "deck+cards" : approved.kind === "questions" ? "questions" : own(MEDIA_LIMITS, approved.kind) ? "media-note" : "note";
    return approved;
  }
  function rejectStudioOutput(output) {
    if (!isObj(output)) return { valid: false, errors: [issue("output_not_object", "Studio output must be an object.")] };
    var rejected = clone(output);
    rejected.status = "rejected";
    rejected.executed = false;
    return rejected;
  }
  var LEARNING_EVIDENCE_THRESHOLD = { minAttempts: 5, minDays: 2, minItems: 3 };
  function learningIdFor(input) {
    input = isObj(input) ? input : {};
    var anchor = [trim(input.sourceId || input.docId || input.documentId), trim(input.objectiveId || input.objective || input.topicId || input.id), trim(input.topicId || input.id || input.name)].join("|");
    return "learn-" + hashId(anchor || "unanchored");
  }
  function normalizeAttempts(topic, input) {
    var raw = arr(topic.evidence).concat(arr(topic.attempts));
    if (input && Array.isArray(input.evidence)) raw = raw.concat(input.evidence.filter(function(e) {
      return e && e.topicId === topic.id;
    }));
    if (input && Array.isArray(input.attempts)) raw = raw.concat(input.attempts.filter(function(e) {
      return e && (e.topicId === topic.id || e.learningId === topic.learningId);
    }));
    var seen = {};
    return raw.filter(isObj).map(function(e) {
      var ref = isObj(e.ref) ? e.ref : {};
      var ts = Number(e.ts || e.at || e.created || e.updated) || 0;
      var itemId = trim(e.itemId || e.cardId || e.questionId || ref.id || e.id);
      var ok = typeof e.ok === "boolean" ? e.ok : typeof e.correct === "boolean" ? e.correct : Number(e.rating) >= 3 ? true : Number(e.rating) === 1 || Number(e.rating) === 2 ? false : null;
      return {
        id: trim(e.id) || "attempt-" + hashId(topic.id + "|" + itemId + "|" + ts),
        itemId,
        kind: trim(e.kind || ref.type || "attempt"),
        ok,
        ts,
        day: ts ? new Date(ts).toISOString().slice(0, 10) : "",
        sourceId: trim(e.sourceId || ref.sourceId || topic.docId),
        page: e.page || ref.page || null,
        phase: trim(e.phase || e.stage),
        interventionId: trim(e.interventionId)
      };
    }).filter(function(e) {
      return e.ok !== null && e.ts > 0 && e.kind !== "read";
    }).sort(function(a, b) {
      return a.ts - b.ts;
    }).filter(function(e) {
      if (seen[e.id]) return false;
      seen[e.id] = 1;
      return true;
    }).slice(-500);
  }
  function evidenceSummary(attempts, mastery) {
    var days = {}, items = {}, correct = 0;
    attempts.forEach(function(a) {
      if (a.day) days[a.day] = 1;
      if (a.itemId) items[a.itemId] = 1;
      if (a.ok) correct++;
    });
    var n = attempts.length, dayCount = Object.keys(days).length, itemCount = Object.keys(items).length;
    var thresholdMet = n >= LEARNING_EVIDENCE_THRESHOLD.minAttempts && dayCount >= LEARNING_EVIDENCE_THRESHOLD.minDays && itemCount >= LEARNING_EVIDENCE_THRESHOLD.minItems;
    var confidence = n >= 12 && dayCount >= 4 && itemCount >= 6 ? "high" : thresholdMet ? "medium" : "low";
    return {
      attempts: n,
      correct,
      mistakes: n - correct,
      accuracy: n ? Math.round(1e3 * correct / n) / 1e3 : null,
      days: dayCount,
      distinctItems: itemCount,
      firstAt: n ? attempts[0].ts : null,
      lastAt: n ? attempts[n - 1].ts : null,
      threshold: clone(LEARNING_EVIDENCE_THRESHOLD),
      thresholdMet,
      confidence,
      sourceIds: Array.from(new Set(attempts.map(function(a) {
        return a.sourceId;
      }).filter(Boolean))).slice(0, 10),
      masteryAttempts: Math.max(0, Number(mastery && mastery.n) || 0)
    };
  }
  function classifyWeakness(attempts, summary, mastery, now) {
    if (!summary.thresholdMet) return {
      label: "insufficient-evidence",
      isWeak: false,
      cause: "unknown",
      reason: "Not enough attempts/days/items to label weakness honestly."
    };
    var recent = attempts.slice(-5), recentAcc = recent.filter(function(a) {
      return a.ok;
    }).length / Math.max(1, recent.length);
    var lastThreeWrong = attempts.length >= 3 && attempts.slice(-3).every(function(a) {
      return !a.ok;
    });
    var isWeak = summary.accuracy < 0.7 || recentAcc < 0.6 || lastThreeWrong || mastery.state === "needs_revision";
    if (!isWeak) return { label: "not-weak", isWeak: false, cause: "none", reason: "Evidence threshold met and recent retrieval is adequate." };
    var firstSuccess = attempts.findIndex(function(a) {
      return a.ok;
    });
    var successesBeforeRecent = attempts.slice(0, Math.max(0, attempts.length - 3)).filter(function(a) {
      return a.ok;
    }).length;
    var gapDays = attempts.length > 1 ? (attempts[attempts.length - 1].ts - attempts[attempts.length - 2].ts) / 864e5 : 0;
    var staleDays = summary.lastAt ? (now - summary.lastAt) / 864e5 : 0;
    var cause = "mixed";
    if (successesBeforeRecent >= 2 && (gapDays >= 7 || staleDays >= 7 || mastery.retention != null && mastery.retention < 0.6)) cause = "forgetting";
    else if (firstSuccess < 0 || successesBeforeRecent === 0 || summary.accuracy < 0.45) cause = "comprehension";
    return {
      label: "weak",
      isWeak: true,
      cause,
      recentAccuracy: Math.round(1e3 * recentAcc) / 1e3,
      reason: cause === "forgetting" ? "Previously correct, then failed after a gap/low retention." : cause === "comprehension" ? "Repeated failure without established prior success." : "Mixed evidence; repair concept then retest."
    };
  }
  function beforeAfterOutcome(attempts, interventionAt) {
    var split = Number(interventionAt) || 0;
    if (!split) {
      var marked = attempts.filter(function(a) {
        return a.phase === "retest" || a.phase === "after";
      });
      if (marked.length) split = marked[0].ts - 1;
    }
    if (!split) return { status: "awaiting-retest", before: null, after: null, delta: null, verdict: "insufficient" };
    function side(rows) {
      return rows.length ? {
        attempts: rows.length,
        accuracy: Math.round(1e3 * rows.filter(function(a) {
          return a.ok;
        }).length / rows.length) / 1e3,
        days: new Set(rows.map(function(a) {
          return a.day;
        })).size
      } : null;
    }
    var before = side(attempts.filter(function(a) {
      return a.ts <= split;
    }));
    var after = side(attempts.filter(function(a) {
      return a.ts > split;
    }));
    if (!before || !after || before.attempts < 3 || after.attempts < 3) return { status: "insufficient-retest-evidence", interventionAt: split, before, after, delta: null, verdict: "insufficient" };
    var delta = Math.round(1e3 * (after.accuracy - before.accuracy)) / 1e3;
    return {
      status: "measured",
      interventionAt: split,
      before,
      after,
      delta,
      verdict: delta >= 0.15 ? "improved" : delta <= -0.15 ? "regressed" : "no-clear-change"
    };
  }
  function buildLearningLoop(topic, links, tasks, now) {
    var learningId = topic.learningId || learningIdFor(topic);
    var attempts = normalizeAttempts(Object.assign({}, topic, { learningId }), topic._input);
    var summary = evidenceSummary(attempts, topic.mastery);
    var diagnosis = classifyWeakness(attempts, summary, topic.mastery, now);
    var relatedLinks = arr(links).filter(function(l) {
      return l.learningId === learningId || topic.docId && l.sourceId === topic.docId;
    });
    var planActions = arr(tasks).filter(isObj).filter(function(t) {
      return t.learningId === learningId || t.topicId === topic.id;
    }).slice(0, 20).map(function(t) {
      return { id: trim(t.id), title: trim(t.title), date: trim(t.date), done: !!t.done, action: trim(t.target || t.action) };
    });
    var interventionAt = topic.interventionAt || (planActions.find(function(t) {
      return t.done;
    }) || {}).completedAt || 0;
    var outcome = beforeAfterOutcome(attempts, interventionAt);
    var retestInDays = diagnosis.cause === "comprehension" ? 1 : diagnosis.cause === "forgetting" ? 3 : 2;
    var retest = diagnosis.isWeak ? {
      id: "retest-" + hashId(learningId + "|" + summary.lastAt + "|" + diagnosis.cause),
      learningId,
      topicId: topic.id,
      dueInDays: retestInDays,
      action: diagnosis.cause === "comprehension" ? "source-whiteboard-then-retest" : "retrieval-retest",
      requiresApproval: true,
      autoExecute: false,
      status: outcome.status === "measured" ? "completed" : "proposed"
    } : null;
    var estimate = summary.accuracy == null ? null : Math.max(0, Math.min(
      1,
      summary.accuracy * 0.7 + (outcome.delta == null ? 0 : outcome.delta * 0.3) + (topic.mastery.retention == null ? 0 : topic.mastery.retention * 0.3)
    ));
    return {
      learningId,
      topicId: topic.id,
      objective: topic.name,
      sourceId: topic.docId || summary.sourceIds[0] || null,
      sourceIds: summary.sourceIds,
      cardIds: relatedLinks.filter(function(l) {
        return l.kind === "card";
      }).map(function(l) {
        return l.recordId;
      }),
      questionIds: relatedLinks.filter(function(l) {
        return l.kind === "question";
      }).map(function(l) {
        return l.recordId;
      }),
      anatomyStructureIds: relatedLinks.filter(function(l) {
        return l.structureId;
      }).map(function(l) {
        return l.structureId;
      }),
      explainAction: diagnosis.cause === "comprehension" ? "explain-source-then-retrieve" : null,
      attempts,
      evidence: summary,
      diagnosis,
      planActions,
      retest,
      beforeAfter: outcome,
      updatedEstimate: estimate == null ? null : Math.round(1e3 * estimate) / 1e3,
      stage: outcome.status === "measured" ? "proved" : diagnosis.isWeak ? "repair-retest" : summary.thresholdMet ? "retain" : "gather-evidence"
    };
  }
  function analyzeLearning(input) {
    input = isObj(input) ? input : {};
    var now = Number(input.now) || Date.now();
    var topics = arr(input.topics).filter(isObj).slice(0, 500).map(function(t) {
      var m = isObj(t.mastery) ? t.mastery : {};
      return {
        id: trim(t.id || t.name),
        name: trim(t.name || t.title || t.id),
        subjectId: t.subjectId || null,
        subjectName: trim(t.subjectName),
        docId: t.docId || null,
        docs: arr(t.docs).slice(0, 20),
        cards: Math.max(0, Number(t.cards) || 0),
        questions: Math.max(0, Number(t.questions) || 0),
        notes: Math.max(0, Number(t.notes) || 0),
        evidence: arr(t.evidence).slice(0, 500),
        attempts: arr(t.attempts).slice(0, 500),
        objective: trim(t.objective || t.name),
        interventionAt: Number(t.interventionAt) || 0,
        learningId: trim(t.learningId) || learningIdFor(t),
        _input: input,
        mastery: {
          state: trim(m.state) || "not_studied",
          n: Math.max(0, Number(m.n) || 0),
          acc: Number.isFinite(Number(m.acc)) && m.acc != null ? Math.max(0, Math.min(1, Number(m.acc))) : null,
          retention: Number.isFinite(Number(m.retention)) && m.retention != null ? Math.max(0, Math.min(1, Number(m.retention))) : null,
          mistakes: Math.max(0, Number(m.mistakes) || 0),
          confidence: trim(m.confidence) || "low"
        }
      };
    }).filter(function(t) {
      return t.id && t.name;
    });
    var stateWeight = { needs_revision: 100, learning: 75, developing: 60, introduced: 45, not_studied: 35, proficient: 15, mastered: 0 };
    topics.forEach(function(t) {
      var m = t.mastery;
      t.weaknessScore = Math.round((stateWeight[m.state] != null ? stateWeight[m.state] : 40) + (m.acc == null ? 8 : (1 - m.acc) * 35) + (m.retention == null ? 4 : (1 - m.retention) * 20) + Math.min(10, m.mistakes));
    });
    var weak = [];
    var counts = {};
    topics.forEach(function(t) {
      counts[t.mastery.state] = (counts[t.mastery.state] || 0) + 1;
    });
    var evidenced = topics.filter(function(t) {
      return t.mastery.n >= 3;
    });
    var masteryPercent = topics.length ? Math.round(100 * topics.reduce(function(a, t) {
      var base = { mastered: 1, proficient: 0.82, developing: 0.62, learning: 0.38, introduced: 0.18, needs_revision: 0.3, not_studied: 0 }[t.mastery.state] || 0;
      return a + base * (t.mastery.retention == null ? 1 : Math.max(0.35, t.mastery.retention));
    }, 0) / topics.length) : 0;
    var links = [];
    function addLink(kind, rec, label) {
      if (!isObj(rec)) return;
      var citation = isObj(rec.citation) ? rec.citation : null;
      var sourceId = trim(rec.sourceDocId || rec.documentId || rec.docId || citation && citation.sourceId);
      var structureId = trim(rec.structureId || rec.anatomyStructureId || (isObj(rec.payload) ? rec.payload.structureId || rec.payload.structure : ""));
      if (!sourceId && !citation && !structureId) return;
      links.push({
        id: "link-" + hashId(kind + "|" + trim(rec.id || rec.key) + "|" + sourceId + "|" + structureId),
        kind,
        recordId: trim(rec.id || rec.key),
        label: trim(label || rec.title || rec.name || rec.text).slice(0, 160),
        sourceId: sourceId || null,
        citation: citation ? clone(citation) : null,
        structureId: structureId || null,
        learningId: trim(rec.learningId) || learningIdFor({ sourceId, topicId: rec.topicId || rec.id, objective: rec.objective }),
        status: trim(rec.status) || "linked"
      });
    }
    arr(input.cards).slice(0, 5e3).forEach(function(c) {
      addLink("card", c, isObj(c.fields) && (c.fields.front || c.fields.Front));
    });
    arr(input.questions).slice(0, 5e3).forEach(function(q) {
      addLink("question", q, q.text);
    });
    arr(input.proposals).slice(0, 1e3).forEach(function(p) {
      var v = isObj(p.value) ? p.value : p;
      addLink(trim(v.kind) === "anatomy" ? "anatomy" : trim(v.kind) || "proposal", Object.assign({}, v, { id: v.id || p.key }), v.payload && (v.payload.front || v.payload.text || v.payload.structureId));
    });
    arr(input.links).slice(0, 5e3).forEach(function(l) {
      addLink(trim(l.kind) || "link", l, l.label);
    });
    var seenLinks = {};
    links = links.filter(function(l) {
      if (seenLinks[l.id]) return false;
      seenLinks[l.id] = 1;
      return true;
    }).slice(0, 1e3);
    topics.forEach(function(t) {
      t.learningLoop = buildLearningLoop(t, links, arr(input.tasks), now);
      delete t._input;
    });
    weak = topics.filter(function(t) {
      return t.learningLoop.diagnosis.isWeak;
    }).sort(function(a, b) {
      return b.weaknessScore - a.weaknessScore || a.name.localeCompare(b.name);
    }).slice(0, 12);
    var start = input.startDate && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ? /* @__PURE__ */ new Date(input.startDate + "T12:00:00") : new Date(now);
    var dailyMinutes = Math.max(20, Math.min(240, Math.round(Number(input.dailyMinutes) || 90)));
    var candidates = topics.slice().sort(function(a, b) {
      return Number(b.learningLoop.diagnosis.isWeak) - Number(a.learningLoop.diagnosis.isWeak) || b.weaknessScore - a.weaknessScore || a.name.localeCompare(b.name);
    }).filter(function(t) {
      return t.mastery.state !== "mastered";
    });
    var weeklyPlan = [];
    for (var d = 0; d < 7; d++) {
      var date = new Date(start.getTime() + d * 864e5);
      var ymd = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
      var sessions = [];
      var slots = candidates.length ? Math.min(3, Math.max(1, Math.floor(dailyMinutes / 30))) : 0;
      for (var j = 0; j < slots; j++) {
        var topic = candidates[(d * slots + j) % candidates.length];
        if (sessions.some(function(x) {
          return x.topicId === topic.id;
        })) continue;
        sessions.push({
          id: "analytics-" + ymd + "-" + hashId(topic.id),
          topicId: topic.id,
          title: topic.name,
          date: ymd,
          minutes: 0,
          priority: topic.mastery.state === "needs_revision" ? "high" : "med",
          subjectId: topic.subjectId,
          documentId: topic.docId || topic.docs[0] || null,
          reason: topic.mastery.state,
          weaknessScore: topic.weaknessScore,
          learningId: topic.learningId,
          loopStage: topic.learningLoop.stage,
          diagnosis: topic.learningLoop.diagnosis,
          evidence: topic.learningLoop.evidence,
          retest: topic.learningLoop.retest,
          action: topic.learningLoop.retest ? topic.learningLoop.retest.action : topic.cards ? "review-cards" : topic.questions ? "answer-questions" : "read-source-then-retrieve"
        });
      }
      sessions.forEach(function(x) {
        x.minutes = Math.round(dailyMinutes / Math.max(1, sessions.length));
      });
      weeklyPlan.push({ date: ymd, minutes: sessions.reduce(function(a, x) {
        return a + x.minutes;
      }, 0), sessions });
    }
    return {
      generatedAt: new Date(now).toISOString(),
      localOnly: true,
      externalTracking: false,
      requiresApprovalBeforePlanSave: true,
      totals: {
        topics: topics.length,
        evidencedTopics: evidenced.length,
        coveragePercent: topics.length ? Math.round(100 * evidenced.length / topics.length) : 0,
        masteryPercent,
        cards: topics.reduce(function(a, t) {
          return a + t.cards;
        }, 0),
        questions: topics.reduce(function(a, t) {
          return a + t.questions;
        }, 0),
        links: links.length
      },
      masteryCounts: counts,
      weakTopics: weak,
      topics,
      learningLoops: topics.map(function(t) {
        return t.learningLoop;
      }),
      evidenceThreshold: clone(LEARNING_EVIDENCE_THRESHOLD),
      weeklyPlan,
      sourceLinks: links,
      linkCounts: {
        cards: links.filter(function(l) {
          return l.kind === "card" || l.kind === "flashcard";
        }).length,
        questions: links.filter(function(l) {
          return l.kind === "question" || l.kind === "exam-question";
        }).length,
        anatomy: links.filter(function(l) {
          return l.kind === "anatomy" || l.structureId;
        }).length
      },
      limits: [
        "Mastery is an estimate from local retrieval evidence, not a guarantee.",
        "Topics without retrieval evidence are not counted as mastered.",
        "No analytics data leaves the device from this function."
      ]
    };
  }
  var OPEN_EXPORT_STORES = ["subjects", "semesters", "folders", "documents", "tasks", "decks", "cards", "reviews", "exams", "questions", "attempts", "notes", "lectures", "topics", "evidence", "whiteboards", "wbdocs", "stats"];
  var OPEN_EXPORT_LIMITS = { maxRecords: 2e4, maxBytes: 25 * 1024 * 1024, maxLinks: 5e3 };
  var SECRET_KEY_RE = /(api[_-]?key|fariss_ai_key|gemini[_-]?key|private[_-]?key|token$|secret(?:[_-]|$)|password|passwd)/i;
  var SECRET_VAL_RE = /AIza[0-9A-Za-z_-]{20,}|AQ\.[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|hf_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
  function stripOpenSecrets(value) {
    if (typeof value === "string") return value.replace(SECRET_VAL_RE, "[redacted]");
    if (Array.isArray(value)) return value.map(stripOpenSecrets);
    if (isObj(value)) {
      var out = {};
      Object.keys(value).forEach(function(k) {
        if (SECRET_KEY_RE.test(k) || k === "blob" || k === "arrayBuffer" || k === "__proto__" || k === "constructor" || k === "prototype") return;
        out[k] = stripOpenSecrets(value[k]);
      });
      return out;
    }
    return value;
  }
  function recordKey(store, rec) {
    return trim(rec && (store === "stats" || store === "prefs" ? rec.key : rec.id));
  }
  function stableStringify(value) {
    if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
    if (isObj(value)) return "{" + Object.keys(value).sort().map(function(k) {
      return JSON.stringify(k) + ":" + stableStringify(value[k]);
    }).join(",") + "}";
    return JSON.stringify(value);
  }
  function stableRecordText(rec) {
    var clean = stripOpenSecrets(clone(rec || {}));
    delete clean.updated;
    delete clean.created;
    return stableStringify(clean);
  }
  function deriveOpenLinks(stores) {
    var links = [];
    function push(kind, rec, label) {
      var citation = isObj(rec.citation) ? rec.citation : null;
      var sourceId = trim(rec.sourceDocId || rec.documentId || rec.docId || citation && citation.sourceId);
      var structureId = trim(rec.structureId || rec.anatomyStructureId || (isObj(rec.payload) ? rec.payload.structureId || rec.payload.structure : ""));
      if (!sourceId && !citation && !structureId) return;
      links.push({
        id: "link-" + hashId(kind + "|" + trim(rec.id || rec.key) + "|" + sourceId + "|" + structureId),
        kind,
        recordId: trim(rec.id || rec.key),
        label: trim(label).slice(0, 160),
        sourceId: sourceId || null,
        citation: citation ? clone(citation) : null,
        structureId: structureId || null
      });
    }
    arr(stores.cards).forEach(function(c) {
      push("card", c, isObj(c.fields) && c.fields.front);
    });
    arr(stores.questions).forEach(function(q) {
      push("question", q, q.text);
    });
    arr(stores.notes).forEach(function(n) {
      push("note", n, n.title);
    });
    arr(stores.stats).forEach(function(row) {
      var v = isObj(row.value) ? row.value : {};
      if (String(row.key).indexOf("studio-output:") === 0) {
        arr(v.items).forEach(function(item, i) {
          push("studio-" + trim(v.kind), { id: trim(v.id) + ":" + i, citation: item.citation }, item.heading || item.text);
        });
      } else if (v.kind) push(trim(v.kind), Object.assign({}, v, { id: v.id || row.key }), v.payload && (v.payload.front || v.payload.text || v.payload.structureId));
    });
    var seen = {};
    return links.filter(function(l) {
      if (seen[l.id]) return false;
      seen[l.id] = 1;
      return true;
    }).slice(0, OPEN_EXPORT_LIMITS.maxLinks);
  }
  var BINARY_FIELDS = ["blobId", "coverBlobId", "audioBlobId", "videoBlobId", "imageBlobId", "fileBlobId"];
  function deriveBinaryManifest(src) {
    var out = [], seen = {};
    Object.keys(isObj(src) ? src : {}).sort().forEach(function(store) {
      arr(src[store]).filter(isObj).forEach(function(rec) {
        BINARY_FIELDS.forEach(function(field) {
          var blobId = trim(rec[field]);
          if (!blobId) return;
          var key = store + "|" + trim(rec.id || rec.key) + "|" + field + "|" + blobId;
          if (seen[key]) return;
          seen[key] = 1;
          out.push({
            store,
            recordId: trim(rec.id || rec.key),
            field,
            blobId,
            included: false,
            missingOnImport: true,
            warning: "Attachment binary is not included in open JSON; use full .fubackup to restore it."
          });
        });
      });
    });
    return out.slice(0, 5e3);
  }
  function buildOpenExport(input) {
    input = isObj(input) ? input : {};
    var src = isObj(input.stores) ? input.stores : {};
    var stores = {}, counts = {}, total = 0, warnings = [];
    OPEN_EXPORT_STORES.forEach(function(name) {
      var rows = arr(src[name]).filter(isObj);
      if (name === "stats") rows = rows.filter(function(r) {
        return /^(studio-output:|source-link-proposal:|benchmark:|open-import-rollback:)/.test(String(r.key || ""));
      });
      rows = rows.map(function(r) {
        return stripOpenSecrets(clone(r));
      }).filter(function(r) {
        return recordKey(name, r);
      }).sort(function(a, b) {
        return recordKey(name, a).localeCompare(recordKey(name, b));
      });
      if (rows.length) {
        stores[name] = rows;
        counts[name] = rows.length;
        total += rows.length;
      }
    });
    if (arr(stores.documents).some(function(d) {
      return d.blobId || d.coverBlobId;
    })) {
      warnings.push("Binary document/recordings blobs are not included in open JSON export; metadata, citations and blobId references are preserved. Use full .fubackup for binaries.");
    }
    var links = deriveOpenLinks(stores);
    var binaries = deriveBinaryManifest(src);
    var pkg = {
      format: "apex-open-export",
      version: 1,
      app: "APEX 27",
      appVersion: trim(input.appVersion) || "unknown",
      exportedAt: input.exportedAt || (/* @__PURE__ */ new Date()).toISOString(),
      secretFree: true,
      externalSend: false,
      stores,
      links,
      binaries,
      warnings,
      manifest: {
        counts,
        totalRecords: total,
        linkCount: links.length,
        citationCount: links.filter(function(l) {
          return l.citation;
        }).length,
        binaryCount: binaries.length,
        missingBinaryCount: binaries.length,
        fingerprint: ""
      }
    };
    pkg.manifest.fingerprint = "open-" + hashId(JSON.stringify({ stores, links, binaries }));
    var bytes = JSON.stringify(pkg).length;
    pkg.manifest.bytes = bytes;
    pkg.valid = total <= OPEN_EXPORT_LIMITS.maxRecords && bytes <= OPEN_EXPORT_LIMITS.maxBytes;
    pkg.errors = pkg.valid ? [] : [issue("open_export_too_large", "Open export exceeds record or byte limits.")];
    return pkg;
  }
  function validateOpenExport(pkg) {
    var errors = [];
    if (!isObj(pkg)) return { valid: false, errors: [issue("open_export_not_object", "Open export must be an object.")] };
    if (pkg.format !== "apex-open-export") errors.push(issue("open_export_format", "Unknown open export format."));
    if (Number(pkg.version) !== 1) errors.push(issue("open_export_version", "Unsupported open export version."));
    if (!isObj(pkg.stores)) errors.push(issue("open_export_stores", "Open export stores are missing."));
    var total = 0, seen = {};
    Object.keys(pkg.stores || {}).forEach(function(name) {
      if (OPEN_EXPORT_STORES.indexOf(name) < 0) {
        errors.push(issue("open_export_store_not_allowed", "Store is not allowed in open export: " + name));
        return;
      }
      if (!Array.isArray(pkg.stores[name])) {
        errors.push(issue("open_export_store_not_array", "Store must be an array: " + name));
        return;
      }
      pkg.stores[name].forEach(function(rec) {
        total++;
        var key = recordKey(name, rec);
        if (!key) errors.push(issue("open_export_record_without_key", "Record without id/key in " + name));
        var seenKey = name + ":" + key;
        if (seen[seenKey]) errors.push(issue("open_export_duplicate_record", "Duplicate record " + seenKey));
        seen[seenKey] = 1;
        if (JSON.stringify(rec).match(SECRET_VAL_RE)) errors.push(issue("open_export_secret_value", "Secret-shaped value found in " + seenKey));
      });
    });
    if (total > OPEN_EXPORT_LIMITS.maxRecords) errors.push(issue("open_export_too_many_records", "Open export exceeds record cap."));
    if (JSON.stringify(pkg).length > OPEN_EXPORT_LIMITS.maxBytes) errors.push(issue("open_export_too_large", "Open export exceeds byte cap."));
    arr(pkg.links).forEach(function(l, i) {
      if (l.citation && hasPlaceholder(JSON.stringify(l.citation))) errors.push(issue("open_export_placeholder_citation", "Placeholder citation in link " + i));
    });
    if (arr(pkg.links).length > OPEN_EXPORT_LIMITS.maxLinks) errors.push(issue("open_export_too_many_links", "Open export exceeds link cap."));
    arr(pkg.links).forEach(function(l, i) {
      if (l.citation && l.sourceId && l.citation.sourceId && trim(l.citation.sourceId) !== trim(l.sourceId)) {
        errors.push(issue("open_export_citation_source_mismatch", "Citation source does not match link source at link " + i));
      }
    });
    Object.keys(pkg.stores || {}).forEach(function(name) {
      arr(pkg.stores[name]).forEach(function(rec) {
        var cited = isObj(rec.citation) ? trim(rec.citation.sourceId) : "";
        var owned = trim(rec.sourceDocId || rec.documentId || rec.docId);
        if (cited && owned && cited !== owned) errors.push(issue("open_export_record_citation_mismatch", "Record citation source mismatch in " + name + ":" + recordKey(name, rec)));
      });
    });
    arr(pkg.binaries).forEach(function(b, i) {
      if (!isObj(b) || !trim(b.blobId) || b.included !== false || b.missingOnImport !== true) {
        errors.push(issue("open_export_binary_manifest_bad", "Binary manifest entry must declare excluded/missing attachment at " + i));
      }
    });
    (function scan(value, depth) {
      if (depth > 14) {
        errors.push(issue("open_export_too_deep", "Open export nesting exceeds safe depth."));
        return;
      }
      if (Array.isArray(value)) {
        value.slice(0, 2e4).forEach(function(v) {
          scan(v, depth + 1);
        });
        return;
      }
      if (isObj(value)) Object.keys(value).forEach(function(k) {
        if (k === "__proto__" || k === "constructor" || k === "prototype") errors.push(issue("open_export_dangerous_key", "Dangerous key rejected: " + k));
        scan(value[k], depth + 1);
      });
    })(pkg, 0);
    return { valid: errors.length === 0, errors, totalRecords: total };
  }
  function previewOpenImport(pkg, existing) {
    var validation = validateOpenExport(pkg);
    existing = isObj(existing) ? existing : {};
    var summary = {
      valid: validation.valid,
      errors: validation.errors,
      fingerprint: pkg && pkg.manifest && pkg.manifest.fingerprint || "",
      totalRecords: validation.totalRecords || 0,
      newRecords: 0,
      updates: 0,
      unchanged: 0,
      linkCount: arr(pkg && pkg.links).length,
      citationCount: arr(pkg && pkg.links).filter(function(l) {
        return l.citation;
      }).length,
      warnings: arr(pkg && pkg.warnings).concat(arr(pkg && pkg.binaries).length ? ["Missing attachments: " + arr(pkg.binaries).length + " binary file(s) are listed in the manifest but not included; metadata/citations will import, binaries need full .fubackup."] : []),
      missingBinaries: arr(pkg && pkg.binaries),
      missingBinaryCount: arr(pkg && pkg.binaries).length,
      requiresApproval: true,
      externalSend: false,
      byStore: {}
    };
    Object.keys(pkg && pkg.stores || {}).forEach(function(name) {
      var current = {};
      arr(existing[name]).forEach(function(r) {
        current[recordKey(name, r)] = r;
      });
      var row = { total: 0, newRecords: 0, updates: 0, unchanged: 0 };
      arr(pkg.stores[name]).forEach(function(rec) {
        row.total++;
        var old = current[recordKey(name, rec)];
        if (!old) row.newRecords++;
        else if (stableRecordText(old) === stableRecordText(rec)) row.unchanged++;
        else row.updates++;
      });
      summary.byStore[name] = row;
      summary.newRecords += row.newRecords;
      summary.updates += row.updates;
      summary.unchanged += row.unchanged;
    });
    summary.idempotentNoop = summary.valid && summary.newRecords === 0 && summary.updates === 0;
    return summary;
  }
  function planOpenImport(pkg, existing) {
    var preview = previewOpenImport(pkg, existing);
    if (!preview.valid) return { valid: false, preview, entries: [], rollbackEntries: [], errors: preview.errors };
    existing = isObj(existing) ? existing : {};
    var entries = [], rollbackEntries = [];
    Object.keys(pkg.stores || {}).sort().forEach(function(name) {
      var current = {};
      arr(existing[name]).forEach(function(r) {
        current[recordKey(name, r)] = r;
      });
      arr(pkg.stores[name]).slice().sort(function(a, b) {
        return recordKey(name, a).localeCompare(recordKey(name, b));
      }).forEach(function(rec) {
        var key = recordKey(name, rec), old = current[key];
        if (old && stableRecordText(old) === stableRecordText(rec)) return;
        entries.push({ store: name, record: stripOpenSecrets(clone(rec)) });
        rollbackEntries.push(old ? { store: name, record: clone(old) } : { store: name, deleteKey: key });
      });
    });
    return {
      valid: true,
      preview,
      entries,
      rollbackEntries,
      fingerprint: preview.fingerprint,
      requiresApproval: true,
      externalSend: false,
      idempotentNoop: entries.length === 0
    };
  }
  var BENCHMARK_CRITERIA = [
    { id: "citation-accuracy", labelAr: "\u062F\u0642\u0629 \u0627\u0644\u0625\u062D\u0627\u0644\u0627\u062A", labelEn: "Citation accuracy", weight: 25 },
    { id: "grounding", labelAr: "\u0627\u0644\u0627\u0644\u062A\u0632\u0627\u0645 \u0628\u0627\u0644\u0645\u0635\u062F\u0631 \u0628\u0644\u0627 \u0627\u062E\u062A\u0644\u0627\u0642", labelEn: "Source grounding, no fabrication", weight: 20 },
    { id: "coverage", labelAr: "\u062A\u063A\u0637\u064A\u0629 \u0627\u0644\u0645\u062D\u062A\u0648\u0649", labelEn: "Content coverage", weight: 15 },
    { id: "study-value", labelAr: "\u0627\u0644\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629 \u0648\u0627\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639", labelEn: "Study and retrieval value", weight: 15 },
    { id: "arabic-clarity", labelAr: "\u0648\u0636\u0648\u062D \u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u0648\u0627\u0644\u0645\u0635\u0637\u0644\u062D", labelEn: "Arabic clarity and terminology", weight: 10 },
    { id: "speed-offline", labelAr: "\u0627\u0644\u0633\u0631\u0639\u0629 \u0648\u0627\u0644\u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0648\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A", labelEn: "Speed, offline and data use", weight: 10 },
    { id: "export", labelAr: "\u062C\u0648\u062F\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645", labelEn: "Export quality and reuse", weight: 5 }
  ];
  var BENCHMARK_TASKS = [
    { id: "qa-cited", labelAr: "\u0623\u0633\u0626\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0645\u0639 \u0625\u062D\u0627\u0644\u0629 \u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629 \u062F\u0642\u064A\u0642\u0629", labelEn: "Source Q&A with exact page/slide citations", minSamples: 20 },
    { id: "summary", labelAr: "\u0645\u0644\u062E\u0635 \u0641\u0635\u0644 \u0648\u0627\u062D\u062F", labelEn: "One-chapter summary", minSamples: 5 },
    { id: "flashcards", labelAr: "\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631", labelEn: "Retrieval flashcards from source", minSamples: 20 },
    { id: "questions", labelAr: "\u0623\u0633\u0626\u0644\u0629 \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u0639 \u0625\u062C\u0627\u0628\u0627\u062A \u0645\u0641\u0633\u0631\u0629", labelEn: "Exam questions with explained answers", minSamples: 20 },
    { id: "mindmap", labelAr: "\u062E\u0631\u064A\u0637\u0629 \u0630\u0647\u0646\u064A\u0629 \u0647\u064A\u0643\u0644\u064A\u0629", labelEn: "Structural mind map", minSamples: 5 },
    { id: "ppt", labelAr: "\u0639\u0631\u0636 \u062A\u0642\u062F\u064A\u0645\u064A \u0645\u062A\u062D\u0631\u0643 \u0628\u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u0625\u062D\u0627\u0644\u0627\u062A", labelEn: "Animated presentation with images and citations", minSamples: 3 },
    { id: "audio", labelAr: "\u0645\u0644\u062E\u0635 \u0635\u0648\u062A\u064A/\u0645\u062D\u0627\u0636\u0631\u0629 \u0635\u0648\u062A\u064A\u0629", labelEn: "Audio summary / audio lecture", minSamples: 3 },
    { id: "conflict", labelAr: "\u0643\u0634\u0641 \u062A\u0639\u0627\u0631\u0636 \u0628\u064A\u0646 \u0645\u0635\u062F\u0631\u064A\u0646 \u062F\u0648\u0646 \u062D\u0633\u0645 \u0635\u0627\u0645\u062A", labelEn: "Source-conflict detection without silent resolution", minSamples: 5 }
  ];
  function createBenchmarkRun(opts) {
    opts = opts || {};
    var seed = trim(opts.seed) || "apex-blind-1";
    var apexIsA = parseInt(hashId(seed), 16) % 2 === 0;
    return {
      id: "bench-" + hashId(seed + "|" + arr(opts.sourceIds).join(",")),
      seed,
      sourceIds: arr(opts.sourceIds).map(function(x) {
        return trim(x);
      }).filter(Boolean),
      criteria: clone(BENCHMARK_CRITERIA),
      tasks: clone(BENCHMARK_TASKS),
      blindLabels: apexIsA ? { A: "APEX", B: "NotebookLM" } : { A: "NotebookLM", B: "APEX" },
      scores: { A: {}, B: {} },
      samples: { A: {}, B: {} },
      status: "prepared",
      externalUpload: false,
      superiorityClaim: false
    };
  }
  function recordBenchmarkScore(run, label, taskId, criterionScores, samples) {
    if (label !== "A" && label !== "B") return { valid: false, errors: [issue("unknown_blind_label", "Blind label must be A or B.")] };
    if (!isObj(run)) return { valid: false, errors: [issue("benchmark_run_not_object", "Benchmark run must be an object.")] };
    var next = clone(run);
    if (!isObj(next.scores)) next.scores = {};
    if (!isObj(next.samples)) next.samples = {};
    ["A", "B"].forEach(function(l) {
      if (!isObj(next.scores[l])) next.scores[l] = {};
      if (!isObj(next.samples[l])) next.samples[l] = {};
    });
    if (!BENCHMARK_TASKS.some(function(t) {
      return t.id === taskId;
    })) {
      return { valid: false, errors: [issue("unknown_benchmark_task", "Unknown benchmark task.")] };
    }
    next.scores[label][taskId] = {};
    BENCHMARK_CRITERIA.forEach(function(c) {
      var v = Number(criterionScores && criterionScores[c.id]);
      if (Number.isFinite(v)) next.scores[label][taskId][c.id] = Math.max(0, Math.min(10, v));
    });
    next.samples[label][taskId] = Math.max(0, Math.round(Number(samples)) || 0);
    next.status = "scoring";
    return next;
  }
  function scoreBenchmark(run) {
    run = isObj(run) ? run : {};
    var scores = isObj(run.scores) ? run.scores : {};
    var samples = isObj(run.samples) ? run.samples : {};
    var blindLabels = isObj(run.blindLabels) ? run.blindLabels : {};
    var totals = { A: 0, B: 0 }, complete = { A: true, B: true }, enough = { A: true, B: true };
    ["A", "B"].forEach(function(label) {
      var taskScores = [];
      var labelScores = isObj(scores[label]) ? scores[label] : {};
      var labelSamples = isObj(samples[label]) ? samples[label] : {};
      BENCHMARK_TASKS.forEach(function(task) {
        var s = labelScores[task.id];
        if (!isObj(s) || BENCHMARK_CRITERIA.some(function(c) {
          return !Number.isFinite(s[c.id]);
        })) {
          complete[label] = false;
          enough[label] = false;
          return;
        }
        if ((labelSamples[task.id] || 0) < task.minSamples) enough[label] = false;
        var weighted = 0;
        BENCHMARK_CRITERIA.forEach(function(c) {
          weighted += s[c.id] * c.weight / 100;
        });
        taskScores.push(weighted);
      });
      totals[label] = taskScores.length ? Math.round(taskScores.reduce(function(a, b) {
        return a + b;
      }, 0) / taskScores.length * 100) / 100 : 0;
    });
    var bothComplete = complete.A && complete.B, bothEnough = enough.A && enough.B;
    var margin = Math.round(Math.abs(totals.A - totals.B) * 100) / 100;
    var winnerLabel = totals.A === totals.B ? null : totals.A > totals.B ? "A" : "B";
    var claimAllowed = bothComplete && bothEnough && margin >= 0.5;
    return {
      totals,
      complete,
      enoughSamples: enough,
      margin,
      winner: claimAllowed ? blindLabels[winnerLabel] || winnerLabel : null,
      superiorityClaim: claimAllowed,
      verdict: claimAllowed ? (blindLabels[winnerLabel] || winnerLabel) + " ahead by " + margin + "/10 in this blind run" : "Inconclusive: no superiority claim without complete blind scoring, minimum samples and a >=0.5 margin."
    };
  }
  function benchmarkPacket(run) {
    run = isObj(run) ? run : {};
    var lines = [
      "# Blind benchmark packet \u2014 APEX vs NotebookLM",
      "",
      "Run: " + (run.id || "unassigned") + " \xB7 Sources (ids only, nothing uploaded): " + ((Array.isArray(run.sourceIds) ? run.sourceIds.join(", ") : "") || "to be filled by Fariss"),
      "Blind labels are sealed in the run record; scorers see only A and B.",
      "",
      "## Tasks"
    ];
    BENCHMARK_TASKS.forEach(function(t) {
      lines.push("- " + t.id + ": " + t.labelEn + " (min samples " + t.minSamples + ")");
    });
    lines.push("", "## Criteria (0-10 each)");
    BENCHMARK_CRITERIA.forEach(function(c) {
      lines.push("- " + c.id + " (" + c.weight + "%): " + c.labelEn);
    });
    lines.push(
      "",
      "Rules: same sources and prompts for both systems; scorers blind to identity;",
      "fabricated citation scores 0 on citation-accuracy and grounding for that sample;",
      "no superiority claim without complete scoring, minimum samples and margin >= 0.5/10."
    );
    return lines.join("\n");
  }
  var TEMPLATE_MODES = {
    A: { id: "A", labelEn: "Medical Cinematic Dark", labelAr: "\u0633\u064A\u0646\u0645\u0627\u0626\u064A \u0637\u0628\u064A \u062F\u0627\u0643\u0646", layout: "bullets", transition: "fade", maxBullets: 5, animation: "sequential-fade", theme: "studioA" },
    B: { id: "B", labelEn: "Clean Clinical Light", labelAr: "\u0633\u0631\u064A\u0631\u064A \u0641\u0627\u062A\u062D \u0646\u0638\u064A\u0641", layout: "bullets", transition: "push", maxBullets: 3, animation: "sequential-fade", theme: "studioB" },
    C: { id: "C", labelEn: "Anatomy Atlas Editorial", labelAr: "\u0623\u0637\u0644\u0633 \u062A\u0634\u0631\u064A\u062D \u062A\u062D\u0631\u064A\u0631\u064A", layout: "bullets", transition: "wipe", maxBullets: 4, animation: "sequential-fade", theme: "studioC" },
    D: { id: "D", labelEn: "Interactive Presentation", labelAr: "\u0639\u0631\u0636 \u062A\u0641\u0627\u0639\u0644\u064A", layout: "bullets", transition: "cover", maxBullets: 4, animation: "sequential-fade", theme: "studioD" },
    E: { id: "E", labelEn: "Fused Night Theatre", labelAr: "\u0645\u0633\u0631\u062D \u0644\u064A\u0644\u064A \u0645\u062F\u0645\u0648\u062C", layout: "bullets", transition: "fade", maxBullets: 3, animation: "sequential-fade", theme: "studioE", fused: true },
    F: { id: "F", labelEn: "Source Scene (no template)", labelAr: "\u0645\u0634\u0647\u062F \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 (\u0628\u0644\u0627 \u0642\u0627\u0644\u0628)", layout: "bullets", transition: "fade", maxBullets: 3, animation: "sequential-fade", theme: "studioE", fused: true, sourceScene: true, isDefault: true }
  };
  var DEFAULT_TEMPLATE_MODE = "F";
  function normalizeTemplateMode(mode) {
    var m = trim(mode).toUpperCase();
    return TEMPLATE_MODES[m] ? m : DEFAULT_TEMPLATE_MODE;
  }
  var PRIMITIVE_RE = /(primitive|schematic|pillow|hand[- ]?drawn|sketch|doodle|clip[- ]?art|رسم بدائي|تخطيطي)/i;
  var AI_IMAGE_RE = /(ai[- ]?generated|generated by ai|dall[- ]?e|midjourney|stable diffusion|imagen|gemini image|مولّد بالذكاء|مولد بالذكاء)/i;
  function isAnatomyImage(img) {
    if (!isObj(img)) return false;
    var kind = trim(img.kind || img.type || img.category).toLowerCase();
    return img.anatomy === true || kind === "anatomy" || kind === "organ" || kind === "structure";
  }
  function validateAnatomyImage(img) {
    var errors = [];
    if (!isObj(img)) return { valid: false, errors: [issue("image_not_object", "Image must be an object.")] };
    var provider = trim(img.provider || img.source || img.origin);
    var attribution = trim(img.attribution || img.credit);
    var haystack = [provider, attribution, trim(img.alt), trim(img.kind), trim(img.generator)].join(" ");
    if (img.aiGenerated === true || AI_IMAGE_RE.test(haystack)) {
      errors.push(issue("ai_anatomy_rejected", "AI-generated anatomy imagery is not allowed; use BodyParts3D."));
    }
    if (img.primitive === true || PRIMITIVE_RE.test(haystack)) {
      errors.push(issue("primitive_anatomy_rejected", "Primitive/schematic organ drawings are not allowed; use BodyParts3D."));
    }
    if (!/bodyparts3d|bp3d/i.test(provider)) {
      errors.push(issue("anatomy_provider_not_bodyparts3d", "Anatomy images must come from BodyParts3D.", { provider: provider || null }));
    }
    if (!attribution) {
      errors.push(issue("missing_attribution", "BodyParts3D imagery requires attribution."));
    } else if (!/bodyparts3d|bp3d/i.test(attribution)) {
      errors.push(issue("attribution_must_name_bodyparts3d", "Attribution must name BodyParts3D."));
    }
    if (!trim(img.src || img.url || img.data || img.path || img.structureId || img.assetId)) {
      errors.push(issue("missing_image_ref", "Anatomy image needs src/url/data, a BodyParts3D structureId, or a prepared assetId."));
    }
    if (img.assetId || img.width || img.height || img.cropPct != null) {
      if (Math.max(Number(img.width) || 0, Number(img.height) || 0) < 1600) {
        errors.push(issue("anatomy_image_too_small", "Prepared BodyParts3D PPT imagery must be at least 1600px on its long edge."));
      }
      if (!(Number(img.cropPct) >= 55)) {
        errors.push(issue("anatomy_crop_too_wide", "Prepared BodyParts3D PPT imagery must use a close crop (subject >=55%)."));
      }
      var byteCount = Number(img.bytes) || 0;
      if (!byteCount && img.data != null) {
        var d = img.data;
        if (typeof d === "string") byteCount = Math.floor(d.replace(/^data:[^,]*,/, "").length * 3 / 4);
        else if (typeof d.byteLength === "number") byteCount = d.byteLength;
        else if (typeof d.size === "number") byteCount = d.size;
      }
      if (byteCount > 7e5) {
        errors.push(issue("anatomy_image_too_heavy", "Prepared BodyParts3D PPT imagery must stay under 700 KB per lazy fetch."));
      }
    }
    return { valid: errors.length === 0, errors };
  }
  var ANATOMY_ATTRIBUTION = "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0";
  var ANATOMY_ASSETS = {};
  ["A", "B", "C", "D", "E", "F"].forEach(function(mode) {
    const fileMode = mode === "E" || mode === "F" ? "A" : mode;
    ANATOMY_ASSETS["rotator-cuff-" + mode + "-hero"] = {
      id: "rotator-cuff-" + mode + "-hero",
      kind: "anatomy",
      provider: "BodyParts3D",
      attribution: ANATOMY_ATTRIBUTION,
      templateMode: mode,
      view: "hero",
      path: "anatomy/ppt-assets/" + fileMode + "-hero-bodyparts3d.png",
      width: 1600,
      height: 1400,
      cropPct: 100,
      mime: "image/png",
      structureIds: ["FJ1506", "FJ1500", "FJ1508"],
      alt: "BodyParts3D rotator cuff, posterior-lateral view: supraspinatus, infraspinatus and teres minor highlighted with faded deltoid context"
    };
    ANATOMY_ASSETS["rotator-cuff-" + mode + "-diagram"] = {
      id: "rotator-cuff-" + mode + "-diagram",
      kind: "anatomy",
      provider: "BodyParts3D",
      attribution: ANATOMY_ATTRIBUTION,
      templateMode: mode,
      view: "diagram",
      path: "anatomy/ppt-assets/" + fileMode + "-diagram-bodyparts3d.png",
      width: 1600,
      height: 1160,
      cropPct: 100,
      mime: "image/png",
      structureIds: ["FJ1504", "FJ1506"],
      alt: "BodyParts3D rotator cuff, anterior-lateral view: subscapularis highlighted with faded deltoid context"
    };
  });
  var ANATOMY_SUBJECTS = {
    "rotator-cuff": {
      id: "rotator-cuff",
      labelAr: "\u0627\u0644\u0643\u0641\u0629 \u0627\u0644\u0645\u062F\u0648\u0631\u0629",
      labelEn: "Rotator cuff",
      sourceModels: ["anatomy/muscles-arm.glb", "anatomy/skeleton-upper.glb"],
      themed: true,
      structures: [{ id: "FJ1506", label: "Supraspinatus" }, { id: "FJ1500", label: "Infraspinatus" }, { id: "FJ1508", label: "Teres minor" }, { id: "FJ1504", label: "Subscapularis" }]
    },
    heart: {
      id: "heart",
      labelAr: "\u0627\u0644\u0642\u0644\u0628",
      labelEn: "Heart",
      sourceModels: ["anatomy/cardio-heart.glb"],
      structures: [{ id: "FJ2422", label: "cavity of ventricle" }, { id: "FJ2420", label: "anterior leaflet of mitral valve" }],
      views: { hero: { width: 1600, height: 1400, bytes: 166324 }, diagram: { width: 1600, height: 1160, bytes: 127252 } }
    },
    skull: {
      id: "skull",
      labelAr: "\u0627\u0644\u062C\u0645\u062C\u0645\u0629",
      labelEn: "Skull",
      sourceModels: ["anatomy/skeleton-skull.glb"],
      structures: [{ id: "FJ1254", label: "lower first secondary molar tooth" }],
      views: { hero: { width: 1600, height: 1400, bytes: 196137 }, diagram: { width: 1600, height: 1160, bytes: 165735 } }
    },
    spine: {
      id: "spine",
      labelAr: "\u0627\u0644\u0639\u0645\u0648\u062F \u0627\u0644\u0641\u0642\u0631\u064A",
      labelEn: "Vertebral column",
      sourceModels: ["anatomy/skeleton-spine.glb"],
      structures: [{ id: "FJ3158", label: "first thoracic vertebra" }, { id: "FJ3157", label: "first lumbar vertebra" }],
      views: { hero: { width: 1160, height: 1600, bytes: 124416 }, diagram: { width: 1100, height: 1600, bytes: 137022 } }
    },
    thorax: {
      id: "thorax",
      labelAr: "\u0627\u0644\u0642\u0641\u0635 \u0627\u0644\u0635\u062F\u0631\u064A",
      labelEn: "Thoracic cage",
      sourceModels: ["anatomy/skeleton-thorax.glb"],
      structures: [{ id: "FJ3178", label: "body of sternum" }, { id: "FJ3228", label: "first rib" }],
      views: { hero: { width: 1600, height: 1400, bytes: 237160 }, diagram: { width: 1600, height: 1160, bytes: 189340 } }
    },
    respiratory: {
      id: "respiratory",
      labelAr: "\u0627\u0644\u0634\u062C\u0631\u0629 \u0627\u0644\u0642\u0635\u0628\u064A\u0629 \u0648\u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632",
      labelEn: "Bronchial tree and diaphragm",
      sourceModels: ["anatomy/respiratory.glb"],
      structures: [{ id: "FJ2440", label: "cricoid cartilage" }, { id: "FJ2443", label: "anterior segmental bronchial tree" }],
      views: { hero: { width: 1160, height: 1600, bytes: 175981 }, diagram: { width: 1100, height: 1600, bytes: 158505 } }
    },
    digestive: {
      id: "digestive",
      labelAr: "\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0647\u0636\u0645\u064A\u0629",
      labelEn: "Digestive tract",
      sourceModels: ["anatomy/digestive.glb"],
      structures: [{ id: "FJ1252", label: "gingiva of upper jaw" }],
      views: { hero: { width: 1160, height: 1600, bytes: 105579 }, diagram: { width: 1100, height: 1600, bytes: 99613 } }
    }
  };
  Object.keys(ANATOMY_SUBJECTS).forEach(function(sid) {
    var s = ANATOMY_SUBJECTS[sid];
    if (s.themed) return;
    ["hero", "diagram"].forEach(function(view) {
      var v = s.views[view];
      ANATOMY_ASSETS[sid + "-" + view] = {
        id: sid + "-" + view,
        kind: "anatomy",
        provider: "BodyParts3D",
        attribution: ANATOMY_ATTRIBUTION,
        subject: sid,
        view,
        path: "anatomy/ppt-assets/" + sid + "-" + view + ".png",
        width: v.width,
        height: v.height,
        bytes: v.bytes,
        cropPct: 92,
        mime: "image/png",
        structureIds: s.structures.map(function(x) {
          return x.id;
        }),
        alt: "BodyParts3D " + s.labelEn + " (" + view + " view), real 3D render with close framing"
      };
    });
  });
  function anatomyCatalog() {
    return Object.keys(ANATOMY_SUBJECTS).map(function(sid) {
      var s = ANATOMY_SUBJECTS[sid];
      return {
        id: s.id,
        labelAr: s.labelAr,
        labelEn: s.labelEn,
        sourceModels: s.sourceModels.slice(),
        views: ["hero", "diagram"],
        structures: clone(s.structures)
      };
    });
  }
  var ANATOMY_ALIASES = {
    "\u0627\u0644\u0643\u0641\u0629 \u0627\u0644\u0645\u062F\u0648\u0631\u0629": "rotator-cuff",
    "\u0627\u0644\u0643\u0641\u0647 \u0627\u0644\u0645\u062F\u0648\u0631\u0647": "rotator-cuff",
    "rotator cuff": "rotator-cuff",
    "shoulder": "rotator-cuff",
    "\u0627\u0644\u0643\u062A\u0641": "rotator-cuff",
    "\u0627\u0644\u0642\u0644\u0628": "heart",
    "\u0642\u0644\u0628": "heart",
    "\u0627\u0644\u062C\u0645\u062C\u0645\u0629": "skull",
    "\u062C\u0645\u062C\u0645\u0629": "skull",
    "\u0627\u0644\u062C\u0645\u062C\u0645\u0647": "skull",
    "\u0627\u0644\u0639\u0645\u0648\u062F \u0627\u0644\u0641\u0642\u0631\u064A": "spine",
    "\u0627\u0644\u0639\u0645\u0648\u062F \u0627\u0644\u0641\u0642\u0631\u0649": "spine",
    "vertebral column": "spine",
    "\u0627\u0644\u0638\u0647\u0631": "spine",
    "\u0627\u0644\u0642\u0641\u0635 \u0627\u0644\u0635\u062F\u0631\u064A": "thorax",
    "\u0627\u0644\u0642\u0641\u0635 \u0627\u0644\u0635\u062F\u0631\u0649": "thorax",
    "thoracic cage": "thorax",
    "\u0627\u0644\u0635\u062F\u0631": "thorax",
    "chest": "thorax",
    "\u0627\u0644\u0634\u062C\u0631\u0629 \u0627\u0644\u0642\u0635\u0628\u064A\u0629 \u0648\u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632": "respiratory",
    "\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u062A\u0646\u0641\u0633\u064A": "respiratory",
    "\u0627\u0644\u062A\u0646\u0641\u0633\u064A": "respiratory",
    "\u0627\u0644\u0631\u0626\u062A\u064A\u0646": "respiratory",
    "lungs": "respiratory",
    "diaphragm": "respiratory",
    "\u0627\u0644\u062D\u062C\u0627\u0628 \u0627\u0644\u062D\u0627\u062C\u0632": "respiratory",
    "\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0647\u0636\u0645\u064A\u0629": "digestive",
    "\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0647\u0636\u0645\u064A": "digestive",
    "\u0627\u0644\u0647\u0636\u0645\u064A": "digestive",
    "gut": "digestive"
  };
  function normalizeAnatomySubject(subject) {
    var sid = trim(subject).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(ANATOMY_SUBJECTS, sid)) return sid;
    if (Object.prototype.hasOwnProperty.call(ANATOMY_ALIASES, sid)) return ANATOMY_ALIASES[sid];
    var folded = normalizeSearchText(sid).replace(/\s+/g, " ");
    var aliasKeys = Object.keys(ANATOMY_ALIASES);
    for (var i = 0; i < aliasKeys.length; i++) {
      if (normalizeSearchText(aliasKeys[i]).replace(/\s+/g, " ") === folded) return ANATOMY_ALIASES[aliasKeys[i]];
    }
    var hit = null;
    Object.keys(ANATOMY_SUBJECTS).forEach(function(k) {
      var s = ANATOMY_SUBJECTS[k];
      if (folded === normalizeSearchText(s.labelAr).replace(/\s+/g, " ") || folded === normalizeSearchText(s.labelEn).replace(/\s+/g, " ")) hit = k;
    });
    return hit;
  }
  function anatomyAsset(templateMode, view, subject) {
    var mode = normalizeTemplateMode(templateMode);
    var v = trim(view).toLowerCase() === "diagram" ? "diagram" : "hero";
    if (subject != null && trim(subject) && !normalizeAnatomySubject(subject)) return null;
    var sid = normalizeAnatomySubject(subject) || "rotator-cuff";
    var asset = sid === "rotator-cuff" ? ANATOMY_ASSETS["rotator-cuff-" + mode + "-" + v] : ANATOMY_ASSETS[sid + "-" + v];
    return Object.assign({}, asset, { assetId: asset.id, subject: sid });
  }
  function anatomySlide(templateMode, opts) {
    opts = opts || {};
    var unknown = opts.subject != null && trim(opts.subject) && !normalizeAnatomySubject(opts.subject);
    var sid = normalizeAnatomySubject(opts.subject) || "rotator-cuff";
    var subj = ANATOMY_SUBJECTS[sid];
    var asset = unknown ? null : anatomyAsset(templateMode, opts.view, sid);
    return {
      kind: "anatomy",
      layout: "image",
      title: opts.title || (unknown ? "Anatomy" : subj.labelEn + " | BodyParts3D"),
      // EN-names decision 2026-12-21
      claim: opts.claim || "",
      bullets: arr(opts.bullets),
      images: asset ? [asset] : [],
      warnings: unknown ? [issue("unknown_anatomy_subject", 'No BodyParts3D asset for subject "' + trim(opts.subject) + '"; slide left without an anatomy image rather than showing the wrong organ.')] : [],
      citations: arr(opts.citations).length ? arr(opts.citations) : asset ? [{
        sourceId: "bodyparts3d",
        title: "BodyParts3D \xA9 DBCLS",
        locator: { type: "section", section: sid + " \xB7 " + (asset.view || "hero") + " \xB7 " + arr(asset.structureIds).join(", ") }
      }] : [],
      pg: arr(opts.pg),
      notes: opts.notes || "\u0635\u0648\u0631\u0629 \u062A\u0634\u0631\u064A\u062D \u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646 BodyParts3D. \u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0641\u064A \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0637\u0628\u0642\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629\u061B \u062F\u0627\u062E\u0644 \u0639\u0627\u0631\u0636 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u062A\u0638\u0647\u0631 \u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0628\u0639\u062F \u0627\u0644\u0644\u0645\u0633 \u0641\u0642\u0637. \u062A\u062D\u062A\u0627\u062C \u0645\u0631\u0627\u062C\u0639\u0629 \u0637\u0628\u064A\u0629 \u0628\u0634\u0631\u064A\u0629 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A.",
      links: { anatomy: unknown ? [] : clone(subj.structures) }
    };
  }
  var SCENE_STOP = {};
  "the and for with from that this are was were has have had not but all can its into than then them they their there these those which while about between through during each other more most such only also when where what how why who whom been being will would should could may might must shall per via etc \u0641\u064A \u0645\u0646 \u0625\u0644\u0649 \u0639\u0644\u0649 \u0639\u0646 \u0623\u0646 \u0625\u0646 \u0645\u0627 \u0644\u0627 \u0644\u0645 \u0644\u0646 \u0647\u0648 \u0647\u064A \u0643\u0627\u0646 \u0643\u0627\u0646\u062A \u064A\u0643\u0648\u0646 \u062A\u0643\u0648\u0646 \u0647\u0630\u0627 \u0647\u0630\u0647 \u0630\u0644\u0643 \u062A\u0644\u0643 \u0627\u0644\u062A\u064A \u0627\u0644\u0630\u064A \u0645\u0639 \u0628\u0639\u062F \u0642\u0628\u0644 \u0639\u0646\u062F \u0644\u062F\u0649 \u0628\u064A\u0646 \u063A\u064A\u0631 \u0643\u0644 \u0623\u064A \u0623\u064A\u0636\u0627 \u0643\u0645\u0627 \u0644\u0643\u0646 \u0628\u0644 \u0623\u0648 \u062B\u0645 \u062D\u062A\u0649 \u0625\u0630\u0627 \u0644\u0648 \u0643\u064A \u0644\u0645\u0627 \u0645\u0645\u0627 \u0641\u064A\u0647 \u0641\u064A\u0647\u0627 \u0645\u0646\u0647 \u0645\u0646\u0647\u0627 \u0639\u0644\u064A\u0647 \u0639\u0644\u064A\u0647\u0627 \u0628\u0647 \u0628\u0647\u0627 \u0644\u0647 \u0644\u0647\u0627 \u064A\u062A\u0645 \u062A\u0645 \u0642\u062F \u0644\u0642\u062F \u0630\u0627\u062A \u0646\u0641\u0633 \u0646\u062D\u0648 \u0636\u0645\u0646 \u062E\u0644\u0627\u0644 \u0623\u0645\u0627\u0645 \u062E\u0644\u0641 \u0641\u0648\u0642 \u062A\u062D\u062A \u0644\u062F\u0649".split(/\s+/).forEach(function(w) {
    SCENE_STOP[w] = 1;
  });
  var SCENE_RELATIONS = [
    ["fracture", /(fracture|broken bone|كسر|كسور|انكسار)/i],
    ["pair", /(bilateral|pair|paired|both sides|زوج|ثنائي|الجانبين|مزدوج)/i],
    ["flow", /(origin|insertion|منشأ|منشا|مرتكز|ارتكاز|يمتد|يسير)/i],
    ["branch", /(nerve|branch|plexus|عصب|أعصاب|اعصاب|فرع|فروع|ضفيرة|تفرع)/i],
    ["vessel", /(artery|arterial|vein|venous|شريان|شرايين|وريد|أوردة|اوردة|دم)/i],
    ["joint", /(joint|articulation|acetabulum|مفصل|مفاصل|تمفصل|حق)/i],
    ["action", /(flexion|extension|abduction|adduction|rotation|muscle|عضلة|عضلات|ثني|بسط|تبعيد|تقريب|دوران|انقباض)/i],
    ["deep", /(superficial|deep|layer|طبقة|طبقات|سطحي|عميق|غائر)/i],
    ["canal", /(foramen|canal|opening|ثقب|ثقوب|قناة|فتحة|ممر)/i],
    ["ligament", /(ligament|رباط|أربطة|اربطة)/i],
    ["direction", /(medial|lateral|anterior|posterior|superior|inferior|إنسي|انسي|وحشي|أمامي|امامي|خلفي|علوي|سفلي|يمين|يسار)/i]
  ];
  var SCENE_HUES = [210, 16, 42, 174, 199, 355, 28, 262, 140, 320];
  function sceneSlideText(slide, deckTitle) {
    var parts = [];
    function push(v) {
      if (v == null) return;
      if (typeof v === "string") {
        parts.push(v);
        return;
      }
      if (Array.isArray(v)) {
        v.forEach(push);
        return;
      }
      if (typeof v === "object") {
        ["title", "subtitle", "en", "ar", "label", "text", "term", "def", "big", "claim"].forEach(function(k) {
          push(v[k]);
        });
      }
    }
    if (typeof slide === "string") parts.push(slide);
    else if (slide && typeof slide === "object") {
      ["scene", "title", "subtitle", "big", "claim", "explanation", "bullets", "items", "steps", "terms", "left", "right", "headers", "rows"];
    }
    if (!parts.join(" ").trim() && deckTitle) parts.push(String(deckTitle));
    return parts.join(" \n ");
  }
  function extractSlideFeatures(slide, deckTitle) {
    var text = sceneSlideText(slide, deckTitle);
    var norm = text.toLowerCase().replace(/[ً-ٰٟ]/g, "").replace(/ـ/g, "").replace(/[إأآ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A");
    var words = norm.match(/[a-z][a-z-]{2,}|[؀-ۿ]{3,}/g) || [];
    var freq = {};
    words.forEach(function(w) {
      if (!SCENE_STOP[w]) freq[w] = (freq[w] || 0) + 1;
    });
    var concepts = Object.keys(freq).sort(function(a, b) {
      return freq[b] - freq[a] || (a < b ? -1 : 1);
    }).slice(0, 8);
    var numbers = (text.match(/\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?%?/g) || []).slice(0, 8);
    var relations = [];
    SCENE_RELATIONS.forEach(function(r) {
      var m = text.match(new RegExp(r[1].source, "gi"));
      if (m) relations.push({ id: r[0], hits: m.length });
    });
    relations.sort(function(a, b) {
      return b.hits - a.hits;
    });
    var items = slide && Array.isArray(slide.items) ? slide.items.length : slide && Array.isArray(slide.bullets) ? slide.bullets.length : slide && Array.isArray(slide.steps) ? slide.steps.length : 0;
    return { text, concepts, numbers, relations, items, chars: text.length };
  }
  function sceneSeed(features) {
    var canon = features.concepts.slice().sort().join("|") + "#" + features.numbers.join(",") + "#" + features.relations.map(function(r) {
      return r.id + ":" + r.hits;
    }).join("|") + "#" + features.items;
    var seed = 2166136261;
    for (var i = 0; i < canon.length; i++) {
      seed ^= canon.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    return seed >>> 0;
  }
  function hslHex(h, s, l) {
    h = (h % 360 + 360) % 360;
    s /= 100;
    l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) {
      r = c;
      g = x;
    } else if (h < 120) {
      r = x;
      g = c;
    } else if (h < 180) {
      g = c;
      b = x;
    } else if (h < 240) {
      g = x;
      b = c;
    } else if (h < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }
    return [r, g, b].map(function(v) {
      return Math.round((v + m) * 255).toString(16).padStart(2, "0");
    }).join("").toUpperCase();
  }
  function sceneOnColor(bg) {
    return contrastRatio("FFFFFF", bg) >= contrastRatio("0B1120", bg) ? "FFFFFF" : "0B1120";
  }
  function sceneEnsureContrast(fg, bg, target) {
    target = target || 4.5;
    fg = String(fg || "").replace(/^#/, "").toUpperCase();
    if (contrastRatio(fg, bg) >= target) return fg;
    var rgb = parseHexColor(fg);
    if (!rgb) return sceneOnColor(bg);
    var r = rgb[0], g = rgb[1], b = rgb[2];
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    var l = (mx + mn) / 2, h = 0, sat = 0;
    if (d) {
      sat = (l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)) * 100;
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (mx === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    var dir = contrastRatio("FFFFFF", bg) > contrastRatio("000000", bg) ? 1 : -1;
    for (var ll = l * 100; ll >= 0 && ll <= 100; ll += dir * 2) {
      var cand = hslHex(h, sat, Math.max(0, Math.min(100, ll)));
      if (contrastRatio(cand, bg) >= target) return cand;
    }
    return sceneOnColor(bg);
  }
  function sourceScene(slide, deckTitle) {
    var f = extractSlideFeatures(slide, deckTitle);
    var seed0 = sceneSeed(f), seed = seed0;
    var rnd = function() {
      seed = Math.imul(seed ^ seed >>> 15, 2246822519);
      seed ^= seed >>> 13;
      return (seed >>> 0) % 1e5 / 1e5;
    };
    var motif = f.relations.length ? f.relations[0].id : "constellation";
    var motif2 = f.relations.length > 1 ? f.relations[1].id : f.numbers.length ? "numbers" : "constellation";
    var hue = motif === "vessel" ? 355 : motif === "branch" ? 46 : SCENE_HUES[seed0 % SCENE_HUES.length] + Math.floor(rnd() * 24) - 12;
    var hue2 = hue + 130 + Math.floor(rnd() * 60);
    var pal = {
      primary: hslHex(hue, 84, 52),
      accent: hslHex(hue2, 90, 56),
      // v5.333 strong fixed colours, never washed out
      deep: hslHex(hue, 58, 13),
      deep2: hslHex(hue + 18, 55, 21),
      soft: hslHex(hue, 42, 27),
      line: hslHex(hue, 35, 38),
      sub: hslHex(hue2, 80, 80)
    };
    pal.onPrimary = sceneOnColor(pal.primary);
    pal.onAccent = sceneOnColor(pal.accent);
    pal.primaryText = sceneEnsureContrast(pal.primary, pal.deep2, 4.5);
    pal.accentText = sceneEnsureContrast(pal.accent, pal.deep2, 4.5);
    pal.mutedText = sceneEnsureContrast(pal.sub, pal.deep, 4.5);
    pal.headText = sceneEnsureContrast("FFFFFF", pal.deep2, 7);
    pal.bodyText = sceneEnsureContrast("F1F5FF", pal.deep2, 7);
    pal.bodyTextSoft = sceneEnsureContrast("F1F5FF", pal.soft, 7);
    var side = motif === "direction" ? /(lateral|وحشي|يمين)/i.test(f.text) ? 1 : 0 : rnd() > 0.5 ? 1 : 0;
    var cx = side ? 1180 : 420, cy = 300 + rnd() * 300;
    var P = "#" + pal.primary, A = "#" + pal.accent;
    var art = "";
    function path(d, stroke, w, op) {
      return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-opacity="' + op + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    }
    function motifArt(id, ox, oy, scale, op) {
      var s = "", i, j;
      if (id === "fracture") {
        var branches = 3 + Math.min(5, f.numbers.length + f.relations[0].hits);
        for (i = 0; i < branches; i++) {
          var ang = i / branches * Math.PI * 2 + rnd(), x = ox, y = oy, d = "M" + x.toFixed(0) + " " + y.toFixed(0);
          for (j = 0; j < 5; j++) {
            x += Math.cos(ang + (rnd() - 0.5)) * 90 * scale;
            y += Math.sin(ang + (rnd() - 0.5)) * 70 * scale;
            d += " L" + x.toFixed(0) + " " + y.toFixed(0);
          }
          s += path(d, i % 2 ? A : P, 3.5, op);
        }
      } else if (id === "pair") {
        for (i = 0; i < 4; i++) {
          var r = (70 + i * 62) * scale;
          s += path("M" + (ox - r) + " " + (oy + r * 0.7) + " A" + r + " " + r + " 0 0 1 " + (ox + r) + " " + (oy + r * 0.7), i % 2 ? A : P, 4, op - i * 0.08);
        }
        s += path("M" + ox + " " + (oy - 260 * scale) + " L" + ox + " " + (oy + 260 * scale), A, 2, op * 0.7);
      } else if (id === "flow" || id === "action") {
        var n = 5 + Math.min(6, f.items + 2);
        for (i = 0; i < n; i++) {
          var yy = oy - 240 * scale + i * (480 * scale / n), amp = 30 + rnd() * 70;
          s += path("M" + (ox - 420 * scale) + " " + yy.toFixed(0) + " C " + (ox - 140 * scale) + " " + (yy - amp).toFixed(0) + ", " + (ox + 140 * scale) + " " + (yy + amp).toFixed(0) + ", " + (ox + 420 * scale) + " " + (yy - amp * 0.4).toFixed(0), i % 2 ? A : P, 3, op - i * 0.03);
        }
      } else if (id === "branch") {
        (function branch(x2, y2, ang2, len, depth) {
          if (!depth || len < 14) return;
          var x22 = x2 + Math.cos(ang2) * len, y22 = y2 + Math.sin(ang2) * len;
          s += path("M" + x2.toFixed(0) + " " + y2.toFixed(0) + " L" + x22.toFixed(0) + " " + y22.toFixed(0), depth % 2 ? A : P, Math.max(1.5, depth), op);
          s += '<circle cx="' + x22.toFixed(0) + '" cy="' + y22.toFixed(0) + '" r="' + (2 + depth) + '" fill="' + A + '" fill-opacity="' + op + '"/>';
          branch(x22, y22, ang2 - 0.42 - rnd() * 0.25, len * 0.72, depth - 1);
          branch(x22, y22, ang2 + 0.42 + rnd() * 0.25, len * 0.72, depth - 1);
        })(ox - 320 * scale, oy + 220 * scale, -0.7, 190 * scale, 5);
      } else if (id === "vessel") {
        for (i = 0; i < 3; i++) {
          var off = (i - 1) * 46 * scale;
          s += path("M" + (ox - 440 * scale) + " " + (oy + off + 120) + " C " + (ox - 120 * scale) + " " + (oy + off - 160) + ", " + (ox + 160 * scale) + " " + (oy + off + 180) + ", " + (ox + 440 * scale) + " " + (oy + off - 80), "#E63946", 7 - i, op);
          s += path("M" + (ox - 440 * scale) + " " + (oy + off + 170) + " C " + (ox - 100 * scale) + " " + (oy + off - 90) + ", " + (ox + 180 * scale) + " " + (oy + off + 230) + ", " + (ox + 440 * scale) + " " + (oy + off - 30), "#2E7CD6", 6 - i, op * 0.9);
        }
      } else if (id === "joint" || id === "canal") {
        var rings = id === "canal" ? 6 : 4;
        for (i = 0; i < rings; i++) {
          var rr = (46 + i * 52) * scale;
          s += '<circle cx="' + (ox + i * 14 * scale) + '" cy="' + (oy - i * 8 * scale) + '" r="' + rr.toFixed(0) + '" fill="none" stroke="' + (i % 2 ? A : P) + '" stroke-opacity="' + (op - i * 0.07).toFixed(2) + '" stroke-width="4"/>';
        }
        s += '<circle cx="' + ox + '" cy="' + oy + '" r="' + 20 * scale + '" fill="' + A + '" fill-opacity="' + op + '"/>';
      } else if (id === "deep") {
        var layers = 4 + Math.min(4, f.items);
        for (i = 0; i < layers; i++) {
          var ly = oy - 230 * scale + i * (460 * scale / layers);
          s += '<path d="M' + (ox - 460 * scale) + " " + ly.toFixed(0) + " C " + (ox - 150 * scale) + " " + (ly - 46 - rnd() * 40).toFixed(0) + ", " + (ox + 150 * scale) + " " + (ly + 46 + rnd() * 40).toFixed(0) + ", " + (ox + 460 * scale) + " " + ly.toFixed(0) + " L" + (ox + 460 * scale) + " 900 L" + (ox - 460 * scale) + ' 900 Z" fill="' + (i % 2 ? A : P) + '" fill-opacity="' + (0.1 + i * 0.05).toFixed(2) + '"/>';
        }
      } else if (id === "ligament") {
        for (i = 0; i < 6; i++) {
          var lx = ox - 300 * scale + i * 60 * scale;
          s += path("M" + lx + " " + (oy - 260 * scale) + " C " + (lx + 130 * scale) + " " + (oy - 80 * scale) + ", " + (lx - 130 * scale) + " " + (oy + 90 * scale) + ", " + (lx + 40 * scale) + " " + (oy + 270 * scale), i % 2 ? A : P, 3.5, op);
        }
      } else if (id === "numbers") {
        var vals = f.numbers.map(function(v) {
          return parseFloat(String(v).replace(",", ".")) || 1;
        });
        var mx = Math.max.apply(null, vals.concat([1]));
        vals.forEach(function(v, k) {
          var bh = 60 + v / mx * 320 * scale, bx = ox - 320 * scale + k * 92 * scale;
          s += '<rect x="' + bx.toFixed(0) + '" y="' + (oy + 220 * scale - bh).toFixed(0) + '" width="' + 52 * scale + '" height="' + bh.toFixed(0) + '" rx="10" fill="' + (k % 2 ? A : P) + '" fill-opacity="' + op + '"/>';
        });
      } else {
        var pts = f.concepts.map(function(c, k) {
          var a2 = k / Math.max(1, f.concepts.length) * Math.PI * 2 + rnd() * 0.6, rad = (120 + rnd() * 210) * scale;
          return [ox + Math.cos(a2) * rad * 1.35, oy + Math.sin(a2) * rad];
        });
        pts.forEach(function(p, k) {
          if (k) s += path("M" + pts[k - 1][0].toFixed(0) + " " + pts[k - 1][1].toFixed(0) + " L" + p[0].toFixed(0) + " " + p[1].toFixed(0), P, 2, op * 0.75);
        });
        pts.forEach(function(p, k) {
          s += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="' + (9 + f.concepts[k].length % 5 * 3) + '" fill="' + (k % 2 ? A : P) + '" fill-opacity="' + op + '"/>';
        });
      }
      return s;
    }
    var orbs = "", grain = "", i2;
    for (i2 = 0; i2 < 5; i2++) orbs += '<circle cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (rnd() * 900).toFixed(0) + '" r="' + (120 + rnd() * 300).toFixed(0) + '" fill="url(#glow)"/>';
    var grainN = 30 + f.concepts.length * 6;
    for (i2 = 0; i2 < grainN; i2++) grain += '<circle cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (rnd() * 900).toFixed(0) + '" r="' + (0.8 + rnd() * 1.9).toFixed(1) + '" fill="#FFFFFF" fill-opacity="' + (0.1 + rnd() * 0.4).toFixed(2) + '"/>';
    art = motifArt(motif2, side ? 330 : 1270, 760, 0.55, 0.45) + motifArt(motif, cx, cy, 1.15, 0.95) + motifArt("constellation", cx, cy, 0.8, 0.55);
    var ribbons = "";
    for (var rb = 0; rb < 3 + f.concepts.length % 3; rb++) {
      var ry = 120 + rb * 150 + rnd() * 60;
      ribbons += '<path d="M-60 ' + ry.toFixed(0) + " C 420 " + (ry - 130 - rnd() * 90).toFixed(0) + ", 980 " + (ry + 130 + rnd() * 90).toFixed(0) + ", 1660 " + (ry - 60).toFixed(0) + " L1660 " + (ry + 90).toFixed(0) + " C 980 " + (ry + 210).toFixed(0) + ", 420 " + (ry - 40).toFixed(0) + ", -60 " + (ry + 150).toFixed(0) + ' Z" fill="' + (rb % 2 ? A : P) + '" fill-opacity="' + (0.1 + rb * 0.035).toFixed(3) + '"/>';
    }
    art = ribbons + art;
    var ghostRaw = f.numbers.length ? String(f.numbers[0]) : (f.concepts[0] || motif).toUpperCase();
    var ghost = ghostRaw.slice(0, 14).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    var ghostSize = ghostRaw.length <= 3 ? 340 : ghostRaw.length <= 6 ? 240 : 150;
    var designLayer = '<g data-apex-design="v5291"><circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="430" fill="url(#glow)"/>' + [150, 240, 330].map(function(r) {
      return '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + r + '" fill="none" stroke="' + A + '" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="3 9"/>';
    }).join("") + '<text x="' + cx.toFixed(0) + '" y="' + (cy + ghostSize * 0.36).toFixed(0) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + ghostSize + '" letter-spacing="2" fill="#FFFFFF" fill-opacity="0.13">' + ghost + "</text></g>";
    var scrimX1 = side ? 0 : 1, scrimX2 = side ? 1 : 0;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs><linearGradient id="bg" x1="0" y1="0" x2="' + (0.4 + rnd() * 0.6).toFixed(2) + '" y2="1"><stop offset="0" stop-color="#' + pal.deep + '"/><stop offset="0.55" stop-color="#' + pal.deep2 + '"/><stop offset="1" stop-color="#' + hslHex(hue + 30, 55, 7) + '"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="' + P + '" stop-opacity="0.60"/><stop offset="1" stop-color="' + P + '" stop-opacity="0"/></radialGradient><linearGradient id="scrim" x1="' + scrimX1 + '" y1="0" x2="' + scrimX2 + '" y2="0"><stop offset="0" stop-color="#04070D" stop-opacity="0.82"/><stop offset="0.55" stop-color="#04070D" stop-opacity="0.52"/><stop offset="1" stop-color="#04070D" stop-opacity="0.08"/></linearGradient><radialGradient id="vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.55" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.42"/></radialGradient></defs><rect width="1600" height="900" fill="url(#bg)"/>' + orbs + grain + art + designLayer + '<rect width="1600" height="900" fill="url(#scrim)"/><rect width="1600" height="900" fill="url(#vig)"/></svg>';
    return {
      svg,
      palette: pal,
      motif,
      motif2,
      concepts: f.concepts,
      numbers: f.numbers,
      relations: f.relations,
      seed: seed0,
      side,
      design: {
        artSide: side,
        textSide: side ? 0 : 1,
        ghost: ghostRaw.slice(0, 14),
        focal: { x: Math.round(cx / 1600 * 13.333 * 100) / 100, y: Math.round(cy / 900 * 7.5 * 100) / 100 }
      }
    };
  }
  function fusedSceneSvg(seedText, index) {
    void index;
    return sourceScene(typeof seedText === "string" ? { title: seedText } : seedText).svg;
  }
  function slideTextLines(s) {
    var lines = [];
    if (!isObj(s)) return lines;
    ["title", "subtitle", "claim", "big", "explanation"].forEach(function(k) {
      if (trim(s[k])) lines.push(trim(s[k]));
    });
    arr(s.bullets).forEach(function(x) {
      var t = trim(isObj(x) ? x.text || x.label : x);
      if (t) lines.push(t);
    });
    arr(s.items).forEach(function(x) {
      var t = trim(isObj(x) ? (x.en || "") + " " + (x.ar || x.text || x.label || "") : x);
      if (t) lines.push(t);
    });
    arr(s.steps).forEach(function(x) {
      var t = trim(isObj(x) ? (x.label || "") + (x.text ? ": " + x.text : "") : x);
      if (t) lines.push(t);
    });
    arr(s.terms).forEach(function(x) {
      var t = trim(isObj(x) ? (x.term || "") + (x.def ? ": " + x.def : "") : x);
      if (t) lines.push(t);
    });
    if (arr(s.headers).length) lines.push(arr(s.headers).join(" | "));
    arr(s.rows).forEach(function(r) {
      var t = arr(r).join(" | ");
      if (trim(t)) lines.push(t);
    });
    ["left", "right"].forEach(function(side) {
      var sd = s[side];
      if (!isObj(sd)) return;
      if (trim(sd.title)) lines.push(trim(sd.title));
      if (trim(sd.subtitle)) lines.push(trim(sd.subtitle));
      arr(sd.items).forEach(function(x) {
        var t = trim(isObj(x) ? (x.en || "") + " " + (x.ar || x.text || x.label || "") : x);
        if (t) lines.push(t);
      });
      if (trim(sd.explanation)) lines.push(trim(sd.explanation));
    });
    arr(s.images).forEach(function(im) {
      if (isObj(im)) lines.push(trim(im.assetId || im.id || im.path || im.alt || ""));
    });
    return lines.filter(Boolean);
  }
  function slideWordSet(s) {
    var set = /* @__PURE__ */ Object.create(null);
    tokenize(slideTextLines(s).join(" ")).forEach(function(w) {
      if (w === "\u062A\u0643\u0645\u0644\u0647" || w === "cont") return;
      if (w.length > 2 || /\d/.test(w)) set[w] = true;
    });
    return set;
  }
  function slideSimilarity(a, b) {
    var A = isObj(a) && a.__set ? a : slideWordSet(a);
    var B = isObj(b) && b.__set ? b : slideWordSet(b);
    var ka = Object.keys(A), kb = Object.keys(B), inter = 0;
    ka.forEach(function(w) {
      if (B[w]) inter++;
    });
    var union = ka.length + kb.length - inter;
    return {
      jaccard: union ? inter / union : 0,
      overlap: Math.min(ka.length, kb.length) ? inter / Math.min(ka.length, kb.length) : 0,
      inter,
      sizeA: ka.length,
      sizeB: kb.length
    };
  }
  function isDuplicateSlide(a, b) {
    var sim = slideSimilarity(a, b);
    if (sim.jaccard >= 0.72) return sim;
    if (sim.overlap >= 0.9 && sim.jaccard >= 0.45 && Math.min(sim.sizeA, sim.sizeB) >= 8) return sim;
    if (!sim.sizeA && !sim.sizeB) {
      var fa = slideTextLines(a).join("|"), fb = slideTextLines(b).join("|");
      if (fa && fa === fb) return { jaccard: 1, overlap: 1, inter: 0, sizeA: 0, sizeB: 0 };
    }
    return null;
  }
  function duplicatePairs(slides) {
    var list = arr(slides), pairs = [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var kindOf = function(x) {
        return x.kind || (x.layout && x.layout !== "title" ? "content" : null);
      };
      if (!isObj(a) || kindOf(a) !== "content" && kindOf(a) !== "question") continue;
      for (var j = i + 1; j < list.length; j++) {
        var b = list[j];
        if (!isObj(b) || kindOf(b) !== kindOf(a)) continue;
        var baseT = function(t) {
          return trim(t).replace(/\s*\(\d+\/\d+\)\s*$/, "").replace(/\s*\((?:تكملة|cont\.)\)\s*$/, "");
        };
        if (baseT(a.title) && baseT(a.title) === baseT(b.title) && (baseT(a.title) !== trim(a.title) || baseT(b.title) !== trim(b.title))) continue;
        var sim = isDuplicateSlide(a, b);
        if (sim) pairs.push({ i, j, jaccard: Math.round(sim.jaccard * 1e3) / 1e3, overlap: Math.round(sim.overlap * 1e3) / 1e3 });
      }
    }
    return pairs;
  }
  var KNOWN_LAYOUTS = { title: 1, bullets: 1, summary: 1, steps: 1, compare: 1, terms: 1, keypoint: 1, table: 1, image: 1, bilingual: 1, twoUp: 1 };
  function cleanText(v, warnings, where) {
    var t = trim(v);
    if (hasPlaceholder(t)) {
      warnings.push(issue("placeholder_citation_removed", "Removed placeholder citation token from final text.", { where }));
      t = stripPlaceholders(t);
    }
    return t;
  }
  function cleanList(v, warnings, where) {
    return arr(v).map(function(x) {
      return cleanText(isObj(x) ? x.text || x.label || "" : x, warnings, where);
    }).filter(Boolean);
  }
  function slideCitations(raw, registry, warnings, where, citeOpts) {
    var sourcePageCount = citeOpts && Number(citeOpts.sourcePageCount) > 0 ? Math.floor(Number(citeOpts.sourcePageCount)) : 0;
    var list = [];
    arr(raw.citations || raw.citation).forEach(function(c) {
      if (isObj(c) && c.locator) list.push(clone(c));
      else if (isObj(c) && c.sourceId && c.chunkId == null && !c.locator) {
        warnings.push(issue("citation_without_locator_removed", "Citation without a locator was removed.", { where }));
      }
    });
    arr(raw.chunks || raw.chunk).forEach(function(ch) {
      var cit = makeCitation(ch);
      if (cit) list.push(cit);
    });
    var kept = [];
    list.forEach(function(cit) {
      var loc = isObj(cit.locator) ? cit.locator : {};
      var locNum = loc.page != null ? loc.page : loc.slide != null ? loc.slide : null;
      if (locNum != null && !(Number.isInteger(Number(locNum)) && Number(locNum) > 0)) {
        warnings.push(issue("citation_locator_invalid", "Citation locator is not a positive page/slide number and was removed.", { where, citation: cit.label || null }));
        return;
      }
      if (sourcePageCount && locNum != null && Number(locNum) > sourcePageCount) {
        warnings.push(issue("citation_out_of_range", "Citation points past the end of the source (" + locNum + " > " + sourcePageCount + ") and was removed as invented.", { where, citation: cit.label || null }));
        return;
      }
      if (registry) {
        var v = validateCitation(cit, registry);
        if (!v.valid) {
          warnings.push(issue("invented_citation_removed", "Citation failed validation and was removed: " + v.errors.map(function(e) {
            return e.code;
          }).join(", "), { where, citation: cit.label || null }));
          return;
        }
      } else if (hasPlaceholder(cit.label)) {
        warnings.push(issue("placeholder_citation_removed", "Placeholder citation removed.", { where }));
        return;
      }
      if (!cit.lang && citeOpts && citeOpts.lang) cit.lang = citeOpts.lang;
      if (!cit.label) cit.label = (cit.title || cit.sourceId) + " \u2014 " + formatLocator(cit.locator, cit.lang);
      cit.openTarget = openTarget(cit);
      kept.push(cit);
    });
    return kept;
  }
  function questionOf(raw) {
    var q = isObj(raw.question) ? raw.question : null;
    var kind = trim(raw.kind || raw.type).toLowerCase();
    if (!q && (kind === "question" || kind === "mcq" || raw.answer != null || raw.correct != null)) {
      q = {
        text: (typeof raw.question === "string" ? raw.question : "") || raw.questionText || raw.prompt || raw.claim || raw.big || "",
        options: raw.options,
        answer: raw.answer,
        correct: raw.correct,
        explanation: raw.explanation
      };
    }
    if (!q) return null;
    var options = cleanList(q.options || raw.options, [], "question.options");
    var answer = trim(q.answer != null ? q.answer : raw.answer);
    var correct = q.correct != null ? q.correct : q.correctIndex != null ? q.correctIndex : raw.correct;
    if (!answer && typeof correct === "number" && options[correct] != null) answer = options[correct];
    return {
      text: trim(q.text || q.question || raw.questionText || ""),
      options,
      answer,
      explanation: trim(q.explanation || raw.explanation || "")
    };
  }
  function scrubAnswer(text, answer) {
    var t = str(text);
    if (!answer || answer.length < 3) return t;
    t = t.replace(/\s*(correct answer|answer|الإجابة|الاجابة)\s*[:：][^\n]*/gi, "");
    if (t.indexOf(answer) >= 0 && trim(t) !== answer) t = t.split(answer).join("\u2026");
    return trim(t);
  }
  function normalizeStats(raw, hasCitation, warnings, where, lang) {
    var stats = arr(raw.stats || raw.numbers || raw.illustrativeNumbers).filter(isObj).map(function(s) {
      var illustrative = s.illustrative === true || s.example === true;
      var label = cleanText(s.label || s.name || "", warnings, where);
      if (!illustrative && !hasCitation) {
        illustrative = true;
        warnings.push(issue("number_labeled_illustrative", "Unsourced number labelled illustrative.", { where, label }));
      }
      var tag = lang === "ar" ? "\u062A\u0648\u0636\u064A\u062D\u064A" : "illustrative";
      if (illustrative && label.indexOf(tag) < 0 && !/illustrative|توضيحي/i.test(label)) {
        label = label ? label + " (" + tag + ")" : tag;
      }
      return { value: trim(s.value != null ? s.value : s.number), label, illustrative };
    }).filter(function(s) {
      return s.value;
    });
    return stats;
  }
  function normalizeLinks(rawLinks) {
    var out = { flashcards: [], exam: [], anatomy: [] };
    function push(bucket, items) {
      arr(items).forEach(function(it) {
        if (it == null) return;
        var entry = isObj(it) ? { id: trim(it.id || it.structureId || it.cardId || it.questionId), label: trim(it.label || it.title || it.name || it.id || "") } : { id: trim(it), label: trim(it) };
        if (entry.id || entry.label) out[bucket].push(entry);
      });
    }
    if (isObj(rawLinks)) {
      push("flashcards", rawLinks.flashcards || rawLinks.cards || rawLinks.cardIds);
      push("exam", rawLinks.exam || rawLinks.questions || rawLinks.questionIds);
      push("anatomy", rawLinks.anatomy || rawLinks.structures || rawLinks.structureIds);
    }
    return out;
  }
  function mergeLinks(a, b) {
    ["flashcards", "exam", "anatomy"].forEach(function(k) {
      var seen = {};
      a[k].forEach(function(e) {
        seen[e.id + "|" + e.label] = true;
      });
      b[k].forEach(function(e) {
        if (!seen[e.id + "|" + e.label]) a[k].push(e);
      });
    });
    return a;
  }
  function linkCount(links) {
    return links.flashcards.length + links.exam.length + links.anatomy.length;
  }
  var MAX_SLIDE_WORDS = 70;
  function countWordsIn(text) {
    return str(text).replace(/\*\*/g, "").split(/\s+/).filter(function(w) {
      return /[\p{L}\p{N}]/u.test(w);
    }).length;
  }
  function itemWords(it) {
    if (!isObj(it)) return countWordsIn(it);
    if (it.en != null || it.ar != null) return countWordsIn(it.en) + countWordsIn(it.ar);
    return countWordsIn(it.text || it.label || "");
  }
  function sideWords(side) {
    if (!isObj(side)) return 0;
    return countWordsIn(side.title) + countWordsIn(side.subtitle) + countWordsIn(side.explanation) + arr(side.items).reduce(function(a, it) {
      return a + itemWords(it);
    }, 0);
  }
  function countSlideWords(slide) {
    if (!isObj(slide)) return 0;
    var n = countWordsIn(slide.title) + countWordsIn(slide.subtitle);
    var claim = trim(slide.claim), big = trim(slide.big);
    n += countWordsIn(claim);
    if (big && big !== claim) n += countWordsIn(big);
    n += arr(slide.bullets).reduce(function(a, b) {
      return a + countWordsIn(isObj(b) ? b.text || b.label : b);
    }, 0);
    n += arr(slide.items).reduce(function(a, it) {
      return a + itemWords(it);
    }, 0);
    n += arr(slide.steps).reduce(function(a, s) {
      return a + countWordsIn(isObj(s) ? s.label : s) + countWordsIn(isObj(s) ? s.text : "");
    }, 0);
    n += arr(slide.terms).reduce(function(a, t) {
      return a + countWordsIn(isObj(t) ? t.term : t) + countWordsIn(isObj(t) ? t.def : "");
    }, 0);
    n += arr(slide.headers).reduce(function(a, hcell) {
      return a + countWordsIn(hcell);
    }, 0);
    n += arr(slide.rows).reduce(function(a, r) {
      return a + arr(r).reduce(function(x, c) {
        return x + countWordsIn(c);
      }, 0);
    }, 0);
    if (slide.layout === "compare" || slide.layout === "twoUp") n += sideWords(slide.left) + sideWords(slide.right);
    n += countWordsIn(slide.explanation);
    if (isObj(slide.question) && trim(slide.question.text) && trim(slide.question.text) !== claim) {
      n += countWordsIn(slide.question.text);
    }
    return n;
  }
  function splitTextWords(text, maxWords) {
    var words = str(text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var max = Math.max(1, maxWords | 0), out = [];
    for (var i = 0; i < words.length; i += max) out.push(words.slice(i, i + max).join(" "));
    return out;
  }
  function slideHasVisual(slide) {
    if (!isObj(slide)) return false;
    var realImage = arr(slide.images).some(function(im) {
      return isObj(im) && (trim(im.src) || trim(im.assetId) || trim(im.url));
    });
    var realStat = arr(slide.stats).some(function(st) {
      return isObj(st) && (trim(st.value) || trim(st.label));
    });
    return realImage || realStat || ["image", "table", "compare", "steps", "terms", "twoUp"].indexOf(slide.layout) >= 0;
  }
  function parseHexColor(v) {
    var NAMED = "white:fff black:000 red:f00 green:008000 blue:00f navy:000080 grey:808080 gray:808080 yellow:ff0 orange:ffa500 purple:800080 pink:ffc0cb brown:a52a2a cyan:0ff magenta:f0f silver:c0c0c0 gold:ffd700 maroon:800000 teal:008080 olive:808000 lime:0f0 crimson:dc143c darkblue:00008b lightgrey:d3d3d3 lightgray:d3d3d3 darkgray:a9a9a9 darkgrey:a9a9a9 rebeccapurple:663399 indigo:4b0082 violet:ee82ee turquoise:40e0d0 coral:ff7f50 salmon:fa8072 khaki:f0e68c beige:f5f5dc ivory:fffff0 lavender:e6e6fa skyblue:87ceeb limegreen:32cd32 forestgreen:228b22 darkgreen:006400 darkred:8b0000 hotpink:ff69b4 deeppink:ff1493 steelblue:4682b4 seagreen:2e8b57 slategray:708090 dimgray:696969 whitesmoke:f5f5f5 gainsboro:dcdcdc";
    if (trim(v).toLowerCase() === "transparent") return [0, 0, 0, 0];
    var named = /^[a-z]+$/i.test(trim(v)) && (NAMED.match(new RegExp("\\b" + trim(v).toLowerCase() + ":([0-9a-f]+)")) || [])[1];
    if (named) v = "#" + named;
    var alpha = function(a) {
      var n = a == null ? 1 : parseFloat(a);
      return isFinite(n) ? Math.max(0, Math.min(1, /%$/.test(a) ? n / 100 : n)) : 1;
    };
    var hsl = /^hsla?\(\s*(\d{1,3})(?:deg)?[\s,]+(\d{1,3})%[\s,]+(\d{1,3})%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(trim(v));
    if (hsl) {
      var h = Number(hsl[1]) % 360 / 60, sat = Math.min(100, +hsl[2]) / 100, li = Math.min(100, +hsl[3]) / 100;
      var c = (1 - Math.abs(2 * li - 1)) * sat, x = c * (1 - Math.abs(h % 2 - 1)), m = li - c / 2;
      var hslRgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][h | 0].map(function(v2) {
        return v2 + m;
      });
      hslRgb.push(alpha(hsl[4]));
      return hslRgb;
    }
    var rgb = /^rgba?\(\s*(\d{1,3})(%?)[\s,]+(\d{1,3})(%?)[\s,]+(\d{1,3})(%?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(trim(v));
    if (rgb) {
      var parts = [1, 3, 5].map(function(i) {
        return rgb[i + 1] ? Math.min(100, +rgb[i]) / 100 : +rgb[i] / 255;
      });
      if (!parts.every(function(n) {
        return n >= 0 && n <= 1;
      })) return null;
      parts.push(alpha(rgb[7]));
      return parts;
    }
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(trim(v));
    if (!m) return null;
    var h = m[1], ha = 1;
    if (h.length === 4) {
      ha = parseInt(h[3] + h[3], 16) / 255;
      h = h.slice(0, 3);
    }
    if (h.length === 8) {
      ha = parseInt(h.slice(6), 16) / 255;
      h = h.slice(0, 6);
    }
    if (h.length === 3) h = h.split("").map(function(c2) {
      return c2 + c2;
    }).join("");
    var hexRgb = [0, 2, 4].map(function(i) {
      return parseInt(h.slice(i, i + 2), 16) / 255;
    });
    hexRgb.push(ha);
    return hexRgb;
  }
  function contrastRatio(fg, bg) {
    var a = parseHexColor(fg), b = parseHexColor(bg);
    if (!a || !b) return null;
    if (b[3] < 1) b = b.slice(0, 3).map(function(c) {
      return c * b[3] + (1 - b[3]);
    });
    if (a[3] < 1) a = a.slice(0, 3).map(function(c, i) {
      return c * a[3] + b[i] * (1 - a[3]);
    });
    function lum(rgb) {
      var lin = rgb.map(function(c) {
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    }
    var l1 = lum(a), l2 = lum(b);
    return Math.round((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) * 100) / 100;
  }
  function slideVisualAudit(slide, opts) {
    opts = opts || {};
    slide = isObj(slide) ? slide : {};
    var issues = [];
    var fg = slide.fg || slide.textColor || slide.color || opts.fg || "#F1F5FF";
    var bg = slide.bg || slide.background || slide.backgroundColor || opts.bg || "#0B1120";
    var ratio = contrastRatio(fg, bg);
    if (ratio == null) issues.push({ code: "invalid_color", fg, bg });
    else if (ratio < 4.5) issues.push({ code: "low_contrast", ratio, fg, bg });
    var bullets = arr(slide.bullets);
    var words = typeof slide.wordCount === "number" && isFinite(slide.wordCount) && slide.wordCount >= 0 ? slide.wordCount : countSlideWords(slide);
    var estFontPt = Math.max(12, Math.min(32, 32 - Math.max(0, bullets.length - 3) * 2 - Math.max(0, words - 25) * 0.35));
    estFontPt = Math.round(estFontPt * 10) / 10;
    if (estFontPt < 18) issues.push({ code: "small_font", estFontPt, words, bullets: bullets.length });
    if (trim(slide.title).length > 70) issues.push({ code: "long_title", chars: trim(slide.title).length });
    bullets.forEach(function(b, i) {
      var t = trim(isObj(b) ? b.text || b.label : b);
      if (t.length > 110) issues.push({ code: "long_bullet", index: i, chars: t.length });
    });
    arr(slide.images).forEach(function(img, i) {
      if (!isObj(img)) {
        issues.push({ code: "image_invalid", index: i });
        return;
      }
      if (!trim(img.src) && !trim(img.assetId) && !trim(img.url))
        issues.push({ code: "image_missing_src", index: i });
      if (!trim(img.alt || img.altText || img.caption))
        issues.push({ code: "image_missing_alt", index: i });
    });
    return { ok: issues.length === 0, contrastRatio: ratio, estFontPt, issues };
  }
  function deckVarietyAudit(slides) {
    var list = arr(slides).filter(isObj);
    var content = list.filter(function(s) {
      return s.kind === "content" || !s.kind && s.layout !== "title" && s.layout !== "summary";
    });
    var layouts = /* @__PURE__ */ Object.create(null), run = 0, maxRun = 0, prev = null, visual = 0, badAnatomy = [], emptySlides = [];
    content.forEach(function(s, i) {
      var lay = trim(s.layout) || "bullets";
      layouts[lay] = (layouts[lay] || 0) + 1;
      run = lay === prev ? run + 1 : 1;
      prev = lay;
      if (run > maxRun) maxRun = run;
      if (slideHasVisual(s)) visual++;
      if (!trim(s.title) && !trim(s.claim) && !trim(s.subtitle) && !trim(s.big) && !trim(s.explanation) && !arr(s.bullets).length && !arr(s.items).length && !arr(s.rows).length && !arr(s.steps).length && !arr(s.terms).length && !arr(s.headers).length && !arr(s.stats).length && !arr(s.images).length && !isObj(s.left) && !isObj(s.right) && !isObj(s.question)) emptySlides.push(i);
    });
    list.forEach(function(s, i) {
      arr(s.images).forEach(function(img, j) {
        if (isObj(img) && (img.kind === "anatomy" || img.provider || img.assetId)) {
          var v = validateAnatomyImage(img);
          if (!v.valid) badAnatomy.push({ slide: i, image: j, codes: v.errors.map(function(e) {
            return e.code;
          }) });
        }
      });
    });
    var distinct = Object.keys(layouts).length;
    var coverage = content.length ? Math.round(visual / content.length * 100) / 100 : 1;
    var issues = [];
    if (content.length >= 6 && distinct <= 2) issues.push({ code: "monotonous_layout", distinct, slides: content.length });
    if (maxRun >= 4) issues.push({ code: "layout_run", run: maxRun });
    if (content.length >= 4 && coverage < 0.5) issues.push({ code: "low_visual_coverage", coverage });
    badAnatomy.forEach(function(b) {
      issues.push({ code: "non_bp3d_anatomy_image", slide: b.slide, image: b.image, codes: b.codes });
    });
    emptySlides.forEach(function(i) {
      issues.push({ code: "empty_slide", slide: i });
    });
    return {
      ok: issues.length === 0,
      contentSlides: content.length,
      distinctLayouts: distinct,
      layouts,
      maxLayoutRun: maxRun,
      visualCoverage: coverage,
      issues
    };
  }
  function slideSegments(work, avail, leadBullets) {
    var segs = [];
    function push(words, apply) {
      if (words > 0) segs.push({ words, apply });
    }
    function bulletSegs(text) {
      splitTextWords(text, avail).forEach(function(chunk) {
        push(countWordsIn(chunk), function(c) {
          c.bullets.push(chunk);
        });
      });
    }
    function claimSegs(text) {
      splitTextWords(text, avail).forEach(function(chunk) {
        push(countWordsIn(chunk), function(c) {
          if (!c.claim) {
            c.claim = chunk;
            if (c.layout === "keypoint") c.big = chunk;
          } else c.bullets.push(chunk);
        });
      });
    }
    function explanationSegs(text) {
      str(text).split(/\n+/).forEach(function(para) {
        splitTextWords(para, avail).forEach(function(chunk) {
          push(countWordsIn(chunk), function(c) {
            c.explanation = c.explanation ? c.explanation + "\n" + chunk : chunk;
          });
        });
      });
    }
    function pairSegs(it, applyPair) {
      var en = str(isObj(it) ? it.en : it), ar = str(isObj(it) ? it.ar : "");
      var cap = ar && en ? Math.max(1, Math.floor(avail / 2)) : avail;
      var ens = splitTextWords(en, cap), ars = splitTextWords(ar, cap);
      var k = Math.max(ens.length, ars.length);
      for (var i = 0; i < k; i++) {
        (function(e, a) {
          push(countWordsIn(e) + countWordsIn(a), function(c) {
            applyPair(c, { en: e, ar: a });
          });
        })(ens[i] || "", ars[i] || "");
      }
    }
    (leadBullets || []).forEach(bulletSegs);
    var layout = work.layout;
    var pairItems = arr(work.items).length && isObj(work.items[0]) && (work.items[0].en != null || work.items[0].ar != null);
    var structured = layout === "table" && arr(work.rows).length || layout === "terms" && arr(work.terms).length || layout === "steps" && arr(work.steps).length || layout === "compare" || layout === "bilingual" || pairItems;
    if (structured && trim(work.claim)) claimSegs(work.claim);
    if (layout === "table" && arr(work.rows).length) {
      arr(work.rows).forEach(function(row) {
        var cells = arr(row).map(function(c) {
          return str(c);
        });
        var cap = Math.max(1, Math.floor(avail / Math.max(1, cells.length)));
        var cellChunks = cells.map(function(c) {
          return splitTextWords(c, cap);
        });
        var k = Math.max.apply(null, cellChunks.map(function(c) {
          return c.length;
        }).concat([1]));
        for (var i = 0; i < k; i++) {
          (function(idx) {
            var outRow = cellChunks.map(function(c) {
              return c[idx] || "";
            });
            push(
              outRow.reduce(function(a, c) {
                return a + countWordsIn(c);
              }, 0),
              function(c) {
                c.rows.push(outRow);
              }
            );
          })(i);
        }
      });
    } else if (layout === "terms" && arr(work.terms).length) {
      arr(work.terms).forEach(function(t) {
        var term = str(isObj(t) ? t.term : t), def = str(isObj(t) ? t.def : "");
        var cap = Math.max(1, avail - countWordsIn(term));
        var defs = splitTextWords(def, cap);
        if (!defs.length) defs = [""];
        defs.forEach(function(d) {
          push(countWordsIn(term) + countWordsIn(d), function(c) {
            c.terms.push({ term, def: d });
          });
        });
      });
    } else if (layout === "steps" && arr(work.steps).length) {
      arr(work.steps).forEach(function(s) {
        var label = str(isObj(s) ? s.label : s), text = str(isObj(s) ? s.text : "");
        var cap = Math.max(1, avail - countWordsIn(label));
        var texts = splitTextWords(text, cap);
        if (!texts.length) texts = [""];
        texts.forEach(function(tx) {
          push(countWordsIn(label) + countWordsIn(tx), function(c) {
            c.steps.push({ label, text: tx });
          });
        });
      });
    } else if (layout === "compare") {
      [["left", work.left], ["right", work.right]].forEach(function(pair) {
        var side = pair[1];
        if (!isObj(side)) return;
        arr(side.items).forEach(function(it) {
          if (isObj(it) && (it.en != null || it.ar != null)) {
            pairSegs(it, function(c, p) {
              c[pair[0]].items.push(p);
            });
          } else {
            splitTextWords(isObj(it) ? it.text || it.label || "" : it, avail).forEach(function(chunk) {
              push(countWordsIn(chunk), function(c) {
                c[pair[0]].items.push(chunk);
              });
            });
          }
        });
      });
    } else if (layout === "bilingual" || pairItems) {
      arr(work.items).forEach(function(it) {
        pairSegs(it, function(c, p) {
          c.items.push(p);
        });
      });
    } else if (trim(work.claim)) {
      claimSegs(work.claim);
    } else if (trim(work.big)) {
      claimSegs(work.big);
    }
    arr(work.bullets).forEach(function(b) {
      bulletSegs(isObj(b) ? b.text || b.label || "" : b);
    });
    if (trim(work.explanation)) explanationSegs(work.explanation);
    return segs;
  }
  function blankChunk(slide) {
    var c = Object.assign({}, slide);
    c.bullets = [];
    c.claim = "";
    if (c.big != null) c.big = "";
    c.items = [];
    c.steps = [];
    c.terms = [];
    c.rows = [];
    c.explanation = "";
    if (isObj(c.left)) c.left = Object.assign({}, c.left, { items: [], explanation: "" });
    if (isObj(c.right)) c.right = Object.assign({}, c.right, { items: [], explanation: "" });
    c.images = [];
    c.stats = [];
    c.warnings = arr(slide.warnings).slice();
    c.citations = arr(slide.citations).slice();
    c.pg = arr(slide.pg).slice();
    return c;
  }
  var COUNT_CAPS = { bullets: 5, items: 5, steps: 5, terms: 6, rows: 8, sideItems: 5 };
  function chunkStructured(slide, opts, warnings, where) {
    function chunked(parts2) {
      warnings.push(issue(
        "split_count_cap",
        "Slide exceeded the per-slide item cap; split into " + parts2.length + " slides without dropping content.",
        { where, parts: parts2.length }
      ));
      var outParts = [];
      parts2.forEach(function(p, i2) {
        if (i2 > 0) {
          p.images = [];
          p.stats = [];
          if (p.title) p.title = p.title + " (" + (i2 + 1) + "/" + parts2.length + ")";
        }
        outParts.push.apply(outParts, splitSlideWords(p, opts, warnings, where));
      });
      return outParts;
    }
    function slices(list, cap) {
      var r = [];
      for (var i2 = 0; i2 < list.length; i2 += cap) r.push(list.slice(i2, i2 + cap));
      return r;
    }
    if (slide.layout === "bilingual" && arr(slide.items).length > COUNT_CAPS.items) {
      return chunked(slices(arr(slide.items), COUNT_CAPS.items).map(function(items) {
        return Object.assign({}, slide, { items, explanation: "" });
      }));
    }
    if (slide.layout === "steps" && arr(slide.steps).length > COUNT_CAPS.steps) {
      return chunked(slices(arr(slide.steps), COUNT_CAPS.steps).map(function(steps) {
        return Object.assign({}, slide, { steps });
      }));
    }
    if (slide.layout === "terms" && arr(slide.terms).length > COUNT_CAPS.terms) {
      return chunked(slices(arr(slide.terms), COUNT_CAPS.terms).map(function(terms) {
        return Object.assign({}, slide, { terms });
      }));
    }
    if (slide.layout === "table" && arr(slide.rows).length > COUNT_CAPS.rows) {
      return chunked(slices(arr(slide.rows), COUNT_CAPS.rows).map(function(rows) {
        return Object.assign({}, slide, { rows });
      }));
    }
    if (slide.layout === "compare") {
      var ln = arr(slide.left && slide.left.items).length, rn = arr(slide.right && slide.right.items).length;
      if (Math.max(ln, rn) > COUNT_CAPS.sideItems) {
        var n = Math.ceil(Math.max(ln, rn) / COUNT_CAPS.sideItems), parts = [];
        for (var i = 0; i < n; i++) {
          parts.push(Object.assign({}, slide, {
            left: Object.assign({}, slide.left, { items: arr(slide.left.items).slice(i * COUNT_CAPS.sideItems, (i + 1) * COUNT_CAPS.sideItems) }),
            right: Object.assign({}, slide.right, { items: arr(slide.right.items).slice(i * COUNT_CAPS.sideItems, (i + 1) * COUNT_CAPS.sideItems) })
          }));
        }
        return chunked(parts);
      }
    }
    if (slide.kind === "content" && arr(slide.bullets).length > COUNT_CAPS.bullets && ["bullets", "keypoint"].indexOf(slide.layout) >= 0) {
      return chunked(slices(arr(slide.bullets), COUNT_CAPS.bullets).map(function(bullets, i2) {
        return Object.assign({}, slide, { bullets, claim: i2 === 0 ? slide.claim : "", big: i2 === 0 ? slide.big : "" });
      }));
    }
    return null;
  }
  function splitSlideWords(slide, opts, warnings, where) {
    var budget = opts.budget;
    if (slide.kind === "title" || slide.kind === "summary" || slide.kind === "question") return [slide];
    var chunkedParts = chunkStructured(slide, opts, warnings, where);
    if (chunkedParts) return chunkedParts;
    if (countSlideWords(slide) <= budget) return [slide];
    if (slide.layout === "twoUp") {
      var parts = [];
      [slide.left, slide.right].forEach(function(side) {
        if (!isObj(side)) return;
        var s = Object.assign({}, slide, {
          layout: "bilingual",
          title: side.title || "",
          subtitle: side.subtitle || "",
          items: arr(side.items),
          explanation: side.explanation || "",
          left: null,
          right: null,
          bullets: [],
          claim: "",
          big: ""
        });
        parts.push.apply(parts, splitSlideWords(s, opts, warnings, where));
      });
      if (parts.length) {
        warnings.push(issue(
          "split_word_budget",
          "Two-up slide exceeded " + budget + " words; split into bilingual slides without dropping text.",
          { where, words: countSlideWords(slide), parts: parts.length }
        ));
        return parts;
      }
      return [slide];
    }
    var work = Object.assign({}, slide), leadBullets = [];
    ["title", "subtitle"].forEach(function(k) {
      if (countWordsIn(work[k]) > 10) {
        var chunks = splitTextWords(work[k], 7);
        work[k] = chunks[0];
        leadBullets.push(chunks.slice(1).join(" "));
      }
    });
    var overhead = countWordsIn(work.title) + countWordsIn(work.subtitle) + arr(work.headers).reduce(function(a, hcell) {
      return a + countWordsIn(hcell);
    }, 0) + (work.layout === "compare" ? countWordsIn(work.left && work.left.title) + countWordsIn(work.right && work.right.title) : 0);
    var avail = Math.max(4, budget - overhead - 1);
    var segs = slideSegments(work, avail, leadBullets);
    if (!segs.length) return [slide];
    var groups = [], cur = [], curWords = 0;
    segs.forEach(function(seg) {
      if (cur.length && curWords + seg.words > avail) {
        groups.push(cur);
        cur = [];
        curWords = 0;
      }
      cur.push(seg);
      curWords += seg.words;
    });
    if (cur.length) groups.push(cur);
    if (groups.length === 1 && !leadBullets.length) return [slide];
    warnings.push(issue(
      "split_word_budget",
      "Slide exceeded " + budget + " words; split into " + groups.length + " slides without dropping text.",
      { where, words: countSlideWords(slide), parts: groups.length }
    ));
    return groups.map(function(group, gi) {
      var c = blankChunk(work);
      if (gi > 0 && c.title) c.title = c.title + " (" + (gi + 1) + "/" + groups.length + ")";
      if (gi === 0) {
        c.images = slide.images || [];
        c.stats = slide.stats || [];
      } else if (opts.verbatim) {
        c.notes = "";
      } else {
        c.notes = (opts.lang === "ar" ? "\u062A\u0643\u0645\u0644\u0629 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629. " : "Continuation of the previous slide. ") + (trim(slide.claim) || trim(slide.title) || "");
      }
      group.forEach(function(seg) {
        seg.apply(c);
      });
      c.wordCount = countSlideWords(c);
      return c;
    });
  }
  function normalizeDeck(input, opts) {
    opts = opts || {};
    var warnings = [], errors = [];
    var deck = Array.isArray(input) ? { slides: input } : isObj(input) ? input : {};
    var registry = opts.registry || (opts.sources || opts.chunks ? { sources: opts.sources || [], chunks: opts.chunks || [] } : null);
    var mode = normalizeTemplateMode(opts.templateMode || deck.templateMode || deck.template);
    var tpl = TEMPLATE_MODES[mode];
    var lang = opts.lang || deck.lang || (/[\u0600-\u06FF]/.test(str(deck.title)) ? "ar" : "en");
    var verbatim = !!(opts.verbatim || deck.verbatim);
    var explicitTarget = Number(opts.targetSlides) > 0 ? Math.round(Number(opts.targetSlides)) : 0;
    function finalGate(finalSlides) {
      var pairs = opts.userEdited ? [] : duplicatePairs(finalSlides);
      if (pairs.length) errors.push(issue(
        "duplicate_slides",
        lang === "ar" ? "\u0628\u0648\u0627\u0628\u0629 \u0635\u0641\u0631 \u062A\u0643\u0631\u0627\u0631: \u0628\u0642\u064A " + pairs.length + " \u0632\u0648\u062C \u0634\u0631\u0627\u0626\u062D \u0645\u0643\u0631\u0631\u0629/\u0634\u0628\u0647 \u0645\u0643\u0631\u0631\u0629 (\u062A\u0634\u0627\u0628\u0647 \u22650.72) \u2014 \u0627\u062F\u0645\u062C\u0647\u0627 \u0623\u0648 \u0627\u062D\u0630\u0641\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u062D\u0641\u0638." : "Zero-duplicate gate: " + pairs.length + " duplicate/near-duplicate slide pair(s) remain (similarity >= 0.72) \u2014 merge or remove them before saving.",
        { pairs }
      ));
      if (explicitTarget && finalSlides.length !== explicitTarget) errors.push(issue(
        "exact_count_gate_failed",
        lang === "ar" ? "\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062F\u0642\u064A\u0642: \u0637\u0644\u0628\u062A " + explicitTarget + " \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637 \u0648\u0623\u064F\u0646\u062A\u062C " + finalSlides.length + " \u2014 \u0644\u0645 \u064A\u064F\u062D\u0641\u0638 \u0634\u064A\u0621\u061B \u0642\u0644\u0651\u0644 \u0627\u0644\u0639\u062F\u062F \u0623\u0648 \u0632\u0650\u062F \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0628\u062F\u0644 \u0627\u0644\u062D\u0634\u0648 \u0627\u0644\u0645\u062E\u062A\u0644\u0642." : "Exact-count gate: " + explicitTarget + " slides were requested and " + finalSlides.length + " were produced \u2014 nothing was saved; lower the count or add source content instead of invented filler.",
        { target: explicitTarget, got: finalSlides.length }
      ));
      return pairs;
    }
    var wordBudget = Math.max(5, Number(opts.maxSlideWords) || MAX_SLIDE_WORDS);
    var rawSlides = arr(deck.slides);
    if (!rawSlides.length) errors.push(issue("deck_empty", "Deck has no slides."));
    var deckLinks = normalizeLinks(deck.links);
    var out = [];
    function baseSlide(raw, kind, layout) {
      var preserved = {};
      ["subtitle", "big", "items", "steps", "terms", "headers", "rows", "left", "right", "explanation", "variant", "explOnly", "sourceRefs", "sourceDocId", "fg", "bg", "textColor", "background", "backgroundColor", "color", "_typo", "_keep", "_edited"].forEach(function(k) {
        if (raw && raw[k] != null) preserved[k] = raw[k];
      });
      return Object.assign(preserved, {
        kind,
        layout: KNOWN_LAYOUTS[layout] ? layout : tpl.layout,
        title: "",
        claim: "",
        bullets: [],
        notes: "",
        citations: [],
        citationStatus: "no-source-refs",
        pg: [],
        images: [],
        stats: [],
        links: normalizeLinks(null),
        transition: tpl.transition,
        animation: tpl.animation,
        warnings: []
      });
    }
    function finish(slide, raw, where, needsCitation) {
      if (verbatim) needsCitation = false;
      slide.citations = slideCitations(raw, registry, slide.warnings, where, { sourcePageCount: opts.sourcePageCount, lang });
      slide.pg = slide.citations.map(function(c) {
        return c.locator.page != null ? c.locator.page : c.locator.slide != null ? c.locator.slide : null;
      }).filter(function(n) {
        return n != null;
      });
      if (slide.citations.length) {
        slide.citationStatus = "cited";
      } else if (needsCitation) {
        slide.citationStatus = "warning-no-valid-citation";
        var msg = lang === "ar" ? "\u062A\u062D\u0630\u064A\u0631: \u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u062D\u0627\u0644\u0629 \u0645\u0635\u062F\u0631\u064A\u0629 \u0635\u0627\u0644\u062D\u0629 \u0644\u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u2014 \u0631\u0627\u062C\u0639\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F \u0639\u0644\u064A\u0647\u0627." : "Warning: no valid source citation for this slide \u2014 verify before relying on it.";
        slide.warning = msg;
        slide.warnings.push(issue("missing_citation", msg, { where }));
      }
      slide.stats = normalizeStats(raw, slide.citations.length > 0, slide.warnings, where, lang);
      slide.stats.forEach(function(s2) {
        slide.bullets.push(s2.value + (s2.label ? " \u2014 " + s2.label : ""));
      });
      arr(raw.images || raw.image).forEach(function(img) {
        if (!isObj(img)) return;
        if (isAnatomyImage(img)) {
          var v = validateAnatomyImage(img);
          if (!v.valid) {
            slide.warnings.push(issue(
              "anatomy_image_rejected",
              "Anatomy image rejected: " + v.errors.map(function(e) {
                return e.code;
              }).join(", "),
              { where }
            ));
            return;
          }
          var kept = Object.assign({}, img);
          kept.attribution = trim(img.attribution || img.credit);
          slide.images.push(kept);
        } else {
          slide.images.push(Object.assign({}, img));
        }
      });
      var notes = cleanText(raw.notes || raw.speakerNotes || "", slide.warnings, where + ".notes");
      if (!notes && !verbatim) {
        var seed = slide.claim || slide.title || slide.bullets[0] || "";
        notes = (lang === "ar" ? "\u0627\u0634\u0631\u062D: " : "Explain: ") + seed;
        slide.warnings.push(issue("speaker_notes_generated", "Speaker notes generated from the slide claim.", { where }));
      }
      var citeLine = verbatim ? "" : slide.citations.length ? (lang === "ar" ? "\u0627\u0644\u0645\u0635\u062F\u0631: " : "Source: ") + slide.citations.map(function(c) {
        return c.label;
      }).join("\u061B ") : needsCitation ? slide.warning : "";
      var attrLine = slide.images.filter(isAnatomyImage).map(function(im) {
        return im.attribution;
      }).join("\u061B ");
      slide.notes = [notes, citeLine, attrLine].filter(Boolean).join("\n");
      slide.links = normalizeLinks(raw.links);
      mergeLinks(deckLinks, slide.links);
      warnings.push.apply(warnings, slide.warnings);
      return slide;
    }
    rawSlides.forEach(function(rawIn, ri) {
      var raw = isObj(rawIn) ? rawIn : {};
      var where = "slides[" + ri + "]";
      var kind = trim(raw.kind || raw.type).toLowerCase();
      var layout = trim(raw.layout) || (kind === "title" ? "title" : kind === "summary" ? "summary" : tpl.layout);
      if (kind === "reveal") {
        var rv = baseSlide(raw, "reveal", layout === "title" ? "keypoint" : layout);
        rv.title = cleanText(raw.title || (lang === "ar" ? "\u0627\u0644\u0625\u062C\u0627\u0628\u0629" : "Answer"), rv.warnings, where);
        rv.claim = cleanText(raw.claim || raw.big || raw.answer || "", rv.warnings, where);
        rv.bullets = cleanList(raw.bullets || raw.items, rv.warnings, where);
        if (raw.explanation) rv.bullets.push(cleanText(raw.explanation, rv.warnings, where));
        rv.explanation = "";
        out.push(finish(rv, raw, where, true));
        return;
      }
      var q = questionOf(raw);
      if (q && q.text) {
        var qs = baseSlide(raw, "question", "bullets");
        qs.title = cleanText(raw.title || (lang === "ar" ? "\u0633\u0624\u0627\u0644" : "Question"), qs.warnings, where);
        qs.claim = scrubAnswer(cleanText(q.text, qs.warnings, where), q.answer);
        qs.bullets = q.options.map(function(o, i) {
          return String.fromCharCode(65 + i) + ". " + o;
        });
        qs.question = { text: qs.claim, options: q.options };
        qs.explanation = "";
        qs.revealPending = !!q.answer;
        var qRaw = clone(raw);
        qRaw.notes = scrubAnswer(str(raw.notes || raw.speakerNotes || ""), q.answer);
        out.push(finish(qs, qRaw, where, true));
        var next = rawSlides[ri + 1];
        var nextIsReveal = isObj(next) && trim(next.kind || next.type).toLowerCase() === "reveal";
        if (q.answer && !nextIsReveal) {
          var reveal = baseSlide(raw, "reveal", "keypoint");
          reveal.title = lang === "ar" ? "\u0627\u0644\u0625\u062C\u0627\u0628\u0629" : "Answer";
          reveal.claim = cleanText(q.answer, reveal.warnings, where + ".reveal");
          reveal.bullets = q.explanation ? [cleanText(q.explanation, reveal.warnings, where + ".reveal")] : [];
          reveal.revealOf = out.length - 1;
          var rRaw = clone(raw);
          rRaw.notes = q.explanation || "";
          rRaw.stats = [];
          rRaw.images = [];
          out.push(finish(reveal, rRaw, where + ".reveal", true));
        } else if (!q.answer) {
          qs.warnings.push(issue("question_without_answer", "Question has no answer; no reveal slide created.", { where }));
          warnings.push(qs.warnings[qs.warnings.length - 1]);
        }
        return;
      }
      var claims = arr(raw.claims).map(function(c) {
        return cleanText(isObj(c) ? c.text || c.claim : c, warnings, where + ".claims");
      }).filter(Boolean);
      var mainClaim = cleanText(raw.claim || raw.big || raw.keypoint || "", warnings, where);
      if (claims.length > 1) {
        warnings.push(issue("split_multi_claim", "Slide carried " + claims.length + " claims; split into one claim per slide.", { where }));
      } else if (claims.length === 1 && !mainClaim) {
        mainClaim = claims[0];
        claims = [];
      }
      var claimList = claims.length ? claims : [mainClaim];
      var allBullets = cleanList(raw.bullets || raw.items || raw.points, warnings, where + ".bullets");
      claimList.forEach(function(claim, ci) {
        var chunksOfBullets = [];
        var bulletsForClaim = ci === 0 ? allBullets : [];
        if (!bulletsForClaim.length) chunksOfBullets = [[]];
        else for (var b = 0; b < bulletsForClaim.length; b += tpl.maxBullets) {
          chunksOfBullets.push(bulletsForClaim.slice(b, b + tpl.maxBullets));
        }
        if (chunksOfBullets.length > 1) {
          warnings.push(issue("split_bullet_overflow", "Bullets exceeded template budget; continued on extra slide(s).", { where }));
        }
        chunksOfBullets.forEach(function(bullets, bi) {
          var isTitle = layout === "title" && ci === 0 && bi === 0;
          var isSummary = (layout === "summary" || kind === "summary") && ci === 0 && bi === 0;
          var slide = baseSlide(
            raw,
            isTitle ? "title" : isSummary ? "summary" : "content",
            isTitle ? "title" : isSummary ? "summary" : layout
          );
          slide.title = cleanText(raw.title || "", slide.warnings, where + ".title");
          if ((ci > 0 || bi > 0) && slide.title) slide.title += " (" + (ci + bi + 1) + ")";
          slide.claim = bi === 0 ? claim : "";
          if (slide.layout === "keypoint" && slide.claim) slide.big = slide.claim;
          slide.bullets = bullets.slice();
          var sRaw = clone(raw);
          if (ci > 0 || bi > 0) {
            sRaw.stats = [];
            sRaw.images = [];
            slide.items = [];
            slide.steps = [];
            slide.terms = [];
            slide.rows = [];
            slide.left = null;
            slide.right = null;
            slide.explanation = "";
          }
          out.push(finish(slide, sRaw, where, !isTitle && !isSummary));
        });
      });
    });
    var targetSlides = Number(opts.targetSlides) > 0 ? Math.round(Number(opts.targetSlides)) : 0;
    var maxSlidesCap = !targetSlides && Number(opts.maxSlides) > 0 ? Math.round(Number(opts.maxSlides)) : 0;
    if (maxSlidesCap) targetSlides = maxSlidesCap;
    if (!targetSlides) {
      var __tw = out.reduce(function(a, s2) {
        return a + countSlideWords(s2);
      }, 0);
      maxSlidesCap = Math.max(8, Math.min(60, Math.ceil(__tw / 80)));
      targetSlides = maxSlidesCap;
    }
    if (targetSlides) {
      var totalWords = out.reduce(function(a, s2) {
        return a + countSlideWords(s2);
      }, 0);
      var density = Math.ceil(totalWords / Math.max(1, targetSlides - 2));
      if (density > wordBudget) {
        warnings.push(issue(
          "exact_count_density",
          lang === "ar" ? "\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0645\u0637\u0644\u0648\u0628 " + targetSlides + " \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637: \u062A\u0628\u0642\u0649 \u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0627\u0644\u0643\u0644\u0645\u0627\u062A " + wordBudget + " \u0644\u0644\u0634\u0631\u064A\u062D\u0629\u060C \u0648\u0627\u0644\u0641\u0627\u0626\u0636 \u064A\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B \u0628\u062F\u0644 \u0631\u0641\u0639 \u0627\u0644\u0645\u064A\u0632\u0627\u0646\u064A\u0629 \u0623\u0648 \u062D\u0630\u0641 \u0627\u0644\u0646\u0635." : "Exact count " + targetSlides + ": the " + wordBudget + "-word slide budget stays; overflow moves to speaker notes instead of raising the budget or dropping text.",
          { target: targetSlides, budget: wordBudget, density }
        ));
      }
    }
    var preSplitLen = out.length;
    var preserveDeck = !!opts.userEdited || !!(opts.preserveCount && targetSlides && !maxSlidesCap && out.length === (out.some(function(s2) {
      return s2.kind === "summary";
    }) || verbatim ? targetSlides : targetSlides - 1));
    if (!preserveDeck) {
      var splitOut = [];
      out.forEach(function(s2, i) {
        splitOut.push.apply(splitOut, splitSlideWords(
          s2,
          { budget: wordBudget, lang, verbatim },
          warnings,
          "slides[" + i + "]"
        ));
      });
      out = splitOut;
    }
    if (targetSlides && !preserveDeck) {
      let dedupeEligible = function(s2) {
        return s2.kind === "content" || s2.kind === "question";
      }, serializeSlideLines = function(s2) {
        var lines = [];
        if (trim(s2.title)) lines.push(trim(s2.title));
        if (trim(s2.claim)) lines.push(trim(s2.claim));
        if (trim(s2.big) && trim(s2.big) !== trim(s2.claim)) lines.push(trim(s2.big));
        arr(s2.bullets).forEach(function(x) {
          lines.push(str(isObj(x) ? x.text || x.label : x));
        });
        arr(s2.items).forEach(function(x) {
          lines.push(str(isObj(x) ? (x.en || "") + " " + (x.ar || x.text || x.label || "") : x));
        });
        arr(s2.steps).forEach(function(x) {
          lines.push(str(isObj(x) ? (x.label || "") + (x.text ? ": " + x.text : "") : x));
        });
        arr(s2.terms).forEach(function(x) {
          lines.push(str(isObj(x) ? (x.term || "") + (x.def ? ": " + x.def : "") : x));
        });
        if (arr(s2.headers).length) lines.push(arr(s2.headers).join(" | "));
        arr(s2.rows).forEach(function(r) {
          lines.push(arr(r).join(" | "));
        });
        ["left", "right"].forEach(function(side) {
          var sd = s2[side];
          if (!isObj(sd)) return;
          if (trim(sd.title)) lines.push(trim(sd.title));
          arr(sd.items).forEach(function(x) {
            lines.push(str(isObj(x) ? (x.en || "") + " " + (x.ar || x.text || x.label || "") : x));
          });
          if (trim(sd.explanation)) lines.push(trim(sd.explanation));
        });
        if (trim(s2.explanation)) lines.push(trim(s2.explanation));
        return lines.map(trim).filter(Boolean);
      }, appendNotes = function(s2, lines) {
        var add = arr(lines).map(trim).filter(Boolean);
        if (add.length) s2.notes = (s2.notes ? s2.notes + "\n" : "") + add.join("\n");
      }, mergePair = function(a, b) {
        var absorbed = false;
        if (a.layout === "table" && b.layout === "table" && JSON.stringify(arr(a.headers)) === JSON.stringify(arr(b.headers))) {
          var roomRows = Math.max(0, COUNT_CAPS.rows - arr(a.rows).length);
          a.rows = arr(a.rows).concat(arr(b.rows).slice(0, roomRows));
          appendNotes(a, arr(b.rows).slice(roomRows).map(function(r) {
            return arr(r).join(" | ");
          }));
          absorbed = true;
        } else if (a.layout === "steps" && b.layout === "steps") {
          var roomSteps = Math.max(0, COUNT_CAPS.steps - arr(a.steps).length);
          a.steps = arr(a.steps).concat(arr(b.steps).slice(0, roomSteps));
          appendNotes(a, arr(b.steps).slice(roomSteps).map(function(x) {
            return (x.label || "") + (x.text ? ": " + x.text : "");
          }));
          absorbed = true;
        } else if (a.layout === "terms" && b.layout === "terms") {
          var roomTerms = Math.max(0, COUNT_CAPS.terms - arr(a.terms).length);
          a.terms = arr(a.terms).concat(arr(b.terms).slice(0, roomTerms));
          appendNotes(a, arr(b.terms).slice(roomTerms).map(function(x) {
            return (x.term || "") + (x.def ? ": " + x.def : "");
          }));
          absorbed = true;
        } else if (a.layout === "bilingual" && b.layout === "bilingual") {
          var roomItems = Math.max(0, COUNT_CAPS.items - arr(a.items).length);
          a.items = arr(a.items).concat(arr(b.items).slice(0, roomItems));
          appendNotes(a, arr(b.items).slice(roomItems).map(function(x) {
            return ((x.en || "") + " " + (x.ar || "")).trim();
          }));
          absorbed = true;
        }
        if (!absorbed) {
          var lines = serializeSlideLines(b);
          if (trim(a.title) && lines.length && lines[0] === trim(a.title)) lines = lines.slice(1);
          var room = Math.max(0, COUNT_CAPS.bullets - arr(a.bullets).length);
          a.bullets = arr(a.bullets).concat(lines.slice(0, room));
          appendNotes(a, lines.slice(room));
        } else {
          var rest = [];
          if (trim(b.claim)) rest.push(trim(b.claim));
          arr(b.bullets).forEach(function(x) {
            rest.push(str(isObj(x) ? x.text || x.label : x));
          });
          if (trim(b.explanation)) rest.push(trim(b.explanation));
          var roomB = Math.max(0, COUNT_CAPS.bullets - arr(a.bullets).length);
          a.bullets = arr(a.bullets).concat(rest.slice(0, roomB));
          appendNotes(a, rest.slice(roomB));
        }
        if (trim(b.notes)) appendNotes(a, [trim(b.notes)]);
        a.images = arr(a.images).concat(arr(b.images)).slice(0, 2);
        a.citations = arr(a.citations).concat(arr(b.citations));
        a.pg = arr(a.pg).concat(arr(b.pg));
        if (a.links && b.links) mergeLinks(a.links, b.links);
      }, pairAllowed = function(a, b, pass) {
        if (a.kind === "title" || b.kind === "title" || a.kind === "summary" || b.kind === "summary") return false;
        if (a.kind === "question" || b.kind === "question") return false;
        if (b.kind === "reveal") return false;
        if (a.kind === "reveal" && pass < 1) return false;
        return true;
      }, sentencesOf = function(text) {
        return str(text).split(/(?<=[.!?؟۔])\s+|\n+/).map(trim).filter(Boolean);
      }, splitSlideUp = function(s2) {
        var contTitle = trim(s2.title) + " (" + (lang === "ar" ? "\u062A\u0643\u0645\u0644\u0629" : "cont.") + ")";
        function cont(patch) {
          return Object.assign({}, s2, { images: [], stats: [], title: contTitle }, patch);
        }
        if (arr(s2.bullets).length >= 2) {
          var half = Math.ceil(arr(s2.bullets).length / 2);
          var c1 = cont({ bullets: arr(s2.bullets).slice(half), claim: "", big: "", items: [], steps: [], terms: [], rows: [], explanation: "" });
          s2.bullets = arr(s2.bullets).slice(0, half);
          return c1;
        }
        if (arr(s2.items).length >= 2) {
          var halfI = Math.ceil(arr(s2.items).length / 2);
          var c2 = cont({ items: arr(s2.items).slice(halfI), bullets: [], claim: "", explanation: "" });
          s2.items = arr(s2.items).slice(0, halfI);
          return c2;
        }
        if (arr(s2.steps).length >= 2) {
          var halfS = Math.ceil(arr(s2.steps).length / 2);
          var c3 = cont({ steps: arr(s2.steps).slice(halfS), bullets: [], claim: "" });
          s2.steps = arr(s2.steps).slice(0, halfS);
          return c3;
        }
        if (arr(s2.terms).length >= 2) {
          var halfT = Math.ceil(arr(s2.terms).length / 2);
          var c4 = cont({ terms: arr(s2.terms).slice(halfT), bullets: [], claim: "" });
          s2.terms = arr(s2.terms).slice(0, halfT);
          return c4;
        }
        if (arr(s2.rows).length >= 2) {
          var halfR = Math.ceil(arr(s2.rows).length / 2);
          var c5 = cont({ rows: arr(s2.rows).slice(halfR), bullets: [], claim: "" });
          s2.rows = arr(s2.rows).slice(0, halfR);
          return c5;
        }
        if (s2.layout === "compare" && isObj(s2.left) && isObj(s2.right) && Math.max(arr(s2.left.items).length, arr(s2.right.items).length) >= 2) {
          var halfL = Math.ceil(arr(s2.left.items).length / 2), halfRt = Math.ceil(arr(s2.right.items).length / 2);
          var c6 = cont({
            left: Object.assign({}, s2.left, { items: arr(s2.left.items).slice(halfL) }),
            right: Object.assign({}, s2.right, { items: arr(s2.right.items).slice(halfRt) }),
            bullets: [],
            claim: ""
          });
          s2.left = Object.assign({}, s2.left, { items: arr(s2.left.items).slice(0, halfL) });
          s2.right = Object.assign({}, s2.right, { items: arr(s2.right.items).slice(0, halfRt) });
          return c6;
        }
        var claimText = trim(s2.big) || trim(s2.claim);
        var sents = sentencesOf(claimText);
        if (sents.length >= 2) {
          var halfC = Math.ceil(sents.length / 2);
          var restSents = sents.slice(halfC);
          var c7 = cont({ layout: "bullets", bullets: restSents, claim: "", big: "", items: [], steps: [], terms: [], rows: [], explanation: "" });
          var keptClaim = sents.slice(0, halfC).join(" ");
          s2.claim = keptClaim;
          if (s2.layout === "keypoint") s2.big = keptClaim;
          return c7;
        }
        if (countWordsIn(claimText) >= 8) {
          var chunks = splitTextWords(claimText, Math.ceil(countWordsIn(claimText) / 2));
          if (chunks.length >= 2) {
            var c8 = cont({ layout: "bullets", bullets: [chunks.slice(1).join(" ")], claim: "", big: "", items: [], steps: [], terms: [], rows: [], explanation: "" });
            s2.claim = chunks[0];
            if (s2.layout === "keypoint") s2.big = chunks[0];
            return c8;
          }
        }
        var exSents = sentencesOf(s2.explanation);
        if (exSents.length >= 2) {
          var halfE = Math.ceil(exSents.length / 2);
          var c9 = cont({ layout: "bullets", bullets: exSents.slice(halfE), claim: "", big: "", items: [], steps: [], terms: [], rows: [], explanation: "" });
          s2.explanation = exSents.slice(0, halfE).join(" ");
          return c9;
        }
        if (arr(s2.bullets).length === 1 && countWordsIn(arr(s2.bullets)[0]) >= 8) {
          var bChunks = splitTextWords(str(arr(s2.bullets)[0]), Math.ceil(countWordsIn(arr(s2.bullets)[0]) / 2));
          if (bChunks.length >= 2) {
            var c10 = cont({ bullets: [bChunks.slice(1).join(" ")], claim: "", big: "", items: [], steps: [], terms: [], rows: [], explanation: "" });
            s2.bullets = [bChunks[0]];
            return c10;
          }
        }
        return null;
      };
      var deduped = [];
      out.forEach(function(s2) {
        if (s2.kind !== "content") return;
        var seenB = [];
        s2.bullets = arr(s2.bullets).filter(function(b) {
          var probe = { kind: "content", bullets: [str(isObj(b) ? b.text || b.label : b)] };
          var dup = seenB.some(function(prev) {
            var sim = slideSimilarity(prev, probe);
            return sim.jaccard >= 0.85 || sim.overlap >= 0.95 && Math.min(sim.sizeA, sim.sizeB) >= 5;
          });
          if (!dup) seenB.push(probe);
          return !dup;
        });
        var seenI = [];
        if (arr(s2.items).length) s2.items = arr(s2.items).filter(function(it) {
          var probe = { kind: "content", items: [it] };
          var dup = seenI.some(function(prev) {
            var sim = slideSimilarity(prev, probe);
            return sim.jaccard >= 0.85;
          });
          if (!dup) seenI.push(probe);
          return !dup;
        });
      });
      for (var oi = 0; oi < out.length; oi++) {
        var s = out[oi];
        if (!dedupeEligible(s)) {
          deduped.push(s);
          continue;
        }
        var dupOf = null;
        for (var di = 0; di < deduped.length; di++) {
          var d = deduped[di];
          if (!dedupeEligible(d) || d.kind !== s.kind) continue;
          if (isDuplicateSlide(d, s)) {
            dupOf = d;
            break;
          }
        }
        if (!dupOf) {
          deduped.push(s);
          continue;
        }
        if (s.kind === "question") {
          if (out[oi + 1] && out[oi + 1].kind === "reveal") oi++;
          continue;
        }
        var have = /* @__PURE__ */ Object.create(null);
        slideTextLines(dupOf).forEach(function(t) {
          have[trim(t).toLowerCase()] = true;
        });
        var uniqueLines = slideTextLines(s).filter(function(t) {
          return !have[trim(t).toLowerCase()];
        });
        arr(s.bullets).forEach(function(b) {
          var t = trim(str(isObj(b) ? b.text || b.label : b));
          if (t && !have[t.toLowerCase()] && arr(dupOf.bullets).length < COUNT_CAPS.bullets) {
            dupOf.bullets.push(b);
            have[t.toLowerCase()] = true;
          }
        });
        var noteLines = uniqueLines.filter(function(t) {
          return arr(dupOf.bullets).map(function(b) {
            return trim(str(isObj(b) ? b.text || b.label : b)).toLowerCase();
          }).indexOf(trim(t).toLowerCase()) < 0;
        });
        if (noteLines.length) dupOf.notes = (dupOf.notes ? dupOf.notes + "\n" : "") + noteLines.join("\n");
        dupOf.images = arr(dupOf.images).concat(arr(s.images)).slice(0, 2);
        dupOf.citations = arr(dupOf.citations).concat(arr(s.citations));
        dupOf.pg = arr(dupOf.pg).concat(arr(s.pg));
      }
      if (deduped.length < out.length) warnings.push(issue(
        "exact_count_dedupe",
        lang === "ar" ? "\u062F\u064F\u0645\u062C\u062A " + (out.length - deduped.length) + " \u0634\u0631\u064A\u062D\u0629 \u0645\u0643\u0631\u0631\u0629/\u0634\u0628\u0647 \u0645\u0643\u0631\u0631\u0629 (\u062A\u0634\u0627\u0628\u0647 \u22650.72 \u0623\u0648 \u0627\u062D\u062A\u0648\u0627\u0621 \u226590%) \u0641\u064A \u0646\u0638\u064A\u0631\u062A\u0647\u0627 \u0627\u0644\u0623\u063A\u0646\u0649 \u062F\u0648\u0646 \u0641\u0642\u062F\u0627\u0646 \u0646\u0642\u0627\u0637 \u0641\u0631\u064A\u062F\u0629 \u0648\u062F\u0648\u0646 \u062D\u0634\u0648." : "Merged " + (out.length - deduped.length) + " duplicate/near-duplicate slide(s) (similarity >= 0.72 or >=90% containment) into their richer counterpart, keeping unique lines, no filler.",
        {}
      ));
      out = deduped;
      var hasSummary = out.some(function(s2) {
        return s2.kind === "summary";
      });
      var desired = Math.max(1, targetSlides - (hasSummary || verbatim ? 0 : 1));
      for (var mergePass = 0; mergePass < 2 && out.length > desired; mergePass++) {
        var guardMerge = 0;
        while (out.length > desired && guardMerge++ < 1e4) {
          var bestI = -1, bestCost = Infinity;
          for (var mi = 0; mi < out.length - 1; mi++) {
            if (!pairAllowed(out[mi], out[mi + 1], mergePass)) continue;
            var cost = countSlideWords(out[mi]) + countSlideWords(out[mi + 1]);
            if (cost < bestCost) {
              bestCost = cost;
              bestI = mi;
            }
          }
          if (bestI < 0) break;
          mergePair(out[bestI], out[bestI + 1]);
          out.splice(bestI + 1, 1);
        }
      }
      if (out.length > desired) {
        warnings.push(issue(
          "exact_count_conflict_atomic",
          lang === "ar" ? "\u062A\u0639\u0630\u0651\u0631 \u0628\u0644\u0648\u063A " + targetSlides + " \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637 \u062F\u0648\u0646 \u0643\u0633\u0631 \u0623\u0632\u0648\u0627\u062C \u0633\u0624\u0627\u0644/\u0625\u062C\u0627\u0628\u0629 \u0630\u0631\u0651\u064A\u0629\u061B \u0623\u064F\u0628\u0642\u064A " + out.length + " \u0634\u0631\u064A\u062D\u0629 \u062D\u0641\u0627\u0638\u064B\u0627 \u0639\u0644\u0649 \u0633\u0644\u0627\u0645\u0629 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0628\u062F\u0644 \u062A\u0633\u0631\u064A\u0628 \u0627\u0644\u0625\u062C\u0627\u0628\u0627\u062A \u0623\u0648 \u062D\u0630\u0641\u0647\u0627." : "Could not reach exactly " + targetSlides + " slides without breaking atomic question/reveal pairs; kept " + out.length + " slides rather than leaking or dropping answers.",
          { target: targetSlides, got: out.length }
        ));
      }
      var guardSplit = 0;
      while (!maxSlidesCap && out.length < desired && guardSplit++ < 1e3) {
        var li = -1, lw = -1;
        out.forEach(function(s2, i) {
          if (s2.kind !== "content" || s2.layout === "image") return;
          var w = countSlideWords(s2);
          if (w > lw) {
            lw = w;
            li = i;
          }
        });
        if (li < 0) break;
        var contSlide = splitSlideUp(out[li]);
        if (!contSlide) {
          var progressed = false;
          for (var si = 0; si < out.length; si++) {
            if (out[si].kind !== "content" || out[si].layout === "image") continue;
            contSlide = splitSlideUp(out[si]);
            if (contSlide) {
              li = si;
              progressed = true;
              break;
            }
          }
          if (!progressed) break;
        }
        out.splice(li + 1, 0, contSlide);
      }
      if (!maxSlidesCap && out.length < desired) {
        warnings.push(issue(
          "exact_count_unreachable",
          lang === "ar" ? "\u062A\u0639\u0630\u0651\u0631 \u0628\u0644\u0648\u063A " + targetSlides + " \u0634\u0631\u064A\u062D\u0629 \u0628\u0627\u0644\u0636\u0628\u0637: \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0644\u0627 \u064A\u0643\u0641\u064A \u0644\u062A\u0642\u0633\u064A\u0645\u0627\u062A \u062D\u0642\u064A\u0642\u064A\u0629 \u0625\u0636\u0627\u0641\u064A\u0629 \u062F\u0648\u0646 \u062D\u0634\u0648 \u0645\u062E\u062A\u0644\u0642\u061B \u0623\u064F\u0646\u062A\u062C " + out.length + " \u0634\u0631\u064A\u062D\u0629." : "Could not reach exactly " + targetSlides + " slides: the content does not support more real splits without invented filler; produced " + out.length + ".",
          { target: targetSlides, got: out.length }
        ));
      }
    }
    function enforceSlideCaps(s2) {
      if (s2.kind === "title" || s2.kind === "summary" || s2.kind === "question") return 0;
      var moved = 0;
      function addNotes(lines) {
        var add = arr(lines).map(trim).filter(Boolean);
        if (add.length) {
          s2.notes = (s2.notes ? s2.notes + "\n" : "") + add.join("\n");
          moved += add.length;
        }
      }
      function sentsOf(text) {
        return str(text).split(/(?<=[.!?؟۔])\s+|\n+/).map(trim).filter(Boolean);
      }
      while (arr(s2.bullets).length > COUNT_CAPS.bullets) addNotes([str(s2.bullets.pop())]);
      while (arr(s2.items).length > COUNT_CAPS.items) {
        var it = s2.items.pop();
        addNotes([((it.en || "") + " " + (it.ar || it.text || "")).trim()]);
      }
      while (arr(s2.steps).length > COUNT_CAPS.steps) {
        var st = s2.steps.pop();
        addNotes([((st.label || "") + (st.text ? ": " + st.text : "")).trim()]);
      }
      while (arr(s2.terms).length > COUNT_CAPS.terms) {
        var tm = s2.terms.pop();
        addNotes([((tm.term || "") + (tm.def ? ": " + tm.def : "")).trim()]);
      }
      while (arr(s2.rows).length > COUNT_CAPS.rows) addNotes([arr(s2.rows.pop()).join(" | ")]);
      var guard = 0;
      while (countSlideWords(s2) > wordBudget && guard++ < 300) {
        if (arr(s2.bullets).length > 1) {
          addNotes([str(s2.bullets.pop())]);
          continue;
        }
        if (arr(s2.items).length > 1) {
          var it2 = s2.items.pop();
          addNotes([((it2.en || "") + " " + (it2.ar || it2.text || "")).trim()]);
          continue;
        }
        if (arr(s2.steps).length > 1) {
          var st2 = s2.steps.pop();
          addNotes([((st2.label || "") + (st2.text ? ": " + st2.text : "")).trim()]);
          continue;
        }
        if (arr(s2.terms).length > 1) {
          var tm2 = s2.terms.pop();
          addNotes([((tm2.term || "") + (tm2.def ? ": " + tm2.def : "")).trim()]);
          continue;
        }
        if (arr(s2.rows).length > 1) {
          addNotes([arr(s2.rows.pop()).join(" | ")]);
          continue;
        }
        var progressed2 = false;
        if (trim(s2.explanation)) {
          var exSents = sentsOf(s2.explanation);
          if (exSents.length > 1) {
            addNotes([exSents.pop()]);
            s2.explanation = exSents.join(" ");
            progressed2 = true;
          } else {
            var exWords = splitTextWords(s2.explanation, Math.max(4, wordBudget - (countSlideWords(s2) - countWordsIn(s2.explanation))));
            if (exWords.length > 1) {
              addNotes(exWords.slice(1));
              s2.explanation = exWords[0];
              progressed2 = true;
            }
          }
          if (progressed2) continue;
        }
        var claimText = trim(s2.big) || trim(s2.claim);
        if (claimText) {
          var other = countSlideWords(s2) - countWordsIn(claimText) - (trim(s2.big) && trim(s2.claim) && trim(s2.big) !== trim(s2.claim) ? countWordsIn(s2.claim) : 0);
          var roomW = Math.max(4, wordBudget - other);
          var cSents = sentsOf(claimText);
          if (cSents.length > 1) {
            var kept = [], keptW = 0;
            for (var ci = 0; ci < cSents.length; ci++) {
              var cw = countWordsIn(cSents[ci]);
              if (kept.length && keptW + cw > roomW) break;
              kept.push(cSents[ci]);
              keptW += cw;
            }
            if (kept.length < cSents.length) {
              addNotes(cSents.slice(kept.length));
              s2.claim = kept.join(" ");
              if (s2.layout === "keypoint") s2.big = s2.claim;
              progressed2 = true;
            }
          } else {
            var cChunks = splitTextWords(claimText, roomW);
            if (cChunks.length > 1) {
              addNotes(cChunks.slice(1));
              s2.claim = cChunks[0];
              if (s2.layout === "keypoint") s2.big = s2.claim;
              progressed2 = true;
            }
          }
          if (progressed2) continue;
        }
        if (arr(s2.bullets).length === 1) {
          var bText = str(s2.bullets[0]);
          var bOther = countSlideWords(s2) - countWordsIn(bText);
          var bChunks = splitTextWords(bText, Math.max(4, wordBudget - bOther));
          if (bChunks.length > 1) {
            addNotes(bChunks.slice(1));
            s2.bullets = [bChunks[0]];
            continue;
          }
        }
        break;
      }
      return moved;
    }
    var overflowMoved = 0;
    if (!opts.userEdited) out.forEach(function(s2) {
      overflowMoved += enforceSlideCaps(s2);
    });
    if (overflowMoved) {
      warnings.push(issue(
        "overflow_to_notes",
        lang === "ar" ? "\u0646\u064F\u0642\u0644 " + overflowMoved + " \u0639\u0646\u0635\u0631\u064B\u0627 \u0641\u0627\u0626\u0636\u064B\u0627 \u0625\u0644\u0649 \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B \u062D\u0641\u0627\u0638\u064B\u0627 \u0639\u0644\u0649 \u0633\u0642\u0641 " + wordBudget + " \u0643\u0644\u0645\u0629 \u0648" + COUNT_CAPS.bullets + " \u0646\u0642\u0627\u0637 \u0644\u0644\u0634\u0631\u064A\u062D\u0629 \u062F\u0648\u0646 \u062D\u0630\u0641 \u0623\u064A \u0646\u0635." : "Moved " + overflowMoved + " overflowing item(s) to speaker notes to hold the " + wordBudget + "-word / " + COUNT_CAPS.bullets + "-point slide caps without dropping text.",
        { moved: overflowMoved }
      ));
    }
    out.forEach(function(s2) {
      s2.wordCount = countSlideWords(s2);
      s2.visualAudit = slideVisualAudit(s2);
      if (!verbatim) s2.visualAudit.issues.forEach(function(vi) {
        var vmsg2 = lang === "ar" ? "\u0628\u0648\u0627\u0628\u0629 \u0628\u0635\u0631\u064A\u0629: " + ({
          low_contrast: "\u062A\u0628\u0627\u064A\u0646 \u0645\u0646\u062E\u0641\u0636 (" + vi.ratio + ":1\u060C \u064A\u0644\u0632\u0645 4.5:1 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644)",
          small_font: "\u062E\u0637 \u0635\u063A\u064A\u0631 \u0645\u0642\u062F\u0651\u0631 (" + vi.estFontPt + "pt) \u2014 \u0642\u0633\u0651\u0645 \u0627\u0644\u0634\u0631\u064A\u062D\u0629",
          long_title: "\u0639\u0646\u0648\u0627\u0646 \u0637\u0648\u064A\u0644 (" + vi.chars + " \u062D\u0631\u0641\u064B\u0627)",
          long_bullet: "\u0646\u0642\u0637\u0629 \u0637\u0648\u064A\u0644\u0629 (" + vi.chars + " \u062D\u0631\u0641\u064B\u0627) \u2014 \u0627\u062E\u062A\u0635\u0631\u0647\u0627",
          image_missing_alt: "\u0635\u0648\u0631\u0629 \u0628\u0644\u0627 \u0646\u0635 \u0628\u062F\u064A\u0644 (alt)"
        }[vi.code] || vi.code) : "Visual gate: " + vi.code + (vi.ratio ? " (" + vi.ratio + ":1, need >= 4.5:1)" : "") + (vi.estFontPt ? " (est. " + vi.estFontPt + "pt)" : "");
        var w2 = issue(vi.code, vmsg2, { title: s2.title || null });
        s2.warnings.push(w2);
        warnings.push(w2);
      });
      if (s2.kind !== "content") return;
      s2.visualStatus = slideHasVisual(s2) ? "present" : "missing";
      if (s2.visualStatus === "missing" && !verbatim) {
        var vmsg = lang === "ar" ? "\u0628\u0648\u0627\u0628\u0629 \u0628\u0635\u0631\u064A\u0629: \u0634\u0631\u064A\u062D\u0629 \u0645\u062D\u062A\u0648\u0649 \u0628\u0644\u0627 \u0639\u0646\u0635\u0631 \u0628\u0635\u0631\u064A (\u0635\u0648\u0631\u0629/\u062C\u062F\u0648\u0644/\u0645\u0642\u0627\u0631\u0646\u0629/\u062E\u0637\u0648\u0627\u062A) \u2014 \u0623\u0636\u0641 \u0639\u0646\u0635\u0631\u064B\u0627 \u0628\u0635\u0631\u064A\u064B\u0627 \u0623\u0648 \u0631\u0627\u062C\u0639\u0647\u0627." : "Visual gate: content slide has no visual element (image/table/compare/steps) \u2014 add one or review it.";
        var viss = issue("missing_visual", vmsg, { title: s2.title || null });
        s2.warnings.push(viss);
        warnings.push(viss);
      }
    });
    var summaryIdx = -1;
    out.forEach(function(s2, i) {
      if (s2.kind === "summary") summaryIdx = i;
    });
    var summary;
    if (summaryIdx >= 0 && !opts.userEdited) {
      summary = out.splice(summaryIdx, 1)[0];
    } else if (verbatim || opts.userEdited) {
      summary = null;
    } else {
      summary = baseSlide({}, "summary", "summary");
      summary.title = lang === "ar" ? "\u0627\u0644\u062E\u0644\u0627\u0635\u0629 \u0648\u0627\u0644\u0631\u0648\u0627\u0628\u0637" : "Summary & links";
      summary.notes = lang === "ar" ? "\u0631\u0627\u062C\u0639 \u0627\u0644\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u0644\u0644\u062A\u062B\u0628\u064A\u062A." : "Use the links below to consolidate.";
      summary.citationStatus = "summary";
      warnings.push(issue("summary_slide_added", "Summary slide added with deck links."));
    }
    if (!summary) {
      var vtitle = cleanText(deck.title || out[0] && out[0].title || "", warnings, "deck.title");
      var vPairs = finalGate(out);
      return {
        title: vtitle,
        templateMode: mode,
        template: tpl,
        lang,
        slides: out,
        variety: deckVarietyAudit(out),
        summary: { links: deckLinks, slideIndex: -1 },
        duplicatePairs: vPairs,
        exactTarget: explicitTarget || null,
        warnings,
        errors,
        valid: errors.length === 0
      };
    }
    summary.links = mergeLinks(normalizeLinks(summary.links), deckLinks);
    var linkLines = [];
    summary.links.flashcards.forEach(function(e) {
      linkLines.push((lang === "ar" ? "\u0628\u0637\u0627\u0642\u0629: " : "Flashcard: ") + (e.label || e.id));
    });
    summary.links.exam.forEach(function(e) {
      linkLines.push((lang === "ar" ? "\u0627\u0645\u062A\u062D\u0627\u0646: " : "Exam: ") + (e.label || e.id));
    });
    summary.links.anatomy.forEach(function(e) {
      linkLines.push((lang === "ar" ? "\u062A\u0634\u0631\u064A\u062D: " : "Anatomy: ") + (e.label || e.id));
    });
    linkLines.forEach(function(line) {
      if (summary.bullets.indexOf(line) < 0) summary.bullets.push(line);
    });
    if (summary.bullets.length < COUNT_CAPS.bullets) {
      var seenRecap = {};
      summary.bullets.forEach(function(b) {
        seenRecap[trim(b).toLowerCase()] = true;
      });
      out.forEach(function(s2) {
        if (summary.bullets.length >= COUNT_CAPS.bullets) return;
        if (s2.kind !== "content" && s2.kind !== "reveal") return;
        var line = trim(s2.claim) || trim(s2.big) || trim(arr(s2.bullets)[0] || "") || trim(s2.title);
        if (!line) return;
        if (line.length > 110) line = line.slice(0, 107).trim() + "\u2026";
        var key = line.toLowerCase();
        if (seenRecap[key]) return;
        if (countSlideWords(summary) + countWordsIn(line) > Math.max(20, wordBudget - 5)) return;
        seenRecap[key] = true;
        summary.bullets.push(line);
      });
    }
    if (!linkCount(summary.links)) {
      summary.warnings.push(issue("missing_summary_links", "Summary has no flashcard/exam/anatomy links yet."));
      warnings.push(summary.warnings[summary.warnings.length - 1]);
    }
    summary.wordCount = countSlideWords(summary);
    summary.visualAudit = slideVisualAudit(summary);
    out.push(summary);
    var variety = deckVarietyAudit(out);
    if (!verbatim) variety.issues.forEach(function(vi) {
      warnings.push(issue(vi.code, lang === "ar" ? "\u0628\u0648\u0627\u0628\u0629 \u062A\u0646\u0648\u0639: " + ({
        monotonous_layout: "\u0642\u0648\u0627\u0644\u0628 \u0631\u062A\u064A\u0628\u0629 (" + vi.distinct + " \u062A\u062E\u0637\u064A\u0637 \u0641\u0642\u0637 \u0644\u0640" + vi.slides + " \u0634\u0631\u064A\u062D\u0629) \u2014 \u0646\u0648\u0651\u0639 \u0627\u0644\u062A\u062E\u0637\u064A\u0637\u0627\u062A",
        layout_run: vi.run + " \u0634\u0631\u0627\u0626\u062D \u0645\u062A\u062A\u0627\u0644\u064A\u0629 \u0628\u0646\u0641\u0633 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u2014 \u0627\u0643\u0633\u0631 \u0627\u0644\u0631\u062A\u0627\u0628\u0629",
        low_visual_coverage: "\u062A\u063A\u0637\u064A\u0629 \u0628\u0635\u0631\u064A\u0629 \u0645\u0646\u062E\u0641\u0636\u0629 (" + Math.round(vi.coverage * 100) + "%) \u2014 \u0623\u0636\u0641 \u0635\u0648\u0631 BodyParts3D/\u062C\u062F\u0627\u0648\u0644/\u0645\u0642\u0627\u0631\u0646\u0627\u062A",
        non_bp3d_anatomy_image: "\u0635\u0648\u0631\u0629 \u062A\u0634\u0631\u064A\u062D \u0644\u064A\u0633\u062A \u0645\u0646 BodyParts3D \u2014 \u0645\u0631\u0641\u0648\u0636\u0629"
      }[vi.code] || vi.code) : "Variety gate: " + vi.code));
    });
    var title = cleanText(deck.title || out[0] && out[0].title || "", warnings, "deck.title");
    var finalPairs = finalGate(out);
    return {
      title,
      templateMode: mode,
      template: tpl,
      variety,
      duplicatePairs: finalPairs,
      exactTarget: explicitTarget || null,
      lang,
      slides: out,
      summary: { links: summary.links, slideIndex: out.length - 1 },
      warnings,
      errors,
      valid: errors.length === 0
    };
  }
  function validateDeck(input, opts) {
    var normalized = normalizeDeck(input, opts);
    var problems = normalized.errors.concat(normalized.warnings);
    return { valid: normalized.valid, problems, slideCount: normalized.slides.length, templateMode: normalized.templateMode };
  }
  var TRANSITIONS = { fade: "fade", push: "push", wipe: "wipe", cover: "cover", none: "none" };
  function transitionXml(mode, opts) {
    opts = opts || {};
    var m = trim(mode).toLowerCase();
    if (TEMPLATE_MODES[trim(mode).toUpperCase()] && m.length === 1) {
      m = TEMPLATE_MODES[trim(mode).toUpperCase()].transition;
    }
    if (!Object.prototype.hasOwnProperty.call(TRANSITIONS, m)) {
      throw new TypeError('ApexStudio.transitionXml: unknown transition "' + str(mode) + '" (expected fade|push|wipe|cover|none or template A|B|C|D|E|F)');
    }
    if (m === "none") return "";
    var spd = ["slow", "med", "fast"].indexOf(trim(opts.speed).toLowerCase()) >= 0 ? trim(opts.speed).toLowerCase() : "med";
    var dir = ["l", "r", "u", "d"].indexOf(trim(opts.dir).toLowerCase()) >= 0 ? trim(opts.dir).toLowerCase() : "l";
    var inner;
    if (m === "fade") inner = '<p:fade thruBlk="' + (opts.thruBlack === false ? "0" : "1") + '"/>';
    else inner = "<p:" + m + ' dir="' + dir + '"/>';
    return '<p:transition spd="' + spd + '">' + inner + "</p:transition>";
  }
  function validShapeIds(shapeIds) {
    var seen = {}, out = [];
    arr(shapeIds).forEach(function(id) {
      var n = Number(id);
      if (!Number.isInteger(n) || n <= 0) {
        throw new TypeError('ApexStudio.timingXml: shape ids must be positive integers, got "' + str(id) + '"');
      }
      if (!seen[n]) {
        seen[n] = true;
        out.push(n);
      }
    });
    return out;
  }
  function timingXml(shapeIds, opts) {
    opts = opts || {};
    var groupList = null;
    if (Array.isArray(opts.groups) && opts.groups.length) {
      groupList = opts.groups.map(function(g) {
        return {
          ids: validShapeIds(g && g.ids),
          filter: trim(g && g.filter) || "fade",
          dur: Math.max(50, Math.min(1e4, Math.round(Number(g && g.dur)) || 500))
        };
      }).filter(function(g) {
        return g.ids.length;
      });
      if (!groupList.length) return "";
    }
    var ids = groupList ? groupList.reduce(function(a, g) {
      return a.concat(g.ids);
    }, []) : validShapeIds(shapeIds);
    if (!ids.length) return "";
    var dur = Math.max(50, Math.min(1e4, Math.round(Number(opts.dur)) || 500));
    var nextId = 1;
    function nid() {
      return nextId++;
    }
    var rootId = nid(), seqId = nid();
    var auto = opts.auto === true;
    var revealList = groupList || ids.map(function(spid) {
      return { ids: [spid], filter: "fade", dur };
    });
    var clock = 0;
    var groups = revealList.map(function(grp, gi) {
      var parId = nid(), innerParId = nid();
      var delay = clock;
      clock += Math.round(grp.dur * 0.72);
      var effects = grp.ids.map(function(spid) {
        var effectId = nid(), setId = nid(), animId = nid();
        return '<p:par><p:cTn id="' + effectId + '" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="' + (auto ? "withEffect" : "clickEffect") + '"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="' + setId + '" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cTn><p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set><p:animEffect transition="in" filter="' + escapeXml(grp.filter) + '"><p:cBhvr><p:cTn id="' + animId + '" dur="' + grp.dur + '"/><p:tgtEl><p:spTgt spid="' + spid + '"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>';
      }).join("");
      return '<p:par><p:cTn id="' + parId + '" fill="hold">' + (auto ? '<p:stCondLst><p:cond delay="' + delay + '"/></p:stCondLst>' : '<p:stCondLst><p:cond delay="indefinite" evt="onClick"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:stCondLst>') + '<p:childTnLst><p:par><p:cTn id="' + innerParId + '" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>' + effects + "</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>";
    }).join("");
    return '<p:timing><p:tnLst><p:par><p:cTn id="' + rootId + '" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="' + seqId + '" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' + groups + '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
  }
  function shapeIdsFromXml(slideXml) {
    var ids = [], seen = {}, re = /<p:cNvPr\s+id="(\d+)"/g, m;
    var xml = str(slideXml);
    while ((m = re.exec(xml)) !== null) {
      var n = Number(m[1]);
      if (n > 1 && !seen[n]) {
        seen[n] = true;
        ids.push(n);
      }
    }
    return ids;
  }
  function injectSlideAnimation(slideXml, opts) {
    opts = opts || {};
    var xml = str(slideXml);
    if (xml.indexOf("</p:sld>") < 0) {
      throw new TypeError("ApexStudio.injectSlideAnimation: expected a complete <p:sld> part");
    }
    var transition = opts.transition != null ? transitionXml(opts.transition, opts) : "";
    var shapeIds = opts.shapeIds != null ? opts.shapeIds : opts.animate === "all" ? shapeIdsFromXml(xml) : [];
    var timing = timingXml(shapeIds, opts);
    xml = xml.replace(/<p:transition[\s\S]*?<\/p:transition>/, "").replace(/<p:timing>[\s\S]*?<\/p:timing>/, "");
    return xml.replace("</p:sld>", transition + timing + "</p:sld>");
  }
  function buildCitedExcerpt(text, query, opts) {
    opts = opts || {};
    var maxChars = opts.maxChars != null && isFinite(Number(opts.maxChars)) ? Math.max(0, Math.min(12e3, Math.floor(Number(opts.maxChars)))) : 6e3;
    var src = String(text || "");
    var pages = [];
    var re = /\[(?:صفحة|page)\s*([0-9\u0660-\u0669\u06F0-\u06F9]+)\]|(?:^|\n)[ \t]*(?:-{2,}[ \t]*)?(?:صفحة|page)\s*([0-9\u0660-\u0669\u06F0-\u06F9]+)[ \t]*(?:-{2,}|:)/gi, m, last = null;
    while (m = re.exec(src)) {
      if (last) last.end = m.index;
      var pn = Number(normalizeSearchText(m[1] || m[2]));
      last = { page: pn > 0 ? pn : null, start: re.lastIndex, end: src.length };
      pages.push(last);
    }
    if (!pages.length) pages = [{ page: null, start: 0, end: src.length }];
    var q = normalizeSearchText(query || "").split(/\s+/).filter(function(w) {
      return w.length > 2;
    });
    var qStems = tokenize(query || "");
    var scored = pages.map(function(pg) {
      var body = src.slice(pg.start, pg.end);
      var low = normalizeSearchText(body), score = 0;
      q.forEach(function(w) {
        var i2 = low.indexOf(w);
        while (i2 >= 0) {
          score++;
          i2 = low.indexOf(w, i2 + w.length);
        }
      });
      if (!score && qStems.length) {
        var bodyStems = {};
        tokenize(body).forEach(function(t) {
          bodyStems[t] = 1;
        });
        qStems.forEach(function(t) {
          if (bodyStems[t]) score++;
        });
      }
      return { page: pg.page, body: body.trim(), score };
    }).filter(function(x) {
      return x.body;
    });
    scored.sort(function(a, b) {
      return b.score - a.score;
    });
    var chosen = q.length && scored.some(function(x) {
      return x.score > 0;
    }) ? scored.filter(function(x) {
      return x.score > 0;
    }) : scored.slice(0, 3);
    var out = [], used = 0;
    for (var i = 0; i < chosen.length && used < maxChars; i++) {
      var room = maxChars - used;
      var chunk = chosen[i].body.slice(0, room);
      if (/[\uD800-\uDBFF]$/.test(chunk)) chunk = chunk.slice(0, -1);
      out.push({ page: chosen[i].page, text: chunk, citation: chosen[i].page ? "\u0635\u0641\u062D\u0629 " + chosen[i].page : "\u0628\u062F\u0648\u0646 \u062A\u0631\u0642\u064A\u0645 \u0635\u0641\u062D\u0627\u062A \u0641\u064A \u0627\u0644\u0646\u0635 \u0627\u0644\u0645\u0633\u062A\u062E\u0631\u062C" });
      used += chunk.length;
    }
    return {
      excerpts: out,
      totalChars: used,
      maxChars,
      requiresApproval: true,
      autoSend: false,
      note: "\u0645\u0642\u062A\u0637\u0641\u0627\u062A \u0635\u063A\u064A\u0631\u0629 \u0641\u0642\u0637 \u0645\u0639 \u0623\u0631\u0642\u0627\u0645 \u0635\u0641\u062D\u0627\u062A\u061B \u0644\u0627 \u064A\u064F\u0631\u0641\u0639 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u0648\u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0634\u064A\u0621 \u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629 \u0641\u0627\u0631\u0633."
    };
  }
  var api = {
    VERSION,
    normalizeSource,
    chunkSource,
    makeCitation,
    openTarget,
    validateCitation,
    formatLocator,
    formatTime,
    searchChunks,
    normalizeSearchText,
    linkProposal,
    STUDIO_OUTPUT_KINDS,
    buildStudioOutput,
    validateStudioOutput,
    approveStudioOutput,
    rejectStudioOutput,
    MEDIA_LIMITS,
    analyzeLearning,
    LEARNING_EVIDENCE_THRESHOLD,
    learningIdFor,
    buildLearningLoop,
    deriveBinaryManifest,
    OPEN_EXPORT_STORES,
    OPEN_EXPORT_LIMITS,
    stripOpenSecrets,
    buildOpenExport,
    validateOpenExport,
    previewOpenImport,
    planOpenImport,
    BENCHMARK_CRITERIA,
    BENCHMARK_TASKS,
    createBenchmarkRun,
    recordBenchmarkScore,
    scoreBenchmark,
    benchmarkPacket,
    hasPlaceholder,
    stripPlaceholders,
    TEMPLATE_MODES,
    DEFAULT_TEMPLATE_MODE,
    normalizeTemplateMode,
    fusedSceneSvg,
    sourceScene,
    ensureContrast: sceneEnsureContrast,
    onColor: sceneOnColor,
    slideWordSet,
    slideSimilarity,
    duplicatePairs,
    extractSlideFeatures,
    normalizeDeck,
    validateDeck,
    countSlideWords,
    MAX_SLIDE_WORDS,
    COUNT_CAPS,
    slideHasVisual,
    contrastRatio,
    slideVisualAudit,
    deckVarietyAudit,
    validateAnatomyImage,
    isAnatomyImage,
    ANATOMY_ASSETS,
    ANATOMY_ATTRIBUTION,
    anatomyAsset,
    anatomySlide,
    ANATOMY_SUBJECTS,
    anatomyCatalog,
    normalizeAnatomySubject,
    TRANSITIONS,
    transitionXml,
    timingXml,
    shapeIdsFromXml,
    injectSlideAnimation,
    escapeXml,
    buildCitedExcerpt
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (global) {
    global.ApexStudio = api;
    global.ApexSourceEngine = api;
  }
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
