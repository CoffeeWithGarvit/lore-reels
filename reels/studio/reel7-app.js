/* What the phone shows in reel 7: two tiny pages being written, and all the little good things piling up in the journal. */
(function (root) {
  const DURATION = 37.2; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'app.js', false); g.send(); (0, eval)(g.responseText + ';self.App = App');
  const P = (title, time, text) => ({ title, time, text }), toast = P('The toast was even', 'Today, 8:12 AM', 'Both sides. Same colour. No notes.');
  const OLD = [P('A very good spoon', 'Yesterday, 7:40 PM', 'Good weight. Good shape. Best day ever.'), P('Warm seat on the bus', 'Wed, 8:55 AM', 'Did not think about why. Just enjoyed it.'), P('Found the other sock', 'Tue, 9:20 PM', 'It was in the sleeve of a jumper all along.'), P('Someone said nice hat', 'Mon, 1:05 PM', 'It is a nice hat.'), P('Huge moon', 'Sun, 10:31 PM', 'Stood there with the bins for a bit.'), P('Soup', 'Sat, 1:15 PM', 'Soup.')];
  const base = { screen: 'home', kind: 'bright', hour: 9, date: 'Saturday, December 26' };
  root.REEL = App({ tone: ['#e0b552', '#f7e8b8', '#7d5a14'], sunny: 1, scenes: [
    { at: 0, screen: 'write', title: [[4.7, 6.0, 'The toast was even']], type: [[6.4, 8.2, 'Both sides. Same colour. No notes.']], label: [8.5, 'Joyful'] },
    { ...base, at: 10.2, slide: 1, pet: 'Solara · Cub', toGrow: 3, bar: .5, more: 1, scroll: [[0, 1000]], pages: [{ ...toast, new: 11.9 }, ...OLD] },
    { at: 14.2, slide: 1, screen: 'write', title: [[14.7, 15.8, 'A dog looked at me']], type: [[16.9, 18.7, 'A brown one. Excellent eyebrows.']], label: [18.8, 'Joyful'] },
    { ...base, at: 19.1, slide: 1, pet: 'Solara · Cub', toGrow: 2, bar: .64, more: 1, scroll: [[0, 1000], [20.45, 1815], [22.95, 2225], [24.0, 2630], [25.0, 3040], [26.1, 3200]], pages: [{ ...P('A dog looked at me', 'Today, 5:30 PM', 'A brown one. Excellent eyebrows.'), new: 19.5 }, toast, ...OLD] }] });
})(typeof self !== 'undefined' ? self : this);
