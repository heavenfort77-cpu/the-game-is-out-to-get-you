# probe: from a V8 log, compiles (JS,10 = bytecode) and tier-ups (11 Sparkplug, 12 Maglev, 13 Turbofan) within W ms after each screen-entry marker
import sys, re, collections
W = float(sys.argv[2]) if len(sys.argv) > 2 else 80
L = open(sys.argv[1]).read().split('\n')
marks, ev = [], []
mid = {}
for l in L:
    if l.startswith('script-source,'):
        mk = re.search(r'sourceURL=MARK(\d+)', l)
        if mk and '<unknown>' in l.split(',')[2]: mid[l.split(',')[1]] = 'MARK' + mk.group(1)
for l in L:
    p = l.split(',')
    if p[0] == 'function' and len(p) > 6 and p[2] in mid and not any(x[0] == mid[p[2]] for x in marks):
        marks.append((mid[p[2]], int(p[-2]) / 1000)); continue
    if p[0] == 'function' and p[1] == 'first-execution' and re.match(r'__K\d+$', p[-1]):
        marks.append((p[-1], int(p[-2]) / 1000)); continue
    if p[0] == 'code-creation' and p[1] == 'JS':
        t = int(p[3]) / 1000; name = p[6].split(' ')[0] or '(anon)'
        mk = re.search(r'MARK(\d+)', l)
        if mk:
            if not any(x[0] == 'MARK' + mk.group(1) for x in marks): marks.append(('MARK' + mk.group(1), t))
            continue
        if re.match(r'__K\d+$', name): continue
        ev.append((int(p[2]), t, name, int(p[5])))
TIER = {10: 'bytecode', 11: 'sparkplug', 12: 'maglev', 13: 'turbofan'}
for nm, a in marks:
    inn = [e for e in ev if a <= e[1] < a + W]
    c = collections.Counter(TIER.get(e[0], e[0]) for e in inn)
    print('%s at %.1f ms: %s' % (nm, a, dict(c)))
    for tier in (10, 11, 12, 13):
        names = [e[2] + '(' + str(e[3]) + 'B)' for e in inn if e[0] == tier]
        if names: print('   %s: %s' % (TIER[tier], ' '.join(names[:45])))
