const rsvpForm = document.querySelector('#rsvp-form');
const rsvpThanks = document.querySelector('#rsvp-thanks');
const rsvpCookie = 'ishan_rsvp_sent';

function hasSentRsvp() {
    return document.cookie.split(';').some((cookie) => cookie.trim().startsWith(`${rsvpCookie}=`));
}

function rememberRsvp() {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${rsvpCookie}=1; Max-Age=2592000; Path=/; SameSite=Lax${secure}`;
}

if (rsvpForm) {
    if (hasSentRsvp()) {
        rsvpForm.hidden = true;
        rsvpThanks.hidden = false;
    }
    const endpoint = rsvpForm.getAttribute('action');
    const submit = rsvpForm.querySelector('button[type="submit"]');
    const status = document.querySelector('#rsvp-status');

    if (endpoint) {
        submit.disabled = false;
        status.textContent = '';
    }

    rsvpForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!endpoint || submit.disabled) return;

        const name = rsvpForm.elements.Nombre;
        name.value = name.value.trim();
        if (!rsvpForm.reportValidity()) return;

        submit.disabled = true;
        status.classList.remove('received');
        status.textContent = 'Enviando…';
        try {
            const result = await fetch(endpoint, {
                method: 'POST',
                body: new FormData(rsvpForm),
                headers: { Accept: 'application/json' },
            });
            if (!result.ok) throw new Error('RSVP submission failed');
            rsvpForm.reset();
            rememberRsvp();
            rsvpForm.hidden = true;
            rsvpThanks.hidden = false;
            rsvpThanks.focus();
            status.classList.add('received');
            status.textContent = '¡Confirmado! Te guardamos un lugar en la mesa.';
        } catch {
            status.textContent = 'No pudimos enviar tu confirmación. Intenta de nuevo en un momento.';
        } finally {
            submit.disabled = false;
        }
    });
}

const invitation = document.querySelector('#respuesta');
const cake = document.querySelector('#birthday-cake');
if (cake) {
    const candles = [...cake.querySelectorAll('.candle')];
    const status = document.querySelector('#cake-status');
    const reset = document.querySelector('#cake-reset');
    candles.forEach((candle) => candle.addEventListener('click', () => {
        candle.disabled = true;
        const left = candles.filter((item) => !item.disabled);
        status.textContent = ['Ishan susurra: «Yo pedí que vinieras».', 'Queda una velita.', 'Quedan dos velitas.'][left.length];
        reset.hidden = left.length > 0;
        (left[0] || reset).focus();
    }));
    reset.addEventListener('click', () => {
        candles.forEach((item) => { item.disabled = false; });
        reset.hidden = true;
        status.textContent = '';
        candles[0].focus();
    });
    cake.hidden = false;
}

function initPortraitPocket(pocket) {
    const card = pocket.querySelector('.portrait-card');
    const tab = pocket.querySelector('.portrait-tab');
    const picture = card.querySelector('img');
    let drag;
    let skipClick = false;

    function setRaised(raised) {
        pocket.setAttribute('aria-expanded', String(raised));
        pocket.setAttribute('aria-label', raised ? 'Guardar la ilustración de Ishan' : 'Sacar la ilustración de Ishan');
        picture.setAttribute('aria-hidden', String(!raised));
        tab.textContent = raised ? 'Baja ↓' : 'Tira ↑';
        pocket.style.removeProperty('--lift');
    }

    pocket.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        skipClick = false;
        const travel = card.offsetHeight;
        const offset = new DOMMatrixReadOnly(getComputedStyle(card).transform).m42;
        drag = { id: event.pointerId, y: event.clientY, travel, start: 1 - offset / travel };
        pocket.setPointerCapture(event.pointerId);
    });

    pocket.addEventListener('pointermove', event => {
        if (event.pointerId !== drag?.id) return;
        const distance = drag.y - event.clientY;
        if (!skipClick && Math.abs(distance) < 5) return;
        skipClick = true;
        pocket.classList.add('dragging');
        drag.lift = Math.max(0, Math.min(1, drag.start + distance / drag.travel));
        pocket.style.setProperty('--lift', drag.lift);
    });

    function finishDrag(event) {
        if (event.pointerId !== drag?.id) return;
        pocket.classList.remove('dragging');
        if (drag.lift !== undefined && event.type === 'pointerup') {
            setRaised(drag.lift >= .5);
        } else {
            pocket.style.removeProperty('--lift');
        }
        drag = undefined;
    }

    pocket.addEventListener('pointerup', finishDrag);
    pocket.addEventListener('lostpointercapture', finishDrag);
    pocket.addEventListener('pointercancel', finishDrag);
    pocket.addEventListener('click', event => {
        if (!skipClick || event.detail === 0) setRaised(pocket.getAttribute('aria-expanded') !== 'true');
    });
    setRaised(false);
}

initPortraitPocket(document.querySelector('.portrait-pocket'));

const book = document.querySelector('.volume');
const backTab = book.querySelector('.back-tab');
const stage = book.querySelector('.story-stage');
const scenes = [...stage.querySelectorAll('.scene')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current;
let finishTurn;

function route(hash) {
    return document.getElementById(hash.slice(1))?.closest('.scene');
}

function showScene(next, hash, animate, focus) {
    finishTurn?.();
    if (hash === '#respuesta') invitation.open = true;
    const focusTarget = hash === '#respuesta'
        ? invitation.querySelector('#rsvp-thanks:not([hidden])') || invitation.querySelector('input')
        : next.querySelector('.cover-link, h1, .memory-card:enabled, .carrot-patch:enabled, .page-next');
    if (next === current) {
        if (focus && hash === '#respuesta') focusTarget.focus();
        return;
    }

    const previous = current;
    current = next;
    const priorScene = scenes[scenes.indexOf(next) - 1];
    backTab.hidden = !priorScene;
    if (priorScene) backTab.setAttribute('href', '#' + priorScene.id);
    document.body.dataset.scene = next.id;
    document.title = next.dataset.title + ' · Ishan y el último sobre rojo';
    next.hidden = false;
    next.inert = false;
    if (previous) previous.inert = true;

    function settle() {
        clearTimeout(timer);
        stage.removeEventListener('animationend', onTurnEnd);
        if (previous) {
            previous.hidden = true;
            previous.classList.remove('outgoing');
        }
        next.classList.remove('incoming');
        stage.classList.remove('forward', 'backward', 'opening-book', 'closing-book', 'merged-turn-to', 'merged-turn-from');
        finishTurn = undefined;
        if (focus) {
            focusTarget?.focus({preventScroll: true});
            if (hash === '#respuesta') focusTarget.scrollIntoView({block: 'nearest'});
            if (book.getBoundingClientRect().top < -40) book.scrollIntoView({block: 'start'});
        }
    }

    function onTurnEnd(event) {
        if (['leaf-out', 'leaf-back-out', 'mobile-out', 'mobile-in', 'unfold-book'].includes(event.animationName)) settle();
    }

    let timer;
    if (!previous || !animate || reducedMotion.matches) {
        settle();
        return;
    }

    previous.classList.add('outgoing');
    next.classList.add('incoming');
    const coverTurn = previous.id === 'index' || next.id === 'index';
    if (coverTurn) {
        const cover = stage.querySelector('.hardcover');
        const pageWidth = stage.clientWidth / (matchMedia('(min-width: 721px)').matches ? 2 : 1);
        stage.style.setProperty('--closed-x', cover.offsetWidth / pageWidth);
        stage.style.setProperty('--closed-y', cover.offsetHeight / stage.clientHeight);
        stage.classList.add(previous.id === 'index' ? 'opening-book' : 'closing-book');
    } else {
        stage.classList.add(scenes.indexOf(next) > scenes.indexOf(previous) ? 'forward' : 'backward');
    }
    if (previous?.id === 'rsvp') stage.classList.add('merged-turn-from');
    if (next.id === 'rsvp') stage.classList.add('merged-turn-to');
    stage.addEventListener('animationend', onTurnEnd);
    finishTurn = settle;
    timer = setTimeout(settle, coverTurn ? 1250 : 1000);
}

book.classList.add('reader-ready');
for (const scene of scenes) {
    scene.hidden = true;
    const heading = scene.querySelector('h1');
    if (heading) heading.tabIndex = -1;
}
showScene(route(location.hash) || scenes[0], location.hash, false, false);

book.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    let link = event.target.closest('a');
    const coverTap = link?.matches('.cover-link') && event.detail > 0;
    if (!link || coverTap) {
        if (coverTap) event.preventDefault();
        if (event.target.closest('.scene') !== current || finishTurn) return;
        if (event.target.closest('button, form, label, input, select, textarea, summary, [role="group"], #candles') || !window.getSelection().isCollapsed) return;

        const bounds = stage.getBoundingClientRect();
        const goBack = event.clientX < bounds.left + bounds.width / 2;
        if (goBack && backTab.hidden) return;
        link = goBack ? backTab : current.querySelector('.cover-link, .page-next');
    }
    if (!link?.matches('a[href^="#"]')) return;
    const next = route(link.hash);
    if (!next) return;
    event.preventDefault();
    if (next !== current || location.hash !== link.hash) {
        history.pushState(null, '', link.hash);
    }
    showScene(next, link.hash, true, true);
});
window.addEventListener('hashchange', () => {
    const next = route(location.hash) || scenes[0];
    showScene(next, location.hash, current.id === 'index' || next.id === 'index', true);
});
