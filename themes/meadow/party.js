import {$} from '../../shared/browser.js';
import {countdownLabel, eventClock, guestName, partyState, venueHour} from '../../shared/party.js';
import {setupCalendar} from '../../shared/calendar.js';

function setupSky() {
    const toggle = $('#daylight');
    let manual = false;
    function setNight(night) {
        document.documentElement.classList.toggle('night', night);
        toggle.setAttribute('aria-label', night ? 'Cambiar al día' : 'Cambiar a la noche');
        $('meta[name="theme-color"]').content = night ? '#14244d' : '#91cfee';
    }
    toggle.onclick = () => {
        manual = true;
        setNight(!document.documentElement.classList.contains('night'));
    };
    return hour => {
        if (!manual) setNight(hour < 7 || hour >= 19);
    };
}

function setArc(message) {
    const arc = $('.birthday-arc');
    const path = $('textPath', arc);
    path.textContent = message;
    arc.setAttribute('aria-label', message);
    // Fit the greeting on the curve even with a longer family name.
    document.fonts.ready.then(() => {
        const text = $('text', arc);
        text.setAttribute('font-size', '26');
        const width = text.getComputedTextLength();
        if (width > 305) text.setAttribute('font-size', String(26 * 305 / width));
    });
}

export function setupParty(letter) {
    const data = $('#invitation').dataset;
    const clock = eventClock(data);
    const updateSky = setupSky();
    const guest = guestName(location.search);
    const letters = Array.from(guest);
    const shortName = letters.length > 18 ? letters.slice(0, 17).join('') + '…' : guest;
    const message = $('#party-message');
    const calendar = $('#calendar');
    const name = $('#rsvp-form').elements.Nombre;
    if (guest && !name.value) name.value = guest;
    setupCalendar(calendar, {
        ...data, title: document.title,
        uid: data.event + '-' + data.start.slice(0, 10) + '@' + location.hostname,
        details: [$('#address p').textContent, $('#google-maps').href].filter(Boolean).join('\n'),
    });

    let previous;
    let timer;
    function update() {
        clearTimeout(timer);
        const now = Date.now();
        const state = partyState(now, clock.start, clock.end);
        updateSky(venueHour(now, clock.midnight));
        if (state !== previous) {
            previous = state;
            const after = state === 'after';
            const during = state === 'during';
            document.documentElement.dataset.party = state;
            letter.setOpen(state === 'before');
            $('#add-calendar').hidden = state !== 'before';
            if (calendar.open && state !== 'before') calendar.close();
            $('.letter-details time').hidden = after;
            $('#party-directions').hidden = !during;
            $('#map').hidden = state !== 'before';
            if (after) {
                setArc(shortName ? `¡Gracias por venir, ${shortName}!` : '¡Gracias por venir a mi fiesta!');
                message.textContent = '¡Me encantó celebrar contigo!';
            } else if (during) {
                setArc(shortName ? `¡Qué alegría verte, ${shortName}!` : '¡Qué alegría verte!');
                message.textContent = '¡Ya empezó la fiesta!';
            } else if (shortName) {
                const occasion = data.age === '1' ? 'mi primer cumpleaños' : `mis ${data.age} años`;
                setArc(`¡${shortName}, te invito a ${occasion}!`);
            }
        }
        if (state === 'before') {
            const label = countdownLabel(now, clock);
            if (message.textContent !== label) message.textContent = label;
        }
        const interval = state === 'before' && now >= clock.midnight ? 1000 : 60000;
        timer = setTimeout(update, interval - now % interval);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
    update();
}
