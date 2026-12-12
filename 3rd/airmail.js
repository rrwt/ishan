const game = document.querySelector('#airmail');
if (!game) throw new Error('Matching game container is missing');
const grid = game.querySelector('.memory-grid');
const score = game.querySelector('#score');
const status = game.querySelector('#flight-status');
const replay = game.querySelector('#again');
const gameReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const characters = [
    ['🐰', 'Conejito'], ['🤠', 'Vaquero'], ['🚀', 'Astronauta'],
    ['🐶', 'Perrita azul'], ['🐴', 'Caballito'], ['🏎️', 'Coche de carreras'],
];
let firstCard;
let locked = false;
let pairs = 0;
let turns = 0;
let hideCards;
const bunnyPatches = [...document.querySelectorAll('.carrot-patch')];
const carrotScore = document.querySelector('#carrot-score');
const bunnyStatus = document.querySelector('#bunny-status');
const bunnyReplay = document.querySelector('#bunny-replay');
let carrotsFound = 0;
let hiddenCarrot = Math.floor(Math.random() * bunnyPatches.length);

function startGame() {
    clearTimeout(hideCards);
    firstCard = undefined;
    locked = false;
    pairs = 0;
    turns = 0;
    score.textContent = '0 de 6 parejas';
    status.textContent = 'Encuentra dos iguales.';
    replay.hidden = true;
    const cards = [...characters, ...characters]
        .map(([picture, name], index) => ({picture, name, key: index % characters.length, order: Math.random()}))
        .sort((a, b) => a.order - b.order);
    grid.replaceChildren(...cards.map((card, index) => {
        const button = document.createElement('button');
        button.className = 'memory-card';
        button.type = 'button';
        button.dataset.pair = String(card.key);
        button.dataset.name = card.name;
        button.setAttribute('aria-label', `Carta ${index + 1} boca abajo`);
        button.innerHTML = `<span class="card-back" aria-hidden="true">✦</span><span class="card-face" aria-hidden="true"><span>${card.picture}</span><small>${card.name}</small></span>`;
        return button;
    }));
}

grid.addEventListener('click', (event) => {
    const card = event.target.closest('.memory-card');
    if (!card || locked || card.disabled || card === firstCard) return;
    card.classList.add('revealed');
    card.setAttribute('aria-label', card.dataset.name);
    if (!firstCard) {
        firstCard = card;
        status.textContent = 'Elige otra carta.';
        return;
    }
    turns++;
    const secondCard = card;
    if (firstCard.dataset.pair === secondCard.dataset.pair) {
        firstCard.disabled = true;
        secondCard.disabled = true;
        firstCard.classList.add('matched');
        secondCard.classList.add('matched');
        firstCard = undefined;
        pairs++;
        score.textContent = `${pairs} de 6 parejas · ${turns} intentos`;
        status.textContent = pairs === 6 ? '¡Todas las parejas encontraron a sus amigos!' : '¡Pareja encontrada! Busca otra.';
        if (pairs === 6) replay.hidden = false;
        return;
    }
    locked = true;
    status.textContent = 'Casi. Prueba con otras dos.';
    const unmatched = [firstCard, secondCard];
    firstCard = undefined;
    hideCards = setTimeout(() => {
        unmatched.forEach((item) => {
            item.classList.remove('revealed');
            item.setAttribute('aria-label', 'Carta boca abajo');
        });
        locked = false;
    }, gameReducedMotion.matches ? 0 : 800);
});

replay.addEventListener('click', () => {
    startGame();
    grid.querySelector('button')?.focus();
});

startGame();

let audioContext;
function playNotes(notes, type, volume = 0.12, sweep = 1) {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume();
    const start = audioContext.currentTime;
    for (const [frequency, delay, duration] of notes) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start + delay);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, frequency * sweep), start + delay + duration);
        gain.gain.setValueAtTime(0, start + delay);
        gain.gain.linearRampToValueAtTime(volume, start + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + delay + duration);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(start + delay);
        oscillator.stop(start + delay + duration);
    }
}

const shelf = document.querySelector('.shelf-picture');
const howdy = new Audio('arte/howdy.wav');
const reactions = new Map();
function react(action, duration) {
    clearTimeout(reactions.get(action));
    shelf.classList.remove(action);
    void shelf.offsetWidth;
    shelf.classList.add(action);
    reactions.set(action, setTimeout(() => shelf.classList.remove(action), duration));
}

function shelfNoise(duration, pitch, endPitch, volume, delay = 0) {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume();
    const start = audioContext.currentTime + delay;
    const buffer = audioContext.createBuffer(1, Math.ceil(duration * audioContext.sampleRate), audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(pitch, start);
    filter.frequency.exponentialRampToValueAtTime(endPitch, start + duration);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + duration * .09);
    gain.gain.exponentialRampToValueAtTime(.001, start + duration);
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start(start);
}
document.querySelector('.cowboy-sound').addEventListener('click', () => {
    react('tip', 850);
    howdy.currentTime = 0;
    howdy.play().catch(() => {
        if ('speechSynthesis' in window) {
            const line = new SpeechSynthesisUtterance('Howdy!');
            line.lang = 'en-US';
            speechSynthesis.speak(line);
        }
    });
});
document.querySelector('.dino-sound').addEventListener('click', () => {
    react('roar', 950);
    shelfNoise(.09, 1450, 580, .48, .71);
});
document.querySelector('.space-sound').addEventListener('click', () => {
    react('launch', 1200);
    shelfNoise(1.2, 1800, 390, .33);
});
const shelfHint = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
        shelfHint.disconnect();
        react('tip', 850);
    }
}, { threshold: .35 });
shelfHint.observe(shelf);

function bunnyChitter() {
    playNotes([[920, 0, .075], [1180, .09, .08], [840, .19, .11]], 'sine', .065, 1.08);
}

document.querySelectorAll('.bunny-sound').forEach((button, index) => {
    button.addEventListener('click', () => playNotes(
        index === 0 ? [[760, 0, .1], [980, .12, .14]] : [[1050, 0, .07], [1320, .08, .1], [980, .2, .12]],
        'sine', .07, .92,
    ));
});

bunnyPatches.forEach((patch, index) => patch.addEventListener('click', () => {
    if (patch.disabled) return;
    if (index !== hiddenCarrot) {
        bunnyStatus.textContent = '¡Solo hojas! Prueba otro arbusto.';
        bunnyChitter();
        return;
    }
    carrotsFound++;
    patch.disabled = true;
    patch.classList.add('found');
    patch.textContent = '🥕';
    carrotScore.textContent = `${carrotsFound} de 3 zanahorias`;
    bunnyChitter();
    if (carrotsFound === 3) {
        bunnyStatus.textContent = '¡Las liebres encontraron su merienda!';
        bunnyReplay.hidden = false;
        return;
    }
    bunnyStatus.textContent = '¡Encontrada! Las liebres hacen saltitos.';
    const available = bunnyPatches.map((item, itemIndex) => item.disabled ? -1 : itemIndex).filter(itemIndex => itemIndex >= 0);
    hiddenCarrot = available[Math.floor(Math.random() * available.length)];
}));

bunnyReplay.addEventListener('click', () => {
    carrotsFound = 0;
    carrotScore.textContent = '0 de 3 zanahorias';
    bunnyStatus.textContent = '¿Dónde se esconde la zanahoria?';
    bunnyReplay.hidden = true;
    bunnyPatches.forEach(patch => {
        patch.disabled = false;
        patch.classList.remove('found');
        patch.textContent = '🌿';
    });
    hiddenCarrot = Math.floor(Math.random() * bunnyPatches.length);
});
