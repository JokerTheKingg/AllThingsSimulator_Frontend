import type { RadioStation } from "@/lib/radioApi";

/**
 * ДЕМО-КАТАЛОГ РАДІОСТАНЦІЙ.
 *
 * Це НЕ відповідь бекенду і не «вбудована база». Це локальний набір-заглушка,
 * який дозволяє інструменту жити без `VITE_API_URL`. Джерело даних показується
 * в інтерфейсі як «демо-каталог», щоб ніхто не сплутав його з API.
 *
 * Потоки — реальні публічні mp3/aac-стріми (Radio France, Radio Paradise,
 * SRG SSR, KEXP, NTS, Hit FM, Radio ROKS, Kiss FM, Радіо Сяйво). Вони можуть
 * змінюватися або бути недоступними з твоєї мережі —
 * саме тому плеєр має окремий стан помилки. Аудіо грає браузер напряму з
 * `streamUrl`, бекенд у передачі звуку не бере участі.
 *
 * Станцій, які блокують хотлінкінг, тут свідомо немає: SomaFM віддає 403 на
 * будь-який `Referer` чужого сайту, а для `<audio>` цей заголовок задає документ,
 * не елемент. Така станція в демо-списку — гарантована помилка при першому
 * натисканні, тому її місце — за бекендом, якщо він колись віддасть проксі.
 *
 * Коли бекенд віддасть `GET /api/radio/stations`, цей файл лишається лише
 * демо-режимом (`VITE_RADIO_DATA_SOURCE=demo` або відсутній `VITE_API_URL`).
 */
export const DEMO_STATIONS: RadioStation[] = [
  {
    id: "fip",
    name: "FIP",
    country: "Франція",
    genre: "Еклектика",
    streamUrl: "https://icecast.radiofrance.fr/fip-midfi.mp3",
  },
  {
    id: "fip-jazz",
    name: "FIP Jazz",
    country: "Франція",
    genre: "Джаз",
    streamUrl: "https://icecast.radiofrance.fr/fipjazz-midfi.mp3",
  },
  {
    id: "fip-groove",
    name: "FIP Groove",
    country: "Франція",
    genre: "Соул",
    streamUrl: "https://icecast.radiofrance.fr/fipgroove-midfi.mp3",
  },
  {
    id: "fip-rock",
    name: "FIP Rock",
    country: "Франція",
    genre: "Рок",
    streamUrl: "https://icecast.radiofrance.fr/fiprock-midfi.mp3",
  },
  {
    id: "fip-electro",
    name: "FIP Electro",
    country: "Франція",
    genre: "Електроніка",
    streamUrl: "https://icecast.radiofrance.fr/fipelectro-midfi.mp3",
  },
  {
    id: "rp-main",
    name: "Radio Paradise",
    country: "США",
    genre: "Еклектика",
    streamUrl: "https://stream.radioparadise.com/mp3-192",
  },
  {
    id: "rp-mellow",
    name: "Radio Paradise Mellow Mix",
    country: "США",
    genre: "Чілаут",
    streamUrl: "https://stream.radioparadise.com/mellow-192",
  },
  {
    id: "kexp",
    name: "KEXP",
    country: "США",
    genre: "Інді",
    streamUrl: "https://kexp-mp3-128.streamguys1.com/kexp128.mp3",
  },
  {
    id: "nts",
    name: "NTS Radio",
    country: "Велика Британія",
    genre: "Еклектика",
    streamUrl: "https://stream-relay-geo.ntslive.net/stream",
  },
  {
    id: "france-musique",
    name: "France Musique",
    country: "Франція",
    genre: "Класика",
    streamUrl: "https://icecast.radiofrance.fr/francemusique-midfi.mp3",
  },
  {
    id: "swiss-jazz",
    name: "Radio Swiss Jazz",
    country: "Швейцарія",
    genre: "Джаз",
    streamUrl: "https://stream.srg-ssr.ch/m/rsj/mp3_128",
  },
  {
    id: "swiss-classic",
    name: "Radio Swiss Classic",
    country: "Швейцарія",
    genre: "Класика",
    streamUrl: "https://stream.srg-ssr.ch/m/rsc_de/mp3_128",
  },
  {
    id: "syaivo",
    name: "Радіо Сяйво (Коломия)",
    country: "Україна",
    genre: "Поп",
    streamUrl: "https://stream.ntktv.ua/syaivo.aac",
  },
  {
    id: "hit-fm",
    name: "Hit FM",
    country: "Україна",
    genre: "Поп",
    streamUrl: "https://online.hitfm.ua/HitFM",
  },
  {
    id: "radio-roks",
    name: "Radio ROKS",
    country: "Україна",
    genre: "Рок",
    streamUrl: "https://online.radioroks.ua/RadioROKS",
  },
  {
    id: "kiss-fm",
    name: "Kiss FM",
    country: "Україна",
    genre: "Танцювальна",
    streamUrl: "https://online.kissfm.ua/KissFM",
  },
];
