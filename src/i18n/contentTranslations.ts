import type { GamePreset, Lang, QuizGame, QuizQuestion } from '../types/quiz';

/**
 * Translations for built-in demo quizzes, questions, and puzzle packs.
 * User-created quizzes are NOT translated and pass through verbatim.
 */
const QUIZ_PACK_I18N: Record<string, { title: Record<Lang, string>; desc: Record<Lang, string> }> = {
  'qpack-kazakh-20': {
    title: {
      kk: 'Қазақстан білімпазы',
      ru: 'Знаток Казахстана',
      en: 'Qazaqstan Explorer',
    },
    desc: {
      kk: 'Лексика, грамматика, мақал-мәтел, тарих, география және аудио-тапсырмалар.',
      ru: 'Лексика, грамматика, пословицы, история, география и аудио-задания.',
      en: 'Vocabulary, grammar, proverbs, history, geography, and audio items.',
    },
  },
  'qpack-maqal-quick': {
    title: {
      kk: 'Мақал-мәтел және тіл (Жылдам 5)',
      ru: 'Пословицы и язык (Быстрые 5)',
      en: 'Proverbs & Language (Quick 5)',
    },
    desc: {
      kk: 'Live Kahoot немесе сабақтың басына арналған қысқа ойын.',
      ru: 'Короткая игра для Live Kahoot или начала урока.',
      en: 'Short warm-up quiz for Live Kahoot or class openers.',
    },
  },
  'qpack-geo-tarih': {
    title: {
      kk: 'Тарих пен География',
      ru: 'История и география',
      en: 'History & Geography',
    },
    desc: {
      kk: 'Қазақ хандығы, Алтын адам, Хан Тәңірі және Каспий жағалауы.',
      ru: 'Казахское ханство, Золотой человек, Хан-Тенгри и побережье Каспия.',
      en: 'Kazakh Khanate, Golden Man, Khan Tengri, and Caspian coast.',
    },
  },
};

const QUESTION_EXPLANATION_I18N: Record<string, { ru: string; en: string }> = {
  q1: {
    ru: 'Полная пословица: «Еңбек етсең ерінбей, тояды қарның тіленбей».',
    en: 'Full proverb: "If you work tirelessly, you will always be provided for."',
  },
  q2: {
    ru: 'Высота пика Хан-Тенгри составляет 7 010 метров над уровнем моря.',
    en: 'Khan Tengri peak stands at 7,010 meters above sea level.',
  },
  q3: {
    ru: '«Бәйтерек» — высокое священное дерево с глубокими корнями (древо жизни).',
    en: '"Baiterek" is a tall sacred tree with deep roots (tree of life).',
  },
  q4: {
    ru: 'Ханы Керей и Жанибек основали Казахское ханство в 1465 году в долине рек Чу и Талас.',
    en: 'Khans Kerey and Zhanibek founded the Kazakh Khanate in 1465.',
  },
  q5: {
    ru: '«-лар» — окончание множественного числа, «-да» — местный падеж.',
    en: '"-лар" is the plural suffix and "-да" is the locative case suffix.',
  },
  q6: {
    ru: 'Актау — столица Мангистауской области и знаменитый портовый город с маяком.',
    en: 'Aktau is a major Caspian port city famous for its coastal lighthouse.',
  },
  q7: {
    ru: 'Пословица выражает глубокую любовь к родной земле.',
    en: 'This proverb celebrates deep love for one’s homeland.',
  },
  q8: {
    ru: 'Шанырак — символ семейного очага, единства и небесного свода.',
    en: 'The Shanyrak symbolizes family harmony and the dome of the sky.',
  },
  q9: {
    ru: '45 «Слов назидания» Абая — золотой фонд казахской философии.',
    en: 'Abai’s 45 Words of Edification are a cornerstone of Kazakh philosophy.',
  },
  q10: {
    ru: 'По закону сингармонизма ә, ө, ү, і, е — мягкие (передние) гласные.',
    en: 'In Kazakh vowel harmony, ә, ө, ү, і, е are front (soft) vowels.',
  },
  q11: {
    ru: 'Сырмак — традиционный войлочный ковёр с орнаментом «қошқар мүйіз».',
    en: 'Syrmak is a traditional felt rug decorated with qoşqar müyiz patterns.',
  },
  q12: {
    ru: 'Общая длина Иртыша — 4 248 км, из них 1 700 км в Казахстане.',
    en: 'The Irtysh River spans 4,248 km in total (1,700 km within Kazakhstan).',
  },
  q13: {
    ru: 'В 1969 году в кургане Иссык близ Алматы был найден сакский воин в золотом облачении.',
    en: 'In 1969, the Golden Man warrior was unearthed in the Issyk burial mound.',
  },
  q14: {
    ru: 'Популярная пословица о силе единства и совместного труда.',
    en: 'A well-known proverb celebrating unity and collective effort.',
  },
  q15: {
    ru: 'В современном казахском кириллическом алфавите 42 буквы (включая 9 исконных звуков).',
    en: 'The Kazakh Cyrillic alphabet has 42 letters, including 9 unique sounds.',
  },
  q16: {
    ru: '«Қош келдіңіз» — тёплое приветствие для гостя.',
    en: '"Қош келдіңіз" is a warm welcome greeting for guests.',
  },
  q17: {
    ru: '«Алғыс айту» означает выражать благодарность.',
    en: '"Алғыс айту" means expressing sincere gratitude.',
  },
  q18: {
    ru: 'Домбра — сердце казахской инструментальной музыки (кюй).',
    en: 'The dombra is the heart of Kazakh instrumental music (kui).',
  },
  q19: {
    ru: 'Юрта — лёгкое в сборке жилище, тёплое зимой и прохладное летом.',
    en: 'A yurt is easily assembled, warm in winter and cool in summer.',
  },
  q20: {
    ru: 'Слово «шамшырақ» в казахском языке означает маяк и путеводный свет.',
    en: '"Shamshyraq" means lighthouse or guiding beacon in Kazakh.',
  },
};

