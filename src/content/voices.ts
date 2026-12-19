/**
 * Voices of the Listening Lab.
 *
 * Every listening is rendered ahead of time into an audio file (`npm run audio:generate`), so the
 * learner hears the same natural voice on every device, and the transcript never has to be sent to
 * the browser before the learner asks for it. Voices are neural TTS models run offline with Piper
 * (https://github.com/OHF-Voice/piper1-gpl); only voices whose model and training data allow reuse,
 * commercial use included, are listed here. The model card of every voice was read before adding it.
 *
 * To add a voice: download its `.onnx`, `.onnx.json` and `MODEL_CARD` from
 * https://huggingface.co/rhasspy/piper-voices into `.cache/piper/voices/<model>/` (or run
 * `npm run audio:setup`), check the licence in the MODEL_CARD, then add an entry below.
 * A recording of a real speaker needs no voice: see `audio.kind = "recording"` on the listening.
 *
 * `gender` follows the dataset, checked against the measured median pitch of the voice (F0: about
 * 100–150 Hz for the male voices, 180–230 Hz for the female ones; kristin is a low female voice,
 * ~140 Hz). Two speakers of one listening must use different voices (content:validate).
 */

export interface VoiceDef {
  /** Course language code. */
  language: "en" | "es" | "de" | "ru";
  /** BCP-47 locale of the accent. */
  locale: string;
  /** Accent shown to the learner (Italian). */
  accent: string;
  gender: "f" | "m";
  engine: "piper";
  /** Piper model name (folder in .cache/piper/voices and file name of the .onnx). */
  model: string;
  /** Speaker id for multi-speaker models. */
  speaker?: number;
  /** Licence of the training data / model, as stated in the model card. */
  license: string;
  /** Credit shown with every listening that uses the voice. */
  credit: string;
  url: string;
}

