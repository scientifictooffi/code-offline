import type { DocId } from '../types';

export interface DocData {
  title: string;
  /** Имя файла для окна просмотра. */
  file: string;
  reviews?: { author: string; stars: number; text: string }[];
  table?: { head: string[]; rows: string[][]; total: string[] };
}

export const DOCS: Record<DocId, DocData> = {
  reviews: {
    title: 'Отзывы гостей',
    file: 'otzyvy.txt',
    reviews: [
      {
        author: 'Айдана',
        stars: 5,
        text: 'Уютно, кофе горячий, а круассаны разлетаются к девяти. Приходите пораньше.',
      },
      {
        author: 'Ербол ата',
        stars: 5,
        text: 'Хожу каждое утро. Сестра Гульнар обещала пенсионную скидку — надеюсь, бот про неё не забудет.',
      },
      {
        author: 'Марат',
        stars: 4,
        text: 'Раф на кокосовом молоке — лучший в районе. Музыку бы чуть потише.',
      },
    ],
  },
  register: {
    title: 'Кассовый отчёт',
    file: 'kassa_week.csv',
    table: {
      head: ['День', 'Чеков', 'С картой', 'Из них студентов'],
      rows: [
        ['Пн', '118', '21', '5'],
        ['Вт', '104', '19', '4'],
        ['Ср', '110', '18', '5'],
        ['Чт', '115', '20', '5'],
        ['Пт', '126', '22', '5'],
        ['Сб', '160', '25', '6'],
        ['Вс', '141', '15', '5'],
      ],
      total: ['За неделю', '874', '140', '35'],
    },
  },
};
