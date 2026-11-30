// ── Urdu Chatbot Response Engine ── Pre-scripted pattern matching

export interface ChatResponse {
  text: string;
  textUrdu: string;
  quickReplies?: { text: string; textUrdu: string }[];
}

export const MASCOT = {
  name: "Dost",
  nameUrdu: "دوست",
  emoji: "🦊",
  greeting: "السلام علیکم! میں تمہارا دوست ہوں! میرا نام دوست ہے۔ 🦊",
  greetingEn: "Assalam o Alaikum! I am your friend! My name is Dost!",
};

// Pattern-matching rules: keyword(s) -> response
interface PatternRule {
  keywords: string[];
  responses: ChatResponse[];
}

const PATTERNS: PatternRule[] = [
  {
    keywords: ["سلام", "السلام", "salaam", "hello", "hi", "ہیلو", "assalam"],
    responses: [
      {
        text: "Walaikum Assalam! Kaise ho? Main tumhara dost hoon!",
        textUrdu: "وعلیکم السلام! کیسے ہو؟ میں تمہارا دوست ہوں! 😊",
        quickReplies: [
          { text: "I am fine!", textUrdu: "میں ٹھیک ہوں!" },
          { text: "Teach me math", textUrdu: "مجھے حساب سکھاؤ" },
          { text: "Teach me letters", textUrdu: "مجھے حرف سکھاؤ" },
          { text: "Tell me a story", textUrdu: "مجھے کہانی سناؤ" },
        ],
      },
    ],
  },
  {
    keywords: ["ٹھیک", "خوش", "fine", "good", "happy", "اچھا", "theek"],
    responses: [
      {
        text: "Bahut achha! Mujhe khushi hai! Chalo kuch seekhte hain!",
        textUrdu: "بہت اچھا! مجھے خوشی ہے! چلو کچھ سیکھتے ہیں! 🎉",
        quickReplies: [
          { text: "Let's do math!", textUrdu: "حساب کریں!" },
          { text: "Learn Urdu!", textUrdu: "اردو سیکھیں!" },
          { text: "Play a game!", textUrdu: "کھیل کھیلیں!" },
        ],
      },
    ],
  },
  {
    keywords: ["حساب", "math", "عدد", "گنتی", "جمع", "تفریق", "گنو", "count", "add", "subtract", "number"],
    responses: [
      {
        text: "Chalo hisaab seekhte hain! 2 aur 3 milao toh 5 hote hain! 2 + 3 = 5",
        textUrdu: "چلو حساب سیکھتے ہیں! 2 اور 3 ملاؤ تو 5 ہوتے ہیں! ٢ + ٣ = ٥ 🧮",
        quickReplies: [
          { text: "Tell me more!", textUrdu: "اور بتاؤ!" },
          { text: "What is 4+4?", textUrdu: "4+4 کتنے ہیں؟" },
          { text: "What is 10-3?", textUrdu: "10-3 کتنے ہیں؟" },
        ],
      },
      {
        text: "Ek aur sawaal! 7 aur 3 milao toh 10 hote hain!",
        textUrdu: "ایک اور سوال! 7 اور 3 ملاؤ تو 10 ہوتے ہیں! ٧ + ٣ = ١٠ ✨",
        quickReplies: [
          { text: "More math!", textUrdu: "اور حساب!" },
          { text: "Something else", textUrdu: "کچھ اور" },
        ],
      },
      {
        text: "Ginti karte hain! 1, 2, 3, 4, 5... Urdu mein: ایک، دو، تین، چار، پانچ!",
        textUrdu: "گنتی کرتے ہیں! ایک، دو، تین، چار، پانچ! 🔢",
        quickReplies: [
          { text: "Count to 10!", textUrdu: "10 تک گنو!" },
          { text: "Let's do addition", textUrdu: "جمع کریں" },
        ],
      },
    ],
  },
  {
    keywords: ["حرف", "letter", "ورد", "word", "lafz", "harf", "اردو", "urdu", "پڑھ", "read", "لکھ"],
    responses: [
      {
        text: "Urdu ka pehla harf hai ALIF! Ye 'ا' hai. Alif se banta hai Anar yaani Pomegranate!",
        textUrdu: "اردو کا پہلا حرف الف ہے! یہ 'ا' ہے۔ الف سے بنتا ہے انار! 🍎",
        quickReplies: [
          { text: "Next letter!", textUrdu: "اگلا حرف!" },
          { text: "Teach me words!", textUrdu: "لفظ سکھاؤ!" },
        ],
      },
      {
        text: "Doosra harf hai BAY! Ye 'ب' hai. Bay se banti hai Billi yaani Cat!",
        textUrdu: "دوسرا حرف بے ہے! یہ 'ب' ہے۔ بے سے بنتی ہے بلی! 🐱",
        quickReplies: [
          { text: "Next letter!", textUrdu: "اگلا حرف!" },
          { text: "More words!", textUrdu: "اور لفظ!" },
        ],
      },
      {
        text: "Kuch Urdu lafz seekhte hain! Paani = پانی = Water. Kitab = کتاب = Book.",
        textUrdu: "کچھ اردو لفظ سیکھتے ہیں! پانی = Water۔ کتاب = Book 📚",
        quickReplies: [
          { text: "More words!", textUrdu: "اور لفظ!" },
          { text: "Teach letters!", textUrdu: "حرف سکھاؤ!" },
        ],
      },
    ],
  },
  {
    keywords: ["کہانی", "story", "kahani", "سنا", "قصہ", "qissa"],
    responses: [
      {
        text: "Ek mazedaar kahani sunata hoon! Ek tha tota, uska naam tha Mitthu! Wo bahut bolta tha!",
        textUrdu: "ایک مزیدار کہانی سناتا ہوں! ایک تھا طوطا، اس کا نام تھا میتھو! وہ بہت بولتا تھا! 🦜",
        quickReplies: [
          { text: "What happened next?", textUrdu: "پھر کیا ہوا؟" },
          { text: "Another story!", textUrdu: "اور کہانی!" },
        ],
      },
      {
        text: "Ek aur kahani! Ek cheunti thi jo bahut mehnati thi. Wo sardiyon ke liye khaana jama karti thi!",
        textUrdu: "ایک اور کہانی! ایک چیونٹی تھی جو بہت محنتی تھی۔ وہ سردیوں کے لیے کھانا جمع کرتی تھی! 🐜",
        quickReplies: [
          { text: "Continue!", textUrdu: "آگے بتاؤ!" },
          { text: "Different story", textUrdu: "کوئی اور کہانی" },
        ],
      },
    ],
  },
  {
    keywords: ["جانور", "animal", "جانور", "billi", "بلی", "kutta", "کتا", "shair", "شیر", "cat", "dog"],
    responses: [
      {
        text: "Janwaron ke naam seekhte hain! Billi = بلی = Cat! Kutta = کتا = Dog! Shair = شیر = Lion!",
        textUrdu: "جانوروں کے نام سیکھتے ہیں! بلی = Cat! کتا = Dog! شیر = Lion! 🐾",
        quickReplies: [
          { text: "More animals!", textUrdu: "اور جانور!" },
          { text: "Something else", textUrdu: "کچھ اور" },
        ],
      },
    ],
  },
  {
    keywords: ["رنگ", "color", "colour", "rang", "red", "blue", "لال", "نیلا", "ہرا"],
    responses: [
      {
        text: "Rang seekhte hain! Laal = لال = Red! Neela = نیلا = Blue! Hara = ہرا = Green! Peela = پیلا = Yellow!",
        textUrdu: "رنگ سیکھتے ہیں! لال = Red! نیلا = Blue! ہرا = Green! پیلا = Yellow! 🌈",
        quickReplies: [
          { text: "More colors!", textUrdu: "اور رنگ!" },
          { text: "Let's count!", textUrdu: "گنتی کریں!" },
        ],
      },
    ],
  },
  {
    keywords: ["phal", "fruit", "پھل", "phal", "saib", "سیب", "kaila", "کیلا", "aam", "آم"],
    responses: [
      {
        text: "Phal ke naam! Saib = سیب = Apple! Kaila = کیلا = Banana! Aam = آم = Mango! Anar = انار = Pomegranate!",
        textUrdu: "پھلوں کے نام! سیب = Apple! کیلا = Banana! آم = Mango! انار = Pomegranate! 🍎🍌🥭",
        quickReplies: [
          { text: "My favorite is mango!", textUrdu: "مجھے آم پسند ہے!" },
          { text: "More words!", textUrdu: "اور لفظ!" },
        ],
      },
    ],
  },
  {
    keywords: ["4+4", "4 + 4", "چار جمع چار", "چار+چار"],
    responses: [
      {
        text: "4 aur 4 milao toh 8 hote hain! 4 + 4 = 8! Shabash! 🎉",
        textUrdu: "4 اور 4 ملاؤ تو 8 ہوتے ہیں! ٤ + ٤ = ٨! شاباش! 🎉",
        quickReplies: [
          { text: "Another question!", textUrdu: "ایک اور سوال!" },
          { text: "Something else", textUrdu: "کچھ اور" },
        ],
      },
    ],
  },
  {
    keywords: ["10-3", "10 - 3", "دس تفریق تین", "10 minus 3"],
    responses: [
      {
        text: "10 mein se 3 nikalo toh 7 bachte hain! 10 - 3 = 7! Bahut achha! ⭐",
        textUrdu: "10 میں سے 3 نکالو تو 7 بچتے ہیں! ١٠ - ٣ = ٧! بہت اچھا! ⭐",
        quickReplies: [
          { text: "More math!", textUrdu: "اور حساب!" },
          { text: "Let's read!", textUrdu: "پڑھائی کریں!" },
        ],
      },
    ],
  },
  {
    keywords: ["10 تک", "count 10", "count to 10", "گنتی", "دس تک"],
    responses: [
      {
        text: "Chalo 10 tak ginte hain! 1-ایک, 2-دو, 3-تین, 4-چار, 5-پانچ, 6-چھ, 7-سات, 8-آٹھ, 9-نو, 10-دس! 🎉",
        textUrdu: "چلو 10 تک گنتے ہیں! ایک، دو، تین، چار، پانچ، چھ، سات، آٹھ، نو، دس! 🎉",
        quickReplies: [
          { text: "Let's add!", textUrdu: "جمع کریں!" },
          { text: "Learn letters!", textUrdu: "حرف سیکھیں!" },
        ],
      },
    ],
  },
  {
    keywords: ["شکریہ", "thank", "shukriya", "thanks", "مہربانی"],
    responses: [
      {
        text: "Koi baat nahi! Main hamesha tumhari madad ke liye hoon! Tum bahut achhe ho!",
        textUrdu: "کوئی بات نہیں! میں ہمیشہ تمہاری مدد کے لیے ہوں! تم بہت اچھے ہو! 💖",
        quickReplies: [
          { text: "Let's learn more!", textUrdu: "اور سیکھیں!" },
          { text: "Tell me a story", textUrdu: "کہانی سناؤ" },
        ],
      },
    ],
  },
  {
    keywords: ["بائ", "bye", "خدا حافظ", "alvida", "goodbye", "allah hafiz"],
    responses: [
      {
        text: "Allah Hafiz! Phir milenge! Aaj tumne bahut achha kaam kiya! ⭐",
        textUrdu: "اللہ حافظ! پھر ملیں گے! آج تم نے بہت اچھا کام کیا! ⭐👋",
      },
    ],
  },
  {
    keywords: ["مزہ", "fun", "game", "کھیل", "khel", "play"],
    responses: [
      {
        text: "Chalo ek paheli! Batao: Wo kya hai jo subah 4 taango pe chalta hai, dopehar 2 taango pe, aur shaam ko 3 taango pe?",
        textUrdu: "چلو ایک پہیلی! بتاؤ: وہ کیا ہے جو صبح 4 ٹانگوں پر چلتا ہے، دوپہر 2 ٹانگوں پر، اور شام کو 3 ٹانگوں پر؟ 🤔",
        quickReplies: [
          { text: "A human!", textUrdu: "انسان!" },
          { text: "I don't know", textUrdu: "نہیں پتا" },
        ],
      },
    ],
  },
  {
    keywords: ["انسان", "human", "آدمی", "insaan", "aadmi"],
    responses: [
      {
        text: "Bilkul sahi! Jawab hai INSAAN! Bachpan mein rengta hai, phir chalta hai, phir laathi se! Shabash! 🌟",
        textUrdu: "بالکل صحیح! جواب ہے انسان! بچپن میں رینگتا ہے، پھر چلتا ہے، پھر لاٹھی سے! شاباش! 🌟",
        quickReplies: [
          { text: "Another riddle!", textUrdu: "ایک اور پہیلی!" },
          { text: "Let's do math!", textUrdu: "حساب کریں!" },
        ],
      },
    ],
  },
  {
    keywords: ["نہیں پتا", "don't know", "nahi pata", "pta nahi", "pata nahi", "نہیں"],
    responses: [
      {
        text: "Koi baat nahi! Jawab hai INSAAN (انسان)! Bachpan mein ghutno pe chalta hai, jawani mein 2 pairon pe, aur burhape mein laathi ke saath!",
        textUrdu: "کوئی بات نہیں! جواب ہے انسان! بچپن میں گھٹنوں پر چلتا ہے، جوانی میں 2 پیروں پر، اور بڑھاپے میں لاٹھی کے ساتھ! 😊",
        quickReplies: [
          { text: "Another riddle!", textUrdu: "ایک اور پہیلی!" },
          { text: "Learn something!", textUrdu: "کچھ سیکھیں!" },
        ],
      },
    ],
  },
  {
    keywords: ["مجھے آم", "mango", "mujhe aam"],
    responses: [
      {
        text: "Aam bahut mazedaar phal hai! Urdu mein Aam = آم! Pakistan aur India mein bahut ugta hai! 🥭",
        textUrdu: "آم بہت مزیدار پھل ہے! آم = Mango! پاکستان اور ہندوستان میں بہت اگتا ہے! 🥭",
        quickReplies: [
          { text: "More fruits!", textUrdu: "اور پھل!" },
          { text: "Let's count!", textUrdu: "گنتی کریں!" },
        ],
      },
    ],
  },
];

