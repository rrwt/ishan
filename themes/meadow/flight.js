import {random, reduced} from '../../shared/browser.js';
import {astronaut, sky, sign, isBusy} from './scene.js';

export function setupFlight() {
    const hares = document.querySelector('.hares');
    const little = hares.querySelector('.little');
    let hugTimer;
    hares.addEventListener('click', () => {
        if (little.style.visibility || hares.classList.contains('show-love')) return;
        hares.classList.add('show-love');
        hugTimer = setTimeout(() => hares.classList.remove('show-love'), 2900);
    });

    // On alternate trips, the little hare jumps off the card to meet the pilot.
    let inviteHare = true;
    function meetPilot(landX, ground, size) {
        const home = little.getBoundingClientRect();
        if (!home.width || home.bottom >= ground || hares.closest('.turning, [hidden]')) return;
        clearTimeout(hugTimer);
        hares.classList.remove('show-love');
        const hare = little.cloneNode(true);
        hare.classList.add('hopping');
        hare.style.width = home.width + 'px';
        hare.style.height = home.height + 'px';
        document.body.append(hare);
        little.style.visibility = 'hidden';
        const origin = home.left + home.width / 2;
        const landing = Math.min(landX + size * .78, innerWidth - home.width / 2);
        const scale = size * .68 / home.height;
        function hop(x, y, progress, height, facing, zoom) {
            const arc = 4 * progress * (1 - progress);
            const lift = height * arc;
            const lean = facing * (progress - .5) * 24;
            hare.style.transform = `translate(${x - home.width / 2}px,${y - lift - home.height}px)
                rotate(${lean}deg) scale(${facing * zoom},${zoom * (.9 + .16 * arc)})`;
        }
        return {
            join(t) {
                hop(origin + (landing - origin) * t, home.bottom + (ground - home.bottom) * t,
                    t, size, 1, 1 + (scale - 1) * t);
            },
            follow(t, hops, distance) {
                hop(landing - distance * t, ground, (t * hops) % 1, size * .31, -1, scale);
            },
            returnHome(t, distance) {
                const end = landing - distance;
                hop(end + (origin - end) * t, ground + (home.bottom - ground) * t,
                    t, size, 1, scale + (1 - scale) * t);
            },
            finish() {
                hare.remove();
                little.style.removeProperty('visibility');
            },
        };
    }

    const pilot = astronaut.querySelector('.pilot');
    const leftBoot = astronaut.querySelector('.boot-left');
    const rightBoot = astronaut.querySelector('.boot-right');
    function step(phase, stride) {
        const swing = Math.sin(phase * Math.PI * 2);
        const angle = swing * stride * .28;
        leftBoot.setAttribute('transform', `rotate(${angle} 74 139)`);
        rightBoot.setAttribute('transform', `rotate(${-angle} 108 140)`);
        pilot.setAttribute('transform', `translate(0 ${-Math.abs(swing) * 2})`);
    }

    let waveTimer;
    function scheduleWave() {
        clearTimeout(waveTimer);
        if (reduced.matches || document.hidden || astronaut.disabled) return;
        waveTimer = setTimeout(() => {
            if (astronaut.dataset.stage === 'ready' && !isBusy()) {
                astronaut.dataset.stage = 'wave';
            }
            scheduleWave();
        }, random(7000, 10000));
    }
    astronaut.querySelector('.glove').addEventListener('animationend', () => {
        if (!astronaut.disabled && astronaut.dataset.stage === 'wave') astronaut.dataset.stage = 'ready';
    });
    function resumeIdle() {
        if (!astronaut.disabled) astronaut.dataset.stage = 'ready';
        scheduleWave();
    }
    reduced.addEventListener('change', resumeIdle);
    document.addEventListener('visibilitychange', resumeIdle);
    scheduleWave();

    astronaut.addEventListener('click', event => {
        if (astronaut.disabled) return;
        clearTimeout(waveTimer);
        astronaut.dataset.stage = 'ready';
        const keyboard = event.detail === 0;
        const still = reduced.matches;
        const countdown = still ? 0 : 1050;
        const duration = still ? 0 : 1250;
        const box = astronaut.getBoundingClientRect();
        const size = box.width;
        const fromX = box.left + size / 2;
        const fromY = box.top + size / 2;
        const toX = innerWidth * random(.58, .73);
        const toY = Math.max(size * 1.55, innerHeight * .17, Math.min(165, innerHeight * .24));
        const radius = Math.min(148, innerWidth * .21, innerHeight * .18);
        // Leave space beside the landing spot for the hare, clear of the sign.
        const available = sign.getBoundingClientRect().left - fromX - size * 1.1;
        const walkDistance = Math.max(size, Math.min(innerWidth * .68, size * 8, available));
        const strides = Math.ceil(walkDistance / (size * .62));
        const walkTime = Math.max(2.6, strides * .4);
        let companion;
        let metPilot = false;
        function stage(name) {
            if (astronaut.dataset.stage !== name) astronaut.dataset.stage = name;
        }
        function pose(x, y, angle = 0) {
            astronaut.style.transform = `translate(${x - fromX}px, ${y - fromY}px) rotate(${angle}rad)`;
        }
        function reset() {
            companion?.finish();
            step(0, 0);
            stage('ready');
            astronaut.style.removeProperty('transform');
            astronaut.disabled = false;
            sky.append(astronaut);
            scheduleWave();
            if (keyboard && document.activeElement === document.body) astronaut.focus({preventScroll: true});
        }
        astronaut.disabled = true;
        document.body.append(astronaut);
        if (!still) stage('countdown');

        function returnToBase(elapsed) {
            const drift = Math.max(0, Math.min(1, (elapsed - .48) / 4));
            const landX = fromX + walkDistance;
            if (!metPilot && elapsed >= 4.3 && elapsed < 5.1) {
                metPilot = true;
                if (inviteHare) companion = meetPilot(landX, fromY + size * .46, size);
                inviteHare = !inviteHare;
            }
            if (companion && hares.closest('.turning, [hidden]')) {
                companion.finish();
                companion = null;
            }
            if (elapsed < 5.1) companion?.join((elapsed - 4.3) / .8);
            if (elapsed < 4.48) {
                stage('floating');
                const sway = Math.sin(drift * 5 * Math.PI) * Math.sin(drift * Math.PI);
                const x = toX + (landX - toX) * drift + sway * Math.min(45, innerWidth * .09);
                const y = toY + (fromY - toY) * drift * (1.25 - .25 * drift);
                pose(x, y, Math.PI / 2 * Math.max(0, 1 - elapsed / .48) ** 2 + sway * .13);
            } else if (elapsed < 5.1) {
                stage('landed');
                pose(landX, fromY);
            } else if (elapsed < 5.1 + walkTime) {
                stage('walking');
                const progress = (elapsed - 5.1) / walkTime;
                companion?.follow(progress, Math.round(walkTime / .55), walkDistance);
                step((progress * strides + .25) % 1, 100 * walkDistance / (strides * size));
                pose(landX - walkDistance * progress, fromY);
            } else if (elapsed < 6 + walkTime) {
                companion?.returnHome((elapsed - 5.1 - walkTime) / .9, walkDistance);
                step(0, 0);
                stage('wave');
                pose(fromX, fromY);
            } else {
                reset();
                return;
            }
            requestAnimationFrame(now => returnToBase((now - start - duration) / 1000));
        }

        const canvas = document.createElement('canvas');
        canvas.className = 'firework-sparks';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.append(canvas);
        const ctx = canvas.getContext('2d');
        const ratio = Math.min(2, devicePixelRatio);
        canvas.width = innerWidth * ratio;
        canvas.height = innerHeight * ratio;
        ctx.scale(ratio, ratio);
        const colors = ['#d43d42', '#f69619', '#137e83', '#9950b4', '#e75188', '#3c76cb'];
        const sparks = [];
        const bursts = [
            {delay: 0, x: toX, y: toY, size: radius},
            {delay: .24, x: toX - radius * 1.35, y: toY + radius * .45, size: radius * .63},
            {delay: .45, x: toX + radius * .67, y: toY + radius * .86, size: radius * .46},
        ];
        function burst({x, y, size}) {
            for (let i = 0; i < 44; i++) {
                const angle = i * Math.PI * 2 / 44 + random(-.05, .05);
                const distance = size * random(.5, 1.08);
                sparks.push({x, y, dx: distance * Math.cos(angle), dy: distance * Math.sin(angle),
                    color: colors[i % colors.length], life: random(.85, 1.4), born: elapsed});
            }
        }
        const start = performance.now() + countdown;
        let elapsed;
        let returning = false;
        const sounds = still ? [[0, .5]] : bursts.map(b => [b.delay, b.size / radius * .58]);
        sky.dispatchEvent(new CustomEvent('firework-launch', {detail: {countdown, duration, bursts: sounds}}));
        function draw(now) {
            elapsed = (now - start - duration) / 1000;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (now < start) {
                requestAnimationFrame(draw);
                return;
            }
            if (elapsed < 0) {
                stage('launch');
                const t = (now - start) / duration;
                const x = fromX + (toX - fromX) * t * t;
                const y = fromY + (toY - fromY) * (1 - (1 - t) ** 1.6);
                const tilt = Math.atan2(2 * (toX - fromX) * t, (fromY - toY) * 1.6 * (1 - t) ** .6);
                pose(x, y, tilt);
                for (let i = 0; i < 3; i++) {
                    sparks.push({x: x - size * .47 * Math.sin(tilt), y: y + size * .47 * Math.cos(tilt),
                        dx: random(-12, 12), dy: random(5, 18), color: i ? '#f29519' : '#ffcf51',
                        life: random(.13, .32), born: elapsed});
                }
            } else {
                if (!still && !returning) {
                    returning = true;
                    returnToBase(elapsed);
                }
                while (bursts.length && (still || elapsed >= bursts[0].delay)) burst(bursts.shift());
            }
            ctx.lineCap = 'round';
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                const age = (elapsed - s.born) / s.life;
                if (age >= 1) {
                    sparks.splice(i, 1);
                    continue;
                }
                const t = still ? .5 : age;
                const distance = 1 - (1 - t) ** 3;
                const earlier = Math.max(0, t - .15);
                const tail = 1 - (1 - earlier) ** 3;
                const drop = 56 * (t * s.life) ** 2;
                const x = s.x + s.dx * distance;
                const y = s.y + s.dy * distance + drop;
                ctx.globalAlpha = Math.min(1, (1 - age) * 2);
                ctx.lineWidth = 2.6 - t * 2;
                ctx.strokeStyle = s.color;
                ctx.beginPath();
                ctx.moveTo(s.x + s.dx * tail, s.y + s.dy * tail + 56 * (earlier * s.life) ** 2);
                ctx.lineTo(x, y);
                ctx.stroke();
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(x, y, 2.4 - t, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff4ab';
                ctx.fillRect(x - 1, y - 1, 2, 2);
            }
            if (bursts.length || sparks.length) requestAnimationFrame(draw);
            else {
                canvas.remove();
                if (still) reset();
            }
        }
        requestAnimationFrame(draw);
    });
}
