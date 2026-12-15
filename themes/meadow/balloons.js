import {random, reduced} from '../../shared/browser.js';
import {sky} from './scene.js';

export function setupBalloons() {
    const palette = [
        ['rosa', '#f2adb9'], ['amarillo', '#f5dc96'], ['lila', '#cab9e5'],
        ['verde menta', '#a7d9c6'], ['durazno', '#f5bc9b'], ['azul', '#a6cbea'],
        ['coral', '#ef9886'], ['lavanda', '#c0bde9'], ['turquesa', '#48c4be'],
        ['frambuesa', '#e36a99'], ['mandarina', '#ffac53'], ['verde manzana', '#9acd63'],
        ['azul cielo', '#64bcf1'], ['dorado', '#efc349'],
    ];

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
            if (reduced.matches) {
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
            if (!reduced.matches) {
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
            sky.dispatchEvent(new Event('balloon-pop'));
        }
        balloon.addEventListener('click', pop);
        balloon.addEventListener('balloon-peck', pop);
        balloon.addEventListener('focus', () => {
            if (balloon.matches(':focus-visible')) flight?.pause();
        });
        balloon.addEventListener('blur', () => {
            if (!reduced.matches && !balloon.classList.contains('popping')) flight?.play();
        });
        reduced.addEventListener('change', () => launch(true));
        launch(true);
    }
}
