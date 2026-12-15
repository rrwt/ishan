import {unlockAudio} from '../../shared/browser.js';

export class SoundSystem {
    play(soundName) {
        this.audioContext = unlockAudio();
        if (!this.audioContext) return;
        const soundMethod = this[`play_${soundName}`];
        if (soundMethod) {
            soundMethod.call(this);
        } else {
            this.playGenericHorn();
        }
    }

    play_car() {
        const time = this.audioContext.currentTime;
        this.playCarHonk(time, 0.6);
        this.playCarHonk(time + 0.8, 0.5);
        this.playCarHonk(time + 1.5, 0.4);
    }

    playCarHonk(startTime, duration) {
        const osc1 = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);

        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(349, startTime);
        osc2.frequency.setValueAtTime(440, startTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, startTime);

        gain.gain.setValueAtTime(0.01, startTime);
        gain.gain.linearRampToValueAtTime(0.25, startTime + 0.03);
        gain.gain.setValueAtTime(0.25, startTime + duration - 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        osc1.start(startTime);
        osc2.start(startTime);
        osc1.stop(startTime + duration);
        osc2.stop(startTime + duration);
    }

    play_truck() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc.frequency.setValueAtTime(130, time);
        osc2.frequency.setValueAtTime(185, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.35, time + 0.1);
        gain.gain.setValueAtTime(0.35, time + 1.7);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        osc.start(time);
        osc2.start(time);
        osc.stop(time + 2);
        osc2.stop(time + 2);
    }

    play_ship() {
        const time = this.audioContext.currentTime;
        const osc1 = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);

        osc1.type = 'sawtooth';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(80, time);
        osc2.frequency.setValueAtTime(120, time);
        osc1.frequency.linearRampToValueAtTime(75, time + 1.8);
        osc2.frequency.linearRampToValueAtTime(115, time + 1.8);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.3);
        gain.gain.setValueAtTime(0.4, time + 1.5);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        osc1.start(time);
        osc2.start(time);
        osc1.stop(time + 2);
        osc2.stop(time + 2);
    }

    play_tractor() {
        const time = this.audioContext.currentTime;
        for (let i = 0; i < 16; i++) {
            this.playPutt(time + i * 0.125);
        }
    }

    playPutt(startTime) {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55, startTime);
        osc.frequency.exponentialRampToValueAtTime(35, startTime + 0.08);

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);

        osc.start(startTime);
        osc.stop(startTime + 0.12);
    }

    play_excavator() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(42, time);
        osc2.frequency.setValueAtTime(21, time);

        osc.frequency.linearRampToValueAtTime(55, time + 0.5);
        osc.frequency.linearRampToValueAtTime(45, time + 1.0);
        osc.frequency.linearRampToValueAtTime(60, time + 1.5);
        osc.frequency.linearRampToValueAtTime(40, time + 2.0);

        osc2.frequency.linearRampToValueAtTime(27, time + 0.5);
        osc2.frequency.linearRampToValueAtTime(22, time + 1.0);
        osc2.frequency.linearRampToValueAtTime(30, time + 1.5);
        osc2.frequency.linearRampToValueAtTime(20, time + 2.0);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, time);
        filter.frequency.linearRampToValueAtTime(500, time + 0.5);
        filter.frequency.linearRampToValueAtTime(300, time + 1.0);
        filter.frequency.linearRampToValueAtTime(600, time + 1.5);
        filter.frequency.linearRampToValueAtTime(250, time + 2.0);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.35, time + 0.1);
        gain.gain.setValueAtTime(0.35, time + 1.9);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        osc.start(time);
        osc2.start(time);
        osc.stop(time + 2);
        osc2.stop(time + 2);

        for (let i = 0; i < 3; i++) {
            this.playBackupBeep(time + 0.2 + i * 0.6);
        }
    }

    playBackupBeep(startTime) {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'square';
        osc.frequency.setValueAtTime(1000, startTime);

        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.setValueAtTime(0.15, startTime + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);

        osc.start(startTime);
        osc.stop(startTime + 0.2);
    }

    play_firetruck() {
        this.siren(0.25, 4, 0.5, (osc, t) => {
            osc.frequency.setValueAtTime(650, t);
            osc.frequency.linearRampToValueAtTime(850, t + 0.25);
            osc.frequency.setValueAtTime(650, t + 0.25);
        });
    }

    play_ambulance() {
        this.siren(0.22, 4, 0.5, (osc, t) => {
            osc.frequency.setValueAtTime(960, t);
            osc.frequency.setValueAtTime(770, t + 0.25);
        });
    }

    play_police() {
        this.siren(0.25, 6, 0.33, (osc, t) => {
            osc.frequency.setValueAtTime(400, t);
            osc.frequency.exponentialRampToValueAtTime(800, t + 0.15);
            osc.frequency.exponentialRampToValueAtTime(400, t + 0.30);
        });
    }

    siren(volume, count, interval, note) {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.connect(gain).connect(this.audioContext.destination);
        for (let i = 0; i < count; i++) note(osc, time + i * interval);
        gain.gain.setValueAtTime(volume, time);
        gain.gain.setValueAtTime(volume, time + 1.9);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);
        osc.start(time);
        osc.stop(time + 2);
    }

    play_motorcycle() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc2.type = 'square';

        osc.frequency.setValueAtTime(80, time);
        osc.frequency.exponentialRampToValueAtTime(250, time + 0.5);
        osc.frequency.setValueAtTime(250, time + 1.2);
        osc.frequency.exponentialRampToValueAtTime(100, time + 2);

        osc2.frequency.setValueAtTime(40, time);
        osc2.frequency.exponentialRampToValueAtTime(125, time + 0.5);
        osc2.frequency.setValueAtTime(125, time + 1.2);
        osc2.frequency.exponentialRampToValueAtTime(50, time + 2);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.linearRampToValueAtTime(2000, time + 0.5);
        filter.frequency.linearRampToValueAtTime(600, time + 2);

        gain.gain.setValueAtTime(0.15, time);
        gain.gain.linearRampToValueAtTime(0.3, time + 0.5);
        gain.gain.linearRampToValueAtTime(0.25, time + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        osc.start(time);
        osc2.start(time);
        osc.stop(time + 2);
        osc2.stop(time + 2);
    }

    play_train() {
        const time = this.audioContext.currentTime;
        this.playWhistle(time, 0.8);
        this.playWhistle(time + 1.0, 0.9);
    }

    playWhistle(startTime, duration) {
        const osc = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sine';
        osc2.type = 'sine';
        osc.frequency.setValueAtTime(440, startTime);
        osc.frequency.linearRampToValueAtTime(420, startTime + duration);
        osc2.frequency.setValueAtTime(554, startTime);
        osc2.frequency.linearRampToValueAtTime(530, startTime + duration);

        gain.gain.setValueAtTime(0.01, startTime);
        gain.gain.linearRampToValueAtTime(0.25, startTime + 0.1);
        gain.gain.setValueAtTime(0.25, startTime + duration - 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        osc.start(startTime);
        osc2.start(startTime);
        osc.stop(startTime + duration);
        osc2.stop(startTime + duration);
    }

    play_taxi() {
        const time = this.audioContext.currentTime;
        for (let i = 0; i < 5; i++) {
            this.playHorn(520, 0.2, time + i * 0.4);
        }
    }

    playHorn(freq, dur, startTime) {
        const osc = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'square';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(freq, startTime);
        osc2.frequency.setValueAtTime(freq * 1.5, startTime);

        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + dur);

        osc.start(startTime);
        osc2.start(startTime);
        osc.stop(startTime + dur);
        osc2.stop(startTime + dur);
    }

    play_airplane() {
        const time = this.audioContext.currentTime;
        const noise = this.createNoise(2.5);
        const osc = this.audioContext.createOscillator();
        const filter = this.audioContext.createBiquadFilter();
        const filter2 = this.audioContext.createBiquadFilter();
        const gain = this.audioContext.createGain();

        noise.connect(filter);
        osc.connect(filter2);
        filter.connect(gain);
        filter2.connect(gain);
        gain.connect(this.audioContext.destination);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.linearRampToValueAtTime(2500, time + 1);
        filter.frequency.linearRampToValueAtTime(1200, time + 2);
        filter.Q.value = 0.5;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, time);
        osc.frequency.linearRampToValueAtTime(150, time + 1);
        osc.frequency.linearRampToValueAtTime(80, time + 2);

        filter2.type = 'lowpass';
        filter2.frequency.setValueAtTime(400, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.3, time + 0.5);
        gain.gain.setValueAtTime(0.3, time + 1.5);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        noise.start(time);
        osc.start(time);
        noise.stop(time + 2);
        osc.stop(time + 2);
    }

    play_helicopter() {
        const time = this.audioContext.currentTime;
        for (let i = 0; i < 20; i++) {
            this.playChop(time + i * 0.1);
        }
    }

    playChop(startTime) {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(90, startTime);
        osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.07);

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);

        osc.start(startTime);
        osc.stop(startTime + 0.09);
    }

    play_rocket() {
        const time = this.audioContext.currentTime;
        const noise = this.createNoise(2.5);
        const osc = this.audioContext.createOscillator();
        const filter = this.audioContext.createBiquadFilter();
        const gain = this.audioContext.createGain();

        noise.connect(filter);
        osc.connect(gain);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, time);
        osc.frequency.exponentialRampToValueAtTime(200, time + 1.5);
        osc.frequency.exponentialRampToValueAtTime(300, time + 2);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, time);
        filter.frequency.exponentialRampToValueAtTime(4000, time + 1.5);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.8);
        gain.gain.setValueAtTime(0.4, time + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        noise.start(time);
        osc.start(time);
        noise.stop(time + 2);
        osc.stop(time + 2);
    }

    play_smallplane() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const lfo = this.audioContext.createOscillator();
        const lfoGain = this.audioContext.createGain();
        const gain = this.audioContext.createGain();

        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, time);

        lfo.type = 'square';
        lfo.frequency.setValueAtTime(25, time);
        lfoGain.gain.setValueAtTime(20, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.2, time + 0.2);
        gain.gain.setValueAtTime(0.2, time + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        lfo.start(time);
        osc.start(time);
        lfo.stop(time + 2);
        osc.stop(time + 2);
    }

    play_ufo() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const lfo = this.audioContext.createOscillator();
        const lfoGain = this.audioContext.createGain();
        const gain = this.audioContext.createGain();

        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, time);
        osc.frequency.linearRampToValueAtTime(900, time + 1);
        osc.frequency.linearRampToValueAtTime(500, time + 2);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(6, time);
        lfoGain.gain.setValueAtTime(100, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(0.2, time + 0.1);
        gain.gain.setValueAtTime(0.2, time + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        lfo.start(time);
        osc.start(time);
        lfo.stop(time + 2);
        osc.stop(time + 2);
    }

    createNoise(duration) {
        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.audioContext.createBufferSource();
        noise.buffer = buffer;
        return noise;
    }

    playGenericHorn() {
        const time = this.audioContext.currentTime;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.type = 'square';
        osc.frequency.setValueAtTime(350, time);

        gain.gain.setValueAtTime(0.2, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 2);

        osc.start(time);
        osc.stop(time + 2);
    }
}
