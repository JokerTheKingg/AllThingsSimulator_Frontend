# AllThingsSimulator

Колекція інтерактивних мініінструментів і дивних симуляторів: лічильник Гейгера,
піксельна лінійка, барометр, термометр, компас, радіо, монетка, осцилограф,
CRT / Glitch Lab, клітинні автомати, falling sand. Ради приколу.

Семестрова проєктна робота, робиться вдвох.

- **Фронтенд** (цей репозиторій): React + Vite + TypeScript.
- **Бекенд**: окремий репозиторій `AllThingsSimulator_Backend` (Python + Django,
  SQLite, REST API для каталогу інструментів).

## Запуск

```bash
npm install
npm run dev        # http://localhost:8443
```

Інші команди:

```bash
npm run build      # продакшн-збірка в dist/
npm run preview    # переглянути збірку локально
npm run format     # oxfmt
npx tsc --noEmit   # перевірка типів
```

## Як це влаштовано

Головна сторінка показує каталог інструментів. Каталог береться з бекенда
(`GET /api/tools`), але якщо бек недоступний — сайт працює на локальному каталозі
(`src/data/tools.local.ts`), тож ніколи не лишається порожнім.

Кожен інструмент відкривається на окремій сторінці: `/tools/<slug>`.
Наприклад: `/tools/geiger`, `/tools/ruler`, `/tools/crt`.

## Змінні оточення

| Змінна | Призначення |
|---|---|
| `VITE_API_URL` | базовий URL бекенду. Без неї — тільки локальний каталог. |
| `PORT` | порт dev-сервера (за замовчуванням 8443) |

Приклад `.env.local`:

```
VITE_API_URL=https://ats-backend.example.com
```

## Структура

Детальний опис — в [`AGENTS.md`](./AGENTS.md). Журнал роботи — в
[`PROJECT_NOTES.md`](./PROJECT_NOTES.md).

## Ліцензія

MIT — див. [`LICENSE`](./LICENSE).
