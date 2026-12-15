import {partyState, remainingTime} from '../../shared/party.js';

export function setupCountdown(container, confetti) {
    const start = Date.parse(container.dataset.start);
    const end = Date.parse(container.dataset.end);
    const birthday = Date.parse(container.dataset.birthday);
    const preTitle = container.querySelector('.pre-title');
    const subtitle = container.querySelector('.subtitle');
    const countdown = container.querySelector('.countdown-section');
    let previous;
    let celebrated = false;

    function showParty() {
        container.querySelector('.rsvp-section').hidden = true;
        const messages = [
            '🎉 ¡LA FIESTA ESTÁ EN MARCHA! 🎉',
            '🚗 ¡Vroom vroom! ¡Estamos celebrando! 🚗',
            `🎂 ¡${container.querySelector('.title .name').textContent} está soplando las velitas! 🎂`,
            '🎈 ¡La diversión está al máximo! 🎈',
        ];
        countdown.classList.add('party-happening');
        countdown.querySelector('h2').textContent = '🚦 ¡AHORA MISMO!';
        countdown.querySelector('.countdown').hidden = true;
        countdown.querySelector('.party-live').hidden = false;
        countdown.querySelector('.party-live-text').textContent = messages[Math.floor(Math.random() * messages.length)];
    }

    function showThanks() {
        for (const section of container.querySelectorAll('section')) {
            section.hidden = !section.matches('.hero, .thank-you-message');
        }
        container.querySelector('.hero').classList.add('thank-you-hero');
        preTitle.textContent = '¡Gracias por celebrar con';
        subtitle.textContent = subtitle.dataset.thanks;
        const icons = ['🎉', '🎂', '🎁', '🎈', '❤️'];
        container.querySelectorAll('.bounce-vehicle').forEach((icon, i) => icon.textContent = icons[i]);
        container.querySelector('.footer .small').textContent = '¡Hasta la próxima aventura! 🛣️';
        confetti.rain(200);
    }

    function update() {
        const now = Date.now();
        const state = partyState(now, start, end);
        if (state === 'after') {
            showThanks();
            return;
        }
        if (now >= birthday && !celebrated) {
            celebrated = true;
            preTitle.textContent = '¡Feliz cumpleaños!';
            subtitle.textContent = subtitle.dataset.after;
        }
        if (state === 'before') {
            for (const [unit, value] of Object.entries(remainingTime(start - now))) {
                document.getElementById(unit).textContent = String(value).padStart(2, '0');
            }
        } else if (previous !== state) showParty();
        previous = state;
        setTimeout(update, 1000);
    }
    update();
}
