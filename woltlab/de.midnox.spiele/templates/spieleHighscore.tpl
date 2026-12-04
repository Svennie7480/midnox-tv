{capture assign='contentDescription'}Die besten Ergebnisse aller Mitglieder – pro Spiel und Modus zählt dein bester Wert.{/capture}

{capture assign='contentHeaderNavigation'}
	<li><a href="{link controller='Spiel'}game={$game}{/link}" class="button buttonPrimary">{icon name='play'} <span>{$gameName} spielen</span></a></li>
	<li><a href="{link controller='SpieleList'}{/link}" class="button">{icon name='gamepad'} <span>Alle Spiele</span></a></li>
{/capture}

{include file='header'}
{include file='__midnoxSpieleStyle'}

<nav class="tabMenu">
	<ul>
		{foreach from=$games key=id item=g}
			<li{if $id == $game} class="active"{/if}><a href="{link controller='SpieleHighscore'}game={$id}{/link}">{$g.name}</a></li>
		{/foreach}
	</ul>
</nav>

<div class="mxsCols">
	<section class="section">
		<h2 class="sectionTitle">{icon name='ranking-star'} Bestenliste</h2>
		{if $modes|count}
			<div class="mxsModes">
				{foreach from=$modes item=m}
					<a href="{link controller='SpieleHighscore'}game={$game}&mode={$m.mode}{/link}"{if $m.mode == $mode} class="active"{/if}>{$m.label} <small>({#$m.entries})</small></a>
				{/foreach}
			</div>
		{/if}
		{if $top|count}
			<table class="mxsTable">
				<thead><tr><th></th><th>Mitglied</th><th class="mxsNum">Punkte</th><th>Datum</th></tr></thead>
				<tbody>
					{foreach from=$top item=entry key=i}
						{assign var=rank value=$i+1}
						{include file='__midnoxSpieleRow'}
					{/foreach}
				</tbody>
			</table>
		{else}
			<p class="mxsEmpty">In diesem Spiel gibt es noch keine Ergebnisse.</p>
		{/if}
	</section>

	<div>
		{if $__wcf->user->userID}
			<section class="section">
				<h2 class="sectionTitle">{icon name='medal'} Deine Bestwerte</h2>
				{if $myBest|count}
					<table class="mxsTable">
						<thead><tr><th>Modus</th><th class="mxsNum">Punkte</th><th class="mxsNum">Platz</th></tr></thead>
						<tbody>
							{foreach from=$myBest item=b}
								<tr><td><a href="{link controller='SpieleHighscore'}game={$game}&mode={$b.mode}{/link}">{if $b.modeLabel}{$b.modeLabel}{else}{$b.mode}{/if}</a></td><td class="mxsNum">{#$b.score}</td><td class="mxsNum">{#$b.rank}.</td></tr>
							{/foreach}
						</tbody>
					</table>
				{else}
					<p class="mxsEmpty">Noch kein Ergebnis in diesem Spiel.</p>
				{/if}
			</section>
		{/if}

		<section class="section">
			<h2 class="sectionTitle">{icon name='crown'} Ruhmeshalle</h2>
			{if $hallOfFame|count}
				<table class="mxsTable">
					<thead><tr><th></th><th>Mitglied</th><th class="mxsNum">1. Plätze</th><th class="mxsNum">Bestwerte</th></tr></thead>
					<tbody>
						{foreach from=$hallOfFame item=entry key=i}
							<tr{if $entry.userID == $__wcf->user->userID} class="mxsMe"{/if}>
								<td class="mxsRank">{if $i == 0}🥇{elseif $i == 1}🥈{elseif $i == 2}🥉{else}{@$i+1}{/if}</td>
								<td><div class="mxsUser">{if $entry.profile}{user object=$entry.profile type='avatar24' ariaHidden='true' tabindex='-1'} {user object=$entry.profile}{else}{$entry.username}{/if}</div></td>
								<td class="mxsNum">{#$entry.gold}</td>
								<td class="mxsNum">{#$entry.entries}</td>
							</tr>
						{/foreach}
					</tbody>
				</table>
			{else}
				<p class="mxsEmpty">Noch leer.</p>
			{/if}
		</section>
	</div>
</div>

{include file='footer'}
