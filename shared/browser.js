export const $ = (selector, root = document) => root.querySelector(selector);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const random = (min, max) => min + Math.random() * (max - min);

let audio;
export function unlockAudio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audio ??= new Context();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
}
