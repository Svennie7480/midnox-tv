<?php

namespace wcf\action;

use Laminas\Diactoros\Response\JsonResponse;
use wcf\system\midnox\SpieleData;
use wcf\system\WCF;

/**
 * Nimmt ein Spielergebnis entgegen (POST: game, mode, score, label) und speichert den Bestwert.
 * Aufruf nur für angemeldete Mitglieder mit gültigem Sicherheitstoken (Parameter t).
 *
 * @author  midnox
 */
class SpieleScoreAction extends AbstractSecureAction
{
    public const MAX_SCORE = 100000000;

    public $loginRequired = true;

    public function execute()
    {
        parent::execute();

        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
            return new JsonResponse(['ok' => false, 'error' => 'method'], 405);
        }

        $game = \preg_replace('/[^a-z]/', '', (string)($_POST['game'] ?? ''));
        $mode = \preg_replace('/[^a-z0-9_-]/', '', \mb_strtolower((string)($_POST['mode'] ?? '')));
        $label = \mb_substr(\trim(\strip_tags((string)($_POST['label'] ?? ''))), 0, 100);
        $score = (int)($_POST['score'] ?? 0);
        if (!SpieleData::exists($game) || $mode === '' || \strlen($mode) > 50 || $score <= 0 || $score > self::MAX_SCORE) {
            return new JsonResponse(['ok' => false, 'error' => 'invalid'], 400);
        }

        $user = WCF::getUser();
        $sql = "SELECT  scoreID, score, time
                FROM    wcf1_midnox_spiele_score
                WHERE   userID = ?
                    AND game = ?
                    AND mode = ?";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute([$user->userID, $game, $mode]);
        $row = $statement->fetchArray();

        // einfache Bremse gegen automatisierte Einsendungen
        if ($row && TIME_NOW - (int)$row['time'] < 3) {
            return new JsonResponse(['ok' => false, 'error' => 'slow down'], 429);
        }

        $record = false;
        if (!$row) {
            $sql = "INSERT INTO wcf1_midnox_spiele_score
                                (userID, username, game, mode, modeLabel, score, plays, time)
                    VALUES      (?, ?, ?, ?, ?, ?, 1, ?)";
            $statement = WCF::getDB()->prepare($sql);
            $statement->execute([$user->userID, $user->username, $game, $mode, $label, $score, TIME_NOW]);
            $record = true;
            $best = $score;
        } elseif ($score > (int)$row['score']) {
            $sql = "UPDATE  wcf1_midnox_spiele_score
                    SET     score = ?, username = ?, modeLabel = ?, plays = plays + 1, time = ?
                    WHERE   scoreID = ?";
            $statement = WCF::getDB()->prepare($sql);
            $statement->execute([$score, $user->username, $label, TIME_NOW, $row['scoreID']]);
            $record = true;
            $best = $score;
        } else {
            $sql = "UPDATE  wcf1_midnox_spiele_score
                    SET     plays = plays + 1, username = ?
                    WHERE   scoreID = ?";
            $statement = WCF::getDB()->prepare($sql);
            $statement->execute([$user->username, $row['scoreID']]);
            $best = (int)$row['score'];
        }

        $this->executed();

        return new JsonResponse([
            'ok' => true,
            'record' => $record,
            'best' => $best,
            'rank' => SpieleData::rank($game, $mode, $best),
        ]);
    }
}
