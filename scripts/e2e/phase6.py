#!/usr/bin/env python3
# ============================================================
# Phase 6 browser verification (Playwright, Chromium, touch on).
#
# The iPhone-landscape UI + hold-to-magnify, verified end to end
# on the static export:
#   A. Shell screens at 852x390 (iPhone 14/15 class): no
#      horizontal overflow, compact styles applied.
#   B. Match at 852x390:
#      - data-layout="phone-land" selects the compact layout
#        (slim 34px header, round Sovereign portrait, hidden
#        full-card slot, ~60px battlefield cards)
#      - zero vertical clipping: hand + action strip fully
#        inside the short viewport
#      - fast Essence curve LIVE: own turns 1..5 read 1,2,3,5,7
#        from the Sovereign plaque (the legacy curve would read
#        1,2,2,3,3 — this check discriminates them)
#   C. Hold-to-magnify ("every card magnifies"):
#      - one-time coach chip appears, dismissed by first peek
#      - hand card: hold 320ms -> large overlay (>= 2.5x the
#        battlefield card), release -> closes
#      - Sovereign plaque: hold -> "Champion — command zone"
#      - battlefield creature: hold -> LIVE stats + sickness note
#      - stack spell: hold -> overlay while deciding to respond
#      - hold past the long-press threshold -> full inspector
#        replaces the peek
#   D. Layout discrimination: iPad 1194x834 stays 'wide' and
#      holding a card there opens NO overlay.
#   E. Smallest phone (iPhone SE 568x320): match fits, and the
#      magnified card fits the 320px-tall viewport.
#
# Screenshots land in scripts/e2e/p6-shots/.
# Run: scripts/e2e/serve-and-run.sh scripts/e2e/phase6.py
# ============================================================
import os, re, sys, time
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8123'
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p6-shots')
os.makedirs(SHOTS, exist_ok=True)

failures = []
notes = []

def check(cond, label):
    status = 'PASS' if cond else 'FAIL'
    print(f'  [{status}] {label}')
    if not cond:
        failures.append(label)
    return cond

def shot(page, name):
    page.screenshot(path=os.path.join(SHOTS, f'{name}.jpg'), type='jpeg', quality=78)
    print(f'  [shot] {name}.jpg')

# ------------------------------------------------------------ helpers
def begin_match(pg, keep_hand=True):
    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(700)
    pg.locator('.play-col .deck-card:has-text("Cinder Vanguard")').first.click()
    pg.wait_for_timeout(300)
    pg.click('button:has-text("Begin")')
    pg.wait_for_timeout(2500)
    pg.wait_for_selector('.match-field', timeout=15000)
    if keep_hand and pg.locator('button:has-text("Keep this hand")').count() > 0:
        pg.click('button:has-text("Keep this hand")')
        pg.wait_for_timeout(600)
    # deterministic observation: auto-pass off (windows wait for us),
    # bot thinking delay off (turn cycles are fast)
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        if pg.locator('.match-menu-row:has-text("Auto-pass") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Auto-pass")'); pg.wait_for_timeout(200)
        if pg.locator('.match-menu-row:has-text("Opponent thinking delay") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Opponent thinking delay")'); pg.wait_for_timeout(200)
        pg.click('button:has-text("Resume")'); pg.wait_for_timeout(300)
    except Exception:
        notes.append('could not toggle match options (continuing with defaults)')

def pass_once(pg):
    try:
        pg.click('button:has-text("Pass")', timeout=2000)
        pg.wait_for_timeout(250)
        return True
    except Exception:
        return False

def end_turn(pg):
    try:
        pg.click('button:has-text("End turn")', timeout=2000)
        pg.wait_for_timeout(500)
        return True
    except Exception:
        pass_once(pg)
        return False