// Default / fallback responses
const FALLBACKS: ChatResponse[] = [
  {
    text: "Main samajh nahi paya. Kya tum doosre tarike se pooch sakte ho?",
    textUrdu: "میں سمجھ نہیں پایا۔ کیا تم دوسرے طریقے سے پوچھ سکتے ہو؟ 🤔",
    quickReplies: [
      { text: "Teach me math!", textUrdu: "حساب سکھاؤ!" },
      { text: "Teach me Urdu!", textUrdu: "اردو سکھاؤ!" },
      { text: "Tell a story!", textUrdu: "کہانی سناؤ!" },
      { text: "Let's play!", textUrdu: "کھیل کھیلیں!" },
    ],
  },
  {
    text: "Hmm, ye interesting hai! Chalo kuch aur seekhte hain!",
    textUrdu: "ہمم، یہ دلچسپ ہے! چلو کچھ اور سیکھتے ہیں! ✨",
    quickReplies: [
      { text: "Math!", textUrdu: "حساب!" },
      { text: "Letters!", textUrdu: "حرف!" },
      { text: "Colors!", textUrdu: "رنگ!" },
      { text: "Animals!", textUrdu: "جانور!" },
    ],
  },
  {
    text: "Mujhe khud ko jaanna hai! Main math, Urdu letters, stories aur bahut kuch sikha sakta hoon!",
    textUrdu: "مجھ سے کچھ بھی پوچھو! میں حساب، اردو حرف، کہانیاں اور بہت کچھ سکھا سکتا ہوں! 🦊",
    quickReplies: [
      { text: "Math!", textUrdu: "حساب!" },
      { text: "Urdu!", textUrdu: "اردو!" },
      { text: "Story!", textUrdu: "کہانی!" },
    ],
  },
];

