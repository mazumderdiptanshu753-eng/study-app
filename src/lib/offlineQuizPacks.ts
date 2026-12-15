export interface QuizQuestionItem {
  id: string;
  questionEn: string;
  questionBn: string;
  optionsEn: string[];
  optionsBn: string[];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
}

export interface OfflineQuizPack {
  id: string;
  titleEn: string;
  titleBn: string;
  subjectEn: string;
  subjectBn: string;
  level: string;
  estimatedMinutes: number;
  questions: QuizQuestionItem[];
  savedAt?: string;
  bestScore?: number;
  attemptsCount?: number;
  lastAttemptedAt?: string;
  isCustom?: boolean;
}

export const BUILTIN_QUIZ_PACKS: OfflineQuizPack[] = [
  {
    id: "pack-math-algebra-10",
    titleEn: "Madhyamik Algebra & Quadratic Equations",
    titleBn: "মাধ্যমিক বীজগণিত ও দ্বিঘাত সমীকরণ",
    subjectEn: "Mathematics",
    subjectBn: "গণিত",
    level: "Class 9–10",
    estimatedMinutes: 6,
    questions: [
      {
        id: "q-alg-1",
        questionEn: "For the quadratic equation ax² + bx + c = 0 (a ≠ 0), when are the two roots real and equal?",
        questionBn: "ax² + bx + c = 0 (a ≠ 0) দ্বিঘাত সমীকরণের বীজদ্বয় বাস্তব ও সমান হওয়ার শর্ত কোনটি?",
        optionsEn: ["b² − 4ac > 0", "b² − 4ac = 0", "b² − 4ac < 0", "a + b + c = 0"],
        optionsBn: ["b² − 4ac > 0", "b² − 4ac = 0", "b² − 4ac < 0", "a + b + c = 0"],
        correctIndex: 1,
        explanationEn: "When the discriminant Δ = b² − 4ac equals zero, both roots equal −b / (2a).",
        explanationBn: "নিশ্চায়ক D = b² − 4ac = 0 হলে উভয় বীজ বাস্তব ও সমান (−b / 2a) হয়।"
      },
      {
        id: "q-alg-2",
        questionEn: "What is the sum of the roots of 2x² − 7x + 3 = 0?",
        questionBn: "2x² − 7x + 3 = 0 সমীকরণের বীজদ্বয়ের সমষ্টি কত?",
        optionsEn: ["7/2", "−7/2", "3/2", "−3/2"],
        optionsBn: ["7/2", "−7/2", "3/2", "−3/2"],
        correctIndex: 0,
        explanationEn: "Sum of roots α + β = −b/a = −(−7)/2 = 7/2.",
        explanationBn: "বীজদ্বয়ের সমষ্টি α + β = −b/a = −(−7)/2 = 7/2।"
      },
      {
        id: "q-alg-3",
        questionEn: "If x + 1/x = 5, then what is the value of x² + 1/x²?",
        questionBn: "যদি x + 1/x = 5 হয়, তবে x² + 1/x² এর মান কত?",
        optionsEn: ["25", "27", "23", "21"],
        optionsBn: ["25", "27", "23", "21"],
        correctIndex: 2,
        explanationEn: "x² + 1/x² = (x + 1/x)² − 2 = 25 − 2 = 23.",
        explanationBn: "x² + 1/x² = (x + 1/x)² − 2 = 5² − 2 = 23।"
      },
      {
        id: "q-alg-4",
        questionEn: "In a circle, the angle in a semicircle is always:",
        questionBn: "অর্ধবৃত্তস্থ কোণের মান সর্বদা কত হয়?",
        optionsEn: ["45°", "60°", "90°", "180°"],
        optionsBn: ["45°", "60°", "90°", "180°"],
        correctIndex: 2,
        explanationEn: "By Thales' theorem, any angle inscribed in a semicircle is a right angle (90°).",
        explanationBn: "উপপাদ্য অনুযায়ী অর্ধবৃত্তস্থ কোণ সর্বদা সমকোণ অর্থাৎ 90° হয়।"
      },
      {
        id: "q-alg-5",
        questionEn: "What is the value of sin²(35°) + cos²(35°)?",
        questionBn: "sin²(35°) + cos²(35°) এর মান কত?",
        optionsEn: ["0", "1", "1/2", "√3/2"],
        optionsBn: ["0", "1", "1/2", "√3/2"],
        correctIndex: 1,
        explanationEn: "The Pythagorean trigonometric identity states sin²θ + cos²θ = 1 for all real angles θ.",
        explanationBn: "ত্রিকোণমিতিক অভেদ অনুযায়ী যেকোনো কোণ θ-এর জন্য sin²θ + cos²θ = 1।"
      }
    ]
  },
  {
    id: "pack-hs-calculus-12",
    titleEn: "Higher Secondary Calculus & Vectors",
    titleBn: "উচ্চ মাধ্যমিক ক্যালকুলাস ও ভেক্টর",
    subjectEn: "Higher Mathematics",
    subjectBn: "উচ্চতর গণিত",
    level: "Class 11–12",
    estimatedMinutes: 7,
    questions: [
      {
        id: "q-calc-1",
        questionEn: "What is the derivative d/dx [sin(2x)]?",
        questionBn: "d/dx [sin(2x)] এর অন্তরকলজ কত?",
        optionsEn: ["cos(2x)", "2cos(2x)", "−2cos(2x)", "2sin(2x)"],
        optionsBn: ["cos(2x)", "2cos(2x)", "−2cos(2x)", "2sin(2x)"],
        correctIndex: 1,
        explanationEn: "By the chain rule, d/dx [sin(2x)] = cos(2x) · d/dx(2x) = 2cos(2x).",
        explanationBn: "চেইন রুল অনুযায়ী d/dx [sin(2x)] = cos(2x) × 2 = 2cos(2x)।"
      },
      {
        id: "q-calc-2",
        questionEn: "Evaluate the indefinite integral ∫ (1/x) dx (for x ≠ 0):",
        questionBn: "∫ (1/x) dx (x ≠ 0) এর অনির্দিষ্ট সমাকলন কোনটি?",
        optionsEn: ["−1/x² + C", "ln|x| + C", "e^x + C", "x⁰ + C"],
        optionsBn: ["−1/x² + C", "ln|x| + C", "e^x + C", "x⁰ + C"],
        correctIndex: 1,
        explanationEn: "Since d/dx (ln|x|) = 1/x, the integral of 1/x is ln|x| + C.",
        explanationBn: "যেহেতু d/dx (ln|x|) = 1/x, তাই ∫ (1/x) dx = ln|x| + C।"
      },
      {
        id: "q-calc-3",
        questionEn: "What is lim (x → 0) (sin x) / x ?",
        questionBn: "lim (x → 0) (sin x) / x এর মান কত?",
        optionsEn: ["0", "∞", "1", "−1"],
        optionsBn: ["0", "∞", "1", "−1"],
        correctIndex: 2,
        explanationEn: "Standard trigonometric limit: lim (x → 0) (sin x / x) = 1 (with x in radians).",
        explanationBn: "আদর্শ ত্রিকোণমিতিক সীমা অনুযায়ী lim (x → 0) (sin x / x) = 1।"
      },
      {
        id: "q-calc-4",
        questionEn: "Two non-zero vectors A and B are perpendicular if and only if:",
        questionBn: "দুটি অশূন্য ভেক্টর A ও B পরস্পর লম্ব হওয়ার শর্ত কী?",
        optionsEn: ["A · B = 0", "A × B = 0", "|A| = |B|", "A + B = 0"],
        optionsBn: ["A · B = 0", "A × B = 0", "|A| = |B|", "A + B = 0"],
        correctIndex: 0,
        explanationEn: "The dot product A · B = |A||B|cos(90°) = 0 when vectors are orthogonal.",
        explanationBn: "ডট গুণফল A · B = |A||B|cos 90° = 0 হলে ভেক্টরদ্বয় পরস্পর লম্ব হয়।"
      },
      {
        id: "q-calc-5",
        questionEn: "What is the value of i² in complex numbers?",
        questionBn: "জটিল সংখ্যায় i² এর মান কত?",
        optionsEn: ["1", "−1", "i", "0"],
        optionsBn: ["1", "−1", "i", "0"],
        correctIndex: 1,
        explanationEn: "By definition of the imaginary unit i = √(−1), so i² = −1.",
        explanationBn: "কাল্পনিক একক i = √(−1) এর সংজ্ঞানুযায়ী i² = −1।"
      }
    ]
  },
  {
    id: "pack-science-physics",
    titleEn: "Physical Science & Laws of Motion",
    titleBn: "ভৌতবিজ্ঞান ও গতির সূত্রাবলি",
    subjectEn: "Physics & Science",
    subjectBn: "ভৌতবিজ্ঞান",
    level: "Class 9–12",
    estimatedMinutes: 5,
    questions: [
      {
        id: "q-phy-1",
        questionEn: "What is the SI unit of electrical resistance?",
        questionBn: "তড়িৎ রোধের (Electrical Resistance) SI একক কী?",
        optionsEn: ["Volt (V)", "Ampere (A)", "Ohm (Ω)", "Watt (W)"],
        optionsBn: ["ভোল্ট (V)", "অ্যাম্পিয়ার (A)", "ওহম (Ω)", "ওয়াট (W)"],
        correctIndex: 2,
        explanationEn: "From Ohm's law R = V/I, electrical resistance is measured in Ohms (Ω).",
        explanationBn: "ওহমের সূত্র R = V/I অনুযায়ী রোধের SI একক ওহম (Ω)।"
      },
      {
        id: "q-phy-2",
        questionEn: "Which Newton's law defines force quantitatively as F = ma?",
        questionBn: "নিউটনের কোন গতিসূত্র থেকে বলের পরিমাপ F = ma পাওয়া যায়?",
        optionsEn: ["First Law", "Second Law", "Third Law", "Law of Gravitation"],
        optionsBn: ["প্রথম সূত্র", "দ্বিতীয় সূত্র", "তৃতীয় সূত্র", "মহাকর্ষ সূত্র"],
        correctIndex: 1,
        explanationEn: "Newton's Second Law states rate of change of momentum is proportional to applied force (F = ma).",
        explanationBn: "নিউটনের দ্বিতীয় গতিসূত্র থেকে ভরবেগের পরিবর্তনের হার ও বলের পরিমাপ F = ma পাওয়া যায়।"
      },
      {
        id: "q-phy-3",
        questionEn: "What is the chemical formula of Washing Soda?",
        questionBn: "কাপড় কাচা সোডার (Washing Soda) রাসায়নিক সংকেত কোনটি?",
        optionsEn: ["NaHCO₃", "Na₂CO₃·10H₂O", "NaCl", "CaCO₃"],
        optionsBn: ["NaHCO₃", "Na₂CO₃·10H₂O", "NaCl", "CaCO₃"],
        correctIndex: 1,
        explanationEn: "Washing soda is hydrated sodium carbonate (Na₂CO₃·10H₂O), whereas NaHCO₃ is baking soda.",
        explanationBn: "সোডিয়াম কার্বনেট ডেকাহাইড্রেট (Na₂CO₃·10H₂O) হলো কাপড় কাচা সোডা।"
      },
      {
        id: "q-phy-4",
        questionEn: "Which organelle is known as the powerhouse of the cell?",
        questionBn: "কোষের কোন অঙ্গাণুকে 'কোষের শক্তিঘর' বলা হয়?",
        optionsEn: ["Ribosome", "Mitochondria", "Nucleus", "Golgi Body"],
        optionsBn: ["রাইবোজোম", "মাইটোকন্ড্রিয়া", "নিউক্লিয়াস", "গলগি বডি"],
        correctIndex: 1,
        explanationEn: "Mitochondria generate most of the cell's ATP via aerobic cellular respiration.",
        explanationBn: "মাইটোকন্ড্রিয়া সবাত শ্বসনের মাধ্যমে কোষের প্রয়োজনীয় ATP শক্তি উৎপাদন করে।"
      }
    ]
  },
  {
    id: "pack-govt-gk-aptitude",
    titleEn: "Competitive Aptitude & General Knowledge",
    titleBn: "প্রতিযোগিতামূলক গণিত ও সাধারণ জ্ঞান",
    subjectEn: "Govt Job & GK",
    subjectBn: "চাকরির প্রস্তুতি ও জিকে",
    level: "Competitive / Diploma",
    estimatedMinutes: 6,
    questions: [
      {
        id: "q-gk-1",
        questionEn: "A train 150 m long runs at 54 km/h. How long does it take to cross an electric pole?",
        questionBn: "১৫০ মিটার দীর্ঘ একটি ট্রেন ৫৪ কিমি/ঘণ্টা বেগে চললে একটি ইলেকট্রিক পোস্ট অতিক্রম করতে কত সময় লাগবে?",
        optionsEn: ["8 seconds", "10 seconds", "12 seconds", "15 seconds"],
        optionsBn: ["৮ সেকেন্ড", "১০ সেকেন্ড", "১২ সেকেন্ড", "১৫ সেকেন্ড"],
        correctIndex: 1,
        explanationEn: "Speed = 54 × (5/18) = 15 m/s. Time = Distance / Speed = 150 / 15 = 10 seconds.",
        explanationBn: "বেগ = ৫৪ × (৫/১৮) = ১৫ মি/সে.। সময় = ১৫০ / ১৫ = ১০ সেকেন্ড।"
      },
      {
        id: "q-gk-2",
        questionEn: "Which Article of the Indian Constitution guarantees Right to Equality before Law?",
        questionBn: "ভারতীয় সংবিধানের কোন অনুচ্ছেদে আইনের দৃষ্টিতে সাম্যের অধিকার (Right to Equality) দেওয়া হয়েছে?",
        optionsEn: ["Article 14", "Article 19", "Article 21", "Article 32"],
        optionsBn: ["অনুচ্ছেদ ১৪", "অনুচ্ছেদ ১৯", "অনুচ্ছেদ ২১", "অনুচ্ছেদ ৩২"],
        correctIndex: 0,
        explanationEn: "Article 14 ensures equality before the law and equal protection of the laws.",
        explanationBn: "সংবিধানের ১৪ নং অনুচ্ছেদে আইনের দৃষ্টিতে সমতার অধিকার স্বীকৃত।"
      },
      {
        id: "q-gk-3",
        questionEn: "If a product bought for ₹800 is sold for ₹960, what is the profit percentage?",
        questionBn: "কোনো দ্রব্য ৮০০ টাকায় কিনে ৯৬০ টাকায় বিক্রি করলে শতকরা লাভ কত হবে?",
        optionsEn: ["15%", "18%", "20%", "25%"],
        optionsBn: ["১৫%", "১৮%", "২০%", "২৫%"],
        correctIndex: 2,
        explanationEn: "Profit = 960 − 800 = 160. Profit % = (160 / 800) × 100 = 20%.",
        explanationBn: "লাভ = ৯৬০ − ৮০০ = ১৬০ টাকা। শতকরা লাভ = (১৬০ / ৮০০) × ১০০ = ২০%।"
      },
      {
        id: "q-gk-4",
        questionEn: "In digital electronics, what is the output of an AND gate when inputs are 1 and 0?",
        questionBn: "ডিজিটাল ইলেকট্রনিক্সে AND গেটের ইনপুট ১ এবং ০ হলে আউটপুট কত হয়?",
        optionsEn: ["1", "0", "Undefined", "Both 1 and 0"],
        optionsBn: ["১", "০", "অনির্দিষ্ট", "১ এবং ০ উভয়ই"],
        correctIndex: 1,
        explanationEn: "An AND gate outputs 1 only when ALL inputs are 1; otherwise the output is 0.",
        explanationBn: "AND গেটের সব ইনপুট ১ হলেই কেবল আউটপুট ১ হয়, নতুবা আউটপুট ০ হয়।"
      }
    ]
  }
];
