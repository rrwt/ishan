(() => {
    const toggle = document.querySelector('#dinosaurs');
    const pasture = document.querySelector('.pasture');
    const sky = document.querySelector('.balloon-sky');
    const card = document.querySelector('.card');
    const games = document.querySelector('#games');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    function sprite(parent, kind, parts) {
        const animal = document.createElement('div');
        animal.className = kind;
        animal.setAttribute('aria-hidden', 'true');
        for (const name of parts) {
            const part = document.createElement('i');
            part.className = name;
            animal.append(part);
        }
        parent.append(animal);
        return animal;
    }

    // Give each grazer a stretch of meadow to itself. On short screens the
    // invitation reaches the grass, leaving just the two side margins.
    function grazer(kind, side, pause) {
        const animal = sprite(pasture, 'grazer ' + kind, ['body', 'head', 'legs', 'tuft']);
        let position = .44;
        let direction = 1;
        let remaining = pause;
        return (dt, paper) => {
            const width = animal.offsetWidth;
            const extent = innerHeight <= 550 ? paper.left : innerWidth / 2;
            const range = Math.max(0, extent - width - 10);
            if (remaining > 0) remaining -= dt;
            else {
                position += direction * dt * Math.min(.22, width * .24 / Math.max(1, range));
                if (position >= 1 || position <= 0) {
                    position = Math.max(0, Math.min(position, 1));
                    direction *= -1;
                    remaining = 3 + Math.random() * 3;
                }
            }
            const offset = 5 + position * range;
            const left = side === -1 ? offset : innerWidth - offset - width;
            const action = remaining > 0 ? 'eating' : 'walking';
            if (animal.dataset.action !== action) animal.dataset.action = action;
            animal.style.scale = -side * direction + ' 1';
            animal.style.translate = left + 'px';
        };
    }

    function flier(side) {
        const animal = sprite(sky, 'balloon-flier', ['wing', 'body']);
        let x = innerWidth * (side < 0 ? .16 : .84);
        let y = Math.min(innerHeight * (side < 0 ? .18 : .27),
            Math.max(65, card.getBoundingClientRect().top - 75));
        let facing = -side;
        let target;
        let cooldown = 0;
        let quota;
        let popped;
        return {
            reset() {
                quota = 1 + Math.floor(Math.random() * 2);
                popped = 0;
            },
            move(dt, time, candidates, count, paper) {
                cooldown -= dt;
                const width = animal.offsetWidth;
                const reach = width * .46;
                const speed = Math.min(115, Math.max(65, innerHeight * .095, innerWidth * .075));
                const canHunt = cooldown <= 0 && popped < quota && (!popped || count > 5);
                // Keep pursuing the same balloon until it pops, gets covered, or floats away.
                let aim = canHunt && candidates.find(b => b.node === target);
                if (!aim && canHunt) {
                    let best = Infinity;
                    for (const b of candidates) {
                        const distance = Math.hypot(b.x - x, b.y - y);
                        const cost = distance + Math.max(0, side * (x - b.x)) * .25;
                        if (cost < best && distance < speed * 7) {
                            aim = b;
                            best = cost;
                        }
                    }
                }
                target = aim?.node;
                if (aim) candidates.splice(candidates.indexOf(aim), 1);

                const phase = time * .32 + side * 1.7;
                const margin = Math.min(paper.left, innerWidth * .4);
                const above = margin < width * 2;
                const lane = above ? innerWidth * .48 : margin;
                const offset = lane * (.51 + .25 * Math.sin(phase));
                const tx = aim ? aim.x : side < 0 ? offset : innerWidth - offset;
                const ceiling = above ? Math.max(48, paper.top - 50) : innerHeight * .56;
                const ty = aim ? aim.y : ceiling * (.68 + .14 * Math.sin(phase * 1.3));
                // Stop advancing when the balloon reaches the beak, without backing up.
                const gap = tx - x;
                const dx = aim ? Math.sign(gap) * Math.max(0, Math.abs(gap) - reach) : gap;
                const targetY = ty + (aim ? width * .09 : 0);
                const dy = targetY - y;
                const distance = Math.hypot(dx, dy);
                const step = Math.min(1, dt * speed * (aim ? 1 : .55) / Math.max(1, distance));
                const nextX = Math.max(reach, Math.min(innerWidth - reach, x + dx * step));
                if (nextX !== x) facing = Math.sign(nextX - x);
                else if (aim && Math.abs(gap) > 5) facing = Math.sign(gap);
                x = nextX;
                y = Math.max(12, Math.min(innerHeight - 12, y + dy * step));
                const tilt = Math.max(-20, Math.min(20, dy * .35));
                animal.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scaleX(${facing}) rotate(${tilt}deg)`;
                // Check contact along the beak, even when the balloon drifts inside its tip.
                const ahead = (tx - x) * facing;
                const beakGap = Math.max(0, width * .24 - ahead, ahead - reach);
                if (aim && Math.hypot(beakGap, targetY - y) < aim.radius * .85) {
                    target.dispatchEvent(new Event('balloon-peck'));
                    popped++;
                    cooldown = 4;
                    target = null;
                }
            },
        };
    }

    function start() {
        const walkers = [grazer('stegosaurus', -1, 3.8), grazer('triceratops', 1, 0)];
        const fliers = [flier(-1), flier(1)];
        const balloons = [...sky.querySelectorAll('.sky-balloon')];
        let count = 0;
        function launch() {
            count = count % 10 + 1;
            if (count === 1) fliers.forEach(f => f.reset());
        }
        balloons.filter(b => !b.classList.contains('popping')).forEach(launch);
        sky.addEventListener('balloon-launch', launch);
        let frame;
        let previous = performance.now();
        function update(now) {
            const dt = Math.min(.06, (now - previous) / 1000);
            previous = now;
            if (!games.open) {
                const paper = card.getBoundingClientRect();
                const candidates = [];
                for (const node of balloons) {
                    if (node.matches('.popping,:focus-visible')) continue;
                    const box = node.getBoundingClientRect();
                    const x = box.left + box.width / 2;
                    const y = box.top + box.height / 2;
                    if (y < 30 || y > innerHeight * .84) continue;
                    if (y < 85 && (x < 115 || x > innerWidth - 115)) continue;
                    if (x > paper.left && x < paper.right && y > paper.top - 44 && y < paper.bottom) continue;
                    candidates.push({node, x, y, radius: box.width / 2});
                }
                walkers.forEach(walk => walk(dt, paper));
                fliers.forEach(f => f.move(dt, now / 1000, candidates, count, paper));
            }
            if (!reduced.matches) frame = requestAnimationFrame(update);
        }
        update(previous);
        return () => {
            cancelAnimationFrame(frame);
            sky.removeEventListener('balloon-launch', launch);
            pasture.replaceChildren();
            sky.querySelectorAll('.balloon-flier').forEach(animal => animal.remove());
        };
    }

    let stop;
    toggle.onclick = () => {
        if (stop) {
            stop();
            stop = null;
        } else stop = start();
        toggle.setAttribute('aria-pressed', String(Boolean(stop)));
    };
    reduced.addEventListener('change', () => {
        if (!stop) return;
        stop();
        stop = start();
    });
})();
