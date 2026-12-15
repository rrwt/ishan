import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {eventDetails} from './event.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const header = '<!-- Generated from events.json and templates by node scripts/render.mjs -->';

function escapeHtml(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function render(event, prefix) {
    const template = `themes/${event.theme}/template.html`;
    const data = {...event, themePath: `${prefix}/themes/${event.theme}`};
    const html = read(template).replace('{{metadata}}', read('themes/metadata.html').trimEnd());
    return html.replace(/{{(\w+)}}/g, (_, key) => {
        if (!Object.hasOwn(data, key) || data[key] == null) throw Error(`Unknown placeholder ${key} in ${template}`);
        return escapeHtml(data[key]);
    }).replace('<!doctype html>', '<!doctype html>\n' + header);
}

// The highest age is the latest birthday unless an earlier edition is pinned for a draft.
export function pages({events, current = Math.max(...Object.keys(events))}) {
    const files = new Map();
    if (!Object.hasOwn(events, current)) throw Error('current must select an existing event');
    for (const [key, event] of Object.entries(events)) {
        try {
            const data = eventDetails(key, event);
            files.set(data.folder + '/index.html', render(data, '..'));
            if (key === String(current)) files.set('index.html', render(data, '.'));
        } catch (error) {
            throw Error(`Event ${key}: ${error.message}`, {cause: error});
        }
    }
    return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes('--check');
    for (const [path, html] of pages(JSON.parse(read('events.json')))) {
        const file = new URL(path, root);
        let previous;
        try {
            previous = read(path);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
        if (previous === html) continue;
        if (check) {
            console.error(`${path} is out of date. Run node scripts/render.mjs`);
            process.exitCode = 1;
        } else {
            mkdirSync(new URL('.', file), {recursive: true});
            writeFileSync(file, html);
            console.log('Updated', path);
        }
    }
}