const QUESTION_PROMPT_EXTRA_I18N: Record<string, { ru: string; en: string }> = {
  pic1: { ru: 'Какой это инструмент?', en: 'Which instrument is this?' },
  pic2: { ru: 'Найдите жилище на иллюстрации:', en: 'Identify the dwelling shown:' },
  pic3: { ru: 'Главное животное каравана:', en: 'Main transport of the caravan:' },
  pic4: { ru: 'Эта башня на берегу Каспия:', en: 'This tower on the Caspian coast:' },
  pic5: { ru: 'Священный символ единства:', en: 'Sacred symbol of unity:' },
};

const OPTION_TEXT_I18N: Record<string, { ru: string; en: string }> = {
  // q1
  'тояды қарның тіленбей': { ru: 'тояды қарның тіленбей (всегда будешь сыт)', en: 'тояды қарның тіленбей (never in want)' },
  'келеді бақыт алыстан': { ru: 'келеді бақыт алыстан (счастье издалека)', en: 'келеді бақыт алыстан (distant luck)' },
  'табылады алтын даладан': { ru: 'табылады алтын даладан (золото в степи)', en: 'табылады алтын даладан (gold in steppe)' },
  'көбейеді досың қалада': { ru: 'көбейеді досың қалада (много друзей)', en: 'көбейеді досың қалада (city friends)' },
  // q2
  'Мұзтау': { ru: 'Музтау', en: 'Muztau' },
  'Хан Тәңірі': { ru: 'Хан-Тенгри', en: 'Khan Tengri' },
  'Ақсоран': { ru: 'Аксоран', en: 'Aksoran' },
  'Белуха': { ru: 'Белуха', en: 'Belukha' },
  // q3
  'Зәулім, бәйтерек ағаш (өмір ағашы)': { ru: 'Высокое дерево жизни (тополь)', en: 'Tall sacred tree (tree of life)' },
  'Көктемгі жел': { ru: 'Весенний ветер', en: 'Spring wind' },
  'Биік тас мұнара': { ru: 'Высокая каменная башня', en: 'Tall stone tower' },
  'Терең өзен': { ru: 'Глубокая река', en: 'Deep river' },
  // q4
  '1465 ж.': { ru: '1465 г.', en: '1465' },
  '1511 ж.': { ru: '1511 г.', en: '1511' },
  '1398 ж.': { ru: '1398 г.', en: '1398' },
  '1723 ж.': { ru: '1723 г.', en: '1723' },
  // q5
  'Көптік + жатыс септік': { ru: 'Множественное число + местный падеж', en: 'Plural + locative case' },
  'Тәуелдік + ілік септік': { ru: 'Притяжательное + родительный падеж', en: 'Possessive + genitive case' },
  'Жіктік + барыс септік': { ru: 'Личное + дательный падеж', en: 'Personal + dative case' },
  'Тек көптік жалғау': { ru: 'Только множественное число', en: 'Plural suffix only' },
  // q6
  'Шымкент': { ru: 'Шымкент', en: 'Shymkent' },
  'Ақтау': { ru: 'Актау', en: 'Aktau' },
  'Өскемен': { ru: 'Усть-Каменогорск', en: 'Oskemen' },
  'Талдықорған': { ru: 'Талдыкорган', en: 'Taldykorgan' },
  // q7
  'ыстық': { ru: 'ыстық (горячее)', en: 'ыстық (warmer)' },
  'биік': { ru: 'биік (выше)', en: 'биік (higher)' },
  'алыс': { ru: 'алыс (дальше)', en: 'алыс (farther)' },
  'тез': { ru: 'тез (быстрее)', en: 'тез (faster)' },
  // q8
  'Есік табалдырығы': { ru: 'Порог двери', en: 'Door threshold' },
  'Төбесіндегі дөңгелек күмбез шеңбері': { ru: 'Круглый купольный обод наверху', en: 'Circular skylight crown on top' },
  'Қабырғадағы кереге': { ru: 'Решётчатая стена кереге', en: 'Lattice wall frame (kerege)' },
  'Сыртқы киіз жабындысы': { ru: 'Внешнее войлочное покрытие', en: 'Outer felt covering' },
  // q11
  'Өрнектеліп сырылған киіз төсеніш': { ru: 'Узорный стёганый войлочный ковёр', en: 'Patterned stitched felt rug' },
  'Ағаштан жасалған ыдыс': { ru: 'Деревянная посуда', en: 'Wooden vessel' },
  'Ер-тұрман әшекейі': { ru: 'Украшение конской сбруи', en: 'Horse saddle ornament' },
  'Музыкалық аспап': { ru: 'Музыкальный инструмент', en: 'Musical instrument' },
  // q12
  'Ертіс': { ru: 'Иртыш', en: 'Irtysh' },
  'Тобыл': { ru: 'Тобол', en: 'Tobol' },
  'Іле': { ru: 'Или', en: 'Ili' },
  'Есіл': { ru: 'Ишим (Есиль)', en: 'Ishim (Yesil)' },
  // q13
  'Берел қорғаны': { ru: 'Берельский курган', en: 'Berel mound' },
  'Есік қорғаны': { ru: 'Иссыкский курган', en: 'Issyk mound' },
  'Бесшатыр': { ru: 'Бесшатыр', en: 'Besshatyr' },
  'Шілікті': { ru: 'Шиликты', en: 'Shilikty' },
  // q14
  'тау болар': { ru: 'тау болар (станет горой)', en: 'тау болар (becomes a mountain)' },
  'көл болар': { ru: 'көл болар (станет озером)', en: 'көл болар (becomes a lake)' },
  'шөл болар': { ru: 'шөл болар (станет пустыней)', en: 'шөл болар (becomes a desert)' },
  'жел болар': { ru: 'жел болар (станет ветром)', en: 'жел болар (becomes wind)' },
  // q16
  'Добро пожаловать / Welcome': { ru: 'Добро пожаловать', en: 'Welcome' },
  'Спокойной ночи / Good night': { ru: 'Спокойной ночи', en: 'Good night' },
  'До свидания / Goodbye': { ru: 'До свидания', en: 'Goodbye' },
  'Спасибо / Thank you': { ru: 'Спасибо', en: 'Thank you' },
  // q17
  'Кешірім сұраймын / Извиняюсь': { ru: 'Извиняюсь', en: 'I apologize' },
  'Рақмет айтамын / Благодарю': { ru: 'Благодарю', en: 'Thank you' },
  'Құттықтаймын / Поздравляю': { ru: 'Поздравляю', en: 'Congratulations' },
  'Асығып тұрмын / Тороплюсь': { ru: 'Тороплюсь', en: 'I am in a hurry' },
  // picture words
  'Қобыз': { ru: 'Кобыз', en: 'Kobyz' },
  'Домбыра': { ru: 'Домбра', en: 'Dombra' },
  'Жетіген': { ru: 'Жетыген', en: 'Zhetigen' },
  'Сыбызғы': { ru: 'Сыбызгы', en: 'Sybyzgy' },
  'Дауылпаз': { ru: 'Дауылпаз', en: 'Dauylpaz' },
  'Киіз үй': { ru: 'Юрта (Киіз үй)', en: 'Yurt (Kiiz Uy)' },
  'Керуен сарай': { ru: 'Караван-сарай', en: 'Caravanserai' },
  'Бекініс': { ru: 'Крепость', en: 'Fortress' },
  'Қойма': { ru: 'Склад', en: 'Storehouse' },
  'Күрке': { ru: 'Шалаш', en: 'Hut' },
  'Сарай': { ru: 'Дворец', en: 'Palace' },
  'Қорған': { ru: 'Курган', en: 'Mound' },
  'Жылқы': { ru: 'Лошадь', en: 'Horse' },
  'Түйе': { ru: 'Верблюд', en: 'Camel' },
  'Бұғы': { ru: 'Олень', en: 'Deer' },
  'Қой': { ru: 'Овца', en: 'Sheep' },
  'Шамшырақ (маяк)': { ru: 'Маяк (Шамшырақ)', en: 'Lighthouse (Shamshyraq)' },
  'Жел диірмені': { ru: 'Ветряная мельница', en: 'Windmill' },
  'Шолақ мұнара': { ru: 'Малая башня', en: 'Watchtower' },
  'Құдық': { ru: 'Колодец', en: 'Well' },
  'Ауыл мектебі': { ru: 'Сельская школа', en: 'Village school' },
  'Бөгет': { ru: 'Плотина', en: 'Dam' },
  'Көпір': { ru: 'Мост', en: 'Bridge' },
  'Қылыш': { ru: 'Меч', en: 'Sword' },
  'Шаңырақ': { ru: 'Шанырак', en: 'Shanyrak' },
  'Қалқан': { ru: 'Щит', en: 'Shield' },
  'Тұмар': { ru: 'Тумар (амулет)', en: 'Tumar (amulet)' },
};

