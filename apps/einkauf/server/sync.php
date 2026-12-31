<?php
/**
 * Nox Einkaufszettel – Sync-Endpunkt
 * ----------------------------------
 * Legt pro "Haushalt-Code" eine JSON-Datei an und führt die Änderungen
 * mehrerer Handys zusammen (gleicher Code = gleiche Liste & Essensplan).
 *
 * Installation:
 *   - Diese Datei auf den Webspace laden, z. B. nach  /einkaufszettel/sync.php
 *     (dann ist die Adresse  https://www.midnox.de/einkaufszettel/sync.php ).
 *   - Daneben einen beschreibbaren Ordner "data" anlegen (chmod 755/775).
 *   - In der App unter Einstellungen bei beiden denselben Haushalt-Code eintragen.
 *
 * Es werden keine Namen/Logins benötigt – der Code ist das gemeinsame Geheimnis.
 */

require_once __DIR__ . "/lib.php";

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(204); exit; }

// Zugriff nur mit gültigem App-Token (pro Gerät) ODER aktiver Web-Anmeldung.
$key = isset($_GET["key"]) ? (string)$_GET["key"] : "";
$ok = ($key !== "" && valid_token($key));
if (!$ok) { start_session(); $ok = is_authed(); }
if (!$ok) {
    http_response_code(401);
    echo json_encode(["error" => "auth"]);
    exit;
}

$DATA_DIR = __DIR__ . "/data";
if (!is_dir($DATA_DIR)) @mkdir($DATA_DIR, 0775, true);

$code = isset($_GET["code"]) ? $_GET["code"] : "";
$code = preg_replace('/[^a-zA-Z0-9_-]/', '', $code);
if ($code === "" || strlen($code) > 48) { echo json_encode(["error" => "code"]); exit; }

$file = $DATA_DIR . "/" . $code . ".json";

function read_doc($file) {
    if (!is_file($file)) return ["list" => [], "meals" => [], "rev" => 0];
    $j = json_decode(file_get_contents($file), true);
    if (!is_array($j)) return ["list" => [], "meals" => [], "rev" => 0];
    $j += ["list" => [], "meals" => [], "rev" => 0];
    return $j;
}

/** Nach id zusammenführen: neuerer Datensatz (groesseres u) gewinnt; Stimmen werden vereinigt. */
function merge_by_id($a, $b) {
    $map = [];
    foreach ([$a, $b] as $arr) {
        if (!is_array($arr)) continue;
        foreach ($arr as $x) {
            if (!isset($x["id"])) continue;
            $id = $x["id"];
            if (!isset($map[$id])) { $map[$id] = $x; continue; }
            $old = $map[$id];
            $xu = isset($x["u"]) ? $x["u"] : 0;
            $ou = isset($old["u"]) ? $old["u"] : 0;
            $votes = [];
            if (isset($old["votes"]) && is_array($old["votes"])) $votes = $old["votes"];
            if (isset($x["votes"]) && is_array($x["votes"])) {
                // der neuere Datensatz überschreibt gleiche Namen, fremde Stimmen bleiben erhalten
                $votes = ($xu >= $ou) ? array_merge($votes, $x["votes"]) : array_merge($x["votes"], $votes);
            }
            $win = ($xu >= $ou) ? $x : $old;
            if (!empty($votes)) $win["votes"] = $votes;
            $map[$id] = $win;
        }
    }
    return array_values($map);
}

/** Tombstones (gelöschte) nach 14 Tagen entfernen. */
function prune($arr) {
    $cut = (int)(microtime(true) * 1000) - 14 * 86400000;
    $out = [];
    foreach ($arr as $x) {
        if (!empty($x["del"]) && isset($x["u"]) && $x["u"] < $cut) continue;
        $out[] = $x;
    }
    return $out;
}

$doc = read_doc($file);

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $raw = file_get_contents("php://input", false, null, 0, 2 * 1024 * 1024);
    $in = json_decode($raw, true);
    if (is_array($in)) {
        $doc["list"]  = prune(merge_by_id($doc["list"],  isset($in["list"])  ? $in["list"]  : []));
        $doc["meals"] = prune(merge_by_id($doc["meals"], isset($in["meals"]) ? $in["meals"] : []));
        $doc["rev"]   = (int)$doc["rev"] + 1;
        // atomar schreiben
        $tmp = $file . ".tmp";
        file_put_contents($tmp, json_encode($doc, JSON_UNESCAPED_UNICODE), LOCK_EX);
        @rename($tmp, $file);
    }
}

echo json_encode($doc, JSON_UNESCAPED_UNICODE);
