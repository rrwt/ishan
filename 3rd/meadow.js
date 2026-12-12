(() => {
    let audioContext;
    const sky = document.querySelector('.balloon-sky');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const palette = [
        ['rosa', '#f2adb9'], ['amarillo', '#f5dc96'], ['lila', '#cab9e5'],
        ['verde menta', '#a7d9c6'], ['durazno', '#f5bc9b'], ['azul', '#a6cbea'],
        ['coral', '#ef9886'], ['lavanda', '#c0bde9'], ['turquesa', '#48c4be'],
        ['frambuesa', '#e36a99'], ['mandarina', '#ffac53'], ['verde manzana', '#9acd63'],
        ['azul cielo', '#64bcf1'], ['dorado', '#efc349'],
    ];
    const random = (min, max) => min + Math.random() * (max - min);

    const daylight = document.querySelector('#daylight');
    daylight.onclick = () => {
        const night = document.documentElement.classList.toggle('night');
        daylight.setAttribute('aria-label', night ? 'Cambiar al día' : 'Cambiar a la noche');
        document.querySelector('meta[name="theme-color"]').content = night ? '#14244d' : '#91cfee';
    };

    function popSound() {
        unlockAudio();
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
        noise.connect(audioContext.destination);
        noise.start();
    }

    const balloonCount = innerWidth < 720 ? 5 : 7;
    let nextColor = 0;
    for (let index = 0; index < balloonCount; index++) {
        let color;
        const balloon = document.createElement('button');
        balloon.type = 'button';
        balloon.className = 'sky-balloon';
        balloon.style.setProperty('--size', random(44, 60).toFixed(1) + 'px');
        const skin = document.createElement('span');
        skin.className = 'balloon-skin';
        balloon.append(skin);
        sky.append(balloon);

        let flight;
        let respawn;
        function launch(initial = false) {
            clearTimeout(respawn);
            const swatch = palette[nextColor++ % palette.length];
            color = swatch[1];
            balloon.setAttribute('aria-label', 'Reventar el globo ' + swatch[0]);
            balloon.style.setProperty('--balloon', color);
            flight?.cancel();
            balloon.classList.remove('popping');
            balloon.dispatchEvent(new Event('balloon-launch', {bubbles: true}));
            const lane = initial ? ((index * 3) % balloonCount + .5) / balloonCount : Math.random();
            const drift = random(.06, .19);
            const phase = random(0, Math.PI * 2);
            // Stay on one side while passing the card. Let the edge of the
            // balloon overlap the paper without covering the text or tabs.
            const horizontal = (step, openSky = false) => {
                const sway = drift * Math.sin(phase + step);
                if (openSky) return 'calc((100vw - var(--size)) * ' + (lane + sway).toFixed(3) + ')';
                const offset = Math.max(0, Math.min(1, Math.abs(2 * lane - 1) + sway));
                const gap = 'max(12px, var(--gutter) - var(--size)) * ' + offset.toFixed(3);
                return lane < .5
                    ? 'calc(var(--gutter) - var(--size) + 12px - ' + gap + ')'
                    : 'calc(100vw - var(--gutter) - 12px + ' + gap + ')';
            };
            if (motion.matches) {
                balloon.style.transform = 'translate(' + horizontal(0) + ', ' + random(5, 85) + 'dvh)';
                return;
            }
            const frames = [103, 82, 55, 30, 10, -15].map((y, i) => ({
                offset: (103 - y) / 118,
                transform: 'translate(' + horizontal(i, innerHeight > 550 && (y > 82 || y < 10)) +
                    ', ' + y + 'dvh) rotate(' + random(-12, 12) + 'deg)',
            }));
            const duration = random(20500, 29000);
            flight = balloon.animate(frames, {
                duration, delay: initial ? -duration * (index + .5) / balloonCount : 0, fill: 'both',
            });
            flight.onfinish = () => launch();
            if (balloon.matches(':focus-visible')) flight.pause();
        }

        function pop() {
            if (balloon.classList.contains('popping')) return;
            flight?.pause();
            balloon.classList.add('popping');
            if (!motion.matches) {
                for (let i = 0; i < 9; i++) {
                    const bit = document.createElement('i');
                    bit.className = 'pop-confetti';
                    bit.style.backgroundColor = i % 3 ? color : palette[(index + 5) % palette.length][1];
                    balloon.append(bit);
                    const angle = (i + Math.random() * .5) * 2 * Math.PI / 9;
                    const dx = Math.cos(angle) * random(28, 52);
                    const dy = Math.sin(angle) * random(24, 44) - 12;
                    const burst = bit.animate([
                        {transform: 'scale(.5)'},
                        {transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(90deg)', offset: .55},
                        {transform: 'translate(' + dx * 1.2 + 'px,' + (dy + 18) + 'px) rotate(165deg)', opacity: 0},
                    ], {duration: 450, easing: 'ease-out'});
                    burst.onfinish = () => bit.remove();
                }
            }
            respawn = setTimeout(() => launch(), 550);
            popSound();
        }
        balloon.addEventListener('click', pop);
        balloon.addEventListener('balloon-peck', pop);
        balloon.addEventListener('focus', () => {
            if (balloon.matches(':focus-visible')) flight?.pause();
        });
        balloon.addEventListener('blur', () => {
            if (!motion.matches && !balloon.classList.contains('popping')) flight?.play();
        });
        motion.addEventListener('change', () => launch(true));
        launch(true);
    }

    // The MP3 suffixes are the Pixabay sound IDs (DRAGON-STUDIO).
    const effects = {
        trot: {file: 'trote-515255.mp3', volume: .78, rate: .73},
        gallop: {file: 'galope-339737.mp3', volume: .8, rate: 1.2},
        honk: {file: 'bocina-386166.mp3', volume: .22},
        rev: {file: 'motor-376881.mp3', volume: .34},
        skid: {file: 'derrape.wav', volume: 1},
    };
    function unlockAudio() {
        if (!audioContext) {
            audioContext = new AudioContext();
            for (const effect of Object.values(effects)) {
                fetch('sonidos/' + effect.file)
                    .then(response => response.arrayBuffer())
                    .then(data => audioContext.decodeAudioData(data))
                    .then(buffer => { effect.buffer = buffer; })
                    .catch(() => { /* Local file previews can still use Audio. */ });
            }
            syncHooves();
        }
        if (audioContext.state === 'suspended') audioContext.resume();
    }

    // Browsers need a gesture before the first unattended hoofbeat or skid.
    document.addEventListener('click', unlockAudio, {capture: true, once: true});

    function playEffect({file, buffer, volume, rate = 1}) {
        if (!buffer) {
            const sound = clip('sonidos/' + file, volume);
            sound.playbackRate = rate;
            sound.play().catch(() => {});
            return () => sound.pause();
        }
        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain).connect(audioContext.destination);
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
            if (playing) sound.play().catch(() => {});
        }, {once:true});
        sound.src = url;
        return sound;
    }
    function replay(sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
    }
    const soundboard = 'https://www.myinstants.com/media/sounds/';
    const rocket = clip(soundboard + 'gta-san-andreas-rocket-launcher-sound.mp3', .48, 'sonidos/vuelo.wav');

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
        unlockAudio();
        const now = audioContext.currentTime;
        const filter = audioContext.createBiquadFilter();
        filter.frequency.value = 890;
        filter.connect(audioContext.destination);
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
        unlockAudio();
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
        unlockAudio();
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
                note.connect(gain).connect(audioContext.destination);
                note.start(at);
                note.stop(at + .22);
            }
            // Prime playback in the click handler, then fire at the end of the countdown.
            rocket.play().catch(() => {});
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
            source.connect(volume).connect(audioContext.destination);
            source.start(start + flight + delay);
        }
    });
})();