export function locQuizTitle(quiz: QuizGame, lang: Lang): string {
  return QUIZ_PACK_I18N[quiz.id]?.title[lang] ?? quiz.title;
}

export function locQuizDesc(quiz: QuizGame, lang: Lang): string {
  return QUIZ_PACK_I18N[quiz.id]?.desc[lang] ?? quiz.description;
}

export function locQuestionPrompt(q: QuizQuestion, lang: Lang): string {
  if (lang === 'ru') return q.promptRu || QUESTION_PROMPT_EXTRA_I18N[q.id]?.ru || q.prompt;
  if (lang === 'en') return q.promptEn || QUESTION_PROMPT_EXTRA_I18N[q.id]?.en || q.prompt;
  return q.prompt;
}

export function locOptionText(text: string, lang: Lang): string {
  if (lang === 'kk') return text;
  return OPTION_TEXT_I18N[text]?.[lang] ?? text;
}

export function locExplanation(q: QuizQuestion, lang: Lang): string {
  if (lang === 'kk') return q.explanation || '';
  return QUESTION_EXPLANATION_I18N[q.id]?.[lang] ?? q.explanation ?? '';
}

export const MATCHING_RIGHT_I18N: Record<string, { ru: string; en: string }> = {
  m1: { ru: 'Круглый купол юрты', en: 'Circular skylight crown of a yurt' },
  m2: { ru: 'Двухструнный национальный инструмент', en: 'Two-stringed national instrument' },
  m3: { ru: 'Традиционный казахский орнамент', en: 'Traditional Kazakh horn ornament' },
  m4: { ru: 'Самая высокая горная вершина (7010 м)', en: 'Highest mountain peak (7,010 m)' },
  m5: { ru: 'Торговая группа на верблюдах', en: 'Trading group traveling by camel' },
  m6: { ru: 'Маяк на берегу Каспия', en: 'Lighthouse on the Caspian shore' },
};

