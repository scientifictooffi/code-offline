import type { TestItem } from './types';

/** Форма A. Первый вариант в каждом задании — верный; на экране варианты перемешиваются. */
export const FORM_A: readonly TestItem[] = [
  {
    id: 'A1',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'x = 10\nx = x - 3\nx = x * 2\nprint(x)',
    options: [
      { id: 'a', text: '14' },
      { id: 'b', text: '7' },
      { id: 'c', text: '20' },
    ],
    correct: 'a',
  },
  {
    id: 'A2',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'greeting = "Сәлем"\ngreeting = "greeting"\nprint(greeting)',
    options: [
      { id: 'a', text: 'greeting' },
      { id: 'b', text: 'Сәлем' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'A3',
    episode: 1,
    prompt: 'Пользователь сначала ввёл 2, затем 3. Что выведет программа?',
    code: 'x = input()\ny = input()\nprint(x + y)',
    options: [
      { id: 'a', text: '23' },
      { id: 'b', text: '5' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'A4',
    episode: 1,
    prompt: 'Программа выдаёт ошибку TypeError. Какое исправление правильное?',
    code: 'price = input("Цена: ")\ntotal = price + 500\nprint(total)',
    options: [
      { id: 'a', text: 'Заменить первую строку на `price = int(input("Цена: "))`' },
      { id: 'b', text: 'Заменить первую строку на `price = input(int("Цена: "))`' },
      { id: 'c', text: 'Заменить вторую строку на `total = int(price + 500)`' },
    ],
    correct: 'a',
  },
  {
    id: 'A5',
    episode: 1,
    prompt: 'Что выведет программа?',
    code: 'x = "3"\ny = int(x) + 4\nprint(y)',
    options: [
      { id: 'a', text: '7' },
      { id: 'b', text: '34' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'A6',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 't = 15\nif t > 15:\n    print("Тепло")\nelse:\n    print("Прохладно")',
    options: [
      { id: 'a', text: 'Прохладно' },
      { id: 'b', text: 'Тепло' },
      { id: 'c', text: 'Тепло и Прохладно' },
    ],
    correct: 'a',
  },
  {
    id: 'A7',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 'score = 85\nif score >= 50:\n    print("Зачёт")\nelif score >= 80:\n    print("Хорошо")\nelse:\n    print("Незачёт")',
    options: [
      { id: 'a', text: 'Зачёт' },
      { id: 'b', text: 'Хорошо' },
      { id: 'c', text: 'Зачёт и Хорошо' },
    ],
    correct: 'a',
  },
  {
    id: 'A8',
    episode: 2,
    prompt: 'Что выведет программа?',
    code: 'age = 20\nmoney = 3000\nif age >= 18 and money >= 5000:\n    print("Можно купить")\nelse:\n    print("Нельзя")',
    options: [
      { id: 'a', text: 'Нельзя' },
      { id: 'b', text: 'Можно купить' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
  },
  {
    id: 'A9',
    episode: 2,
    prompt: 'Доставка бесплатная, если сумма заказа больше 10 000 или клиент живёт в Алматы. Какое условие написано правильно?',
    options: [
      { id: 'a', text: '`if total > 10000 or city == "Алматы":`' },
      { id: 'b', text: '`if total > 10000 and city == "Алматы":`' },
      { id: 'c', text: '`if total > 10000 or city = "Алматы":`' },
    ],
    correct: 'a',
  },
  {
    id: 'A10',
    episode: 2,
    prompt: 'В какой строке ошибка?',
    code: 'age = 20\nif age = 18:\n    print("Ровно 18")',
    options: [
      { id: 'a', text: 'В строке 2: для сравнения нужно `==`' },
      { id: 'b', text: 'В строке 1: нужно `age == 20`' },
      { id: 'c', text: 'В строке 3: не хватает `else`' },
    ],
    correct: 'a',
  },
];
