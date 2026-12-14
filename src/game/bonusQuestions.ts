import type { NodeN } from '@/data/events';

export interface BonusOption {
  id: string;
  text: string;
}

export interface BonusQuestion {
  node: NodeN;
  prompt: string;
  code: string;
  /** Три варианта; верный всегда один, на экране варианты перемешиваются по сессии и узлу. */
  options: BonusOption[];
  correct: string;
  /** Одно предложение: почему так. */
  why: string;
}

/** По одному вопросу на узел N1–N4. Задания не совпадают с заданиями тестовых форм A и B. */
export const BONUS: Record<Exclude<NodeN, 'N5'>, BonusQuestion> = {
  N1: {
    node: 'N1',
    prompt: 'Что выведет программа?',
    code: 'drink = "латте"\nprint("Ваш заказ: " + drink)',
    options: [
      { id: 'a', text: 'Ваш заказ: латте' },
      { id: 'b', text: 'Ваш заказ: drink' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
    why: 'drink без кавычек — переменная, и Python подставляет её значение «латте»; слово drink вышло бы только в кавычках.',
  },
  N2: {
    node: 'N2',
    prompt: 'Гость ввёл 3. Что выведет программа?',
    code: 'cups = int(input("Сколько чашек? "))\nprint(cups + 2)',
    options: [
      { id: 'a', text: '5' },
      { id: 'b', text: '32' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
    why: 'input() возвращает текст, а int() превращает «3» в число, поэтому считается 3 + 2 = 5.',
  },
  N3: {
    node: 'N3',
    prompt: 'Для 12 чашек бот должен напечатать «Коробка», а печатает «Пакет». Что исправить?',
    code: 'cups = 12\nif cups > 5:\n    print("Пакет")\nelif cups > 10:\n    print("Коробка")',
    options: [
      { id: 'a', text: 'Поменять местами проверки `cups > 10` и `cups > 5`' },
      { id: 'b', text: 'Заменить `elif` на `else`' },
      { id: 'c', text: 'Заменить `>` на `>=` в обеих проверках' },
    ],
    correct: 'a',
    why: 'Python останавливается на первой истинной проверке: 12 > 5 сработало раньше, поэтому узкое условие должно стоять выше.',
  },
  N4: {
    node: 'N4',
    prompt: 'Что выведет программа?',
    code: 'is_student = True\nhas_card = False\nif is_student or has_card:\n    print("Скидка")\nelse:\n    print("Без скидки")',
    options: [
      { id: 'a', text: 'Скидка' },
      { id: 'b', text: 'Без скидки' },
      { id: 'c', text: 'Ошибка' },
    ],
    correct: 'a',
    why: 'or достаточно одного истинного условия: is_student равно True, поэтому скидка есть (с and нужны были бы оба).',
  },
};
