#!/usr/bin/env python3
# fix2b (owner 2026-12-14 F1 "Both"): the trade said out loud. Gate WHY line and the Hero's h2 name both halves; the Hero's jab (text + new
# line hero_h4) on the first death in a chamber with most of the budget spent. Usage: python3 fix2b_patch.py <index.html>
import sys
p = sys.argv[1]; s = open(p).read()
def rep(old, new):
    global s
    assert s.count(old) == 1, (old[:70], s.count(old)); s = s.replace(old, new)
rep("  gWhy: 'Every point of Cruelty you spent is in your slash now.',",
    "  // fix2b (owner F1 \"Both\" 2026-12-14): the trade said out loud, both halves (was: '...is in your slash now.')\n"
    "  gWhy: 'Every point of Cruelty you spent is in your slash now. And in every trap on the way up.',\n"
    "  // fix2b: the Hero's jab on the death card, the first death in a chamber with CRUEL_JAB of the budget spent (his line hero_h4)\n"
    "  cruelJab: '\"All that Cruelty, Your Darkness. Every point stood between you and the throne.\"',")
rep("  WEAK_BLADE_CRUELTY: 30,",
    "  WEAK_BLADE_CRUELTY: 30,\n"
    "  // fix2b (owner F1 \"Both\" 2026-12-14): the Hero's jab shows on the first death in a chamber once she spent this share of her budget\n"
    "  CRUEL_JAB: 0.75,")
rep("  FEATURES: { gateSkip: true,", "  FEATURES: { cruelJab: true, gateSkip: true,")
rep("'hero_h1', 'hero_h2', 'hero_h3', 'kay_again'],", "'hero_h1', 'hero_h2', 'hero_h3', 'kay_again', 'hero_h4'],")
rep("const VO_Q = 4, VO_H1 = 20, VO_H2 = 21, VO_H3 = 22, VO_AGAIN = 23,", "const VO_Q = 4, VO_H1 = 20, VO_H2 = 21, VO_H3 = 22, VO_AGAIN = 23, VO_H4 = 24,")
# the jab line on the death card (chamber deaths only), once per page
rep("    G.cardNext = 'restart'; G.choiceKind = '';\n",
    "    // fix2b cruelJab: his jab under the cause, the first chamber death with most of the budget spent\n"
    "    G.cruelJab = false;\n"
    "    if (cfg.FEATURES.cruelJab && cfg.FEATURES.deathCard && !G.jabN && (kd === 'plain' || kd === 'remix') && G.budget > 0 && G.cruelty >= cfg.CRUEL_JAB * G.budget) {\n"
    "      const at = G.cardLines.indexOf('', 2); G.cardLines.splice(at < 0 ? G.cardLines.length : at, 0, '', text.cruelJab); G.cruelJab = true; G.jabN = 1;\n"
    "    }\n"
    "    G.cardNext = 'restart'; G.choiceKind = '';\n")
rep("cardLines: [], cardNext: '', cardT: 0,", "cardLines: [], cardNext: '', cardT: 0, cruelJab: false, jabN: 0,")
# the front end says his line on that card
rep("      if (st === 'room') { if (vo.deaths >= 0 && G.stats.deaths > vo.deaths) voSay(VO_RISE); vo.deaths = G.stats.deaths; }\n",
    "      if (st === 'room') { if (vo.deaths >= 0 && G.stats.deaths > vo.deaths) voSay(VO_RISE); vo.deaths = G.stats.deaths; }\n"
    "      // fix2b: the Hero's jab with its line on the death card\n"
    "      if (st === 'over' && G.cruelJab) voOnce(VO_H4);\n")
open(p, 'w').write(s); print('fix2b patch applied')
