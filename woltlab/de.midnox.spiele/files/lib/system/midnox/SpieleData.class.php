<?php

namespace wcf\system\midnox;

use wcf\data\user\UserProfile;
use wcf\system\cache\runtime\UserProfileRuntimeCache;
use wcf\system\WCF;

/**
 * Spielekatalog und Datenbankzugriffe für midnox Spiele.
 *
 * @author  midnox
 */
final class SpieleData
{
    /**
     * Alle Spiele. Die Spieldateien liegen unter WCF_DIR/midnox-spiele/<id>/.
     */
    public const GAMES = [
        'arcade' => [
            'name' => 'midnox Arcade',
            'de' => '27 Klassiker im Neon-Look: Snake, Irrlicht, Blockfall, Flipper, Sudoku, Vier gewinnt und viele mehr.',
            'controls' => 'Pfeiltasten, Enter, Esc',
        ],
        'netz' => [
            'name' => 'midnox Netz',
            'de' => 'Plane dein eigenes Busnetz: Linien ziehen, Busse einsetzen, Fahrgäste ans Ziel bringen – in vielen Städten.',
            'controls' => 'Maus oder Finger',
        ],
        'leitstelle' => [
            'name' => 'midnox Leitstelle',
            'de' => 'Du bist Verkehrsmeister: Störungen, Unfälle, Umleitungen und Fahrgastinfo – halte den Betrieb am Laufen.',
            'controls' => 'Maus oder Tastatur',
        ],
        'pfote' => [
            'name' => 'midnox Pfote',
            'de' => 'Dein eigenes Haustier: füttern, streicheln, Tricks üben, Minispiele spielen und Zubehör kaufen.',
            'controls' => 'Antippen oder Tastatur',
        ],
        'musikquiz' => [
            'name' => 'midnox Musik-Quiz',
            'de' => 'Musik erraten mit echten Hörproben: Wer ist das? Wie heißt der Song? Dazu Alben-Cover und Wissensfragen – zum Start mit Deutschrap.',
            'controls' => 'Pfeiltasten, Enter oder Antippen',
        ],
        'zoo' => [
            'name' => 'midnox Zoo',
            'de' => 'Bau deinen eigenen Zoo mit 21 Tierarten, Aquarium, Delfinarium, Restaurants, Personal und Finanzen.',
            'controls' => 'Antippen oder Tastatur',
        ],
    ];

    public static function exists(string $game): bool
    {
        return isset(self::GAMES[$game]);
    }

    public static function name(string $game): string
    {
        return self::GAMES[$game]['name'] ?? $game;
    }

    public static function url(string $game): string
    {
        return WCF::getPath() . 'midnox-spiele/' . $game . '/';
    }

    /**
     * Modi eines Spiels mit Anzahl der Einträge, beliebteste zuerst.
     *
     * @return array<int, array{mode: string, label: string, entries: int}>
     */
    public static function modes(string $game): array
    {
        $sql = "SELECT      mode, MAX(modeLabel) AS label, COUNT(*) AS entries
                FROM        wcf1_midnox_spiele_score
                WHERE       game = ?
                GROUP BY    mode
                ORDER BY    entries DESC, mode ASC";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute([$game]);
        $modes = [];
        while ($row = $statement->fetchArray()) {
            $modes[] = [
                'mode' => $row['mode'],
                'label' => $row['label'] !== '' ? $row['label'] : $row['mode'],
                'entries' => (int)$row['entries'],
            ];
        }

        return $modes;
    }

