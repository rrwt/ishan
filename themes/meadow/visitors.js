import {random, reduced} from '../../shared/browser.js';
import {sign, visitor, isBusy} from './scene.js';
import {setupFlight} from './flight.js';
import {raceCar} from './road.js';

export function setupVisitors() {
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

    const plane = document.querySelector('.biplane');
    function flyPlane() {
        if (reduced.matches || isBusy()) return;
        plane.style.setProperty('--crossing', Math.max(10, (innerWidth + plane.offsetWidth + 300) / 95) + 's');
        plane.classList.add('flying');
    }
    plane.addEventListener('animationend', event => {
        if (event.target === plane) plane.classList.remove('flying');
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
    setupFlight();
    raceCar();
}
