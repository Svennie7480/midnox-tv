<?php

namespace wcf\page;

use wcf\system\midnox\SpieleData;
use wcf\system\WCF;

/**
 * Spielemenü: alle midnox Spiele mit Statistik und neuesten Rekorden.
 *
 * @author  midnox
 */
class SpieleListPage extends AbstractPage
{
    /**
     * @var array<string, array<string, mixed>>
     */
    public $games = [];

    /**
     * @var array<int, array<string, mixed>>
     */
    public $latest = [];

    /**
     * @var array<int, array<string, mixed>>
     */
    public $hallOfFame = [];

    public function readData()
    {
        parent::readData();

        $stats = SpieleData::stats();
        foreach (SpieleData::GAMES as $id => $game) {
            $this->games[$id] = $game + [
                'id' => $id,
                'url' => SpieleData::url($id),
                'players' => $stats[$id]['players'] ?? 0,
                'entries' => $stats[$id]['entries'] ?? 0,
            ];
        }
        $this->latest = SpieleData::latest(8);
        $this->hallOfFame = SpieleData::hallOfFame(5);
    }

    public function assignVariables()
    {
        parent::assignVariables();

        WCF::getTPL()->assign([
            'games' => $this->games,
            'latest' => $this->latest,
            'hallOfFame' => $this->hallOfFame,
        ]);
    }
}
