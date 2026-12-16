"""Automatischer Test des Modus „Mondtal ermittelt“: devserver + TV + N Handys."""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
N = int(os.environ.get('N', 2)); SPEED = os.environ.get('SPEED', '8'); DIFF = os.environ.get('DIFF', 'mittel')
SHOTS = os.environ.get('SHOTS', '/tmp/inv_shots'); PORT = int(os.environ.get('PORT', 8420)); GAMES = int(os.environ.get('GAMES', 1))
os.makedirs(SHOTS, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))
BOT = r"""(i) => {
  if (!V) return 'none';
  const click = el => el && !el.disabled && el.dispatchEvent(new MouseEvent('click', {bubbles:true}));
  const now = Date.now(); if (window.__t && now - window.__t < 700) return V.s; window.__t = now;
  if (V.s === 'inv_intro') click(document.querySelector('#go'));
  else if (V.s === 'inv_day'){
    const bs = [...document.querySelectorAll('[data-ask]')].filter(b => !b.disabled);
    if (V.q > 0 && bs.length && Math.random() < .6) click(bs[Math.floor(Math.random() * bs.length)]);
    else if ((V.q === 0 || !bs.length) && !V.ready) click(document.querySelector('#ready'));
  }
  else if (V.s === 'inv_accuse'){
    if (V.pick === undefined){
      const lead = V.others.find(o => o.pick !== undefined);
      const alive = V.npcs.filter(n => n.alive);
      const id = lead && Math.random() < .85 ? lead.pick : (Math.random() < .15 ? 0 : alive[Math.floor(Math.random() * alive.length)].id);
      const el = document.querySelector('[data-pick="' + id + '"]'); click(el);
    } else if (!V.locked) click(document.querySelector('#lock'));
  }
  return V.s;
}"""
async def main():
    srv = subprocess.Popen([sys.executable, os.path.join(HERE, '..', 'tools', 'devserver.py'), str(PORT)]); time.sleep(1); errors = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        tv = await (await b.new_context(viewport={'width':1280,'height':720})).new_page()
        tv.on('pageerror', lambda e: errors.append('TV: ' + str(e)))
        await tv.goto(f'http://127.0.0.1:{PORT}/tv?speed={SPEED}'); await asyncio.sleep(1.5)
        await tv.evaluate(f"()=>{{G.settings.mode='ermittler';G.settings.diff='{DIFF}';G.settings.voice=false;renderLobby();}}")
        phones = []
        for i, nm in enumerate(['Sven','Lena','Tom','Mia','Jan','Ute'][:N]):
            ctx = await b.new_context(viewport={'width':390,'height':844}, is_mobile=True)
            p = await ctx.new_page(); p.on('pageerror', lambda e, nm=nm: errors.append(nm + ': ' + str(e)))
            await p.goto(f'http://127.0.0.1:{PORT}/p'); await p.fill('#nm', nm); await p.click('#go'); phones.append(p)
        await asyncio.sleep(2); await tv.screenshot(path=f'{SHOTS}/00_lobby.png'); await phones[0].screenshot(path=f'{SHOTS}/p_lobby.png')
        results = []
        for g in range(GAMES):
            if g == 0: await phones[0].evaluate("document.querySelector('[data-h=start]').click()")
            else: await tv.keyboard.press('Enter')
            t0 = time.time(); last = None; seen = set(); boardshots = 0
            while time.time() - t0 < 900:
                ph = await tv.evaluate('__ww.phase')
                for i, p in enumerate(phones):
                    try:
                        s = await p.evaluate(BOT, i)
                        if g == 0 and i == 0 and s not in seen and s.startswith('inv'):
                            seen.add(s); await asyncio.sleep(.3); await p.screenshot(path=f'{SHOTS}/p_{s}.png', full_page=False)
                    except Exception: pass
                if ph != last:
                    last = ph
                    if g == 0: await asyncio.sleep(.5); await tv.screenshot(path=f'{SHOTS}/tv_{int(time.time()-t0):04d}_{ph}.png')
                if g == 0 and ph == 'inv_day' and boardshots < 3:
                    n = await tv.evaluate('Object.keys(G.invAns).length')
                    if n >= 3 + boardshots * 2: boardshots += 1; await tv.screenshot(path=f'{SHOTS}/tv_board_{boardshots}.png')
                if ph == 'invend': break
                await asyncio.sleep(.3)
            await asyncio.sleep(2); await tv.screenshot(path=f'{SHOTS}/tv_end_{g}.png')
            if g == 0: await phones[0].screenshot(path=f'{SHOTS}/p_inv_end.png')
            r = await tv.evaluate("({over:G.inv.over, night:G.inv.night, log:G.inv.log.filter(l=>l.t==='accuse').map(l=>l.wolf?'W':'x').join('')})")
            results.append((r, round(time.time() - t0)))
        await b.close()
    srv.terminate()
    for r in results: print(r)
    print('ERRORS:', len(errors)); [print(' ', e) for e in errors[:20]]
asyncio.run(main())
