/* "someone picked up your phone": Solara says hi to them, Pebble does the security. */
(function (root) {
  const DURATION = 40.2; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'duo.js', false); g.send(); (0, eval)(g.responseText + ';self.Duo = Duo');
  root.REEL = Duo({ name: 'reel3', DURATION, title: ['someone picked', 'up your phone'], tag: 'a journaling app where your pet grows', free: 30.5, end: 30.55, land: 31.0, lore: 31.2, play: 34.6,
    pills: [[.4, 5.5, '3:12pm · hi, somebody'], [5.9, 13.0, '3:13pm · nice try'], [13.3, 19.8, 'the other PIN · in Lore Sanctuary'], [20.2, 22.7, '3:30pm · you again!'], [23.0, 30.3, '3:31pm · one more page']], cards: [],
    pets: [
      { id: 'solara', seed: 0, face: 1, beat: 8.2, tint: '#fff8e2', stages: [[0, 2], [26.62, 3]], grow: [26.62],
        hops: [[-1, -1, 's', 170, 1664, 5.4, 0], [.4, .75, 's', 170, 1664, 5.4, 110], [1.95, 2.35, 's', 170, 1664, 5.4, 190], [5.5, 5.95, 's', 170, 1664, 5.4, 250], [6.65, 6.9, 's', 170, 1664, 5.4, 70], [8.9, 9.15, 's', 170, 1664, 5.4, 60], [14.65, 15.0, 's', 190, 1664, 5.4, 130], [17.95, 18.5, 's', 170, 1664, 5.4, 280], [19.95, 20.55, 'p', 330, 770, 5.0, 330], [22.7, 23.3, 's', 330, 1664, 5.4, 330], [25.65, 26.25, 'p', 350, 966, 5.2, 330], [27.1, 27.55, 'p', 350, 966, 4.9, 240], [27.75, 28.1, 'p', 350, 966, 4.9, 110], [30.4, 31.0, 's', 424, 908, 4.7, 300], [34.4, 34.75, 's', 424, 908, 4.7, 90]],
        mood: [[0, 'curious'], [.6, 'excited'], [2.0, 'wave'], [3.4, 'curious'], [5.55, 'shy'], [7.3, 'look'], [9.0, 'curious'], [11.0, 'look'], [14.7, 'curious'], [16.4, 'look'], [18.0, 'excited'], [19.6, 'joyful'], [20.6, 'look'], [22.8, 'look'], [24.7, 'joyful'], [26.5, 'excited'], [27.7, 'love'], [28.9, 'joyful'], [30.6, 'wave'], [31.8, 'look'], [33.2, 'joyful'], [34.4, 'excited'], [35.5, 'look'], [36.4, 'love'], [38.6, 'joyful']],
        bursts: [[26.62, 18, ['star', 'heart'], 270]] },
      { id: 'pebble', seed: 2, face: -1, beat: 5.2, tint: '#eef6ff',
        hops: [[-1, -1, 's', 1250, 1664, 5.1, 0], [2.6, 3.1, 's', 910, 1664, 5.1, 180], [4.5, 4.75, 's', 910, 1664, 5.1, 40], [9.95, 10.25, 's', 910, 1664, 5.1, 80], [12.0, 12.25, 's', 890, 1664, 5.1, 50], [16.35, 16.65, 's', 910, 1664, 5.1, 80], [20.0, 20.6, 'p', 750, 770, 4.8, 330], [22.75, 23.35, 's', 800, 1664, 5.1, 330], [25.75, 26.35, 'p', 760, 966, 4.8, 330], [26.7, 27.0, 'p', 830, 966, 4.8, 50], [30.35, 31.1, 's', 656, 908, 4.7, 300], [35.4, 35.7, 's', 656, 908, 4.7, 60], [38.8, 39.05, 's', 656, 908, 4.7, 50]],
        mood: [[0, 'look'], [3.0, 'look'], [5.6, 'calm'], [7.2, 'look'], [10.0, 'proud'], [11.0, 'look'], [14.8, 'calm'], [16.4, 'look'], [18.2, 'proud'], [20.1, 'shy'], [21.0, 'look'], [22.9, 'look'], [24.8, 'calm'], [26.6, 'curious'], [28.7, 'look'], [30.7, 'look'], [32.6, 'calm'], [35.4, 'proud'], [37.2, 'shy'], [38.8, 'proud']], bursts: [] }] });
})(typeof self !== 'undefined' ? self : this);