export const SORTING_GROUP_I18N: Record<string, { ru: string; en: string }> = {
  nature: { ru: 'Природа', en: 'Nature' },
  home: { ru: 'Юрта / Быт', en: 'Yurt / Home' },
  city: { ru: 'Город / Культура', en: 'City / Culture' },
};

export const ANAGRAM_HINT_I18N: Record<string, { ru: string; en: string }> = {
  a1: { ru: 'Двухструнный национальный инструмент', en: 'Two-stringed national instrument' },
  a2: { ru: 'Купольный верх юрты', en: 'Top skylight ring of a yurt' },
  a3: { ru: 'Свободная птица на флаге Казахстана', en: 'Soaring eagle on the Kazakh flag' },
  a4: { ru: 'Бескрайняя широкая равнина', en: 'Vast open grassy plain' },
  a5: { ru: 'Портовый город на Каспии', en: 'Caspian port city with a lighthouse' },
};

export const CROSSWORD_CLUE_I18N: Record<string, { ru: string; en: string }> = {
  w1: { ru: '1. По горизонтали: Бескрайняя казахская степь (4)', en: '1. Across: Endless Kazakh steppe (4)' },
  w2: { ru: '2. По вертикали: Портовый город на Каспии с маяком (5)', en: '2. Down: Caspian port city with a lighthouse (5)' },
  w3: { ru: '3. По горизонтали: Выносливое животное каравана (4)', en: '3. Across: Hardy caravan animal (4)' },
  w4: { ru: '4. По горизонтали: Мера скорости в викторине (5)', en: '4. Across: What counts down in a quiz (5)' },
  w5: { ru: '5. По вертикали: Синоним слова «родина, государство» (2)', en: '5. Down: Synonym for country or nation (2)' },
};

