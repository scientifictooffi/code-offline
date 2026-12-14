import type { Beat } from '../types';
import { N1_CODE, N2_CODE } from './code';

/** Эпизод 1 «Утро»: R1 → N1 → видео 1 → N2 → видео 2. Схема «ошибка → объяснение». */
export const EPISODE1: Beat[] = [
  // Сцена 1.0 · 9:00
  { kind: 'clock', time: '9:00' },
  {
    kind: 'msg',
    from: 'gulnar',
    text: 'Аружан, доброе утро! Сегодня в 18:00 открываемся. Бот должен здороваться с гостем по имени, принимать заказ, а к вечеру — считать скидки. Успеешь?',
  },
  {
    kind: 'story',
    node: 'R1',
    question: 'Что ответит Аружан?',
    options: [
      {
        id: 'confident',
        label: 'Успею, всё будет готово!',
        set: { promise: 'confident' },
        branch: [
          { kind: 'msg', from: 'aruzhan', text: 'Успею, всё будет готово!' },
          { kind: 'msg', from: 'gulnar', text: 'Отлично! Я уже написала гостям, что вечером работает бот.' },
        ],
      },
      {
        id: 'honest',
        label: 'Постараюсь, но Python для меня новый. Могут быть ошибки',
        set: { promise: 'honest' },
        branch: [
          { kind: 'msg', from: 'aruzhan', text: 'Постараюсь, но Python для меня новый. Могут быть ошибки' },
          { kind: 'msg', from: 'gulnar', text: 'Спасибо, что честно. Главное — к вечеру.' },
        ],
      },
    ],
  },
  {
    kind: 'msg',
    from: 'daniyar',
    text: 'Я в самолёте до вечера, буду кидать короткие видео. Начни с приветствия.',
  },

  // Сцена 1.1 · 10:00 · N1 «Приветствие»
  { kind: 'clock', time: '10:00' },
  { kind: 'code', text: N1_CODE },
  {
    kind: 'choice',
    node: 'N1',
    question: 'Что поставить вместо пропуска?',
    hint: 'Подумай: тебе нужно вывести то, что ввёл гость, или само слово? Кавычки превращают всё внутри в обычный текст.',
    options: [
      {
        id: 'quoted',
        label: '"name"',
        mono: true,
        fill: '"name"',
        correct: false,
        set: { name_bug: true },
        branch: [
          {
            kind: 'term',
            run: true,
            lines: [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'ask', prompt: 'Как вас зовут? ', answer: 'Тимур' },
              { k: 'out', text: 'Сәлем, name!' },
            ],
          },
          {
            kind: 'msg',
            from: 'gulnar',
            text: 'Аружан, а кто такой name? Тимур говорит, его так ещё никто не называл.',
          },
          { kind: 'msg', from: 'daniyar', text: 'Знакомая ошибка. Смотри, в чём разница.' },
        ],
      },
      {
        id: 'var',
        label: 'name',
        mono: true,
        fill: 'name',
        correct: true,
        branch: [
          {
            kind: 'term',
            run: true,
            lines: [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'ask', prompt: 'Как вас зовут? ', answer: 'Тимур' },
              { k: 'ok', text: 'Сәлем, Тимур!' },
            ],
          },
          { kind: 'msg', from: 'gulnar', text: 'Узнал!' },
          { kind: 'msg', from: 'daniyar', text: 'Молодец. Вот почему с кавычками вышло бы иначе.' },
        ],
      },
    ],
  },
  { kind: 'video', n: 1, title: 'Переменные', duration: '1:12' },
  { kind: 'note', text: 'Без кавычек — переменная, в кавычках — просто текст' },
  { kind: 'fill', value: 'name', when: (f) => f.name_bug },
  {
    kind: 'term',
    run: true,
    when: (f) => f.name_bug,
    lines: [
      { k: 'cmd', text: 'python bot.py' },
      { k: 'ask', prompt: 'Как вас зовут? ', answer: 'Тимур' },
      { k: 'ok', text: 'Сәлем, Тимур!' },
    ],
  },
  { kind: 'narr', text: 'Аружан исправляет код, и бот здоровается правильно.', when: (f) => f.name_bug, closes: 'N1' },
  // игровой слой: дополнительный вопрос после исправления (без слоя шаг выбрасывается)
  { kind: 'bonus', node: 'N1', when: (f) => f.name_bug },

  // Сцена 1.2 · 11:30 · N2 «Заказ»
  { kind: 'clock', time: '11:30' },
  { kind: 'code', text: N2_CODE },
  {
    kind: 'msg',
    from: 'gulnar',
    text: 'Сегодня акция: к заказу круассан в подарок. Пусть бот спросит, сколько кофе, и посчитает, сколько всего позиций в чеке.',
  },
  {
    kind: 'choice',
    node: 'N2',
    question: 'Что поставить вместо пропуска?',
    hint: 'Что возвращает input() — число или текст? И что будет, если к тексту прибавить 1?',
    options: [
      {
        id: 'str',
        label: 'input("Сколько кофе? ")',
        mono: true,
        fill: 'input("Сколько кофе? ")',
        correct: false,
        set: { type_bug: true },
        branch: [
          {
            kind: 'term',
            run: true,
            lines: [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'ask', prompt: 'Сколько кофе? ', answer: '2' },
              { k: 'err', text: 'Traceback (most recent call last):' },
              { k: 'err', text: '  File "bot.py", line 2, in <module>' },
              { k: 'err', text: 'TypeError: can only concatenate str (not "int") to str' },
            ],
          },
          { kind: 'msg', from: 'aruzhan', text: 'Почему он не сложил 2 и 1?' },
          { kind: 'msg', from: 'daniyar', text: 'Не паникуй, читай последнюю строку ошибки. Сейчас объясню.' },
        ],
      },
      {
        id: 'int',
        label: 'int(input("Сколько кофе? "))',
        mono: true,
        fill: 'int(input("Сколько кофе? "))',
        correct: true,
        branch: [
          {
            kind: 'term',
            run: true,
            lines: [
              { k: 'cmd', text: 'python bot.py' },
              { k: 'ask', prompt: 'Сколько кофе? ', answer: '2' },
              { k: 'ok', text: '3' },
            ],
          },
          { kind: 'msg', from: 'daniyar', text: 'Отлично. А вот что было бы без int().' },
        ],
      },
    ],
  },
  { kind: 'video', n: 2, title: 'Ввод данных и типы', duration: '1:11' },
  { kind: 'note', text: 'input() — всегда строка. Число — через int()' },
  { kind: 'fill', value: 'int(input("Сколько кофе? "))', when: (f) => f.type_bug },
  {
    kind: 'term',
    run: true,
    when: (f) => f.type_bug,
    lines: [
      { k: 'cmd', text: 'python bot.py' },
      { k: 'ask', prompt: 'Сколько кофе? ', answer: '2' },
      { k: 'ok', text: '3' },
    ],
  },
  { kind: 'narr', text: 'Код исправлен, бот считает чек.', when: (f) => f.type_bug, closes: 'N2' },
  { kind: 'bonus', node: 'N2', when: (f) => f.type_bug },

  // Сцена 1.3 · 13:00 · конец эпизода
  { kind: 'clock', time: '13:00' },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => f.promise === 'confident',
    text: 'Бот уже здоровается — гости будут в восторге, я всем рассказала! После обеда — скидки.',
  },
  {
    kind: 'msg',
    from: 'gulnar',
    when: (f) => f.promise !== 'confident',
    text: 'Видишь, получается! После обеда — скидки, правила пришлю.',
  },
];
