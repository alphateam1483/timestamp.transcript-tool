import Sanscript from "@indic-transliteration/sanscript";

// Common Hindi words dictionary to produce authentic casual Hinglish
// (like used in casual SMS/WhatsApp: main, hoon, ghar, ja raha, etc.)
const CASUAL_HINDI_MAP: Record<string, string> = {
  // Pronouns
  "मैं": "main",
  "हूँ": "hoon",
  "हूं": "hoon",
  "है": "hai",
  "हैं": "hain",
  "था": "tha",
  "थी": "thi",
  "थे": "the",
  "हो": "ho",
  "होगा": "hoga",
  "होगी": "hogi",
  "होंगे": "honge",
  "और": "aur",
  "का": "ka",
  "की": "ki",
  "के": "ke",
  "को": "ko",
  "में": "mein",
  "से": "se",
  "पर": "par",
  "यह": "yeh",
  "वह": "woh",
  "ये": "ye",
  "वे": "woh",
  "क्या": "kya",
  "क्यों": "kyon",
  "कैसे": "kaise",
  "कहाँ": "kahan",
  "कहा": "kaha",
  "कब": "kab",
  "नहीं": "nahi",
  "ना": "na",
  "हाँ": "haan",
  "हां": "haan",
  "भी": "bhi",
  "तो": "to",
  "ही": "hi",
  "घर": "ghar",
  "जा": "ja",
  "रहा": "raha",
  "रही": "rahi",
  "रहे": "rahe",
  "कर": "kar",
  "करना": "karna",
  "करते": "karte",
  "करती": "karti",
  "कल": "kal",
  "आज": "aaj",
  "हम": "hum",
  "आप": "aap",
  "तुम": "tum",
  "मुझे": "mujhe",
  "मुझको": "mujhko",
  "तुझे": "tujhe",
  "उसे": "use",
  "उन्हें": "unhe",
  "इन्हें": "inhe",
  "किस": "kis",
  "किसने": "kisne",
  "बहुत": "bahut",
  "अच्छा": "achha",
  "अच्छी": "achhi",
  "अच्छे": "achhe",
  "बुरा": "bura",
  "लोग": "log",
  "समय": "samay",
  "बात": "baat",
  "बातें": "baatein",
  "काम": "kaam",
  "दिन": "din",
  "रात": "raat",
  "साल": "saal",
  "अभी": "abhi",
  "कभी": "kabhi",
  "जब": "jab",
  "तब": "tab",
  "सब": "sab",
  "अपना": "apna",
  "अपनी": "apni",
  "अपने": "apne",
  "पहला": "pehla",
  "दूसरा": "doosra",
  "तीसरा": "teesra",
  "बाद": "baad",
  "पहले": "pehle",
  "साथ": "saath",
  "पास": "paas",
  "दूर": "door",
  "ऊपर": "upar",
  "नीचे": "neeche",
  "आगे": "aage",
  "पीछे": "peeche",
  "इधर": "idhar",
  "उधर": "udhar",
  "इतना": "itna",
  "उतना": "utna",
  "कितना": "kitna",
  "जितना": "jitna",
  "थोड़ा": "thoda",
  "ज़्यादा": "zyada",
  "ज्यादा": "zyada",
  "कम": "kam",
  "दो": "do",
  "तीन": "teen",
  "चार": "chaar",
  "पांच": "paanch",
  "छह": "chhah",
  "सात": "saat",
  "आठ": "aath",
  "नौ": "nau",
  "दस": "das",
  "नमस्ते": "namaste",
  "धन्यवाद": "dhanyawad",
  "शुक्रिया": "shukriya",
  "दोस्त": "dost",
  "भैया": "bhaiya",
  "भाई": "bhai",
  "दीदी": "didi",
  "बहन": "behan",
  "मां": "maa",
  "पिता": "pita",
  "पापा": "papa",
  "मम्मी": "mummy",
  "वीडियो": "video",
  "चैनल": "channel"
};

/**
 * Transliterates Hindi Devanagari text into clean, casual Hinglish (Roman letters).
 * Keeps English words untouched.
 * Formats as lowercase, no accents, no special Sanskrit transliteration symbols.
 * Example: "मैं घर जा रहा हूँ" -> "main ghar ja raha hoon"
 */
export function devanagariToCasualHinglish(text: string): string {
  if (!text) return "";

  // Split text by tokens preserving whitespace and punctuation
  // Devanagari Unicode block is \u0900-\u097F
  const tokens = text.split(/([\s\p{P}]+)/u);

  return tokens
    .map((token) => {
      // If token is punctuation or whitespace, return as is
      if (/^[\s\p{P}]+$/u.test(token)) {
        return token;
      }

      // If token contains no Devanagari characters (e.g. English words, numbers), keep as is
      if (!/[\u0900-\u097F]/.test(token)) {
        return token;
      }

      // Check common dictionary first
      const cleanToken = token.trim();
      if (CASUAL_HINDI_MAP[cleanToken]) {
        return CASUAL_HINDI_MAP[cleanToken];
      }

      // Use Sanscript for general Devanagari words
      try {
        let itrans = Sanscript.t(cleanToken, "devanagari", "itrans");

        // Convert Sanskrit/ITRANS notations to natural casual Hindi
        itrans = itrans
          // Common nasal endings
          .replace(/U\.N/g, "oon")
          .replace(/u\.n/g, "un")
          .replace(/aiM/g, "ain")
          .replace(/aim/g, "ain")
          .replace(/M\b/g, "n")
          .replace(/\.N\b/g, "n")
          .replace(/~n/g, "n")
          .replace(/~N/g, "n")
          // Inherent schwa at word end (Hindi schwa deletion): 'ghara' -> 'ghar', 'kara' -> 'kar'
          .replace(/([bcdfghjklmnpqrstvwxyz])a\b/gi, "$1")
          // Vowel simplifications for casual texting
          .replace(/aa/gi, "a")
          .replace(/ii/gi, "i")
          .replace(/ee/gi, "i")
          .replace(/uu/gi, "u")
          .replace(/oo/gi, "u")
          .replace(/ch/gi, "ch")
          .replace(/chh/gi, "chh")
          .replace(/sh/gi, "sh")
          .replace(/Sh/g, "sh")
          .replace(/zh/gi, "z")
          // Normalize to lowercase
          .toLowerCase()
          // Strip any remaining diacritics / special transliteration markers like dots or capitals
          .replace(/[\.\^\~\_\=\+\*\#]/g, "")
          .replace(/[àáâãäåāăą]/g, "a")
          .replace(/[èéêëēĕėę]/g, "e")
          .replace(/[ìíîïīĭį]/g, "i")
          .replace(/[òóôõöōŏő]/g, "o")
          .replace(/[ùúûüūŭůű]/g, "u")
          .replace(/[ñ]/g, "n")
          .replace(/[^a-z0-9]/g, "");

        return itrans;
      } catch {
        return cleanToken;
      }
    })
    .join("");
}
