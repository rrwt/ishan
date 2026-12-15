import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {eventDetails} from '../scripts/event.mjs';
import {pages} from '../scripts/render.mjs';
import {calendarLinks} from '../shared/calendar.js';
import {hasReply, guestTotal} from '../shared/rsvp.js';
import {nextHead} from '../shared/games/snake.js';
import {bestMove, winner} from '../shared/games/gato.js';
import {partyState, remainingTime, countdownLabel, eventClock, venueHour, guestName} from '../shared/party.js';

const root = new URL('../', import.meta.url);
const config = JSON.parse(readFileSync(new URL('events.json', root), 'utf8'));
const example = {
    theme: 'meadow', name: 'Luna', greeting: 'Querida', date: '2028-01-02', time: '13:05',
    utcOffset: '-06:00', address: ['Calle A & B 10', 'México'], parking: 'Puerta <B>',
    maxGuests: 6, shareImage: 'https://example.org/cover.png',
};

test('generated pages match the event file and local resources exist', () => {
    for (const [path, html] of pages(config)) {
        const file = new URL(path, root);
        assert.equal(readFileSync(file, 'utf8'), html, `Regenerate ${path} with node scripts/render.mjs`);
        assert.doesNotMatch(html, /{{\w+}}/);
        for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
            if (link.startsWith('#') || link.startsWith('https://')) continue;
            const resource = new URL(link, file);
            assert.ok(existsSync(resource), resource.pathname);
        }
    }
});

test('a new edition updates the card, directions, RSVP, and sharing metadata without changing archives', () => {
    const events = {3: config.events[3], 4: example};
    const draft = pages({current: 3, events});
    const live = pages({events});
    assert.match(draft.get('index.html'), /data-event="3rd"/);
    assert.equal(live.get('3rd/index.html'), draft.get('3rd/index.html'));
    const page = live.get('4th/index.html');
    assert.equal(live.get('index.html'), page.replaceAll('../themes/', './themes/'));
    for (const html of [page, live.get('index.html')]) {
        assert.match(html, /Luna cumple cuatro/);
        assert.ok(html.includes(example.shareImage));
        assert.doesNotMatch(html, /Ishan|3rd|2027|formspree/);
    }
    assert.match(page, /2028-01-02T13:05:00-06:00/);
    assert.match(page, /Domingo 2 de enero de 2028/);
    assert.match(page, /a las 1:05 p\. m\./);
    assert.match(page, /cumpleaños #4/);
    assert.match(page, /class="seal">4/);
    assert.match(page, /Querida <span class="honoree">Luna/);
    assert.match(page, /data-event="4th" action=""/);
    assert.match(page, /data-limit="6"/);
    assert.match(page, /name="Adultos"/);
    assert.match(page, /name="Niños"/);
    assert.match(page, /Calle A &amp; B 10/);
    assert.match(page, /Puerta &lt;B&gt;/);
    const maps = new URL(eventDetails(4, example).mapsUrl);
    assert.equal(maps.searchParams.get('destination'), example.address.join(', '));
});

test('the site root serves either theme directly under /ishan/ with working asset paths', () => {
    for (const [age, event] of [[2, config.events[2]], [10, example]]) {
        const events = {2: config.events[2], [age]: event};
        if (age === 10) events[9] = {...example, name: 'Earlier'};
        const html = pages({events}).get('index.html');
        assert.doesNotMatch(html, /http-equiv="refresh"|location\.(replace|assign)/i);
        assert.ok(html.includes(`<script type="module" src="./themes/${event.theme}/main.js">`));
        assert.ok(html.includes('<main'));
        if (age === 10) assert.match(html, /data-event="10th"/);
        for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
            if (link.startsWith('#') || link.startsWith('https://')) continue;
            const resource = new URL(link, 'https://example.org/ishan/');
            assert.ok(resource.pathname.startsWith('/ishan/themes/' + event.theme + '/'), link);
        }
    }
});

test('event formatting uses local wall time, handles leap days, and supports custom map links', () => {
    const event = eventDetails(11, {
        ...example, date: '2028-02-29', time: '00:05', endTime: '12:00', utcOffset: '+05:30',
        mapsUrl: 'https://maps.example.org/pin',
    });
    assert.equal(event.folder, '11th');
    assert.equal(event.dateLabel, 'Martes 29 de febrero de 2028');
    assert.equal(event.timeLabel, 'de 12:05 a. m. a 12:00 p. m.');
    assert.equal(event.mapsUrl, 'https://maps.example.org/pin');
    assert.equal(event.start, '2028-02-29T00:05:00+05:30');
});

test('invalid settings fail before publishing', () => {
    assert.throws(() => pages({current: 4, events: {3: example}}), /current/);
    for (const input of [
        {date: '2027-02-29'}, {time: '24:00'}, {endTime: '10:00'}, {utcOffset: '06:00'},
        {theme: 'other'}, {maxGuests: 0}, {address: []}, {name: ' '},
        {mapsUrl: 'javascript:alert(1)'}, {rsvpEndpoint: 'http://example.org/form'},
    ]) {
        assert.throws(() => pages({current: 4, events: {4: {...example, ...input}}}), /Event 4/);
    }
});

