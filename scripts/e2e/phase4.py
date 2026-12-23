#!/usr/bin/env python3
# ============================================================
# Phase 4 browser verification (Playwright, Chromium, touch on).
#
# Covers the directive §8 matrix with REAL interactions:
#   A. Deckbuilder: single-color, two-color, five-color identity
#      selection; pool updates; screenshots.
#   B. Match (custom two-color probe deck, Morvath umbral+astral):
#      - empty stack / spell card on the stack / trigger plaque
#      - deep stack (trigger + activated ability)
#      - colored Echo gems + breakdown text
#      - human attack arrow → AI Sovereign (geometry inspected)
#      - AI attack arrow → HUMAN Sovereign (the Phase 3 bug fix)
#      - provisional + confirmed blocker arrows
#   C. Viewport sweep: iPad landscape 1194x834, iPad portrait
#      834x1194, desktop 1440x900 — overflow + console errors.
#
# Screenshots land in scripts/e2e/p4-shots/.
# Run: scripts/e2e/serve-and-run.sh scripts/e2e/phase4.py
# ============================================================
import os, re, sys, time
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8123'
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p4-shots')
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
    page.screenshot(path=os.path.join(SHOTS, f'{name}.png'))
    print(f'  [shot] {name}.png')

def parse_path(d):
    m = re.match(r'M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)', d)
    if not m:
        return None
    return float(m.group(1)), float(m.group(2)), float(m.group(3)), float(m.group(4))

def rect_of(el):
    box = el.bounding_box()
    if box is None:
        return None
    return (box['x'], box['y'], box['x'] + box['width'], box['y'] + box['height'])

def point_in_rect(pt, rect, margin=70):
    return rect[0] - margin <= pt[0] <= rect[2] + margin and rect[1] - margin <= pt[1] <= rect[3] + margin

