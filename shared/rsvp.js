// The original third invitation used one site-wide cookie. Only that edition
// should honor it while existing confirmations expire.
export function hasReply(edition, cookies = document.cookie) {
    const names = [`rsvp_sent_${edition}`];
    if (edition === '3rd') names.push('ishan_rsvp_sent');
    return cookies.split(';').some(item => names.includes(item.trim().split('=')[0]));
}

function rememberReply(edition) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `rsvp_sent_${edition}=1; Max-Age=2592000; Path=/; SameSite=Lax${secure}`;
}

export function guestTotal(adults, children, limit) {
    if (![adults, children].every(n => Number.isInteger(n) && n >= 0)) return 0;
    const total = adults + children;
    return total <= limit ? total : 0;
}

function setupHeadcounts(form) {
    const limit = Number(form.querySelector('.headcounts').dataset.limit);
    const {Adultos: adults, Niños: children, Personas: total} = form.elements;
    const label = form.querySelector('#total-guests');
    for (const field of [adults, children]) {
        for (let i = 0; i <= limit; i++) field.add(new Option(String(i), String(i)));
        field.onchange = update;
    }
    function update() {
        const count = guestTotal(Number(adults.value), Number(children.value), limit);
        total.value = String(count);
        children.setCustomValidity(count ? '' : `Elige de 1 a ${limit} personas.`);
        label.textContent = count ? `${count} de ${limit} personas` : `Hasta ${limit} personas en total`;
        for (const [field, other] of [[adults, children], [children, adults]]) {
            for (const option of field.options) {
                option.disabled = Number(option.value) + Number(other.value) > limit;
            }
        }
    }
    update();
    return update;
}

export function setupRsvp(form, onSuccess) {
    const endpoint = form.getAttribute('action');
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');
    const edition = form.dataset.event;
    const preview = new URLSearchParams(location.search).get('preview') === 'rsvp';
    const updateCounts = setupHeadcounts(form);
    const state = {closed: false, preview, confirmed: !preview && hasReply(edition), sending: false};
    button.disabled = state.confirmed || (!endpoint && !preview);
    if (preview) status.textContent = 'Vista previa. No se enviará tu respuesta.';
    else if (!endpoint) status.textContent = 'Las confirmaciones estarán disponibles pronto.';

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled || state.sending || state.confirmed || state.closed) return;
        updateCounts();
        form.elements.Nombre.value = form.elements.Nombre.value.trim();
        if (!form.reportValidity()) return;
        state.sending = true;
        button.disabled = true;
        status.textContent = 'Enviando…';
        try {
            if (!preview) {
                const response = await fetch(endpoint, {
                    method: 'POST', body: new FormData(form), headers: {Accept: 'application/json'},
                });
                if (!response.ok) throw Error('RSVP rejected');
            }
        } catch {
            status.textContent = 'No pudimos enviar tu respuesta. Intenta otra vez.';
            state.sending = false;
            button.disabled = false;
            return;
        }
        state.confirmed = true;
        if (!preview) rememberReply(edition);
        status.textContent = '¡Confirmado!';
        try {
            await onSuccess();
        } finally {
            state.sending = false;
        }
    });
    return state;
}
