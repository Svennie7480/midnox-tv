<?php

/**
 * Datenbanktabelle für die Bestenlisten von midnox Spiele.
 * Pro Mitglied, Spiel und Modus wird nur der beste Wert gespeichert.
 */

use wcf\system\database\table\column\NotNullInt10DatabaseTableColumn;
use wcf\system\database\table\column\NotNullVarchar255DatabaseTableColumn;
use wcf\system\database\table\column\ObjectIdDatabaseTableColumn;
use wcf\system\database\table\column\VarcharDatabaseTableColumn;
use wcf\system\database\table\DatabaseTable;
use wcf\system\database\table\index\DatabaseTableForeignKey;
use wcf\system\database\table\index\DatabaseTableIndex;
use wcf\system\database\table\index\DatabaseTablePrimaryIndex;

return [
    DatabaseTable::create('wcf1_midnox_spiele_score')
        ->columns([
            ObjectIdDatabaseTableColumn::create('scoreID'),
            NotNullInt10DatabaseTableColumn::create('userID'),
            NotNullVarchar255DatabaseTableColumn::create('username'),
            VarcharDatabaseTableColumn::create('game')
                ->length(30)
                ->notNull(),
            VarcharDatabaseTableColumn::create('mode')
                ->length(50)
                ->notNull(),
            VarcharDatabaseTableColumn::create('modeLabel')
                ->length(100)
                ->notNull()
                ->defaultValue(''),
            NotNullInt10DatabaseTableColumn::create('score')
                ->defaultValue(0),
            NotNullInt10DatabaseTableColumn::create('plays')
                ->defaultValue(1),
            NotNullInt10DatabaseTableColumn::create('time')
                ->defaultValue(0),
        ])
        ->indices([
            DatabaseTablePrimaryIndex::create()
                ->columns(['scoreID']),
            DatabaseTableIndex::create('userGameMode')
                ->type(DatabaseTableIndex::UNIQUE_TYPE)
                ->columns(['userID', 'game', 'mode']),
            DatabaseTableIndex::create('gameModeScore')
                ->columns(['game', 'mode', 'score']),
        ])
        ->foreignKeys([
            DatabaseTableForeignKey::create()
                ->columns(['userID'])
                ->referencedTable('wcf1_user')
                ->referencedColumns(['userID'])
                ->onDelete('CASCADE'),
        ]),
];