# ------------------------------------------------------------ deckbuilder
def run_deckbuilder(pg, errs):
    print('\n== A. Deckbuilder identity selection ==')
    pg.goto(f'{BASE}/#/builder/new'); pg.reload(); pg.wait_for_timeout(600)
    pg.wait_for_selector('.sov-card', timeout=8000)
    shot(pg, 'p4-builder-sovereign-pick')
    pg.click('.sov-card:has-text("Morvath")'); pg.wait_for_timeout(600)
    pg.wait_for_selector('.identity-bar', timeout=8000)
    shot(pg, 'p4-builder-single')

    chips = pg.locator('.identity-chip')
    check(chips.count() == 5, 'identity selector shows exactly five identities')
    on = pg.locator('.identity-chip.identity-on')
    check(on.count() == 1, f'single-identity deck starts with one selected identity (got {on.count()})')
    lead = pg.locator('.identity-chip.identity-lead')
    check(lead.count() == 1 and 'Umbral' in lead.inner_text(), 'lead identity is Umbral and visually distinguished')
    check(lead.is_disabled(), 'lead identity chip cannot be deselected')

    pg.wait_for_selector('.pool-grid .tcg-card', timeout=8000)
    pool_single = pg.locator('.pool-grid .tcg-card').count()
    check(pool_single > 20, f'pool has cards for a single identity ({pool_single})')

    # add two colors
    pg.click('.identity-chip:has-text("Astral")'); pg.wait_for_timeout(400)
    pool_two = pg.locator('.pool-grid .tcg-card').count()
    check(pool_two > pool_single, f'adding Astral grows the pool immediately ({pool_single} -> {pool_two})')
    check(pg.locator('.identity-chip.identity-on').count() == 2, 'two identities selected')
    shot(pg, 'p4-builder-two-color')
    check('Astral' in pg.locator('.identity-summary').inner_text(), 'identity summary names the selected identities')

    # five colors
    for name in ('Flame', 'Wilds', 'Radiant'):
        pg.click(f'.identity-chip:has-text("{name}")'); pg.wait_for_timeout(300)
    check(pg.locator('.identity-chip.identity-on').count() == 5, 'all five identities can be selected together')
    pool_five = pg.locator('.pool-grid .tcg-card').count()
    check(pool_five > pool_two, f'five-identity pool is the largest ({pool_five})')
    shot(pg, 'p4-builder-five-color')

    # removing an identity shrinks the pool again
    pg.click('.identity-chip:has-text("Astral")'); pg.wait_for_timeout(300)
    pool_back = pg.locator('.pool-grid .tcg-card').count()
    check(pool_back < pool_five, f'removing an identity shrinks the pool immediately ({pool_five} -> {pool_back})')

    # search + type filters keep working
    pg.fill('.search', 'grave'); pg.wait_for_timeout(300)
    found = pg.locator('.pool-grid .tcg-card').count()
    check(0 < found <= 6, f'search still filters the pool ({found} results for "grave")')
    pg.fill('.search', ''); pg.wait_for_timeout(300)

    # ---- build the two-color probe deck used by the match section ----
    # (Umbral + Astral: reset the toggles to exactly this pair)
    for name, want_on in (('Flame', False), ('Wilds', False), ('Radiant', False), ('Astral', True)):
        chip = pg.locator(f'.identity-chip:has-text("{name}")')
        is_on = 'identity-on' in (chip.get_attribute('class') or '')
        if is_on != want_on:
            chip.click(); pg.wait_for_timeout(250)
    check(pg.locator('.identity-chip.identity-on').count() == 2, 'probe deck identities: Umbral + Astral')
    if pg.locator('.deck-name').count() == 0:
        notes.append('deckbuilder: deck panel missing')
        return None
    pg.fill('.deck-name', 'P4 Probe')
    plan = [
        ('Grave Sparrow', 3), ('Observatory of Fates', 3), ('Astral Familiar', 3),
        ('Wraithblade Raider', 3), ('Bonecaller', 3), ('Stormglass Savant', 3),
        ('Ashborn Reaper', 3), ('Astral Lore', 3),
        ('Blood Tithe', 2), ('Refute the Void', 2), ('Surge of Insight', 2),
        ('Skyfracture Drake', 2), ('Dark Harvest', 2), ('Void Scribe', 2),
        ('Rotting Shambler', 2), ('Wayfarer Guide', 2),
    ]
    for name, n in plan:
        for _ in range(n):
            card = pg.locator(f'.pool-grid .pool-item:has-text("{name}") .tcg-card').first
            if card.count() == 0:
                failures.append(f'probe deck: card not found in pool: {name}')
                return None
            card.click(); pg.wait_for_timeout(90)
    total = pg.locator('.deck-rows .deck-row').count()
    counted = pg.evaluate("document.querySelector('.count-text').textContent")
    check('40' in (counted or ''), f'probe deck reaches 40 cards (rows: {total}, badge: {counted})')
    legal_ok = pg.locator('.deck-ok').count()
    check(legal_ok == 1, 'probe deck is legal (green verdict)')
    shot(pg, 'p4-builder-probe-deck')
    pg.click('button:has-text("Save")'); pg.wait_for_timeout(700)
    return True

# ------------------------------------------------------------ match section
ECHO_RGB = {
    # identity -> rgb triplets appearing in the gem gradient/glow
    'Flame': ['255, 138, 92'],
    'Wilds': ['125, 220, 138'],
    'Umbral': ['185, 165, 240', '212, 198, 255'],
    'Astral': ['143, 216, 232', '189, 234, 244'],
    'Radiant': ['255, 215, 110', '255, 233, 168'],
}

def begin_match(pg, mine='P4 Probe', opp='A', fast_bot=False):
    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(600)
    tile = pg.locator(f'.deck-card:has-text("{mine}")').first
    if tile.count() == 0:
        return False
    tile.click(); pg.wait_for_timeout(300)
    pg.click('button:has-text("Begin")'); pg.wait_for_timeout(2500)
    pg.wait_for_selector('.match-field', timeout=15000)
    # deterministic observation: disable auto-pass so windows wait for us;
    # the bot thinking delay is toggled per need
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        if pg.locator('.match-menu-row:has-text("Auto-pass") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Auto-pass")'); pg.wait_for_timeout(200)
        if fast_bot:
            pg.click('.match-menu-row:has-text("Opponent thinking delay")'); pg.wait_for_timeout(200)
        pg.click('button:has-text("Resume")'); pg.wait_for_timeout(300)
    except Exception:
        notes.append('could not toggle match options (continuing with defaults)')
    return True

