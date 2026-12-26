/* What the phone shows in reel 3: a stranger at the lock, the other PIN and its empty journal, then your real pages, a new one with a title, and Solara growing. */
(function (root) {
  const DURATION = 40.2; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'app.js', false); g.send(); (0, eval)(g.responseText + ';self.App = App');
  const TEXT = 'The bus driver waved at me. Like, a proper wave. I waved back with my whole arm.', DAY = { date: 'Tuesday, 12 January', hour: 15.5 };
  const PAGES = [{ title: 'Pancakes for dinner', time: 'Yesterday · 8:52 PM', text: 'Nobody stopped us. We had three each and then one more to share.' }, { title: 'The dog in the red coat', time: 'Jan 10, 2027 · 6:20 PM', text: 'Saw him again by the bakery. He looked busy.' }, { title: 'Sun on the kitchen floor', time: 'Jan 9, 2027 · 9:05 AM', text: 'Stood in it for ten minutes.' }];
  const HOME = { screen: 'home', kind: 'bright', ...DAY, pet: 'Solara · Kit', toGrow: 1, bar: .75 };
  root.REEL = App({ tone: ['#e0b552', '#f7e8b8', '#7d5a14'], sunny: 1, scenes: [
    { at: 0, screen: 'pin', tries: [{ d: '1234', at: [.8, 1.15, 1.5, 1.85] }, { d: '0000', at: [4.3, 4.6, 4.9, 5.2] }] },
    { at: 5.62, screen: 'pin', ask: 'Unlock your journal', tries: [{ d: '2580', at: [7.0, 7.3, 7.6, 7.9] }], finger: [8.95, 10.9, 9.65] },
    { at: 11.2, screen: 'pin', tries: [{ d: '4826', at: [15.0, 15.4, 15.8, 16.2], ok: 1 }] },
    { at: 16.42, slide: 1, screen: 'empty', ...DAY },
    { at: 19.98, screen: 'pin', tries: [{ d: '3719', at: [20.1, 20.27, 20.44, 20.61], ok: 1 }] },
    { at: 20.78, slide: 1, ...HOME, pages: PAGES, scroll: [[0, 0], [21.1, 560]] },
    { at: 22.84, screen: 'write', type: [[23.0, 24.7, TEXT]], title: [[24.85, 25.55, 'A proper wave']], label: [23.9, 'Bright'] },
    { at: 25.86, ...HOME, pages: [{ title: 'A proper wave', time: 'Today · 3:31 PM', text: TEXT, new: 26.0 }, ...PAGES], grown: { at: 26.62, pet: 'Solara · Cub', toGrow: 8, bar: .06 } }] });
})(typeof self !== 'undefined' ? self : this);
