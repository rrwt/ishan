'use strict';
const $ = selector => document.querySelector(selector);
const invite = $('#invitation');
const card = $('.card');
const front = $('.front');
const back = $('.back');
const shell = $('.envelope');
const form = $('#rsvp-form');
const games = $('#games');
const hasCookie = name => document.cookie.split(';').some(item => item.trim().startsWith(name + '='));
function remember(name, days) {
    document.cookie = name + '=1; Max-Age=' + days * 86400 + '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
}
let confirmed = hasCookie('ishan_rsvp_sent');
let activeGame = '';
let sending = false;
function displayLetter(reply) {
    front.hidden = reply;
    back.hidden = !reply;
    back.inert = !reply;
    $('#open-rsvp').hidden = confirmed;
}
async function turnPage(reply) {
    if (sending || card.inert || confirmed || front.hidden === reply) return;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        card.inert = true;
        front.hidden = back.hidden = false;
        card.classList.add('turning');
        const faces = [front, back];
        const heights = faces.map(face => face.offsetHeight);
        const edgeHeight = Math.min(...heights);
        const timing = {
            duration: 2200, easing: 'ease-in-out', fill: 'both',
            direction: reply ? 'normal' : 'reverse',
        };
        // The two sides stay 180 degrees apart throughout the turn.
        const turns = faces.map((face, index) => {
            const angle = index * 180;
            return face.animate([
                {transform: `rotateY(${angle}deg)`, filter: 'brightness(1)'},
                {transform: `rotateY(${angle - 90}deg) scaleY(${edgeHeight / heights[index]})`, filter: 'brightness(.78)'},
                {transform: `rotateY(${angle - 180}deg)`, filter: 'brightness(1)'},
            ], timing);
        });
        turns.push(card.animate({height: heights.map(height => height + 'px')}, timing));
        turns.push($('.card-tabs').animate([
            {opacity: 1}, {opacity: 0, offset: .12}, {opacity: 0, offset: .88}, {opacity: 1},
        ], timing));
        await Promise.allSettled(turns.map(turn => turn.finished));
        turns.forEach(turn => turn.cancel());
        card.classList.remove('turning');
        card.inert = false;
    }
    displayLetter(reply);
    $(reply ? '#letter-addressee' : '#open-rsvp').focus({preventScroll:true});
}
displayLetter(location.hash === '#rsvp' && !confirmed);
$('#flip-back').onclick = () => turnPage(false);
$('#open-rsvp').onclick = () => turnPage(true);
function openDialog(dialog) {
    if (sending) return;
    dialog.showModal();
    dialog.dispatchEvent(new Event('dialog-open'));
}
for (const tab of document.querySelectorAll('.card-tabs [aria-haspopup="dialog"]')) {
    const dialog = document.getElementById(tab.getAttribute('aria-controls'));
    tab.onclick = () => openDialog(dialog);
    dialog.querySelector('.close-dialog').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
        if (dialog === games && activeGame) chooseGame('');
        tab.focus({preventScroll:true});
    });

    // Older browsers send backdrop clicks to the dialog itself, just like padding.
    if ('closedBy' in dialog) continue;
    function outsideFrame(event) {
        if (event.target !== dialog) return false;
        const {left, right, top, bottom} = dialog.getBoundingClientRect();
        return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    }
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', event => { pressedOutside = outsideFrame(event); });
    dialog.addEventListener('click', event => {
        if (pressedOutside && outsideFrame(event)) dialog.close();
        pressedOutside = false;
    });
}
const destination = form.getAttribute('action');
function trailToMoon(delivery) {
    let last = 0;
    function sparkle(now) {
        const progress = delivery.effect.getComputedTiming().progress;
        if (progress == null || progress >= 1) return;
        if (progress > .81 && now - last > 58) {
            last = now;
            const box = card.getBoundingClientRect();
            const star = document.createElement('i');
            star.className = 'stardust';
            star.style.width = 9 + Math.random() * 13 + 'px';
            star.style.left = box.left + box.width / 2 + Math.random() * 32 - 22 + 'px';
            star.style.top = box.top + box.height / 2 + Math.random() * 18 + 'px';
            star.onanimationend = () => star.remove();
            document.body.append(star);
        }
        requestAnimationFrame(sparkle);
    }
    requestAnimationFrame(sparkle);
}
async function mailReply() {
    // Fit the open envelope and the lifted reply together, even on short screens.
    const available = $('.pin').clientHeight / card.offsetHeight;
    card.style.setProperty('--open-scale', Math.min(.74, available * .44));
    card.style.setProperty('--closed-scale', Math.min(.86, available * .76));
    const moon = $('#daylight').getBoundingClientRect();
    const box = card.getBoundingClientRect();
    card.style.setProperty('--moon-x', moon.left + moon.width / 2 - box.left - box.width / 2 + 'px');
    card.style.setProperty('--moon-y', moon.top + moon.height / 2 - box.top - box.height / 2 + 'px');
    card.inert = true;
    shell.hidden = false;
    invite.classList.add('sending');
    try {
        const animations = card.getAnimations({subtree:true});
        const delivery = animations.find(animation => animation.animationName === 'deliver');
        if (delivery) trailToMoon(delivery);
        await Promise.allSettled(animations.map(animation => animation.finished));
    } finally {
        invite.classList.remove('sending');
        shell.hidden = true;
        card.inert = false;
    }
}
if (!destination) {
    form.querySelector('button').disabled = true;
    $('#rsvp-status').textContent = 'Las confirmaciones estarán disponibles pronto.';
}
form.onsubmit = async event => {
    event.preventDefault();
    if (!destination || sending || confirmed) return;
    form.elements.Nombre.value = form.elements.Nombre.value.trim();
    if (!form.reportValidity()) return;
    sending = true;
    const button = form.querySelector('button');
    button.disabled = true;
    $('#rsvp-status').textContent = 'Enviando…';
    try {
        const response = await fetch(destination, {method:'POST', body:new FormData(form), headers:{Accept:'application/json'}});
        if (!response.ok) throw Error();
    } catch {
        $('#rsvp-status').textContent = 'No pudimos enviar tu respuesta. Intenta otra vez.';
        sending = false;
        button.disabled = false;
        return;
    }
    remember('ishan_rsvp_sent', 30);
    $('#rsvp-status').textContent = '¡Confirmado!';
    await mailReply();
    confirmed = true;
    sending = false;
    displayLetter(false);
    front.querySelector('h1').focus({preventScroll:true});
};

const winningLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const board = Array(9).fill('');
function winner() {
    for (const [a,b,c] of winningLines) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    return board.includes('') ? '' : 'draw';
}
function bestMove(player, depth = 0) {
    const result = winner();
    if (result) return {score:result === 'O' ? 10-depth : result === 'X' ? depth-10 : 0};
    let best = {score: player === 'O' ? -Infinity : Infinity};
    for (const index of [4,0,2,6,8,1,3,5,7]) {
        if (board[index]) continue;
        board[index] = player;
        const {score} = bestMove(player === 'O' ? 'X' : 'O', depth+1);
        board[index] = '';
        if (player === 'O' ? score > best.score : score < best.score) best = {index,score};
    }
    return best;
}
let replyTimer;
function drawGato() {
    const result = winner();
    $('#turn').textContent = result === 'draw' ? '¡Empate!' : result ? 'Ganó ' + result : replyTimer ? 'Turno de O…' : 'Tu turno · Juegas con X';
    $('#squares').replaceChildren(...board.map((value,i) => {
        const button = document.createElement('button');
        button.textContent = value;
        button.setAttribute('aria-label','Casilla ' + (i+1) + ', ' + (value || 'vacía'));
        button.disabled = Boolean(value || result || replyTimer);
        button.onclick = () => {
            board[i] = 'X';
            if (!winner()) {
                replyTimer = setTimeout(() => {
                    replyTimer = null;
                    board[bestMove('O').index] = 'O';
                    drawGato();
                }, 500);
            }
            drawGato();
        };
        return button;
    }));
}
$('#reset-gato').onclick = () => { clearTimeout(replyTimer); replyTimer = null; board.fill(''); drawGato(); };
drawGato();

