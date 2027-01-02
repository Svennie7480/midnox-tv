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
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0a0912">
<title>midnox Einkaufszettel – <?= $setup ? 'Einrichtung' : 'Login' ?></title>
<style>
:root{--bg:#0a0912;--card:#16131f;--card2:#1b1829;--ink:#edecf7;--muted:#9793b6;--line:#2a2740;--hair:rgba(255,255,255,.06);--brand:#8b5cf6;--brand2:#22d3ee;--brandSoft:rgba(139,92,246,.16);--danger:#fb5f7f}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;
 font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;
 background:radial-gradient(130% 80% at 85% -10%,rgba(34,211,238,.10),transparent 60%),radial-gradient(120% 70% at 0% 0%,rgba(139,92,246,.16),transparent 55%),var(--bg)}
.box{width:100%;max-width:380px;background:var(--card);border:1px solid var(--hair);border-radius:22px;padding:24px 22px 26px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.brand{display:flex;align-items:center;gap:13px;margin-bottom:18px}
.logo{width:50px;height:50px;border-radius:15px;background:linear-gradient(135deg,var(--brand),var(--brand2));display:grid;place-items:center;font-size:26px;flex:0 0 auto;box-shadow:0 8px 20px rgba(34,211,238,.28),inset 0 1px 0 rgba(255,255,255,.3)}
.eyebrow{display:block;font-size:10px;font-weight:800;letter-spacing:2.5px;color:var(--muted);margin-bottom:2px}
h1{margin:0;font-size:21px;font-weight:800;letter-spacing:-.3px}
.sub{color:var(--muted);font-size:13.5px;margin:0 2px 16px}
label{display:block;font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 6px;letter-spacing:.3px}
input{width:100%;padding:13px 14px;border-radius:13px;border:1px solid var(--line);background:var(--card2);color:var(--ink);font-size:15px;outline:none;transition:border .15s,box-shadow .15s}
input:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brandSoft)}
button{width:100%;margin-top:20px;padding:14px;border:0;border-radius:14px;font-size:15px;font-weight:800;color:#fff;cursor:pointer;
 background:linear-gradient(135deg,var(--brand),var(--brand2));box-shadow:0 10px 22px rgba(34,211,238,.28)}
button:active{transform:scale(.99)}
.err{background:rgba(251,95,127,.12);border:1px solid var(--danger);color:#ffb3bb;padding:11px 13px;border-radius:12px;font-size:13px;margin-bottom:4px}
</style></head><body>
<form class="box" method="post" autocomplete="on">
  <div class="brand"><div class="logo">🛒</div><div><span class="eyebrow">MIDNOX</span><h1>Einkaufszettel</h1></div></div>
  <div class="sub"><?= $setup ? 'Ersteinrichtung – lege dein Admin-Konto an.' : 'Bitte melde dich an.' ?></div>
  <?php if ($err) echo '<div class="err">' . htmlspecialchars($err) . '</div>'; ?>
  <label>Benutzername</label>
  <input name="u" placeholder="z. B. sven" autocomplete="username" autocapitalize="off" autofocus>
  <label>Passwort</label>
  <input name="p" type="password" placeholder="••••••••" autocomplete="<?= $setup ? 'new-password' : 'current-password' ?>">
  <button><?= $setup ? 'Admin anlegen & starten' : 'Anmelden' ?></button>
</form></body></html>
