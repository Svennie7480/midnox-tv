/* Capacity is published nominal capacity unless explicitly confirmed by user. */
window.CATALOG=[
{id:'byd-surf-active-2026',brand:'BYD',model:'Dolphin Surf Active',year:2026,nominal:30,wltp:220,dc:65,source:'https://www.byd.com/de/konfiguration/dolphin-surf'},
{id:'byd-surf-boost-2026',brand:'BYD',model:'Dolphin Surf Boost',year:2026,nominal:43.2,wltp:322,dc:85,source:'https://www.byd.com/de/konfiguration/dolphin-surf'},
{id:'byd-surf-comfort-2026',brand:'BYD',model:'Dolphin Surf Comfort',year:2026,nominal:43.2,wltp:310,dc:85,source:'https://www.byd.com/de/konfiguration/dolphin-surf'},
{id:'leap-t03',brand:'Leapmotor',model:'T03',nominal:37.3,source:'https://www.leapmotor.net/de-de/modelle/t03'},
{id:'leap-b10',brand:'Leapmotor',model:'B10 BEV',source:'https://www.leapmotor.net/de-de/models/b10'},
{id:'leap-c10',brand:'Leapmotor',model:'C10 BEV'},
...['Dolphin','Atto 2','Atto 3','Seal','Sealion 7','Han','Tang'].map((model,i)=>({id:'byd-'+i,brand:'BYD',model}))
].map(v=>({...v,checked:v.source?'2026-12-20':null}));
