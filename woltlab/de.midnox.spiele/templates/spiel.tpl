{capture assign='pageTitle'}{$gameInfo.name}{/capture}
{capture assign='contentTitle'}{$gameInfo.name}{/capture}
{capture assign='contentDescription'}{$gameInfo.de}{/capture}

{capture assign='contentHeaderNavigation'}
	<li><a href="{link controller='SpieleList'}{/link}" class="button">{icon name='gamepad'} <span>Alle Spiele</span></a></li>
	<li><a href="{link controller='SpieleHighscore'}game={$game}{/link}" class="button">{icon name='trophy'} <span>Bestenlisten</span></a></li>
{/capture}

{include file='header'}
{include file='__midnoxSpieleStyle'}

<div class="section">
	<div class="mxsPlayer">
		<iframe id="mxsFrame" src="{$gameUrl}" title="{$gameInfo.name}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe>
	</div>
	<div class="mxsBar">
		<button type="button" class="button small" id="mxsFs">{icon name='expand'} <span>Vollbild</span></button>
		<span>Steuerung: {$gameInfo.controls}</span>
		{if !$__wcf->user->userID}<span class="mxsHint">Melde dich an, damit deine Ergebnisse in die Bestenliste kommen.</span>{/if}
	</div>
</div>

<div class="mxsCols">
	<section class="section">
		<h2 class="sectionTitle">{icon name='trophy'} Bestenliste</h2>
		{if $modes|count > 1}
			<div class="mxsModes">
				{foreach from=$modes item=m}
					<a href="{link controller='Spiel'}game={$game}&mode={$m.mode}{/link}"{if $m.mode == $mode} class="active"{/if}>{$m.label}</a>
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
			<p><a href="{link controller='SpieleHighscore'}game={$game}&mode={$mode}{/link}">Komplette Bestenliste anzeigen</a></p>
		{else}
			<p class="mxsEmpty">Noch keine Ergebnisse – sei der Erste!</p>
		{/if}
	</section>

	<section class="section">
		<h2 class="sectionTitle">{icon name='medal'} Deine Bestwerte</h2>
		{if $__wcf->user->userID}
			{if $myBest|count}
				<table class="mxsTable">
					<thead><tr><th>Modus</th><th class="mxsNum">Punkte</th><th class="mxsNum">Platz</th><th class="mxsNum">Runden</th></tr></thead>
					<tbody>
						{foreach from=$myBest item=b}
							<tr><td>{if $b.modeLabel}{$b.modeLabel}{else}{$b.mode}{/if}</td><td class="mxsNum">{#$b.score}</td><td class="mxsNum">{#$b.rank}.</td><td class="mxsNum">{#$b.plays}</td></tr>
						{/foreach}
					</tbody>
				</table>
			{else}
				<p class="mxsEmpty">Du hast hier noch kein Ergebnis. Los geht's!</p>
			{/if}
		{else}
			<p class="mxsEmpty">Melde dich an, um deine Bestwerte zu sehen.</p>
		{/if}
	</section>
</div>

<div class="mxsToast" id="mxsToast"></div>
<span id="mxsData" hidden data-game="{$game}" data-score-url="{link controller='SpieleScore'}{/link}" data-list-url="{link controller='SpieleList'}{/link}" data-token="{csrfToken type=url}" data-user="{$__wcf->user->userID}"></span>

{literal}
<script data-relocate="true">
(function () {
	var D = document.getElementById('mxsData').dataset, frame = document.getElementById('mxsFrame'), toast = document.getElementById('mxsToast'), tt = 0;
	function show(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('show'); }, 4500); }
	function num(n) { return Number(n).toLocaleString('de-DE'); }
	document.getElementById('mxsFs').addEventListener('click', function () { try { (frame.requestFullscreen || frame.webkitRequestFullscreen).call(frame); } catch (e) {} frame.focus(); });
	frame.addEventListener('load', function () { try { frame.contentWindow.focus(); } catch (e) {} });
	window.addEventListener('message', function (e) {
		if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
		var d = e.data || {};
		if (d.type === 'midnox-exit') { location.href = D.listUrl; return; }
		if (d.type !== 'midnox-score' || D.user === '0') return;
		var body = new FormData();
		body.append('game', D.game); body.append('mode', String(d.mode || '')); body.append('score', String(d.score | 0)); body.append('label', String(d.label || ''));
		fetch(D.scoreUrl + (D.scoreUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + D.token, { method: 'POST', body: body, credentials: 'same-origin', headers: { 'X-XSRF-TOKEN': decodeURIComponent(D.token), 'X-Requested-With': 'XMLHttpRequest' } })
			.then(function (r) { return r.json(); })
			.then(function (j) { if (!j || !j.ok) return; show(j.record ? '🏆 Neuer Bestwert: ' + num(j.best) + ' Punkte – Platz ' + j.rank + (d.label ? ' (' + d.label + ')' : '') : '✔ Ergebnis gezählt · dein Bestwert: ' + num(j.best) + ' (Platz ' + j.rank + ')'); })
			.catch(function () {});
	});
})();
</script>
{/literal}

{include file='footer'}
