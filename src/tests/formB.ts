import type { TestItem } from './types';

/** Форма B. Первый вариант в каждом задании — верный; на экране варианты перемешиваются. */
export const FORM_B: readonly TestItem[] = [
  {
    id: 'B1',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'y = 4\ny = y + 6\ny = y * 3\nprint(y)',
    options: [
      { id: 'a', text: '30' },
      { id: 'b', text: '10' },
      { id: 'c', text: '12' },
    ],
    correct: 'a',
  },
  {
    id: 'B2',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'word = "Python"\nword = "word"\nprint(word)',
    options: [
      { id: 'a', text: 'word' },
      { id: 'b', text: 'Python' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'B3',
    episode: 1,
    prompt: 'Пользователь сначала ввёл 1, затем 9. Что выведет программа?',
    code: 'a = input()\nb = input()\nprint(a + b)',
    options: [
      { id: 'a', text: '19' },
      { id: 'b', text: '10' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'B4',
    episode: 1,
    prompt: 'Программа выдаёт ошибку TypeError. Какое исправление правильное?',
    code: 'count = input("Сколько билетов: ")\ntotal = count + 2\nprint(total)',
    options: [
      { id: 'a', text: 'Заменить первую строку на `count = int(input("Сколько билетов: "))`' },
      { id: 'b', text: 'Заменить первую строку на `count = input(int("Сколько билетов: "))`' },
      { id: 'c', text: 'Заменить вторую строку на `total = int(count + 2)`' },
    ],
    correct: 'a',
  },
  {
    id: 'B5',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'a = "6"\nb = int(a) + 1\nprint(b)',
    options: [
      { id: 'a', text: '7' },
      { id: 'b', text: '61' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'B6',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 'speed = 60\nif speed > 60:\n    print("Штраф")\nelse:\n    print("Всё в порядке")',
    options: [
      { id: 'a', text: 'Всё в порядке' },
      { id: 'b', text: 'Штраф' },
      { id: 'c', text: 'Штраф и Всё в порядке' },
    ],
    correct: 'a',
  },
  {
    id: 'B7',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 'temp = 35\nif temp > 20:\n    print("Тепло")\nelif temp > 30:\n    print("Жара")\nelse:\n    print("Холодно")',
    options: [
      { id: 'a', text: 'Тепло' },
      { id: 'b', text: 'Жара' },
      { id: 'c', text: 'Тепло и Жара' },
    ],
    correct: 'a',
  },
  {
    id: 'B8',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 'age = 16\nscore = 90\nif age >= 18 and score >= 80:\n    print("Принят")\nelse:\n    print("Не принят")',
    options: [
      { id: 'a', text: 'Не принят' },
      { id: 'b', text: 'Принят' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'B9',
    episode: 2,
    prompt: 'Вход бесплатный, если гостю меньше 12 лет или у него пригласительный билет. Какое условие написано правильно?',
    options: [
      { id: 'a', text: '`if age < 12 or ticket == "пригласительный":`' },
      { id: 'b', text: '`if age < 12 and ticket == "пригласительный":`' },
      { id: 'c', text: '`if age < 12 or ticket = "пригласительный":`' },
    ],
    correct: 'a',
  },
  {
    id: 'B10',
    episode: 2,
    prompt: 'В какой строке ошибка?',
    code: 'score = 100\nif score = 100:\n    print("Максимум")',
    options: [
      { id: 'a', text: 'В строке 2: для сравнения нужно `==`' },
      { id: 'b', text: 'В строке 1: нужно `score == 100`' },
      { id: 'c', text: 'В строке 3: не хватает `else`' },
    ],
    correct: 'a',
  },
];
