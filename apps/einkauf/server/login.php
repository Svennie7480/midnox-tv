<?php
require_once __DIR__ . '/lib.php';

// --- App-Login: liefert ein Gerät-Token als JSON zurück (kein Cookie nötig) ---
if (isset($_GET['app'])) {
    header('Access-Control-Allow-Origin: *');
    header('Content-Type: application/json; charset=utf-8');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
    $u = isset($_POST['u']) ? $_POST['u'] : '';
    $p = isset($_POST['p']) ? $_POST['p'] : '';
    if (verify_login($u, $p)) {
        echo json_encode(['token' => issue_token($u), 'user' => $u]);
    } else {
        http_response_code(401);
        echo json_encode(['error' => 'login']);
    }
    exit;
}

$err = '';
$setup = !has_users();   // Ersteinrichtung: erster Benutzer wird Admin

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $u = isset($_POST['u']) ? $_POST['u'] : '';
    $p = isset($_POST['p']) ? $_POST['p'] : '';
    if ($setup) {
        $e = add_user($u, $p, true);
        if ($e) { $err = $e; }
        else { verify_login($u, $p); header('Location: index.php'); exit; }
    } else {
        if (verify_login($u, $p)) { header('Location: index.php'); exit; }
        $err = 'Benutzer oder Passwort falsch.';
    }
}
?><!doctype html><html lang="de"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>midnox Einkaufszettel – <?= $setup ? 'Einrichtung' : 'Login' ?></title>
<style>
:root{--bg:#0e0b1a;--card:#17132a;--fg:#ece9f5;--muted:#9a93b8;--acc:#7c5cff;--acc2:#19d3c5;--err:#ff5d6c;--bd:#2a2342}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:radial-gradient(1200px 600px at 20% -10%,#241a44,transparent),var(--bg);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--fg)}
.box{width:92%;max-width:360px;background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:26px 22px;box-shadow:0 20px 60px rgba(0,0,0,.45)}
h1{margin:0 0 4px;font-size:22px;background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:var(--muted);font-size:13px;margin-bottom:18px}
input{width:100%;margin:7px 0;padding:13px 14px;border-radius:12px;border:1px solid var(--bd);background:#120f22;color:var(--fg);font-size:15px}
button{width:100%;margin-top:12px;padding:13px;border:0;border-radius:12px;font-size:15px;font-weight:700;color:#fff;
background:linear-gradient(90deg,var(--acc),var(--acc2));cursor:pointer}
.err{background:rgba(255,93,108,.12);border:1px solid var(--err);color:#ffb3bb;padding:10px 12px;border-radius:10px;font-size:13px;margin-bottom:10px}
</style></head><body>
<form class="box" method="post" autocomplete="on">
  <h1>🛒 Einkaufszettel</h1>
  <div class="sub"><?= $setup ? 'Ersteinrichtung – lege das Admin-Konto an.' : 'Bitte anmelden.' ?></div>
  <?php if ($err) echo '<div class="err">' . htmlspecialchars($err) . '</div>'; ?>
  <input name="u" placeholder="Benutzername" autocomplete="username" autocapitalize="off" autofocus>
  <input name="p" type="password" placeholder="Passwort" autocomplete="<?= $setup ? 'new-password' : 'current-password' ?>">
  <button><?= $setup ? 'Admin anlegen & starten' : 'Anmelden' ?></button>
</form></body></html>
