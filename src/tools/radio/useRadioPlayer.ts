import { useCallback, useEffect, useRef, useState } from "react";

import type { RadioStation } from "@/lib/radioApi";

/**
 * Плеєр інтернет-радіо на HTML Audio.
 *
 * Ключові рішення:
 * - аудіо тягне сам браузер із `streamUrl`, бекенд у передачі звуку не бере участі;
 * - `crossOrigin` НЕ ставимо: більшість публічних потоків не мають CORS-заголовків,
 *   а для звичайного `<audio>` вони й не потрібні;
 * - `Referer` для `<audio>` береться з політики документа, і керувати ним
 *   з елемента не можна. Тому станції, які блокують хотлінкінг (SomaFM віддає
 *   403 на будь-який `Referer`), із сайту не заграв би жоден код — їх немає
 *   в демо-каталозі, а плеєр чесно пише, що станція блокує запити;
 * - при перемиканні станції попередній потік зупиняється і відпускається
 *   (`pause` + `removeAttribute("src")` + `load`), щоб не тримати два з'єднання;
 * - 15-секундний таймаут ловить «вічне завантаження», коли браузер не віддає
 *   ні `playing`, ні `error`.
 */

export type RadioPlayerStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "buffering"
  | "error";

const VOLUME_KEY = "ats.radio.volume";
const MUTED_KEY = "ats.radio.muted";
const STREAM_TIMEOUT_MS = 15000;
const DEFAULT_VOLUME = 0.7;

function readVolume(): number {
  try {
    const stored = window.localStorage.getItem(VOLUME_KEY);
    if (stored === null) return DEFAULT_VOLUME;
    const value = Number(stored);
    if (Number.isFinite(value) && value >= 0 && value <= 1) return value;
  } catch {
    /* приватний режим — беремо типове значення */
  }
  return DEFAULT_VOLUME;
}

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

function persist(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* приватний режим — налаштування просто не переживуть перезавантаження */
  }
}

function mediaErrorMessage(error: MediaError | null): string {
  switch (error?.code) {
    case 1:
      return "Відтворення перервано. Спробуй запустити станцію ще раз.";
    case 2:
      return "Мережа обірвала потік — станція недоступна або блокує запит. Спробуй іншу.";
    case 3:
      return "Потік пошкоджений або браузер не підтримує його формат.";
    case 4:
      return "Станція не віддала потік — можливо, вимкнула мовлення або блокує запити. Спробуй іншу станцію.";
    default:
      return "Не вдалося запустити потік. Перевір з'єднання або вибери іншу станцію.";
  }
}

