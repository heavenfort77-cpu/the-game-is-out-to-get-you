# walk frame change per direction for one model (same measure as assemble.py), after px_clean. usage: python3 probe_walk.py <who> <model>
import sys, numpy as np
sys.argv_ = sys.argv; import assemble as A
who, model = sys.argv_[1], sys.argv_[2]
ol = "#201810" if A.CONFIG["SIDE"].get(model, "hero") == "yours" else "#2b1620"
out = []
for d in A.DIRS:
    seq = [A.bridge(A.merge_orphans(A.load(who, t)[0], ol), ol) for t in [d] + [f"{d}_walk{w}" for w in A.WALK]]
    ch = []
    for i in range(1, 7):
        a0, a1 = seq[i], seq[i % 6 + 1]; u = (a0[:, :, 3] > 0) | (a1[:, :, 3] > 0)
        ch.append(((a0 != a1).any(2) & u).sum() / max(u.sum(), 1))
    out.append(f"{d} {max(ch):.3f}")
print(" ".join(out), "MAX", max(float(x.split()[1]) for x in out))