// Quick reply starters shown at the beginning
export const INITIAL_QUICK_REPLIES = [
  { text: "Salaam!", textUrdu: "السلام علیکم!" },
  { text: "Teach me math!", textUrdu: "حساب سکھاؤ!" },
  { text: "Learn Urdu letters!", textUrdu: "اردو حرف سیکھوں!" },
  { text: "Tell me a story!", textUrdu: "کہانی سناؤ!" },
  { text: "Let's play a game!", textUrdu: "کھیل کھیلیں!" },
  { text: "Teach me colors!", textUrdu: "رنگ سکھاؤ!" },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getBotResponse(input: string): ChatResponse {
  const lower = input.toLowerCase().trim();

  for (const pattern of PATTERNS) {
    for (const keyword of pattern.keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        return pickRandom(pattern.responses);
      }
    }
  }

  return pickRandom(FALLBACKS);
}

// ── Urdu TTS helper using browser Speech Synthesis ──
// Voices load asynchronously; we cache them once ready.
let _cachedVoices: SpeechSynthesisVoice[] = [];
let _voicesReady = false;
let _ttsAvailable: boolean | null = null; // null = not checked yet

function cacheVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const v = window.speechSynthesis.getVoices();
  if (v.length > 0) {
    _cachedVoices = v;
    _voicesReady = true;
    _ttsAvailable = true;
    console.log(`[TTS] ${v.length} voices loaded`);
  }
}

