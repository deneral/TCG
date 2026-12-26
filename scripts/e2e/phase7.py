#!/usr/bin/env python3
# ============================================================
# Phase 7 browser verification (Playwright, Chromium, touch on).
#
#   A. Zone strip on BOTH Champion plaques (hand / deck / grave
#      counts) is visible on the iPhone-landscape layout, where
#      the old counts row was hidden.
#   B. Graveyard inspector: the grave chip opens that player's
#      Graveyard as a modal — including MID-COMBAT (while the
#      declare-attackers window is pending). Works for both
#      players; closes cleanly; cards are inspectable.
#   C. Chosen discard: playing a loot creature ("draw a card,
#      then discard a card") opens the pick modal; the chosen
#      card is discarded (the choice is the player's).
#   D. Wide layout (1194x834) also shows the strip and modal.
#
# Screenshots land in scripts/e2e/p7-shots/.
# Run: scripts/e2e/serve-and-run.sh scripts/e2e/phase7.py
# ============================================================
import os, sys, time
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8123'
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p7-shots')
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

def begin_match(pg, deck_name='Archive Scribes', keep_hand=True):
    pg.goto(f'{BASE}/#/play'); pg.reload(); pg.wait_for_timeout(700)
    pg.locator(f'.play-col .deck-card:has-text("{deck_name}")').first.click()
    pg.wait_for_timeout(300)
    pg.click('button:has-text("Begin")')
    pg.wait_for_timeout(2500)
    pg.wait_for_selector('.match-field', timeout=15000)
    if keep_hand and pg.locator('button:has-text("Keep this hand")').count() > 0:
        pg.click('button:has-text("Keep this hand")')
        pg.wait_for_timeout(600)
    # deterministic observation: auto-pass off, bot delay off
    try:
        pg.click('button:has-text("Menu")'); pg.wait_for_timeout(400)
        if pg.locator('.match-menu-row:has-text("Auto-pass") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Auto-pass")'); pg.wait_for_timeout(200)
        if pg.locator('.match-menu-row:has-text("Opponent thinking delay") b').first.inner_text().strip() == 'On':
            pg.click('.match-menu-row:has-text("Opponent thinking delay")'); pg.wait_for_timeout(200)
        pg.click('button:has-text("Resume")'); pg.wait_for_timeout(300)
    except Exception:
        notes.append('could not toggle match options (continuing with defaults)')

def my_window_step(pg, timeout_ms=400, consume_attackers=True):
    """One step through any pending window EXCEPT the human main window
    (End turn) — which is never consumed here."""
    try:
        if pg.locator('button:has-text("Skip attacks")').count() > 0:
            if consume_attackers:
                pg.click('button:has-text("Skip attacks")'); pg.wait_for_timeout(350)
                return 'skipped-attacks'
            return 'attackers'
        if pg.locator('button:has-text("Take the hit")').count() > 0:
            pg.click('button:has-text("Take the hit")'); pg.wait_for_timeout(350)
            return 'took-hit'
        modal = pg.locator('div.panel:has-text("hand limit")')
        if modal.count() > 0:
            cards = modal.locator('.tcg-card')
            btn = pg.locator('button:has-text("Discard ")').last
            for j in range(min(cards.count(), 8)):
                if btn.is_enabled():
                    break
                cards.nth(j).click(); pg.wait_for_timeout(150)
            if btn.is_enabled():
                btn.click(); pg.wait_for_timeout(400)
            return 'hand-limit'
        if pg.locator('button:has-text("End turn")').count() > 0:
            return 'main'
        if pg.locator('button:has-text("Pass")').count() > 0:
            pg.click('button:has-text("Pass")'); pg.wait_for_timeout(280)
            return 'pass'
    except Exception:
        pass
    pg.wait_for_timeout(timeout_ms)
    return 'wait'

def to_main_window(pg, max_wait=40):
    """Advance windows until the human main window (End turn) WITHOUT
    consuming it. Returns True when the main window is up."""
    for _ in range(max_wait):
        if pg.locator('button:has-text("End turn")').count() > 0:
            return True
        my_window_step(pg)
    return False

def end_turn(pg):
    """Consume the whole turn: reach the main window, then click End turn."""
    if not to_main_window(pg):
        return False
    pg.click('button:has-text("End turn")'); pg.wait_for_timeout(600)
    return True

LOOTERS = ['Mistbound Adept', 'Void Scribe', 'Astral Seeker']

def find_looter(pg):
    for name in LOOTERS:
        loc = pg.locator(f'.match-hand .tcg-card[aria-label^="{name}"]')
        if loc.count() > 0:
            return loc.first
    return None