    /**
     * Bestenliste eines Modus.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function top(string $game, string $mode, int $limit = 10): array
    {
        $sql = "SELECT      *
                FROM        wcf1_midnox_spiele_score
                WHERE       game = ?
                        AND mode = ?
                ORDER BY    score DESC, time ASC";
        $statement = WCF::getDB()->prepare($sql, $limit);
        $statement->execute([$game, $mode]);

        return self::withProfiles($statement->fetchAll(\PDO::FETCH_ASSOC));
    }

    /**
     * Neueste Rekorde über alle Spiele.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function latest(int $limit = 10, ?string $game = null): array
    {
        $sql = "SELECT      *
                FROM        wcf1_midnox_spiele_score
                " . ($game !== null ? "WHERE game = ?" : "") . "
                ORDER BY    time DESC";
        $statement = WCF::getDB()->prepare($sql, $limit);
        $statement->execute($game !== null ? [$game] : []);

        return self::withProfiles($statement->fetchAll(\PDO::FETCH_ASSOC));
    }

    /**
     * Bestwerte eines Mitglieds in einem Spiel.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function userBest(int $userID, string $game): array
    {
        if (!$userID) {
            return [];
        }
        $sql = "SELECT  *
                FROM    wcf1_midnox_spiele_score
                WHERE   userID = ?
                    AND game = ?";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute([$userID, $game]);
        $best = [];
        while ($row = $statement->fetchArray()) {
            $row['rank'] = self::rank($game, $row['mode'], (int)$row['score']);
            $best[$row['mode']] = $row;
        }

        return $best;
    }

    public static function rank(string $game, string $mode, int $score): int
    {
        $sql = "SELECT  COUNT(*)
                FROM    wcf1_midnox_spiele_score
                WHERE   game = ?
                    AND mode = ?
                    AND score > ?";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute([$game, $mode, $score]);

        return (int)$statement->fetchSingleColumn() + 1;
    }

    /**
     * Ruhmeshalle: Mitglieder mit den meisten ersten Plätzen (über alle Spiele und Modi).
     *
     * @return array<int, array{profile: ?UserProfile, userID: int, username: string, gold: int, entries: int}>
     */
    public static function hallOfFame(int $limit = 10): array
    {
        $sql = "SELECT      userID, username, game, mode, score, time
                FROM        wcf1_midnox_spiele_score
                ORDER BY    game, mode, score DESC, time ASC";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute();
        $players = [];
        $last = null;
        while ($row = $statement->fetchArray()) {
            $key = $row['game'] . '/' . $row['mode'];
            $uid = (int)$row['userID'];
            if (!isset($players[$uid])) {
                $players[$uid] = ['userID' => $uid, 'username' => $row['username'], 'gold' => 0, 'entries' => 0];
            }
            $players[$uid]['entries']++;
            if ($key !== $last) {
                $players[$uid]['gold']++;
                $last = $key;
            }
        }
        \usort($players, static fn ($a, $b) => [$b['gold'], $b['entries']] <=> [$a['gold'], $a['entries']]);
        $players = \array_slice($players, 0, $limit);

        return self::withProfiles($players);
    }

    /**
     * Statistik für die Spieleübersicht.
     *
     * @return array<string, array{players: int, entries: int}>
     */
    public static function stats(): array
    {
        $sql = "SELECT      game, COUNT(DISTINCT userID) AS players, COUNT(*) AS entries
                FROM        wcf1_midnox_spiele_score
                GROUP BY    game";
        $statement = WCF::getDB()->prepare($sql);
        $statement->execute();
        $stats = [];
        while ($row = $statement->fetchArray()) {
            $stats[$row['game']] = ['players' => (int)$row['players'], 'entries' => (int)$row['entries']];
        }

        return $stats;
    }

    /**
     * @param array<int, array<string, mixed>> $rows
     * @return array<int, array<string, mixed>>
     */
    private static function withProfiles(array $rows): array
    {
        $ids = \array_unique(\array_map(static fn ($r) => (int)$r['userID'], $rows));
        $profiles = $ids ? UserProfileRuntimeCache::getInstance()->getObjects($ids) : [];
        foreach ($rows as &$row) {
            $row['profile'] = $profiles[(int)$row['userID']] ?? null;
            if (isset($row['game'])) {
                $row['gameName'] = self::name($row['game']);
            }
            if (isset($row['modeLabel']) && $row['modeLabel'] === '') {
                $row['modeLabel'] = $row['mode'];
            }
        }
        unset($row);

        return $rows;
    }
}