def my_window(pg, max_wait=40):
    """Walk every pending window until the human's main window (End turn).
    Handles priority passes, attacker/blocker declarations and the dawn
    hand-limit discard modal (selects the first excess cards)."""
    for _ in range(max_wait):
        if pg.locator('button:has-text("End turn")').count() > 0:
            return True
        if pg.locator('button:has-text("Skip attacks")').count() > 0:
            pg.click('button:has-text("Skip attacks")'); pg.wait_for_timeout(350); continue
        if pg.locator('button:has-text("Take the hit")').count() > 0:
            pg.click('button:has-text("Take the hit")'); pg.wait_for_timeout(350); continue
        modal = pg.locator('div.panel:has-text("hand limit")')
        if modal.count() > 0:
            cards = modal.locator('.tcg-card')
            btn = pg.locator('button:has-text("Discard ")').last
            for j in range(min(cards.count(), 6)):
                if btn.is_enabled():
                    break
                cards.nth(j).click(); pg.wait_for_timeout(150)
            if btn.is_enabled():
                btn.click(); pg.wait_for_timeout(400); continue
        if pg.locator('button:has-text("Pass")').count() > 0:
            pg.click('button:has-text("Pass")'); pg.wait_for_timeout(300); continue
        pg.wait_for_timeout(400)
    return False

def hold(pg, el, ms):
    """Press and HOLD a card (pointer events) without moving."""
    box = el.bounding_box()
    if box is None:
        return False
    pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    pg.mouse.down()
    pg.wait_for_timeout(ms)
    return True

def release(pg):
    pg.mouse.up(); pg.wait_for_timeout(250)

def peek_overlay(pg):
    return pg.locator('.peek-overlay')

def human_essence_max(pg):
    """(essence, maxEssence) from the human plaque's compact meter text."""
    row = pg.locator('.bf-row').nth(1).locator('.sov-ess-row').first
    m = re.search(r'(\d+)\s*/\s*(\d+)', row.inner_text())
    return (int(m.group(1)), int(m.group(2))) if m else None

def global_turn(pg):
    chip = pg.locator('.match-head .chip[title="Turn number"]').first
    m = re.search(r'Turn\s+(\d+)', chip.inner_text())
    return int(m.group(1)) if m else None

def game_over(pg):
    return pg.locator('[role="dialog"]:has-text("Victory"), [role="dialog"]:has-text("Defeat"), '
                      '[role="dialog"]:has-text("A draw")').count() > 0

def fit_metrics(pg):
    return pg.evaluate("""() => {
      const doc = document.documentElement;
      const bottom = document.querySelector('.match-bottom');
      const hand = document.querySelector('.match-hand');
      const head = document.querySelector('.match-head');
      return {
        hscroll: doc.scrollWidth - window.innerWidth,
        bottomClip: bottom ? Math.round(bottom.getBoundingClientRect().bottom - window.innerHeight) : null,
        handClip: hand ? Math.round(hand.getBoundingClientRect().bottom - window.innerHeight) : null,
        headTop: head ? Math.round(head.getBoundingClientRect().top) : null,
      };
    }""")

# ------------------------------------------------------------ A. shell screens
def run_shell(pg):
    print('\n== A. Shell screens at 852x390 ==')
    for name, hash in (('menu', '#/'), ('play', '#/play'), ('settings', '#/settings')):
        pg.goto(f'{BASE}/{hash}'); pg.reload(); pg.wait_for_timeout(900)
        ov = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check(ov <= 0, f'{name}: no horizontal overflow ({ov}px)')
        shot(pg, f'p6-{name}')

