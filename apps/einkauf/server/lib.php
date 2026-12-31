<?php
/* Login + Benutzerverwaltung + App-Tokens für den Einkaufszettel */
require_once __DIR__ . '/config.php';

function start_session() {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
}

function load_users() {
    if (!is_file(USERS_FILE)) return [];
    $j = json_decode(file_get_contents(USERS_FILE), true);
    return (isset($j['users']) && is_array($j['users'])) ? $j['users'] : [];
}
function save_users($users) {
    $dir = dirname(USERS_FILE);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    $tmp = USERS_FILE . '.tmp';
    file_put_contents($tmp, json_encode(['users' => array_values($users)], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    @rename($tmp, USERS_FILE);
}
function find_user($name) {
    foreach (load_users() as $u) if (isset($u['user']) && strcasecmp($u['user'], $name) === 0) return $u;
    return null;
}
function has_users() { return count(load_users()) > 0; }

function is_authed()   { return !empty($_SESSION['ez_user']); }
function current_user(){ return isset($_SESSION['ez_user']) ? $_SESSION['ez_user'] : ''; }
function is_admin()    { return !empty($_SESSION['ez_admin']); }

function require_login() {
    start_session();
    if (!is_authed()) { header('Location: login.php'); exit; }
}
function require_admin() {
    require_login();
    if (!is_admin()) { http_response_code(403); echo 'Kein Zugriff (nur Admin).'; exit; }
}

/* ---- Benutzer anlegen/ändern/löschen ---- */
function add_user($name, $pass, $admin = false) {
    $name = trim($name);
    if ($name === '' || $pass === '') return 'Name und Passwort erforderlich.';
    if (find_user($name)) return 'Benutzer existiert bereits.';
    $users = load_users();
    $users[] = ['user' => $name, 'hash' => password_hash($pass, PASSWORD_DEFAULT), 'admin' => (bool)$admin, 'tokens' => []];
    save_users($users);
    return '';
}
function delete_user($name) {
    $users = array_values(array_filter(load_users(), function ($u) use ($name) {
        return strcasecmp($u['user'], $name) !== 0;
    }));
    save_users($users);
}
function set_password($name, $pass) {
    $users = load_users();
    foreach ($users as &$u) if (strcasecmp($u['user'], $name) === 0) {
        $u['hash'] = password_hash($pass, PASSWORD_DEFAULT);
        $u['tokens'] = []; // bei Passwortwechsel alle App-Anmeldungen abmelden
    }
    save_users($users);
}

/* ---- Web-Login (Session) ---- */
function verify_login($name, $pass) {
    start_session();
    $u = find_user($name);
    if (!$u || !isset($u['hash']) || !password_verify($pass, $u['hash'])) return false;
    $_SESSION['ez_user']  = $u['user'];
    $_SESSION['ez_admin'] = !empty($u['admin']);
    return true;
}

/* ---- App-Tokens (pro Gerät, kein fest eingebautes Geheimnis) ---- */
function issue_token($name) {
    $tok = bin2hex(random_bytes(24));
    $users = load_users();
    foreach ($users as &$u) if (strcasecmp($u['user'], $name) === 0) {
        if (empty($u['tokens']) || !is_array($u['tokens'])) $u['tokens'] = [];
        $u['tokens'][] = $tok;
        if (count($u['tokens']) > 10) $u['tokens'] = array_slice($u['tokens'], -10);
    }
    save_users($users);
    return $tok;
}
function valid_token($tok) {
    if ($tok === '') return false;
    foreach (load_users() as $u) {
        if (!empty($u['tokens']) && is_array($u['tokens'])) {
            foreach ($u['tokens'] as $t) if (hash_equals($t, $tok)) return true;
        }
    }
    return false;
}
