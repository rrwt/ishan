import {$} from '../../shared/browser.js';

export const sky = $('.balloon-sky');
export const sign = $('.race-sign');
export const astronaut = $('#astronaut');
export const isBusy = () => astronaut.disabled || Boolean($('.sending, dialog[open]'));
export const soundFile = file => new URL('./sonidos/' + file, import.meta.url).href;

export function visitor(kind, label, parent = sky) {
    const button = document.createElement('button');
    button.className = 'sky-visitor ' + kind;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    parent.append(button);
    return button;
}
