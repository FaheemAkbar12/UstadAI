// ── Kids Content Bank ── All pre-scripted educational content

// ─── MATH PROBLEMS ───
export interface MathProblem {
  id: string;
  question: string;
  questionUrdu: string;
  visual: string; // emoji visual
  options: number[];
  answer: number;
}

function genAdd(a: number, b: number): MathProblem {
  const visual = "🍎".repeat(a) + " + " + "🍎".repeat(b);
  return {
    id: `add_${a}_${b}`,
    question: `${a} + ${b} = ?`,
    questionUrdu: `${a} جمع ${b} برابر ہے ؟`,
    visual,
    options: shuffleOptions(a + b),
    answer: a + b,
  };
}

function genSub(a: number, b: number): MathProblem {
  const visual = "🍊".repeat(a) + " میں سے " + b + " نکالو";
  return {
    id: `sub_${a}_${b}`,
    question: `${a} - ${b} = ?`,
    questionUrdu: `${a} تفریق ${b} برابر ہے ؟`,
    visual,
    options: shuffleOptions(a - b),
    answer: a - b,
  };
}

function genMul(a: number, b: number): MathProblem {
  const visual = `${a} گروپ × ${b} = ?`;
  return {
    id: `mul_${a}_${b}`,
    question: `${a} × ${b} = ?`,
    questionUrdu: `${a} ضرب ${b} برابر ہے ؟`,
    visual,
    options: shuffleOptions(a * b),
    answer: a * b,
  };
}

function genCount(n: number): MathProblem {
  const visual = "⭐".repeat(n);
  return {
    id: `count_${n}`,
    question: `Count the stars: ${visual}`,
    questionUrdu: `ستارے گنو: کتنے ہیں؟`,
    visual,
    options: shuffleOptions(n),
    answer: n,
  };
}

function shuffleOptions(correct: number): number[] {
  const opts = new Set<number>([correct]);
  while (opts.size < 4) {
    const offset = Math.floor(Math.random() * 5) - 2;
    const val = correct + offset;
    if (val >= 0 && val !== correct) opts.add(val);
    if (opts.size < 4) opts.add(Math.max(0, correct + Math.floor(Math.random() * 7) - 3));
  }
  return Array.from(opts).sort(() => Math.random() - 0.5);
}

export function getMathProblems(difficulty: "easy" | "medium" | "hard"): MathProblem[] {
  const problems: MathProblem[] = [];
  if (difficulty === "easy") {
    for (let i = 1; i <= 20; i++) problems.push(genCount(i));
    for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) problems.push(genAdd(a, b));
  } else if (difficulty === "medium") {
    for (let a = 5; a <= 15; a++) for (let b = 1; b <= Math.min(a, 9); b++) problems.push(genAdd(a, b));
    for (let a = 5; a <= 15; a++) for (let b = 1; b <= Math.min(a, 9); b++) problems.push(genSub(a, b));
  } else {
    for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) problems.push(genMul(a, b));
  }
  return problems.sort(() => Math.random() - 0.5);
}

// ─── URDU LETTERS ───
export interface UrduLetter {
  id: string;
  letter: string;
  name: string;
  nameUrdu: string;
  pronunciation: string;
  exampleWord: string;
  exampleMeaning: string;
}

