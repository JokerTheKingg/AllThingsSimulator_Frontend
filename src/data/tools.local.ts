import type { Tool } from "./types";

/**
 * Локальний каталог інструментів.
 *
 * Це і єдине джерело правди, поки бекенд не віддає GET /api/tools.
 * Фронт показує ці дані, якщо API недоступний — сайт не має право лишатись порожнім.
 * Коли бекенд почне віддавати каталог, цей масив лишається як fallback
 * і як зразок для сіду на стороні бекенда.
 *
 * Узгоджений список (слідкуємо йому, нові не додаємо без домовленості):
 * лічильник Гейгера, піксельна лінійка, барометр, термометр, радіо, монетка,
 * осцилограф, CRT / Glitch Lab, клітинні автомати, генератор візуального хаосу,
 * falling sand.
 */
export const tools: Tool[] = [
  {
    slug: "geiger",
    name: "Лічильник Гейгера",
    category: "Симулятори",
    description: "Детектор радіації для світу без жодної радіації. Клацає голосніше там, де небезпечніше.",
    meta: "18 CPM",
    accent: "green",
    icon: "radar",
    status: "planned",
  },
  {
    slug: "ruler",
    name: "Піксельна лінійка",
    category: "Щоденні інструменти",
    description: "Вимірюй усе на екрані в пікселях, пунктах або з чистої цікавості.",
    meta: "0—1000 ПКС",
    accent: "blue",
    icon: "ruler",
    status: "planned",
  },
  {
    slug: "barometer",
    name: "Настільний барометр",
    category: "Симулятори",
    description: "Спостерігай, як уявні атмосферні фронти рухаються браузером.",
    meta: "1013 hPa",
    accent: "blue",
    icon: "gauge",
    status: "planned",
  },
  {
    slug: "thermo",
    name: "Термометр",
    category: "Симулятори",
    description: "Рухайся від арктичного холоду до тривожної лабораторної спеки.",
    meta: "21.4°C",
    accent: "red",
    icon: "thermometer",
    status: "planned",
  },
  {
    slug: "radio",
    name: "Крихітне радіо",
    category: "Випадкове",
    description: "Крути ручку між вигаданими станціями, що мовлять нізвідки.",
    meta: "88.7 FM",
    accent: "green",
    icon: "radio",
    status: "planned",
  },
  {
    slug: "coin",
    name: "Монетка делюкс",
    category: "Випадкове",
    description: "Приймай важливі рішення з абсолютно зайвим кінематографічним напруженням.",
    meta: "50 / 50",
    accent: "yellow",
    icon: "coin",
    status: "planned",
  },
  {
    slug: "oscilloscope",
    name: "Осцилограф",
    category: "Експерименти",
    description: "Малює сигнал, якого ніколи не було. Два канали, одна миша, багато хиб.",
    meta: "CH1 / CH2",
    accent: "green",
    icon: "oscilloscope",
    status: "planned",
  },
  {
    slug: "crt",
    name: "CRT / Glitch Lab",
    category: "Експерименти",
    description: "Старий монітор, поламане зображення, глюки за вашим бажанням.",
    meta: "SCANLINE",
    accent: "red",
    icon: "crt",
    status: "planned",
  },
  {
    slug: "cellular",
    name: "Клітинні автомати",
    category: "Експерименти",
    description: "Правило одного рядка, і через хвилину життя на екрані.",
    meta: "RULE 110",
    accent: "red",
    icon: "cellular",
    status: "planned",
  },
  {
    slug: "chaos",
    name: "Генератор візуального хаосу",
    category: "Експерименти",
    description: "Малює візерунки, які ніхто не замовляв і не може повторити.",
    meta: "SEED 0x00",
    accent: "blue",
    icon: "chaos",
    status: "planned",
  },
  {
    slug: "sand",
    name: "Falling Sand",
    category: "Експерименти",
    description: "Пісок падає, каміння падає, вода тече. Закон тяжіння без жодного фізичного движка.",
    meta: "GRAVITY ON",
    accent: "yellow",
    icon: "sand",
    status: "planned",
  },
];
