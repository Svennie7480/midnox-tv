"""Rendert SVG/HTML-Grafiken mit Chrome zu PNG (transparent möglich)."""
import asyncio, sys
from playwright.async_api import async_playwright

async def render(jobs):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for svg, out, w, h, transparent in jobs:
            pg = await b.new_page(viewport={"width": w, "height": h})
            html = "<html><body style='margin:0;background:transparent'>" + svg + "</body></html>"
            await pg.set_content(html)
            await pg.wait_for_timeout(50)
            await pg.screenshot(path=out, omit_background=transparent, clip={"x": 0, "y": 0, "width": w, "height": h})
            await pg.close()
        await b.close()

def run(jobs):
    asyncio.run(render(jobs))