export const URDU_LETTERS: UrduLetter[] = [
  { id: "letter_alif", letter: "ا", name: "Alif", nameUrdu: "الف", pronunciation: "a", exampleWord: "انار", exampleMeaning: "Pomegranate" },
  { id: "letter_bay", letter: "ب", name: "Bay", nameUrdu: "بے", pronunciation: "b", exampleWord: "بکری", exampleMeaning: "Goat" },
  { id: "letter_pay", letter: "پ", name: "Pay", nameUrdu: "پے", pronunciation: "p", exampleWord: "پانی", exampleMeaning: "Water" },
  { id: "letter_tay", letter: "ت", name: "Tay", nameUrdu: "تے", pronunciation: "t", exampleWord: "تالا", exampleMeaning: "Lock" },
  { id: "letter_ttay", letter: "ٹ", name: "Ttay", nameUrdu: "ٹے", pronunciation: "ṭ", exampleWord: "ٹوپی", exampleMeaning: "Cap" },
  { id: "letter_say", letter: "ث", name: "Say", nameUrdu: "ثے", pronunciation: "s (th)", exampleWord: "ثمر", exampleMeaning: "Fruit" },
  { id: "letter_jeem", letter: "ج", name: "Jeem", nameUrdu: "جیم", pronunciation: "j", exampleWord: "جہاز", exampleMeaning: "Ship" },
  { id: "letter_chay", letter: "چ", name: "Chay", nameUrdu: "چے", pronunciation: "ch", exampleWord: "چاند", exampleMeaning: "Moon" },
  { id: "letter_hhay", letter: "ح", name: "Hhay", nameUrdu: "حے", pronunciation: "h (deep)", exampleWord: "حلقہ", exampleMeaning: "Circle" },
  { id: "letter_khay", letter: "خ", name: "Khay", nameUrdu: "خے", pronunciation: "kh", exampleWord: "خرگوش", exampleMeaning: "Rabbit" },
  { id: "letter_daal", letter: "د", name: "Daal", nameUrdu: "دال", pronunciation: "d", exampleWord: "دروازہ", exampleMeaning: "Door" },
  { id: "letter_ddaal", letter: "ڈ", name: "Ddaal", nameUrdu: "ڈال", pronunciation: "ḍ", exampleWord: "ڈاکٹر", exampleMeaning: "Doctor" },
  { id: "letter_zaal", letter: "ذ", name: "Zaal", nameUrdu: "ذال", pronunciation: "z (dh)", exampleWord: "ذخیرہ", exampleMeaning: "Storage" },
  { id: "letter_ray", letter: "ر", name: "Ray", nameUrdu: "رے", pronunciation: "r", exampleWord: "رنگ", exampleMeaning: "Color" },
  { id: "letter_rrhay", letter: "ڑ", name: "Rrhay", nameUrdu: "ڑے", pronunciation: "ṛ", exampleWord: "ڑکھا", exampleMeaning: "Placed" },
  { id: "letter_zay", letter: "ز", name: "Zay", nameUrdu: "زے", pronunciation: "z", exampleWord: "زبان", exampleMeaning: "Language" },
  { id: "letter_zhay", letter: "ژ", name: "Zhay", nameUrdu: "ژے", pronunciation: "zh", exampleWord: "ژالہ", exampleMeaning: "Hail" },
  { id: "letter_seen", letter: "س", name: "Seen", nameUrdu: "سین", pronunciation: "s", exampleWord: "سیب", exampleMeaning: "Apple" },
  { id: "letter_sheen", letter: "ش", name: "Sheen", nameUrdu: "شین", pronunciation: "sh", exampleWord: "شیر", exampleMeaning: "Lion" },
  { id: "letter_suaad", letter: "ص", name: "Suaad", nameUrdu: "صاد", pronunciation: "s (emphatic)", exampleWord: "صبح", exampleMeaning: "Morning" },
  { id: "letter_zuaad", letter: "ض", name: "Zuaad", nameUrdu: "ضاد", pronunciation: "z (emphatic)", exampleWord: "ضرب", exampleMeaning: "Multiply" },
  { id: "letter_toay", letter: "ط", name: "Toay", nameUrdu: "طوئے", pronunciation: "t (emphatic)", exampleWord: "طوطا", exampleMeaning: "Parrot" },
  { id: "letter_zoay", letter: "ظ", name: "Zoay", nameUrdu: "ظوئے", pronunciation: "z (heavy)", exampleWord: "ظاہر", exampleMeaning: "Visible" },
  { id: "letter_ain", letter: "ع", name: "Ain", nameUrdu: "عین", pronunciation: "a (guttural)", exampleWord: "عینک", exampleMeaning: "Glasses" },
  { id: "letter_ghain", letter: "غ", name: "Ghain", nameUrdu: "غین", pronunciation: "gh", exampleWord: "غبارہ", exampleMeaning: "Balloon" },
  { id: "letter_fay", letter: "ف", name: "Fay", nameUrdu: "فے", pronunciation: "f", exampleWord: "پھول", exampleMeaning: "Flower" },
  { id: "letter_qaaf", letter: "ق", name: "Qaaf", nameUrdu: "قاف", pronunciation: "q", exampleWord: "قلم", exampleMeaning: "Pen" },
  { id: "letter_kaaf", letter: "ک", name: "Kaaf", nameUrdu: "کاف", pronunciation: "k", exampleWord: "کتاب", exampleMeaning: "Book" },
  { id: "letter_gaaf", letter: "گ", name: "Gaaf", nameUrdu: "گاف", pronunciation: "g", exampleWord: "گلاب", exampleMeaning: "Rose" },
  { id: "letter_laam", letter: "ل", name: "Laam", nameUrdu: "لام", pronunciation: "l", exampleWord: "لومڑی", exampleMeaning: "Fox" },
  { id: "letter_meem", letter: "م", name: "Meem", nameUrdu: "میم", pronunciation: "m", exampleWord: "مچھلی", exampleMeaning: "Fish" },
  { id: "letter_noon", letter: "ن", name: "Noon", nameUrdu: "نون", pronunciation: "n", exampleWord: "نل", exampleMeaning: "Tap" },
  { id: "letter_noon_ghunna", letter: "ں", name: "Noon Ghunna", nameUrdu: "نون غنہ", pronunciation: "n (nasal)", exampleWord: "ہاں", exampleMeaning: "Yes" },
  { id: "letter_waao", letter: "و", name: "Waao", nameUrdu: "واؤ", pronunciation: "w/v/o/u", exampleWord: "ورد", exampleMeaning: "Word" },
  { id: "letter_hay", letter: "ہ", name: "Hay", nameUrdu: "ہے", pronunciation: "h", exampleWord: "ہاتھی", exampleMeaning: "Elephant" },
  { id: "letter_do_chashmi", letter: "ھ", name: "Do Chashmi Hay", nameUrdu: "دو چشمی ہے", pronunciation: "h (aspirated)", exampleWord: "بھائی", exampleMeaning: "Brother" },
  { id: "letter_hamza", letter: "ء", name: "Hamza", nameUrdu: "ہمزہ", pronunciation: "glottal stop", exampleWord: "آئینہ", exampleMeaning: "Mirror" },
  { id: "letter_yay", letter: "ی", name: "Yay", nameUrdu: "یے", pronunciation: "y/i", exampleWord: "یخ", exampleMeaning: "Ice" },
];