export const ODD_ONE_I18N: Record<string, { ru: { prompt: string; reason: string }; en: { prompt: string; reason: string } }> = {
  o1: {
    ru: { prompt: 'Какое слово лишнее?', reason: 'Балхаш — знаменитое озеро (остальные — крупные города).' },
    en: { prompt: 'Which item is the odd one out?', reason: 'Balkhash is primarily a famous lake, unlike the other major cities.' },
  },
  o2: {
    ru: { prompt: 'Найдите лишний звук по мягкости/твёрдости:', reason: '«ұ» — твёрдый гласный, а ә, ө, і — мягкие.' },
    en: { prompt: 'Find the odd vowel by harmony:', reason: '"ұ" is a back (hard) vowel, while ә, ө, і are front (soft).' },
  },
  o3: {
    ru: { prompt: 'Слово, не относящееся к юрте:', reason: 'Шамшырақ — морской маяк, остальные — части юрты.' },
    en: { prompt: 'Word unrelated to a yurt:', reason: 'Shamshyraq means lighthouse; the rest are parts of a yurt.' },
  },
  o4: {
    ru: { prompt: 'Лишнее слово среди инструментов:', reason: 'Баурсак — национальное блюдо.' },
    en: { prompt: 'Odd one out among instruments:', reason: 'Baursak is a traditional fried dough dish.' },
  },
};

