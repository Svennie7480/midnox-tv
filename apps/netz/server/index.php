<?php
// midnox Netz – Online-Bestenliste der Tageschallenge
// Ablage: https://midnox.de/midnoxtv/netz/index.php  (Ordner "data" daneben muss beschreibbar sein)
// GET  ?day=YYYY-MM-DD           -> Top 20 des Tages als JSON-Liste
// GET  ?day=c-<stadt>             -> Allzeit-Rangliste einer Stadt (z. B. c-hannover)
// POST {day,name,score,map,rule,sig} (text/plain)  -> {ok, rank, top}
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

const SALT = 'midnox-netz-2026';
$dir = __DIR__ . '/data';
if (!is_dir($dir)) @mkdir($dir, 0775, true);

function fnv($s) { $h = 2166136261; for ($i = 0; $i < strlen($s); $i++) { $h ^= ord($s[$i]); $h = ($h * 16777619) & 0xFFFFFFFF; } return dechex($h); }
function okDay($d) { return is_string($d) && ((preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && abs(strtotime($d) - time()) < 3 * 86400) || preg_match('/^c-[a-z]{2,20}$/', $d)); }
function load($f) { if (!is_file($f)) return []; $j = json_decode((string)@file_get_contents($f), true); return is_array($j) ? $j : []; }
function top($list) { usort($list, function ($a, $b) { return $b['score'] - $a['score'] ?: $a['at'] - $b['at']; }); return array_slice(array_values($list), 0, 20); }
function clean($e) { return ['name' => $e['name'], 'score' => $e['score'], 'map' => $e['map'], 'rule' => $e['rule']]; }

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $day = $_GET['day'] ?? '';
    if (!okDay($day)) { http_response_code(400); echo '[]'; exit; }
    echo json_encode(array_map('clean', top(load("$dir/$day.json"))), JSON_UNESCAPED_UNICODE);
    exit;
}

$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) { http_response_code(400); echo '{"ok":false}'; exit; }
$day = (string)($in['day'] ?? '');
$name = trim(preg_replace('/[^\p{L}\p{N} ._\-]/u', '', (string)($in['name'] ?? '')));
$name = mb_substr($name !== '' ? $name : 'Spieler', 0, 16);
$score = (int)($in['score'] ?? 0);
$map = preg_replace('/[^a-z]/', '', (string)($in['map'] ?? ''));
$rule = preg_replace('/[^a-z]/', '', (string)($in['rule'] ?? ''));
$sig = (string)($in['sig'] ?? '');
if (!okDay($day) || $score < 0 || $score > 100000 || $sig !== fnv("$day|" . ($in['name'] ?? '') . "|$score|" . ($in['map'] ?? '') . '|' . SALT)) {
    http_response_code(400); echo '{"ok":false}'; exit;
}
$file = "$dir/$day.json";
$fp = fopen($file, 'c+');
flock($fp, LOCK_EX);
$list = json_decode(stream_get_contents($fp) ?: '[]', true) ?: [];
$key = mb_strtolower($name);
$found = false;
foreach ($list as &$e) { if (mb_strtolower($e['name']) === $key) { $found = true; if ($score > $e['score']) { $e['score'] = $score; $e['map'] = $map; $e['rule'] = $rule; $e['at'] = time(); } } }
unset($e);
if (!$found) $list[] = ['name' => $name, 'score' => $score, 'map' => $map, 'rule' => $rule, 'at' => time()];
if (count($list) > 500) $list = array_slice(top($list), 0, 500);
ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode(array_values($list), JSON_UNESCAPED_UNICODE)); fflush($fp); flock($fp, LOCK_UN); fclose($fp);
$sorted = top($list); $rank = 0;
foreach ($sorted as $i => $e) if (mb_strtolower($e['name']) === $key) { $rank = $i + 1; break; }
echo json_encode(['ok' => true, 'rank' => $rank, 'top' => array_map('clean', $sorted)], JSON_UNESCAPED_UNICODE);
