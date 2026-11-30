<?php
/* midnox Preise – Angebots-Server (eine Datei). Speichert Angebote in SQLite, liefert Suche/Top-Deals/Preisverlauf/Alarm-Abgleich.
   Einrichten: Datei hochladen, im Browser  index.php?a=setup  aufrufen -> zeigt EINMALIG den Import-Schluessel. */
declare(strict_types=1);
mb_internal_encoding('UTF-8');
const DATA = __DIR__ . '/data';
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-Token');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

function out($v, int $code = 200): void { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $m, int $c = 400): void { out(['error' => $m], $c); }

if (!is_dir(DATA)) { @mkdir(DATA, 0755, true); }
if (!file_exists(DATA . '/.htaccess')) { @file_put_contents(DATA . '/.htaccess', "Require all denied\nDeny from all\n"); }
if (!file_exists(DATA . '/index.html')) { @file_put_contents(DATA . '/index.html', ''); }

$cfgFile = DATA . '/cfg.php';
function cfg(): array { global $cfgFile; if (!file_exists($cfgFile)) return []; $j = json_decode(substr((string)file_get_contents($cfgFile), 14), true); return is_array($j) ? $j : []; }

function db(): PDO {
    static $p = null;
    if ($p) return $p;
    $p = new PDO('sqlite:' . DATA . '/preise.sqlite');
    $p->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $p->exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;');
    $p->exec('CREATE TABLE IF NOT EXISTS offers(
        id TEXT PRIMARY KEY, k TEXT, chain TEXT, title TEXT, norm TEXT, brand TEXT, price REAL, old_price REAL,
        base TEXT, unit TEXT, vfrom TEXT, vto TEXT, image TEXT, cat TEXT, url TEXT, note TEXT, region TEXT, first_seen TEXT, last_seen TEXT)');
    $p->exec('CREATE INDEX IF NOT EXISTS o_chain ON offers(chain)');
    $p->exec('CREATE INDEX IF NOT EXISTS o_vto ON offers(vto)');
    $p->exec('CREATE INDEX IF NOT EXISTS o_k ON offers(k)');
    $p->exec('CREATE TABLE IF NOT EXISTS hist(k TEXT, d TEXT, price REAL, PRIMARY KEY(k,d))');
    return $p;
}