# ============================================================
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    ctx = browser.new_context(
        viewport={'width': 852, 'height': 390},
        has_touch=True, is_mobile=True,
        device_scale_factor=2,
    )
    page = ctx.new_page()
    page.set_default_timeout(12000)

    print('== A. iPhone landscape: zone strip on both plaques ==')
    begin_match(page)
    check(page.locator('.match[data-layout="phone-land"]').count() == 1, 'compact phone-land layout active')
    banners = page.locator('.sov-banner')
    check(banners.count() == 2, 'two Champion plaques present')
    enemy = banners.nth(0)
    mine = banners.nth(1)
    check('hand' in enemy.inner_text(), 'enemy plaque shows the hand count')
    check('grave' in mine.inner_text(), 'my plaque shows the grave chip')
    chips = page.locator('.sov-banner .zone-chip')
    check(chips.count() == 2, f'grave chips on both plaques (found {chips.count()})')
    shot(page, 'p7-zone-chips-iphone')

    print('== B. Graveyard inspector (enemy) ==')
    chips.nth(0).click()
    page.wait_for_timeout(500)
    grave_panel = page.locator('div.panel:has-text("Graveyard")')
    check(grave_panel.count() == 1, 'Graveyard modal opened from the enemy chip')
    body = grave_panel.first.inner_text()
    check('exiled' in body, 'modal shows the exiled count too')
    check(grave_panel.first.locator('button:has-text("Close")').count() == 1, 'close button present')
    shot(page, 'p7-grave-enemy-iphone')
    grave_panel.first.locator('button:has-text("Close")').click()
    page.wait_for_timeout(300)
    check(page.locator('div.panel:has-text("Graveyard")').count() == 0, 'modal closed')

    print('== C. Chosen discard: loot creature -> pick modal ==')
    # reach MY main window (never consuming it), then play a loot creature
    found_modal = False
    for attempt in range(30):
        if to_main_window(page):
            looter = find_looter(page)
            if looter is not None:
                grave_before = page.locator('.sov-banner .zone-chip').nth(1).inner_text()
                # two-step cast: tap arms the card, the second tap casts it
                looter.click(); page.wait_for_timeout(400)
                armed = page.locator('button:has-text("Play ")')
                if armed.count() > 0:
                    looter.click(); page.wait_for_timeout(700)
                    # pass until the spell resolves and the pick modal opens
                    for _ in range(14):
                        if page.locator('div.panel:has-text("your choice")').count() > 0:
                            break
                        my_window_step(page)
                    modal = page.locator('div.panel:has-text("your choice")')
                    if modal.count() > 0:
                        found_modal = True
                        shot(page, 'p7-discard-choice-iphone')
                        cards = modal.first.locator('.tcg-card')
                        check(cards.count() >= 2, f'pick modal lists the hand ({cards.count()} cards)')
                        cards.first.click(); page.wait_for_timeout(250)
                        btn = modal.first.locator('button:has-text("Discard 1")')
                        check(btn.count() == 1 and btn.is_enabled(), 'Discard 1 enabled after selection')
                        btn.click(); page.wait_for_timeout(600)
                        check(page.locator('div.panel:has-text("your choice")').count() == 0,
                              'pick modal closed')
                        grave_after = page.locator('.sov-banner .zone-chip').nth(1).inner_text()
                        print(f'    grave chip: "{grave_before}" -> "{grave_after}"')
                        check(grave_after != grave_before, 'my Graveyard count grew by the chosen card')
                        break
        if found_modal:
            break
        end_turn(page)
    if not found_modal:
        check(False, 'loot creature cast and chosen-discard modal appeared')

    print('== B2. Graveyard inspector mid-combat (declare-attackers window pending) ==')
    # the loot creature entered play this turn (summoning sickness): finish the
    # current turn, then on a LATER dawn PASS the Dawn window manually (never
    # "End turn" — fastForward would auto-declare no attacks) so the attack
    # declaration window stays pending while we open the Graveyard.
    saw_attackers = False
    for round_i in range(4):
        end_turn(page)                 # finish the current turn
        if not to_main_window(page):   # reach my next Dawn
            continue
        for _ in range(20):
            if page.locator('button:has-text("Skip attacks")').count() > 0:
                saw_attackers = True
                break
            if page.locator('button:has-text("End turn")').count() > 0:
                # pass the Dawn window itself (stack stays empty)
                page.click('button:has-text("Pass")'); page.wait_for_timeout(400)
                continue
            my_window_step(page, consume_attackers=False)
        if saw_attackers:
            break
    if saw_attackers:
        page.locator('.sov-banner .zone-chip').nth(1).click()  # MY grave chip
        page.wait_for_timeout(400)
        check(page.locator('div.panel:has-text("Graveyard")').count() == 1,
              'Graveyard modal opens DURING combat (attackers window)')
        shot(page, 'p7-grave-midcombat-iphone')
        page.locator('div.panel:has-text("Graveyard")').first.locator('button:has-text("Close")').click()
        page.wait_for_timeout(300)
        check(page.locator('button:has-text("Skip attacks")').count() > 0,
              'battle window still pending after closing (no state lost)')
        page.click('button:has-text("Skip attacks")')
        page.wait_for_timeout(400)
    else:
        notes.append('attackers window never appeared; mid-combat check skipped')
        check(False, 'reached a battle window')

    ctx.close()

    # ---- D. wide layout ----
    ctx2 = browser.new_context(viewport={'width': 1194, 'height': 834})
    page2 = ctx2.new_page()
    page2.set_default_timeout(12000)
    print('== D. Wide layout (1194x834) ==')
    begin_match(page2, deck_name='Cinder Vanguard')
    check(page2.locator('.match[data-layout="wide"]').count() == 1, 'wide layout active')
    strip = page2.locator('.sov-banner .sov-zone-row')
    check(strip.count() == 2, 'zone strip on both plaques (wide)')
    check('deck' in strip.first.inner_text(), 'wide strip also shows the deck count')
    page2.locator('.sov-banner .zone-chip').nth(0).click()
    page2.wait_for_timeout(400)
    check(page2.locator('div.panel:has-text("Graveyard")').count() == 1, 'grave modal opens on wide layout')
    shot(page2, 'p7-grave-wide')
    page2.locator('div.panel:has-text("Graveyard")').first.locator('button:has-text("Close")').click()
    ctx2.close()
    browser.close()

print()
if notes:
    print('notes:')
    for n in notes:
        print(f'  - {n}')
print(f'{"ALL PASS" if not failures else "FAILURES: " + str(failures)}')
sys.exit(0 if not failures else 1)
