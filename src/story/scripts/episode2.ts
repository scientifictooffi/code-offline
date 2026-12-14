import type { Beat, Flags, TermLine } from '../types';
import { N3_CODE, N3_CODE_FIXED, N4_CODE, checkRows, finalCode } from './code';

const confident = (f: Flags) => f.promise === 'confident';
const honest = (f: Flags) => f.promise !== 'confident';
const anyBug = (f: Flags) => f.order_bug || f.logic_bug;
const clean = (f: Flags) => !anyBug(f);
const hotfix = (f: Flags) => anyBug(f) && f.tested;
const complaints = (f: Flags) => anyBug(f) && !f.tested;

const ORDER_EXPLAIN = '70 > 18 — первая ветка сработала, до 60 не дошло';
const LOGIC_EXPLAIN = 'or даёт скидку, если есть хотя бы одно — нужен and';

const testGuest: TermLine[] = [
  { k: 'cmd', text: 'python bot.py' },
  { k: 'ask', prompt: 'Ваш возраст? ', answer: '19' },
  { k: 'out', text: 'Скидка: 5%' },
];

/** Эпизод 2 «День»: R2 → видео 3 → N3 → видео 4 → N4 → сцена 2.3 → N5 → финал. Ошибки N3/N4 скрыты до N5. */
export const EPISODE2: Beat[] = [
  // Сцена 2.0 · 14:00 · R2
  { kind: 'clock', time: '14:00' },
  {
    kind: 'msg',
    from: 'gulnar',
    text: 'Перед скидками посмотри, как у нас всё устроено. Скидываю два файла, но читать сейчас нужно что-то одно — времени мало.',
  },
  {
    kind: 'story',
    node: 'R2',
    question: 'Какой файл открыть?',
    options: [
      {
        id: 'reviews',
        label: 'Отзывы гостей',
        set: { clue: 'reviews' },
        branch: [
          { kind: 'doc', id: 'reviews' },
          { kind: 'note', text: 'Ербол ата — постоянный гость, ему важна пенсионная скидка' },
        ],
      },
      {
        id: 'register',
        label: 'Кассовый отчёт',
        set: { clue: 'register' },
        branch: [
          { kind: 'doc', id: 'register' },
          { kind: 'note', text: 'Карта есть у многих, а студентов среди них мало' },
        ],
      },
    ],
  },
  { kind: 'msg', from: 'daniyar', text: 'В самолёте есть Wi-Fi! Перед скидками посмотри про условия.' },
  { kind: 'video', n: 3, title: 'Условия', duration: '1:21' },
  {
    kind: 'msg',
    from: 'gulnar',
    text: 'Правила такие: всем взрослым (старше 18) скидка 5%, а гостям старше 60 — 20%. Остальным без скидки.',
  },

  // Сцена 2.1 · 14:30 · N3 «Порядок скидок»
  { kind: 'clock', time: '14:30' },
  {
    kind: 'narr',
    text: 'Аружан написала код в том порядке, в каком пришло сообщение, и сомневается:',
  },
  { kind: 'code', text: N3_CODE },
  {
    kind: 'choice',
    node: 'N3',
    question: 'Что делаем с порядком проверок?',
    hint: 'Python проверяет условия сверху вниз и останавливается на первом истинном. Проверь в уме гостя, которому 70.',
    options: [
      {
        id: 'keep',
        label: 'Оставить как есть',
        correct: false,
        set: { order_bug: true },
        branch: [
          { kind: 'term', run: true, lines: testGuest },
          { kind: 'msg', from: 'gulnar', text: 'Работает!' },
        ],
      },
      {
        id: 'swap',
        label: 'Поменять местами проверки «старше 60» и «старше 18»',
        correct: true,
        branch: [
          { kind: 'code', text: N3_CODE_FIXED },
          { kind: 'term', run: true, lines: testGuest },
          { kind: 'note', text: 'Узкое условие — выше' },
        ],
      },
    ],
  },

  // Сцена 2.2 · 15:30 · N4 «Студенческая скидка»
  { kind: 'clock', time: '15:30' },
  { kind: 'msg', from: 'gulnar', text: 'Ой, забыла! Студентам — 10%, но только если у них есть наша карта.' },
  { kind: 'msg', from: 'daniyar', text: 'Два условия сразу — вот как их соединять.' },
  { kind: 'video', n: 4, title: 'and / or', duration: '1:08' },
  { kind: 'code', text: N4_CODE },
  {
    kind: 'choice',
    node: 'N4',
    question: 'Что поставить вместо пропуска?',
    hint: 'Скидка нужна тому, кто и студент, и с картой одновременно — или хватит чего-то одного?',
    options: [
      {
        id: 'or',
        label: 'or',
        mono: true,
        fill: 'or',
        correct: false,
        set: { logic_bug: true },
        branch: [{ kind: 'msg', from: 'aruzhan', text: 'Протестирую вечером, Гүлнар апай уже звонит.' }],
      },
      {
        id: 'and',
        label: 'and',
        mono: true,
        fill: 'and',
        correct: true,
        branch: [{ kind: 'note', text: 'and — оба условия, or — хватит одного' }],
      },
    ],
  },

  // Сцена 2.3 · 17:30 · перед запуском
  { kind: 'clock', time: '17:30' },
  { kind: 'msg', from: 'daniyar', text: 'Сел в такси, связи почти нет. Решай сама.' },
  {
    kind: 'msg',
    from: 'gulnar',
    when: confident,
    text: 'Гости уже спрашивают про бота — ты же обещала! Запускаем?',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: honest,
    text: 'Через полчаса гости. Что скажешь, запускаем?',
  },

  // Сцена 3.0 · N5 «Запуск»
  {
    kind: 'choice',
    node: 'N5',
    question: 'Что делаем перед запуском?',
    hint: 'У тебя три очень разных гостя: студент без карты, гость 70 лет и гостья с картой. Что будет, если бот ошибётся уже при настоящих гостях?',
    options: [
      {
        id: 'test',
        label: 'Сначала проверю на трёх гостях',
        correct: true,
        set: { tested: true },
        branch: [
          {
            kind: 'term',
            run: true,
            lines: (f) => [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'out', text: 'Проверка на трёх гостях:' },
              { k: 'table', rows: checkRows(f) },
            ],
          },
        ],
      },
      {
        id: 'launch',
        label: 'Запускаем, всё работает',
        correct: false,
        set: { tested: false },
        branch: [
          {
            kind: 'term',
            run: true,
            lines: [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'ok', text: '{bot} запущен. Гости заходят.' },
            ],
          },
          {
            kind: 'msg',
            from: 'daniyar',
            when: clean,
            text: 'В этот раз повезло, но в следующий раз тестируй.',
          },
        ],
      },
    ],
  },

  // Финал «Чистый релиз»
  { kind: 'clock', time: '18:00', when: clean },
  { kind: 'narr', text: 'Ербол ата получает свои 20%.', when: clean },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => clean(f) && confident(f),
    text: 'Как и обещала, всё готово! Рахмет!',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => clean(f) && honest(f),
    text: 'А говорила, что новичок! Рахмет!',
  },

  // Финал «Релиз с хотфиксом»
  { kind: 'code', text: (f) => finalCode(f, false), when: hotfix },
  {
    kind: 'note',
    text: ORDER_EXPLAIN,
    when: (f) => hotfix(f) && f.order_bug && f.logic_bug,
  },
  {
    kind: 'note',
    text: ORDER_EXPLAIN,
    when: (f) => hotfix(f) && f.order_bug && !f.logic_bug,
    button: 'Исправить',
  },
  { kind: 'note', text: LOGIC_EXPLAIN, when: (f) => hotfix(f) && f.logic_bug, button: 'Исправить' },
  { kind: 'code', text: (f) => finalCode(f, true), when: hotfix },
  {
    kind: 'term',
    run: true,
    when: hotfix,
    lines: (f) => [
      { k: 'cmd', text: 'python bot.py' },
      { k: 'out', text: 'Проверка на трёх гостях:' },
      { k: 'table', rows: checkRows(f, true) },
    ],
  },
  { kind: 'narr', text: 'Аружан исправляет код.', when: hotfix },
  { kind: 'clock', time: '18:00', when: hotfix },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => hotfix(f) && confident(f),
    text: 'Успела в последнюю минуту, я уже нервничала.',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => hotfix(f) && honest(f),
    text: 'Ты предупреждала про ошибки — хорошо, что проверила.',
  },
  { kind: 'msg', from: 'daniyar', when: hotfix, text: 'Тесты спасли релиз.' },

  // Финал «Жалобы в первый час»
  { kind: 'clock', time: '18:20', when: complaints },
  {
    kind: 'msg',
    from: 'erbol',
    when: (f) => complaints(f) && f.order_bug,
    text: 'Мне всегда давали скидку как пенсионеру, а бот назвал меня просто взрослым.',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => complaints(f) && f.logic_bug,
    text: 'Почему скидку студента получает каждый с картой? Касса в минусе.',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => complaints(f) && confident(f),
    text: 'Ты же обещала, что всё будет готово… Я всем рассказала.',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => complaints(f) && honest(f),
    text: 'Ты предупреждала, что будут ошибки. Исправим к завтрашнему утру.',
  },
  { kind: 'clock', time: '21:00', when: complaints },
  { kind: 'code', text: (f) => finalCode(f, false), when: complaints },
  { kind: 'narr', text: 'Разбор с Данияром: он показывает строку с ошибкой.', when: complaints },
  {
    kind: 'msg',
    from: 'daniyar',
    when: (f) => complaints(f) && f.order_bug && f.logic_bug,
    text: ORDER_EXPLAIN,
  },
  {
    kind: 'msg',
    from: 'daniyar',
    when: (f) => complaints(f) && f.order_bug && !f.logic_bug,
    text: ORDER_EXPLAIN,
    button: 'Исправить',
  },
  {
    kind: 'msg',
    from: 'daniyar',
    when: (f) => complaints(f) && f.logic_bug,
    text: LOGIC_EXPLAIN,
    button: 'Исправить',
  },
  { kind: 'code', text: (f) => finalCode(f, true), when: complaints },
  { kind: 'narr', text: 'Аружан исправляет бота.', when: complaints },
  {
    kind: 'msg',
    from: 'daniyar',
    when: complaints,
    text: 'Ошибаются все. Завтра перед запуском — три тестовых гостя.',
  },

  // Игровой слой: дополнительные вопросы по узлам с ошибкой, когда ошибка уже раскрыта и объяснена
  { kind: 'bonus', node: 'N3', when: (f) => f.order_bug },
  { kind: 'bonus', node: 'N4', when: (f) => f.logic_bug },

  // Выплаты за предыдущие решения (в любом финале)
  { kind: 'msg', from: 'timur', when: (f) => f.name_bug, text: 'Сегодня бот хотя бы знает, что я не name.' },
  { kind: 'msg', from: 'gulnar', when: (f) => f.type_bug, text: 'И круассаны считает правильно, а не красными буквами.' },
  {
    kind: 'note',
    when: (f) => f.clue === 'reviews' && f.order_bug,
    text: 'Я ведь читала отзыв Ербола ата…',
  },
  {
    kind: 'msg',
    from: 'erbol',
    when: (f) => f.clue === 'reviews' && !f.order_bug,
    text: 'Бот не забыл про меня, спасибо, кызым.',
  },
  {
    kind: 'note',
    when: (f) => f.clue === 'register' && f.logic_bug,
    text: '140 карт и только 35 студентов — вот почему касса ушла в минус',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => f.clue === 'register' && !f.logic_bug,
    text: 'Скидка только тем, кому положено, — именно так!',
  },
];