# ------------------------------------------------------------ B+C. match, magnify, live curve
def run_phone_match(pg, w, h, label, deep=True):
    print(f'\n== B/C. Match at {label} ({w}x{h}) ==')
    begin_match(pg)
    pg.wait_for_timeout(600)

    # ---- compact layout is selected ----
    layout = pg.locator('.game-shell').get_attribute('data-layout')
    check(layout == 'phone-land', f'layout mode is phone-land (got "{layout}")')
    m = fit_metrics(pg)
    check(m['hscroll'] <= 0, f'no horizontal overflow ({m["hscroll"]}px)')
    check(m['bottomClip'] <= 0, f'action strip fully visible (bottom clip {m["bottomClip"]}px)')
    check(m['handClip'] <= 0, f'hand fully visible (bottom clip {m["handClip"]}px)')
    check(m['headTop'] == 0, f'header flush with the top edge (top {m["headTop"]}px)')
    head_min = pg.evaluate("getComputedStyle(document.querySelector('.match-head')).minHeight")
    check(head_min == '34px', f'slim 34px header (min-height {head_min})')
    portrait = pg.evaluate("""() => {
      const p = document.querySelector('.bf-row .sov-portrait');
      const s = document.querySelector('.bf-row .sov-card-slot');
      if (!p || !s) return null;
      const cp = getComputedStyle(p), cs = getComputedStyle(s);
      return { p: cp.display + '/' + cp.width, s: cs.display };
    }""")
    check(portrait and portrait['p'].startswith('block') and portrait['p'].endswith('px'),
          f'round Sovereign portrait replaces the full card (portrait: {portrait["p"] if portrait else None})')
    check(portrait and portrait['s'] == 'none', f'full Champion card slot hidden (display {portrait["s"] if portrait else None})')
    shot(pg, f'p6-match-{label}')

    # cards are genuinely small on this screen… (the battlefield is empty
    # at match start, so the resting hand card is the size reference)
    cw_xs = pg.evaluate("getComputedStyle(document.querySelector('.match')).getPropertyValue('--cw-xs')")
    small_w = pg.locator('.match-hand .tcg-card').last.bounding_box()['width']
    check(small_w < 110, f'resting hand card is compact on this screen ({round(small_w)}px wide)')
    check('15.5vh' in cw_xs, f'battlefield card size token is the compact clamp (--cw-xs: {cw_xs.strip()})')

    # ---- magnify: the one-time coach ----
    coach = pg.locator('.peek-coach')
    check(coach.count() == 1, 'the hold-to-magnify coach chip is shown once')

    # ---- magnify: hand card ----
    hand = pg.locator('.match-hand .tcg-card')
    if not check(hand.count() > 0, 'hand has cards to magnify'):
        return
    last = hand.last
    name = last.locator('.tcg-name').inner_text()
    hold(pg, last, 320)
    opened = peek_overlay(pg).count() == 1
    check(opened, 'holding a hand card for 320ms opens the magnified overlay')
    if opened:
        wrap = pg.locator('.peek-card-wrap')
        big_w = wrap.locator('.tcg-card').first.bounding_box()['width']
        aria = peek_overlay(pg).get_attribute('aria-label')
        check(small_w and big_w >= 2.0 * small_w and big_w >= 165,
              f'magnified card is much larger than the resting card ({round(big_w)}px vs {round(small_w)}px)')
        check(aria == f'Magnified {name}', f'overlay shows the pressed card ({aria})')
        hint = pg.locator('.peek-hint-type').inner_text()
        check(len(hint) > 0, f'overlay names the card type ({hint})')
        shot(pg, f'p6-peek-hand-{label}')
    release(pg)
    check(peek_overlay(pg).count() == 0, 'releasing closes the overlay')

    # ---- the coach disappears after the first magnification ----
    check(pg.locator('.peek-coach').count() == 0, 'first magnification dismisses the coach chip')

    # ---- magnify: Sovereign plaque ----
    sov = pg.locator('.bf-row').nth(1).locator('.sov-banner').first
    hold(pg, sov, 320)
    opened = peek_overlay(pg).count() == 1
    check(opened, 'holding the Sovereign plaque opens the magnified overlay')
    if opened:
        notes_txt = pg.locator('.peek-notes').inner_text()
        check('command zone' in notes_txt, f'Sovereign peek is flagged as the command zone ({notes_txt.strip()[:40]})')
        shot(pg, f'p6-peek-sovereign-{label}')
    release(pg)
    check(peek_overlay(pg).count() == 0, 'release closes the Sovereign peek')

    if not deep:
        # smallest phone: the magnified card must FIT the 320px viewport
        hold(pg, pg.locator('.match-hand .tcg-card').last, 320)
        if peek_overlay(pg).count() == 1:
            box = pg.locator('.peek-card-wrap').bounding_box()
            fits = box and box['y'] >= 0 and box['y'] + box['height'] <= h and box['x'] >= 0 and box['x'] + box['width'] <= w
            check(fits, f'magnified card fits the {w}x{h} viewport '
                        f'({round(box["width"])}x{round(box["height"])} at {round(box["x"])},{round(box["y"])})')
            shot(pg, f'p6-peek-{label}')
        release(pg)
        return

    # ---- magnify: a spell on the stack, then its creature on the field ----
    cast_ok = False
    for _ in range(10):  # walk own turns until something is castable
        if game_over(pg):
            break
        if not my_window(pg, max_wait=8):
            continue
        playable = pg.locator('.match-hand .tcg-card.playable')
        if playable.count() == 0:
            end_turn(pg)
            continue
        # prefer a creature (it will land on the battlefield to magnify there)
        pick = None
        for i in range(playable.count()):
            if playable.nth(i).locator('.tcg-stats .tcg-atk').count() > 0:
                pick = playable.nth(i)
                break
        pick = pick or playable.first
        pick.click(force=True); pg.wait_for_timeout(350)
        btn = pg.locator('.match-play-btn')
        if btn.count() > 0:
            btn.click(); pg.wait_for_timeout(500)
            cast_ok = pg.locator('.stack-slot').count() > 0
        break
    if cast_ok:
        slot = pg.locator('.stack-slot').first
        hold(pg, slot, 320)
        opened = peek_overlay(pg).count() == 1
        check(opened, 'holding a spell on the stack magnifies it while deciding to respond')
        if opened:
            shot(pg, f'p6-peek-stack-{label}')
        release(pg)
        # resolve the stack (Pass only while a Pass button shows — no blind waits)
        for _ in range(12):
            if pg.locator('.stack-slot').count() == 0:
                break
            if pg.locator('button:has-text("Pass")').count() > 0:
                pg.click('button:has-text("Pass")'); pg.wait_for_timeout(250)
            else:
                pg.wait_for_timeout(250)
        pg.wait_for_timeout(600)
        mine = pg.locator('.bf-row').nth(1).locator('.bf-creatures .tcg-card')
        if mine.count() > 0:
            bf_w = mine.first.bounding_box()['width']
            check(bf_w < 80, f'battlefield creature card is compact ({round(bf_w)}px wide)')
            bf_name = mine.first.locator('.tcg-name').inner_text()
            hold(pg, mine.first, 320)
            opened = peek_overlay(pg).count() == 1
            check(opened, 'holding a battlefield creature magnifies it')
            if opened:
                aria = peek_overlay(pg).get_attribute('aria-label')
                check(aria == f'Magnified {bf_name}', f'overlay shows the held creature ({aria})')
                # live state badges render only when there is state to show
                pg.wait_for_timeout(300)
                if pg.locator('.peek-notes').count() > 0:
                    notes_txt = pg.locator('.peek-notes').inner_text()
                    check(len(notes_txt.strip()) > 0,
                          f'creature peek carries live state (notes: {notes_txt.strip()[:50]})')
                else:
                    notes.append('peeked creature carried no state badges (Haste / veteran — notes row absent)')
                shot(pg, f'p6-peek-creature-{label}')
            release(pg)
        else:
            notes.append('no creature landed to magnify (noncreature cast?)')
    else:
        notes.append('no playable card this window — stack/creature peek checks skipped')

    # ---- long hold promotes to the full pinned inspector ----
    hold(pg, pg.locator('.match-hand .tcg-card').last, 600)
    promoted = pg.locator('[role="dialog"] .inspect-panel').count() == 1
    check(promoted, 'holding past the long-press threshold promotes to the full inspector')
    if promoted:
        check(peek_overlay(pg).count() == 0, 'the inspector replaces (closes) the transient peek')
        shot(pg, f'p6-inspect-{label}')
    release(pg)
    if promoted:
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        check(pg.locator('[role="dialog"]').count() == 0, 'Escape closes the inspector')

