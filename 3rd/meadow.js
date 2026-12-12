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
            const lane = initial ? ((index * 5) % balloonCount + .5) / balloonCount : Math.random();
            const drift = random(.06, .19);
            const phase = random(0, Math.PI * 2);
            const horizontal = step => {
                const fraction = Math.max(0, Math.min(1, lane + drift * Math.sin(phase + step)));
                return 'calc((100vw - var(--size)) * ' + fraction.toFixed(3) + ')';
            };
            if (motion.matches) {
                balloon.style.transform = 'translate(' + horizontal(0) + ', ' + random(5, 85) + 'dvh)';
                return;
            }
            const frames = [103, 74, 46, 17, -15].map((y, i) => ({
                transform: 'translate(' + horizontal(i) + ', ' + y + 'dvh) rotate(' + random(-12, 12) + 'deg)',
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
        balloon.addEventListener('focus', () => {
            if (balloon.matches(':focus-visible')) flight?.pause();
        });
        balloon.addEventListener('blur', () => {
            if (!motion.matches && !balloon.classList.contains('popping')) flight?.play();
        });
        motion.addEventListener('change', () => launch(true));
        launch(true);
    }

    const skidUrl = 'sonidos/derrape.wav';
    const skidData = fetch(skidUrl).then(response => response.arrayBuffer()).catch(() => null);
    let skidBuffer;
    function unlockAudio() {
        if (!audioContext) {
            audioContext = new AudioContext();
            skidData.then(data => data && audioContext.decodeAudioData(data))
                .then(buffer => { skidBuffer = buffer; })
                .catch(() => { /* The native audio player can also play local files. */ });
        }
        if (audioContext.state === 'suspended') audioContext.resume();
    }

    const yeehaw = new Audio('sonidos/vaquero.wav');
    yeehaw.volume = .72;
    sky.addEventListener('yeehaw', () => {
        unlockAudio();
        yeehaw.currentTime = 0;
        yeehaw.play().catch(() => {});
    });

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

    sky.addEventListener('car-bump', event => {
        if (audioContext?.state !== 'running') return;
        if (skidBuffer) {
            const skid = audioContext.createBufferSource();
            skid.buffer = skidBuffer;
            skid.connect(audioContext.destination);
            event.detail.duration = skidBuffer.duration;
            skid.start();
        } else {
            // Local file previews may allow media playback but block fetch.
            const skid = new Audio(skidUrl);
            event.detail.duration = 2.65;
            skid.play().catch(() => {});
        }
    });

    sky.addEventListener('engine-rev', () => {
        unlockAudio();
        const now = audioContext.currentTime;
        const volume = audioContext.createGain();
        volume.gain.setValueAtTime(0, now);
        volume.gain.linearRampToValueAtTime(.085, now + .07);
        volume.gain.linearRampToValueAtTime(.06, now + .8);
        volume.gain.exponentialRampToValueAtTime(.001, now + 1.45);
        volume.connect(audioContext.destination);
        // Two close pitches give the little engine a rumble as it changes gear.
        for (const pitch of [78, 82]) {
            const motor = audioContext.createOscillator();
            motor.type = 'triangle';
            motor.frequency.setValueAtTime(pitch, now);
            motor.frequency.exponentialRampToValueAtTime(pitch * 3, now + .42);
            motor.frequency.linearRampToValueAtTime(pitch * 1.8, now + .50);
            motor.frequency.exponentialRampToValueAtTime(pitch * 3.6, now + 1.32);
            motor.connect(volume);
            motor.start(now);
            motor.stop(now + 1.5);
        }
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
            const whistle = audioContext.createOscillator();
            const volume = audioContext.createGain();
            whistle.frequency.setValueAtTime(440, start);
            whistle.frequency.exponentialRampToValueAtTime(1450, start + flight * .85);
            whistle.frequency.linearRampToValueAtTime(1200, start + flight);
            volume.gain.setValueAtTime(0, start);
            volume.gain.linearRampToValueAtTime(.045, start + .12);
            volume.gain.linearRampToValueAtTime(0, start + flight);
            whistle.connect(volume).connect(audioContext.destination);
            whistle.start(start);
            whistle.stop(start + flight);
        }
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
