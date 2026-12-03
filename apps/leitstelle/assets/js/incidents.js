// midnox Leitstelle – Meldungen: Störungen, Funksprüche und Entscheidungen mit Folgen
'use strict';
const INC = {
  stopName(k) { return ST[k] ? ST[k].n : k; },
  where(b) {
    const st = LINES[b.L].st;
    if (b.st === 'run') { const a = st[b.k], n = st[b.k + b.dir]; return 'zwischen ' + INC.stopName(a) + ' und ' + INC.stopName(n); }
    return 'an der Haltestelle ' + INC.stopName(st[b.k]);
  },
  hereStop(b) { const st = LINES[b.L].st; return b.st === 'run' ? st[b.k + b.dir] : st[b.k]; },
  candidates(f) { return S.buses.filter(b => ['run', 'dwell'].includes(b.st) && !b.inc && b.kind !== 'reserve' && (!f || f(b))); },
  freeze(b) { b.resume = b.st === 'run' ? 'run' : null; b.st = 'hold'; b.holdT = 1e6; },
  release(b, mins) { b.holdT = mins; if (b.holdT <= 0) { b.holdT = 0.01; } },
  min(x) { return Math.max(1, Math.round(x)) + ' min'; },
  travel(stopKey, id) { if (id != null && LINES[id] && LINES[id].st.includes(stopKey)) return SIM.plen([{ x: DEPOT.x, y: DEPOT.y }].concat(SIM.along2(id, SIM.entry(id), LINES[id].st.indexOf(stopKey)))) / 55 + 1.5; const s = ST[stopKey]; return Math.hypot(s.x - DEPOT.x, s.y - DEPOT.y) / 55 + 2; },
  funk(who, txt, speak) { S.log.unshift({ t: S.t, who, txt }); if (S.log.length > 40) S.log.pop(); if (S.onFunk) S.onFunk(who, txt, speak); },

  // ---------------------------------------------------------------- Arten
  T: {
    defekt: {
      w: 1.3, ic: '🔧', urg: 2,
      gen(again) {
        const b = again || SIM.pick(INC.candidates()); if (!b) return null;
        const what = SIM.pick(['Motorwarnleuchte, Leistung weg', 'Bremsdruck fällt ab', 'Kühlwasser kocht über', 'Getriebe schaltet nicht mehr', 'Plattfuß hinten links', 'Batterie leer, nichts geht mehr']);
        if (!again) INC.freeze(b); b.st = 'defect';
        const next = INC.hereStop(b), t = INC.travel(next, b.L);
        return {
          bus: b, title: (again ? 'Reparatur gescheitert – ' : '') + 'Wagen ' + b.no + ' liegt fest', sub: 'Linie ' + b.L + ' ' + INC.where(b),
          funk: 'Wagen ' + b.no + ', Linie ' + b.L + ': ' + what + '. Ich steh ' + INC.where(b) + ', ' + b.load + ' Fahrgäste an Bord.',
          tip: 'Ein liegengebliebener Bus reißt eine Lücke in den Takt – die Fahrgäste dahinter warten immer länger. Ein Reservebus vom Betriebshof ist die sicherste Lösung.',
          dl: 5, opts: [
            { t: 'Reservebus schicken', info: '🚌 −1 Reserve · 💶 250 € · ⏱ ' + INC.min(t), need: () => S.reserve > 0, q: 'good', run() {
              S.reserve--; SIM.pay(250, 'Reservebus');
              SIM.dispatch(b.L, next, b.dir, { load: b.load, late: b.late * 0.5, onArrive: nb => { b.load = 0; SIM.removeBus(b); INC.funk('Wagen ' + nb.no, 'Ersatzwagen ist an der Haltestelle ' + INC.stopName(next) + ', Fahrgäste umgestiegen, ich übernehme den Umlauf.'); } });
              INC.repaired(b);
              return 'Reservebus ist unterwegs – in etwa ' + INC.min(t) + ' vor Ort.'; } },
            !again && { t: 'Werkstattwagen: vor Ort reparieren', info: '💶 120 € · ⏱ 12 min · Erfolg ca. ' + (S.werkstatt ? 90 : 60) + ' %', q: 'ok', run() {
              SIM.pay(120, 'Werkstatt');
              S.jobs.push({ at: S.t + 12, fn: () => { if (!S.buses.includes(b)) return; if (SIM.rnd() < (S.werkstatt ? 0.9 : 0.6)) { b.st = 'hold'; b.holdT = 0.01; INC.funk('Werkstatt', 'Wagen ' + b.no + ' läuft wieder, fährt weiter.'); SIM.zuf(1); } else INC.add('defekt', b); } });
              return 'Werkstattwagen fährt raus – Ergebnis in etwa 12 Minuten.'; } },
            { t: 'Fahrgäste in den Folgebus, abschleppen', info: '💶 150 € · Umlauf fällt aus', q: 'ok', run() {
              SIM.pay(150, 'Abschleppen'); const f = SIM.followBus(b); INC.repaired(b);
              S.jobs.push({ at: S.t + 4, fn: () => { if (f && S.buses.includes(f)) { f.load = Math.min(f.cap + 20, f.load + b.load); } SIM.removeBus(b); } });
              INC.ausfall(b, 'einer Fahrzeugstörung'); SIM.zuf(-3, 'Ausfall');
              return 'Abschleppdienst ist bestellt, der Folgebus nimmt die Fahrgäste mit.'; } },
            { t: 'Abwarten', info: 'Fahrgäste sitzen fest', q: 'bad', def: true, run() {
              S.jobs.push({ at: S.t + 25, fn: () => { if (S.buses.includes(b)) { SIM.removeBus(b); INC.ausfall(b, 'einer Fahrzeugstörung'); SIM.zuf(-6, 'Fahrgäste saßen fest'); } } });
              SIM.zuf(-4, 'Keine Hilfe geschickt'); return 'Die Fahrgäste warten im liegengebliebenen Bus …'; } },
          ].filter(Boolean),
        };
      },
    },
    abloesung: {
      w: 1.0, ic: '👤', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates(b => LINES[b.L].st.some(s => ST[s].big))); if (!b) return null;
        const st = LINES[b.L].st; let k = b.k; for (let i = 0; i < st.length; i++) { k += b.dir; if (k < 0 || k >= st.length) { k = b.dir > 0 ? st.length - 1 : 0; break; } if (ST[st[k]].big) break; }
        const at = st[k];
        return {
          bus: b, title: 'Ablösung fehlt', sub: 'Wagen ' + b.no + ' · Linie ' + b.L + ' · ' + INC.stopName(at),
          funk: 'Leitstelle für Wagen ' + b.no + ': Meine Ablösung an der Haltestelle ' + INC.stopName(at) + ' ist nicht da, ich habe gleich Dienstende.',
          tip: 'Springer sind Fahrer in Bereitschaft. Sie kosten wenig, sind aber begrenzt. Überstunden gehen auf die Stimmung im Team.',
          dl: 7, opts: [
            { t: 'Springer schicken', info: '👤 −1 Springer · 💶 90 € · kurzer Halt', need: () => S.springer > 0, q: 'good', run() { S.springer--; SIM.pay(90, 'Springer'); b.holdAt = at; b.holdMin = 2; return 'Springer fährt zur Haltestelle ' + INC.stopName(at) + '.'; } },
            { t: 'Fahrer um eine Überstunde bitten', info: '😐 Personal −7 · 💶 60 €', q: 'ok', run() { SIM.pay(60, 'Überstunde'); SIM.pers(-7, 'Überstunde'); if (SIM.rnd() < 0.2) { S.jobs.push({ at: S.t + 3, fn: () => { INC.funk('Wagen ' + b.no, 'Sorry, ich kann heute echt nicht länger. Ich rücke ein.'); if (S.buses.includes(b)) { SIM.pullIn(b); INC.ausfall(b, 'Personalmangel'); SIM.zuf(-4, 'Ausfall'); } } }); } else INC.funk('Wagen ' + b.no, 'Na gut, ich mach noch eine Runde.'); return 'Gefragt – mal sehen, ob er mitmacht.'; } },
            { t: 'Umlauf ausfallen lassen', info: '🙁 Zufriedenheit −5 · Lücke im Takt', q: 'bad', def: true, run() { b.holdAt = null; S.jobs.push({ at: S.t + 2, fn: () => { if (S.buses.includes(b)) SIM.pullIn(b); } }); INC.ausfall(b, 'Personalmangel'); SIM.zuf(-5, 'Ausfall'); return 'Wagen ' + b.no + ' rückt ein, der Umlauf fällt aus.'; } },
          ],
        };
      },
    },
    sperrung: {
      w: 0.9, ic: '🚧', urg: 2,
      gen(opt) {
        const segs = []; for (const id of S.active) for (const g of GEO.lines[id].segs) if (!SIM.blocked(g.a, g.b)) segs.push(g);
        let g = SIM.pick(segs); if (opt && opt.at) g = segs.find(x => x.a === opt.at || x.b === opt.at) || g; if (!g) return null;
        const dur = 20 + Math.round(SIM.rnd() * 25), why = SIM.pick(['Unfall mit zwei Pkw', 'Wasserrohrbruch', 'Feuerwehreinsatz', 'Lkw hat Ladung verloren', 'Baum auf der Fahrbahn', 'Demonstration']);
        const lines = S.active.filter(id => LINES[id].st.join(',').includes(g.a) && LINES[id].st.join(',').includes(g.b));
        return {
          seg: g, title: 'Vollsperrung: ' + why, sub: INC.stopName(g.a) + ' – ' + INC.stopName(g.b) + ' · ca. ' + dur + ' min',
          funk: 'Polizei an Leitstelle: ' + why + ' zwischen ' + INC.stopName(g.a) + ' und ' + INC.stopName(g.b) + '. Vollsperrung für etwa ' + dur + ' Minuten. Betroffen: Linie ' + lines.join(', ') + '.',
          tip: 'Bei einer Sperrung stauen sich die Busse vor der Stelle. Eine Umleitung kostet ein paar Minuten je Fahrt, hält den Betrieb aber am Laufen.',
          dl: 4, opts: [
            { t: 'Umleitung einrichten', info: '⏱ +5 min je Fahrt · 💶 40 €', q: 'good', run() { SIM.pay(40, 'Umleitung'); S.blocks.push({ why, a: g.a, b: g.b, until: S.t + dur, mode: 'detour', extra: 5 }); return 'Umleitung ist eingerichtet, die Fahrer sind informiert.'; } },
            { t: 'Umleitung mit Ersatzhaltestelle und Durchsage', info: '⏱ +6 min je Fahrt · 💶 120 € · 🙂 Fahrgäste informiert', q: 'good', run() { SIM.pay(120, 'Ersatzhaltestelle'); SIM.zuf(2, 'Gut informiert'); S.blocks.push({ why, a: g.a, b: g.b, until: S.t + dur, mode: 'detour', extra: 6 }); return 'Ersatzhaltestelle ist eingerichtet, Durchsagen laufen.'; } },
            { t: 'Busse vor der Sperrung warten lassen', info: 'kostet nichts · Busse stehen bis zur Freigabe', q: 'bad', def: true, run() { S.blocks.push({ why, a: g.a, b: g.b, until: S.t + dur, mode: 'wait', extra: 0 }); return 'Die Busse warten vor der Sperrung.'; } },
          ],
        };
      },
    },
    anschluss: {
      w: 0.9, ic: '🚆', urg: 1, snd: 'phone',
      gen() {
        const rail = SIM.pick(Object.keys(ST).filter(s => ST[s].rail && S.served[s])); if (!rail) return null;
        const b = INC.candidates(x => LINES[x.L].st.includes(rail) && x.st === 'run' && LINES[x.L].st[x.k + x.dir] === rail)[0] || INC.candidates(x => LINES[x.L].st.includes(rail))[0]; if (!b) return null;
        const late = 4 + Math.round(SIM.rnd() * 6), pax = 25 + Math.round(SIM.rnd() * 30), train = SIM.pick(CITY.TRAINS);
        const t = INC.travel(rail, b.L);
        return {
          bus: b, title: 'Anschluss: ' + train + ' +' + late, sub: INC.stopName(rail) + ' · ' + pax + ' Umsteiger zur Linie ' + b.L,
          funk: 'Fahrdienstleitung Bahn: ' + train + ' kommt ' + late + ' Minuten später an ' + INC.stopName(rail) + '. Etwa ' + pax + ' Umsteiger zur Linie ' + b.L + ', Wagen ' + b.no + '.',
          tip: 'Ein Bus, der wartet, sammelt Verspätung. Fährt er pünktlich, stehen die Umsteiger im Regen. Wäge Takt und Fahrgäste ab.',
          dl: 4, opts: [
            { t: 'Wagen ' + b.no + ' wartet ' + late + ' Minuten', info: '⏱ Wagen +' + late + ' min · 🙂 Anschluss gesichert', q: late <= 6 ? 'good' : 'ok', run() { b.holdAt = rail; b.holdMin = late; S.jobs.push({ at: S.t + late, fn: () => { S.wait[rail] = (S.wait[rail] || 0) + pax * 0.3; } }); SIM.zuf(3, 'Anschluss gehalten'); return 'Wagen ' + b.no + ' wartet auf den Zug.'; } },
            { t: 'Verstärkerbus für die Umsteiger', info: '🚌 −1 Reserve (kommt zurück) · 💶 160 €', need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(160, 'Verstärker'); S.jobs.push({ at: S.t + Math.max(0, late - t), fn: () => SIM.dispatch(b.L, rail, b.dir, { kind: 'reserve', until: S.t + 35, onArrive: nb => INC.funk('Wagen ' + nb.no, 'Verstärker steht am ' + INC.stopName(rail) + ' bereit.') }) }); S.jobs.push({ at: S.t + late, fn: () => { S.wait[rail] = (S.wait[rail] || 0) + pax; } }); SIM.zuf(2, 'Anschluss mit Verstärker'); return 'Verstärker fährt zum ' + INC.stopName(rail) + '.'; } },
            { t: 'Planmäßig abfahren', info: '🙁 Umsteiger warten auf den nächsten Bus', q: 'ok', def: true, run() { S.jobs.push({ at: S.t + late, fn: () => { S.wait[rail] = (S.wait[rail] || 0) + pax; } }); SIM.zuf(-3, 'Anschluss verpasst'); return 'Wagen ' + b.no + ' fährt pünktlich ab.'; } },
          ],
        };
      },
    },
    andrang: {
      w: 0.8, ic: '👥', urg: 2,
      gen(opt) {
        const st = (opt && opt.st) || SIM.pick(Object.keys(S.served)); const n = (opt && opt.n) || 40 + Math.round(SIM.rnd() * 40);
        S.wait[st] = (S.wait[st] || 0) + n;
        const why = (opt && opt.why) || SIM.pick(CITY.CROWD);
        const lines = S.active.filter(id => LINES[id].st.includes(st)); const id = lines.sort((a, b) => LINES[a].takt - LINES[b].takt)[0];
        const t = INC.travel(st, id);
        return {
          stop: st, title: 'Großer Andrang: ' + INC.stopName(st), sub: why + ' · ' + Math.round(S.wait[st]) + ' Wartende',
          funk: 'Wagen-Meldung von der Haltestelle ' + INC.stopName(st) + ': Die Haltestelle ist voll, ' + Math.round(S.wait[st]) + ' Leute warten. ' + why + '.',
          tip: 'Verstärkerbusse fahren eine Zeit lang zusätzlich auf einer Linie und kommen dann zurück in den Betriebshof.',
          dl: 4, opts: [
            { t: 'Verstärkerbus auf Linie ' + id + ' (60 min)', info: '🚌 −1 Reserve (kommt zurück) · 💶 180 € · ⏱ ' + INC.min(t), need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(180, 'Verstärker'); SIM.dispatch(id, st, SIM.rnd() < 0.5 ? 1 : -1, { kind: 'reserve', until: S.t + 60, onArrive: nb => INC.funk('Wagen ' + nb.no, 'Verstärker ist am ' + INC.stopName(st) + ', wir laden ein.') }); return 'Verstärker ist unterwegs.'; } },
            { t: 'Zwei Verstärker (90 min)', info: '🚌 −2 Reserve · 💶 380 €', need: () => S.reserve > 1 && Math.round(S.wait[st]) > 90, q: 'good', run() { S.reserve -= 2; SIM.pay(380, 'Verstärker'); for (const d of [1, -1]) SIM.dispatch(id, st, d, { kind: 'reserve', until: S.t + 90 }); return 'Zwei Verstärker fahren raus.'; } },
            { t: 'Nichts unternehmen', info: '🙁 lange Wartezeiten', q: 'bad', def: true, run() { SIM.zuf(-3, 'Andrang ignoriert'); return 'Die Leute müssen sich gedulden.'; } },
          ],
        };
      },
    },
    notfall: {
      w: 0.5, ic: '🚑', urg: 3, snd: 'siren',
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null; const wh = INC.where(b); INC.freeze(b);
        return {
          bus: b, title: 'Medizinischer Notfall', sub: 'Wagen ' + b.no + ' · Linie ' + b.L + ' ' + wh,
          funk: 'Wagen ' + b.no + ', dringend! Ein Fahrgast ist zusammengebrochen, ich steh ' + wh + '. Ich brauche einen Rettungswagen!',
          tip: 'Bei Notfällen zählt jede Minute. Der Bus steht dann eine Weile – den Folgebus kannst du die Fahrgäste übernehmen lassen.',
          dl: 1.5, opts: [
            { t: 'Rettungsdienst alarmieren, Wagen wartet', info: '⏱ Wagen steht ca. 10 min · 🙂 richtig gehandelt', q: 'good', run() { INC.release(b, 10); SIM.zuf(2); SIM.pers(2); S.jobs.push({ at: S.t + 9, fn: () => INC.funk('Wagen ' + b.no, 'Rettungsdienst hat übernommen, ich fahre weiter.') }); return 'Rettungswagen ist alarmiert.'; } },
            { t: 'Rettungsdienst + Folgebus übernimmt Fahrgäste', info: '⏱ Wagen steht ca. 12 min · 🙂🙂 Fahrgäste kommen weiter', q: 'good', run() { INC.release(b, 12); const f = SIM.followBus(b); if (f) { const m = Math.round(b.load * 0.8); b.load -= m; S.jobs.push({ at: S.t + 4, fn: () => { if (S.buses.includes(f)) f.load = Math.min(f.cap + 20, f.load + m); } }); } SIM.zuf(4, 'Vorbildlich gehandelt'); SIM.pers(2); return 'Rettung ist unterwegs, der Folgebus nimmt die Fahrgäste mit.'; } },
            { t: 'Bis zur Endstelle weiterfahren', info: '⚠️ fahrlässig', q: 'bad', run() { INC.release(b, 0.1); SIM.zuf(-12, 'Notfall ignoriert'); SIM.pers(-8, 'Fahrer allein gelassen'); return 'Der Fahrer fährt weiter – das gibt Ärger.'; } },
            { t: 'Keine Antwort', hidden: true, q: 'bad', def: true, run() { INC.release(b, 14); SIM.zuf(-4, 'Zu spät reagiert'); SIM.pers(-4, 'Leitstelle antwortet nicht'); return 'Der Fahrer hat selbst den Notruf gewählt.'; } },
          ],
        };
      },
    },
    randale: {
      w: 0.5, ic: '🚨', urg: 2, snd: 'siren',
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const what = SIM.pick(['Fahrgast pöbelt und bedroht andere Fahrgäste', 'Schlägerei hinten im Bus', 'Betrunkener Fahrgast verweigert das Aussteigen', 'Jugendliche zünden Böller im Bus']);
        return {
          bus: b, title: 'Ärger im Bus', sub: 'Wagen ' + b.no + ' · ' + what,
          funk: 'Wagen ' + b.no + ' an Leitstelle: ' + what + '. Ich bin ' + INC.where(b) + '.',
          tip: 'Die Sicherheit von Fahrer und Fahrgästen geht vor. Polizei kostet Zeit, ein eskalierender Streit kostet mehr.',
          dl: 2.5, opts: [
            { t: 'Polizei rufen, Wagen hält an', info: '⏱ Wagen steht ca. 8 min · 🙂 sicher', q: 'good', run() { INC.freeze(b); INC.release(b, 8); SIM.pers(3); return 'Polizei ist unterwegs zum Wagen ' + b.no + '.'; } },
            { t: 'Fahrer soll den Fahrgast rausbitten', info: '🎲 meistens klappt es', q: 'ok', run() { if (SIM.rnd() < 0.35) { INC.freeze(b); INC.release(b, 15); SIM.pers(-10, 'Fahrer bedroht'); S.jobs.push({ at: S.t + 2, fn: () => INC.funk('Wagen ' + b.no, 'Das ist eskaliert, ich brauche jetzt doch die Polizei!') }); return 'Das ging schief …'; } INC.funk('Wagen ' + b.no, 'Erledigt, er ist ausgestiegen.'); return 'Der Fahrer hat es geklärt.'; } },
            { t: 'Weiterfahren lassen', info: '😟 Personal −8', q: 'bad', def: true, run() { SIM.pers(-8, 'Fahrer allein gelassen'); SIM.zuf(-3, 'Unsicherheit im Bus'); return 'Der Fahrer fährt weiter – mit mulmigem Gefühl.'; } },
          ],
        };
      },
    },
    tuer: {
      w: 0.6, ic: '🚪', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates(x => x.door === 1)); if (!b) return null;
        return {
          bus: b, title: 'Tür klemmt', sub: 'Wagen ' + b.no + ' · Linie ' + b.L,
          funk: 'Wagen ' + b.no + ': Tür zwei schließt nicht mehr richtig, ich habe sie abgesperrt. Fahrgäste nur noch vorne rein.',
          tip: 'Mit nur einer Tür dauert jeder Halt länger – über die ganze Schicht summiert sich das.',
          dl: 6, opts: [
            INC.adOpt(b, 4, 'Türsteuerung neu eingestellt', () => { b.door = 1; }),
            { t: 'Mit einer Tür weiterfahren', info: '⏱ Halte dauern länger', q: 'ok', run() { b.door = 0.55; return 'Wagen ' + b.no + ' fährt mit einer Tür weiter.'; } },
            { t: 'Wagen an der Endstelle tauschen', info: '🚌 −1 Reserve · 💶 200 €', need: () => S.reserve > 0, q: 'ok', run() { S.reserve--; SIM.pay(200, 'Fahrzeugtausch'); b.door = 0.55; const end = b.dir > 0 ? LINES[b.L].st[LINES[b.L].st.length - 1] : LINES[b.L].st[0]; b.holdAt = end; b.holdMin = 3; S.jobs.push({ at: S.t + 2, fn: () => { b.door = 1; b.no = SIM.wagen(); } }); return 'Tauschwagen fährt zur Endstelle ' + INC.stopName(end) + '.'; } },
            { t: 'Werkstatt an der Endstelle', info: '💶 60 € · ⏱ 10 min Halt an der Endstelle', q: 'ok', run() { SIM.pay(60, 'Werkstatt'); const end = b.dir > 0 ? LINES[b.L].st[LINES[b.L].st.length - 1] : LINES[b.L].st[0]; b.holdAt = end; b.holdMin = 10; S.jobs.push({ at: S.t + 15, fn: () => { b.door = 1; } }); b.door = 0.55; return 'Die Werkstatt wartet an der Endstelle.'; } },
            { t: 'Ignorieren', hidden: true, q: 'bad', def: true, run() { b.door = 0.5; SIM.pers(-2); return 'Wagen ' + b.no + ' fährt mit einer Tür weiter.'; } },
          ],
        };
      },
    },
    voll: {
      w: 0.6, ic: '🧍', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates(x => x.full)) || SIM.pick(INC.candidates(x => x.load > x.cap * 0.85)); if (!b) return null;
        const st = INC.hereStop(b);
        return {
          bus: b, title: 'Wagen ' + b.no + ' ist voll', sub: 'Linie ' + b.L + ' · Fahrgäste bleiben an den Haltestellen stehen',
          funk: 'Wagen ' + b.no + ': Ich bin rappelvoll, an der nächsten Haltestelle kann ich keinen mehr mitnehmen.',
          tip: 'Volle Busse lassen Leute stehen. Ein Verstärker auf derselben Linie entlastet.',
          dl: 4, opts: [
            { t: 'Verstärker hinterherschicken (45 min)', info: '🚌 −1 Reserve (kommt zurück) · 💶 150 €', need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(150, 'Verstärker'); SIM.dispatch(b.L, st, b.dir, { kind: 'reserve', until: S.t + 45 }); return 'Verstärker fährt zur Haltestelle ' + INC.stopName(st) + '.'; } },
            { t: 'Durchsage: „Bitte nächsten Bus nehmen“', info: '🙁 Zufriedenheit −1', q: 'ok', run() { SIM.zuf(-1); return 'Durchsage läuft.'; } },
            { t: 'Nichts tun', hidden: true, q: 'bad', def: true, run() { SIM.zuf(-3, 'Fahrgäste stehen gelassen'); return 'Fahrgäste bleiben stehen.'; } },
          ],
        };
      },
    },
    glatt: {
      w: 0.25, ic: '🧊', urg: 2,
      gen() {
        return {
          title: S.weather === 'schnee' ? 'Schneefall wird stärker' : 'Straßenglätte gemeldet', sub: 'ganzes Netz betroffen',
          funk: 'Winterdienst-Meldung: ' + (S.weather === 'schnee' ? 'Starker Schneefall, Fahrbahnen weiß.' : 'Überfrierende Nässe, mehrere Stellen spiegelglatt.') + ' Bitte entscheiden, wie wir fahren.',
          tip: 'Glätte macht jede Fahrt langsamer. Der Streudienst kostet Geld, verkürzt das Problem aber deutlich.',
          dl: 4, opts: [
            { t: 'Streudienst anfordern', info: '💶 300 € · ⏱ nur kurz langsamer', q: 'good', run() { SIM.pay(300, 'Streudienst'); S.slow = 1.12; S.slowUntil = S.t + 30; return 'Streufahrzeuge sind unterwegs.'; } },
            { t: 'Vorsichtig fahren lassen', info: '⏱ alle Busse lange langsamer', q: 'ok', def: true, run() { S.slow = 1.32; S.slowUntil = S.t + 55; return 'Die Fahrer fahren vorsichtig.'; } },
          ],
        };
      },
    },
    fund: {
      w: 0.35, ic: '🎒', urg: 0, snd: 'phone',
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const it = SIM.pick(['ein Gebiss', 'einen Rollator', 'eine Katze im Transportkorb', 'einen Laptop', 'eine Tuba', 'einen Weihnachtsbaum', 'den Ehering', 'das Zeugnis seiner Tochter']);
        return {
          bus: b, title: 'Fundsache in Wagen ' + b.no, sub: 'Fahrgast hat ' + it + ' liegen lassen',
          funk: 'Kundencenter an Leitstelle: Ein Fahrgast hat ' + it + ' in Wagen ' + b.no + ' liegen lassen und ist ganz aufgelöst.',
          dl: 6, opts: [
            { t: 'Wagen wartet kurz an der nächsten Haltestelle', info: '⏱ Wagen +3 min · 🙂 +3', q: 'good', run() { b.holdAt = INC.hereStop(b); b.holdMin = 3; SIM.zuf(3, 'Fundsache zurück'); return 'Der Fahrgast holt ' + it + ' an der nächsten Haltestelle ab.'; } },
            { t: 'Ans Fundbüro geben', info: '🙂 +1', q: 'ok', def: true, run() { SIM.zuf(1); return 'Kommt ins Fundbüro.'; } },
          ],
        };
      },
    },
    unfall: {
      w: 0.6, ic: '🚗', urg: 2, snd: 'crash',
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null; const wh = INC.where(b); INC.freeze(b);
        const what = SIM.pick(['Ein Pkw hat beim Abbiegen den Spiegel abgefahren', 'Ein Transporter ist beim Ausparken in die Seite gefahren', 'Ein Radfahrer ist gegen die Tür geprallt, ihm geht es gut', 'Ein Lkw hat das Heck gestreift']);
        const next = INC.hereStop(b), t = INC.travel(next, b.L);
        return {
          bus: b, title: 'Blechschaden: Wagen ' + b.no, sub: 'Linie ' + b.L + ' ' + wh,
          funk: 'Wagen ' + b.no + ': ' + what + '. Ich steh ' + wh + ', ' + b.load + ' Fahrgäste an Bord. Verletzt ist keiner.',
          tip: 'Nach einem Unfall muss die Polizei den Schaden aufnehmen – das dauert. Fährt der Bus einfach weiter, kann es später teuer werden.',
          dl: 4, opts: [
            { t: 'Polizei zur Unfallaufnahme, Folgebus übernimmt', info: '⏱ Wagen steht ca. 18 min · 🙂 korrekt', q: 'good', run() { INC.release(b, 18); const f = SIM.followBus(b); if (f) { const m = Math.round(b.load * 0.8); b.load -= m; S.jobs.push({ at: S.t + 4, fn: () => { if (S.buses.includes(f)) f.load = Math.min(f.cap + 20, f.load + m); } }); } SIM.pers(1); SND.siren(); return 'Polizei ist unterwegs, die Fahrgäste steigen in den Folgebus um.'; } },
            { t: 'Ersatzwagen schicken, Wagen in die Werkstatt', info: '🚌 −1 Reserve · 💶 230 € · ⏱ ' + INC.min(t), need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(230, 'Ersatzwagen'); SIM.dispatch(b.L, next, b.dir, { load: b.load, late: b.late * 0.5, onArrive: nb => { b.load = 0; SIM.removeBus(b); INC.funk('Wagen ' + nb.no, 'Ersatzwagen hat übernommen.'); } }); INC.repaired(b); return 'Ersatzwagen ist unterwegs, die Polizei nimmt den Schaden auf.'; } },
            { t: 'Daten austauschen und weiterfahren', info: '⏱ Wagen steht 5 min · 🎲 Ärger mit der Versicherung möglich', q: 'ok', run() { INC.release(b, 5); if (SIM.rnd() < 0.35) S.jobs.push({ at: S.t + 20, fn: () => { SIM.pay(300, 'Versicherung'); SIM.pers(-3, 'Ärger wegen Unfall'); INC.funk('Verwaltung', 'Die Versicherung zahlt nicht ohne Polizeibericht – 300 Euro gehen auf unser Budget.'); } }); return 'Die Fahrer tauschen ihre Daten aus.'; } },
            { t: 'Keine Antwort', hidden: true, q: 'bad', def: true, run() { INC.release(b, 25); SIM.zuf(-4, 'Fahrgäste sitzen fest'); SIM.pers(-3, 'Leitstelle antwortet nicht'); return 'Der Fahrer regelt das allein – es dauert.'; } },
          ],
        };
      },
    },
    krank: {
      w: 0.5, ic: '🤒', urg: 2,
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const what = SIM.pick(['Mir ist schwindelig', 'Ich habe starke Kopfschmerzen und sehe Flimmern', 'Mein Rücken ist komplett blockiert', 'Mir ist richtig übel']);
        const at = INC.hereStop(b);
        return {
          bus: b, title: 'Fahrer fühlt sich schlecht', sub: 'Wagen ' + b.no + ' · Linie ' + b.L,
          funk: 'Wagen ' + b.no + ', Leitstelle bitte: ' + what + '. Ich weiß nicht, ob ich noch lange fahren kann.',
          tip: 'Ein Fahrer, der sich nicht gut fühlt, ist ein Sicherheitsrisiko. Springer sind genau für solche Fälle da.',
          dl: 4, opts: [
            { t: 'Springer löst an der nächsten Haltestelle ab', info: '👤 −1 Springer · 💶 90 € · ⏱ 4 min Halt', need: () => S.springer > 0, q: 'good', run() { S.springer--; SIM.pay(90, 'Springer'); b.holdAt = at; b.holdMin = 4; SIM.pers(2); S.jobs.push({ at: S.t + 6, fn: () => { if (S.buses.includes(b)) b.drv = SIM.name(); } }); return 'Springer fährt zur Haltestelle ' + INC.stopName(at) + ', der Kollege geht nach Hause.'; } },
            { t: 'Wagen einrücken lassen', info: '🙁 Umlauf fällt aus · 🙂 Personal +2', q: 'ok', run() { SIM.pullIn(b, true); INC.ausfall(b, 'Erkrankung des Fahrpersonals'); SIM.zuf(-4, 'Ausfall'); SIM.pers(2); return 'Wagen ' + b.no + ' rückt ein, der Fahrer geht zum Arzt.'; } },
            { t: '„Halt bitte bis zur Endstelle durch“', info: '⚠️ riskant · 😟 Personal −6', q: 'bad', def: true, run() { SIM.pers(-6, 'Fahrer krank weitergeschickt'); if (SIM.rnd() < 0.35) S.jobs.push({ at: S.t + 6, fn: () => { if (!S.buses.includes(b) || b.inc) return; INC.funk('Wagen ' + b.no, 'Es geht nicht mehr, ich muss anhalten.'); INC.freeze(b); INC.release(b, 15); SIM.zuf(-5, 'Fahrt abgebrochen'); SIM.pers(-4); } }); return 'Der Fahrer quält sich weiter.'; } },
          ],
        };
      },
    },
    falschparker: {
      w: 0.6, ic: '🚙', urg: 1,
      gen() {
        const segs = []; for (const id of S.active) for (const g of GEO.lines[id].segs) if (!SIM.blocked(g.a, g.b)) segs.push(g);
        const g = SIM.pick(segs); if (!g) return null;
        const blk = { why: 'Falschparker', a: g.a, b: g.b, until: S.t + 22, mode: 'wait', extra: 0 }; S.blocks.push(blk);
        const what = SIM.pick(['Ein Lieferwagen steht in zweiter Reihe', 'Ein SUV parkt mitten in der Kurve', 'Ein Umzugswagen blockiert die Busspur', 'Ein Falschparker steht in der Haltestellenbucht']);
        return {
          seg: g, title: 'Falschparker: kein Durchkommen', sub: INC.stopName(g.a) + ' – ' + INC.stopName(g.b),
          funk: 'Wagen-Meldung: ' + what + ' zwischen ' + INC.stopName(g.a) + ' und ' + INC.stopName(g.b) + '. Ich komme nicht vorbei, hinter mir staut es sich.',
          tip: 'Solange niemand den Wagen wegbringt, stehen alle Busse an dieser Stelle. Abschleppen ist schnell, aber kostet.',
          dl: 3, opts: [
            { t: 'Ordnungsamt und Abschleppdienst', info: '💶 90 € · ⏱ in ca. 6 min frei', q: 'good', run() { SIM.pay(90, 'Abschleppen'); blk.until = S.t + 6; return 'Abschleppwagen ist bestellt.'; } },
            { t: 'Umleitung um die Stelle', info: '💶 20 € · ⏱ +3 min je Fahrt für 25 min', q: 'ok', run() { SIM.pay(20, 'Umleitung'); blk.mode = 'detour'; blk.extra = 3; blk.until = S.t + 25; for (const b of S.buses) if (b.st === 'block' && b.blk === blk) { b.blk = null; SIM.depart(b, true); } return 'Die Busse fahren um den Falschparker herum.'; } },
            { t: 'Fahrer soll vorsichtig vorbeirangieren', info: '🎲 klappt meistens · sonst Spiegel ab', q: 'ok', run() { if (SIM.rnd() < 0.65) { blk.until = S.t; return 'Passt – mit zwei Zentimetern Luft.'; } blk.until = S.t + 10; SIM.pay(180, 'Spiegel ab'); SIM.pers(-3, 'Schaden beim Rangieren'); SND.crash(); return 'Kratzer und Spiegel ab – das wird teuer.'; } },
            { t: 'Abwarten', hidden: true, q: 'bad', def: true, run() { SIM.zuf(-2, 'Busse stehen'); return 'Die Busse warten, bis der Fahrer des Wagens zurückkommt.'; } },
          ],
        };
      },
    },
    heizung: {
      w: 0.45, ic: '🌡️', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const cold = (S.weather === 'schnee' || S.weather === 'eis' || S.shift.ice) && !S.shift.hot;
        const end = b.dir > 0 ? LINES[b.L].st[LINES[b.L].st.length - 1] : LINES[b.L].st[0];
        return {
          bus: b, title: (cold ? 'Heizung' : 'Klimaanlage') + ' ausgefallen', sub: 'Wagen ' + b.no + ' · Linie ' + b.L,
          funk: 'Wagen ' + b.no + ': ' + (cold ? 'Die Heizung ist ausgefallen, die Scheiben frieren innen zu, die Fahrgäste frieren.' : 'Die Klimaanlage ist ausgefallen, drinnen sind es über 35 Grad, die Fahrgäste beschweren sich.'),
          tip: 'Ein Bus ohne ' + (cold ? 'Heizung' : 'Klimaanlage') + ' verärgert jeden Fahrgast, der einsteigt. Ein Tausch an der Endstelle löst es sauber.',
          dl: 5, opts: [
            { t: 'Wagen an der Endstelle tauschen', info: '🚌 −1 Reserve (kommt zurück) · 💶 180 €', need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(180, 'Fahrzeugtausch'); b.holdAt = end; b.holdMin = 3; S.jobs.push({ at: S.t + 2, fn: () => { b.no = SIM.wagen(); } }); INC.repaired(b); return 'Tauschwagen fährt zur Endstelle ' + INC.stopName(end) + '.'; } },
            INC.adOpt(b, 5, 'Sicherung getauscht, läuft wieder', null, 0.75),
            { t: 'Werkstatt an der Endstelle', info: '💶 70 € · ⏱ 10 min Halt an der Endstelle', q: 'ok', run() { SIM.pay(70, 'Werkstatt'); b.holdAt = end; b.holdMin = 10; SIM.zuf(-1); return 'Die Werkstatt wartet an der Endstelle ' + INC.stopName(end) + '.'; } },
            { t: cold ? 'Weiterfahren, Fahrgäste informieren' : 'Weiterfahren, Fenster auf', info: '🙁 Zufriedenheit −4 · 😐 Personal −2', q: 'bad', def: true, run() { SIM.zuf(-4, cold ? 'Kalter Bus' : 'Hitze im Bus'); SIM.pers(-2); return 'Wagen ' + b.no + ' fährt weiter – ungemütlich.'; } },
          ],
        };
      },
    },
    rampe: {
      w: 0.45, ic: '♿', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null; const at = INC.hereStop(b);
        return {
          bus: b, title: 'Rampe klemmt', sub: 'Wagen ' + b.no + ' · ' + INC.stopName(at),
          funk: 'Wagen ' + b.no + ': An der Haltestelle ' + INC.stopName(at) + ' wartet ein Fahrgast im Rollstuhl, und meine Rampe fährt nicht aus.',
          tip: 'Niemand soll an der Haltestelle stehen bleiben. Die Rampe von Hand auszuklappen kostet ein paar Minuten.',
          dl: 4, opts: [
            { t: 'Rampe von Hand ausklappen', info: '⏱ Wagen +4 min · 🙂 +2', q: 'good', run() { b.holdAt = at; b.holdMin = 4; SIM.zuf(2, 'Fahrgast mitgenommen'); return 'Der Fahrer klappt die Rampe von Hand aus.'; } },
            { t: 'Taxi auf Kosten des Betriebs', info: '💶 60 € · 🙂 +3', q: 'good', run() { SIM.pay(60, 'Taxi'); SIM.zuf(3, 'Taxi bestellt'); return 'Ein Taxi holt den Fahrgast ab.'; } },
            { t: 'Der Folgebus soll ihn mitnehmen', info: '🙁 −2 · Fahrgast wartet', q: 'ok', run() { SIM.zuf(-2); return 'Der Fahrgast wartet auf den nächsten Bus.'; } },
            { t: 'Keine Antwort', hidden: true, q: 'bad', def: true, run() { SIM.zuf(-5, 'Fahrgast stehen gelassen'); return 'Der Fahrgast bleibt an der Haltestelle stehen.'; } },
          ],
        };
      },
    },
    tier: {
      w: 0.35, ic: '🦆', urg: 0, snd: 'quack',
      gen() {
        const b = SIM.pick(INC.candidates(x => x.st === 'run')); if (!b) return null; const wh = INC.where(b); INC.freeze(b);
        const t = SIM.pick([['🦆', 'Eine Entenfamilie überquert gemächlich die Fahrbahn'], ['🦢', 'Ein Schwan verteidigt die Straße und faucht den Bus an'], ['🐴', 'Ein Pony ist von der Koppel ausgebüxt und steht vor dem Bus'], ['🐗', 'Eine Wildschweinrotte wühlt auf dem Grünstreifen'], ['🐕', 'Ein Hund ohne Herrchen ist eingestiegen und will nicht mehr raus']]);
        return {
          bus: b, ic: t[0], title: 'Tiere im Weg', sub: 'Wagen ' + b.no + ' · ' + wh,
          funk: 'Wagen ' + b.no + ': ' + t[1] + '. Ich stehe ' + wh + '.',
          tip: 'Geduld zahlt sich aus – und die Fahrgäste filmen ohnehin alles.',
          dl: 4, opts: [
            { t: 'Geduldig warten', info: '⏱ Wagen steht ca. 3 min · 🙂 +1', q: 'good', run() { INC.release(b, 3); SIM.zuf(1); return 'Alle warten – ein paar Fahrgäste machen Fotos.'; } },
            { t: 'Tierrettung anrufen', info: '💶 40 € · ⏱ Wagen steht ca. 6 min', q: 'ok', run() { SIM.pay(40, 'Tierrettung'); INC.release(b, 6); SIM.zuf(1); return 'Die Tierrettung kümmert sich.'; } },
            { t: 'Hupen und vorsichtig vorbei', info: '⏱ sofort weiter · 🙁 −1', q: 'ok', run() { INC.release(b, 0.3); SND.horn(); SIM.zuf(-1); return 'Hup! Der Weg ist frei.'; } },
            { t: 'Keine Antwort', hidden: true, q: 'bad', def: true, run() { INC.release(b, 8); return 'Der Fahrer wartet, bis sich die Lage von selbst klärt.'; } },
          ],
        };
      },
    },
    koffer: {
      w: 0.3, ic: '🧳', urg: 3, snd: 'siren',
      gen() {
        const st = SIM.pick(Object.keys(S.served).filter(k => ST[k].big || ST[k].rail)) || SIM.pick(Object.keys(S.served)); if (!st) return null;
        const segs = []; for (const id of S.active) for (const g of GEO.lines[id].segs) if (g.a === st || g.b === st) segs.push(g);
        return {
          stop: st, title: 'Herrenloser Koffer', sub: 'Haltestelle ' + INC.stopName(st),
          funk: 'Wagen-Meldung von der Haltestelle ' + INC.stopName(st) + ': Da steht ein Koffer, keiner weiß, wem er gehört. Fahrgäste sind beunruhigt.',
          tip: 'Bei verdächtigen Gegenständen entscheidet die Polizei. Die Haltestelle wird gesperrt und umfahren – sicher ist sicher.',
          dl: 2.5, opts: [
            { t: 'Polizei rufen, Haltestelle sperren', info: '⏱ +3 min je Fahrt für ca. 25 min · 🙂 sicher', q: 'good', run() { SND.siren(); for (const g of segs) S.blocks.push({ why: 'Polizeieinsatz', a: g.a, b: g.b, until: S.t + 25, mode: 'detour', extra: 3 }); SIM.pers(2); S.jobs.push({ at: S.t + 24, fn: () => INC.funk('Polizei', 'Entwarnung an der Haltestelle ' + INC.stopName(st) + ': Im Koffer war nur Wäsche.') }); return 'Polizei ist alarmiert, die Busse fahren um die Haltestelle herum.'; } },
            { t: 'Fahrer soll nachsehen', info: '⚠️ gefährlich', q: 'bad', run() { if (SIM.rnd() < 0.8) { SIM.pers(-6, 'Fahrer in Gefahr gebracht'); return 'Nur ein vergessener Koffer – aber das hätte schiefgehen können.'; } SIM.pers(-10, 'Fahrer in Gefahr gebracht'); SIM.zuf(-6, 'Panik an der Haltestelle'); for (const g of segs) S.blocks.push({ why: 'Polizeieinsatz', a: g.a, b: g.b, until: S.t + 30, mode: 'wait', extra: 0 }); return 'Panik an der Haltestelle – jetzt sperrt die Polizei alles.'; } },
            { t: 'Keine Antwort', hidden: true, q: 'bad', def: true, run() { SIM.zuf(-4, 'Haltestelle evakuiert'); for (const g of segs) S.blocks.push({ why: 'Polizeieinsatz', a: g.a, b: g.b, until: S.t + 20, mode: 'wait', extra: 0 }); return 'Die Polizei hat die Haltestelle ohne uns gesperrt – die Busse stehen.'; } },
          ],
        };
      },
    },
    kontrolle: {
      w: 0.4, ic: '🎫', urg: 0, snd: 'phone',
      gen() {
        const ls = S.active.map(id => ({ id, n: S.buses.filter(b => b.L === +id).reduce((a, b) => a + b.load, 0) })).sort((a, b) => b.n - a.n).slice(0, 2);
        if (!ls.length) return null;
        return {
          title: 'Prüfdienst fragt nach Einsatz', sub: 'Fahrausweiskontrolle – wo heute?',
          funk: 'Prüfdienst an Leitstelle: Wir sind zu viert und einsatzbereit. Auf welcher Linie sollen wir heute kontrollieren?',
          tip: 'Kontrollen bringen Geld ins Budget – volle Linien bringen mehr. Ein bisschen nervt es die Fahrgäste aber.',
          dl: 6, opts: ls.map(l => { const inc = Math.round(80 + l.n * 1.6); return { t: 'Linie ' + l.id + ' kontrollieren', info: '💶 ca. +' + inc + ' € · 🙁 −1', q: 'good', run() { S.jobs.push({ at: S.t + 15, fn: () => { const got = Math.round(inc * (0.7 + SIM.rnd() * 0.6)); SIM.pay(-got, 'Kontrolle'); SND.cash(); INC.funk('Prüfdienst', 'Kontrolle auf Linie ' + l.id + ' beendet: ' + got + ' Euro an erhöhten Beförderungsentgelten.'); } }); SIM.zuf(-1); return 'Der Prüfdienst steigt auf Linie ' + l.id + ' zu.'; } }; })
            .concat([{ t: 'Heute keine Kontrollen', info: '🙂 Fahrgäste haben ihre Ruhe', q: 'ok', def: true, run() { return 'Der Prüfdienst macht Innendienst.'; } }]),
        };
      },
    },
    presse: {
      w: 0.25, ic: '🎤', urg: 1, snd: 'phone',
      gen() {
        const who = SIM.pick(['Lokalradio', 'Lokalzeitung', 'Regionalfernsehen', 'Ein Stadtmagazin']);
        return {
          title: who + ' will ein Statement', sub: 'Thema: Wie läuft der Busverkehr heute?',
          funk: 'Pressestelle an Leitstelle: ' + who + ' fragt, wie der Betrieb heute läuft – live in zehn Minuten.',
          tip: 'Läuft es gut, macht ein Interview Werbung. Läuft es schlecht, wird es peinlich. Schau auf deine Pünktlichkeit.',
          dl: 5, opts: [
            { t: 'Interview geben', info: 'Pünktlichkeit jetzt: ' + Math.round(S.kpi.punct * 100) + ' % · 🎲 gut über 85 %', q: S.kpi.punct > 0.85 ? 'good' : 'ok', run() { const ok = S.kpi.punct > 0.85; SIM.zuf(ok ? 5 : -3, ok ? 'Gutes Interview' : 'Peinliches Interview'); return ok ? 'Das Interview kam gut an – die Stadt ist zufrieden.' : 'Die Moderatorin hatte viele Fragen zu den Verspätungen …'; } },
            { t: 'An die Pressestelle verweisen', info: 'kein Risiko', q: 'ok', def: true, run() { return 'Die Pressestelle übernimmt.'; } },
          ],
        };
      },
    },
    kleinrep: {
      w: 0.8, ic: '🛠️', urg: 1,
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const K = SIM.pick([
          { t: 'Fahrscheindrucker spinnt', f: 'Der Fahrscheindrucker druckt nur noch Hieroglyphen, ich kann keine Tickets verkaufen.', fix: 3, ok: 'Drucker neu gestartet und Papierrolle getauscht', bad: () => { b.noFare = true; }, good: () => { b.noFare = false; }, eff: '💶 keine Fahrgeldeinnahmen in diesem Bus' },
          { t: 'Zielanzeige falsch', f: 'Meine Zielanzeige zeigt „Betriebsfahrt“, die Leute steigen nicht ein.', fix: 3, ok: 'Zielanzeige neu programmiert', bad: () => { b.cap = Math.round(b.cap * 0.6); }, good: () => { b.cap = VEHCAP[b.veh]; }, eff: '🙁 viele Fahrgäste lassen den Bus fahren' },
          { t: 'Entwerter defekt', f: 'Beide Entwerter sind tot, die Fahrgäste kommen alle nach vorne.', fix: 3, ok: 'Entwerter wieder in Betrieb', bad: () => { b.door = Math.min(b.door, 0.7); }, good: () => { b.door = 1; }, eff: '⏱ Halte dauern länger' },
          { t: 'Funkgerät rauscht', f: '… Leitstelle … hören Sie … Funk … nur Rauschen …', fix: 3, ok: 'Antennenkabel wieder fest', bad: () => { SIM.pers(-3, 'Fahrer ohne Funk'); }, good: () => {}, eff: '😟 Fahrer ist nicht erreichbar' },
          { t: 'Außenspiegel locker', f: 'Mein rechter Außenspiegel klappt bei jeder Kurve weg.', fix: 4, ok: 'Spiegel festgezogen', bad: () => { b.late += 2; SIM.pers(-2, 'Unsicher unterwegs'); }, good: () => {}, eff: '⚠️ langsam und unsicher' },
          { t: 'Kinderwagenplatz-Klappe klemmt', f: 'Die Klappsitze am Kinderwagenplatz lassen sich nicht hochklappen, die Eltern kommen nicht rein.', fix: 3, ok: 'Klappsitze gelöst', bad: () => { SIM.zuf(-3, 'Kein Platz für Kinderwagen'); }, good: () => {}, eff: '🙁 Eltern mit Kinderwagen bleiben stehen' },
        ]);
        return {
          bus: b, title: K.t, sub: 'Wagen ' + b.no + ' · Linie ' + b.L,
          funk: 'Wagen ' + b.no + ': ' + K.f,
          tip: 'Kleine Reparaturen erledigt der Verkehrsmeister im Außendienst direkt an der Haltestelle – schneller und billiger als die Werkstatt.',
          dl: 5, opts: [
            INC.adOpt(b, K.fix, K.ok, K.good),
            { t: 'Fahrer soll es selbst versuchen', info: '🎲 klappt manchmal · ⏱ Wagen +2 min', q: 'ok', run() { b.holdAt = INC.hereStop(b); b.holdMin = 2; if (SIM.rnd() < 0.45) { K.good(); return 'Aus- und wieder eingeschaltet – läuft!'; } K.bad(); return 'Hat nicht geklappt. ' + K.eff + '.'; } },
            { t: 'So weiterfahren bis Schichtende', info: K.eff, q: 'bad', def: true, run() { K.bad(); return 'Wagen ' + b.no + ' fährt so weiter.'; } },
          ],
        };
      },
    },
    charter: {
      w: 0.35, ic: '🚌', urg: 0, snd: 'phone',
      gen() {
        if (S.reserve < 1) return null;
        const who = SIM.pick(['Eine Schulklasse', 'Eine Hochzeitsgesellschaft', 'Der Seniorenverein', 'Ein Fußballverein', 'Ein Firmenkunde', 'Ein Chor']);
        const mins = SIM.pick([60, 90, 120]), price = Math.round((260 + mins * 2.6 + SIM.rnd() * 120) / 10) * 10;
        return {
          title: 'Anfrage: Sonderfahrt', sub: who + ' · ' + mins + ' min · ' + price + ' €',
          funk: 'Vertrieb an Leitstelle: ' + who + ' möchte kurzfristig einen Bus mit Fahrer für ' + mins + ' Minuten mieten und zahlt ' + price + ' Euro. Haben wir einen frei?',
          tip: 'Sonderfahrten bringen Geld – aber der Bus fehlt dir so lange als Reserve. Mit nur einem Reservebus ist das riskant.',
          dl: 6, opts: [
            { t: 'Reservebus vermieten', info: '💶 +' + price + ' € · 🚌 −1 Reserve für ' + mins + ' min', need: () => S.reserve > 0, q: S.reserve >= 2 ? 'good' : 'ok', run() { S.reserve--; SIM.pay(-price, 'Sonderfahrt'); SND.cash(); S.jobs.push({ at: S.t + mins, fn: () => { S.reserve++; INC.funk('Disposition', 'Der Sonderbus ist zurück im Betriebshof.'); } }); return 'Der Sonderbus fährt raus – ' + price + ' Euro für die Kasse.'; } },
            { t: 'Ablehnen – wir brauchen die Reserve', info: 'sicher', q: 'ok', def: true, run() { return 'Die Anfrage ist abgelehnt.'; } },
          ],
        };
      },
    },
    werbung: {
      w: 0.2, ic: '🎨', urg: 0, snd: 'phone',
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null;
        const who = SIM.pick(['Ein Möbelhaus', 'Die Stadtwerbung', 'Ein Radiosender', 'Ein Fitnessstudio', 'Ein Zoo']), price = Math.round((300 + SIM.rnd() * 200) / 10) * 10;
        const end = b.dir > 0 ? LINES[b.L].st[LINES[b.L].st.length - 1] : LINES[b.L].st[0];
        return {
          bus: b, title: 'Werbepartner zahlt ' + price + ' €', sub: 'Wagen ' + b.no + ' soll heute noch beklebt werden',
          funk: 'Marketing an Leitstelle: ' + who + ' zahlt ' + price + ' Euro, wenn Wagen ' + b.no + ' heute noch eine Werbefolie bekommt. Dafür muss er 20 Minuten in die Werkstatt.',
          tip: 'Geld verdienen kostet hier Takt oder Reserve. Ein Tausch mit einem Reservebus hält die Linie stabil.',
          dl: 6, opts: [
            { t: 'Ja – ein Reservebus übernimmt so lange', info: '💶 +' + price + ' € · 🚌 −1 Reserve für 25 min', need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(-price, 'Werbung'); SND.cash(); S.jobs.push({ at: S.t + 25, fn: () => { S.reserve++; } }); return 'Wagen ' + b.no + ' wird beklebt, ein Reservebus übernimmt.'; } },
            { t: 'Ja – Wagen pausiert 20 min an der Endstelle', info: '💶 +' + price + ' € · ⏱ Wagen +20 min', q: 'ok', run() { SIM.pay(-price, 'Werbung'); SND.cash(); b.holdAt = end; b.holdMin = 20; return 'Wagen ' + b.no + ' fährt nach ' + INC.stopName(end) + ' zum Bekleben.'; } },
            { t: 'Heute nicht', info: 'kein Geld, kein Risiko', q: 'ok', def: true, run() { return 'Marketing fragt nächste Woche wieder.'; } },
          ],
        };
      },
    },
  },

  // Option: Verkehrsmeister im Außendienst repariert an der nächsten Haltestelle
  adOpt(b, fix, ok, fn, chance) {
    const at = INC.hereStop(b), eta = SIM.adEta(at);
    return { t: 'Verkehrsmeister im Außendienst schicken', info: '🚗 ca. ' + INC.min(eta) + ' Anfahrt · ⏱ Wagen hält ca. ' + fix + ' min · 💶 20 €' + (chance ? ' · klappt meistens' : ''), need: () => !!SIM.adFree(), q: 'good', run() {
      SIM.pay(20, 'Außendienst'); const u = SIM.adFree(); const who = u ? u.name : 'Außendienst';
      SIM.adSend(b, at, fix, () => { if (!S.buses.includes(b)) return; if (chance && SIM.rnd() > chance) { INC.funk('Außendienst ' + who, 'Wagen ' + b.no + ': Das krieg ich hier nicht hin, der muss in die Werkstatt.'); return; } if (fn) fn(); INC.funk('Außendienst ' + who, 'Wagen ' + b.no + ': ' + ok + '. Er kann weiter.'); });
      return 'Verkehrsmeister ' + who + ' fährt zur Haltestelle ' + INC.stopName(at) + '.'; } };
  },
  ausfall(b, why) { S.stats.ausfall++; S.ausfallLog.push({ t: S.t, L: b.L, why }); if (S.onAusfall) S.onAusfall(b.L, why); },
  // abgeschleppter Wagen kommt repariert in den Betriebshof zurück
  repaired(b) { S.jobs.push({ at: S.t + (S.werkstatt ? 20 + SIM.rnd() * 10 : 40 + SIM.rnd() * 20), fn: () => { S.reserve++; INC.funk('Werkstatt', 'Wagen ' + b.no + ' ist repariert und steht wieder als Reserve im Betriebshof.'); } }); },
  // ---------------------------------------------------------------- Verwaltung
  add(type, arg) {
    const T = INC.T[type]; if (!T) return null;
    const d = T.gen(arg); if (!d) return null;
    const i = Object.assign({ id: ++S.seq, type, ic: T.ic, urg: T.urg, created: S.t }, d); if (!i.ic) i.ic = T.ic;
    i.deadline = S.t + (d.dl || 4) * (S.shift.tut ? 1.8 : 1);
    if (i.bus) i.bus.inc = i;
    S.inc.push(i);
    INC.funk(i.funk.split(':')[0], i.funk.slice(i.funk.indexOf(':') + 1).trim(), true);
    if (T.snd) i.snd = T.snd;
    if (S.onIncident) S.onIncident(i);
    return i;
  },
  pos(i) {
    if (i.bus && S.buses.includes(i.bus)) return { x: i.bus.x, y: i.bus.y };
    if (i.stop) return ST[i.stop];
    if (i.seg) return { x: (i.seg.p0.x + i.seg.p1.x) / 2, y: (i.seg.p0.y + i.seg.p1.y) / 2 };
    return { x: MW / 2, y: MH / 2 };
  },
  choose(i, o) {
    if (!S.inc.includes(i)) return;
    S.inc.splice(S.inc.indexOf(i), 1); if (i.bus) i.bus.inc = null;
    const txt = o.run(); S.stats.solved++;
    if (o.q === 'good') S.stats.good++; else if (o.q === 'bad') S.stats.bad++;
    INC.funk('Leitstelle', txt);
    if (S.onSolved) S.onSolved(i, o, txt);
  },
  expire(i) {
    const o = i.opts.find(x => x.def) || i.opts[i.opts.length - 1];
    S.inc.splice(S.inc.indexOf(i), 1); if (i.bus) i.bus.inc = null;
    S.stats.missed++; SIM.pers(-2);
    const txt = o.run(); S.stats.bad++;
    INC.funk('Leitstelle', 'Keine Entscheidung – ' + txt);
    if (S.onSolved) S.onSolved(i, o, txt, true);
  },
  step() {
    for (const i of S.inc.slice()) if (S.t >= i.deadline) INC.expire(i);
    // geplante Ereignisse der Schicht
    for (const e of S.events) if (!e.done && S.t >= e.at * 60) { e.done = true; const i = INC.add('andrang', e); if (i && S.onEvent) S.onEvent(i); }
    if (S.t < S.nextInc) return;
    const open = S.inc.length, h = (S.t - S.shift.from * 60) / 60;
    let rate = S.shift.rate; if (S.shift.endless) rate = Math.max(2.2, rate - h * 0.55);
    if (open >= 4) { S.nextInc = S.t + 2; return; }
    S.nextInc = S.t + rate * (0.6 + SIM.rnd() * 0.8);
    if (S.tut) { const seq = ['defekt', 'anschluss', 'sperrung', 'abloesung', 'andrang']; S.tutN = (S.tutN || 0); if (S.tutN < seq.length) { if (INC.add(seq[S.tutN])) S.tutN++; return; } }
    const pool = []; for (const k in INC.T) { let w = INC.T[k].w; if (S.shift.incw && S.shift.incw[k] != null) w *= S.shift.incw[k]; if (k === 'glatt' && !(S.weather === 'schnee' || S.shift.ice)) w = 0; if (k === 'voll' && !S.buses.some(b => b.full)) w *= 0.2; pool.push([k, w]); }
    let r = SIM.rnd() * pool.reduce((s, p) => s + p[1], 0);
    for (const [k, w] of pool) { if ((r -= w) <= 0) { INC.add(k); break; } }
  },
};
