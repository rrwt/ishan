import {reduced} from '../browser.js';

export function setupMatching(game) {
    const grid = game.querySelector('.memory-grid');
    const score = game.querySelector('#score');
    const status = game.querySelector('#flight-status');
    const replay = game.querySelector('#again');
    const characters = [
        ['🐰', 'Conejito'], ['🤠', 'Vaquero'], ['🚀', 'Astronauta'],
        ['🐶', 'Perrita azul'], ['🐴', 'Caballito'], ['🏎️', 'Coche de carreras'],
    ];
    let firstCard;
    let locked = false;
    let pairs = 0;
    let turns = 0;
    let hideCards;
    function startGame() {
        clearTimeout(hideCards);
        firstCard = undefined;
        locked = false;
        pairs = 0;
        turns = 0;
        score.textContent = `0 de ${characters.length} parejas`;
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
            button.innerHTML = `<span class="card-back" aria-hidden="true">✦</span><span class="card-face" aria-hidden="true">${card.picture}</span>`;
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
            score.textContent = `${pairs} de ${characters.length} parejas · ${turns} intentos`;
            status.textContent = pairs === characters.length ? '¡Todas las parejas encontraron a sus amigos!' : '¡Pareja encontrada! Busca otra.';
            if (pairs === characters.length) replay.hidden = false;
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
        }, reduced.matches ? 0 : 800);
    });

    replay.addEventListener('click', () => {
        startGame();
        grid.querySelector('button')?.focus();
    });

    startGame();
}