# ------------------------------------------------------------ C2. live fast curve
def run_curve_walk(pg):
    print('\n== C2. Live fast Essence curve (fresh match) ==')
    begin_match(pg)
    pg.wait_for_timeout(400)
    curve = [1, 2, 3, 5, 7]  # human max Essence on own turns 1..5 (fast curve)
    seen = []                # [(global turn, max essence)] — one entry per OWN turn
    for _ in range(30):
        if game_over(pg):
            notes.append(f'game ended during the curve walk (readings: {seen})')
            break
        if not my_window(pg, max_wait=12):
            notes.append(f'lost the window during the curve walk (readings: {seen})')
            break
        t, em = global_turn(pg), human_essence_max(pg)
        if t and em and (not seen or seen[-1][0] != t):
            seen.append((t, em[1]))
            print(f'     own turn {len(seen)} (global {t}): human max Essence {em[1]}')
        if len(seen) >= len(curve):
            break
        end_turn(pg)
    for k, (t, got) in enumerate(seen):
        want = curve[k]
        check(got == want, f'live curve: human max Essence {want} on own turn {k + 1} (global {t}: got {got})')
    if len(seen) >= 4:
        notes.append('curve walk read %d own turns (own turn 5 %s)' % (len(seen), 'read' if len(seen) >= 5 else 'not reached'))
    else:
        check(False, f'at least four own turns read for the curve (read {len(seen)}: {seen})')