export const TRUE_FALSE_I18N: Record<string, { ru: { statement: string; explanation: string }; en: { statement: string; explanation: string } }> = {
  tf1: {
    ru: { statement: 'Казахстан занимает 9-е место в мире по площади.', explanation: 'Да, площадь 2 724 900 км² — 9-я крупнейшая страна.' },
    en: { statement: 'Kazakhstan is the 9th largest country in the world by area.', explanation: 'Yes, at 2,724,900 km² it ranks 9th globally.' },
  },
  tf2: {
    ru: { statement: 'Обе части озера Балхаш полностью пресные.', explanation: 'Нет: западная часть пресная, а восточная — солёная.' },
    en: { statement: 'Both halves of Lake Balkhash are completely freshwater.', explanation: 'No: the western half is fresh and the eastern half is saline.' },
  },
  tf3: {
    ru: { statement: 'Казахское ханство было основано в 1465 году.', explanation: 'Ханы Керей и Жанибек основали его в 1465 году.' },
    en: { statement: 'The Kazakh Khanate was founded in 1465.', explanation: 'Khans Kerey and Zhanibek established it in 1465.' },
  },
  tf4: {
    ru: { statement: '«Қошқар мүйіз» — современный логотип, а не древний орнамент.', explanation: 'Это один из древнейших традиционных казахских узоров.' },
    en: { statement: '"Qoşqar müyiz" is a modern logo, not an ancient motif.', explanation: 'False: it is one of the oldest traditional Kazakh ornaments.' },
  },
  tf5: {
    ru: { statement: '«ә, ғ, қ, ң, ө, ұ, ү, һ, і» — 9 специфических букв казахского алфавита.', explanation: 'Верно, важно использовать шрифты с полной поддержкой этих глифов.' },
    en: { statement: 'ә, ғ, қ, ң, ө, ұ, ү, һ, і are the 9 distinctive Kazakh letters.', explanation: 'Correct — fonts must fully support every Kazakh glyph.' },
  },
};

export const SEQUENCE_I18N: Record<string, { ru: { title: string; steps: Record<string, string> }; en: { title: string; steps: Record<string, string> } }> = {
  seq1: {
    ru: {
      title: 'Расставьте ключевые этапы истории Казахстана по порядку',
      steps: {
        st1: 'Эпоха саков (Золотой человек)',
        st2: 'Основание Казахского ханства',
        st3: 'Рождение Абая Кунанбаева',
        st4: 'Провозглашение независимости',
      },
    },
    en: {
      title: 'Order these key eras of Kazakhstan’s history',
      steps: {
        st1: 'Saka Era (Golden Man)',
        st2: 'Founding of the Kazakh Khanate',
        st3: 'Birth of Abai Kunanbayev',
        st4: 'Independence declared',
      },
    },
  },
  seq2: {
    ru: {
      title: 'Укажите правильный порядок установки юрты',
      steps: {
        k1: 'Раскрыть и связать решётку кереге',
        k2: 'Поднять купол шанырак',
        k3: 'Установить жерди уыки',
        k4: 'Накрыть войлочным покрытием',
      },
    },
    en: {
      title: 'Arrange the steps to assemble a yurt',
      steps: {
        k1: 'Unfold and tie the kerege lattice walls',
        k2: 'Raise the shanyrak skylight crown',
        k3: 'Insert the curved uyk roof poles',
        k4: 'Cover with felt panels',
      },
    },
  },
};

export const MEMORY_RIGHT_I18N: Record<string, { kk: string; ru: string; en: string }> = {
  mem1: { kk: 'Hello', ru: 'Привет', en: 'Hello' },
  mem2: { kk: 'Thanks', ru: 'Спасибо', en: 'Thanks' },
  mem3: { kk: 'Homeland', ru: 'Родина', en: 'Homeland' },
  mem4: { kk: 'Friend', ru: 'Друг', en: 'Friend' },
  mem5: { kk: 'Steppe', ru: 'Степь', en: 'Steppe' },
  mem6: { kk: 'Sea', ru: 'Море', en: 'Sea' },
};