export const VOICES = {
  "en-GB-cori": {
    language: "en", locale: "en-GB", accent: "inglese britannico (sud dell'Inghilterra)", gender: "f", engine: "piper",
    model: "en_GB-cori-medium", license: "CC BY 4.0",
    credit: "Voce sintetica Piper «cori», addestrata sulla voce di Cori Samuel (LibriVox) dal dataset Hi-Fi TTS di NVIDIA",
    url: "https://www.openslr.org/109/",
  },
  "en-GB-northern": {
    language: "en", locale: "en-GB", accent: "inglese britannico (nord dell'Inghilterra)", gender: "m", engine: "piper",
    model: "en_GB-northern_english_male-medium", license: "CC BY-SA 4.0",
    credit: "Voce sintetica Piper «northern_english_male», dal corpus di inglese britannico di Google (OpenSLR 83)",
    url: "http://www.openslr.org/83/",
  },
  "en-US-kristin": {
    language: "en", locale: "en-US", accent: "inglese americano", gender: "f", engine: "piper",
    model: "en_US-kristin-medium", license: "pubblico dominio",
    credit: "Voce sintetica Piper «kristin», da registrazioni LibriVox di pubblico dominio (dataset di Bryce Beattie)",
    url: "https://brycebeattie.com/files/tts/",
  },
  "en-US-john": {
    language: "en", locale: "en-US", accent: "inglese americano", gender: "m", engine: "piper",
    model: "en_US-john-medium", license: "pubblico dominio",
    credit: "Voce sintetica Piper «john», da registrazioni LibriVox di pubblico dominio (dataset di Bryce Beattie)",
    url: "https://brycebeattie.com/files/tts/",
  },
  "es-ES-davefx": {
    language: "es", locale: "es-ES", accent: "spagnolo di Spagna", gender: "m", engine: "piper",
    model: "es_ES-davefx-medium", license: "CC0",
    credit: "Voce sintetica Piper «davefx» (Open Home Foundation voice datasets)",
    url: "https://github.com/OHF-Voice/voice-datasets",
  },
  "es-ES-sharvard-f": {
    language: "es", locale: "es-ES", accent: "spagnolo di Spagna", gender: "f", engine: "piper",
    model: "es_ES-sharvard-medium", speaker: 1, license: "CC BY 3.0",
    credit: "Voce sintetica Piper «sharvard» (voce femminile), dal corpus Sharvard dell'Università di Edimburgo",
    url: "https://datashare.ed.ac.uk/handle/10283/574",
  },
  "es-ES-sharvard-m": {
    language: "es", locale: "es-ES", accent: "spagnolo di Spagna", gender: "m", engine: "piper",
    model: "es_ES-sharvard-medium", speaker: 0, license: "CC BY 3.0",
    credit: "Voce sintetica Piper «sharvard» (voce maschile), dal corpus Sharvard dell'Università di Edimburgo",
    url: "https://datashare.ed.ac.uk/handle/10283/574",
  },
  "es-MX-claude": {
    language: "es", locale: "es-MX", accent: "spagnolo del Messico", gender: "f", engine: "piper",
    model: "es_MX-claude-high", license: "Apache 2.0",
    credit: "Voce sintetica Piper «claude» (spagnolo messicano, HirCoir)",
    url: "https://huggingface.co/spaces/HirCoir/Piper-TTS-Spanish",
  },
  "es-AR-daniela": {
    language: "es", locale: "es-AR", accent: "spagnolo rioplatense (Argentina)", gender: "f", engine: "piper",
    model: "es_AR-daniela-high", license: "CC BY-SA 4.0",
    credit: "Voce sintetica Piper «daniela», dal corpus di spagnolo argentino di Google (OpenSLR 61)",
    url: "https://www.openslr.org/61/",
  },
  "de-DE-thorsten": {
    language: "de", locale: "de-DE", accent: "tedesco standard (Germania)", gender: "m", engine: "piper",
    model: "de_DE-thorsten-medium", license: "CC0",
    credit: "Voce sintetica Piper «thorsten», dal dataset Thorsten-Voice di Thorsten Müller",
    url: "https://github.com/thorstenMueller/Thorsten-Voice",
  },
  "de-DE-kerstin": {
    language: "de", locale: "de-DE", accent: "tedesco standard (Germania)", gender: "f", engine: "piper",
    model: "de_DE-kerstin-low", license: "CC0",
    credit: "Voce sintetica Piper «kerstin» (qualità ridotta, 16 kHz)",
    url: "https://github.com/rhasspy/dataset-voice-kerstin",
  },
  "ru-RU-denis": {
    language: "ru", locale: "ru-RU", accent: "russo standard", gender: "m", engine: "piper",
    model: "ru_RU-denis-medium", license: "CC0",
    credit: "Voce sintetica Piper «denis» (Open Home Foundation voice datasets)",
    url: "https://github.com/OHF-Voice/voice-datasets",
  },
  "ru-RU-dmitri": {
    language: "ru", locale: "ru-RU", accent: "russo standard", gender: "m", engine: "piper",
    model: "ru_RU-dmitri-medium", license: "CC0",
    credit: "Voce sintetica Piper «dmitri» (Open Home Foundation voice datasets)",
    url: "https://github.com/OHF-Voice/voice-datasets",
  },
  "ru-RU-natasha": {
    language: "ru", locale: "ru-RU", accent: "russo standard", gender: "f", engine: "piper",
    model: "ru_RU-natasha-medium", license: "CC BY 4.0",
    credit: "Voce sintetica Piper «natasha», dal dataset SOVA TTS",
    url: "http://dataset.sova.ai/SOVA-TTS/natasha",
  },
} as const satisfies Record<string, VoiceDef>;

export type VoiceKey = keyof typeof VOICES;
export const voiceKeys = Object.keys(VOICES) as VoiceKey[];

/** Piper length scale for each pace: > 1 is slower. Learners can still change the playback rate. */
// Measured with the recogniser check: stretching Piper voices beyond ~10 % blurs consonants, so the
// slow pace stays close to natural and real slowing down is left to the player (0.75×, with pitch kept).
export const PACE_LENGTH_SCALE = { slow: 1.08, natural: 1.0, fast: 0.9 } as const;

/** Silence between two lines of a listening, in milliseconds (longer when the speaker changes). */
export const PAUSE_MS = { sameSpeaker: 350, newSpeaker: 650 } as const;
