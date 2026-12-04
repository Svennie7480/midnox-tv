<?php

namespace wcf\page;

use wcf\system\exception\IllegalLinkException;
use wcf\system\midnox\SpieleData;
use wcf\system\WCF;

/**
 * Ein einzelnes Spiel (eingebettet) mit Bestenliste und eigenen Bestwerten.
 *
 * @author  midnox
 */
class SpielPage extends AbstractPage
{
    /**
     * @var string
     */
    public $game = '';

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
     * @var array<string, array<string, mixed>>
     */
    public $myBest = [];

    public function readParameters()
    {
        parent::readParameters();

        if (isset($_REQUEST['game'])) {
            $this->game = \preg_replace('/[^a-z]/', '', (string)$_REQUEST['game']);
        }
        if (!SpieleData::exists($this->game)) {
            throw new IllegalLinkException();
        }
        if (isset($_REQUEST['mode'])) {
            $this->mode = \preg_replace('/[^a-z0-9_-]/', '', (string)$_REQUEST['mode']);
        }
    }

    public function readData()
    {
        parent::readData();

        $this->modes = SpieleData::modes($this->game);
        if ($this->mode === '' && $this->modes !== []) {
            $this->mode = $this->modes[0]['mode'];
        }
        if ($this->mode !== '') {
            $this->top = SpieleData::top($this->game, $this->mode, 10);
        }
        $this->myBest = SpieleData::userBest((int)WCF::getUser()->userID, $this->game);
    }

    public function assignVariables()
    {
        parent::assignVariables();

        $user = WCF::getUser();
        WCF::getTPL()->assign([
            'game' => $this->game,
            'gameInfo' => SpieleData::GAMES[$this->game],
            'gameUrl' => SpieleData::url($this->game) . 'index.html?embed=1'
                . ($user->userID ? '&user=' . \rawurlencode(\mb_substr($user->username, 0, 16)) : ''),
            'mode' => $this->mode,
            'modes' => $this->modes,
            'top' => $this->top,
            'myBest' => $this->myBest,
        ]);
    }
}