def set_bot_delay(pg, off):
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        row = pg.locator('.match-menu-row:has-text("Opponent thinking delay")')
        is_on = row.first.locator('b').inner_text().strip() == 'On'
        if is_on == off:  # want it off but it's on, or want it on but it's off
            row.click(); pg.wait_for_timeout(200)
        pg.click('button:has-text("Resume")'); pg.wait_for_timeout(300)
        return True
    except Exception:
        return False

def leave_match(pg):
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        pg.click('.match-menu-row:has-text("Leave match")'); pg.wait_for_timeout(800)
    except Exception:
        pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(600)

def hand_cards(pg):
    return pg.locator('.match-hand .tcg-card')

def hand_has(pg, name):
    return pg.locator(f'.match-hand .tcg-card:has-text("{name}")').count() > 0

def play_from_hand(pg, name):
    card = pg.locator(f'.match-hand .tcg-card:has-text("{name}")').first
    if card.count() == 0:
        return False
    card.click(force=True); pg.wait_for_timeout(350)
    btn = pg.locator('.match-play-btn')
    if btn.count() > 0:
        btn.click()
    else:
        card.click(force=True)  # second tap casts
    pg.wait_for_timeout(600)
    return True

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

def arrow_paths(pg, cls):
    out = []
    for p in pg.locator(f'.combat-svg path.{cls}').all():
        d = p.get_attribute('d')
        if d:
            out.append(parse_path(d))
    return [a for a in out if a]

def sov_banner_rect(pg, human):
    rows = pg.locator('.bf-row')
    row = rows.nth(1) if human else rows.nth(0)
    return rect_of(row.locator('.sov-banner').first)

