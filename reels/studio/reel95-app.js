/* What the phone shows in reel95. Made by direct.py: change the plan, not this file. */
(function (root) {
  const DURATION = 25.8; if (typeof module !== 'undefined' && module.exports) { module.exports = { DURATION }; return; }
  const g = new XMLHttpRequest(); g.open('GET', 'app.js', false); g.send(); (0, eval)(g.responseText + ';self.App = App');
  root.REEL = App({"scenes": [{"at": 0, "screen": "write", "title": [], "type": [], "tpl": {"open": 2.5, "tap": 8.39, "names": [["Morning pages", "How I woke up", 1], ["Dream log", "Last night's dream"], ["Win of the day", "One good thing"]]}}, {"at": 8.49, "screen": "write", "title": [[12.12, 13.5, "Hard day"]], "type": [], "tpl": {"open": -5, "tap": 12.02, "names": [["Hard day", "Getting through it", 1], ["Worry dump", "Untangling"], ["Gratitude", "Three good things"]]}, "below": [12.02, "\n# What made it hard\n\n# What helped, even a little\n\n# One kind thing for tonight"], "slide": 1}]});
})(typeof self !== 'undefined' ? self : this);
