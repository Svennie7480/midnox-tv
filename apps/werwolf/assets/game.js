// midnox Werwolf – gemeinsame Daten für Fernseher und Handy
window.WW = (function(){
  const ROLES = {
    werwolf:  {name:'Werwolf',  team:'wolf',  img:'img/role_werwolf.png',
               short:'Fresse nachts mit den anderen Wölfen einen Dorfbewohner.',
               long:'Jede Nacht wählst du mit den anderen Werwölfen ein Opfer. Tagsüber tust du so, als wärst du ein harmloser Dorfbewohner. Ihr gewinnt, wenn ihr genauso viele seid wie die übrigen Dorfbewohner.'},
    dorf:     {name:'Dorfbewohner', team:'dorf', img:'img/role_dorf.png',
               short:'Finde die Werwölfe und stimme sie aus dem Dorf.',
               long:'Du hast keine besonderen Fähigkeiten – nur deinen Verstand. Beobachte, diskutiere und stimme tagsüber gegen die Verdächtigen. Das Dorf gewinnt, wenn alle Werwölfe besiegt sind.'},
    seherin:  {name:'Seherin',  team:'dorf',  img:'img/role_seherin.png',
               short:'Blicke jede Nacht in die Seele eines Mitspielers.',
               long:'Jede Nacht erfährst du die Rolle eines Mitspielers deiner Wahl. Nutze dein Wissen klug – verrätst du dich zu früh, sind die Wölfe hinter dir her.'},
    hexe:     {name:'Hexe',     team:'dorf',  img:'img/role_hexe.png',
               short:'Ein Heiltrank, ein Gifttrank – nutze sie weise.',
               long:'Du siehst jede Nacht das Opfer der Werwölfe. Einmal im Spiel darfst du ein Opfer mit dem Heiltrank retten und einmal mit dem Gifttrank jemanden töten.'},
    jaeger:   {name:'Jäger',    team:'dorf',  img:'img/role_jaeger.png',
               short:'Stirbst du, nimmst du jemanden mit in den Tod.',
               long:'Wenn du stirbst – nachts oder durch die Abstimmung – darfst du mit deinem letzten Pfeil einen Mitspieler deiner Wahl mitnehmen.'},
    amor:     {name:'Amor',     team:'dorf',  img:'img/role_amor.png',
               short:'Verbinde in der ersten Nacht zwei Menschen in Liebe.',
               long:'In der ersten Nacht wählst du zwei Verliebte. Stirbt einer von ihnen, stirbt der andere vor Kummer. Bleiben die beiden als Letzte übrig, gewinnen sie gemeinsam – egal zu welcher Seite sie gehören.'},
    waechter: {name:'Wächter',  team:'dorf',  img:'img/role_waechter.png',
               short:'Beschütze jede Nacht einen Menschen vor den Wölfen.',
               long:'Jede Nacht wählst du einen Mitspieler, den du vor dem Angriff der Werwölfe beschützt. Du darfst nicht zweimal hintereinander dieselbe Person schützen.'},
    dorfdepp: {name:'Dorfdepp', team:'dorf',  img:'img/role_dorfdepp.png',
               short:'Wird er verbannt, lacht das Dorf – und lässt ihn leben.',
               long:'Wirst du per Abstimmung verbannt, erkennt das Dorf seinen Irrtum: Du bleibst am Leben, darfst aber nie wieder abstimmen. Fressen dich die Wölfe, stirbst du ganz normal.'},
    ritter:   {name:'Ritter',   team:'dorf',  img:'img/role_ritter.png',
               short:'Fressen ihn die Wölfe, stirbt einer von ihnen am Wundbrand.',
               long:'Du trägst ein rostiges Schwert. Fressen dich die Werwölfe, verletzt du einen von ihnen – er stirbt in der folgenden Nacht am Wundbrand.'},
    grossmutter:{name:'Großmutter', team:'dorf', img:'img/role_grossmutter.png',
               short:'Zäh wie Leder – den ersten Wolfsangriff übersteht sie.',
               long:'Du hast schon viel erlebt: Den ersten Angriff der Werwölfe überlebst du, ohne dass jemand davon erfährt. Erst beim zweiten Mal erwischen sie dich. Gift und Abstimmung wirken sofort.'},
    weisswolf:{name:'Weißer Werwolf', team:'solo', img:'img/role_weisswolf.png',
               short:'Jagt mit dem Rudel – und frisst jede zweite Nacht selbst einen Wolf.',
               long:'Du wachst mit den Werwölfen auf, und sie halten dich für einen von ihnen. In jeder zweiten Nacht darfst du zusätzlich allein einen Werwolf fressen. Du gewinnst nur, wenn du als Allerletzter übrig bleibst.'}
  };
  const SPECIAL = ['seherin','hexe','jaeger','amor','waechter','dorfdepp','ritter','grossmutter','weisswolf'];
  const wolfish = r => r === 'werwolf' || r === 'weisswolf';
  const COLORS = ['#e8a33d','#5aa9e6','#e05d5d','#7bc96f','#b07ae8','#e87ab8','#4fc1b5','#d9c45a','#8a9bff','#f08a5d','#6fd1e8','#c9e86f','#e8746f','#a78bfa','#f2b5d4','#9be89b','#ffd28a','#7fb2ff'];
  // Empfohlene Besetzung je Spielerzahl
  function suggest(n){
    return {wolves: n<=6?1:(n<=11?2:3), seherin:n>=5, hexe:n>=6, jaeger:n>=7, amor:n>=8, waechter:n>=9, dorfdepp:n>=10, ritter:n>=11, grossmutter:n>=12, weisswolf:n>=14};
  }
  return {ROLES, SPECIAL, COLORS, suggest, wolfish};
})();