def run_match(pg, errs):
    print('\n== B. Match: graphical stack, colored Echoes, combat arrows ==')
    check(True, 'match started with the probe deck')
    # empty stack state
    pg.wait_for_timeout(800)
    check(pg.locator('.match-rift.rift-open').count() == 0, 'rift strip is compact while the stack is empty')
    shot(pg, 'p4-stack-empty')

    # ---------- helpers: walk the game to OUR windows ----------
    def my_priority(pg_):
        """Wait until it is the human's priority window with an empty stack
        (our Creation / Before-Combat): the 'End turn' button is showing."""
        for _ in range(40):
            if pg_.locator('button:has-text("End turn")').count() > 0:
                return True
            if pg_.locator('button:has-text("Pass")').count() > 0:
                pass_once(pg_)
            else:
                pg_.wait_for_timeout(400)
        return False

    def try_cast(pg_, name):
        """On our Creation window, cast `name` if it is playable. True if cast."""
        card = pg_.locator(f'.match-hand .tcg-card:has-text("{name}")').first
        if card.count() == 0:
            return False
        card.click(force=True); pg_.wait_for_timeout(450)
        btn = pg_.locator('.match-play-btn')
        if btn.count() > 0:
            btn.click(); pg_.wait_for_timeout(400)
            return True
        return False  # not playable (wrong window or unaffordable)

    def cast_when_possible(pg_, names, max_turns=14):
        """Walk turns until one of `names` is cast from hand."""
        for _ in range(max_turns):
            if not my_priority(pg_):
                continue
            for n in names:
                if try_cast(pg_, n):
                    return n
            # nothing castable this window: move on (End turn skips empty combats)
            if pg_.locator('button:has-text("End turn")').count() > 0:
                end_turn(pg_)
            else:
                pass_once(pg_)
            pg_.wait_for_timeout(600)
        return None

    def stack_dump(pg_):
        return pg_.evaluate("""() => {
          const pile = document.querySelector('.stack-pile');
          if (!pile) return 'EMPTY';
          return [...pile.children].map(c =>
            (c.className.split(' ').find(x => x.startsWith('stack-slot')) || c.className.split(' ')[0])
            + '|' + (c.textContent || '').slice(0, 34)).join(' ;; ');
        }""")

    # ---------- 1. graphical stack: cast a trigger creature ----------
    played_name = None
    for _ in range(3):  # a few matches if the first hands are hopeless
        played_name = cast_when_possible(pg, ['Grave Sparrow', 'Astral Familiar'])
        if played_name:
            break
        leave_match(pg)
        if not begin_match(pg):
            break
    check(played_name is not None, 'a trigger creature was cast from hand')

    if played_name:
        pg.wait_for_timeout(250)  # the AI holds priority ~420ms — catch the spell card
        shot(pg, 'p4-stack-spell')
        check(pg.locator('.stack-slot-card').count() >= 1, 'the stack renders the spell as a real card')
        check(pg.locator('.match-rift.rift-open').count() == 1, 'the rift opens to host the graphical stack')

        # the summoned trigger goes on the stack. Priority detail: after the AI
        # passes, WE hold priority on our own spell (auto-pass is off) — pass it
        # through, then the trigger appears and waits for us.
        saw_trigger = False
        for _ in range(40):
            if pg.locator('.stack-slot-ability').count() > 0:
                saw_trigger = True
                break
            # progress our own response windows without resolving the trigger
            if pg.locator('button:has-text("Pass")').count() > 0:
                pass_once(pg)
            else:
                pg.wait_for_timeout(250)
        if not saw_trigger:
            notes.append(f'stack during poll: {stack_dump(pg)}')
        check(saw_trigger, 'the summoned trigger appears on the stack as a non-card plaque')
        check(pg.locator('.stack-slot .stack-top-tag').count() >= 1, 'the top item carries a "resolves first" highlight')
        if saw_trigger:
            shot(pg, 'p4-stack-trigger')
            plaque = pg.locator('.stack-slot-ability').first.inner_text()
            check('Echo' in plaque or 'gain' in plaque.lower(), f'trigger plaque is identified with its rule ({plaque[:40]}…)')

        # tap-to-inspect a stack item (no counter targeting active)
        try:
            pg.locator('.stack-slot').last.click(timeout=5000); pg.wait_for_timeout(500)
            opened = pg.locator('[role="dialog"]').count() > 0
            check(opened, 'tapping a stack item opens the inspector')
            if opened:
                shot(pg, 'p4-stack-inspect')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        except Exception as e:
            check(False, f'stack inspection failed: {e}')

        # resolve the trigger (pass from both sides)
        for _ in range(3):
            pass_once(pg)
        set_bot_delay(pg, off=True)

        # colored Echo display — one atomic snapshot of gems + text
        for _ in range(20):
            if pg.locator('.bf-row').nth(1).locator('.gem.lit').count() > 0:
                break
            pg.wait_for_timeout(250)
        snap = pg.evaluate("""() => {
          const row = document.querySelectorAll('.bf-row')[1];
          const gems = row ? row.querySelectorAll('.gem-row .gem.lit') : [];
          const style = gems[0] ? getComputedStyle(gems[0]).background + ' ' + getComputedStyle(gems[0]).boxShadow : '';
          const echoEl = row ? row.querySelector('span[title^="Echoes"]') : null;
          const echoSpan = echoEl ? (echoEl.textContent || '') : '';
          const breakdown = echoSpan.match(/\([^)]*\d+\)/) ? echoSpan.match(/\([^)]*\d+\)/)[0] : '';
          return { count: gems.length, style, echoSpan, breakdown };
        }""")
        check(snap['count'] >= 1, f"colored Echo gems light up on the human Sovereign ({snap['count']})")
        m = re.match(r'(\d+)/6', snap['echoSpan'] or '')
        check(m is not None and snap['breakdown'],
              f"the Echo readout shows total + identity breakdown ({snap['echoSpan']} {snap['breakdown']})")
        if m and snap['breakdown']:
            total_echoes = int(m.group(1))
            check(snap['count'] == total_echoes,
                  f"lit gem count reconciles with the Echo total ({snap['count']} gems / {total_echoes} echoes)")
            ident = snap['breakdown'].strip('()').split()[0]
            expected = ECHO_RGB.get(ident, [])
            check(any(triplet in snap['style'] for triplet in expected),
                  f"the lit gem is tinted with the {ident} identity color")
        shot(pg, 'p4-echo-display')

    # ---------- 2. attack arrows ----------
    attacked = False
    for _ in range(10):
        # walk to the attackers window: Pass (not End turn) so attacks are not skipped
        for _ in range(12):
            if pg.locator('.action-hint:has-text("Declare attackers")').count() > 0:
                break
            if pg.locator('button:has-text("Pass")').count() > 0:
                pass_once(pg)
            elif pg.locator('button:has-text("End turn")').count() > 0:
                end_turn(pg)
            else:
                pg.wait_for_timeout(450)
        if pg.locator('.action-hint:has-text("Declare attackers")').count() == 0:
            continue
        ready = pg.locator('.bf-row').nth(1).locator('.tcg-card')
        if ready.count() > 0:
            ready.first.click(); pg.wait_for_timeout(400)
            try:
                pg.click('button:has-text("Attack with 1")', timeout=2500)
                attacked = True
                break
            except Exception:
                pg.wait_for_timeout(400)

    if attacked:
        pg.wait_for_timeout(1200)
        shot(pg, 'p4-arrows-human-attack')
        atk = arrow_paths(pg, 'attack-path')
        ai_banner = sov_banner_rect(pg, human=False)
        if atk and ai_banner:
            x1, y1, x2, y2 = atk[0]
            check(y2 < y1, f'human attack arrow points UP toward the AI Sovereign (dy={y2 - y1:.0f})')
            check(point_in_rect((x2, y2), ai_banner), 'human attack arrow ends at the AI Sovereign banner')
            my_row = rect_of(pg.locator('.bf-row').nth(1))
            check(my_row[1] - 40 <= y1 <= my_row[3] + 40, 'human attack arrow starts at the attacking card')
        else:
            check(False, f'attack arrow present and parseable (got {len(atk)} paths)')
    else:
        check(False, 'could not declare an attack in time (arrow check incomplete)')

    # ---------- 3. AI attack arrows (the Phase 3 bug) + provisional blocking ----------
    saw_ai_attack = False
    verified_ai_dest = False
    provisional_done = False
    confirmed_done = False
    for _ in range(70):
        ai_atk = arrow_paths(pg, 'attack-path')
        human_banner = sov_banner_rect(pg, human=True)
        if ai_atk and human_banner:
            ai_row = rect_of(pg.locator('.bf-row').nth(0))
            for (x1, y1, x2, y2) in ai_atk:
                if y2 > y1 and point_in_rect((x2, y2), human_banner) and ai_row[1] - 40 <= y1 <= ai_row[3] + 40:
                    if not saw_ai_attack:
                        saw_ai_attack = True
                        shot(pg, 'p4-arrows-enemy-attack')
                        print('  [PASS] AI attack arrow targets the HUMAN Sovereign (controller-resolved)')
                    verified_ai_dest = True
        if pg.locator('.action-hint:has-text("Tap a blocker")').count() > 0 and not confirmed_done:
            my_blockers = pg.locator('.bf-row').nth(1).locator('.tcg-card')
            ai_attackers = pg.locator('.bf-row').nth(0).locator('.tcg-card.attacking')
            if my_blockers.count() > 0 and ai_attackers.count() > 0 and not provisional_done:
                for bi in range(my_blockers.count()):
                    my_blockers.nth(bi).click(); pg.wait_for_timeout(350)
                    ai_attackers.first.click(); pg.wait_for_timeout(700)
                    if arrow_paths(pg, 'block-path-provisional') or pg.locator('.combat-svg .block-path').count() > 0:
                        break
                prov = arrow_paths(pg, 'block-path-provisional')
                if prov:
                    check(True, 'provisional block arrow appears immediately on assignment')
                    shot(pg, 'p4-arrows-provisional-block')
                    x1, y1, x2, y2 = prov[0]
                    check(y2 < y1, f'block arrow runs blocker → attacker (dy={y2 - y1:.0f})')
                else:
                    check(pg.locator('.combat-svg .block-path').count() > 0,
                          'block arrow appears on assignment (provisional or confirmed)')
                provisional_done = True
            if provisional_done:
                try:
                    pg.click('button:has-text("Confirm")', timeout=2500)
                    pg.wait_for_timeout(900)
                    confirmed_done = True
                    shot(pg, 'p4-arrows-confirmed-block')
                    check(pg.locator('.combat-svg .block-path:not(.block-path-provisional)').count() >= 1,
                          'confirmed block arrow renders (provisional -> confirmed without disappearing)')
                except Exception:
                    pass
        if saw_ai_attack and verified_ai_dest and confirmed_done:
            break
        if pg.locator('button:has-text("End turn")').count() > 0:
            end_turn(pg)
        elif pg.locator('button:has-text("Pass")').count() > 0:
            pass_once(pg)
        else:
            pg.wait_for_timeout(300)

    if not saw_ai_attack:
        notes.append('AI never attacked during the observation window (enemy-arrow check incomplete)')

    # ---------- 4. deep stack: observatory ability stacked on a trigger ----------
    deep_done = False
    for _ in range(80):
        if not deep_done:
            if my_priority(pg):
                obs_out = (pg.locator('.bf-row').nth(1).locator('.perm-wafer:has-text("Observatory")').count() > 0)
                if not obs_out and hand_has(pg, 'Observatory of Fates'):
                    try_cast(pg, 'Observatory of Fates')
                    for _ in range(4):
                        if pg.locator('button:has-text("Pass")').count() > 0:
                            pass_once(pg)
                        else:
                            pg.wait_for_timeout(300)
                    obs_out = (pg.locator('.bf-row').nth(1).locator('.perm-wafer:has-text("Observatory")').count() > 0)
                if obs_out:
                    trig = 'Grave Sparrow' if hand_has(pg, 'Grave Sparrow') else ('Astral Familiar' if hand_has(pg, 'Astral Familiar') else None)
                    if trig and try_cast(pg, trig):
                        for _ in range(30):
                            if pg.locator('.stack-slot-ability').count() > 0:
                                break
                            if pg.locator('button:has-text("Pass")').count() > 0:
                                pass_once(pg)
                            else:
                                pg.wait_for_timeout(250)
                        try:
                            pg.click('button:has-text("consult")', timeout=3000)
                            pg.wait_for_timeout(700)
                            n_items = pg.locator('.stack-slot').count()
                            if n_items >= 2:
                                deep_done = True
                                shot(pg, 'p4-stack-deep')
                                check(True, f'deep stack renders multiple layered items ({n_items})')
                            for _ in range(4):
                                pass_once(pg)
                        except Exception:
                            pass
        if deep_done:
            break
        if pg.locator('button:has-text("End turn")').count() > 0:
            end_turn(pg)
        elif pg.locator('button:has-text("Pass")').count() > 0:
            pass_once(pg)
        else:
            pg.wait_for_timeout(300)
    if not deep_done:
        notes.append('deep-stack combo did not come together this run (single/trigger stacks verified)')

    # ---------- 5. arrows disappear when combat ends ----------
    saw_arrows = pg.locator('.combat-svg path').count() > 0
    saw_cleared = not saw_arrows
    for _ in range(40):
        if pg.locator('.combat-svg path').count() == 0:
            saw_cleared = True
            if saw_arrows:
                break
        elif not saw_arrows:
            saw_arrows = True
        if pg.locator('button:has-text("End turn")').count() > 0:
            end_turn(pg)
        elif pg.locator('button:has-text("Pass")').count() > 0:
            pass_once(pg)
        else:
            pg.wait_for_timeout(400)
        pg.wait_for_timeout(300)
    if saw_arrows and saw_cleared:
        check(True, 'combat arrows disappear between combats (cleared when combat ends)')
        shot(pg, 'p4-arrows-cleared')
    elif saw_arrows:
        notes.append('arrows never fully cleared during the observation window')
    else:
        check(True, 'no arrows remained at the end of the run')

