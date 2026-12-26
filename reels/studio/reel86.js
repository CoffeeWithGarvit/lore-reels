/* nine o'clock, roughly. Made by direct.py: change the plan, not this file. */
(function (root) {
  const DURATION = 23.53; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'duo.js', false); g.send(); (0, eval)(g.responseText + ';self.Duo = Duo');
  root.REEL = Duo({ name: 'reel86', DURATION, title: ["nine o'clock,", "roughly"], tag: 'a journaling app where your pet grows', free: 13.22, end: 13.27, land: 13.77, lore: 13.92, play: 17.76,
    pills: [[0.4, 3.8, "10:02am"], [4.05, 6.01, "pick a time"], [6.26, 8.79, "after the dishes"], [9.04, 12.06, "one small nudge"], [12.31, 13.02, "just the one"]], cards: [],
    pets: [
      { id: 'cappi', seed: 0, face: 1, beat: 4.2, tint: '#fdf3e2', hops: [[-1, -1, 's', 240, 1664, 5.1, 0], [0.3, 0.64, 's', 240, 1664, 5.1, 73], [2.31, 2.61, 's', 240, 1664, 5.1, 38], [2.76, 3.1, 's', 240, 1664, 5.1, 70], [3.95, 4.29, 's', 240, 1664, 5.1, 70], [8.94, 9.27, 's', 240, 1664, 5.1, 66], [12.21, 12.55, 's', 240, 1664, 5.1, 69], [13.29, 13.95, 's', 424, 908, 4.7, 300], [20.05, 20.35, 's', 424, 908, 4.7, 38], [20.55, 20.87, 's', 424, 908, 4.7, 52]],
        mood: [[0, 'look'], [6.16, 'calm'], [8.19, 'look'], [8.9, 'proud'], [9.46, 'calm'], [11.41, 'curious'], [12.31, 'calm'], [14.56, 'proud'], [17.66, 'calm'], [19.75, 'curious'], [20.51, 'look']], bursts: [] },
      { id: 'pip', seed: 2, face: -1, beat: 8.4, tint: '#fffdf3', hops: [[-1, -1, 's', 840, 1664, 5.2, 0], [1.53, 1.89, 's', 840, 1664, 5.2, 87], [2.01, 2.53, 's', 840, 1664, 5.2, 236], [7.23, 7.59, 's', 840, 1664, 5.2, 87], [7.71, 8.19, 's', 840, 1664, 5.2, 201], [10.51, 10.98, 's', 840, 1664, 5.2, 189], [13.07, 13.43, 's', 840, 1664, 5.2, 87], [13.55, 14.21, 's', 656, 908, 4.7, 330], [19.06, 19.46, 's', 656, 908, 4.7, 125]],
        mood: [[0, 'curious'], [1.76, 'joyful'], [3.25, 'look'], [6.93, 'curious'], [10.01, 'look'], [10.47, 'curious'], [12.77, 'joyful'], [13.29, 'wave'], [18.46, 'look'], [19.02, 'curious'], [21.43, 'joyful']], bursts: [] }] });
})(typeof self !== 'undefined' ? self : this);
