/* What the phone shows in reel 8: a page being spoken instead of typed, then the page in the journal. */
(function (root) {
  const DURATION = 33.0; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'app.js', false); g.send(); (0, eval)(g.responseText + ';self.App = App');
  const W = [[6.75, 8.3, 'So today the lift was broken, '], [8.4, 9.5, 'so I took the stairs, '], [9.6, 11.0, 'and on the stairs there was a pigeon, '], [11.1, 12.8, 'and the pigeon was going up. '], [12.95, 14.3, "It's writing all of this down. "], [14.35, 14.95, 'All of it? '], [15.0, 15.7, 'Banana.']];
  root.REEL = App({ scenes: [
    { at: 0, screen: 'write', title: [[.8, 2.2, 'Stairs, mostly']], type: [], dictate: { from: 5.5, to: 17.95, words: W }, label: [18.2, 'Tangled'] },
    { at: 19.75, slide: 1, screen: 'home', kind: 'tangled', hour: 15, date: 'Saturday, December 26', pet: 'River · Whelp', toGrow: 4, bar: .4, scroll: [[0, 1000]], pages: [{ title: 'Stairs, mostly', time: 'Today, 3:20 PM', text: W.map(w => w[2]).join(''), new: 20.2 }, { title: 'Too many tabs open', time: 'Yesterday, 11:10 PM', text: 'In the browser as well.' }, { title: 'Lost my keys twice', time: 'Thu, 8:40 AM', text: 'Different places. Same pocket.' }] }] });
})(typeof self !== 'undefined' ? self : this);
