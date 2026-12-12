// Text-to-speech for exercises via the browser's Web Speech API.

export function speak(text: string | null | undefined, lang: string | null | undefined, slow = false) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang ?? "fr-FR";
  u.rate = slow ? 0.6 : 0.95;
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").startsWith(u.lang.slice(0, 2)));
  if (voice) u.voice = voice;
  synth.speak(u);
}

export function voiceLangFor(courseLang: string | undefined) {
  return courseLang === "en" ? "en-US" : "fr-FR";
}
