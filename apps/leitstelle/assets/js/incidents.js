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
  travel(stopKey) { const s = ST[stopKey]; return Math.hypot(s.x - DEPOT.x, s.y - DEPOT.y) / 55 + 2; },
  funk(who, txt, speak) { S.log.unshift({ t: S.t, who, txt }); if (S.log.length > 40) S.log.pop(); if (S.onFunk) S.onFunk(who, txt, speak); },

  // ---------------------------------------------------------------- Arten
  T: {
    defekt: {
      w: 1.3, ic: '🔧', urg: 2,
      gen(again) {
        const b = again || SIM.pick(INC.candidates()); if (!b) return null;
        const what = SIM.pick(['Motorwarnleuchte, Leistung weg', 'Bremsdruck fällt ab', 'Kühlwasser kocht über', 'Getriebe schaltet nicht mehr', 'Plattfuß hinten links', 'Batterie leer, nichts geht mehr']);
        if (!again) INC.freeze(b); b.st = 'defect';
        const next = INC.hereStop(b), t = INC.travel(next);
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
            !again && { t: 'Werkstattwagen: vor Ort reparieren', info: '💶 120 € · ⏱ 12 min · Erfolg ca. 60 %', q: 'ok', run() {
              SIM.pay(120, 'Werkstatt');
              S.jobs.push({ at: S.t + 12, fn: () => { if (!S.buses.includes(b)) return; if (SIM.rnd() < 0.6) { b.st = 'hold'; b.holdT = 0.01; INC.funk('Werkstatt', 'Wagen ' + b.no + ' läuft wieder, fährt weiter.'); SIM.zuf(1); } else INC.add('defekt', b); } });
              return 'Werkstattwagen fährt raus – Ergebnis in etwa 12 Minuten.'; } },
            { t: 'Fahrgäste in den Folgebus, abschleppen', info: '💶 150 € · Umlauf fällt aus', q: 'ok', run() {
              SIM.pay(150, 'Abschleppen'); const f = SIM.followBus(b); INC.repaired(b);
              S.jobs.push({ at: S.t + 4, fn: () => { if (f && S.buses.includes(f)) { f.load = Math.min(f.cap + 20, f.load + b.load); } SIM.removeBus(b); } });
              S.stats.ausfall++; SIM.zuf(-3, 'Ausfall');
              return 'Abschleppdienst ist bestellt, der Folgebus nimmt die Fahrgäste mit.'; } },
            { t: 'Abwarten', info: 'Fahrgäste sitzen fest', q: 'bad', def: true, run() {
              S.jobs.push({ at: S.t + 25, fn: () => { if (S.buses.includes(b)) { SIM.removeBus(b); S.stats.ausfall++; SIM.zuf(-6, 'Fahrgäste saßen fest'); } } });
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
            { t: 'Fahrer um eine Überstunde bitten', info: '😐 Personal −7 · 💶 60 €', q: 'ok', run() { SIM.pay(60, 'Überstunde'); SIM.pers(-7, 'Überstunde'); if (SIM.rnd() < 0.2) { S.jobs.push({ at: S.t + 3, fn: () => { INC.funk('Wagen ' + b.no, 'Sorry, ich kann heute echt nicht länger. Ich rücke ein.'); if (S.buses.includes(b)) { SIM.pullIn(b); S.stats.ausfall++; SIM.zuf(-4, 'Ausfall'); } } }); } else INC.funk('Wagen ' + b.no, 'Na gut, ich mach noch eine Runde.'); return 'Gefragt – mal sehen, ob er mitmacht.'; } },
            { t: 'Umlauf ausfallen lassen', info: '🙁 Zufriedenheit −5 · Lücke im Takt', q: 'bad', def: true, run() { b.holdAt = null; S.jobs.push({ at: S.t + 2, fn: () => { if (S.buses.includes(b)) SIM.pullIn(b); } }); S.stats.ausfall++; SIM.zuf(-5, 'Ausfall'); return 'Wagen ' + b.no + ' rückt ein, der Umlauf fällt aus.'; } },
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
            { t: 'Umleitung einrichten', info: '⏱ +5 min je Fahrt · 💶 40 €', q: 'good', run() { SIM.pay(40, 'Umleitung'); S.blocks.push({ a: g.a, b: g.b, until: S.t + dur, mode: 'detour', extra: 5 }); return 'Umleitung ist eingerichtet, die Fahrer sind informiert.'; } },
            { t: 'Umleitung mit Ersatzhaltestelle und Durchsage', info: '⏱ +6 min je Fahrt · 💶 120 € · 🙂 Fahrgäste informiert', q: 'good', run() { SIM.pay(120, 'Ersatzhaltestelle'); SIM.zuf(2, 'Gut informiert'); S.blocks.push({ a: g.a, b: g.b, until: S.t + dur, mode: 'detour', extra: 6 }); return 'Ersatzhaltestelle ist eingerichtet, Durchsagen laufen.'; } },
            { t: 'Busse vor der Sperrung warten lassen', info: 'kostet nichts · Busse stehen bis zur Freigabe', q: 'bad', def: true, run() { S.blocks.push({ a: g.a, b: g.b, until: S.t + dur, mode: 'wait', extra: 0 }); return 'Die Busse warten vor der Sperrung.'; } },
          ],
        };
      },
    },
    anschluss: {
      w: 0.9, ic: '🚆', urg: 1,
      gen() {
        const rail = SIM.pick(['hbf', 'bsb'].filter(s => S.served[s])); if (!rail) return null;
        const b = INC.candidates(x => LINES[x.L].st.includes(rail) && x.st === 'run' && LINES[x.L].st[x.k + x.dir] === rail)[0] || INC.candidates(x => LINES[x.L].st.includes(rail))[0]; if (!b) return null;
        const late = 4 + Math.round(SIM.rnd() * 6), pax = 25 + Math.round(SIM.rnd() * 30), train = SIM.pick(['RE 8 aus Hamburg', 'RE 80 aus Hamburg', 'RB 85 aus Puttgarden', 'IC aus Köln', 'RE 83 aus Kiel', 'RB 86 aus Travemünde']);
        const t = INC.travel(rail);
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
        const why = opt && opt.k === 'fans' ? (n > 120 ? 'Abpfiff an der Lohmühle – die Fans wollen nach Hause' : 'Anpfiff um halb acht – die Fans kommen') : opt && opt.k === 'markt' ? 'Weihnachtsmarkt: die Leute strömen' : opt && opt.k === 'strand' ? 'Regatta vorbei, alle wollen vom Strand weg' : SIM.pick(['Schulschluss am Gymnasium', 'Veranstaltung in der Musik- und Kongresshalle ist zu Ende', 'Kreuzfahrtschiff hat angelegt', 'Konzert ist vorbei', 'Schichtwechsel im Werk']);
        const lines = S.active.filter(id => LINES[id].st.includes(st)); const id = lines.sort((a, b) => LINES[a].takt - LINES[b].takt)[0];
        const t = INC.travel(st);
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
      w: 0.5, ic: '🚑', urg: 3,
      gen() {
        const b = SIM.pick(INC.candidates()); if (!b) return null; INC.freeze(b);
        return {
          bus: b, title: 'Medizinischer Notfall', sub: 'Wagen ' + b.no + ' · Linie ' + b.L + ' ' + INC.where(b),
          funk: 'Wagen ' + b.no + ', dringend! Ein Fahrgast ist zusammengebrochen, ich steh ' + INC.where(b) + '. Ich brauche einen Rettungswagen!',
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
      w: 0.5, ic: '🚨', urg: 2,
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
            { t: 'Mit einer Tür weiterfahren', info: '⏱ Halte dauern länger', q: 'ok', run() { b.door = 0.55; return 'Wagen ' + b.no + ' fährt mit einer Tür weiter.'; } },
            { t: 'Wagen an der Endstelle tauschen', info: '🚌 −1 Reserve · 💶 200 €', need: () => S.reserve > 0, q: 'good', run() { S.reserve--; SIM.pay(200, 'Fahrzeugtausch'); b.door = 0.55; const end = b.dir > 0 ? LINES[b.L].st[LINES[b.L].st.length - 1] : LINES[b.L].st[0]; b.holdAt = end; b.holdMin = 3; S.jobs.push({ at: S.t + 2, fn: () => { b.door = 1; b.no = SIM.wagen(); } }); return 'Tauschwagen fährt zur Endstelle ' + INC.stopName(end) + '.'; } },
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
      w: 0.35, ic: '🎒', urg: 0,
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
  },

  // abgeschleppter Wagen kommt repariert in den Betriebshof zurück
  repaired(b) { S.jobs.push({ at: S.t + 40 + SIM.rnd() * 20, fn: () => { S.reserve++; INC.funk('Werkstatt', 'Wagen ' + b.no + ' ist repariert und steht wieder als Reserve im Betriebshof.'); } }); },
  // ---------------------------------------------------------------- Verwaltung
  add(type, arg) {
    const T = INC.T[type]; if (!T) return null;
    const d = T.gen(arg); if (!d) return null;
    const i = Object.assign({ id: ++S.seq, type, ic: T.ic, urg: T.urg, created: S.t }, d);
    i.deadline = S.t + (d.dl || 4) * (S.shift.tut ? 1.8 : 1);
    if (i.bus) i.bus.inc = i;
    S.inc.push(i);
    INC.funk(i.funk.split(':')[0], i.funk.slice(i.funk.indexOf(':') + 1).trim(), true);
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
    for (const e of S.events) if (!e.done && S.t >= e.at * 60) { e.done = true; INC.add('andrang', e); }
    if (S.t < S.nextInc) return;
    const open = S.inc.length, h = (S.t - S.shift.from * 60) / 60;
    let rate = S.shift.rate; if (S.shift.endless) rate = Math.max(2.2, rate - h * 0.55);
    if (open >= 4) { S.nextInc = S.t + 2; return; }
    S.nextInc = S.t + rate * (0.6 + SIM.rnd() * 0.8);
    if (S.tut) { const seq = ['defekt', 'anschluss', 'sperrung', 'abloesung', 'andrang']; S.tutN = (S.tutN || 0); if (S.tutN < seq.length) { if (INC.add(seq[S.tutN])) S.tutN++; return; } }
    const pool = []; for (const k in INC.T) { let w = INC.T[k].w; if (k === 'glatt' && !(S.weather === 'schnee' || S.shift.ice)) w = 0; if (k === 'voll' && !S.buses.some(b => b.full)) w *= 0.2; pool.push([k, w]); }
    let r = SIM.rnd() * pool.reduce((s, p) => s + p[1], 0);
    for (const [k, w] of pool) { if ((r -= w) <= 0) { INC.add(k); break; } }
  },
};
