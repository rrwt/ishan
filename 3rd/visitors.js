(() => {
    const sky = document.querySelector('.balloon-sky');
    const sign = document.querySelector('.race-sign');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const random = (min, max) => min + Math.random() * (max - min);

    function visitor(kind, label, parent = sky) {
        const button = document.createElement('button');
        button.className = 'sky-visitor ' + kind;
        button.type = 'button';
        button.setAttribute('aria-label', label);
        parent.append(button);
        return button;
    }

    function butterfly() {
        const button = visitor('butterfly', 'Hacer volar a la mariposa');
        button.innerHTML = '<span class="insect" aria-hidden="true"><i></i><i></i></span>';
        const side = Math.random() < .5 ? 1 : -1;
        const startY = innerWidth < 600 ? .84 : random(.32, .62);
        const phase = random(0, Math.PI * 2);
        const start = performance.now();
        let departure;
        let x, y, frame;
        const still = reduced.matches;
        function draw(now) {
            const t = (now - start) / 1000;
            const drift = Math.sin(t * 2.4 + phase);
            const flutter = Math.sin(t * 4.1 + phase);
            if (departure) {
                const elapsed = (now - departure.time) / 1000;
                const p = Math.min(1, elapsed / 4);
                x = departure.x + (departure.exit - departure.x) * p * p + 28 * Math.sin(elapsed * 3) * (1 - p);
                y = departure.y - 48 * Math.sin(p * Math.PI) - 20 * p + 12 * Math.sin(elapsed * 5);
                if (p === 1) return button.remove();
            } else {
                const box = sign.getBoundingClientRect();
                const p = still ? 1 : Math.min(1, t / 13);
                const approach = 1 - (1 - p) ** 2;
                const entry = side === 1 ? -23 : innerWidth + 23;
                const perch = box.left + box.width * .52;
                x = entry + (perch - entry) * approach + (1 - p) * drift * 20;
                y = innerHeight * startY * (1 - approach) + (box.top - 6) * approach
                    + (1 - p) * (28 * Math.sin(t * 1.5) + 8 * flutter);
                button.classList.toggle('resting', p === 1);
            }
            const tilt = button.classList.contains('resting') ? 0 : drift * 15;
            button.style.transform = `translate(${x - 23}px, ${y - 23}px) rotate(${tilt}deg)`;
            if (!still) frame = requestAnimationFrame(draw);
        }
        function leave() {
            if (departure) return;
            clearTimeout(rest);
            if (still || reduced.matches) {
                cancelAnimationFrame(frame);
                return button.remove();
            }
            button.classList.remove('resting');
            button.classList.add('fluttering');
            departure = {time: performance.now(), x, y, exit: x < innerWidth / 2 ? innerWidth + 35 : -35};
        }
        const rest = setTimeout(leave, 17500);
        button.addEventListener('click', leave, {once:true});
        draw(start);
    }

    function bubbles() {
        const button = visitor('bubbles', 'Dividir las burbujas');
        if (reduced.matches) button.style.transform = 'translate(8vw, 60vh)';
        else button.animate(Array.from({length: 24}, (_, i) => ({
            transform: `translate(${20 + 13 * Math.sin(i / 4)}vw, ${100 - i * 5}vh)`,
        })), {duration: 23000, fill: 'forwards'});
        const lifetime = setTimeout(() => button.remove(), 23000);
        button.onclick = () => {
            clearTimeout(lifetime);
            button.getAnimations().forEach(animation => animation.pause());
            button.disabled = true;
            button.classList.add('opened');
            for (let i = 0; i < 3; i++) button.append(document.createElement('i'));
            setTimeout(() => button.remove(), 1500);
        };
    }

    function towAway(car) {
        const rig = document.createElement('div');
        rig.className = 'tow-rig';
        sky.append(rig);
        const truck = visitor('tow-truck', 'Tocar la bocina de Mate', rig);
        truck.innerHTML = '<span aria-hidden="true"></span>';
        // Anchor the cable to the end of the boom and the lifted rear bumper.
        rig.insertAdjacentHTML('beforeend', `
            <svg aria-hidden="true" viewBox="0 0 48 64">
                <path d="M2 2L34 40Q29 54 42 48L44 42" fill="none"
                    stroke="#493728" stroke-width="4" stroke-linecap="round"/>
                <path d="M26 36L34 30 40 38 32 44Z" fill="#da7c2c"/>
            </svg>`);
        car.className = 'sky-visitor racer hitched';
        car.removeAttribute('style');
        car.setAttribute('aria-hidden', 'true');
        rig.append(car);
        let boosted = false;
        truck.onclick = () => {
            sky.dispatchEvent(new Event('truck-horn'));
            boosted = true;
        };
        function finish() {
            rig.remove();
            setTimeout(rideBy, 1000);
        }
        if (reduced.matches) {
            rig.style.left = '8%';
            setTimeout(finish, 8000);
            return;
        }
        let distance = 0;
        let speed = (sky.clientWidth + rig.offsetWidth * 1.9) / 16;
        let last = performance.now();
        function drive(now) {
            const seconds = Math.max(0, Math.min(.05, (now - last) / 1000));
            last = now;
            const width = rig.offsetWidth;
            if (boosted) {
                const fast = Math.max(180, sky.clientWidth * .45);
                speed += (fast - speed) * (1 - Math.exp(-3 * seconds));
            }
            if (boosted || !truck.matches(':focus-visible')) distance += speed * seconds;
            const left = sky.clientWidth - distance;
            if (left + width * 1.9 <= 0) return finish();
            rig.style.translate = left + 'px';
            rig.style.setProperty('--spin', -distance / (width * .1) + 'rad');
            requestAnimationFrame(drive);
        }
        drive(last);
    }

    function kickDust(left, bottom) {
        const puff = document.createElement('i');
        puff.className = 'road-dust';
        puff.style.left = left + 'px';
        if (bottom) puff.style.bottom = bottom + 'px';
        sky.append(puff);
        puff.animate([
            {transform: 'scale(.6)', opacity: .9},
            {transform: `translate(-30px, -${random(12, 32)}px) scale(2)`, opacity: 0},
        ], {duration: 560, easing: 'ease-out'}).onfinish = () => puff.remove();
    }

    // Trot in diagonal pairs. In the mirrored SVG, planted hooves travel
    // right relative to the saddle, then lift and swing forward.
    function ponyGait(button) {
        const saddle = button.querySelector('.saddle');
        const shadow = button.querySelector('.pony-shadow');
        const legs = [...button.querySelectorAll('.leg')].map(leg => ({
            leg, joint: leg.lastElementChild, hip: leg.getAttribute('transform'),
            back: leg.dataset.joint === 'back', far: !!leg.closest('.far-legs'),
        }));
        return (stride, pace, nod, galloping = false) => {
            const rise = pace * (galloping
                ? 8 * (1 - Math.cos(stride * 2 * Math.PI))
                : 4 * (1 - Math.cos(stride * 4 * Math.PI)));
            saddle.style.transform = `translateY(${-rise}px) rotate(${-nod * .42}deg)`;
            shadow.style.transform = `scaleX(${1 - rise * .013})`;
            for (const {leg, joint, hip, back, far} of legs) {
                // On departure, the hind feet push off first, followed by
                // the front feet, with a short delay between each pair.
                const phase = galloping ? (back ? 0 : .58) + (far ? .12 : 0) : (back === far ? 0 : .5);
                const t = (stride + phase) % 1;
                const swing = Math.max(0, (t - .4) / .6);
                const dx = swing ? 41 * Math.cos(swing * Math.PI) : 205 * t - 41;
                const x = pace * dx + (1 - pace) * (back === far ? -1 : 1) * (far ? 18 : 24);
                const y = 117 - 8 * pace + rise - pace * 35 * Math.sin(swing * Math.PI);
                // Both segments measure 60 SVG units. The front knees and
                // rear hocks flex in opposite directions.
                const bend = (back ? 1 : -1) * Math.acos(Math.min(1, (x*x + y*y) / 7200 - 1));
                const angle = -Math.atan2(x, y) - bend / 2;
                leg.setAttribute('transform', hip + ` rotate(${angle * 180 / Math.PI})`);
                joint.setAttribute('transform', `rotate(${bend * 180 / Math.PI} 0 60)`);
            }
        };
    }

    function playYeehaw(onEnd, local = false) {
        const sound = new Audio(local ? 'sonidos/vaquero.wav'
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
            clearTimeout(timeout);
            sound.ontimeupdate = sound.onended = sound.onerror = null;
            sound.pause();
            if (!played && !local) playYeehaw(onEnd, true);
            else onEnd();
        }
        sound.onended = () => finish(true);
        sound.onerror = () => finish(false);
        sound.ontimeupdate = watchProgress;
        watchProgress();
        sound.play().catch(() => finish(false));
    }

    function rideBy() {
        if (astronaut.disabled || document.hidden || document.querySelector('.sending, dialog[open]')) {
            setTimeout(rideBy, 1000);
            return;
        }
        const cowboy = visitor('cowboy', 'Hacer galopar a Woody y Tiro al Blanco');
        cowboy.append(document.querySelector('#cowboy-art').content.cloneNode(true));
        const pose = ponyGait(cowboy);
        pose(0, 0, 0);
        const still = reduced.matches;
        let previous = performance.now();
        let x = -cowboy.offsetWidth;
        let stride = 0;
        let stopTime;
        let called;
        let speed = 0;
        let dustAt = 0;
        let lean = 0;
        let gait = null;
        function setGait(next) {
            if (gait === next) return;
            gait = next;
            sky.dispatchEvent(new CustomEvent('horse-gait', {detail: gait}));
        }
        function restingPlace() {
            return Math.max(0, sign.getBoundingClientRect().left - cowboy.offsetWidth - 4);
        }
        function park() {
            cowboy.style.translate = restingPlace() + 'px';
        }
        function finish() {
            setGait(null);
            cowboy.remove();
            setTimeout(nextRace, 3200);
        }
        let parked = still;
        cowboy.addEventListener('click', event => {
            if (!event.isTrusted || cowboy.disabled) return;
            called = performance.now();
            setGait(null);
            speed = 0;
            cowboy.disabled = true;
            cowboy.classList.remove('greeting-guest');
            cowboy.classList.add('departing');
            removeEventListener('resize', park);
            playYeehaw(() => {
                if (still) finish();
                else setGait('gallop');
            });
            if (!still && parked) {
                previous = called;
                requestAnimationFrame(trot);
            }
        });
        if (still) {
            park();
            addEventListener('resize', park);
            return;
        }

        function trot(now) {
            const dt = Math.max(0, Math.min(.05, (now - previous) / 1000));
            previous = now;
            const width = cowboy.offsetWidth;
            const stop = restingPlace();
            const cruise = Math.max(width * 1.5, (sky.clientWidth + width) / 9);
            const elapsed = stopTime ? (now - stopTime) / 1000 : 0;
            let nod = 0;
            if (called) {
                const t = (now - called) / 1000;
                if (gait === 'gallop') {
                    const fast = Math.max(cruise * 1.85, Math.min(width * 3.6, sky.clientWidth * .43));
                    speed += (fast - speed) * (1 - Math.exp(-5 * dt));
                }
                nod = -13 * Math.sin(Math.PI * Math.min(1, t / 1.4));
            } else if (cowboy.matches(':focus-visible')) {
                x = Math.max(0, Math.min(sky.clientWidth - width, x));
                speed = 0;
            } else if (!stopTime) {
                speed = cruise * Math.min(1, Math.sqrt(Math.max(0, (stop - x) / (width * .46))));
                if (stop - x <= Math.max(1, speed * dt)) {
                    x = stop;
                    speed = 0;
                    stopTime = now;
                    cowboy.classList.add('greeting-guest');
                }
            } else {
                x = stop;
                speed = 0;
                if (elapsed > 2.65 && elapsed < 4.65) {
                    const dip = Math.min(1, elapsed - 2.65, 4.65 - elapsed);
                    nod = (7 + Math.sin(elapsed * 12) * 1.5) * Math.sin(dip * Math.PI / 2);
                }
            }
            x += speed * dt;
            if (x >= sky.clientWidth) return finish();
            cowboy.style.translate = x + 'px';
            stride += speed * dt / (width * .745);
            if (!called) setGait(speed > 0 ? 'trot' : null);
            lean += (nod - lean) * (1 - Math.exp(-10 * dt));
            pose(stride, Math.min(1, speed / cruise), lean, gait === 'gallop');
            if (!called && elapsed >= 5.3) {
                parked = true;
                addEventListener('resize', park);
                return;
            }
            if (speed > cruise * .7 && now >= dustAt) {
                kickDust(x + width * .23, innerHeight - cowboy.getBoundingClientRect().bottom + 3);
                dustAt = now + (called ? 110 : 225);
            }
            requestAnimationFrame(trot);
        }
        requestAnimationFrame(trot);
    }

    function raceCar() {
        const car = visitor('racer', 'Acelerar a Rayo McQueen');
        car.innerHTML = '<span aria-hidden="true"></span>';
        const still = reduced.matches;
        let x = -car.offsetWidth;
        const cruise = (innerWidth - x) / 11;
        let speed = cruise;
        let last = performance.now();
        let dustAt = 0;
        let revEnd = 0;
        let towAt = 0;
        let honked = false;
        function honk() {
            if (honked) return;
            honked = true;
            sky.dispatchEvent(new Event('car-horn'));
        }
        function skid() {
            const crash = {duration: 0};
            sky.dispatchEvent(new CustomEvent('car-bump', {detail: crash}));
            towAt = performance.now() + Math.max(750, crash.duration * 1000 + 150);
        }
        function finish() {
            car.disabled = true;
            car.remove();
            // Unboosted cars still skid offstage after the engine dies away.
            setTimeout(() => {
                if (!towAt) skid();
                setTimeout(() => towAway(car), Math.max(0, towAt - performance.now()));
            }, towAt ? 0 : Math.max(90, revEnd - performance.now()));
        }
        function drive(now) {
            const seconds = Math.max(0, Math.min(.05, (now - last) / 1000));
            last = now;
            const width = car.offsetWidth;
            if (car.disabled) {
                speed += (Math.max(360, innerWidth * .85) - speed) * (1 - Math.exp(-4 * seconds));
                if (now >= dustAt) {
                    dustAt = now + 55;
                    kickDust(x + width * .12);
                }
            }
            const previousX = x;
            if (car.matches(':focus-visible')) x = Math.max(0, Math.min(innerWidth - width, x));
            else x += speed * seconds;
            // If autoplay is still locked on entry, save the honk for a tap on the car.
            if (previousX < 0 && x >= 0 && navigator.userActivation?.hasBeenActive) honk();
            if (car.disabled && !towAt && speed > cruise * 2) {
                const post = sign.getBoundingClientRect().left;
                if (previousX + width < post && x + width >= post) skid();
            }
            if (x >= innerWidth) return finish();
            car.style.translate = x + 'px';
            car.style.setProperty('--spin', x / (width * .11) + 'rad');
            requestAnimationFrame(drive);
        }
        const parked = still ? setTimeout(finish, 11000) : null;
        if (still) car.style.left = '14px';
        else drive(last);
        car.addEventListener('click', () => {
            honk();
            sky.dispatchEvent(new Event('engine-rev'));
            revEnd = performance.now() + 1450;
            car.disabled = true;
            if (still) {
                clearTimeout(parked);
                finish();
            } else {
                car.classList.add('speeding');
            }
        }, {once:true});
    }

    const astronaut = document.querySelector('#astronaut');
    const plane = document.querySelector('.biplane');
    function flyPlane() {
        if (reduced.matches || astronaut.disabled || document.querySelector('.sending, dialog[open]')) return;
        plane.style.setProperty('--crossing', Math.max(10, (innerWidth + plane.offsetWidth + 300) / 95) + 's');
        plane.classList.add('flying');
    }
    plane.addEventListener('animationend', event => {
        if (event.target === plane) plane.classList.remove('flying');
    });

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
    function nextRace() {
        if (astronaut.disabled || document.hidden) setTimeout(nextRace, 1000);
        else raceCar();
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
            if (astronaut.dataset.stage === 'ready' && !document.querySelector('.sending, dialog[open]')) {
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

    function repeat(spawn, delay, min, max) {
        function run() {
            if (!document.hidden) spawn();
            setTimeout(run, random(min, max));
        }
        setTimeout(run, delay);
    }
    repeat(flyPlane, 1900, 36000, 44000);
    repeat(butterfly, 9000, 26000, 34000);
    repeat(bubbles, 22000, 24000, 38000);
    raceCar();
})();
