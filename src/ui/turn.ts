/**
 * The game is always sideways. Where the browser cannot be told to stay that way (an iPhone, or a phone with its rotation locked),
 * index.html puts the class `turned` on the page and the style sheet turns the whole game by a quarter. These give places and sizes as the game sees them.
 */
const turned = () => document.documentElement.classList.contains('turned');
export const width = () => (turned() ? innerHeight : innerWidth);
export const height = () => (turned() ? innerWidth : innerHeight);
export const at = (e: { clientX: number; clientY: number }): [number, number] => (turned() ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);
