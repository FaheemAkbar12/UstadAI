// ── Pre-scripted Narration Lines ── Chulbuli the parrot's dialogue
// Each entry has { ur: Urdu text, en: English text }.
// Keys follow: "stageN.event" or "stageN.step.event"
// Dynamic values (letter name, problem text) are filled by the component.

export interface NarrationLine {
  ur: string;
  en: string;
}

export const NARRATION: Record<string, NarrationLine> = {
  // ── GLOBAL ──
  "welcome":            { ur: "!آؤ، سیکھنا شروع کریں",              en: "Let's start learning!" },
  "good_job":           { ur: "!شاباش",                              en: "Good job!" },
  "great":              { ur: "!واہ واہ",                            en: "Great!" },
  "try_again":          { ur: "!پھر سے کوشش کرو",                   en: "Try again!" },
  "almost_there":       { ur: "!بس تھوڑا سا اور",                   en: "Almost there!" },
  "stage_complete":     { ur: "!مبارک ہو، یہ مرحلہ مکمل ہو گیا",   en: "Congratulations, this stage is complete!" },

  // ── STAGE 1: ENGLISH ALPHABETS ──
  "s1.intro":           { ur: "آؤ انگریزی کے حروف سیکھتے ہیں! ہر حرف پر ٹیپ کرو", en: "Let's learn the English letters! Tap each letter." },
  "s1.letter.intro":    { ur: "یہ حرف {letter} ہے — اس کی آواز '{sound}' ہے", en: "This is the letter {letter}! It sounds like '{sound}'." },
  "s1.letter.correct":  { ur: "!شاباش! تم نے {letter} سیکھ لیا", en: "Great! You learned {letter}!" },
  "s1.all_done":        { ur: "!شاباش! تم نے تمام انگریزی حروف سیکھ لیے", en: "Shabash! You learned all 26 letters!" },

  // ── STAGE 2: MATH ──
  "s2.intro":           { ur: "آؤ ریاضی کرتے ہیں! سوال پڑھو اور جواب دو", en: "Let's do math! Read the question and pick the answer." },
  "s2.problem":         { ur: "{q} — جواب کیا ہے؟", en: "{q} — what is the answer?" },
  "s2.correct":         { ur: "!بالکل صحیح", en: "That's correct!" },
  "s2.wrong":           { ur: "!نہیں، پھر کوشش کرو", en: "Not quite! Try again." },
  "s2.all_done":        { ur: "!تم ریاضی کے چیمپئن ہو", en: "You are a math champion!" },

  // ── STAGE 3: URDU ALPHABETS ──
  "s3.intro":           { ur: "اب اردو حروف سیکھتے ہیں! ہر حرف کو چھو کر سنو", en: "Now let's learn Urdu letters! Tap each to hear it." },
  "s3.letter.intro":    { ur: "یہ '{name}' ہے — {nameUrdu}", en: "This is '{name}' — {nameUrdu}" },
  "s3.letter.correct":  { ur: "!واہ! تم نے {name} سیکھ لیا", en: "Wow! You learned {name}!" },
  "s3.all_done":        { ur: "!شاباش! تم نے تمام اردو حروف سیکھ لیے", en: "Shabash! You know all the Urdu letters!" },

  // ── STAGE 4: WORD MATCHING ──
  "s4.intro":           { ur: "اب لفظوں کا کھیل! انگریزی لفظ کو اردو مطلب سے ملاؤ", en: "Now the word game! Match the English word to its Urdu meaning." },
  "s4.word.prompt":     { ur: "'{word}' کا اردو مطلب کیا ہے؟", en: "What is the Urdu meaning of '{word}'?" },
  "s4.word.correct":    { ur: "!بالکل! '{word}' کا مطلب ہے '{meaning}'", en: "Correct! '{word}' means '{meaning}'." },
  "s4.word.wrong":      { ur: "!نہیں دوست، پھر سے کوشش کرو", en: "Not quite, friend! Try again." },
  "s4.all_done":        { ur: "!تم لفظوں کے جادوگر ہو", en: "You are a word wizard!" },

  // ── GAME MAP ──
  "map.welcome_back":   { ur: "!خوش آمدید، {name}", en: "Welcome back, {name}!" },
  "map.pick_stage":     { ur: "کون سا مرحلہ کھیلنا ہے؟", en: "Which stage do you want to play?" },
  "map.locked":         { ur: "یہ مرحلہ بند ہے — پہلے پچھلا مرحلہ مکمل کرو", en: "This stage is locked — complete the previous one first." },
  "map.celebrate":      { ur: "!واہ! تم نے تمام مرحلے مکمل کر لیے", en: "Amazing! You completed all stages!" },
};

/** Fill placeholders like {letter}, {name}, {word} with runtime values */
export function fillLine(
  line: NarrationLine,
  values: Record<string, string>
): NarrationLine {
  const replace = (text: string) =>
    Object.entries(values).reduce(
      (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, "g"), v),
      text
    );
  return { ur: replace(line.ur), en: replace(line.en) };
}
