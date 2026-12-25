(function(global) {
  "use strict";
  function prepScale(w, h, target) {
    target = target || 2200;
    var m = Math.max(w || 1, h || 1);
    return Math.max(0.2, Math.min(3, target / m));
  }
  function ocrScore(conf, text) {
    var letters = String(text || "").replace(/[^\p{L}\p{N}]/gu, "").length;
    if (!letters) return 0;
    var c = Math.max(0, Math.min(100, Number(conf) || 0));
    return c * c * Math.min(400, letters);
  }
  function pickOrientation(probes) {
    var best = { angle: 0, score: -1 };
    (probes || []).forEach(function(p) {
      var s = ocrScore(p.conf, p.text);
      if (s > best.score) best = { angle: (p.angle % 360 + 360) % 360, score: s };
    });
    return best;
  }
  function projectionAxis(gray, w, h) {
    if (!gray || !w || !h) return { axis: "h", rowVar: 0, colVar: 0 };
    var rows = new Float64Array(h), cols = new Float64Array(w), ink = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (gray[y * w + x] < 140) {
        rows[y]++;
        cols[x]++;
        ink++;
      }
    }
    if (!ink) return { axis: "h", rowVar: 0, colVar: 0 };
    function cv(a, n, mean) {
      var v = 0;
      for (var i = 0; i < n; i++) {
        var d = a[i] / mean - 1;
        v += d * d;
      }
      return v / n;
    }
    var rowVar = cv(rows, h, ink / h), colVar = cv(cols, w, ink / w);
    return { axis: rowVar >= colVar ? "h" : "v", rowVar, colVar };
  }
  function orientationCandidates(axis, manual) {
    if (manual != null && manual !== "auto") return [(Number(manual) % 360 + 360) % 360];
    return axis === "v" ? [90, 270, 0, 180] : [0, 180, 90, 270];
  }
  function rotateBoxBack(box, angle) {
    var x0 = box[0], y0 = box[1], x1 = box[2], y1 = box[3];
    var a = (angle % 360 + 360) % 360;
    if (a === 90) return [y0, 1 - x1, y1, 1 - x0];
    if (a === 180) return [1 - x1, 1 - y1, 1 - x0, 1 - y0];
    if (a === 270) return [1 - y1, x0, 1 - y0, x1];
    return [x0, y0, x1, y1];
  }
  function ocrErrorAr(kind) {
    var M = {
      network: "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0643 OCR \u0623\u0648 \u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0644\u063A\u0629. \u0623\u0648\u0644 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u064A\u062D\u062A\u0627\u062C \u0625\u0646\u062A\u0631\u0646\u062A \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u062B\u0645 \u062A\u064F\u062E\u0632\u064E\u0651\u0646 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0648\u062A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0646\u062A. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627.",
      engine: "\u062A\u0639\u0630\u0651\u0631 \u062A\u0634\u063A\u064A\u0644 \u0645\u062D\u0631\u0643 OCR \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632. \u0623\u063A\u0644\u0642 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u0627\u062A \u0627\u0644\u062B\u0642\u064A\u0644\u0629 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627\u060C \u0623\u0648 \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u0635\u063A\u0631.",
      lang: "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0645\u0644\u0641\u0627\u062A \u0644\u063A\u0629 OCR (\u0639\u0631\u0628\u064A/\u0625\u0646\u062C\u0644\u064A\u0632\u064A). \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0641\u064A \u0623\u0648\u0644 \u0645\u0631\u0629 \u062B\u0645 \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627.",
      cancelled: "\u0623\u064F\u0644\u063A\u064A \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635 \u0628\u0637\u0644\u0628\u0643. \u0644\u0645 \u064A\u064F\u062D\u0641\u0638 \u0634\u064A\u0621.",
      timeout: "\u0637\u0627\u0644 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635 \u0623\u0643\u062B\u0631 \u0645\u0646 \u0627\u0644\u0644\u0627\u0632\u0645 \u0641\u0623\u064F\u0648\u0642\u0641. \u062C\u0631\u0651\u0628 \u0635\u0641\u062D\u0629 \u0648\u0627\u062D\u062F\u0629 \u0623\u0648 \u0635\u0648\u0631\u0629 \u0623\u0648\u0636\u062D/\u0623\u0635\u063A\u0631.",
      empty: "\u0644\u0645 \u064A\u064F\u0639\u062B\u0631 \u0639\u0644\u0649 \u0646\u0635 \u0645\u0642\u0631\u0648\u0621 \u0641\u064A \u0627\u0644\u0635\u0648\u0631\u0629. \u062C\u0631\u0651\u0628 \u0627\u062A\u062C\u0627\u0647\u064B\u0627 \u064A\u062F\u0648\u064A\u064B\u0627 \u0622\u062E\u0631 \u0623\u0648 \u0635\u0648\u0631\u0629 \u0623\u0648\u0636\u062D \u0628\u0625\u0636\u0627\u0621\u0629 \u0623\u0641\u0636\u0644.",
      unknown: "\u0641\u0634\u0644 \u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0646\u0635 \u0644\u0633\u0628\u0628 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627\u060C \u0648\u0625\u0646 \u062A\u0643\u0631\u0631 \u062C\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u062E\u0631\u0649."
    };
    return M[kind] || M.unknown;
  }
  var EN_WORDS = "the of and in to is are was were be been with for on at by from as an a this that it its or not no yes patient patients disease diseases treatment diagnosis clinical symptoms symptom sign signs pain fever blood pressure heart lung lungs liver kidney kidneys brain nerve nerves muscle muscles bone bones joint joints skin artery arteries vein veins cell cells tissue infection infections bacteria virus viral cancer tumor tumors diabetes hypertension asthma pneumonia fracture fractures surgery surgical medicine medical anatomy physiology pathology pharmacology biochemistry histology embryology microbiology immunology acute chronic severe mild moderate normal abnormal increased decreased increase decrease function functions system systems body human health care hospital doctor doctors student students study studies exam exams question questions answer answers chapter chapters page pages figure figures table tables example examples note notes important common rare cause causes effect effects result results development growth structure structures surface surfaces region regions part parts type types level levels rate rates age ages year years day days time times arterial venous cardiac pulmonary renal hepatic cerebral spinal cranial thoracic abdominal pelvic femoral humeral radial ulnar tibial fibular cervical lumbar sacral dorsal ventral medial lateral anterior posterior superior inferior proximal distal superficial deep external internal left right upper lower first second third inflammation inflammatory deficiency syndrome disorder disorders failure insufficiency obstruction stenosis dilation rupture bleeding hemorrhage edema necrosis atrophy hypertrophy hyperplasia metaplasia dysplasia carcinoma sarcoma lymphoma leukemia anemia thrombosis embolism ischemia infarction shock sepsis meningitis hepatitis nephritis arthritis dermatitis gastritis colitis bronchitis sinusitis otitis conjunctivitis antibiotic antibiotics dose doses therapy drug drugs vaccine vaccines vitamin vitamins protein proteins enzyme enzymes hormone hormones insulin glucose oxygen carbon dioxide water sodium potassium calcium iron acid acids base bases history examination investigation investigations laboratory radiology ultrasound imaging biopsy culture sensitivity resistance prevention management prognosis complication complications risk risks factor factors genetic hereditary congenital acquired primary secondary tertiary benign malignant".split(/\s+/);
  var AR_WORDS = "\u0641\u064A \u0645\u0646 \u0639\u0644\u0649 \u0625\u0644\u0649 \u0639\u0646 \u0645\u0639 \u0647\u0630\u0627 \u0647\u0630\u0647 \u0630\u0644\u0643 \u0627\u0644\u062A\u064A \u0627\u0644\u0630\u064A \u0623\u0646 \u0625\u0646 \u0623\u0648 \u0644\u0627 \u0645\u0627 \u0647\u0648 \u0647\u064A \u0643\u0627\u0646 \u0643\u0627\u0646\u062A \u064A\u0643\u0648\u0646 \u062A\u0645 \u0643\u0644 \u0628\u064A\u0646 \u062B\u0645 \u0642\u062F \u0644\u0645 \u0644\u0646 \u0643\u0645\u0627 \u0623\u064A \u0625\u0630\u0627 \u062D\u062A\u0649 \u0639\u0646\u062F \u0647\u0646\u0627\u0643 \u0647\u0646\u0627 \u0627\u0644\u0645\u0631\u064A\u0636 \u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0645\u0631\u0636 \u0627\u0644\u0623\u0645\u0631\u0627\u0636 \u0627\u0644\u0639\u0644\u0627\u062C \u0627\u0644\u062A\u0634\u062E\u064A\u0635 \u0627\u0644\u0623\u0639\u0631\u0627\u0636 \u0627\u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0623\u0644\u0645 \u0627\u0644\u062D\u0645\u0649 \u0627\u0644\u062F\u0645 \u0636\u063A\u0637 \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0631\u0626\u0629 \u0627\u0644\u0631\u0626\u062A\u064A\u0646 \u0627\u0644\u0643\u0628\u062F \u0627\u0644\u0643\u0644\u064A\u0629 \u0627\u0644\u0643\u0644\u064A\u062A\u064A\u0646 \u0627\u0644\u062F\u0645\u0627\u063A \u0627\u0644\u0639\u0635\u0628 \u0627\u0644\u0623\u0639\u0635\u0627\u0628 \u0627\u0644\u0639\u0636\u0644\u0629 \u0627\u0644\u0639\u0636\u0644\u0627\u062A \u0627\u0644\u0639\u0638\u0645 \u0627\u0644\u0639\u0638\u0627\u0645 \u0627\u0644\u0645\u0641\u0635\u0644 \u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u062C\u0644\u062F \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0634\u0631\u0627\u064A\u064A\u0646 \u0627\u0644\u0648\u0631\u064A\u062F \u0627\u0644\u0623\u0648\u0631\u062F\u0629 \u0627\u0644\u062E\u0644\u064A\u0629 \u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u0646\u0633\u064A\u062C \u0627\u0644\u0639\u062F\u0648\u0649 \u0627\u0644\u0628\u0643\u062A\u064A\u0631\u064A\u0627 \u0627\u0644\u0641\u064A\u0631\u0648\u0633 \u0627\u0644\u0633\u0631\u0637\u0627\u0646 \u0627\u0644\u0648\u0631\u0645 \u0627\u0644\u0633\u0643\u0631\u064A \u0627\u0644\u0631\u0628\u0648 \u0627\u0644\u0627\u0644\u062A\u0647\u0627\u0628 \u0627\u0644\u0643\u0633\u0631 \u0627\u0644\u062C\u0631\u0627\u062D\u0629 \u0627\u0644\u0637\u0628 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0648\u0638\u0627\u0626\u0641 \u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u0639\u0644\u0645 \u0627\u0644\u0623\u0645\u0631\u0627\u0636 \u0627\u0644\u0623\u062F\u0648\u064A\u0629 \u0627\u0644\u0643\u064A\u0645\u064A\u0627\u0621 \u0627\u0644\u062D\u064A\u0648\u064A\u0629 \u0627\u0644\u0623\u0646\u0633\u062C\u0629 \u0627\u0644\u0623\u062C\u0646\u0629 \u0627\u0644\u0623\u062D\u064A\u0627\u0621 \u0627\u0644\u062F\u0642\u064A\u0642\u0629 \u0627\u0644\u0645\u0646\u0627\u0639\u0629 \u062D\u0627\u062F \u0645\u0632\u0645\u0646 \u0634\u062F\u064A\u062F \u062E\u0641\u064A\u0641 \u0645\u062A\u0648\u0633\u0637 \u0637\u0628\u064A\u0639\u064A \u063A\u064A\u0631 \u0637\u0628\u064A\u0639\u064A \u0632\u064A\u0627\u062F\u0629 \u0646\u0642\u0635 \u0648\u0638\u064A\u0641\u0629 \u0646\u0638\u0627\u0645 \u0627\u0644\u062C\u0633\u0645 \u0627\u0644\u0625\u0646\u0633\u0627\u0646 \u0627\u0644\u0635\u062D\u0629 \u0627\u0644\u0631\u0639\u0627\u064A\u0629 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0637\u0628\u064A\u0628 \u0627\u0644\u0637\u0627\u0644\u0628 \u0627\u0644\u062F\u0631\u0627\u0633\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0633\u0624\u0627\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0627\u0644\u0641\u0635\u0644 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0634\u0643\u0644 \u0627\u0644\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644 \u0645\u0644\u0627\u062D\u0638\u0629 \u0645\u0647\u0645 \u0634\u0627\u0626\u0639 \u0646\u0627\u062F\u0631 \u0633\u0628\u0628 \u0623\u0633\u0628\u0627\u0628 \u062A\u0623\u062B\u064A\u0631 \u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0646\u0645\u0648 \u0627\u0644\u0628\u0646\u064A\u0629 \u0627\u0644\u0633\u0637\u062D \u0627\u0644\u0645\u0646\u0637\u0642\u0629 \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0646\u0648\u0639 \u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0645\u0639\u062F\u0644 \u0627\u0644\u0639\u0645\u0631 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u064A\u0648\u0645 \u0627\u0644\u0648\u0642\u062A \u0634\u0631\u064A\u0627\u0646\u064A \u0648\u0631\u064A\u062F\u064A \u0642\u0644\u0628\u064A \u0631\u0626\u0648\u064A \u0643\u0644\u0648\u064A \u0643\u0628\u062F\u064A \u062F\u0645\u0627\u063A\u064A \u0634\u0648\u0643\u064A \u0635\u062F\u0631\u064A \u0628\u0637\u0646\u064A \u062D\u0648\u0636\u064A \u0639\u0646\u0642\u064A \u0642\u0637\u0646\u064A \u0638\u0647\u0631\u064A \u0628\u0637\u0646\u064A \u0625\u0646\u0633\u064A \u0648\u062D\u0634\u064A \u0623\u0645\u0627\u0645\u064A \u062E\u0644\u0641\u064A \u0639\u0644\u0648\u064A \u0633\u0641\u0644\u064A \u0642\u0631\u064A\u0628 \u0628\u0639\u064A\u062F \u0633\u0637\u062D\u064A \u0639\u0645\u064A\u0642 \u062E\u0627\u0631\u062C\u064A \u062F\u0627\u062E\u0644\u064A \u0623\u064A\u0633\u0631 \u0623\u064A\u0645\u0646 \u0623\u0648\u0644 \u062B\u0627\u0646\u064A \u062B\u0627\u0644\u062B \u0627\u0644\u062A\u0647\u0627\u0628 \u0646\u0642\u0635 \u0645\u062A\u0644\u0627\u0632\u0645\u0629 \u0627\u0636\u0637\u0631\u0627\u0628 \u0641\u0634\u0644 \u0642\u0635\u0648\u0631 \u0627\u0646\u0633\u062F\u0627\u062F \u062A\u0636\u064A\u0642 \u062A\u0648\u0633\u0639 \u062A\u0645\u0632\u0642 \u0646\u0632\u064A\u0641 \u0648\u0630\u0645\u0629 \u0646\u062E\u0631 \u0636\u0645\u0648\u0631 \u062A\u0636\u062E\u0645 \u0633\u0631\u0637\u0627\u0646 \u0644\u0645\u0641\u0648\u0645\u0627 \u0644\u0648\u0643\u064A\u0645\u064A\u0627 \u0641\u0642\u0631 \u062A\u062C\u0644\u0637 \u0627\u0646\u0633\u062F\u0627\u062F \u0625\u0642\u0641\u0627\u0631 \u0627\u062D\u062A\u0634\u0627\u0621 \u0635\u062F\u0645\u0629 \u0625\u0646\u062A\u0627\u0646 \u0633\u062D\u0627\u064A\u0627 \u0643\u0628\u062F \u0643\u0644\u064A\u0629 \u0645\u0641\u0627\u0635\u0644 \u062C\u0644\u062F \u0645\u0639\u062F\u0629 \u0642\u0648\u0644\u0648\u0646 \u0642\u0635\u0628\u0627\u062A \u062C\u064A\u0648\u0628 \u0623\u0630\u0646 \u0645\u0644\u062A\u062D\u0645\u0629 \u0645\u0636\u0627\u062F \u062D\u064A\u0648\u064A \u062C\u0631\u0639\u0629 \u0639\u0644\u0627\u062C \u062F\u0648\u0627\u0621 \u0644\u0642\u0627\u062D \u0641\u064A\u062A\u0627\u0645\u064A\u0646 \u0628\u0631\u0648\u062A\u064A\u0646 \u0625\u0646\u0632\u064A\u0645 \u0647\u0631\u0645\u0648\u0646 \u0623\u0646\u0633\u0648\u0644\u064A\u0646 \u062C\u0644\u0648\u0643\u0648\u0632 \u0623\u0643\u0633\u062C\u064A\u0646 \u0643\u0631\u0628\u0648\u0646 \u0645\u0627\u0621 \u0635\u0648\u062F\u064A\u0648\u0645 \u0628\u0648\u062A\u0627\u0633\u064A\u0648\u0645 \u0643\u0627\u0644\u0633\u064A\u0648\u0645 \u062D\u062F\u064A\u062F \u062D\u0645\u0636 \u0642\u0627\u0639\u062F\u0629 \u062A\u0627\u0631\u064A\u062E \u0641\u062D\u0635 \u062A\u062D\u0642\u064A\u0642\u0627\u062A \u0645\u062E\u062A\u0628\u0631 \u0623\u0634\u0639\u0629 \u0645\u0648\u062C\u0627\u062A \u062A\u0635\u0648\u064A\u0631 \u062E\u0632\u0639\u0629 \u0632\u0631\u0639 \u062D\u0633\u0627\u0633\u064A\u0629 \u0645\u0642\u0627\u0648\u0645\u0629 \u0648\u0642\u0627\u064A\u0629 \u062A\u062F\u0628\u064A\u0631 \u0645\u0622\u0644 \u0645\u0636\u0627\u0639\u0641\u0627\u062A \u062E\u0637\u0631 \u0639\u0648\u0627\u0645\u0644 \u0648\u0631\u0627\u062B\u064A \u062E\u0644\u0642\u064A \u0645\u0643\u062A\u0633\u0628 \u0623\u0648\u0644\u064A \u062B\u0627\u0646\u0648\u064A \u062D\u0645\u064A\u062F \u062E\u0628\u064A\u062B \u062F\u0631\u0627\u0633\u0629 \u0645\u0630\u0627\u0643\u0631\u0629 \u0645\u062D\u0627\u0636\u0631\u0629 \u0645\u062D\u0627\u0636\u0631\u0627\u062A \u0645\u0627\u062F\u0629 \u0645\u0648\u0627\u062F \u0635\u0639\u0648\u0628\u0629 \u062E\u0637\u0629 \u062E\u0637\u0637 \u0648\u0642\u062A \u0641\u0631\u0627\u063A \u0647\u062F\u0641 \u0645\u0633\u062A\u0648\u0649".split(/\s+/);
  var EN_SET = new Set(EN_WORDS), AR_SET = new Set(AR_WORDS);
  function normAr(s) {
    return String(s).replace(/[ً-ٰٟـ]/g, "").replace(/[آأإ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A");
  }
  var AR_NORM = /* @__PURE__ */ new Map();
  AR_WORDS.forEach(function(w) {
    if (!AR_NORM.has(normAr(w))) AR_NORM.set(normAr(w), w);
  });
  function editDist(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > cap) return cap + 1;
      var t = prev;
      prev = cur;
      cur = t;
    }
    return prev[b.length];
  }
  function ocrVariants(w) {
    var out = /* @__PURE__ */ new Set(), swaps = [["rn", "m"], ["cl", "d"], ["0", "o"], ["1", "l"], ["5", "s"], ["vv", "w"], ["ii", "u"]];
    swaps.forEach(function(s) {
      if (w.indexOf(s[0]) >= 0) out.add(w.split(s[0]).join(s[1]));
      if (w.indexOf(s[1]) >= 0 && s[0].length > 1) out.add(w.split(s[1]).join(s[0]));
    });
    return [...out];
  }
  function suggestEn(word) {
    var w = word.toLowerCase();
    if (EN_SET.has(w)) return null;
    for (var v of ocrVariants(w)) if (EN_SET.has(v)) return v;
    var cap = w.length > 6 ? 2 : 1, best = null, bestD = cap + 1, tie = false;
    for (var d of EN_WORDS) {
      if (Math.abs(d.length - w.length) > cap) continue;
      var dist = editDist(w, d, cap);
      if (dist < bestD) {
        bestD = dist;
        best = d;
        tie = false;
      } else if (dist === bestD && d !== best) tie = true;
    }
    return best && !tie ? best : null;
  }
  function suggestAr(word) {
    if (AR_SET.has(word)) return null;
    var n = normAr(word);
    if (AR_NORM.has(n) && AR_NORM.get(n) !== word) return AR_NORM.get(n);
    var cap = word.length > 6 ? 2 : 1, best = null, bestD = cap + 1, tie = false;
    for (var d of AR_WORDS) {
      if (Math.abs(d.length - word.length) > cap) continue;
      var dist = editDist(n, normAr(d), cap);
      if (dist < bestD) {
        bestD = dist;
        best = d;
        tie = false;
      } else if (dist === bestD && d !== best) tie = true;
    }
    return best && !tie ? best : null;
  }
  function spellSuggestions(text, cap) {
    cap = cap || 40;
    var counts = /* @__PURE__ */ new Map();
    var tokens = String(text || "").match(/[\p{L}][\p{L}\p{N}'-]*/gu) || [];
    tokens.forEach(function(tok2) {
      counts.set(tok2, (counts.get(tok2) || 0) + 1);
    });
    var out = [];
    for (var entry of counts) {
      if (out.length >= cap) break;
      var tok = entry[0];
      if (tok.length < 3 || /\d/.test(tok)) continue;
      if (/^[A-Z]{2,}$/.test(tok)) continue;
      var isAr = /[\u0600-\u06FF]/.test(tok);
      var to = isAr ? suggestAr(tok) : suggestEn(tok);
      if (!to || to === tok) continue;
      if (!isAr && /^[A-Z]/.test(tok)) to = to[0].toUpperCase() + to.slice(1);
      out.push({ from: tok, to, lang: isAr ? "ar" : "en", count: entry[1] });
    }
    return out;
  }
  function applySuggestion(text, from, to) {
    var i = String(text).indexOf(from);
    if (i < 0) return { text, applied: false };
    return { text: String(text).slice(0, i) + to + String(text).slice(i + from.length), applied: true };
  }
  var KEY_STEPS = "\u0627\u0644\u062E\u0637\u0648\u0627\u062A: \u0661) \u0627\u0641\u062A\u062D Google AI Studio \u0648\u0623\u0646\u0634\u0626 \u0645\u0634\u0631\u0648\u0639\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0648\u0645\u0641\u062A\u0627\u062D\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627. \u0662) \u0627\u0644\u0635\u0642\u0647 \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A. \u0663) \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB. \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u0647\u0627\u062A\u0641\u0643 \u0641\u0642\u0637.";
  function classifyGeminiError(e, opts) {
    opts = opts || {};
    if (opts.online === false) return { kind: "offline", ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A. \u062E\u0637\u0637 Gemini \u062A\u062D\u062A\u0627\u062C \u0646\u062A\u061B \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627. \u0644\u0645 \u062A\u064F\u0648\u0644\u064E\u0651\u062F \u0623\u064A \u062E\u0637\u0629 \u0645\u062D\u0644\u064A\u0629 \u0628\u062F\u064A\u0644\u0629." };
    var cls = e && e.gemClass, code = e && e.code, msg = String(e && e.message || e || "");
    if (cls === "nokey" || code === "nokey" || /no.*key|لا يوجد مفتاح/i.test(msg))
      return { kind: "nokey", ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0641\u062A\u0627\u062D Gemini \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632\u060C \u0641\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0637\u0629. " + KEY_STEPS };
    if (cls === "dead" || code === "auth" || /API_KEY_INVALID|ACCOUNT_STATE_INVALID|401|403/.test(msg))
      return { kind: "dead", ar: "\u0645\u0641\u062A\u0627\u062D Gemini \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0639\u0637\u0651\u0644 \u0639\u0646\u062F Google (\u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u062D\u0627\u0644\u064A \u0645\u064A\u062A \u0648\u0644\u0646 \u064A\u0639\u0645\u0644). " + KEY_STEPS };
    if (cls === "daily") return { kind: "quota-daily", ar: "\u0627\u0646\u062A\u0647\u062A \u062D\u0635\u0629 Gemini \u0627\u0644\u064A\u0648\u0645\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u062A\u0627\u062D/\u0627\u0644\u0645\u0634\u0631\u0648\u0639 (\u062A\u062A\u062C\u062F\u062F \u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644 \u0628\u062A\u0648\u0642\u064A\u062A \u0644\u0648\u0633 \u0623\u0646\u062C\u0644\u0648\u0633). \u0627\u0646\u062A\u0638\u0631 \u0644\u0644\u063A\u062F \u0623\u0648 \u0623\u0636\u0641 \u0645\u0641\u062A\u0627\u062D \u0645\u0634\u0631\u0648\u0639 \u0622\u062E\u0631." };
    if (cls === "rate" || code === "rate" || /429|quota|rate/i.test(msg))
      return { kind: "quota-rate", ar: "\u0648\u0635\u0644\u062A \u0644\u062D\u062F Gemini \u0627\u0644\u0645\u0624\u0642\u062A (\u0637\u0644\u0628\u0627\u062A/\u062F\u0642\u064A\u0642\u0629 \u0623\u0648 \u062D\u0635\u0629). \u0627\u0646\u062A\u0638\u0631 \u0642\u0644\u064A\u0644\u064B\u0627 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627." };
    if (/timeout|timed out|مهلة/i.test(msg) || e && e.name === "TimeoutError")
      return { kind: "timeout", ar: "\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0646\u062A\u0638\u0627\u0631 \u0631\u062F Gemini. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0633\u0631\u0639\u0629 \u0627\u0644\u0646\u062A \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627." };
    if (cls === "net" || code === "network" || e && e.name === "AbortError")
      return { kind: "offline", ar: "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0640 Gemini. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627." };
    if (cls === "model" || code === "model")
      return { kind: "model", ar: "\u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0641\u062A\u0627\u062D\u0643 \u0623\u0648 \u062E\u0637\u062A\u0643. \u063A\u064A\u0651\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0641\u064A \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2190 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062B\u0645 \u0627\u0636\u063A\u0637 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB." };
    if (cls === "retry" || e && e.status >= 500)
      return { kind: "server", ar: "\u062E\u062F\u0645\u0629 Gemini \u0645\u0634\u063A\u0648\u0644\u0629 \u0645\u0624\u0642\u062A\u064B\u0627 (\u062E\u0637\u0623 \u062E\u0627\u062F\u0645). \u062D\u0627\u0648\u0644 \u0628\u0639\u062F \u0642\u0644\u064A\u0644." };
    if (code === "parse") return { kind: "parse", ar: "\u0631\u062C\u0639 \u0631\u062F Gemini \u0628\u0635\u064A\u063A\u0629 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645\u0629 \u0641\u0644\u0645 \u062A\u064F\u0639\u0631\u0636 \u062E\u0637\u0629. \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627." };
    return { kind: "unknown", ar: "\u0641\u0634\u0644 \u0637\u0644\u0628 Gemini: " + msg.slice(0, 200) };
  }
  var DAY_AR = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062B\u0646\u064A\u0646", "\u0627\u0644\u062B\u0644\u0627\u062B\u0627\u0621", "\u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"];
  function freeMinutesByWeekday(rec) {
    var out = [0, 0, 0, 0, 0, 0, 0];
    (rec && rec.freeHours || []).forEach(function(h, i) {
      if (i < 7) out[i] = Math.max(0, Math.min(16, Number(h) || 0)) * 60;
    });
    return out;
  }
  function validateRecord(rec) {
    var errors = [];
    rec = rec || {};
    var subjects = (rec.subjects || []).filter(function(s) {
      return s && String(s.name || "").trim();
    });
    if (!subjects.length) errors.push("\u0623\u0636\u0641 \u0645\u0627\u062F\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.");
    subjects.forEach(function(s) {
      var d = Number(s.difficulty);
      if (!(d >= 1 && d <= 5)) errors.push("\u062F\u0631\u062C\u0629 \u0635\u0639\u0648\u0628\u0629 \xAB" + s.name + "\xBB \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0646 \u0661 \u0625\u0644\u0649 \u0665.");
      if (s.exam && !/^\d{4}-\d{2}-\d{2}$/.test(s.exam)) errors.push("\u062A\u0627\u0631\u064A\u062E \u0627\u0645\u062A\u062D\u0627\u0646 \xAB" + s.name + "\xBB \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
    });
    var free = freeMinutesByWeekday(rec);
    if (!free.some(function(m) {
      return m > 0;
    })) errors.push("\u0623\u062F\u062E\u0644 \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A: \u0633\u0627\u0639\u0627\u062A \u0645\u062A\u0627\u062D\u0629 \u0641\u064A \u064A\u0648\u0645 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.");
    if (!String(rec.goal || "").trim()) errors.push("\u0627\u0643\u062A\u0628 \u0647\u062F\u0641\u0643 \u0645\u0646 \u0627\u0644\u062E\u0637\u0629.");
    if (rec.start && !/^\d{4}-\d{2}-\d{2}$/.test(rec.start)) errors.push("\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0628\u062F\u0621 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
    var weeks = Number(rec.weeks) || 0;
    if (!(weeks >= 1 && weeks <= 12)) errors.push("\u0645\u062F\u0629 \u0627\u0644\u062E\u0637\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0646 \u0623\u0633\u0628\u0648\u0639 \u0625\u0644\u0649 \u0661\u0662 \u0623\u0633\u0628\u0648\u0639\u064B\u0627.");
    return { ok: !errors.length, errors, freeByWeekday: free, subjects };
  }
  function buildPlanPrompt(rec) {
    var v = validateRecord(rec);
    var freeLines = DAY_AR.map(function(d, i) {
      return d + ": " + v.freeByWeekday[i] + " \u062F\u0642\u064A\u0642\u0629 \u0643\u062D\u062F \u0623\u0642\u0635\u0649";
    }).join("\u060C ");
    var subjLines = v.subjects.map(function(s) {
      return "- " + s.name + " | \u0627\u0644\u0635\u0639\u0648\u0628\u0629 " + s.difficulty + "/5 | \u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062D\u0627\u0644\u064A: " + (s.level || "\u0645\u062A\u0648\u0633\u0637") + (s.exam ? " | \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646: " + s.exam : " | \u0644\u0627 \u062A\u0627\u0631\u064A\u062E \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062D\u062F\u062F");
    }).join("\n");
    return "\u0623\u0646\u062A \u0645\u062E\u0637\u0637 \u062F\u0631\u0627\u0633\u0629. \u0627\u0628\u0646\u0650 \u062E\u0637\u0629 \u0645\u0630\u0627\u0643\u0631\u0629 \u0648\u0627\u0642\u0639\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0646 \u0633\u062C\u0644\u0647 \u0627\u0644\u0643\u0627\u0645\u0644 \u0627\u0644\u062A\u0627\u0644\u064A\u060C \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629.\n\u0627\u0644\u0645\u0648\u0627\u062F:\n" + subjLines + "\n\u0627\u0644\u0632\u0645\u0646 \u0627\u0644\u0641\u0627\u0636\u064A \u0644\u0643\u0644 \u064A\u0648\u0645 (\u062D\u062F \u0623\u0642\u0635\u0649 \u0635\u0627\u0631\u0645 \u0644\u0627 \u064A\u064F\u062A\u062C\u0627\u0648\u0632 \u0623\u0628\u062F\u064B\u0627): " + freeLines + "\n\u0637\u0648\u0644 \u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u0645\u0641\u0636\u0644: " + (Number(rec.sessionMin) || 50) + " \u062F\u0642\u064A\u0642\u0629 (\u0627\u0633\u062A\u0631\u0627\u062D\u0627\u062A \u0642\u0635\u064A\u0631\u0629 \u0628\u064A\u0646 \u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0644\u0627 \u062A\u064F\u062D\u0633\u0628 \u0645\u0646 \u0627\u0644\u0632\u0645\u0646).\n\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0628\u062F\u0621: " + (rec.start || "\u0627\u0644\u064A\u0648\u0645") + " | \u0627\u0644\u0645\u062F\u0629: " + rec.weeks + " \u0623\u0633\u0628\u0648\u0639/\u0623\u0633\u0627\u0628\u064A\u0639.\n\u0627\u0644\u0647\u062F\u0641: " + rec.goal + "\n" + (rec.constraints ? "\u0638\u0631\u0648\u0641 \u0648\u0642\u064A\u0648\u062F: " + rec.constraints + "\n" : "") + '\u0642\u0648\u0627\u0639\u062F \u0635\u0627\u0631\u0645\u0629:\n\u0661) \u0645\u062C\u0645\u0648\u0639 \u062F\u0642\u0627\u0626\u0642 \u0623\u064A \u064A\u0648\u0645 \u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 \u0623\u0628\u062F\u064B\u0627 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0630\u0644\u0643 \u0627\u0644\u064A\u0648\u0645 \u0623\u0639\u0644\u0627\u0647\u060C \u0648\u0627\u0644\u0623\u064A\u0627\u0645 \u0628\u0635\u0641\u0631 \u062F\u0642\u064A\u0642\u0629 = \u0631\u0627\u062D\u0629 \u0628\u0644\u0627 \u062C\u0644\u0633\u0627\u062A.\n\u0662) \u0648\u0632\u0651\u0639 \u0627\u0644\u0632\u0645\u0646 \u0628\u0648\u0632\u0646 \u0623\u0643\u0628\u0631 \u0644\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0623\u0635\u0639\u0628 \u0648\u0627\u0644\u0623\u0642\u0631\u0628 \u0627\u0645\u062A\u062D\u0627\u0646\u064B\u0627\u060C \u0648\u0642\u0644\u0651\u0644 \u0627\u0644\u0645\u0648\u0627\u062F \u0627\u0644\u0633\u0647\u0644\u0629/\u0627\u0644\u0645\u064F\u062A\u0642\u0646\u0629.\n\u0663) \u0642\u0628\u0644 \u0627\u0645\u062A\u062D\u0627\u0646 \u0623\u064A \u0645\u0627\u062F\u0629 \u0628\u0623\u064A\u0627\u0645 \u0631\u0643\u0651\u0632 \u0639\u0644\u064A\u0647\u0627 \u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u062D\u0644 \u0623\u0633\u0626\u0644\u0629\u060C \u0648\u0644\u0627 \u062A\u0628\u062F\u0623 \u0645\u0648\u0636\u0648\u0639\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u062B\u0642\u064A\u0644\u064B\u0627 \u0639\u0634\u064A\u0629 \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646.\n\u0664) \u0643\u0644 \u062C\u0644\u0633\u0629 \u0645\u0647\u0645\u0629 \u0645\u062D\u062F\u062F\u0629 \u0642\u0627\u0628\u0644\u0629 \u0644\u0644\u062A\u0646\u0641\u064A\u0630 (\u0645\u0648\u0636\u0648\u0639/\u0645\u0647\u0627\u0631\u0629) \u0645\u0639 \u0637\u0631\u064A\u0642\u0629 (\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0646\u0634\u0637/\u062D\u0644 \u0623\u0633\u0626\u0644\u0629/\u0628\u0637\u0627\u0642\u0627\u062A/\u0634\u0631\u062D \u0628\u0635\u0648\u062A\u0643).\n\u0665) \u0644\u0627 \u062A\u062E\u062A\u0631\u0639 \u0645\u0648\u0627\u062F \u063A\u064A\u0631 \u0645\u0630\u0643\u0648\u0631\u0629 \u0648\u0644\u0627 \u062A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.\n\u0623\u0639\u062F JSON \u0641\u0642\u0637 \u0628\u0644\u0627 \u0623\u064A \u0646\u0635 \u0622\u062E\u0631 \u0628\u0647\u0630\u0627 \u0627\u0644\u0634\u0643\u0644:\n{"summary":"\u0633\u0637\u0631 \u064A\u0644\u062E\u0635 \u0645\u0646\u0637\u0642 \u0627\u0644\u062E\u0637\u0629","days":[{"date":"YYYY-MM-DD","sessions":[{"subject":"\u0627\u0633\u0645 \u0627\u0644\u0645\u0627\u062F\u0629 \u0643\u0645\u0627 \u0647\u0648","minutes":50,"task":"\u0627\u0644\u0645\u0647\u0645\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629","method":"\u0627\u0644\u0637\u0631\u064A\u0642\u0629"}]}],"notes":["\u0646\u0635\u064A\u062D\u0629 \u0642\u0635\u064A\u0631\u0629"],"warnings":["\u062A\u0646\u0628\u064A\u0647 \u0625\u0646 \u0643\u0627\u0646 \u0627\u0644\u0632\u0645\u0646 \u0644\u0627 \u064A\u0643\u0641\u064A \u0644\u0644\u0647\u062F\u0641"]}';
  }
  function parsePlan(raw) {
    var s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    var a = s.indexOf("{"), b = s.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    try {
      var o = JSON.parse(s.slice(a, b + 1));
      return o && Array.isArray(o.days) ? o : null;
    } catch (e) {
      return null;
    }
  }
  function validatePlan(plan, rec) {
    var violations = [], days = [];
    if (!plan || !Array.isArray(plan.days) || !plan.days.length)
      return { ok: false, violations: ["\u0627\u0644\u062E\u0637\u0629 \u0641\u0627\u0631\u063A\u0629 \u0623\u0648 \u0628\u0644\u0627 \u0623\u064A\u0627\u0645."], days: [] };
    var free = freeMinutesByWeekday(rec);
    var names = new Set((rec.subjects || []).map(function(s) {
      return String(s.name || "").trim().toLowerCase();
    }));
    var startMs = rec.start ? Date.parse(rec.start + "T12:00:00") : null;
    var endMs = startMs ? startMs + (Number(rec.weeks) || 1) * 7 * 864e5 : null;
    var byDate = /* @__PURE__ */ new Map();
    plan.days.forEach(function(d) {
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d.date || "")) {
        violations.push("\u064A\u0648\u0645 \u0628\u062A\u0627\u0631\u064A\u062E \u063A\u064A\u0631 \u0635\u0627\u0644\u062D: " + (d && d.date));
        return;
      }
      if (!byDate.has(d.date)) byDate.set(d.date, []);
      (d.sessions || []).forEach(function(s) {
        byDate.get(d.date).push(s);
      });
    });
    [...byDate.keys()].sort().forEach(function(date) {
      var dt = /* @__PURE__ */ new Date(date + "T12:00:00"), wd = dt.getDay(), total = 0, sessions = [];
      if (startMs && (dt.getTime() < startMs - 432e5 || dt.getTime() >= endMs + 432e5))
        violations.push(date + " \u062E\u0627\u0631\u062C \u0645\u062F\u0629 \u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629.");
      byDate.get(date).forEach(function(s) {
        var mins = Math.round(Number(s && s.minutes) || 0);
        var subj = String(s && s.subject || "").trim();
        if (!names.has(subj.toLowerCase())) violations.push(date + ": \u0645\u0627\u062F\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0633\u062C\u0644\u0643 \xAB" + subj + "\xBB.");
        if (!(mins > 0 && mins <= 240)) violations.push(date + ": \u062C\u0644\u0633\u0629 \xAB" + subj + "\xBB \u0628\u0645\u062F\u0629 \u063A\u064A\u0631 \u0645\u0639\u0642\u0648\u0644\u0629 (" + mins + " \u062F\u0642\u064A\u0642\u0629).");
        total += Math.max(0, mins);
        sessions.push({ subject: subj, minutes: mins, task: String(s && s.task || "").slice(0, 300), method: String(s && s.method || "").slice(0, 80) });
      });
      if (total > free[wd])
        violations.push(DAY_AR[wd] + " " + date + ": \u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u062C\u0644\u0633\u0627\u062A " + total + " \u062F\u0642\u064A\u0642\u0629 \u064A\u062A\u062C\u0627\u0648\u0632 \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A " + free[wd] + " \u062F\u0642\u064A\u0642\u0629.");
      days.push({ date, weekday: wd, totalMinutes: total, freeMinutes: free[wd], sessions });
    });
    if (!days.some(function(d) {
      return d.sessions.length;
    })) violations.push("\u0627\u0644\u062E\u0637\u0629 \u0628\u0644\u0627 \u0623\u064A \u062C\u0644\u0633\u0629.");
    return {
      ok: !violations.length,
      violations,
      days,
      summary: String(plan.summary || "").slice(0, 500),
      notes: (plan.notes || []).map(String).slice(0, 8),
      warnings: (plan.warnings || []).map(String).slice(0, 8)
    };
  }
  var api = {
    prepScale,
    ocrScore,
    pickOrientation,
    projectionAxis,
    orientationCandidates,
    rotateBoxBack,
    ocrErrorAr,
    spellSuggestions,
    applySuggestion,
    classifyGeminiError,
    KEY_STEPS,
    DAY_AR,
    freeMinutesByWeekday,
    validateRecord,
    buildPlanPrompt,
    parsePlan,
    validatePlan
  };
  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function(k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      n.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return n;
  }
  function aiSvc() {
    return global.__r("js/services/ai-generate.js");
  }
  function geminiKey() {
    try {
      return aiSvc().getKey("gemini") || "";
    } catch (e) {
      return "";
    }
  }
  function featCreds(f) {
    try {
      return aiSvc().featureCreds(f);
    } catch (e) {
      return { provider: "gemini", apiKey: geminiKey(), model: aiSvc().getModel("gemini") };
    }
  }
  function featSelect(f) {
    var ai = aiSvc();
    var cur = "gemini";
    try {
      cur = ai.getFeatureProvider(f);
    } catch (e) {
    }
    var sel = el(
      "select",
      { onchange: function() {
        try {
          ai.setFeatureProvider(f, sel.value);
        } catch (e) {
        }
      } },
      el("option", { value: "gemini", selected: cur === "gemini" }, "Google Gemini (\u0628\u0645\u0641\u062A\u0627\u062D\u0643)"),
      el("option", { value: "muse", selected: cur === "muse" }, (ai.museName && ai.museName() || "Muse") + " (Muse) \u2014 \u0628\u0644\u0627 \u0645\u0641\u062A\u0627\u062D")
    );
    return el("label", { class: "row gap-s", style: "align-items:center" }, "\u0627\u0644\u0645\u0646\u0641\u0651\u0630: ", sel);
  }
  api.testKeyInto = async function(out) {
    out.textContent = "\u062C\u0627\u0631\u064A \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D...";
    if (!geminiKey()) {
      out.textContent = "\u2716 " + classifyGeminiError({ code: "nokey" }).ar;
      return false;
    }
    if (global.navigator && navigator.onLine === false) {
      out.textContent = "\u2716 " + classifyGeminiError(null, { online: false }).ar;
      return false;
    }
    try {
      var r = await aiSvc().geminiPing({ apiKey: geminiKey(), model: aiSvc().getModel("gemini") });
      out.textContent = (r.ok ? "\u2714 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u064A\u0639\u0645\u0644. " : "\u2716 ") + String(r.text || "") + " (" + r.ms + "ms)";
      return !!r.ok;
    } catch (e) {
      out.textContent = "\u2716 " + classifyGeminiError(e).ar;
      return false;
    }
  };
  api.mountSpell = function(host, textarea) {
    host.textContent = "";
    var status = el("div", { class: "small muted", role: "status" });
    var list = el("div", null);
    function render(sugs, sourceLabel) {
      list.textContent = "";
      if (!sugs.length) {
        status.textContent = sourceLabel + ": \u0644\u0645 \u0623\u062C\u062F \u062A\u0635\u062D\u064A\u062D\u0627\u062A \u0645\u0642\u062A\u0631\u062D\u0629 (\u0627\u0644\u0642\u0627\u0645\u0648\u0633 \u0627\u0644\u0645\u062D\u0644\u064A \u062E\u0641\u064A\u0641\u061B \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u063A\u064A\u0631 \u0627\u0644\u0645\u0639\u0631\u0648\u0641\u0629 \u062A\u064F\u062A\u0631\u0643 \u0643\u0645\u0627 \u0647\u064A).";
        return;
      }
      status.textContent = sourceLabel + ": " + sugs.length + " \u062A\u0635\u062D\u064A\u062D \u0645\u0642\u062A\u0631\u062D \u2014 \u0627\u0644\u0646\u0635 \u0627\u0644\u0623\u0635\u0644\u064A \u0644\u0627 \u064A\u062A\u063A\u064A\u0631 \u0625\u0644\u0627 \u0628\u0642\u0628\u0648\u0644\u0643:";
      sugs.forEach(function(s) {
        var row = el(
          "div",
          { class: "row wrap gap-s", style: "align-items:center;margin:4px 0" },
          el("span", { dir: "auto" }, s.from + " \u2190 " + s.to + (s.count > 1 ? " (\xD7" + s.count + ")" : "")),
          el("button", { class: "btn small", type: "button", onclick: function() {
            var r = applySuggestion(textarea.value, s.from, s.to);
            if (r.applied) {
              textarea.value = r.text;
              row.remove();
            } else status.textContent = "\u0644\u0645 \u0623\u062C\u062F \xAB" + s.from + "\xBB \u0641\u064A \u0627\u0644\u0646\u0635 \u0627\u0644\u062D\u0627\u0644\u064A (\u0631\u0628\u0645\u0627 \u0639\u064F\u062F\u0651\u0644).";
          } }, "\u0627\u0642\u0628\u0644"),
          el("button", { class: "btn ghost small", type: "button", onclick: function() {
            row.remove();
          } }, "\u0627\u0631\u0641\u0636")
        );
        list.append(row);
      });
    }
    var localBtn = el("button", { class: "btn secondary small", type: "button", onclick: function() {
      if (!textarea.value.trim()) {
        status.textContent = "\u0644\u0627 \u0646\u0635 \u0628\u0639\u062F \u2014 \u0634\u063A\u0651\u0644 OCR \u0623\u0648\u0644\u064B\u0627.";
        return;
      }
      render(spellSuggestions(textarea.value), "\u0627\u0644\u062A\u062F\u0642\u064A\u0642 \u0627\u0644\u0645\u062D\u0644\u064A (\u0639\u0631\u0628\u064A+\u0625\u0646\u062C\u0644\u064A\u0632\u064A)");
    } }, "\u062A\u062F\u0642\u064A\u0642 \u0625\u0645\u0644\u0627\u0626\u064A \u0645\u062D\u0644\u064A");
    var gemBtn = el("button", { class: "btn secondary small", type: "button", onclick: async function() {
      if (!textarea.value.trim()) {
        status.textContent = "\u0644\u0627 \u0646\u0635 \u0628\u0639\u062F \u2014 \u0634\u063A\u0651\u0644 OCR \u0623\u0648\u0644\u064B\u0627.";
        return;
      }
      var oc = featCreds("ocr");
      if (oc.provider !== "muse" && !oc.apiKey) {
        status.textContent = classifyGeminiError({ code: "nokey" }).ar;
        return;
      }
      if (navigator.onLine === false) {
        status.textContent = classifyGeminiError(null, { online: false }).ar;
        return;
      }
      gemBtn.disabled = true;
      status.textContent = oc.provider === "muse" ? "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062F\u0642\u064A\u0642 \u0639\u0628\u0631 Muse \u062F\u0627\u062E\u0644 APEX..." : "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062F\u0642\u064A\u0642 \u0639\u0628\u0631 Gemini \u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0644\u0645\u062D\u0644\u064A...";
      try {
        var raw = await aiSvc().callModel({
          provider: oc.provider,
          apiKey: oc.apiKey,
          model: oc.model,
          system: "You proofread OCR text. Reply with JSON only.",
          maxTokens: 4e3,
          prompt: '\u062F\u0642\u0642 \u0625\u0645\u0644\u0627\u0626\u064A\u064B\u0627 \u0627\u0644\u0646\u0635 \u0627\u0644\u062A\u0627\u0644\u064A (\u0639\u0631\u0628\u064A \u0648\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u060C \u0646\u0627\u062A\u062C OCR). \u0644\u0627 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0645\u0639\u0646\u0649 \u0648\u0644\u0627 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A \u0627\u0644\u0637\u0628\u064A\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629. \u0623\u0639\u062F JSON \u0641\u0642\u0637: {"corrections":[{"from":"\u0627\u0644\u0643\u0644\u0645\u0629 \u0643\u0645\u0627 \u0647\u064A \u0641\u064A \u0627\u0644\u0646\u0635","to":"\u0627\u0644\u062A\u0635\u062D\u064A\u062D"}]}\n\u0627\u0644\u0646\u0635:\n"""' + textarea.value.slice(0, 12e3) + '"""'
        });
        var m = String(raw).match(/\{[\s\S]*\}/);
        var o = m ? JSON.parse(m[0]) : null;
        var sugs = (o && o.corrections || []).filter(function(c) {
          return c && c.from && c.to && c.from !== c.to && textarea.value.indexOf(c.from) >= 0;
        }).slice(0, 60).map(function(c) {
          return { from: String(c.from), to: String(c.to), count: 1 };
        });
        render(sugs, oc.provider === "muse" ? "\u062A\u062F\u0642\u064A\u0642 Muse" : "\u062A\u062F\u0642\u064A\u0642 Gemini");
      } catch (e) {
        status.textContent = classifyGeminiError(e, { online: navigator.onLine }).ar;
      } finally {
        gemBtn.disabled = false;
      }
    } }, "\u062A\u062F\u0642\u064A\u0642 \u0628\u0627\u0644\u0630\u0643\u0627\u0621");
    host.append(el("div", { class: "row wrap gap-s mt" }, localBtn, gemBtn, featSelect("ocr")), status, list);
  };
  api.mountPlanCard = async function(host, ctx) {
    var db = ctx.db;
    var saved = null, lastPlan = null;
    try {
      saved = await db.kvGet("stats", "gemini-plan-record", null);
    } catch (e) {
    }
    try {
      lastPlan = await db.kvGet("stats", "gemini-plan-last", null);
    } catch (e) {
    }
    var rec = saved && saved.subjects ? saved : {
      subjects: (ctx.subjects || []).slice(0, 8).map(function(s) {
        var ex = (ctx.exams || []).find(function(e) {
          return e.subjectId === s.id;
        });
        return { name: s.name, difficulty: 3, level: "\u0645\u062A\u0648\u0633\u0637", exam: ex ? ex.date : "" };
      }),
      freeHours: [2, 2, 2, 2, 2, 4, 4],
      sessionMin: 50,
      goal: "",
      start: ctx.today,
      weeks: 2,
      constraints: ""
    };
    if (!rec.subjects.length) rec.subjects = [{ name: "", difficulty: 3, level: "\u0645\u062A\u0648\u0633\u0637", exam: "" }];
    var card = el(
      "div",
      { class: "card", "data-phase3-plan": "1" },
      el("h3", null, "\u062E\u0637\u0629 \u062F\u0631\u0627\u0633\u0629 Gemini \u2014 \u0645\u0646 \u0633\u062C\u0644\u0643 \u0627\u0644\u0643\u0627\u0645\u0644"),
      el("p", { class: "small muted" }, "\u0627\u0644\u062E\u0637\u0629 \u064A\u0648\u0644\u0651\u062F\u0647\u0627 Gemini \u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0644\u0645\u062D\u0644\u064A \u0639\u0644\u0649 \u0647\u0627\u062A\u0641\u0643 \u0641\u0642\u0637\u060C \u0628\u0639\u062F \u0623\u0646 \u064A\u0623\u062E\u0630 \u0645\u0648\u0627\u062F\u0643 \u0648\u0635\u0639\u0648\u0628\u062A\u0647\u0627 \u0648\u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A \u0648\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0645\u062A\u062D\u0627\u0646\u0627\u062A\u0643 \u0648\u0647\u062F\u0641\u0643. \u0644\u0627 \u062A\u0648\u062C\u062F \u062E\u0637\u0629 \u0645\u062D\u0644\u064A\u0629 \u0628\u062F\u064A\u0644\u0629: \u0625\u0646 \u063A\u0627\u0628 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0623\u0648 \u0645\u0627\u062A \u062A\u062A\u0648\u0642\u0641 \u0647\u0646\u0627 \u0628\u0631\u0633\u0627\u0644\u0629 \u0648\u0627\u0636\u062D\u0629. \u062A\u064F\u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A\u0643 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637\u060C \u0648\u062A\u064F\u0641\u062D\u0635 \u0627\u0644\u062E\u0637\u0629 \u0642\u0628\u0644 \u0639\u0631\u0636\u0647\u0627 \u062D\u062A\u0649 \u0644\u0627 \u062A\u062A\u062C\u0627\u0648\u0632 \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A.")
    );
    var subjBox = el("div", null);
    function subjRow(s) {
      var name = el("input", { class: "input", type: "text", value: s.name || "", placeholder: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0627\u062F\u0629", style: "flex:2;min-width:120px" });
      var diff = el(
        "select",
        { class: "input", "aria-label": "\u062F\u0631\u062C\u0629 \u0627\u0644\u0635\u0639\u0648\u0628\u0629" },
        [1, 2, 3, 4, 5].map(function(d) {
          return el("option", { value: d, selected: Number(s.difficulty) === d ? "" : null }, "\u0635\u0639\u0648\u0628\u0629 " + d);
        })
      );
      var level = el(
        "select",
        { class: "input", "aria-label": "\u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062D\u0627\u0644\u064A" },
        ["\u0636\u0639\u064A\u0641", "\u0645\u062A\u0648\u0633\u0637", "\u062C\u064A\u062F", "\u0645\u0645\u062A\u0627\u0632"].map(function(l) {
          return el("option", { value: l, selected: s.level === l ? "" : null }, l);
        })
      );
      var exam = el("input", { class: "input", type: "date", value: s.exam || "", "aria-label": "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646" });
      var row = el(
        "div",
        { class: "row wrap gap-s", style: "margin:4px 0;align-items:center" },
        name,
        diff,
        level,
        exam,
        el("button", { class: "btn ghost small", type: "button", "aria-label": "\u062D\u0630\u0641 \u0627\u0644\u0645\u0627\u062F\u0629", onclick: function() {
          row.remove();
        } }, "\u2715")
      );
      row._read = function() {
        return { name: name.value.trim(), difficulty: Number(diff.value), level: level.value, exam: exam.value };
      };
      return row;
    }
    rec.subjects.forEach(function(s) {
      subjBox.append(subjRow(s));
    });
    var freeInputs = {};
    var freeBox = el("div", { class: "row wrap gap-s" });
    [6, 0, 1, 2, 3, 4, 5].forEach(function(wd) {
      var inp = el("input", { class: "input", type: "number", min: 0, max: 16, step: 0.5, value: rec.freeHours[wd] || 0, style: "width:64px", "aria-label": "\u0633\u0627\u0639\u0627\u062A " + DAY_AR[wd] });
      freeInputs[wd] = inp;
      freeBox.append(el("label", { class: "small" }, DAY_AR[wd] + " ", inp));
    });
    var sessionIn = el("input", { class: "input", type: "number", min: 15, max: 180, step: 5, value: rec.sessionMin || 50, style: "width:80px" });
    var startIn = el("input", { class: "input", type: "date", value: rec.start || ctx.today });
    var weeksIn = el("input", { class: "input", type: "number", min: 1, max: 12, value: rec.weeks || 2, style: "width:64px" });
    var goalIn = el("input", { class: "input", type: "text", value: rec.goal || "", placeholder: "\u0645\u062B\u0627\u0644: \u0623\u062C\u0647\u0651\u0632 \u0644\u0644\u0627\u0645\u062A\u062D\u0627\u0646 \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0648\u0623\u0631\u0641\u0639 \u0645\u0633\u062A\u0648\u0627\u064A \u0641\u064A \u0627\u0644\u062A\u0634\u0631\u064A\u062D", style: "width:100%" });
    var consIn = el("textarea", { class: "input", rows: 2, placeholder: "\u0645\u062D\u0627\u0636\u0631\u0627\u062A/\u062F\u0648\u0627\u0645/\u0638\u0631\u0648\u0641 \u062A\u0624\u062B\u0631 \u0639\u0644\u0649 \u064A\u0648\u0645\u0643 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", style: "width:100%" });
    consIn.value = rec.constraints || "";
    var status = el("div", { class: "small", role: "status", style: "margin:8px 0" });
    var out = el("div", null);
    function readRecord() {
      var freeHours = [0, 0, 0, 0, 0, 0, 0];
      Object.keys(freeInputs).forEach(function(wd) {
        freeHours[wd] = Number(freeInputs[wd].value) || 0;
      });
      return {
        subjects: [...subjBox.children].map(function(r) {
          return r._read();
        }).filter(function(s) {
          return s.name;
        }),
        freeHours,
        sessionMin: Number(sessionIn.value) || 50,
        start: startIn.value || ctx.today,
        weeks: Number(weeksIn.value) || 2,
        goal: goalIn.value.trim(),
        constraints: consIn.value.trim(),
        updated: Date.now()
      };
    }
    function renderPlan(v) {
      out.textContent = "";
      if (v.summary) out.append(el("p", null, v.summary));
      v.warnings.forEach(function(w) {
        out.append(el("div", { class: "banner warn small" }, "\u062A\u0646\u0628\u064A\u0647 Gemini: " + w));
      });
      v.days.forEach(function(d) {
        var box = el(
          "div",
          { class: "plan-row" },
          el("b", null, DAY_AR[d.weekday] + " " + d.date + " \u2014 " + d.totalMinutes + "/" + d.freeMinutes + " \u062F\u0642\u064A\u0642\u0629")
        );
        if (!d.sessions.length) box.append(el("span", { class: "small muted" }, " \u0631\u0627\u062D\u0629"));
        d.sessions.forEach(function(s) {
          box.append(el("div", { class: "small" }, "\u2022 " + s.subject + " (" + s.minutes + "\u062F): " + s.task + (s.method ? " \u2014 " + s.method : "")));
        });
        out.append(box);
      });
      v.notes.forEach(function(n) {
        out.append(el("div", { class: "small muted" }, "\u2022 " + n));
      });
      var mkBtn = el("button", { class: "btn mt", type: "button", onclick: async function() {
        mkBtn.disabled = true;
        try {
          var existing = await db.getAll("tasks");
          var seen = new Set(existing.map(function(t) {
            return t.date + "|" + t.title;
          }));
          var made = 0;
          for (var d of v.days) for (var s of d.sessions) {
            var title = "\u062E\u0637\u0629 Gemini: " + s.subject + " \u2014 " + s.task.slice(0, 80);
            if (seen.has(d.date + "|" + title)) continue;
            await db.create("tasks", {
              title,
              date: d.date,
              deadline: "",
              start: "",
              end: "",
              duration: s.minutes,
              priority: "high",
              subjectId: null,
              documentId: null,
              documentName: "",
              section: s.subject,
              target: s.method || "",
              repeat: "none",
              repeatUntil: "",
              done: false
            }, "task");
            made++;
          }
          status.textContent = made ? "\u0623\u064F\u0646\u0634\u0626\u062A " + made + " \u0645\u0647\u0645\u0629 \u0641\u064A \u0627\u0644\u0645\u062E\u0637\u0637 \u0645\u0646 \u0627\u0644\u062E\u0637\u0629." : "\u0645\u0647\u0627\u0645 \u0627\u0644\u062E\u0637\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0635\u0644\u064B\u0627 \u0641\u064A \u0627\u0644\u0645\u062E\u0637\u0637.";
          if (ctx.toast) ctx.toast(status.textContent, "ok");
        } catch (e) {
          status.textContent = "\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0647\u0627\u0645: " + (e.message || e);
        } finally {
          mkBtn.disabled = false;
        }
      } }, "\u062D\u0648\u0651\u0644 \u062C\u0644\u0633\u0627\u062A \u0627\u0644\u062E\u0637\u0629 \u0625\u0644\u0649 \u0645\u0647\u0627\u0645");
      out.append(mkBtn);
    }
    if (lastPlan && lastPlan.days) {
      var lv = validatePlan(lastPlan, rec);
      if (lv.ok) {
        status.textContent = "\u0622\u062E\u0631 \u062E\u0637\u0629 Gemini \u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632:";
        renderPlan(lv);
      }
    }
    var genBtn = el("button", { class: "btn btn-primary", type: "button", "data-primary": "1", onclick: async function() {
      var r = readRecord(), v = validateRecord(r);
      if (!v.ok) {
        status.textContent = "\u0623\u0643\u0645\u0644 \u0627\u0644\u0633\u062C\u0644 \u0623\u0648\u0644\u064B\u0627: " + v.errors.join(" ");
        return;
      }
      try {
        await db.kvSet("stats", "gemini-plan-record", r);
      } catch (e) {
      }
      if (navigator.onLine === false) {
        status.textContent = classifyGeminiError(null, { online: false }).ar;
        return;
      }
      var pc = featCreds("plan");
      if (pc.provider !== "muse" && !pc.apiKey) {
        status.textContent = classifyGeminiError({ code: "nokey" }).ar;
        return;
      }
      genBtn.disabled = true;
      try {
        status.textContent = pc.provider === "muse" ? "\u062C\u0627\u0631\u064A \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0637\u0629 \u0639\u0628\u0631 Muse \u062F\u0627\u062E\u0644 APEX..." : "\u062C\u0627\u0631\u064A \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u062E\u0637\u0629 \u0639\u0628\u0631 Gemini \u0628\u0645\u0641\u062A\u0627\u062D\u0643 \u0627\u0644\u0645\u062D\u0644\u064A...";
        var prompt = buildPlanPrompt(r), plan = null, checked = null;
        for (var attempt = 0; attempt < 2; attempt++) {
          var raw = await aiSvc().callModel({
            provider: pc.provider,
            apiKey: pc.apiKey,
            model: pc.model,
            system: "You are a study planner. Reply with JSON only, in Arabic.",
            maxTokens: 8e3,
            prompt
          });
          plan = parsePlan(raw);
          if (!plan) {
            checked = { ok: false, violations: ["\u0631\u062F Gemini \u0644\u0645 \u064A\u0643\u0646 JSON \u0635\u0627\u0644\u062D\u064B\u0627."] };
          } else checked = validatePlan(plan, r);
          if (checked.ok) break;
          if (attempt === 0) {
            status.textContent = "\u0627\u0644\u062E\u0637\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u062E\u0627\u0644\u0641\u062A \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A/\u0633\u062C\u0644\u0643\u060C \u0623\u0637\u0644\u0628 \u0645\u0646 Gemini \u0625\u0635\u0644\u0627\u062D\u0647\u0627 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629...";
            prompt = buildPlanPrompt(r) + "\n\u062E\u0637\u062A\u0643 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0631\u064F\u0641\u0636\u062A \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u062E\u0627\u0644\u0641\u0627\u062A\u060C \u0623\u0635\u0644\u062D\u0647\u0627 \u0643\u0644\u0647\u0627:\n- " + checked.violations.join("\n- ");
          }
        }
        if (!checked.ok) {
          out.textContent = "";
          status.textContent = "\u0644\u0645 \u062A\u064F\u0639\u0631\u0636 \u0627\u0644\u062E\u0637\u0629 \u0644\u0623\u0646\u0647\u0627 \u0645\u0627 \u0632\u0627\u0644\u062A \u062A\u062E\u0627\u0644\u0641 \u0633\u062C\u0644\u0643 \u0628\u0639\u062F \u0627\u0644\u0625\u0635\u0644\u0627\u062D: " + checked.violations.join(" | ") + " \u2014 \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u064B\u0627 \u0623\u0648 \u0639\u062F\u0651\u0644 \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A.";
          return;
        }
        try {
          await db.kvSet("stats", "gemini-plan-last", plan);
        } catch (e) {
        }
        status.textContent = "\u2714 \u062E\u0637\u0629 Gemini \u062C\u0627\u0647\u0632\u0629 \u0648\u0645\u0641\u062D\u0648\u0635\u0629: \u0644\u0627 \u064A\u0648\u0645 \u064A\u062A\u062C\u0627\u0648\u0632 \u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A.";
        renderPlan(checked);
      } catch (e) {
        status.textContent = classifyGeminiError(e, { online: navigator.onLine }).ar;
      } finally {
        genBtn.disabled = false;
      }
    } }, "\u0648\u0644\u0651\u062F \u0627\u0644\u062E\u0637\u0629");
    card.append(
      el("h4", { class: "small" }, "\u0645\u0648\u0627\u062F\u0643: \u0627\u0644\u0627\u0633\u0645 + \u062F\u0631\u062C\u0629 \u0627\u0644\u0635\u0639\u0648\u0628\u0629 + \u0645\u0633\u062A\u0648\u0627\u0643 \u0627\u0644\u062D\u0627\u0644\u064A + \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0627\u0645\u062A\u062D\u0627\u0646"),
      subjBox,
      el("button", { class: "btn ghost small", type: "button", onclick: function() {
        subjBox.append(subjRow({ name: "", difficulty: 3, level: "\u0645\u062A\u0648\u0633\u0637", exam: "" }));
      } }, "+ \u0645\u0627\u062F\u0629"),
      el("h4", { class: "small mt" }, "\u0632\u0645\u0646\u0643 \u0627\u0644\u0641\u0627\u0636\u064A \u0643\u0644 \u064A\u0648\u0645 (\u0633\u0627\u0639\u0627\u062A)"),
      freeBox,
      el(
        "div",
        { class: "row wrap gap-s mt", style: "align-items:center" },
        el("label", { class: "small" }, "\u0637\u0648\u0644 \u0627\u0644\u062C\u0644\u0633\u0629 (\u062F\u0642\u064A\u0642\u0629) ", sessionIn),
        el("label", { class: "small" }, "\u0627\u0644\u0628\u062F\u0621 ", startIn),
        el("label", { class: "small" }, "\u0627\u0644\u0645\u062F\u0629 (\u0623\u0633\u0627\u0628\u064A\u0639) ", weeksIn)
      ),
      el("div", { class: "field mt" }, el("label", null, "\u0647\u062F\u0641\u0643"), goalIn),
      el("div", { class: "field" }, el("label", null, "\u0638\u0631\u0648\u0641\u0643 \u0648\u0642\u064A\u0648\u062F\u0643"), consIn),
      el(
        "div",
        { class: "row wrap gap-s mt" },
        genBtn,
        featSelect("plan"),
        el("button", { class: "btn ghost", type: "button", onclick: function() {
          api.testKeyInto(status);
        } }, "\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D"),
        el("button", { class: "btn ghost", type: "button", onclick: async function() {
          var r = readRecord();
          try {
            await db.kvSet("stats", "gemini-plan-record", r);
            status.textContent = "\u062D\u064F\u0641\u0638 \u0633\u062C\u0644\u0643 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632 \u0641\u0642\u0637.";
          } catch (e) {
            status.textContent = "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062D\u0641\u0638: " + (e.message || e);
          }
        } }, "\u0627\u062D\u0641\u0638 \u0627\u0644\u0633\u062C\u0644")
      ),
      status,
      out
    );
    host.append(card);
    return card;
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (global && global.document) global.ApexPhase3 = api;
})(typeof window !== "undefined" ? window : globalThis);
