"""python says.py TEXT.txt heard.txt talk.json OUT.json  -  gives every written word the time it was heard. TEXT: one line per spoken line, "|" starts a new bubble, "/" a new row."""
import sys, re, json, difflib
T, H, J, O = sys.argv[1:]; L = json.load(open(J))["lines"]; nm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
heard = [(nm(a), float(b)) for a, b in re.findall(r"(\S+)@([\d.]+)-", open(H, encoding="utf-8").read().split("pitch")[0])]; out = {}
for (f, pet, a, b), text in zip(L, open(T, encoding="utf-8").read().strip().split("\n")):
    G = [g.split() for g in text.split("|")]; words = [w for g in G for w in g if w != "/"]; h = [x for x in heard if a - .3 <= x[1] <= b + .1]; at = [None] * len(words)
    for i, j, n in difflib.SequenceMatcher(None, [nm(w) for w in words], [x[0] for x in h], False).get_matching_blocks():
        for k in range(n): at[i + k] = h[j + k][1]
    miss = [w for w, t in zip(words, at) if t is None]; known = [(-1, a)] + [(i, t) for i, t in enumerate(at) if t is not None] + [(len(words), b)]
    for i in range(len(words)):
        if at[i] is None: p = max(k for k in known if k[0] < i); q = min(k for k in known if k[0] > i); at[i] = p[1] + (q[1] - p[1]) * (i - p[0]) / (q[0] - p[0])
    at[0] = max(a, min(at[0], a + .15)); i = 0; S = out.setdefault(pet, []); groups = []
    for g in G:
        ws = []
        for w in g:
            if w == "/": ws[-1][0] += "|"
            else: ws.append([w, round(at[i], 2)]); i += 1
        groups.append(ws)
    for n, ws in enumerate(groups): S.append([round(ws[0][1] - .04, 2), round(groups[n + 1][0][1] - .04 if n + 1 < len(groups) else b + .12, 2), ws])
    print(f, pet, a, b, "guessed:", miss)
json.dump(out, open(O, "w"))
