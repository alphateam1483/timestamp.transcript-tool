import Sanscript from "@indic-transliteration/sanscript";
import { devanagariToCasualHinglish } from "@/lib/transliterate";
import type { TranscriptSegment } from "@/types";

export type ScriptTarget =
  | "native"
  | "roman"
  | "devanagari"
  | "assamese"
  | "bengali"
  | "gujarati"
  | "gurmukhi"
  | "oriya"
  | "tamil"
  | "tamil_extended"
  | "tamil_superscripted"
  | "telugu"
  | "kannada"
  | "malayalam"
  | "urdu"
  | "sinhala"
  | "manipuri"
  | "ol_chiki"
  | "sora_sompeng"
  | "warang_citi"
  | "wancho"
  | "mro"
  | "chakma"
  | "lepcha"
  | "limbu"
  | "newa"
  | "tirhuta_maithili"
  | "modi"
  | "dogra"
  | "takri"
  | "sharada"
  | "gondi_gunjala"
  | "gondi_masaram"
  | "mahajani"
  | "multani"
  | "khudawadi"
  | "tibetan"
  | "thai"
  | "lao"
  | "lao_pali"
  | "burmese"
  | "khmer"
  | "shan"
  | "mon"
  | "khamti_shan"
  | "tai_laing"
  | "khom_thai"
  | "ahom"
  | "cham"
  | "javanese"
  | "balinese"
  | "rohingya"
  | "brahmi"
  | "brahmi_tamil"
  | "grantha"
  | "grantha_pandya"
  | "kharoshthi"
  | "siddham"
  | "ranjana"
  | "bhaiksuki"
  | "marchen"
  | "phags_pa"
  | "vattelutu"
  | "zanbazar_square"
  | "avestan"
  | "persian_old"
  | "cyrillic"
  | "iast"
  | "iso"
  | "itrans"
  | "hk"
  | "slp1"
  | "velthuis"
  | "wx"
  | "baraha"
  | "kolkata_v2";

export interface ScriptOption {
  id: ScriptTarget;
  label: string;
  shortLabel: string;
}

