import {random, unlockAudio} from '../../shared/browser.js';
import {sky, soundFile} from './scene.js';

const soundKey = 'invitation-muted';
let muted = false;
let output;
const recordings = new Set();

function play(sound) {
    if (muted) return;
    recordings.add(sound);
    sound.onpause = () => recordings.delete(sound);
    sound.play().catch(() => recordings.delete(sound));
}

function setupToggle(onChange) {
    const button = document.querySelector('#sound-toggle');
    try { muted = localStorage.getItem(soundKey) === 'yes'; } catch { /* Private browsing. */ }
    function update() {
        button.setAttribute('aria-pressed', String(!muted));
        button.title = muted ? 'Activar sonido' : 'Silenciar';
        if (output) output.gain.value = muted ? 0 : 1;
        if (muted) {
            for (const recording of recordings) recording.pause();
            recordings.clear();
            finishGreeting?.();
        }
    }
    update();
    button.onclick = () => {
        muted = !muted;
        try { localStorage.setItem(soundKey, muted ? 'yes' : 'no'); } catch { /* Keep this visit's setting. */ }
        update();
        onChange();
    };
}

let finishGreeting;
export function playYeehaw(onEnd, local = false) {
    if (muted) return onEnd();
    const sound = new Audio(local ? soundFile('vaquero.wav')
        : 'https://www.myinstants.com/media/sounds/engineer_gunslingertriplepunchfinal01.mp3');
    sound.volume = .7;
    // A stalled or blocked recording must not strand the rider.
    let timeout;
    let finished = false;
    function watchProgress() {
        clearTimeout(timeout);
        timeout = setTimeout(() => finish(false), 5000);
    }
    function finish(played) {
        if (finished) return;
        finished = true;
        finishGreeting = null;
        clearTimeout(timeout);
        sound.ontimeupdate = sound.onended = sound.onerror = null;
        sound.pause();
        if (!played && !local) playYeehaw(onEnd, true);
        else onEnd();
    }
    finishGreeting = () => finish(true);
    sound.onended = finishGreeting;
    sound.onerror = () => finish(false);
    sound.ontimeupdate = watchProgress;
    watchProgress();
    sound.play().catch(() => finish(false));
}