// ─── URDU WORDS ───
export interface UrduWord {
  id: string;
  word: string;
  transliteration: string;
  meaning: string;
  category: string;
}

export const URDU_WORDS: UrduWord[] = [
  // Animals
  { id: "word_billi", word: "بلی", transliteration: "billi", meaning: "Cat", category: "جانور (Animals)" },
  { id: "word_kutta", word: "کتا", transliteration: "kutta", meaning: "Dog", category: "جانور (Animals)" },
  { id: "word_gaye", word: "گائے", transliteration: "gaye", meaning: "Cow", category: "جانور (Animals)" },
  { id: "word_ghora", word: "گھوڑا", transliteration: "ghora", meaning: "Horse", category: "جانور (Animals)" },
  { id: "word_shair", word: "شیر", transliteration: "shair", meaning: "Lion", category: "جانور (Animals)" },
  { id: "word_machli", word: "مچھلی", transliteration: "machli", meaning: "Fish", category: "جانور (Animals)" },
  { id: "word_tota", word: "طوطا", transliteration: "tota", meaning: "Parrot", category: "جانور (Animals)" },
  { id: "word_mor", word: "مور", transliteration: "mor", meaning: "Peacock", category: "جانور (Animals)" },
  // Fruits
  { id: "word_saib", word: "سیب", transliteration: "saib", meaning: "Apple", category: "پھل (Fruits)" },
  { id: "word_kaila", word: "کیلا", transliteration: "kaila", meaning: "Banana", category: "پھل (Fruits)" },
  { id: "word_aam", word: "آم", transliteration: "aam", meaning: "Mango", category: "پھل (Fruits)" },
  { id: "word_angoor", word: "انگور", transliteration: "angoor", meaning: "Grapes", category: "پھل (Fruits)" },
  { id: "word_santra", word: "سنترا", transliteration: "santra", meaning: "Orange", category: "پھل (Fruits)" },
  { id: "word_anar", word: "انار", transliteration: "anar", meaning: "Pomegranate", category: "پھل (Fruits)" },
  { id: "word_tarbooz", word: "تربوز", transliteration: "tarbooz", meaning: "Watermelon", category: "پھل (Fruits)" },
  { id: "word_nashpati", word: "ناشپاتی", transliteration: "nashpati", meaning: "Pear", category: "پھل (Fruits)" },
  // Colors
  { id: "word_lal", word: "لال", transliteration: "laal", meaning: "Red", category: "رنگ (Colors)" },
  { id: "word_neela", word: "نیلا", transliteration: "neela", meaning: "Blue", category: "رنگ (Colors)" },
  { id: "word_hara", word: "ہرا", transliteration: "hara", meaning: "Green", category: "رنگ (Colors)" },
  { id: "word_peela", word: "پیلا", transliteration: "peela", meaning: "Yellow", category: "رنگ (Colors)" },
  { id: "word_safed", word: "سفید", transliteration: "safed", meaning: "White", category: "رنگ (Colors)" },
  { id: "word_kala", word: "کالا", transliteration: "kaala", meaning: "Black", category: "رنگ (Colors)" },
  { id: "word_narangi", word: "نارنجی", transliteration: "narangi", meaning: "Orange", category: "رنگ (Colors)" },
  { id: "word_gulabi", word: "گلابی", transliteration: "gulabi", meaning: "Pink", category: "رنگ (Colors)" },
  // Body Parts
  { id: "word_aankh", word: "آنکھ", transliteration: "aankh", meaning: "Eye", category: "جسم (Body)" },
  { id: "word_naak", word: "ناک", transliteration: "naak", meaning: "Nose", category: "جسم (Body)" },
  { id: "word_kaan", word: "کان", transliteration: "kaan", meaning: "Ear", category: "جسم (Body)" },
  { id: "word_munh", word: "منہ", transliteration: "munh", meaning: "Mouth", category: "جسم (Body)" },
  { id: "word_haath", word: "ہاتھ", transliteration: "haath", meaning: "Hand", category: "جسم (Body)" },
  { id: "word_paaon", word: "پاؤں", transliteration: "paaon", meaning: "Foot", category: "جسم (Body)" },
  { id: "word_sarr", word: "سر", transliteration: "sarr", meaning: "Head", category: "جسم (Body)" },
  { id: "word_dil", word: "دل", transliteration: "dil", meaning: "Heart", category: "جسم (Body)" },
  // Everyday
  { id: "word_paani", word: "پانی", transliteration: "paani", meaning: "Water", category: "روزمرہ (Daily)" },
  { id: "word_khana", word: "کھانا", transliteration: "khaana", meaning: "Food", category: "روزمرہ (Daily)" },
  { id: "word_ghar", word: "گھر", transliteration: "ghar", meaning: "House", category: "روزمرہ (Daily)" },
  { id: "word_kitab", word: "کتاب", transliteration: "kitaab", meaning: "Book", category: "روزمرہ (Daily)" },
  { id: "word_suraj", word: "سورج", transliteration: "suraj", meaning: "Sun", category: "روزمرہ (Daily)" },
  { id: "word_chand", word: "چاند", transliteration: "chaand", meaning: "Moon", category: "روزمرہ (Daily)" },
  { id: "word_phool", word: "پھول", transliteration: "phool", meaning: "Flower", category: "روزمرہ (Daily)" },
  { id: "word_darakht", word: "درخت", transliteration: "darakht", meaning: "Tree", category: "روزمرہ (Daily)" },
];