export function useRadioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentRef = useRef<RadioStation | null>(null);
  const statusRef = useRef<RadioPlayerStatus>("idle");
  const switchingRef = useRef(false);
  const wantPlayRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const mutedRef = useRef(readMuted());

  const [current, setCurrent] = useState<RadioStation | null>(null);
  const [status, setStatus] = useState<RadioPlayerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolumeState] = useState(readVolume);
  const [muted, setMutedState] = useState(mutedRef.current);

  const updateStatus = useCallback((next: RadioPlayerStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const fail = useCallback(
    (message: string) => {
      clearTimer();
      wantPlayRef.current = false;
      switchingRef.current = false;
      setError(message);
      updateStatus("error");
      audioRef.current?.pause();
    },
    [clearTimer, updateStatus],
  );

  const startTimer = useCallback(() => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (statusRef.current === "playing") return;
      fail(
        "Станція не почала мовлення за 15 секунд. Можливо, потік недоступний або мережа його блокує.",
      );
    }, STREAM_TIMEOUT_MS);
  }, [clearTimer, fail]);

  const attemptPlay = useCallback(
    (audio: HTMLAudioElement) => {
      const promise = audio.play();
      if (!promise || typeof promise.catch !== "function") return;

      promise.catch((reason: unknown) => {
        const name = (reason as { name?: string } | null)?.name;
        if (name === "AbortError") return;
        if (name === "NotAllowedError") {
          fail("Браузер заблокував автозапуск. Натисни ▶, щоб почати відтворення.");
          return;
        }
        if (name === "NotSupportedError") {
          fail(
            "Станція не віддала потік: можливо, вона блокує запити з цього сайту або вимкнула мовлення. Спробуй іншу станцію.",
          );
          return;
        }
        fail("Не вдалося запустити потік. Перевір з'єднання або вибери іншу станцію.");
      });
    },
    [fail],
  );

  const load = useCallback(
    (station: RadioStation) => {
      const audio = audioRef.current;
      if (!audio) return;

      clearTimer();
      switchingRef.current = true;
      wantPlayRef.current = true;

      // Відпускаємо попередній потік, перш ніж чіпляти новий.
      audio.pause();
      audio.removeAttribute("src");
      audio.load();

      currentRef.current = station;
      setCurrent(station);
      setError(null);
      updateStatus("loading");

      audio.src = station.streamUrl;
      audio.load();
      startTimer();
      attemptPlay(audio);
    },
    [attemptPlay, clearTimer, startTimer, updateStatus],
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearTimer();
    wantPlayRef.current = false;
    switchingRef.current = false;
    audio.pause();
    updateStatus("paused");
  }, [clearTimer, updateStatus]);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    const station = currentRef.current;
    if (!audio || !station) return;

    if (statusRef.current === "error" || !audio.currentSrc) {
      load(station);
      return;
    }

    wantPlayRef.current = true;
    setError(null);
    updateStatus("loading");
    startTimer();
    attemptPlay(audio);
  }, [attemptPlay, load, startTimer, updateStatus]);

  const toggle = useCallback(() => {
    if (!currentRef.current) return;
    if (
      statusRef.current === "playing" ||
      statusRef.current === "loading" ||
      statusRef.current === "buffering"
    ) {
      pause();
      return;
    }
    resume();
  }, [pause, resume]);

  const select = useCallback(
    (station: RadioStation) => {
      if (currentRef.current?.id === station.id) {
        if (statusRef.current === "error") load(station);
        else toggle();
        return;
      }
      load(station);
    },
    [load, toggle],
  );

  const retry = useCallback(() => {
    const station = currentRef.current;
    if (station) load(station);
  }, [load]);

  const step = useCallback(
    (list: RadioStation[], direction: 1 | -1) => {
      if (list.length === 0) return;
      const index = currentRef.current
        ? list.findIndex((station) => station.id === currentRef.current?.id)
        : -1;
      const nextIndex =
        index < 0
          ? direction === 1
            ? 0
            : list.length - 1
          : (index + direction + list.length) % list.length;
      load(list[nextIndex]);
    },
    [load],
  );

  const next = useCallback((list: RadioStation[]) => step(list, 1), [step]);
  const prev = useCallback((list: RadioStation[]) => step(list, -1), [step]);

  const setVolume = useCallback((value: number) => {
    const nextValue = Math.min(1, Math.max(0, value));
    setVolumeState(nextValue);
    persist(VOLUME_KEY, String(nextValue));

    if (nextValue > 0 && mutedRef.current) {
      mutedRef.current = false;
      setMutedState(false);
      persist(MUTED_KEY, "0");
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMutedState((previous) => {
      const nextValue = !previous;
      mutedRef.current = nextValue;
      persist(MUTED_KEY, nextValue ? "1" : "0");
      return nextValue;
    });
  }, []);

  // Створюємо елемент один раз і вішаємо обробники.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    // Навмисно без crossOrigin — див. коментар на початку файлу.
    audioRef.current = audio;

    const onPlaying = () => {
      if (!wantPlayRef.current) return;
      clearTimer();
      switchingRef.current = false;
      setError(null);
      updateStatus("playing");
    };

    const onWaiting = () => {
      if (!wantPlayRef.current) return;
      updateStatus("buffering");
      startTimer();
    };

    const onPause = () => {
      if (switchingRef.current) return;
      if (!audio.paused) return;
      if (statusRef.current === "error") return;
      clearTimer();
      wantPlayRef.current = false;
      updateStatus("paused");
    };

    const onError = () => {
      fail(mediaErrorMessage(audio.error));
    };

    const onStalled = () => {
      if (!wantPlayRef.current) return;
      updateStatus("buffering");
      startTimer();
    };

    const onEnded = () => {
      wantPlayRef.current = false;
      clearTimer();
      updateStatus("paused");
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    audio.addEventListener("stalled", onStalled);
    audio.addEventListener("ended", onEnded);

    return () => {
      clearTimer();
      wantPlayRef.current = false;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("stalled", onStalled);
      audio.removeEventListener("ended", onEnded);
      audioRef.current = null;
    };
  }, [clearTimer, fail, startTimer, updateStatus]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  return {
    current,
    status,
    error,
    volume,
    muted,
    isPlaying: status === "playing",
    isBusy: status === "loading" || status === "buffering",
    select,
    toggle,
    next,
    prev,
    retry,
    setVolume,
    toggleMute,
  };
}

export type RadioPlayer = ReturnType<typeof useRadioPlayer>;