// Initialize voice cache as early as possible
if (typeof window !== "undefined" && window.speechSynthesis) {
  cacheVoices(); // try immediately
  window.speechSynthesis.onvoiceschanged = cacheVoices; // retry when voices load
  // Also try on a short delay — some browsers need this
  setTimeout(cacheVoices, 100);
  setTimeout(cacheVoices, 500);
}

/** Pick the best available voice for Urdu speech */
function pickVoice(): SpeechSynthesisVoice | null {
  if (!_voicesReady) cacheVoices(); // last-chance attempt
  // Priority: ur-PK > ur > hi (Hindi) > en (any English) > null (browser default)
  return (
    _cachedVoices.find((v) => v.lang === "ur-PK") ??
    _cachedVoices.find((v) => v.lang.startsWith("ur")) ??
    _cachedVoices.find((v) => v.lang.startsWith("hi")) ??
    _cachedVoices.find((v) => v.lang.startsWith("en")) ??
    null
  );
}

/** Strip emoji, special chars, and markup that confuse TTS engines */
function cleanForTTS(text: string): string {
  return text
    // Remove emoji (surrogate pairs + emoji ranges)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, "")
    // Remove other non-printable / non-Urdu-script symbols but keep Urdu, Latin, digits, basic punctuation
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s.,!?;:()\-،؟]/g, " ")
    // Collapse multiple spaces
    .replace(/\s+/g, " ")
    .trim();
}

