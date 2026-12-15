import {$} from '../browser.js';
import {setupMatching} from './matching.js';
import {setupGato} from './gato.js';
import {setupSnake} from './snake.js';

export function setupGames() {
    const games = $('#games');
    const change = $('#change', games);
    const choices = $('.choices', games);
    const panels = games.querySelectorAll('.panel');
    const snake = setupSnake($('#snake'));
    setupMatching($('#memory'));
    setupGato($('#gato'));

    function choose(id) {
        choices.hidden = Boolean(id);
        change.hidden = !id;
        for (const panel of panels) panel.hidden = panel.id !== id;
        if (id === 'snake') snake.start();
        else snake.pause();
    }

    let lastChoice;
    for (const button of choices.querySelectorAll('[data-game]')) {
        button.onclick = () => {
            lastChoice = button;
            choose(button.dataset.game);
            change.focus({preventScroll: true});
        };
    }
    change.onclick = () => {
        choose('');
        lastChoice.focus({preventScroll: true});
    };
    games.addEventListener('close', () => choose(''));
}
