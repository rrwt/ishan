import {random, reduced} from '../../shared/browser.js';
import {sky, sign, visitor, astronaut, isBusy} from './scene.js';
import {playYeehaw} from './sounds.js';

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

function rideBy() {
    if (document.hidden || isBusy()) {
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

export function raceCar() {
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

function nextRace() {
    if (astronaut.disabled || document.hidden) setTimeout(nextRace, 1000);
    else raceCar();
}