function norm(string $s): string {
    $s = mb_strtolower($s);
    $s = strtr($s, ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss', 'é' => 'e', 'è' => 'e', 'á' => 'a', 'à' => 'a']);
    return trim((string)preg_replace('/[^a-z0-9% ]+/', ' ', $s));
}
function cat_guess(string $n): string {
    $m = [
        'Fleisch & Wurst' => 'hack|steak|schnitzel|haehnchen|huhn|pute|rind|schwein|wurst|schinken|salami|bratwurst|speck|filet|gulasch|lachs|fisch|garnele',
        'Obst & Gemuese' => 'apfel|banane|birne|traube|orange|zitrone|tomate|gurke|paprika|kartoffel|zwiebel|salat|karotte|moehre|beere|erdbeere|avocado|gemuese|obst|pilz|brokkoli',
        'Milch & Kaese' => 'milch|joghurt|quark|kaese|butter|sahne|mozzarella|gouda|frischkaese|skyr|ei |eier',
        'Backwaren' => 'brot|broetchen|toast|kuchen|croissant|baguette|mehl|torte',
        'Tiefkuehl' => 'pizza|tiefkuehl|tk |eis |eiscreme|pommes|fischstaebchen|spinat',
        'Getraenke' => 'wasser|cola|limo|saft|schorle|kaffee|tee |energy|sprudel|fanta|sprite|eistee',
        'Alkohol' => 'bier|wein|sekt|vodka|gin|whisky|rum|likoer|prosecco|radler',
        'Suesses & Snacks' => 'schoko|chips|keks|gummi|bonbon|riegel|nuss|praline|snack|salzstange|waffel',
        'Drogerie' => 'shampoo|duschgel|zahnpasta|waschmittel|spuel|toilettenpapier|taschentuch|creme|deo|seife|windel|tampon',
        'Haushalt' => 'muell|folie|batterie|kerze|reiniger|buerste|schwamm|tuch|lampe|pfanne|topf',
    ];
    foreach ($m as $c => $re) if (preg_match('/(' . $re . ')/', $n . ' ')) return $c;
    return 'Sonstiges';
}
function dnum($v): ?float { if ($v === null || $v === '') return null; if (is_string($v)) $v = str_replace(',', '.', preg_replace('/[^0-9,.]/', '', $v)); return is_numeric($v) ? round((float)$v, 2) : null; }
function ddate($v): ?string { if (!$v) return null; $t = strtotime((string)$v); return $t ? date('Y-m-d', $t) : null; }
function body(): array { $j = json_decode(file_get_contents('php://input') ?: '', true); return is_array($j) ? $j : []; }
function today(): string { return date('Y-m-d'); }

$a = $_GET['a'] ?? '';

/* ---- Einrichtung ---- */
if ($a === 'setup') {
    header('Content-Type: text/html; charset=utf-8');
    if (file_exists($cfgFile)) { echo '<body style="font:16px system-ui;background:#0B0A14;color:#eee;padding:30px"><h2>midnox Preise</h2><p>Bereits eingerichtet. Den Import-Schlüssel findest du in <code>data/cfg.php</code>.</p>'; exit; }
    $t = bin2hex(random_bytes(16));
    file_put_contents($cfgFile, '<?php exit;?>' . "\n" . json_encode(['token' => $t]));
    db();
    echo '<body style="font:16px system-ui;background:#0B0A14;color:#eee;padding:30px"><h2>midnox <span style="color:#F59E0B">Preise</span> eingerichtet</h2><p>Dein Import-Schlüssel (nur jetzt sichtbar, gut aufbewahren):</p><p style="font:20px monospace;background:#17152a;padding:14px;border-radius:10px;user-select:all">' . $t . '</p><p>Server-Adresse für die App: <b>' . htmlspecialchars((isset($_SERVER['HTTPS']) ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? '') . strtok($_SERVER['REQUEST_URI'] ?? '', '?')) . '</b></p>';
    exit;
}
if (!file_exists($cfgFile)) fail('Noch nicht eingerichtet: index.php?a=setup aufrufen', 503);

$db = db();
$where = function (array $q, array &$args): string {
    $w = ['vto >= ?']; $args[] = today();
    if (empty($q['all'])) { $w[] = '(vfrom IS NULL OR vfrom <= ?)'; $args[] = date('Y-m-d', strtotime('+3 days')); }
    if (!empty($q['chain'])) { $ch = array_filter(array_map('trim', explode(',', (string)$q['chain']))); if ($ch) { $w[] = 'chain IN (' . implode(',', array_fill(0, count($ch), '?')) . ')'; foreach ($ch as $c) $args[] = $c; } }
    if (!empty($q['cat'])) { $w[] = 'cat = ?'; $args[] = (string)$q['cat']; }
    if (!empty($q['q'])) { foreach (preg_split('/\s+/', norm((string)$q['q'])) as $tok) if ($tok !== '') { $w[] = 'norm LIKE ?'; $args[] = '%' . $tok . '%'; } }
    if (!empty($q['max'])) { $w[] = 'price <= CAST(? AS REAL)'; $args[] = (float)$q['max']; }
    if (!empty($q['min_disc'])) { $w[] = 'old_price IS NOT NULL AND old_price > price AND (old_price - price) * 100.0 / old_price >= CAST(? AS REAL)'; $args[] = (float)$q['min_disc']; }
    return implode(' AND ', $w);
};
function shape(array $r): array {
    $disc = ($r['old_price'] && $r['old_price'] > $r['price']) ? (int)round(($r['old_price'] - $r['price']) * 100 / $r['old_price']) : null;
    return ['id' => $r['id'], 'k' => $r['k'], 'chain' => $r['chain'], 'title' => $r['title'], 'brand' => $r['brand'], 'price' => (float)$r['price'], 'old' => $r['old_price'] !== null ? (float)$r['old_price'] : null,
        'disc' => $disc, 'base' => $r['base'], 'unit' => $r['unit'], 'from' => $r['vfrom'], 'to' => $r['vto'], 'img' => $r['image'], 'cat' => $r['cat'], 'url' => $r['url'], 'note' => $r['note']];
}

if ($a === 'offers' || $a === 'top') {
    $args = []; $q = $_GET; if ($a === 'top') { $q['min_disc'] = $q['min_disc'] ?? 15; $q['sort'] = 'disc'; }
    $w = $where($q, $args);
    $order = ['price' => 'price ASC', 'new' => 'first_seen DESC, id', 'name' => 'norm ASC', 'disc' => '(CASE WHEN old_price > price THEN (old_price-price)*1.0/old_price ELSE 0 END) DESC, price ASC', 'ending' => 'vto ASC, price ASC'][$q['sort'] ?? 'disc'] ?? 'price ASC';
    $lim = max(1, min(200, (int)($_GET['limit'] ?? 60))); $off = max(0, (int)($_GET['offset'] ?? 0));
    $st = $db->prepare("SELECT COUNT(*) FROM offers WHERE $w"); $st->execute($args); $total = (int)$st->fetchColumn();
    $st = $db->prepare("SELECT * FROM offers WHERE $w ORDER BY $order LIMIT $lim OFFSET $off"); $st->execute($args);
    out(['total' => $total, 'items' => array_map('shape', $st->fetchAll(PDO::FETCH_ASSOC))]);
}
if ($a === 'meta') {
    $args = [today()];
    $c = $db->prepare('SELECT chain, COUNT(*) n FROM offers WHERE vto >= ? GROUP BY chain ORDER BY n DESC'); $c->execute($args);
    $k = $db->prepare('SELECT cat, COUNT(*) n FROM offers WHERE vto >= ? GROUP BY cat ORDER BY n DESC'); $k->execute($args);
    $u = $db->query('SELECT MAX(last_seen) FROM offers')->fetchColumn();
    out(['chains' => $c->fetchAll(PDO::FETCH_ASSOC), 'cats' => $k->fetchAll(PDO::FETCH_ASSOC), 'updated' => $u]);
}
if ($a === 'hist') {
    $k = (string)($_GET['k'] ?? ''); $st = $db->prepare('SELECT d, price FROM hist WHERE k = ? ORDER BY d'); $st->execute([$k]);
    out(['k' => $k, 'points' => $st->fetchAll(PDO::FETCH_ASSOC)]);
}
if ($a === 'alt') { // gleiche Ware in anderen Ketten (Aehnlichkeit ueber Woerter)
    $id = (string)($_GET['id'] ?? ''); $st = $db->prepare('SELECT * FROM offers WHERE id = ?'); $st->execute([$id]); $r = $st->fetch(PDO::FETCH_ASSOC);
    if (!$r) out(['items' => []]);
    $toks = array_values(array_filter(preg_split('/\s+/', $r['norm']), fn($t) => strlen($t) > 3 && !preg_match('/^\d/', $t)));
    $toks = array_slice($toks, 0, 3); if (!$toks) out(['items' => []]);
    $args = [today(), $r['chain']]; $w = 'vto >= ? AND chain <> ?'; foreach ($toks as $t) { $w .= ' AND norm LIKE ?'; $args[] = "%$t%"; }
    $st = $db->prepare("SELECT * FROM offers WHERE $w ORDER BY price LIMIT 8"); $st->execute($args);
    out(['items' => array_map('shape', $st->fetchAll(PDO::FETCH_ASSOC))]);
}
if ($a === 'check') { // Preisalarme: [{id,q,max,chains}] -> passende aktuelle Angebote
    $al = body(); $res = [];
    foreach (array_slice($al['alerts'] ?? [], 0, 50) as $x) {
        $args = []; $q = ['q' => (string)($x['q'] ?? ''), 'max' => $x['max'] ?? null, 'chain' => is_array($x['chains'] ?? null) ? implode(',', $x['chains']) : '', 'all' => 1];
        if ($q['q'] === '') continue;
        $w = $where($q, $args);
        $st = $db->prepare("SELECT * FROM offers WHERE $w ORDER BY price ASC LIMIT 5"); $st->execute($args);
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) { $s = shape($r); $s['alert'] = $x['id'] ?? ''; $res[] = $s; }
    }
    out(['matches' => $res]);
}