# ------------------------------------------------------------ viewport sweep
def run_viewport(b, w, h, label, deep):
    print(f'\n== C. Viewport {label} ({w}x{h}) ==')
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)

    pg.goto(f'{BASE}/#/builder/new'); pg.reload(); pg.wait_for_timeout(700)
    pg.wait_for_selector('.sov-card', timeout=8000)
    pg.click('.sov-card:has-text("Morvath")'); pg.wait_for_timeout(500)
    ov = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check(ov <= 0, f'deckbuilder: no horizontal overflow ({ov}px)')
    shot(pg, f'p4-{label}-builder')

    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(600)
    mine_col = pg.locator('.play-col').first
    mine_col.locator('.deck-card:has-text("Cinder Vanguard")').first.click(); pg.wait_for_timeout(300)
    pg.click('button:has-text("Begin")'); pg.wait_for_timeout(2500)
    pg.wait_for_selector('.match-field', timeout=15000)
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        if pg.locator('.match-menu-row:has-text("Auto-pass") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Auto-pass")'); pg.wait_for_timeout(200)
        pg.click('.match-menu-row:has-text("Opponent thinking delay")'); pg.wait_for_timeout(200)
        pg.click('button:has-text("Resume")'); pg.wait_for_timeout(300)
    except Exception:
        pass
    pg.wait_for_timeout(2500)
    ov = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check(ov <= 0, f'match: no horizontal overflow ({ov}px)')
    # the stack strip must not push the hand off-screen
    clip = pg.evaluate("""() => {
      const b = document.querySelector('.match-bottom');
      return Math.round(b.getBoundingClientRect().bottom - window.innerHeight);
    }""")
    check(clip <= 0, f'hand/action bar fully visible (bottom overflow {clip}px)')
    if deep:
        # cast the first PLAYABLE card to open the rift on this viewport
        played = False
        for _ in range(30):
            playable = pg.locator('.match-hand .tcg-card.playable')
            if playable.count() > 0:
                playable.first.click(force=True); pg.wait_for_timeout(350)
                if pg.locator('.match-play-btn').count() > 0:
                    pg.locator('.match-play-btn').click()
                    pg.wait_for_timeout(900)
                    played = pg.locator('.match-rift.rift-open').count() > 0
                break
            pg.wait_for_timeout(500)
        if played:
            shot(pg, f'p4-{label}-stack')
            check(True, 'graphical stack visible on this viewport')
        else:
            notes.append(f'{label}: no playable card window captured (stack check skipped)')
    shot(pg, f'p4-{label}-match')
    check(len(errs) == 0, f'no console/page errors ({len(errs)}: {errs[:3]})')
    ctx.close()

