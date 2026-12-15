const numbers = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const ordinals = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];

function folder(age) {
    const suffix = [11, 12, 13].includes(age) ? 'th' : (['th', 'st', 'nd', 'rd'][age % 10] || 'th');
    return age + suffix;
}

function requireText(value, field) {
    if (typeof value !== 'string' || !value.trim()) throw Error(`Missing ${field}`);
    return value.trim();
}

function https(value, field) {
    const url = new URL(requireText(value, field));
    if (url.protocol !== 'https:') throw Error(`${field} must use HTTPS`);
    return url.href;
}

// Format the venue's wall clock without converting it to the machine's time zone.
function localDateTime(date, time) {
    const local = `${date}T${time}`;
    const instant = new Date(local + ':00Z');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local) || !Number.isFinite(+instant)
        || instant.toISOString().slice(0, 16) !== local) {
        throw Error(`Invalid date or time: ${local}`);
    }
    return instant;
}

function clock(date) {
    const hour = date.getUTCHours();
    return `${hour % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, '0')} ${hour < 12 ? 'a' : 'p'}. m.`;
}

export function eventDetails(key, event) {
    if (!/^[1-9]\d?$/.test(key)) throw Error('Use the birthday age (1–99) as the event key');
    const age = Number(key);
    const {theme, date, time, endTime, utcOffset, maxGuests = 4} = event;
    if (!['meadow', 'vehicles'].includes(theme)) throw Error('Unknown theme');
    const name = requireText(event.name, 'name');
    const start = localDateTime(date, time);
    if (!/^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(utcOffset)) throw Error('Invalid utcOffset');
    const end = endTime ? localDateTime(date, endTime) : null;
    if (end && end <= start) throw Error('endTime must follow time on the same day');
    const day = start.toLocaleDateString('es-MX', {dateStyle: 'full', timeZone: 'UTC'}).replace(',', '');
    const dateLabel = day[0].toUpperCase() + day.slice(1);
    const timeLabel = end ? `de ${clock(start)} a ${clock(end)}` : `a las ${clock(start)}`;
    const ageText = numbers[age] || String(age);
    const ordinal = ordinals[age] || age + '.º';
    const title = `${name} cumple ${ageText}`;
    if (!Array.isArray(event.address) || !event.address.length) throw Error('Missing address lines');
    const address = event.address.map(line => requireText(line, 'address line'));
    const mapsUrl = event.mapsUrl ? https(event.mapsUrl, 'mapsUrl')
        : 'https://www.google.com/maps/dir/?' + new URLSearchParams({api: '1', destination: address.join(', ')});
    const details = {
        theme, folder: folder(age), name, age, ageText, ordinal, title,
        description: `¡Te invito a mi cumpleaños! ${dateLabel} ${timeLabel}`,
        dateLabel, timeLabel, start: `${date}T${time}:00${utcOffset}`,
        end: end ? `${date}T${endTime}:00${utcOffset}` : '',
        dayStart: `${date}T00:00:00${utcOffset}`,
        location: [event.venue, ...address].filter(Boolean).join(', '),
        venue: event.venue || address[0],
        address: (event.venue ? address : address.slice(1)).join('\n'),
        parking: event.parking || '', mapsUrl,
        shareImage: https(event.shareImage, 'shareImage'),
        icon: theme === 'meadow' ? 'arte/coche.svg' : 'favicon.svg',
    };
    if (theme === 'vehicles') {
        if (!end) throw Error('vehicles requires endTime');
        const birthday = requireText(event.birthday, 'birthday');
        if (birthday.length !== 16) throw Error('Expected birthday as YYYY-MM-DDTHH:mm');
        localDateTime(...birthday.split('T'));
        if (!/^\d{7,15}$/.test(event.whatsapp)) throw Error('Invalid WhatsApp phone number');
        return {
            ...details, birthday: birthday + ':00' + utcOffset,
            nameUpper: name.toUpperCase(), whatsapp: event.whatsapp,
            ageLabel: age === 1 ? 'UN año' : ageText.toUpperCase() + ' años',
            years: age === 1 ? 'AÑO' : 'AÑOS',
        };
    }
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 99) throw Error('Invalid maxGuests');
    const endpoint = event.rsvpEndpoint ? https(event.rsvpEndpoint, 'rsvpEndpoint') : '';
    return {
        ...details, endpoint, maxGuests, greeting: event.greeting || 'Querido',
        signSize: age < 10 ? 32 : 23, signBaseline: age < 10 ? 71 : 68,
    };
}
