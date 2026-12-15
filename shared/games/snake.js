const moves = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
const width = 16;
const initialSnake = [119, 118, 117];
const column = cell => cell % width;
const row = cell => Math.floor(cell / width);

export function nextHead(snake, direction) {
    const [dx, dy] = moves[direction];
    const x = column(snake[0]) + dx;
    const y = row(snake[0]) + dy;
    if (x < 0 || x >= width || y < 0 || y >= width) return null;
    const next = y * width + x;
    // The tail moves away on this tick. A berry can only occupy an empty cell.
    return snake.slice(0, -1).includes(next) ? null : next;
}

function placeBerry(snake) {
    const occupied = new Set(snake);
    const free = Array.from({length: width ** 2}, (_, i) => i).filter(i => !occupied.has(i));
    return free[Math.floor(Math.random() * free.length)];
}

export function setupSnake(panel) {
    const canvas = panel.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const cellSize = canvas.width / width;
    const radius = cellSize / 2;
    const score = panel.querySelector('#fruit');
    const run = panel.querySelector('#run');
    let snake, berry, direction, pending, timer, ended;
    const points = () => snake.length - initialSnake.length;

    function paint() {
        ctx.fillStyle = '#e4eccb';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        snake.forEach((cell, i) => {
            ctx.fillStyle = i ? '#568253' : '#285838';
            ctx.beginPath();
            ctx.arc(column(cell) * cellSize + radius, row(cell) * cellSize + radius, radius, 0, 2 * Math.PI);
            ctx.fill();
        });
        if (berry !== undefined) {
            ctx.font = `${cellSize * .9}px sans-serif`;
            ctx.fillText('🍓', column(berry) * cellSize, (row(berry) + .85) * cellSize);
        }
    }

    function reset() {
        snake = [...initialSnake];
        direction = pending = 'right';
        ended = false;
        berry = placeBerry(snake);
        score.textContent = '0 fresas';
        paint();
    }

    function pause() {
        if (!timer) return;
        clearTimeout(timer);
        timer = null;
        run.textContent = ended ? 'Jugar otra vez' : 'Continuar';
    }

    function finish(message) {
        ended = true;
        pause();
        score.textContent = message;
    }

    function tick() {
        direction = pending;
        const next = nextHead(snake, direction);
        if (next === null) return finish(`Fin del juego · ${points()} fresas`);
        snake.unshift(next);
        if (next === berry) {
            berry = placeBerry(snake);
            score.textContent = points() === 1 ? '1 fresa' : `${points()} fresas`;
        } else snake.pop();
        paint();
        if (berry === undefined) return finish('¡Llenaste el campo!');
        timer = setTimeout(tick, Math.max(130, 340 - points() * 10));
    }

    function steer(dir) {
        const [dx, dy] = moves[dir];
        const [vx, vy] = moves[direction];
        if (dx !== -vx || dy !== -vy) pending = dir;
    }

    function start(delay = 1000) {
        if (timer) return;
        if (ended) reset();
        run.textContent = 'Pausar';
        timer = setTimeout(tick, delay);
    }

    reset();
    run.onclick = () => timer ? pause() : start(340);
    panel.closest('dialog').addEventListener('keydown', event => {
        const dir = event.key.replace('Arrow', '').toLowerCase();
        if (panel.hidden || !Object.hasOwn(moves, dir)) return;
        event.preventDefault();
        steer(dir);
    });
    let swipe;
    canvas.onpointerdown = event => {
        canvas.setPointerCapture(event.pointerId);
        swipe = [event.clientX, event.clientY];
    };
    canvas.onpointercancel = () => swipe = null;
    canvas.onpointerup = event => {
        if (!swipe) return;
        const dx = event.clientX - swipe[0];
        const dy = event.clientY - swipe[1];
        swipe = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= 8) return;
        if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
        else steer(dy > 0 ? 'down' : 'up');
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    return {start, pause};
}