export const TOURNAMENT_TEAMS: Array<{ id: string; label: Record<Lang, string> }> = [
  { id: 't1', label: { kk: 'Тұлпар', ru: 'Тулпар', en: 'Tulpar' } },
  { id: 't2', label: { kk: 'Қыран', ru: 'Кыран', en: 'Qyran' } },
  { id: 't3', label: { kk: 'Барыс', ru: 'Барыс', en: 'Barys' } },
  { id: 't4', label: { kk: 'Ақтау', ru: 'Актау', en: 'Aktau' } },
  { id: 't5', label: { kk: 'Бәйтерек', ru: 'Байтерек', en: 'Baiterek' } },
  { id: 't6', label: { kk: 'Шамшырақ', ru: 'Шамшырак', en: 'Shamshyraq' } },
  { id: 't7', label: { kk: 'Домбыра', ru: 'Домбра', en: 'Dombra' } },
  { id: 't8', label: { kk: 'Керуен', ru: 'Караван', en: 'Caravan' } },
];

export const CROSSWORD_TITLE_I18N = {
  kk: 'Кроссворд',
  ru: 'Кроссворд',
  en: 'Crossword',
};

export function locMatchingRight(id: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return MATCHING_RIGHT_I18N[id]?.[lang] ?? fallback;
}

export function locSortingGroup(id: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return SORTING_GROUP_I18N[id]?.[lang] ?? fallback;
}

export function locAnagramHint(id: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return ANAGRAM_HINT_I18N[id]?.[lang] ?? fallback;
}

export function locCrosswordClue(id: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return CROSSWORD_CLUE_I18N[id]?.[lang] ?? fallback;
}

export function locOddOne(id: string, fallbackPrompt: string, fallbackReason: string, lang: Lang): { prompt: string; reason: string } {
  if (lang === 'kk') return { prompt: fallbackPrompt, reason: fallbackReason };
  return ODD_ONE_I18N[id]?.[lang] ?? { prompt: fallbackPrompt, reason: fallbackReason };
}

export function locTrueFalse(id: string, fallbackStatement: string, fallbackExplanation: string, lang: Lang): { statement: string; explanation: string } {
  if (lang === 'kk') return { statement: fallbackStatement, explanation: fallbackExplanation };
  return TRUE_FALSE_I18N[id]?.[lang] ?? { statement: fallbackStatement, explanation: fallbackExplanation };
}

export function locSequenceTitle(id: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return SEQUENCE_I18N[id]?.[lang]?.title ?? fallback;
}

export function locSequenceStep(seqId: string, stepId: string, fallback: string, lang: Lang): string {
  if (lang === 'kk') return fallback;
  return SEQUENCE_I18N[seqId]?.[lang]?.steps[stepId] ?? fallback;
}

const PRESET_I18N: Record<string, { title: Record<Lang, string>; desc: Record<Lang, string> }> = {
  'preset-kahoot-7': {
    title: {
      kk: '7-сынып Kahoot',
      ru: 'Мой Kahoot для 7 класса',
      en: 'Grade 7 Kahoot',
    },
    desc: {
      kk: '10 сұрақ · 20 сек · командасыз · лидербордпен',
      ru: '10 вопросов · 20 сек · без команд · с лидербордом',
      en: '10 questions · 20 sec · solo · leaderboard on',
    },
  },
  'preset-fast-vocab': {
    title: {
      kk: 'Жылдам лексика',
      ru: 'Быстрая лексика',
      en: 'Fast Vocabulary',
    },
    desc: {
      kk: '8 сұрақ · 15 сек · жылдамдық бонусы · араластыру',
      ru: '8 вопросов · 15 сек · бонус за скорость · перемешивание',
      en: '8 questions · 15 sec · speed bonus · shuffled',
    },
  },
  'preset-daily-challenge': {
    title: {
      kk: 'Күнделікті челлендж',
      ru: 'Дневной челлендж',
      en: 'Daily Challenge',
    },
    desc: {
      kk: '5 сұрақ · 18 сек · 1 әрекет · түсіндірмемен',
      ru: '5 вопросов · 18 сек · 1 попытка · с разбором',
      en: '5 questions · 18 sec · 1 attempt · explanations on',
    },
  },
};

export function locPresetTitle(preset: GamePreset, lang: Lang): string {
  return PRESET_I18N[preset.id]?.title[lang] ?? preset.title;
}

export function locPresetDesc(preset: GamePreset, lang: Lang): string {
  return PRESET_I18N[preset.id]?.desc[lang] ?? preset.description;
}

