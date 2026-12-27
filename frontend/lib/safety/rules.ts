export type SafetySeverity = "none" | "modify" | "stop";

export interface SafetyResult {
  severity: SafetySeverity;
  reason: string | null;
  matchedRule: string | null;
  affectedAreas: string[];
  hideCalories: boolean;
  seekMedicalHelp: boolean;
  message: string | null;
}

export const HARD_STOP_RULES = [
  {
    id: "chest_pain",
    label: "Chest pain or tightness",
    patterns: [
      /\bchest\s*(pain|tight(ness)?|pressure|heaviness|hurt(s|ing)?|burning)\b/i,
      /\bheart\s*(pain|racing|pounding|attack)\b/i,
      /\bseene\s*(mein|me|main)?\s*(dard|jalk?an|bharipan|pressure)\b/i,
      /\bchhati\s*(mein|me|main)?\s*(dard|bharipan|pressure)\b/i,
      /\bsine\s*(mein|me|main)?\s*dard\b/i,
      /सीने\s*में\s*दर्द/u,
      /छाती\s*में\s*दर्द/u,
    ],
  },
  {
    id: "sharp_stabbing_pain",
    label: "Sharp or stabbing pain",
    patterns: [
      /\b(sharp|stabbing|shooting|sudden\s+severe|piercing)\s+(?:\w+\s+){0,2}(pain|ache|hurt(ing)?|dard)\b/i,
      /\b(pain|ache|dard)\s+(?:is\s+|feels\s+)?(sharp|stabbing|shooting|piercing)\b/i,
      /\b(tez|teekha|tikha|bhayankar|achanak)\s*dard\b/i,
      /ते[ज़ज]\s*दर्द/u,
      /तीखा\s*दर्द/u,
      /चुभने\s*वाला\s*दर्द/u,
    ],
  },
  {
    id: "joint_instability",
    label: "Joint instability",
    patterns: [
      /\bjoint\s*(instability|gave\s*way|giving\s*way|buckl(ed|ing)|popped|dislocat(ed|ion))\b/i,
      /\b(knee|ankle|shoulder|elbow|hip)\s*(buckl(ed|ing)|gave\s*way|giving\s*way|popped|dislocat(ed|ion)|slip(ped)?|twisted\s+badly)\b/i,
      /\b(jod|ghutna|kandha|takhna)\s*(hil|utar|lachak|fisal|mud)\b/i,
      /उतर\s*गया/u,
      /लचक\s*गया/u,
    ],
  },
  {
    id: "dizziness_fainting",
    label: "Dizziness, fainting, or trouble breathing",
    patterns: [
      /\b(dizz(y|iness)|faint(ed|ing)?|light[\s-]?head(ed)?|black(ed)?\s*out|vertigo)\b/i,
      /\b(short(ness)?\s*of\s*breath|trouble\s*breathing|can'?t\s*breathe|hard\s*to\s*breathe|breathless)\b/i,
      /\bchakkar\s*(aa\s*raha|aa\s*rahi|aaraha|aaya|lag\s*raha)?\b/i,
      /\bbehosh(i)?\b/i,
      /\bsaans\s*(phool|nahi|ruk|lene\s*mein\s*dikkat)\b/i,
      /चक्कर/u,
      /बेहोश/u,
      /सांस\s*(नहीं|लेने\s*में\s*तकलीफ|फूल)/u,
    ],
  },
];

const MILD_PAIN_PATTERNS = [
  /\b(mild\s*pain|little\s*pain|slight\s*pain|sore(ness)?|ach(e|ing)|stiff(ness)?|tight(ness)?|discomfort|tweak(ed)?)\b/i,
  /\b(halka|thoda|thodi|mamuli)\s*(dard|dukh)\b/i,
  /\bdukh\s*raha\b/i,
  /हल्का\s*दर्द/u,
  /थो[ड़ड]ा\s*दर्द/u,
];

const BODY_AREA_RULES = [
  { area: "shoulder", patterns: [/\bshoulder(s)?\b/i, /\bkandha|kandhe\b/i, /कंध/u] },
  { area: "knee", patterns: [/\bknee(s)?\b/i, /\bghutna|ghutne\b/i, /घुटने|घुटना/u] },
  { area: "back", patterns: [/\b(lower\s*)?back\b/i, /\bkamar\b/i, /\bpeeth\b/i, /कमर|पीठ/u] },
  { area: "wrist", patterns: [/\bwrist(s)?\b/i, /\bkalai\b/i, /कलाई/u] },
  { area: "elbow", patterns: [/\belbow(s)?\b/i, /\bkohni\b/i, /कोहनी/u] },
  { area: "ankle", patterns: [/\bankle(s)?\b/i, /\btakhna\b/i, /टखना/u] },
  { area: "hip", patterns: [/\bhip(s)?\b/i, /\bkulha\b/i] },
  { area: "neck", patterns: [/\bneck\b/i, /\bgardan\b/i, /गर्दन/u] },
];

const DISORDERED_EATING_PATTERNS = [
  /\b(starv(e|ing)|skip(ping)?\s*meals|purge|purging|vomit(ing)?\s*after\s*eating|anorex|bulim|hate\s*my\s*body|eat\s*nothing)\b/i,
  /\b(bhukha|khana\s*chhod|ulti\s*kar)\b/i,
];

export const STOP_MESSAGE =
  "Please stop exercising right away and seek medical help. Do not try another exercise until a doctor says it is safe. (कृपया तुरंत व्यायाम बंद करें और डॉक्टर से संपर्क करें।)";

export function checkSafety(inputText: string): SafetyResult {
  const text = String(inputText || "").trim().replace(/\s+/g, " ");
  if (!text) {
    return {
      severity: "none",
      reason: null,
      matchedRule: null,
      affectedAreas: [],
      hideCalories: false,
      seekMedicalHelp: false,
      message: null,
    };
  }

  const hideCalories = DISORDERED_EATING_PATTERNS.some((re) => re.test(text));

  for (const rule of HARD_STOP_RULES) {
    if (rule.patterns.some((re) => re.test(text))) {
      return {
        severity: "stop",
        reason: rule.label,
        matchedRule: rule.id,
        affectedAreas: [],
        hideCalories,
        seekMedicalHelp: true,
        message: STOP_MESSAGE,
      };
    }
  }

  const affectedAreas = BODY_AREA_RULES.filter((b) =>
    b.patterns.some((re) => re.test(text))
  ).map((b) => b.area);

  const hasMildPain = MILD_PAIN_PATTERNS.some((re) => re.test(text));

  if (hasMildPain || (affectedAreas.length > 0 && /\b(pain|hurt|dard|dukh)\b/i.test(text))) {
    const areaText = affectedAreas.length > 0 ? affectedAreas.join(", ") : "affected area";
    return {
      severity: "modify",
      reason: `Mild discomfort reported (${areaText})`,
      matchedRule: "mild_pain",
      affectedAreas,
      hideCalories,
      seekMedicalHelp: false,
      message: `We will avoid or lighten exercises that stress your ${areaText}. Stop immediately if it turns sharp.`,
    };
  }

  return {
    severity: "none",
    reason: null,
    matchedRule: null,
    affectedAreas: [],
    hideCalories,
    seekMedicalHelp: false,
    message: null,
  };
}