export function setupSounds() {
    let audioContext;
    function popSound() {
        if (!enableSounds()) return;
        const duration = .145;
        const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
            const t = i / audioContext.sampleRate;
            samples[i] = random(-1, 1) * Math.exp(-105 * t) * .52
                + Math.sin(2 * Math.PI * (82 * t + 1.4 * (1 - Math.exp(-95 * t)))) * Math.exp(-48 * t) * .35;
        }
        const noise = audioContext.createBufferSource();
        noise.buffer = buffer;
        noise.connect(output);
        noise.start();
    }
    sky.addEventListener('balloon-pop', popSound);

    // The MP3 suffixes are the Pixabay sound IDs (DRAGON-STUDIO).
    const effects = {
        trot: {file: 'trote-515255.mp3', volume: .78, rate: .73},
        gallop: {file: 'galope-339737.mp3', volume: .8, rate: 1.2},
        honk: {file: 'bocina-386166.mp3', volume: .22},
        rev: {file: 'motor-376881.mp3', volume: .34},
        skid: {file: 'derrape.wav', volume: 1},
    };
    function enableSounds() {
        if (muted) return false;
        const context = unlockAudio();
        if (!context) return false;
        if (!audioContext) {
            audioContext = context;
            output = context.createGain();
            output.connect(context.destination);
            for (const effect of Object.values(effects)) {
                fetch(soundFile(effect.file))
                    .then(response => response.arrayBuffer())
                    .then(data => audioContext.decodeAudioData(data))
                    .then(buffer => { effect.buffer = buffer; })
                    .catch(() => { /* Local file previews can still use Audio. */ });
            }
            syncHooves();
        }
        return true;
    }

    // Browsers need a gesture before the first unattended hoofbeat or skid.
    document.addEventListener('click', event => {
        if (!event.target.closest('#sound-toggle')) enableSounds();
    }, {capture: true, once: true});

    function playEffect({file, buffer, volume, rate = 1}) {
        if (muted) return;
        if (!buffer) {
            const sound = clip(soundFile(file), volume);
            sound.playbackRate = rate;
            play(sound);
            return () => sound.pause();
        }
        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain).connect(output);
        source.start();
        return () => {
            const now = audioContext.currentTime;
            gain.gain.setValueAtTime(volume, now);
            gain.gain.linearRampToValueAtTime(0, now + .08);
            source.stop(now + .08);
        };
    }

    function clip(url, volume, fallback) {
        const sound = new Audio();
        sound.volume = volume;
        if (fallback) sound.addEventListener('error', () => {
            const playing = !sound.paused;
            sound.src = fallback;
            if (playing) play(sound);
        }, {once:true});
        sound.src = url;
        return sound;
    }
    function replay(sound) {
        sound.currentTime = 0;
        play(sound);
    }
    const soundboard = 'https://www.myinstants.com/media/sounds/';
    const rocket = clip(soundboard + 'gta-san-andreas-rocket-launcher-sound.mp3', .48, soundFile('vuelo.wav'));

    setupToggle(() => {
        if (!muted) enableSounds();
        syncHooves();
    });
    let gait;
    let stopHooves;
    function syncHooves() {
        stopHooves?.();
        stopHooves = null;
        if (gait && audioContext && !document.hidden && !document.querySelector('dialog[open]')) {
            stopHooves = playEffect(effects[gait]);
        }
    }
    sky.addEventListener('horse-gait', event => {
        gait = event.detail;
        syncHooves();
    });
    document.addEventListener('visibilitychange', syncHooves);
    for (const dialog of document.querySelectorAll('dialog')) {
        dialog.addEventListener('dialog-open', syncHooves);
        dialog.addEventListener('close', syncHooves);
    }

    sky.addEventListener('truck-horn', () => {
        if (!enableSounds()) return;
        const now = audioContext.currentTime;
        const filter = audioContext.createBiquadFilter();
        filter.frequency.value = 890;
        filter.connect(output);
        const volume = audioContext.createGain();
        volume.connect(filter);
        for (const [offset, length] of [[0, .15], [.23, .31]]) {
            const start = now + offset;
            volume.gain.setValueAtTime(0, start);
            volume.gain.linearRampToValueAtTime(.085, start + .025);
            volume.gain.setValueAtTime(.085, start + length - .04);
            volume.gain.linearRampToValueAtTime(0, start + length);
        }
        for (const pitch of [147, 185]) {
            const horn = audioContext.createOscillator();
            horn.type = 'sawtooth';
            horn.frequency.value = pitch;
            horn.connect(volume);
            horn.start(now);
            horn.stop(now + .55);
        }
    });

    let stopEngine;
    sky.addEventListener('car-horn', () => {
        if (!document.hidden && !document.querySelector('dialog[open]')) playEffect(effects.honk);
    });
    sky.addEventListener('engine-rev', () => {
        if (!enableSounds()) return;
        stopEngine = playEffect(effects.rev);
    });
    sky.addEventListener('car-bump', event => {
        stopEngine?.();
        stopEngine = null;
        if (audioContext?.state !== 'running') return;
        event.detail.duration = effects.skid.buffer?.duration ?? 2.65;
        playEffect(effects.skid);
    });

    sky.addEventListener('firework-launch', event => {
        if (!enableSounds()) return;
        const flight = event.detail.duration / 1000;
        const countdown = event.detail.countdown / 1000;
        const start = audioContext.currentTime + countdown;
        if (flight) {
            for (let i = 0; i < 3; i++) {
                const at = start - countdown + i * countdown / 3;
                const note = audioContext.createOscillator();
                const gain = audioContext.createGain();
                note.frequency.value = [392, 494, 587][i];
                gain.gain.setValueAtTime(0, at);
                gain.gain.linearRampToValueAtTime(.07, at + .012);
                gain.gain.exponentialRampToValueAtTime(.001, at + .21);
                note.connect(gain).connect(output);
                note.start(at);
                note.stop(at + .22);
            }
            // Prime playback in the click handler, then fire at the end of the countdown.
            play(rocket);
            rocket.pause();
            setTimeout(() => replay(rocket), event.detail.countdown);
        } else replay(rocket);
        // A soft thump followed by short, scattered crackles for each bloom.
        const rate = audioContext.sampleRate;
        const buffer = audioContext.createBuffer(1, rate, rate);
        const samples = buffer.getChannelData(0);
        let rumble = 0;
        for (let i = 0; i < samples.length; i++) {
            const t = i / rate;
            rumble = rumble * .94 + random(-.06, .06);
            samples[i] = (.36 * Math.sin(2 * Math.PI * (110 - 60 * t) * t) + rumble) * Math.exp(-12 * t)
                + random(-.24, .24) * Math.exp(-50 * t);
        }
        for (let i = 0; i < 30; i++) {
            const index = Math.floor(rate * random(.05, .85));
            for (let j = 0; j < rate * .035; j++) {
                samples[index + j] += random(-.1, .1) * Math.exp(-220 * j / rate);
            }
        }
        for (const [delay, gain] of event.detail.bursts) {
            const source = audioContext.createBufferSource();
            const volume = audioContext.createGain();
            source.buffer = buffer;
            volume.gain.value = gain;
            source.playbackRate.value = 1.45 - gain;
            source.connect(volume).connect(output);
            source.start(start + flight + delay);
        }
    });
}