test('RSVP confirmations are isolated by edition and respect the original cookie', () => {
    assert.ok(hasReply('3rd', 'other=x; ishan_rsvp_sent=1'));
    assert.ok(hasReply('4th', 'rsvp_sent_4th=1'));
    assert.equal(hasReply('4th', 'ishan_rsvp_sent=1; rsvp_sent_3rd=1'), false);
    assert.equal(hasReply('3rd', 'rsvp_sent_3rd_copy=1'), false);
});

test('the vehicle invitation changes state at the exact scheduled instants', () => {
    const event = eventDetails(2, config.events[2]);
    const start = Date.parse(event.start);
    const end = Date.parse(event.end);
    assert.equal(partyState(start - 1, start, end), 'before');
    assert.equal(partyState(start, start, end), 'during');
    assert.equal(partyState(end, start, end), 'after');
    assert.deepEqual(remainingTime(93784000), {days: 1, hours: 2, minutes: 3, seconds: 4});
});

test('Gato chooses a win or a block without modifying the live board', () => {
    const board = ['X', 'X', '', 'O', 'O', '', '', '', ''];
    const snapshot = [...board];
    assert.equal(bestMove(board, 'O').index, 5);
    assert.deepEqual(board, snapshot);
    board[3] = '';
    assert.equal(bestMove(board, 'O').index, 2);
    assert.equal(winner(['X','O','X','X','O','O','O','X','X']), 'draw');
});

test('Snake rejects walls and body collisions but can move into a vacated tail cell', () => {
    assert.equal(nextHead([15, 14, 13], 'right'), null);
    assert.equal(nextHead([16, 17, 18], 'left'), null);
    assert.equal(nextHead([1, 17, 33], 'up'), null);
    assert.equal(nextHead([17, 18, 34, 33, 32], 'down'), null);
    assert.equal(nextHead([17, 18, 34, 33], 'down'), 33);
});

test('calendar links keep local times, accented text, and the complete address', () => {
    const event = eventDetails(4, {...example, time: '12:00', endTime: '17:00', venue: 'Jardín'});
    const details = 'Árbol, pasto; flores\n' + '🌳'.repeat(60);
    const {google, ics} = calendarLinks({...event, details, uid: '4th@test'}, 0);
    const params = new URL(google).searchParams;
    assert.equal(params.get('dates'), '20280102T180000Z/20280102T230000Z');
    assert.equal(params.get('location'), 'Jardín, Calle A & B 10, México');
    assert.equal(params.get('text'), 'Luna cumple cuatro');
    assert.equal(params.get('details'), details);
    assert.match(ics, /DTSTART:20280102T180000Z\r\nDTEND:20280102T230000Z/);
    assert.ok(ics.includes('LOCATION:Jardín\\, Calle A & B 10\\, México'));
    assert.ok(ics.replaceAll('\r\n ', '').includes('Árbol\\, pasto\\; flores\\n' + '🌳'.repeat(60)));
    assert.ok(ics.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});

test('the countdown and day/night clock follow the venue, including midnight', () => {
    const clock = eventClock(eventDetails(4, {...example, time: '12:00', endTime: '17:00'}));
    assert.equal(venueHour(Date.parse('2028-01-01T01:00:00Z'), clock.midnight), 19);
    assert.equal(venueHour(Date.parse('2028-01-02T13:00:00Z'), clock.midnight), 7);
    assert.equal(countdownLabel(clock.midnight - 86400001, clock), '¡Faltan 2 días!');
    assert.equal(countdownLabel(clock.midnight - 1, clock), '¡La fiesta es mañana!');
    assert.equal(countdownLabel(clock.midnight, clock), '¡Hoy! En 12 h');
    assert.equal(countdownLabel(clock.start - 500, clock), '¡En 1 s!');
    assert.equal(countdownLabel(clock.start - 12000, clock), '¡En 12 s!');
    assert.equal(partyState(clock.end, clock.start, clock.end), 'after');
    const open = eventClock(eventDetails(4, example));
    assert.equal(open.end, open.midnight + 86400000);
});

test('personalized links normalize a guest name without changing the invitation data', () => {
    assert.equal(guestName('?para=+Mar%C3%ADa++y+Jos%C3%A9+'), 'María y José');
    assert.equal(guestName('?para=\u202e'), '');
    assert.equal(guestName('?para=' + 'a'.repeat(90)).length, 40);
    assert.equal(guestName(''), '');
});

test('RSVP keeps one combined limit for adults and children', () => {
    assert.equal(guestTotal(2, 2, 4), 4);
    assert.equal(guestTotal(0, 1, 4), 1);
    assert.equal(guestTotal(3, 0, 4), 3);
    for (const counts of [[0, 0], [3, 2], [-1, 2], [1.5, 1]]) {
        assert.equal(guestTotal(...counts, 4), 0);
    }
});
