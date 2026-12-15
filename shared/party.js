export function partyState(now, start, end) {
    if (now < start) return 'before';
    return now < end ? 'during' : 'after';
}

export function remainingTime(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    return {
        days: Math.floor(seconds / 86400),
        hours: Math.floor(seconds / 3600) % 24,
        minutes: Math.floor(seconds / 60) % 60,
        seconds: seconds % 60,
    };
}

const day = 86400000;

export function eventClock({start, end, dayStart}) {
    const midnight = Date.parse(dayStart);
    return {
        start: Date.parse(start),
        end: end ? Date.parse(end) : midnight + day,
        midnight,
    };
}

export function venueHour(now, midnight) {
    // Midnight has the venue's UTC offset, regardless of the visitor's time zone.
    const elapsed = ((now - midnight) % day + day) % day;
    return Math.floor(elapsed / 3600000);
}

export function countdownLabel(now, {start, midnight}) {
    if (now < midnight) {
        const days = Math.ceil((midnight - now) / day);
        return days === 1 ? '¡La fiesta es mañana!' : `¡Faltan ${days} días!`;
    }
    const {hours, minutes, seconds} = remainingTime(Math.ceil((start - now) / 1000) * 1000);
    if (hours) return `¡Hoy! En ${hours} h${minutes ? ` ${minutes} min` : ''}`;
    if (minutes) return `¡En ${minutes} min y ${seconds} s!`;
    return `¡En ${seconds} s!`;
}

export function guestName(search) {
    const raw = new URLSearchParams(search).get('para') || '';
    return Array.from(raw.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '')
        .trim().replace(/\s+/g, ' ')).slice(0, 40).join('');
}