/* ---- Import (vom Sammler) ---- */
if ($a === 'import') {
    $c = cfg(); $tok = $_SERVER['HTTP_X_TOKEN'] ?? '';
    if (!$tok || !hash_equals((string)($c['token'] ?? ''), $tok)) fail('Schlüssel falsch', 403);
    $b = body(); $chain = trim((string)($b['chain'] ?? '')); $region = trim((string)($b['region'] ?? ''));
    if ($chain === '' || !is_array($b['offers'] ?? null)) fail('chain/offers fehlen');
    $now = date('Y-m-d H:i:s'); $new = 0; $upd = 0; $skip = 0;
    $ins = $db->prepare('INSERT OR IGNORE INTO offers(id,k,chain,title,norm,brand,price,old_price,base,unit,vfrom,vto,image,cat,url,note,region,first_seen,last_seen) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $up = $db->prepare('UPDATE offers SET price=?, old_price=?, base=?, unit=?, vto=?, image=?, cat=?, url=?, note=?, last_seen=? WHERE id=?');
    $hs = $db->prepare('INSERT OR REPLACE INTO hist(k,d,price) VALUES(?,?,?)');
    $db->beginTransaction();
    foreach ($b['offers'] as $o) {
        $title = trim((string)($o['title'] ?? '')); $price = dnum($o['price'] ?? null);
        if ($title === '' || $price === null || $price <= 0 || $price > 5000) { $skip++; continue; }
        $n = norm($title . ' ' . ($o['brand'] ?? '')); $k = sha1($chain . '|' . norm($title));
        $vf = ddate($o['from'] ?? null); $vt = ddate($o['to'] ?? null) ?? date('Y-m-d', strtotime('+7 days'));
        $id = sha1($k . '|' . ($vf ?? '') . '|' . $region);
        $old = dnum($o['old'] ?? null); if ($old !== null && $old <= $price) $old = null;
        $cat = trim((string)($o['cat'] ?? '')) ?: cat_guess($n);
        $img = (string)($o['img'] ?? ''); if ($img !== '' && !preg_match('~^https?://~i', $img)) $img = '';
        $url = (string)($o['url'] ?? ''); if ($url !== '' && !preg_match('~^https?://~i', $url)) $url = '';
        $ins->execute([$id, $k, $chain, $title, $n, (string)($o['brand'] ?? ''), $price, $old, (string)($o['base'] ?? ''), (string)($o['unit'] ?? ''), $vf, $vt, $img, $cat, $url, (string)($o['note'] ?? ''), $region, $now, $now]);
        if ($ins->rowCount()) $new++; else { $up->execute([$price, $old, (string)($o['base'] ?? ''), (string)($o['unit'] ?? ''), $vt, $img, $cat, $url, (string)($o['note'] ?? ''), $now, $id]); $upd++; }
        $hs->execute([$k, today(), $price]);
    }
    $db->commit();
    $db->exec("DELETE FROM offers WHERE vto < date('now','-60 day')");
    out(['ok' => true, 'new' => $new, 'updated' => $upd, 'skipped' => $skip]);
}
fail('Unbekannte Aktion', 404);
