{capture assign='contentDescription'}Browserspiele im midnox-Stil – direkt hier im Forum spielen. Angemeldete Mitglieder landen mit ihren Ergebnissen in der Bestenliste.{/capture}

{capture assign='contentHeaderNavigation'}
	<li><a href="{link controller='SpieleHighscore'}{/link}" class="button">{icon name='trophy'} <span>Bestenlisten</span></a></li>
{/capture}

{include file='header'}
{include file='__midnoxSpieleStyle'}

<div class="section">
	<div class="mxsGrid">
		{foreach from=$games item=g}
			<a class="mxsCard" href="{link controller='Spiel'}game={$g.id}{/link}">
				<img src="{$g.url}banner.png" alt="" loading="lazy">
				<div class="mxsBody">
					<h2>{$g.name}</h2>
					<p>{$g.de}</p>
					<small><span>{icon name='users'} {#$g.players} Spieler</span><span>{icon name='trophy'} {#$g.entries} Bestwerte</span></small>
					<span class="mxsPlay">{icon name='play'} Spielen</span>
				</div>
			</a>
		{/foreach}
	</div>
</div>

<div class="mxsCols">
	<section class="section">
		<h2 class="sectionTitle">{icon name='clock'} Neueste Bestwerte</h2>
		{if $latest|count}
			<table class="mxsTable">
				<thead><tr><th>Spiel</th><th>Mitglied</th><th class="mxsNum">Punkte</th></tr></thead>
				<tbody>
					{foreach from=$latest item=entry}
						<tr>
							<td><a href="{link controller='SpieleHighscore'}game={$entry.game}&mode={$entry.mode}{/link}">{$entry.gameName}</a><br><small>{$entry.modeLabel}</small></td>
							<td><div class="mxsUser">{if $entry.profile}{user object=$entry.profile type='avatar24' ariaHidden='true' tabindex='-1'} {user object=$entry.profile}{else}{$entry.username}{/if}</div></td>
							<td class="mxsNum">{#$entry.score}</td>
						</tr>
					{/foreach}
				</tbody>
			</table>
		{else}
			<p class="mxsEmpty">Noch keine Ergebnisse – sei der Erste!</p>
		{/if}
	</section>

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
			<p class="mxsEmpty">Die Ruhmeshalle wartet noch auf ihre ersten Champions.</p>
		{/if}
	</section>
</div>

{include file='footer'}
