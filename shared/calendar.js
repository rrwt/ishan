function utc(timestamp) {
    return new Date(timestamp).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeText(value) {
    return value.replace(/([\\;,])/g, '\\$1').replace(/\r\n?|\n/g, '\\n');
}

// Calendar content lines may span at most 75 UTF-8 bytes including the leading space.
function fold(line) {
    let result = '';
    let length = 0;
    const encoder = new TextEncoder();
    for (const char of line) {
        const bytes = encoder.encode(char).length;
        if (length + bytes > 75) {
            result += '\r\n ';
            length = 1;
        }
        result += char;
        length += bytes;
    }
    return result;
}

export function calendarLinks({title, start, end, location, details, uid}, now = Date.now()) {
    const from = utc(start);
    const to = end ? utc(end) : from;
    const params = new URLSearchParams({
        action: 'TEMPLATE', text: title, dates: from + '/' + to, location, details,
    });
    const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitaciones//Cumpleaños//ES',
        'BEGIN:VEVENT', 'UID:' + escapeText(uid), 'DTSTAMP:' + utc(now), 'DTSTART:' + from,
        ...(end ? ['DTEND:' + to] : []),
        'SUMMARY:' + escapeText(title), 'LOCATION:' + escapeText(location),
        'DESCRIPTION:' + escapeText(details), 'END:VEVENT', 'END:VCALENDAR',
    ];
    return {
        google: 'https://calendar.google.com/calendar/render?' + params,
        ics: lines.map(fold).join('\r\n') + '\r\n',
    };
}

export function setupCalendar(dialog, event) {
    const {google, ics} = calendarLinks(event);
    dialog.querySelector('[data-google]').href = google;
    dialog.querySelector('[download]').href = URL.createObjectURL(new Blob([ics], {type: 'text/calendar;charset=utf-8'}));
}
