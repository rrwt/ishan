const winningLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
];

export function winner(board) {
    for (const [a, b, c] of winningLines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
    }
    return board.includes('') ? '' : 'draw';
}

// Minimax scores favor the quickest win. Try the center and corners first on ties.
export function bestMove(board, player, depth = 0) {
    const result = winner(board);
    if (result) return {score: result === 'O' ? 10 - depth : result === 'X' ? depth - 10 : 0};
    const maximizing = player === 'O';
    let best = {score: maximizing ? -Infinity : Infinity};
    for (const index of [4, 0, 2, 6, 8, 1, 3, 5, 7]) {
        if (board[index]) continue;
        board[index] = player;
        const {score} = bestMove(board, maximizing ? 'X' : 'O', depth + 1);
        board[index] = '';
        if (maximizing ? score > best.score : score < best.score) best = {index, score};
    }
    return best;
}

export function setupGato(panel) {
    const board = Array(9).fill('');
    const turn = panel.querySelector('#turn');
    const squares = panel.querySelector('#squares');
    let replyTimer;

    function draw() {
        const result = winner(board);
        if (result) turn.textContent = result === 'draw' ? '¡Empate!' : 'Ganó ' + result;
        else turn.textContent = replyTimer ? 'Turno de O…' : 'Tu turno · Juegas con X';
        squares.replaceChildren(...board.map((value, i) => {
            const button = document.createElement('button');
            button.textContent = value;
            button.setAttribute('aria-label', `Casilla ${i + 1}, ${value || 'vacía'}`);
            button.disabled = Boolean(value || result || replyTimer);
            button.onclick = () => {
                board[i] = 'X';
                if (!winner(board)) replyTimer = setTimeout(reply, 500);
                draw();
            };
            return button;
        }));
    }

    function reply() {
        replyTimer = null;
        board[bestMove(board, 'O').index] = 'O';
        draw();
    }

    panel.querySelector('#reset-gato').onclick = () => {
        clearTimeout(replyTimer);
        replyTimer = null;
        board.fill('');
        draw();
    };
    draw();
}
