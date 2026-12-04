<?php

namespace wcf\page;

use wcf\system\midnox\SpieleData;
use wcf\system\WCF;

/**
 * Bestenlisten aller Spiele und Modi plus Ruhmeshalle.
 *
 * @author  midnox
 */
class SpieleHighscorePage extends AbstractPage
{
    /**
     * @var string
     */
    public $game = 'arcade';

    /**
     * @var string
     */
    public $mode = '';

    /**
     * @var array<int, array<string, mixed>>
     */
    public $modes = [];

    /**
     * @var array<int, array<string, mixed>>
     */
    public $top = [];

    /**
     * @var array<int, array<string, mixed>>
     */
    public $hallOfFame = [];

    public function readParameters()
    {
        parent::readParameters();

        if (isset($_REQUEST['game'])) {
            $game = \preg_replace('/[^a-z]/', '', (string)$_REQUEST['game']);
            if (SpieleData::exists($game)) {
                $this->game = $game;
            }
        }
        if (isset($_REQUEST['mode'])) {
            $this->mode = \preg_replace('/[^a-z0-9_-]/', '', (string)$_REQUEST['mode']);
        }
    }

    public function readData()
    {
        parent::readData();

        $this->modes = SpieleData::modes($this->game);
        $known = \array_column($this->modes, 'mode');
        if (!\in_array($this->mode, $known, true)) {
            $this->mode = $known[0] ?? '';
        }
        if ($this->mode !== '') {
            $this->top = SpieleData::top($this->game, $this->mode, 50);
        }
        $this->hallOfFame = SpieleData::hallOfFame(10);
    }

    public function assignVariables()
    {
        parent::assignVariables();

        WCF::getTPL()->assign([
            'games' => SpieleData::GAMES,
            'gameName' => SpieleData::name($this->game),
            'game' => $this->game,
            'mode' => $this->mode,
            'modes' => $this->modes,
            'top' => $this->top,
            'hallOfFame' => $this->hallOfFame,
            'myBest' => SpieleData::userBest((int)WCF::getUser()->userID, $this->game),
        ]);
    }
}