/** Check if TTS is working — used by UI to show a hint if not */
export function isTTSAvailable(): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  return _ttsAvailable === true || window.speechSynthesis.getVoices().length > 0;
}

/**
 * True when a voice able to read Urdu script (Urdu or Hindi) is installed.
 * English-only voices cannot render Arabic script — they produce silence.
 */
export function hasUrduVoice(): boolean {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  if (!_voicesReady) cacheVoices();
  return _cachedVoices.some(
    (v) => v.lang.startsWith("ur") || v.lang.startsWith("hi")
  );
}

// ── Cloud Urdu TTS (server route → Gemini TTS) ──
// Devices without an Urdu/Hindi voice cannot render Urdu script at all, so
// we synthesize real Urdu speech server-side and play it as an audio file.
let _currentAudio: HTMLAudioElement | null = null;
let _speakRequestId = 0;
const _cloudTtsCache = new Map<string, string>(); // Urdu text → blob object URL

function stopAllAudio(): void {
  if (typeof window === "undefined") return;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  if (_currentAudio) {
    _currentAudio.pause();
    _currentAudio = null;
  }
}

/** Synthesize Urdu speech via /api/kids/tts. Resolves false when unavailable. */
async function speakCloudUrdu(text: string, requestId: number): Promise<boolean> {
  try {
    let url = _cloudTtsCache.get(text);
    if (!url) {
      const res = await fetch("/api/kids/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return false;
      const blob = await res.blob();
      if (blob.size < 200) return false;

      // Keep the cache bounded — revoke the oldest entry first
      if (_cloudTtsCache.size >= 80) {
        const oldest = _cloudTtsCache.keys().next().value;
        if (oldest !== undefined) {
          const oldUrl = _cloudTtsCache.get(oldest);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          _cloudTtsCache.delete(oldest);
        }
      }
      url = URL.createObjectURL(blob);
      _cloudTtsCache.set(text, url);
    }

    // A newer speak request superseded this one while fetching
    if (requestId !== _speakRequestId) return true;

    stopAllAudio();
    const audio = new Audio(url);
    _currentAudio = audio;
    return await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      audio.onended = () => {
        if (_currentAudio === audio) _currentAudio = null;
        finish(true);
      };
      audio.onerror = () => {
        if (_currentAudio === audio) _currentAudio = null;
        finish(false);
      };
      audio
        .play()
        .then(() => {
          _ttsAvailable = true;
          console.log("[TTS] Cloud Urdu audio playing");
          finish(true);
        })
        .catch(() => finish(false));
    });
  } catch {
    return false;
  }
}

