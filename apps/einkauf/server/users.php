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
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Benutzer verwalten</title>
<style>
:root{--bg:#0e0b1a;--card:#17132a;--fg:#ece9f5;--muted:#9a93b8;--acc:#7c5cff;--acc2:#19d3c5;--bd:#2a2342;--ok:#19d3c5}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(1200px 600px at 20% -10%,#241a44,transparent),var(--bg);
font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--fg);padding:18px}
.wrap{max-width:640px;margin:0 auto}
h1{font-size:20px;background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}
a.back{color:var(--muted);text-decoration:none;font-size:14px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:16px;margin:14px 0}
table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:8px 6px;border-bottom:1px solid var(--bd);font-size:14px}
input{padding:10px;border-radius:10px;border:1px solid var(--bd);background:#120f22;color:var(--fg);font-size:14px;margin:4px 4px 4px 0}
button{padding:9px 14px;border:0;border-radius:10px;font-weight:700;color:#fff;background:linear-gradient(90deg,var(--acc),var(--acc2));cursor:pointer}
button.del{background:#3a2330;color:#ff9aa6}
.msg{background:rgba(25,211,197,.12);border:1px solid var(--ok);color:#9ff;padding:10px 12px;border-radius:10px;font-size:13px}
label{font-size:14px;color:var(--muted)}
.badge{font-size:11px;background:#2a2342;border-radius:6px;padding:2px 7px;color:var(--acc2)}
</style></head><body><div class="wrap">
<h1>👥 Benutzer verwalten</h1>
<a class="back" href="index.php">← zurück zum Einkaufszettel</a>
<?php if ($msg) echo '<div class="card msg">' . htmlspecialchars($msg) . '</div>'; ?>

<div class="card">
  <table><tr><th>Benutzer</th><th>Rolle</th><th></th></tr>
  <?php foreach ($users as $u): $n = htmlspecialchars($u['user']); ?>
    <tr><td><?= $n ?><?= strcasecmp($u['user'], current_user())===0 ? ' <span class="badge">du</span>' : '' ?></td>
      <td><?= !empty($u['admin']) ? 'Admin' : 'Benutzer' ?></td>
      <td><form method="post" style="display:inline" onsubmit="return confirm('Benutzer <?= $n ?> löschen?')">
        <input type="hidden" name="action" value="del"><input type="hidden" name="user" value="<?= $n ?>">
        <button class="del">Löschen</button></form></td></tr>
  <?php endforeach; ?>
  </table>
</div>

<div class="card">
  <h3>Neuen Benutzer anlegen</h3>
  <form method="post">
    <input type="hidden" name="action" value="add">
    <input name="user" placeholder="Benutzername" autocapitalize="off" required>
    <input name="pass" type="text" placeholder="Passwort" required>
    <label><input type="checkbox" name="admin" value="1"> Admin</label><br>
    <button>Anlegen</button>
  </form>
</div>

<div class="card">
  <h3>Passwort ändern</h3>
  <form method="post">
    <input type="hidden" name="action" value="pass">
    <input name="user" placeholder="Benutzername" autocapitalize="off" required>
    <input name="pass" type="text" placeholder="Neues Passwort" required>
    <button>Ändern</button>
  </form>
</div>
</div></body></html>
