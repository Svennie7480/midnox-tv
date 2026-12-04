<tr{if $entry.userID == $__wcf->user->userID} class="mxsMe"{/if}>
	<td class="mxsRank">{if $rank == 1}🥇{elseif $rank == 2}🥈{elseif $rank == 3}🥉{else}{#$rank}{/if}</td>
	<td><div class="mxsUser">{if $entry.profile}{user object=$entry.profile type='avatar24' ariaHidden='true' tabindex='-1'} {user object=$entry.profile}{else}{$entry.username}{/if}</div></td>
	<td class="mxsNum">{#$entry.score}</td>
	<td><small>{time time=$entry.time}</small></td>
</tr>
