import {$, reduced} from '../../shared/browser.js';
import {setupRsvp} from '../../shared/rsvp.js';

export function setupLetter() {
    const invite = $('#invitation');
    const card = $('.card');
    const front = $('.front');
    const back = $('.back');
    const shell = $('.envelope');
    const form = $('#rsvp-form');

    const rsvp = setupRsvp(form, async () => {
        try {
            await mailReply();
        } finally {
            displayLetter(false);
            front.querySelector('h1').focus({preventScroll: true});
        }
    });

    function displayLetter(reply) {
        front.hidden = reply;
        back.hidden = !reply;
        back.inert = !reply;
        $('#open-rsvp').hidden = rsvp.confirmed || rsvp.closed;
    }
    async function turnPage(reply) {
        if (rsvp.sending || card.inert || (reply && rsvp.closed) || rsvp.confirmed || front.hidden === reply) return;
        if (!reduced.matches) {
            card.inert = true;
            front.hidden = back.hidden = false;
            card.classList.add('turning');
            const faces = [front, back];
            const heights = faces.map(face => face.offsetHeight);
            const edgeHeight = Math.min(...heights);
            const timing = {
                duration: 2200, easing: 'ease-in-out', fill: 'both',
                direction: reply ? 'normal' : 'reverse',
            };
            // The two sides stay 180 degrees apart throughout the turn.
            const turns = faces.map((face, index) => {
                const angle = index * 180;
                return face.animate([
                    {transform: `rotateY(${angle}deg)`, filter: 'brightness(1)'},
                    {transform: `rotateY(${angle - 90}deg) scaleY(${edgeHeight / heights[index]})`, filter: 'brightness(.78)'},
                    {transform: `rotateY(${angle - 180}deg)`, filter: 'brightness(1)'},
                ], timing);
            });
            turns.push(card.animate({height: heights.map(height => height + 'px')}, timing));
            turns.push($('.card-tabs').animate([
                {opacity: 1}, {opacity: 0, offset: .12}, {opacity: 0, offset: .88}, {opacity: 1},
            ], timing));
            await Promise.allSettled(turns.map(turn => turn.finished));
            turns.forEach(turn => turn.cancel());
            card.classList.remove('turning');
            card.inert = false;
        }
        if (rsvp.closed) return displayLetter(false);
        displayLetter(reply);
        $(reply ? '#letter-addressee' : '#open-rsvp').focus({preventScroll:true});
    }
    displayLetter(['#rsvp', '#respuesta'].includes(location.hash) && !rsvp.confirmed);
    $('#flip-back').onclick = () => turnPage(false);
    $('#open-rsvp').onclick = () => turnPage(true);

    function trailToMoon(delivery) {
        let last = 0;
        function sparkle(now) {
            const progress = delivery.effect.getComputedTiming().progress;
            if (progress == null || progress >= 1) return;
            if (progress > .81 && now - last > 58) {
                last = now;
                const box = card.getBoundingClientRect();
                const star = document.createElement('i');
                star.className = 'stardust';
                star.style.width = 9 + Math.random() * 13 + 'px';
                star.style.left = box.left + box.width / 2 + Math.random() * 32 - 22 + 'px';
                star.style.top = box.top + box.height / 2 + Math.random() * 18 + 'px';
                star.onanimationend = () => star.remove();
                document.body.append(star);
            }
            requestAnimationFrame(sparkle);
        }
        requestAnimationFrame(sparkle);
    }
    async function mailReply() {
        if (reduced.matches) return;
        // Fit the open envelope and the lifted reply together, even on short screens.
        const available = $('.pin').clientHeight / card.offsetHeight;
        card.style.setProperty('--open-scale', Math.min(.74, available * .44));
        card.style.setProperty('--closed-scale', Math.min(.86, available * .76));
        const moon = $('#daylight').getBoundingClientRect();
        const box = card.getBoundingClientRect();
        card.style.setProperty('--moon-x', moon.left + moon.width / 2 - box.left - box.width / 2 + 'px');
        card.style.setProperty('--moon-y', moon.top + moon.height / 2 - box.top - box.height / 2 + 'px');
        card.inert = true;
        shell.hidden = false;
        invite.classList.add('sending');
        try {
            const animations = card.getAnimations({subtree:true});
            const delivery = animations.find(animation => animation.animationName === 'deliver');
            if (delivery) trailToMoon(delivery);
            await Promise.allSettled(animations.map(animation => animation.finished));
        } finally {
            invite.classList.remove('sending');
            shell.hidden = true;
            card.inert = false;
        }
    }

    return {
        get sending() { return rsvp.sending; },
        setOpen(open) {
            rsvp.closed = !open && !rsvp.preview;
            if (!rsvp.sending) displayLetter(!rsvp.closed && front.hidden);
        },
    };
}