const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const moves = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
let snake, berry, direction, pending, timer, ended;
function placeBerry() {
    const free = Array.from({length:256},(_,i) => i).filter(i => !snake.includes(i));
    berry = free[Math.floor(Math.random()*free.length)];
}
function paintSnake() {
    ctx.fillStyle = '#e4eccb';
    ctx.fillRect(0,0,320,320);
    snake.forEach((cell,i) => {
        ctx.fillStyle = i ? '#568253' : '#285838';
        ctx.beginPath();
        ctx.arc(cell%16*20+10,Math.floor(cell/16)*20+10,10,0,2*Math.PI);
        ctx.fill();
    });
    if (berry !== undefined) {
        ctx.font = '18px sans-serif';
        ctx.fillText('🍓',berry%16*20,Math.floor(berry/16)*20+17);
    }
}
function resetSnake() {
    snake = [119,118,117]; direction = pending = 'right'; ended = false;
    placeBerry(); paintSnake(); $('#fruit').textContent = '0 fresas';
}
function pauseSnake() {
    clearTimeout(timer); timer = null;
    $('#run').textContent = ended ? 'Jugar otra vez' : 'Continuar';
}
function tick() {
    direction = pending;
    const [dx,dy] = moves[direction];
    const x = snake[0]%16 + dx, y = Math.floor(snake[0]/16) + dy;
    const next = y*16+x;
    const eating = next === berry;
    if (x<0 || x>15 || y<0 || y>15 || (eating ? snake : snake.slice(0,-1)).includes(next)) {
        ended = true; pauseSnake(); $('#fruit').textContent = 'Fin del juego · ' + (snake.length-3) + ' fresas'; return;
    }
    snake.unshift(next);
    if (eating) {
        placeBerry(); $('#fruit').textContent = (snake.length-3) + ' fresas';
    } else snake.pop();
    paintSnake();
    if (berry === undefined) { ended = true; pauseSnake(); $('#fruit').textContent = '¡Llenaste el campo!'; return; }
    timer = setTimeout(tick, Math.max(130,340-(snake.length-3)*10));
}
function steer(dir) {
    const [dx,dy] = moves[dir], [vx,vy] = moves[direction];
    if (dx !== -vx || dy !== -vy) pending = dir;
}
function startSnake(delay) {
    if (ended) resetSnake();
    $('#run').textContent = 'Pausar';
    timer = setTimeout(tick, delay);
}
resetSnake();
$('#run').onclick = () => {
    if (timer) { pauseSnake(); return; }
    startSnake(340);
};
addEventListener('keydown', event => {
    const dir = event.key.replace('Arrow','').toLowerCase();
    if (activeGame === 'snake' && dir in moves) { event.preventDefault(); steer(dir); }
});
let swipe;
canvas.onpointerdown = event => { canvas.setPointerCapture(event.pointerId); swipe = [event.clientX,event.clientY]; };
canvas.onpointercancel = () => swipe = null;
canvas.onpointerup = event => {
    if (!swipe) return;
    const dx = event.clientX-swipe[0], dy = event.clientY-swipe[1]; swipe = null;
    if (Math.max(Math.abs(dx),Math.abs(dy)) > 8) steer(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
};
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) pauseSnake(); });
function chooseGame(id) {
    const last = activeGame;
    if (timer) pauseSnake();
    activeGame = id;
    if (id === 'snake') startSnake(1000);
    $('.choices').hidden = Boolean(id);
    $('#change').hidden = !id;
    document.querySelectorAll('.panel').forEach(panel => panel.hidden = panel.id !== id);
    (id ? $('#change') : document.querySelector('[data-game="'+last+'"]')).focus({preventScroll:true});

}
document.querySelectorAll('[data-game]').forEach(button => button.onclick = () => chooseGame(button.dataset.game));
$('#change').onclick = () => chooseGame('');
if (['#juguetes', '#games'].includes(location.hash)) openDialog(games);