export const SCRIPT_OPTIONS: ScriptOption[] = [
  { id: "native", label: "Native (Original)", shortLabel: "Native" },
  { id: "roman", label: "English / Roman (Latin)", shortLabel: "English (Roman)" },
  { id: "devanagari", label: "Hindi · Devanagari (हिन्दी)", shortLabel: "Hindi (Devanagari)" },
  { id: "assamese", label: "Assamese (অসমীয়া)", shortLabel: "Assamese" },
  { id: "bengali", label: "Bengali (বাংলা)", shortLabel: "Bengali" },
  { id: "gujarati", label: "Gujarati (ગુજરાતી)", shortLabel: "Gujarati" },
  { id: "gurmukhi", label: "Punjabi · Gurmukhi (ਪੰਜਾਬੀ)", shortLabel: "Punjabi (Gurmukhi)" },
  { id: "oriya", label: "Odia · Oriya (ଓଡ଼ିଆ)", shortLabel: "Odia" },
  { id: "tamil", label: "Tamil (தமிழ்)", shortLabel: "Tamil" },
  { id: "tamil_extended", label: "Tamil Extended", shortLabel: "Tamil Ext." },
  { id: "tamil_superscripted", label: "Tamil Superscripted", shortLabel: "Tamil Super." },
  { id: "telugu", label: "Telugu (తెలుగు)", shortLabel: "Telugu" },
  { id: "kannada", label: "Kannada (ಕನ್ನಡ)", shortLabel: "Kannada" },
  { id: "malayalam", label: "Malayalam (മലയാളം)", shortLabel: "Malayalam" },
  { id: "urdu", label: "Urdu (اردو)", shortLabel: "Urdu" },
  { id: "sinhala", label: "Sinhala (සිංහල)", shortLabel: "Sinhala" },
  { id: "manipuri", label: "Manipuri · Meitei (ꯃꯩꯇꯩ)", shortLabel: "Manipuri" },
  { id: "ol_chiki", label: "Santali · Ol Chiki (ᱥᱟᱱᱛᱟᱲᱤ)", shortLabel: "Ol Chiki" },
  { id: "sora_sompeng", label: "Sora · Sora Sompeng", shortLabel: "Sora Sompeng" },
  { id: "warang_citi", label: "Ho · Warang Citi", shortLabel: "Warang Citi" },
  { id: "wancho", label: "Wancho", shortLabel: "Wancho" },
  { id: "mro", label: "Mro", shortLabel: "Mro" },
  { id: "chakma", label: "Chakma", shortLabel: "Chakma" },
  { id: "lepcha", label: "Lepcha", shortLabel: "Lepcha" },
  { id: "limbu", label: "Limbu", shortLabel: "Limbu" },
  { id: "newa", label: "Newar · Newa", shortLabel: "Newa" },
  { id: "tirhuta_maithili", label: "Maithili · Tirhuta", shortLabel: "Tirhuta" },
  { id: "modi", label: "Marathi · Modi", shortLabel: "Modi" },
  { id: "dogra", label: "Dogri · Dogra", shortLabel: "Dogra" },
  { id: "takri", label: "Takri", shortLabel: "Takri" },
  { id: "sharada", label: "Kashmiri · Sharada", shortLabel: "Sharada" },
  { id: "gondi_gunjala", label: "Gondi (Gunjala)", shortLabel: "Gunjala Gondi" },
  { id: "gondi_masaram", label: "Gondi (Masaram)", shortLabel: "Masaram Gondi" },
  { id: "mahajani", label: "Mahajani", shortLabel: "Mahajani" },
  { id: "multani", label: "Multani", shortLabel: "Multani" },
  { id: "khudawadi", label: "Sindhi · Khudawadi", shortLabel: "Khudawadi" },
  { id: "tibetan", label: "Tibetan (བོད་ཡིག)", shortLabel: "Tibetan" },
  { id: "thai", label: "Thai (ไทย)", shortLabel: "Thai" },
  { id: "lao", label: "Lao (ລາວ)", shortLabel: "Lao" },
  { id: "lao_pali", label: "Lao Pali", shortLabel: "Lao Pali" },
  { id: "burmese", label: "Burmese · Myanmar (မြန်မာ)", shortLabel: "Burmese" },
  { id: "khmer", label: "Khmer (ខ្មែរ)", shortLabel: "Khmer" },
  { id: "shan", label: "Shan", shortLabel: "Shan" },
  { id: "mon", label: "Mon", shortLabel: "Mon" },
  { id: "khamti_shan", label: "Khamti Shan", shortLabel: "Khamti Shan" },
  { id: "tai_laing", label: "Tai Laing", shortLabel: "Tai Laing" },
  { id: "khom_thai", label: "Khom Thai", shortLabel: "Khom Thai" },
  { id: "ahom", label: "Ahom", shortLabel: "Ahom" },
  { id: "cham", label: "Cham", shortLabel: "Cham" },
  { id: "javanese", label: "Javanese", shortLabel: "Javanese" },
  { id: "balinese", label: "Balinese", shortLabel: "Balinese" },
  { id: "rohingya", label: "Rohingya (Hanifi)", shortLabel: "Rohingya" },
  { id: "brahmi", label: "Brahmi", shortLabel: "Brahmi" },
  { id: "brahmi_tamil", label: "Tamil Brahmi", shortLabel: "Tamil Brahmi" },
  { id: "grantha", label: "Grantha", shortLabel: "Grantha" },
  { id: "grantha_pandya", label: "Grantha Pandya", shortLabel: "Grantha Pandya" },
  { id: "kharoshthi", label: "Kharoshthi", shortLabel: "Kharoshthi" },
  { id: "siddham", label: "Siddham", shortLabel: "Siddham" },
  { id: "ranjana", label: "Ranjana", shortLabel: "Ranjana" },
  { id: "bhaiksuki", label: "Bhaiksuki", shortLabel: "Bhaiksuki" },
  { id: "marchen", label: "Marchen", shortLabel: "Marchen" },
  { id: "phags_pa", label: "Phags-pa", shortLabel: "Phags-pa" },
  { id: "vattelutu", label: "Vatteluttu", shortLabel: "Vatteluttu" },
  { id: "zanbazar_square", label: "Zanbazar Square", shortLabel: "Zanbazar" },
  { id: "avestan", label: "Avestan", shortLabel: "Avestan" },
  { id: "persian_old", label: "Old Persian", shortLabel: "Old Persian" },
  { id: "cyrillic", label: "Cyrillic (Кириллица)", shortLabel: "Cyrillic" },
  { id: "iast", label: "Roman · IAST", shortLabel: "IAST" },
  { id: "iso", label: "Roman · ISO 15919", shortLabel: "ISO 15919" },
  { id: "itrans", label: "Roman · ITRANS", shortLabel: "ITRANS" },
  { id: "hk", label: "Roman · Harvard-Kyoto", shortLabel: "Harvard-Kyoto" },
  { id: "slp1", label: "Roman · SLP1", shortLabel: "SLP1" },
  { id: "velthuis", label: "Roman · Velthuis", shortLabel: "Velthuis" },
  { id: "wx", label: "Roman · WX", shortLabel: "WX" },
  { id: "baraha", label: "Roman · Baraha", shortLabel: "Baraha" },
  { id: "kolkata_v2", label: "Roman · Kolkata", shortLabel: "Kolkata" },
];