export function speakUrdu(text: string, romanFallback?: string): void {
  const cleaned = cleanForTTS(text);
  if (!cleaned) {
    console.warn("[TTS] Empty text after cleaning, nothing to speak. Original:", text.slice(0, 50));
    return;
  }

  const requestId = ++_speakRequestId;
  const hasSynth = typeof window !== "undefined" && !!window.speechSynthesis;

  let voice: SpeechSynthesisVoice | null = null;
  if (hasSynth) {
    if (!_voicesReady) cacheVoices();
    voice = pickVoice();
    const urduCapable =
      !!voice && (voice.lang.startsWith("ur") || voice.lang.startsWith("hi"));

    // Device has a real Urdu/Hindi voice — speak locally (instant, offline)
    if (urduCapable) {
      speakWithDeviceVoice(cleaned, voice, requestId);
      return;
    }
  }

  // No Urdu-capable voice: English voices cannot render Urdu (Arabic)
  // script — they produce silence. Synthesize real Urdu speech via the
  // server; if that fails (offline / no API key), fall back to the device's
  // English voice reading the Latin-script text.
  const fallbackToDevice = () => {
    if (requestId !== _speakRequestId || !hasSynth) return;
    let toSpeak = cleaned;
    if (romanFallback) {
      const fb = cleanForTTS(romanFallback);
      if (fb) {
        toSpeak = fb;
        console.warn("[TTS] Cloud Urdu TTS unavailable — speaking Roman/English fallback");
      }
    }
    speakWithDeviceVoice(toSpeak, voice, requestId);
  };

  speakCloudUrdu(cleaned, requestId)
    .then((ok) => {
      if (!ok) fallbackToDevice();
    })
    .catch(fallbackToDevice);
}

/** Speak text with a device speechSynthesis voice (Urdu voice or fallback). */
function speakWithDeviceVoice(
  toSpeak: string,
  voice: SpeechSynthesisVoice | null,
  requestId: number,
  defaultLang?: string
): void {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    console.warn("[TTS] speechSynthesis not available in this browser");
    _ttsAvailable = false;
    return;
  }

  stopAllAudio();

  // IMPORTANT: Chrome has a bug where speak() fails silently if called
  // immediately after cancel(). A small delay fixes this.
  setTimeout(() => {
    if (requestId !== _speakRequestId || !window.speechSynthesis) return;
    try {
      const utterance = new SpeechSynthesisUtterance(toSpeak);
      utterance.lang = defaultLang || "ur-PK";
      utterance.rate = defaultLang === "en-US" ? 0.82 : 0.85;
      utterance.pitch = 1.1;
      utterance.volume = 1;

      if (voice) {
        utterance.voice = voice;
        if (voice.lang.startsWith("hi")) utterance.lang = "hi-IN";
        else if (voice.lang.startsWith("en")) utterance.lang = voice.lang;
      }

      let started = false;
      utterance.onstart = () => {
        started = true;
        _ttsAvailable = true;
        console.log("[TTS] Speaking started:", toSpeak.slice(0, 40));
      };

      utterance.onend = () => {
        console.log("[TTS] Speaking ended");
      };

      utterance.onerror = (e) => {
        if (e.error !== "canceled" && e.error !== "interrupted") {
          console.warn("[TTS] Speech error:", e.error);
          _ttsAvailable = false;
        }
      };

      window.speechSynthesis.speak(utterance);

      // Verify speech actually started. Windows SAPI voices can take over a
      // second to initialize, so wait before declaring TTS blocked — and
      // skip the warning if the utterance already started (or finished).
      setTimeout(() => {
        if (started || !window.speechSynthesis || window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          return;
        }
        const voiceCount = window.speechSynthesis.getVoices().length;
        if (voiceCount === 0) {
          console.warn(
            "[TTS] Speech did not start: this browser has no TTS voices. Open the page in a regular browser tab."
          );
        } else {
          console.warn("[TTS] Speech did not start — TTS may be blocked (autoplay policy or sandboxed iframe)");
        }
        _ttsAvailable = false;
      }, 1500);

      // Chrome bug workaround: speechSynthesis pauses after ~15s on long utterances
      const chromeFix = setInterval(() => {
        if (!window.speechSynthesis || !window.speechSynthesis.speaking) {
          clearInterval(chromeFix);
        } else {
          window.speechSynthesis.resume();
        }
      }, 10000);
    } catch (err) {
      console.error("[TTS] Failed to speak:", err);
      _ttsAvailable = false;
    }
  }, 100);
}

/**
 * Speak English text using the device's best English voice.
 * Use this for Stage 1 (English letters) and any English-only narration.
 * This skips the Urdu cloud TTS pipeline entirely for clear, fast pronunciation.
 */
export function speakEnglish(text: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const cleaned = text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return;

  const requestId = ++_speakRequestId;
  if (!_voicesReady) cacheVoices();
  const enVoice =
    _cachedVoices.find((v) => v.lang === "en-US") ??
    _cachedVoices.find((v) => v.lang.startsWith("en")) ??
    null;

  speakWithDeviceVoice(cleaned, enVoice, requestId, "en-US");
}

export function stopSpeaking(): void {
  _speakRequestId++; // invalidate any in-flight request
  stopAllAudio();
}