// ─── URDU SENTENCES ───
export interface UrduSentence {
  id: string;
  sentence: string;
  transliteration: string;
  meaning: string;
  words: { urdu: string; english: string }[];
}

export const URDU_SENTENCES: UrduSentence[] = [
  {
    id: "sent_1", sentence: "میرا نام احمد ہے",
    transliteration: "Mera naam Ahmed hai",
    meaning: "My name is Ahmed",
    words: [{ urdu: "میرا", english: "My" }, { urdu: "نام", english: "name" }, { urdu: "احمد", english: "Ahmed" }, { urdu: "ہے", english: "is" }],
  },
  {
    id: "sent_2", sentence: "یہ بلی ہے",
    transliteration: "Yeh billi hai",
    meaning: "This is a cat",
    words: [{ urdu: "یہ", english: "This" }, { urdu: "بلی", english: "cat" }, { urdu: "ہے", english: "is" }],
  },
  {
    id: "sent_3", sentence: "سورج چمک رہا ہے",
    transliteration: "Suraj chamak raha hai",
    meaning: "The sun is shining",
    words: [{ urdu: "سورج", english: "sun" }, { urdu: "چمک", english: "shining" }, { urdu: "رہا", english: "is" }, { urdu: "ہے", english: "" }],
  },
  {
    id: "sent_4", sentence: "مجھے پانی چاہیے",
    transliteration: "Mujhe paani chaahiye",
    meaning: "I need water",
    words: [{ urdu: "مجھے", english: "I" }, { urdu: "پانی", english: "water" }, { urdu: "چاہیے", english: "need" }],
  },
  {
    id: "sent_5", sentence: "بچے کھیل رہے ہیں",
    transliteration: "Bachche khel rahe hain",
    meaning: "Children are playing",
    words: [{ urdu: "بچے", english: "children" }, { urdu: "کھیل", english: "playing" }, { urdu: "رہے", english: "are" }, { urdu: "ہیں", english: "" }],
  },
  {
    id: "sent_6", sentence: "آج موسم اچھا ہے",
    transliteration: "Aaj mausam achha hai",
    meaning: "The weather is nice today",
    words: [{ urdu: "آج", english: "today" }, { urdu: "موسم", english: "weather" }, { urdu: "اچھا", english: "nice" }, { urdu: "ہے", english: "is" }],
  },
  {
    id: "sent_7", sentence: "میں اسکول جاتا ہوں",
    transliteration: "Main school jaata hoon",
    meaning: "I go to school",
    words: [{ urdu: "میں", english: "I" }, { urdu: "اسکول", english: "school" }, { urdu: "جاتا", english: "go" }, { urdu: "ہوں", english: "" }],
  },
  {
    id: "sent_8", sentence: "پھول خوبصورت ہیں",
    transliteration: "Phool khoobsurat hain",
    meaning: "Flowers are beautiful",
    words: [{ urdu: "پھول", english: "flowers" }, { urdu: "خوبصورت", english: "beautiful" }, { urdu: "ہیں", english: "are" }],
  },
  {
    id: "sent_9", sentence: "چاند آسمان پر ہے",
    transliteration: "Chaand aasmaan par hai",
    meaning: "The moon is in the sky",
    words: [{ urdu: "چاند", english: "moon" }, { urdu: "آسمان", english: "sky" }, { urdu: "پر", english: "on/in" }, { urdu: "ہے", english: "is" }],
  },
  {
    id: "sent_10", sentence: "ماں نے کھانا بنایا",
    transliteration: "Maa ne khaana banaya",
    meaning: "Mother cooked food",
    words: [{ urdu: "ماں", english: "mother" }, { urdu: "نے", english: "" }, { urdu: "کھانا", english: "food" }, { urdu: "بنایا", english: "cooked" }],
  },
];

