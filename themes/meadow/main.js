import {setupDialogs} from '../../shared/dialogs.js';
import {setupGames} from '../../shared/games/menu.js';
import {setupParty} from './party.js';
import {setupLetter} from './letter.js';
import {setupSounds} from './sounds.js';
import {setupBalloons} from './balloons.js';
import {setupDinosaurs} from './dinosaurs.js';
import {setupVisitors} from './visitors.js';

const letter = setupLetter();
setupParty(letter);
setupGames();
setupSounds();
setupBalloons();
setupDinosaurs();
setupVisitors();
const initial = location.hash === '#juguetes' ? 'games' : location.hash.slice(1);
setupDialogs(() => !letter.sending, initial);
