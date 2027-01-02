<?php
require_once __DIR__ . '/lib.php';
require_admin();
$msg = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $a = isset($_POST['action']) ? $_POST['action'] : '';
    if ($a === 'add') {
        $e = add_user($_POST['user'] ?? '', $_POST['pass'] ?? '', !empty($_POST['admin']));
        $msg = $e ? $e : 'Benutzer angelegt.';
    } elseif ($a === 'pass') {
        set_password($_POST['user'] ?? '', $_POST['pass'] ?? '');
        $msg = 'Passwort geändert.';
    } elseif ($a === 'del') {
        $name = $_POST['user'] ?? '';
        if (strcasecmp($name, current_user()) === 0) $msg = 'Du kannst dich nicht selbst löschen.';
        else { delete_user($name); $msg = 'Benutzer gelöscht.'; }
    }
}
$users = load_users();
?><!doctype html><html lang="de"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0a0912">
<title>Benutzer verwalten – midnox Einkaufszettel</title>
<style>
:root{--bg:#0a0912;--card:#16131f;--card2:#1b1829;--ink:#edecf7;--muted:#9793b6;--line:#2a2740;--hair:rgba(255,255,255,.06);--brand:#8b5cf6;--brand2:#22d3ee;--brandSoft:rgba(139,92,246,.16);--cyanSoft:rgba(34,211,238,.14);--ok:#2dd4bf;--danger:#fb5f7f}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;color:var(--ink);-webkit-font-smoothing:antialiased;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;padding-bottom:40px;
 background:radial-gradient(130% 80% at 85% -10%,rgba(34,211,238,.10),transparent 60%),radial-gradient(120% 70% at 0% 0%,rgba(139,92,246,.16),transparent 55%),var(--bg)}
.hero{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;padding:22px 20px;border-radius:0 0 26px 26px;box-shadow:0 12px 30px rgba(0,0,0,.4);position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;right:-40px;top:-60px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.12)}
.hero .brand{display:flex;align-items:center;gap:13px;position:relative;z-index:2}
.hero .logo{width:46px;height:46px;border-radius:14px;background:rgba(255,255,255,.17);display:grid;place-items:center;font-size:24px;flex:0 0 auto;box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
.hero .eyebrow{display:block;font-size:10px;font-weight:800;letter-spacing:2px;opacity:.75;margin-bottom:1px}
.hero h1{margin:0;font-size:20px;font-weight:800;letter-spacing:-.2px}
.wrap{max-width:680px;margin:0 auto;padding:0 16px}
.back{display:inline-block;margin:14px 0 0;color:var(--muted);text-decoration:none;font-size:14px;font-weight:600}
.back:hover{color:var(--ink)}
.card{background:var(--card);border:1px solid var(--hair);border-radius:18px;padding:16px;margin:14px 0;box-shadow:0 4px 16px rgba(0,0,0,.33)}
.card h3{margin:2px 2px 12px;font-size:15px}
table{width:100%;border-collapse:collapse}
th{text-align:left;padding:4px 6px;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--muted)}
td{text-align:left;padding:12px 6px;border-top:1px solid var(--line);font-size:14.5px;font-weight:600;vertical-align:middle}
tr:first-child td{border-top:none}
.role{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:4px 10px}
.role.admin{background:var(--brandSoft);color:var(--brand2)}
.role.user{background:var(--card2);color:var(--muted)}
.badge{font-size:10px;font-weight:800;background:var(--cyanSoft);color:var(--brand2);border-radius:999px;padding:3px 8px;margin-left:6px}
label{display:block;font-size:12px;font-weight:700;color:var(--muted);margin:10px 2px 6px;letter-spacing:.3px}
input[type=text],input[type=password]{width:100%;padding:12px 13px;border-radius:12px;border:1px solid var(--line);background:var(--card2);color:var(--ink);font-size:15px;outline:none;transition:border .15s,box-shadow .15s}
input:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brandSoft)}
.check{display:flex;align-items:center;gap:9px;margin:14px 2px 2px;font-size:14px;font-weight:600}
.check input{width:18px;height:18px;accent-color:var(--brand)}
button{margin-top:16px;padding:12px 18px;border:0;border-radius:13px;font-weight:800;font-size:14px;color:#fff;cursor:pointer;
 background:linear-gradient(135deg,var(--brand),var(--brand2));box-shadow:0 8px 18px rgba(34,211,238,.25)}
button:active{transform:scale(.98)}
button.del{margin:0;padding:8px 14px;background:rgba(251,95,127,.14);color:#ff9aa6;box-shadow:none;font-size:13px}
.msg{background:rgba(45,212,191,.12);border:1px solid var(--ok);color:#9ef3e6;padding:12px 14px;border-radius:14px;font-size:14px;font-weight:600;margin-top:14px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:540px){.grid{grid-template-columns:1fr}}
</style></head><body>
<div class="hero"><div class="brand"><div class="logo">👥</div><div><span class="eyebrow">MIDNOX · EINKAUFSZETTEL</span><h1>Benutzer verwalten</h1></div></div></div>
<div class="wrap">
<a class="back" href="index.php">← zurück zum Einkaufszettel</a>
<?php if ($msg) echo '<div class="msg">' . htmlspecialchars($msg) . '</div>'; ?>

<div class="card">
  <table><tr><th>Benutzer</th><th>Rolle</th><th></th></tr>
  <?php foreach ($users as $u): $n = htmlspecialchars($u['user']); $isme = strcasecmp($u['user'], current_user())===0; ?>
    <tr><td><?= $n ?><?= $isme ? ' <span class="badge">du</span>' : '' ?></td>
      <td><span class="role <?= !empty($u['admin'])?'admin':'user' ?>"><?= !empty($u['admin']) ? 'Admin' : 'Benutzer' ?></span></td>
      <td style="text-align:right"><?php if (!$isme): ?><form method="post" style="display:inline" onsubmit="return confirm('Benutzer <?= $n ?> löschen?')">
        <input type="hidden" name="action" value="del"><input type="hidden" name="user" value="<?= $n ?>">
        <button class="del">Löschen</button></form><?php endif; ?></td></tr>
  <?php endforeach; ?>
  </table>
</div>

<div class="grid">
<div class="card">
  <h3>➕ Neuen Benutzer anlegen</h3>
  <form method="post">
    <input type="hidden" name="action" value="add">
    <label>Benutzername</label>
    <input type="text" name="user" placeholder="z. B. sarah" autocapitalize="off" required>
    <label>Passwort</label>
    <input type="text" name="pass" placeholder="Passwort" required>
    <label class="check"><input type="checkbox" name="admin" value="1"> Als Admin anlegen</label>
    <button>Benutzer anlegen</button>
  </form>
</div>

<div class="card">
  <h3>🔑 Passwort ändern</h3>
  <form method="post">
    <input type="hidden" name="action" value="pass">
    <label>Benutzername</label>
    <input type="text" name="user" placeholder="Benutzername" autocapitalize="off" required>
    <label>Neues Passwort</label>
    <input type="text" name="pass" placeholder="Neues Passwort" required>
    <button>Passwort ändern</button>
  </form>
</div>
</div>
</div></body></html>
