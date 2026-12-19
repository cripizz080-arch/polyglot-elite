/**
 * Browser speech (Web Speech API). Honest capability detection: TTS uses the voices
 * installed on the device; STT exists only in some browsers (Chrome, Edge, Safari) and
 * sends audio to the browser vendor's service. Nothing is recorded or stored by Polyglot.
 */

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(locale: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const lang = locale.split("-")[0]!.toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ??
    null
  );
}

/** True when the device has at least one voice for the language (voices load asynchronously). */
export function hasVoiceFor(locale: string): boolean {
  return ttsSupported() && pickVoice(locale) !== null;
}

export function speak(text: string, locale: string, rate = 1): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsSupported()) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\u0301/g, ""));
    u.lang = locale;
    u.rate = rate;
    const v = pickVoice(locale);
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

type RecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult:
    | ((e: {
        results: ArrayLike<
          ArrayLike<{ transcript: string; confidence: number }> & {
            isFinal: boolean;
          }
        >;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function sttSupported(): boolean {
  return recognitionCtor() !== null;
}

export interface Recognition {
  stop(): void;
}

/** Starts one utterance of speech recognition. */
export function listen(
  locale: string,
  handlers: {
    onResult: (transcript: string, confidence: number) => void;
    onError: (message: string) => void;
    onEnd: () => void;
  },
): Recognition | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = locale;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  rec.onresult = (e) => {
    const alt = e.results[0]?.[0];
    if (alt) {
      handlers.onResult(alt.transcript, alt.confidence);
    }
  };
  rec.onerror = (e) => {
    const msg =
      e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Accesso al microfono negato. Consentilo nelle impostazioni del browser."
        : e.error === "no-speech"
          ? "Non ho sentito nulla. Riprova parlando vicino al microfono."
          : e.error === "network"
            ? "Il riconoscimento vocale del browser richiede la connessione a internet."
            : "Riconoscimento vocale non riuscito. Riprova.";
    handlers.onError(msg);
  };
  rec.onend = () => handlers.onEnd();
  rec.start();
  return { stop: () => rec.stop() };
}

/**
 * Continuous recognition for longer answers (Speaking Studio fallback when the server has no
 * recogniser): keeps listening across pauses and returns the joined final text on stop.
 */
export function dictate(
  locale: string,
  handlers: {
    onText: (finalText: string, interim: string) => void;
    onError: (message: string) => void;
    onEnd: (finalText: string) => void;
  },
): Recognition | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = locale;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.continuous = true;
  let finalText = "";
  rec.onresult = (e) => {
    let fin = "";
    let interim = "";
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i]!;
      if (r.isFinal) fin += `${r[0]?.transcript ?? ""} `;
      else interim += r[0]?.transcript ?? "";
    }
    finalText = fin.replace(/\s+/g, " ").trim();
    handlers.onText(finalText, interim);
  };
  rec.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    handlers.onError(
      e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Accesso al microfono negato. Consentilo nelle impostazioni del browser."
        : e.error === "network"
          ? "Il riconoscimento vocale del browser richiede la connessione a internet."
          : "Riconoscimento vocale non riuscito. Riprova.",
    );
  };
  rec.onend = () => handlers.onEnd(finalText);
  rec.start();
  return { stop: () => rec.stop() };
}