// ─── STORIES ───
export interface StoryChoice {
  text: string;
  textUrdu: string;
  nextParagraph: number;
}

export interface StoryParagraph {
  text: string;
  textUrdu: string;
  choices?: StoryChoice[];
  isEnding?: boolean;
  vocabulary?: { word: string; meaning: string; transliteration: string }[];
}

export interface Story {
  id: string;
  title: string;
  titleUrdu: string;
  emoji: string;
  moral: string;
  moralUrdu: string;
  paragraphs: StoryParagraph[];
}

export const STORIES: Story[] = [
  {
    id: "story_tota",
    title: "The Chatty Parrot",
    titleUrdu: "چلبلی طوطا",
    emoji: "🦜",
    moral: "True friends help each other",
    moralUrdu: "سچے دوست ایک دوسرے کی مدد کرتے ہیں",
    paragraphs: [
      {
        text: "Once upon a time, in a big green forest, there lived a bright green parrot named Mitthu. Mitthu loved to talk to everyone!",
        textUrdu: "ایک دفعہ کا ذکر ہے، ایک بڑے سبز جنگل میں، میتھو نام کا ایک چمکدار سبز طوطا رہتا تھا۔ میتھو کو سب سے باتیں کرنا پسند تھا!",
        vocabulary: [{ word: "جنگل", meaning: "forest", transliteration: "jangal" }, { word: "طوطا", meaning: "parrot", transliteration: "tota" }],
        choices: [
          { text: "What did Mitthu say?", textUrdu: "میتھو نے کیا کہا؟", nextParagraph: 1 },
          { text: "Who were Mitthu's friends?", textUrdu: "میتھو کے دوست کون تھے؟", nextParagraph: 2 },
        ],
      },
      {
        text: "Mitthu would fly from tree to tree saying 'Salaam! How are you?' to all the animals. Everyone loved Mitthu's cheerful voice.",
        textUrdu: "میتھو درخت سے درخت اڑتا اور سب جانوروں سے کہتا 'سلام! کیسے ہو؟' سب کو میتھو کی خوش مزاج آواز پسند تھی۔",
        vocabulary: [{ word: "درخت", meaning: "tree", transliteration: "darakht" }, { word: "سلام", meaning: "hello", transliteration: "salaam" }],
        choices: [{ text: "Continue the story", textUrdu: "کہانی آگے بڑھاؤ", nextParagraph: 3 }],
      },
      {
        text: "Mitthu's best friend was a little squirrel named Chulbuli. They would play hide and seek among the trees every day.",
        textUrdu: "میتھو کا سب سے اچھا دوست چلبلی نام کی ایک چھوٹی گلہری تھی۔ وہ روز درختوں میں چھپن چھپائی کھیلتے تھے۔",
        vocabulary: [{ word: "گلہری", meaning: "squirrel", transliteration: "gulahri" }, { word: "دوست", meaning: "friend", transliteration: "dost" }],
        choices: [{ text: "Continue the story", textUrdu: "کہانی آگے بڑھاؤ", nextParagraph: 3 }],
      },
      {
        text: "One day, a big storm came! The wind blew so hard that Chulbuli fell from her tree. Mitthu quickly flew down and helped her to safety.",
        textUrdu: "ایک دن بڑا طوفان آیا! اتنی تیز ہوا چلی کہ چلبلی درخت سے گر گئی۔ میتھو نے جلدی سے اڑ کر اسے بچا لیا۔",
        vocabulary: [{ word: "طوفان", meaning: "storm", transliteration: "toofan" }, { word: "ہوا", meaning: "wind", transliteration: "hawa" }],
        choices: [
          { text: "How did Mitthu help?", textUrdu: "میتھو نے کیسے مدد کی؟", nextParagraph: 4 },
          { text: "Was Chulbuli okay?", textUrdu: "چلبلی ٹھیک تھی؟", nextParagraph: 5 },
        ],
      },
      {
        text: "Mitthu used his strong wings to shield Chulbuli from the rain. He carried her to a safe hollow in the tree where they waited together.",
        textUrdu: "میتھو نے اپنے مضبوط پروں سے چلبلی کو بارش سے بچایا۔ اس نے اسے درخت کے ایک محفوظ کھوکھل میں لے گیا جہاں وہ ساتھ مل کر رکے۔",
        vocabulary: [{ word: "پروں", meaning: "wings", transliteration: "paron" }, { word: "بارش", meaning: "rain", transliteration: "barish" }],
        isEnding: true,
      },
      {
        text: "When the storm passed, all the animals cheered for Mitthu! Chulbuli hugged him and said 'You are my best friend forever!'",
        textUrdu: "جب طوفان گزر گیا، سب جانوروں نے میتھو کے لیے خوشی منائی! چلبلی نے اسے گلے لگایا اور کہا 'تم میرے سب سے اچھے دوست ہو ہمیشہ!'",
        vocabulary: [{ word: "خوشی", meaning: "happiness", transliteration: "khushi" }, { word: "دوست", meaning: "friend", transliteration: "dost" }],
        isEnding: true,
      },
    ],
  },
  {
    id: "story_cheunti",
    title: "The Hardworking Ant",
    titleUrdu: "محنتی چیونٹی",
    emoji: "🐜",
    moral: "Hard work always pays off",
    moralUrdu: "محنت کا پھل ہمیشہ ملتا ہے",
    paragraphs: [
      {
        text: "In a small garden, there lived a tiny ant named Mehnati. While other insects played all day, Mehnati worked hard collecting food.",
        textUrdu: "ایک چھوٹے باغ میں محنتی نام کی ایک چھوٹی چیونٹی رہتی تھی۔ جب دوسرے کیڑے دن بھر کھیلتے، محنتی محنت سے کھانا جمع کرتی۔",
        vocabulary: [{ word: "چیونٹی", meaning: "ant", transliteration: "cheenti" }, { word: "باغ", meaning: "garden", transliteration: "baagh" }],
        choices: [
          { text: "Why was she working?", textUrdu: "وہ کیوں محنت کر رہی تھی؟", nextParagraph: 1 },
          { text: "What did the others do?", textUrdu: "دوسروں نے کیا کیا؟", nextParagraph: 2 },
        ],
      },
      {
        text: "'Winter is coming!' said Mehnati. 'I need to save food for the cold days.' She carried grains much bigger than herself!",
        textUrdu: "'سردی آ رہی ہے!' محنتی نے کہا۔ 'مجھے ٹھنڈے دنوں کے لیے کھانا جمع کرنا ہے۔' وہ اپنے سے بڑے دانے اٹھاتی!",
        vocabulary: [{ word: "سردی", meaning: "winter/cold", transliteration: "sardi" }, { word: "کھانا", meaning: "food", transliteration: "khana" }],
        choices: [{ text: "Continue", textUrdu: "آگے بڑھو", nextParagraph: 3 }],
      },
      {
        text: "The grasshopper laughed, 'Why work so hard? Come play with us!' But Mehnati smiled and kept working.",
        textUrdu: "ٹڈے نے ہنسی اڑائی، 'اتنی محنت کیوں؟ آؤ ہمارے ساتھ کھیلو!' لیکن محنتی نے مسکرا کر کام جاری رکھا۔",
        vocabulary: [{ word: "ٹڈا", meaning: "grasshopper", transliteration: "tidda" }, { word: "ہنسی", meaning: "laughter", transliteration: "hansi" }],
        choices: [{ text: "Continue", textUrdu: "آگے بڑھو", nextParagraph: 3 }],
      },
      {
        text: "Winter arrived! Snow covered everything. The grasshopper had no food and was very hungry. He came to Mehnati's door.",
        textUrdu: "سردی آ گئی! برف نے سب ڈھانپ لیا۔ ٹڈے کے پاس کوئی کھانا نہیں تھا اور وہ بہت بھوکا تھا۔ وہ محنتی کے دروازے پر آیا۔",
        vocabulary: [{ word: "برف", meaning: "snow", transliteration: "baraf" }, { word: "بھوکا", meaning: "hungry", transliteration: "bhooka" }],
        choices: [
          { text: "Did Mehnati help?", textUrdu: "کیا محنتی نے مدد کی؟", nextParagraph: 4 },
          { text: "What happened to the grasshopper?", textUrdu: "ٹڈے کا کیا ہوا؟", nextParagraph: 4 },
        ],
      },
      {
        text: "Mehnati shared her food kindly. 'Next year, work hard too!' she said. The grasshopper promised he would. They became good friends.",
        textUrdu: "محنتی نے مہربانی سے اپنا کھانا بانٹا۔ 'اگلے سال تم بھی محنت کرو!' اس نے کہا۔ ٹڈے نے وعدہ کیا۔ وہ اچھے دوست بن گئے۔",
        vocabulary: [{ word: "مہربانی", meaning: "kindness", transliteration: "meherbani" }, { word: "وعدہ", meaning: "promise", transliteration: "waada" }],
        isEnding: true,
      },
    ],
  },
  {
    id: "story_sher",
    title: "The Lion and the Mouse",
    titleUrdu: "شیر اور چوہا",
    emoji: "🦁",
    moral: "Even small friends can be great helpers",
    moralUrdu: "چھوٹے دوست بھی بڑی مدد کر سکتے ہیں",
    paragraphs: [
      {
        text: "A mighty lion was sleeping in the jungle. A tiny mouse ran across his nose and woke him up!",
        textUrdu: "ایک طاقتور شیر جنگل میں سو رہا تھا۔ ایک چھوٹا چوہا اس کی ناک پر دوڑ گیا اور اسے جگا دیا!",
        vocabulary: [{ word: "شیر", meaning: "lion", transliteration: "sher" }, { word: "چوہا", meaning: "mouse", transliteration: "chooha" }],
        choices: [
          { text: "What did the lion do?", textUrdu: "شیر نے کیا کیا؟", nextParagraph: 1 },
          { text: "Was the mouse scared?", textUrdu: "کیا چوہا ڈرا ہوا تھا؟", nextParagraph: 1 },
        ],
      },
      {
        text: "The lion caught the mouse! 'Please let me go!' cried the mouse. 'One day I will help you!' The lion laughed but let him go.",
        textUrdu: "شیر نے چوہے کو پکڑ لیا! 'مجھے جانے دو!' چوہا رویا۔ 'ایک دن میں تمہاری مدد کروں گا!' شیر ہنسا لیکن اسے جانے دیا۔",
        vocabulary: [{ word: "پکڑ", meaning: "caught", transliteration: "pakar" }, { word: "مدد", meaning: "help", transliteration: "madad" }],
        choices: [{ text: "Continue", textUrdu: "آگے بڑھو", nextParagraph: 2 }],
      },
      {
        text: "Days later, the lion got caught in a hunter's net! He roared and roared but could not escape. The little mouse heard him.",
        textUrdu: "کچھ دن بعد شیر شکاری کے جال میں پھنس گیا! وہ دھاڑتا رہا لیکن نکل نہ سکا۔ چھوٹے چوہے نے اسے سنا۔",
        vocabulary: [{ word: "جال", meaning: "net", transliteration: "jaal" }, { word: "شکاری", meaning: "hunter", transliteration: "shikari" }],
        choices: [
          { text: "How did the mouse help?", textUrdu: "چوہے نے کیسے مدد کی؟", nextParagraph: 3 },
        ],
      },
      {
        text: "The mouse chewed through the ropes with his sharp teeth! One by one, the ropes broke. The lion was free!",
        textUrdu: "چوہے نے اپنے تیز دانتوں سے رسیاں کاٹ دیں! ایک ایک کر کے رسیاں ٹوٹ گئیں۔ شیر آزاد ہو گیا!",
        vocabulary: [{ word: "دانت", meaning: "teeth", transliteration: "daant" }, { word: "آزاد", meaning: "free", transliteration: "aazaad" }],
        choices: [{ text: "See the ending", textUrdu: "آخر دیکھو", nextParagraph: 4 }],
      },
      {
        text: "The lion thanked the mouse. 'You were right — even small friends can be great helpers!' They became the best of friends.",
        textUrdu: "شیر نے چوہے کا شکریہ ادا کیا۔ 'تم صحیح تھے — چھوٹے دوست بھی بڑی مدد کر سکتے ہیں!' وہ پکے دوست بن گئے۔",
        vocabulary: [{ word: "شکریہ", meaning: "thank you", transliteration: "shukriya" }, { word: "دوست", meaning: "friend", transliteration: "dost" }],
        isEnding: true,
      },
    ],
  },
  {
    id: "story_kauwa",
    title: "The Thirsty Crow",
    titleUrdu: "پیاسا کوا",
    emoji: "🐦‍⬛",
    moral: "Where there is a will, there is a way",
    moralUrdu: "جہاں چاہ وہاں راہ",
    paragraphs: [
      {
        text: "On a hot summer day, a crow was very thirsty. He flew everywhere looking for water but found none.",
        textUrdu: "گرمیوں کے ایک دن، ایک کوا بہت پیاسا تھا۔ وہ پانی کی تلاش میں ہر جگہ اڑا لیکن پانی نہیں ملا۔",
        vocabulary: [{ word: "کوا", meaning: "crow", transliteration: "kauwa" }, { word: "پیاسا", meaning: "thirsty", transliteration: "pyaasa" }],
        choices: [
          { text: "Did he find water?", textUrdu: "کیا اسے پانی ملا؟", nextParagraph: 1 },
        ],
      },
      {
        text: "Finally, he saw a pot in a garden! But the water was at the very bottom. His beak could not reach it!",
        textUrdu: "آخرکار اسے باغ میں ایک مٹکا نظر آیا! لیکن پانی بالکل نیچے تھا۔ اس کی چونچ نہیں پہنچ سکی!",
        vocabulary: [{ word: "مٹکا", meaning: "pot", transliteration: "matka" }, { word: "چونچ", meaning: "beak", transliteration: "chonch" }],
        choices: [
          { text: "What did the crow do?", textUrdu: "کوے نے کیا کیا؟", nextParagraph: 2 },
          { text: "Did he give up?", textUrdu: "کیا اس نے ہار مان لی؟", nextParagraph: 3 },
        ],
      },
      {
        text: "The crow had an idea! He picked up small pebbles with his beak and dropped them into the pot one by one.",
        textUrdu: "کوے کو ایک ترکیب سوجھی! اس نے اپنی چونچ سے چھوٹے کنکر اٹھائے اور ایک ایک کر کے مٹکے میں ڈالے۔",
        vocabulary: [{ word: "کنکر", meaning: "pebbles", transliteration: "kankar" }, { word: "ترکیب", meaning: "idea/trick", transliteration: "tarkeeb" }],
        choices: [{ text: "Continue", textUrdu: "آگے بڑھو", nextParagraph: 4 }],
      },
      {
        text: "The crow tried to tip the pot over, but it was too heavy. He was sad but then he saw some pebbles on the ground...",
        textUrdu: "کوے نے مٹکا الٹانے کی کوشش کی لیکن وہ بہت بھاری تھا۔ وہ اداس ہوا لیکن پھر اسے زمین پر کچھ کنکر نظر آئے...",
        vocabulary: [{ word: "بھاری", meaning: "heavy", transliteration: "bhaari" }, { word: "اداس", meaning: "sad", transliteration: "udaas" }],
        choices: [{ text: "Continue", textUrdu: "آگے بڑھو", nextParagraph: 4 }],
      },
      {
        text: "As pebbles filled the pot, the water rose higher and higher! Finally, the crow could drink! His clever idea worked!",
        textUrdu: "جیسے جیسے کنکر بھرتے گئے، پانی اوپر آتا گیا! آخرکار کوا پی سکے! اس کی ہوشیار ترکیب کام آ گئی!",
        vocabulary: [{ word: "ہوشیار", meaning: "clever", transliteration: "hoshiyaar" }, { word: "پانی", meaning: "water", transliteration: "paani" }],
        isEnding: true,
      },
    ],
  },
  {
    id: "story_anda",
    title: "The Golden Egg",
    titleUrdu: "سونے کا انڈا",
    emoji: "🥚",
    moral: "Greed leads to losing everything",
    moralUrdu: "لالچ سب کچھ کھو دیتی ہے",
    paragraphs: [
      {
        text: "A farmer had a magical hen that laid one golden egg every day. The farmer sold the eggs and became rich!",
        textUrdu: "ایک کسان کے پاس ایک جادوئی مرغی تھی جو روز ایک سونے کا انڈا دیتی تھی۔ کسان انڈے بیچ کر امیر ہو گیا!",
        vocabulary: [{ word: "کسان", meaning: "farmer", transliteration: "kisaan" }, { word: "مرغی", meaning: "hen", transliteration: "murghi" }],
        choices: [
          { text: "What did the farmer want?", textUrdu: "کسان کیا چاہتا تھا؟", nextParagraph: 1 },
        ],
      },
      {
        text: "But the farmer was greedy. 'If I cut open the hen, I can get ALL the golden eggs at once!' he thought.",
        textUrdu: "لیکن کسان لالچی تھا۔ 'اگر میں مرغی کو کاٹ لوں تو سارے سونے کے انڈے ایک ساتھ مل جائیں گے!' اس نے سوچا۔",
        vocabulary: [{ word: "لالچی", meaning: "greedy", transliteration: "laalchi" }, { word: "سونے", meaning: "golden", transliteration: "sonay" }],
        choices: [
          { text: "Was this a good idea?", textUrdu: "کیا یہ اچھی ترکیب تھی؟", nextParagraph: 2 },
          { text: "What should he do?", textUrdu: "اسے کیا کرنا چاہیے؟", nextParagraph: 3 },
        ],
      },
      {
        text: "The farmer cut open the hen but found nothing inside! It was just a normal hen inside. All the magic was gone.",
        textUrdu: "کسان نے مرغی کو کاٹا لیکن اندر کچھ نہیں ملا! وہ اندر سے عام مرغی تھی۔ سارا جادو ختم ہو گیا۔",
        vocabulary: [{ word: "جادو", meaning: "magic", transliteration: "jaadu" }, { word: "اندر", meaning: "inside", transliteration: "andar" }],
        choices: [{ text: "See the ending", textUrdu: "آخر دیکھو", nextParagraph: 4 }],
      },
      {
        text: "'No, no! One egg a day is enough. I should be patient and grateful,' the farmer should have thought.",
        textUrdu: "'نہیں نہیں! ایک انڈا روز کافی ہے۔ مجھے صبر اور شکر کرنا چاہیے،' کسان کو ایسا سوچنا چاہیے تھا۔",
        vocabulary: [{ word: "صبر", meaning: "patience", transliteration: "sabar" }, { word: "شکر", meaning: "grateful", transliteration: "shukar" }],
        choices: [{ text: "See the ending", textUrdu: "آخر دیکھو", nextParagraph: 4 }],
      },
      {
        text: "The farmer cried and cried. He lost his magical hen because of greed. Remember: be happy with what you have!",
        textUrdu: "کسان روتا رہا۔ لالچ کی وجہ سے اس نے اپنی جادوئی مرغی کھو دی۔ یاد رکھو: جو ہے اس پر خوش رہو!",
        vocabulary: [{ word: "خوش", meaning: "happy", transliteration: "khush" }, { word: "لالچ", meaning: "greed", transliteration: "laalach" }],
        isEnding: true,
      },
    ],
  },
];
