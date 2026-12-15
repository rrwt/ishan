import {ConfettiSystem} from './confetti.js';
import {SoundSystem} from './sounds.js';
import {setupCountdown} from './countdown.js';

const confetti = new ConfettiSystem(document.getElementById('confetti-canvas'));
const sounds = new SoundSystem();
setupCountdown(document.querySelector('.invitation-container'), confetti);
setTimeout(() => confetti.rain(80), 500);

let partyTimer;
function partyMode(duration) {
    clearTimeout(partyTimer);
    document.body.classList.add('party-mode');
    partyTimer = setTimeout(() => document.body.classList.remove('party-mode'), duration);
}

const lights = [...document.querySelectorAll('#traffic-light .light')];
document.getElementById('traffic-light').onclick = () => {
    const current = lights.findIndex(light => light.classList.contains('active'));
    const next = lights[(current + 1) % lights.length];
    lights[current].classList.remove('active');
    next.classList.add('active');
    if (next.classList.contains('green') && !document.body.classList.contains('party-mode')) {
        partyMode(5000);
        confetti.burst(innerWidth / 2, innerHeight / 2, 100);
    }
};

for (const vehicle of document.querySelectorAll('[data-vehicle]')) {
    vehicle.onclick = () => {
        sounds.play(vehicle.dataset.vehicle);
        if (vehicle.classList.contains('vehicle')) return;
        const button = vehicle.classList.contains('vehicle-btn');
        if (button) {
            vehicle.classList.add('honking');
            setTimeout(() => vehicle.classList.remove('honking'), 300);
        }
        const rect = vehicle.getBoundingClientRect();
        confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, button ? 15 : 10);
    };
}

const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.style.opacity = '1';
        target.style.transform = 'translateY(0)';
        observer.unobserve(target);
    }
}, {threshold: 0.1});

for (const el of document.querySelectorAll('.detail-card, .game-section, .rsvp-section')) {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
}

const konamiCode = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let konamiIndex = 0;
document.addEventListener('keydown', event => {
    konamiIndex = event.key.toLowerCase() === konamiCode[konamiIndex] ? konamiIndex + 1 : 0;
    if (konamiIndex !== konamiCode.length) return;
    konamiIndex = 0;
    partyMode(10000);
    confetti.rain(200);
    ['car', 'truck', 'firetruck', 'police', 'train', 'helicopter', 'rocket'].forEach((sound, i) => {
        setTimeout(() => sounds.play(sound), i * 400);
    });
});
