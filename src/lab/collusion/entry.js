// The page's one script: the site's own fonts, bundled with it, then the piece itself.
import '@fontsource-variable/archivo';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import { mountCollusion } from './collusion.js';

mountCollusion(document.querySelector('[data-collusion]'));