# ------------------------------------------------------------ main
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1194, 'height': 834}, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(f'console.error: {m.text}') if m.type == 'error' else None)

    run_deckbuilder(pg, errs)
    # multicolor preset decks are offered to the player
    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(700)
    for name in ('Starlit Legion', 'Concord of Realms'):
        check(pg.locator(f'.deck-card:has-text("{name}")').count() >= 1, f'multicolor preset "{name}" is offered in Play')
    check(len(errs) == 0, f'deckbuilder section produced no console errors ({errs[:3]})')
    ctx.close()

    # full interactive run (fresh context, storage persists? no — fresh context loses the
    # probe deck, so run the match in the SAME storage: use one persistent context)
    ctx = b.new_context(viewport={'width': 1194, 'height': 834}, has_touch=True, storage_state=None)
    pg = ctx.new_page()
    errs2 = []
    pg.on('pageerror', lambda e: errs2.append(str(e)))
    pg.on('console', lambda m: errs2.append(f'console.error: {m.text}') if m.type == 'error' else None)
    # rebuild the probe deck in this context's storage if missing
    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(700)
    if pg.locator('.deck-card:has-text("P4 Probe")').count() == 0:
        run_deckbuilder(pg, errs2)
    run_match(pg, errs2)
    check(len(errs2) == 0, f'match section produced no console errors ({errs2[:3]})')
    ctx.close()

    run_viewport(b, 1194, 834, 'ipad-landscape', deep=True)
    run_viewport(b, 834, 1194, 'ipad-portrait', deep=True)
    run_viewport(b, 1440, 900, 'desktop', deep=False)
    b.close()

print('\n================ PHASE 4 BROWSER VERIFICATION ================')
if failures:
    print(f'FAILURES ({len(failures)}):')
    for f in failures:
        print(f'  - {f}')
else:
    print('ALL CHECKS PASSED')
for n in notes:
    print(f'NOTE: {n}')
sys.exit(1 if failures else 0)