type SanscriptScheme = Exclude<ScriptTarget, "native" | "roman">;

const SCRIPT_RANGES: Array<{ scheme: SanscriptScheme; regex: RegExp }> = [
  { scheme: "devanagari", regex: /[\u0900-\u097F]/ },
  { scheme: "bengali", regex: /[\u0980-\u09FF]/ },
  { scheme: "gurmukhi", regex: /[\u0A00-\u0A7F]/ },
  { scheme: "gujarati", regex: /[\u0A80-\u0AFF]/ },
  { scheme: "oriya", regex: /[\u0B00-\u0B7F]/ },
  { scheme: "tamil", regex: /[\u0B80-\u0BFF]/ },
  { scheme: "telugu", regex: /[\u0C00-\u0C7F]/ },
  { scheme: "kannada", regex: /[\u0C80-\u0CFF]/ },
  { scheme: "malayalam", regex: /[\u0D00-\u0D7F]/ },
  { scheme: "sinhala", regex: /[\u0D80-\u0DFF]/ },
  { scheme: "thai", regex: /[\u0E00-\u0E7F]/ },
  { scheme: "lao", regex: /[\u0E80-\u0EFF]/ },
  { scheme: "tibetan", regex: /[\u0F00-\u0FFF]/ },
  { scheme: "burmese", regex: /[\u1000-\u109F]/ },
  { scheme: "khmer", regex: /[\u1780-\u17FF]/ },
  { scheme: "urdu", regex: /[\u0600-\u06FF]/ },
  { scheme: "manipuri", regex: /[\uABC0-\uABFF]/ },
  { scheme: "ol_chiki", regex: /[\u1C50-\u1C7F]/ },
  { scheme: "cyrillic", regex: /[\u0400-\u04FF]/ },
];

export function detectIndicScript(text: string): SanscriptScheme | null {
  for (const entry of SCRIPT_RANGES) {
    if (entry.regex.test(text)) {
      return entry.scheme;
    }
  }
  return null;
}

export function hasIndicText(segments: TranscriptSegment[]): boolean {
  return segments.some(
    (seg) => detectIndicScript(seg.originalHindiText || seg.text) !== null
  );
}

function cleanSanscriptRoman(text: string): string {
  return text
    .replace(/\.N/g, "n")
    .replace(/~n/g, "n")
    .replace(/~N/g, "n")
    .replace(/M\b/g, "n")
    .replace(/[\^~_=+*#]/g, "");
}

export function transformSegmentText(
  seg: TranscriptSegment,
  target: ScriptTarget,
  originalLanguageSetting?: string
): string {
  const sourceText =
    originalLanguageSetting === "hi" || originalLanguageSetting === "hinglish"
      ? seg.originalHindiText || seg.text
      : seg.text;

  if (target === "native") {
    if (originalLanguageSetting === "hi" && seg.originalHindiText) {
      return seg.originalHindiText;
    }
    return seg.text;
  }

  const detected = detectIndicScript(sourceText);

  if (target === "roman") {
    if (detected === "devanagari") {
      return devanagariToCasualHinglish(sourceText);
    }
    if (detected) {
      try {
        return cleanSanscriptRoman(Sanscript.t(sourceText, detected, "itrans"));
      } catch {
        return sourceText;
      }
    }
    return seg.text;
  }

  if (detected === target) {
    return sourceText;
  }

  if (detected) {
    try {
      return Sanscript.t(sourceText, detected, target);
    } catch {
      return sourceText;
    }
  }

  try {
    return Sanscript.t(sourceText.toLowerCase(), "itrans", target);
  } catch {
    return sourceText;
  }
}
