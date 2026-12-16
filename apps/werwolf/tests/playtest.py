"""Automatischer Spieltest: devserver + TV + N simulierte Handys (Playwright)."""
import asyncio, json, os, random, subprocess, sys, time
from playwright.async_api import async_playwright
N = int(os.environ.get('N', 8)); SPEED = os.environ.get('SPEED', '8'); GAMES = int(os.environ.get('GAMES', 2))
SHOTS = os.environ.get('SHOTS', '/tmp/ww_shots'); PORT = int(os.environ.get('PORT', 8361)); SEED = int(os.environ.get('SEED', 1))
os.makedirs(SHOTS, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
BOT = r"""(seed) => {
  if (!V) return 'none';
  const key = lastKey + '|' + ver; if (window.__acted === key && V.s !== 'pick') return V.s;
  const rnd = () => Math.random();
  const click = el => el && el.dispatchEvent(new MouseEvent('click', {bubbles:true}));
  const opts = [...document.querySelectorAll('.opt')];
  if (V.s === 'card'){ const c = document.querySelector('#card'); if (!c) return 'x';
    c.dispatchEvent(new MouseEvent('mousedown',{bubbles:true})); c.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
    const ok = document.querySelector('#ok'); if (ok && !ok.disabled) click(ok); window.__acted = key; }
  else if (V.s === 'pick'){
    if (V.wolf){ if (window.__acted === key) return 'pick';
      const target = (V.picks && V.picks.length && rnd() < .8) ? V.picks[0].t : null;
      const el = target ? opts.find(o => +o.dataset.pid === target) : opts[Math.floor(rnd()*opts.length)];
      click(el); window.__acted = key; }
    else { if (window.__acted === key) return 'pick'; if (V.skip && (!opts.length || rnd() < .4)){ click(document.querySelector('#skip')); window.__acted = key; return 'pick'; } const s = opts.sort(() => rnd() - .5).slice(0, V.n); s.forEach(click); click(document.querySelector('#ok')); window.__acted = key; }
  }
  else if (V.s === 'info'){ click(document.querySelector('#ok')); window.__acted = key; }
  else if (V.s === 'witch'){ if (rnd() < .5) click(document.querySelector('#heal')); if (rnd() < .3 && opts.length) click(opts[Math.floor(rnd()*opts.length)]); click(document.querySelector('#ok')); window.__acted = key; }
  else if (V.s === 'vote'){ if (rnd() < .1) click(document.querySelector('#abst')); else { click(opts[Math.floor(rnd()*opts.length)]); click(document.querySelector('#ok')); } window.__acted = key; }
  else if (V.s === 'talk' && V.me.host){ if (!window.__more){ window.__more = 1; click(document.querySelector('[data-h=more]')); } else if (window.__acted !== key){ window.__acted = key; setTimeout(() => click(document.querySelector('[data-h=skip]')), 1500); } }
  else if (V.s === 'lobby' && V.me.host && V.canStart && window.__go){ window.__go = 0; click(document.querySelector('[data-h=start]')); }
  else if (V.s === 'sleep'){ const f = document.querySelector('.fly'); if (f && rnd() < .3) click(f); }
  return V.s;
}"""
async def main():
    random.seed(SEED)
    srv = subprocess.Popen([sys.executable, os.path.join(HERE, '..', 'tools', 'devserver.py'), str(PORT)])
    time.sleep(1); errors = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        tv = await (await b.new_context(viewport={'width':1280,'height':720})).new_page()
        tv.on('pageerror', lambda e: errors.append('TV: ' + str(e)))
        tv.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append('TV console: ' + m.text))
        await tv.goto(f'http://127.0.0.1:{PORT}/tv?speed={SPEED}'); await asyncio.sleep(1.5)
        await tv.screenshot(path=f'{SHOTS}/00_lobby_empty.png')
        names = ['Anna','Ben','Clara','Dennis','Emma','Finn','Greta','Hannes','Ida','Jonas','Kim','Lea','Mia','Nils','Olga','Paul'][:N]
        phones = []
        for i, nm in enumerate(names):
            ctx = await b.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=False)
            p = await ctx.new_page(); p.on('pageerror', lambda e, nm=nm: errors.append(nm + ': ' + str(e)))
            await p.goto(f'http://127.0.0.1:{PORT}/p'); await p.fill('#nm', nm); await p.click('#go'); phones.append(p)
        await asyncio.sleep(2)
        await tv.screenshot(path=f'{SHOTS}/01_lobby.png'); await phones[0].screenshot(path=f'{SHOTS}/p_lobby.png')
        shot_states = set(); results = []
        for g in range(GAMES):
            await phones[0].evaluate('window.__go = 1')
            t0 = time.time(); last = None
            while time.time() - t0 < 600:
                st = await tv.evaluate('({phase: __ww.phase, night: __ww.night, alive: __ww.players.filter(p=>p.alive).length})')
                for i, p in enumerate(phones):
                    try:
                        s = await p.evaluate(BOT, SEED)
                        k = s
                        if g == 0 and k not in shot_states and k not in ('none','x'):
                            shot_states.add(k); await p.screenshot(path=f'{SHOTS}/p_{k}.png')
                    except Exception as e: pass
                tag = f"{st['phase']}{st['night']}"
                if tag != last:
                    last = tag; await asyncio.sleep(.6)
                    if g == 0: await tv.screenshot(path=f'{SHOTS}/tv_{len(os.listdir(SHOTS)):02d}_{tag}.png')
                if st['phase'] == 'end': break
                await asyncio.sleep(.35)
            await asyncio.sleep(2)
            await tv.screenshot(path=f'{SHOTS}/tv_end_{g}.png')
            roles = await tv.evaluate('__ww.players.map(p=>p.name+":"+p.role+(p.alive?"":"†")).join(" ")')
            results.append((st['phase'], st['night'], roles, round(time.time()-t0)))
            if g == 0: await phones[1].screenshot(path=f'{SHOTS}/p_end.png')
            if g < GAMES - 1:
                await tv.keyboard.press('Escape'); await asyncio.sleep(1.5)   # zurück zur Lobby, dann neues Spiel
        await b.close()
    srv.terminate()
    for r in results: print(r)
    print('ERRORS:', len(errors)); [print(' ', e) for e in errors[:20]]
asyncio.run(main())