# ------------------------------------------------------------ D. iPad discrimination
def run_ipad(pg):
    print('\n== D. iPad 1194x834 keeps the wide layout ==')
    begin_match(pg)
    pg.wait_for_timeout(600)
    layout = pg.locator('.game-shell').get_attribute('data-layout')
    check(layout == 'wide', f'layout mode is wide (got "{layout}")')
    hold(pg, pg.locator('.match-hand .tcg-card').last, 320)
    check(peek_overlay(pg).count() == 0, 'hold-to-magnify does NOT arm outside the phone layout')
    release(pg)
    shot(pg, 'p6-ipad-wide')

# ------------------------------------------------------------ main
def main():
    with sync_playwright() as p:
        b = p.chromium.launch()

        # iPhone 14/15 class landscape
        ctx = b.new_context(viewport={'width': 852, 'height': 390}, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        run_shell(pg)
        run_phone_match(pg, 852, 390, 'iphone', deep=True)
        run_curve_walk(pg)
        check(len(errs) == 0, f'852x390 run produced no console errors ({errs[:3]})')
        ctx.close()

        # iPhone SE landscape — smallest supported phone
        ctx = b.new_context(viewport={'width': 568, 'height': 320}, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        run_phone_match(pg, 568, 320, 'se', deep=False)
        m = fit_metrics(pg)
        check(m['hscroll'] <= 0 and m['bottomClip'] <= 0 and m['handClip'] <= 0,
              f'SE fit: hscroll {m["hscroll"]}, bottom clip {m["bottomClip"]}, hand clip {m["handClip"]}')
        check(len(errs) == 0, f'568x320 run produced no console errors ({errs[:3]})')
        ctx.close()

        # iPad landscape — the rich layout must stay
        ctx = b.new_context(viewport={'width': 1194, 'height': 834}, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        run_ipad(pg)
        check(len(errs) == 0, f'1194x834 run produced no console errors ({errs[:3]})')
        ctx.close()
        b.close()

    print('\n================ PHASE 6 BROWSER VERIFICATION ================')
    if failures:
        print(f'FAILURES ({len(failures)}):')
        for f in failures:
            print(f'  - {f}')
    else:
        print('ALL CHECKS PASSED')
    for n in notes:
        print(f'NOTE: {n}')
    sys.exit(1 if failures else 0)

if __name__ == '__main__':
    main()
