(() => {
  'use strict';
  const {ico, crest, badge} = Art;
  const $ = query => document.querySelector(query);
  const app = $('#app'), dlg = $('#dialog'), tags = Draft.roles, sides = [0, 1];
  const html = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const pair = fn => sides.map(fn).join('');
  const num = n => n.toLocaleString('en-US');
  const option = (val, text, sel) => `<option value="${html(val)}" ${sel===val?'selected':''}>${html(text)}</option>`;
  const dot = t => `<i class="dot t${t}"></i>`;
  const key = 'lastpick-atlas:v1';
  let series = Example, page = 'draft', result, byName, notice, chosen, other, historyIndex;
  let filter = {role:'All',set:'available',query:''};
  let imported = false;
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=ico(el.dataset.icon,16));
  try {
    const cache = JSON.parse(localStorage.getItem(key));
    if (cache) {
      series = Draft.validate(cache.series);
      imported = !!cache.imported;
    }
  } catch { /* Storage is optional, including when opened as a file. */ }

  function say(msg) {
    const toast = $('#toast');
    toast.textContent=msg;
    clearTimeout(notice);
    notice=setTimeout(()=>toast.textContent='', 3300);
  }

  function modal(title, body, wide=false) {
    dlg.className = wide?'wide':'';
    dlg.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${html(title)}</h2><button class="close" aria-label="Close" data-act="close">${ico('cross',20)}</button></div>${body}`;
    if (!dlg.open) dlg.showModal();
  }

  function save(next, msg, reset=false) {
    series=Draft.validate(next);
    if(dlg.open) dlg.close();
    if(reset) {
      filter={role:'All',set:'available',query:''};
      window.scrollTo(0,0);
    }
    try {localStorage.setItem(key,JSON.stringify({series, imported}))}
    catch {msg+=' · Export to keep a copy. Storage unavailable.'}
    page='draft';
    render();
    say(msg);
  }

  function reportTurn(game, status) {
    const done = game.actions.length, next = status.turn;
    const segments = Draft.schedule(game.first).map(({team,kind},i)=>
      `<b class="t${team} ${i===done?'now':i<done?'past':''} ${[6,12,16].includes(i)?'gap':''}" title="${i+1} · ${html(series.teams[team])} ${kind}"></b>`).join('');
    return `<div class="phase"><div class="turn">${next ?
      `<span class="live"></span><strong>${html(series.teams[next.team])} to ${next.kind}</strong>` :
      `<strong>${ico('check')} Draft complete</strong>`}</div>
      <div class="timeline" aria-label="Draft progress">${segments}</div>
      <span class="mono">${next?String(done+1).padStart(2,'0'):'20'} / 20</span>
      ${!next && series.games.length<5 ? `<button class="btn lime" data-act="next">Next game ${ico('arrow')}</button>` : ''}
      <button class="undo" aria-label="Undo" data-act="undo" ${series.games.length===1&&!done?'disabled':''}>${ico('undo')} Undo</button></div>`;
  }

  function lineup(t, status, game, live) {
    const isNext = kind => live && status.turn?.team===t && status.turn.kind===kind;
    const picks = status.picks[t], bans=status.bans[t];
    const five = fn => Array.from({length:5},(_,i)=>fn(i)).join('');
    const slot = (name, idx, active, ban) => {
      if (name) return `<button class="piece ${ban?'blocked':''}" title="${ban?'Ban':'Pick'} · ${html(name)} · ${byName.get(name).roles.join(' / ')}" data-act="inspect" data-name="${html(name)}">${badge(name)}<span>${html(name)}</span></button>`;
      if(active) return `<button class="piece open" data-act="focus" aria-label="Choose next ${ban?'ban':'pick'}">${ico(ban?'ban':'plus',ban?18:24)}${ban?'':'<span>Pick</span>'}</button>`;
      return `<div class="piece empty"><span>${ban?'':String(idx+1).padStart(2,'0')}</span></div>`;
    };
    return `<section class="side t${t}">
      <div class="team"><em>${crest(t)}</em><h2>${html(series.teams[t])}</h2><small>${game.first===t?'1st pick':'2nd pick'}</small></div>
      <div class="picks">${five(i=>slot(picks[i],i,isNext('pick')&&i===picks.length,false))}</div>
      <div class="bans"><small>BANS</small>${five(i=>slot(bans[i],i,isNext('ban')&&i===bans.length,true))}</div>
    </section>`;
  }

  function metrics() {
    const depth=sides.map(t=>Routes.depth(series,t));
    const max=Math.max(1,...depth.flatMap(Object.values));
    return `<section class="card metrics">
      <div class="metric-head"><h2>Role depth</h2><button data-act="routes" aria-label="Explain role depth">${ico('info',18)}</button><small>Open comfort picks</small></div>
      <div class="keys">${pair(t=>`<span>${dot(t)}${html(series.teams[t])}</span>`)}</div>
      <div class="bars">${tags.map(role=>`<button class="bar-row" data-act="lane" data-role="${role}">${ico(role,15)}<span>${role}</span>
        <div>${pair(t=>`<div class="track"><i class="t${t}" style="width:${100*depth[t][role]/max}%"></i></div>`)}</div>
        ${pair(t=>`<b class="t${t}">${depth[t][role]}</b>`)}</button>`).join('')}</div>
      <button class="routes" data-act="routes"><strong>Full lineups</strong>${pair(t=>`<span>${dot(t)}${num(Routes.count(series,t))}</span>`)}${ico('arrow',16)}</button></section>`;
  }

  function board() {
    const g = series.games.at(-1);
    return `<div class="hero"><div><h1>Fearless draft</h1><span class="tag">BO5</span><button class="source" data-act="guide">${ico('stack',14)}${imported?'Imported series':'Synthetic data'}</button></div>
      <div class="steps">${Array.from({length:5},(_,i)=>{
        const d=i+1-series.games.length;
        return `<button title="${d<0?'Review completed draft':d===0?'Current draft':'Complete the previous draft to advance'}" class="${d===0?'active':''}" ${d>0?'disabled':''} data-act="${d<0?'history':'draft'}" data-game="${i}">${d<0?ico('check',15):''}Game ${i+1}</button>`;
      }).join('')}</div></div>
      <div class="overview">
        <section class="board">${reportTurn(g,result)}<div class="match">${pair(t=>lineup(t,result,g,true))}</div></section>
        ${metrics()}
      </div>
      <section class="card pool" id="pool">
        <div class="poolhead"><h2>Champion pool</h2><span class="small-count">${result.available.length} of ${series.pool.length} available</span>
        <button data-act="locks" class="chip ${filter.set==='locked'?'selected':''}">${ico('lock',14)}${result.locked.length} Fearless locks</button>
        <div class="spacer"></div><button class="text" data-act="poolinfo">${ico('info',15)} Pool key</button>
        <label class="search">${ico('search')}<input type="search" id="query" maxlength="40" aria-label="Search pool" placeholder="Search by name" value="${html(filter.query)}"></label></div>
        <div class="rowfilters"><div class="roles">${['All',...tags].map(r=>`<button data-act="role" data-role="${r}" class="${filter.role===r?'on':''}">${ico(r==='All'?'grid':r,15)}${r}</button>`).join('')}</div>
        <select aria-label="Pool status" id="set">${Object.entries({available:'Available',locked:'Fearless locks',current:'This game',all:'All names',a:series.teams[0]+' · comfort',b:series.teams[1]+' · comfort'}).map(([k,v])=>option(k,v,filter.set)).join('')}</select></div>
        <div class="tiles" id="tiles"></div>
      </section>`;
  }

  function drawTiles() {
    const available = new Set(result.available), locked=new Map(result.locked.map(x=>[x.name,x]));
    const filterText=filter.query.trim().toLowerCase();
    const entries=series.pool.filter(x=>{
      if (filter.role!=='All'&&!x.roles.includes(filter.role)) return false;
      if (!x.name.toLowerCase().includes(filterText)) return false;
      switch(filter.set){
        case 'all':return true;
        case 'locked':return locked.has(x.name);
        case 'current':return !locked.has(x.name)&&!available.has(x.name);
        case 'a':case 'b':return available.has(x.name)&&x.comfort[filter.set==='a'?0:1];
        default:return available.has(x.name);
      }
    });
    $('#tiles').innerHTML=entries.map(x=>{
      const lock=locked.get(x.name), ok=available.has(x.name);
      const ban=result.bans.some(a=>a.includes(x.name));
      return `<button data-act="inspect" data-name="${html(x.name)}" class="tile ${ok?'':'unavailable'}" title="${html(x.name)} · ${x.roles.join(' / ')}">
        ${badge(x.name)}<div><strong>${html(x.name)}</strong><small>${ok?x.roles.join(' / '):lock?'G'+lock.game+' locked':ban?'Banned':'Picked'}</small></div>
        <div class="flags">${ok?pair(t=>`<i class="dot t${t} ${x.comfort[t]?'':'off'}" aria-label="${html(series.teams[t])} ${x.comfort[t]?'comfortable':'untrained'}"></i>`):ico(lock?'lock':ban?'ban':'check',14)}</div></button>`;
    }).join('') || `<div class="none">No names match these filters. <button data-act="clear" class="text">Show available</button></div>`;
  }

  function showReview() {
    const i=historyIndex, game=series.games[i], subset={...series,games:series.games.slice(0,i+1)};
    const view=Draft.status(subset);
    const before=Draft.status({...subset,games:[...subset.games.slice(0,-1),{first:game.first,actions:[]}]});
    return `<div class="hero"><div><h1>Series review</h1><span class="tag">BO5</span></div><button class="btn" data-act="draft">Back to draft ${ico('arrow')}</button></div>
    <section class="card strip"><h2>Pool at first ban</h2><p>Every pick carries over for both teams. Each game resets the regular bans.</p>
      <div class="history-row">${series.games.map((g,n)=>`<button class="${i===n?'selected':''}" data-act="history" data-game="${n}">
        <div>Game ${n+1} <small>${g.actions.length}/20 steps</small></div>
        <div class="stripbar"><b style="width:${100*(1-n*10/series.pool.length)}%"></b></div><div>${series.pool.length-n*10} available <small>${10*n} locked</small></div>
      </button>`).join('')}</div></section>
    <div class="review"><div><section class="board"><div class="match">${pair(t=>lineup(t,view,game,false))}</div></section>
      <section class="card historylocks"><h2>Game ${i+1} · ${before.locked.length} prior picks</h2>
      ${Array.from({length:i},(_,n)=>`<h3>From game ${n+1}</h3><div>${before.locked.filter(x=>x.game===n+1).map(l=>`<span>${dot(l.team)}${html(l.name)}</span>`).join('')}</div>`).join('')||'<p>Both teams start game 1 with the entire pool.</p>'}</section></div>
      <section class="card log"><h2>Game ${i+1} · Turn log</h2>${game.actions.map((name,k)=>{
        const step=Draft.schedule(game.first)[k];
        return `<div><small>${String(k+1).padStart(2,'0')}</small>${dot(step.team)}<span>${html(series.teams[step.team])}</span><small>${step.kind}</small><strong>${html(name)}</strong></div>`;
      }).join('')||'<p>Waiting for the first ban.</p>'}</section></div>`;
  }
  function render() {
    byName=new Map(series.pool.map(x=>[x.name,x]));
    result=Draft.status(series);
    document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('current',x.dataset.act===page));
    $('#source').textContent='Source template · '+series.source;
    app.innerHTML=page==='draft'?board():showReview();
    if(page==='draft') drawTiles();
  }

  function lineupDetail(state,t,alternative) {
    // Prefer a witness independent of the other trial. Moving its entry to
    // the end of the optional list preserves the real pool and all counts.
    const ordered = alternative ? {...state,pool:state.pool.slice().sort((a,b)=>
      Number(a.name===alternative)-Number(b.name===alternative))} : state;
    const route = Routes.example(ordered,t);
    return `<div class="detail t${t}"><h3>${dot(t)}${html(state.teams[t])}${alternative?' · Example':''}</h3>
      ${route?tags.map(r=>`<div>${ico(r,15)}${r}<b>${html(route[r])}</b></div>`).join(''):
        `<p>No full assignment. Check role conflicts or rehearse an option outside this team's comfort pool.</p>`}</div>`;
  }
  function explain() {
    modal('What counts as a lineup?',`<p>Five distinct names, one for each role. Every pick is mandatory, even a stretch pick. Open slots use only available names marked comfortable for that team. Flex swaps count separately.</p>
      <p>Depth bars count remaining comfort options, even in roles already filled. One flex can appear in two bars but can fill only one slot.</p>
      <h3>One possible assignment per team</h3><div class="split">${pair(t=>lineupDetail(series,t))}</div>
      <p>Each side is counted independently. Both examples may rely on the same name. Counts measure flexibility and do not predict wins.</p>`,true);
  }

  function trial(name) {
    const x=byName.get(name), next=Draft.play(series,name), t=result.turn.team;
    return `<section class="trial">
      <div class="trialname">${badge(name)}<div><h3>${html(name)}</h3>${x.roles.join(' / ')}</div></div>
      <div class="label">${result.turn.kind==='pick'?(x.comfort[t]?'Comfort pick':'Outside comfort'):'Removed for this game'}</div>
      ${pair(j=>`<div class="score">${dot(j)}<span>${html(series.teams[j])}</span><s>${num(Routes.count(series,j))}</s>${ico('arrow',15)}<strong>${num(Routes.count(next,j))}</strong></div>`)}
      ${lineupDetail(next,t,name===chosen?other:chosen)}
      <button class="btn primary" data-act="commit" data-name="${html(name)}">${result.turn.kind==='pick'?'Pick':'Ban'} ${html(name)} ${ico('arrow')}</button>
    </section>`;
  }

  function contrast(team) {
    if (!other) return '';
    const a=Draft.play(series,chosen), b=Draft.play(series,other);
    const diff=t=>Routes.count(a,t)-Routes.count(b,t);
    const ours=diff(team), theirs=diff(1-team);
    const subject=html(series.teams[team]), foe=html(series.teams[1-team]);
    const extra=(d,modifier='')=>num(Math.abs(d))+' '+modifier+(Math.abs(d)===1?'assignment':'assignments');
    const words = [];
    if(ours) words.push(`${html(ours>0?chosen:other)} keeps ${extra(ours,'more ')} open for ${subject}.`);
    else words.push(`Both choices leave ${subject} with ${extra(Routes.count(a,team))}.`);
    if(theirs) words.push(`${html(theirs<0?chosen:other)} leaves ${foe} with ${num(Math.abs(theirs))} fewer.`);
    else words.push(`${foe} has the same count either way.`);
    return `<div class="difference">${ico('swap',18)}<span>${words.join(' ')}</span></div>`;
  }

  function preview() {
    const t=result.turn, names=result.available.filter(n=>n!==chosen);
    if (!names.includes(other)) {
      const entry=byName.get(chosen);
      other=names.find(n=>byName.get(n).roles.some(r=>entry.roles.includes(r)))||names[0];
    }
    modal(`Compare ${t.kind}s`, `<p><b>${html(series.teams[t.team])}</b> · Game ${series.games.length} · Step ${series.games.at(-1).actions.length+1}. Compare full lineups before and after either choice.</p>
      ${other?`<label class="compare">Compare ${html(chosen)} with<select aria-label="Comparison pick" id="other">${names.slice().sort().map(n=>option(n,n+' · '+byName.get(n).roles.join('/'),other)).join('')}</select></label>`:''}
      ${contrast(t.team)}
      <div class="split">${trial(chosen)}${other?trial(other):''}</div>
      <p class="fine">Counts keep every committed pick and use comfort options for remaining roles. Flex swaps count separately. The two teams are evaluated independently, before any reply.</p>
      <button class="text" data-act="edit" data-name="${html(chosen)}">Edit ${html(chosen)} comfort flags</button>`,true);
  }

  function inspect(name) {
    const x=byName.get(name);
    if(page==='draft' && result.turn && result.available.includes(name)){
      chosen=name;
      other=null;
      return preview();
    }
    const i=page==='draft'?series.games.length-1:historyIndex;
    const s=Draft.status({...series,games:series.games.slice(0,i+1)});
    const lock=s.locked.find(l=>l.name===name);
    const team=sides.find(t=>s.bans[t].includes(name)||s.picks[t].includes(name));
    let reason=i===4?'Game 5 complete. Review this series or open a new one.':
      'Draft complete. Start the next game or review the series.';
    if(lock) reason=`${series.teams[lock.team]} picked ${name} in game ${lock.game}. Fearless locks it for both teams through the end of this series.`;
    else if(team!==undefined) reason=s.bans[team].includes(name)?
      `${series.teams[team]} banned ${name} in game ${i+1}. This ban expires at the end of the game.`:
      `${series.teams[team]} picked ${name} in game ${i+1}. It stays unavailable to both teams.`;
    modal(name, `<div class="trialname">${badge(name)}${x.roles.join(' / ')}</div><p>${html(reason)}</p>
      ${lock?`<button class="btn" data-act="history" data-game="${lock.game-1}">Review game ${lock.game} ${ico('arrow')}</button>`:''}`);
  }
  function edit(name) {
    const x=byName.get(name);
    modal('Practice pool',`<p>Mark which teams have prepared <strong>${html(name)}</strong> for ${x.roles.join(' / ')}. The setting applies across your series and is saved with exports.</p>
      ${pair(t=>`<label class="toggle"><input id="flag${t}" type="checkbox" ${x.comfort[t]?'checked':''}> ${dot(t)}${html(series.teams[t])}</label>`)}
      <button class="btn primary" data-act="flags" data-name="${html(name)}">Save comfort flags</button>`);
  }
  function guide() {
    modal('Draft room guide',`<h3>1. Rehearse a decision</h3>
      <p>Open the Game 3 sample. Select Kestrel and compare with Onyx. Each panel shows how many complete role assignments remain for each side. Try a pick, then Undo to take a different path.</p>
      <h3>2. Test your reserves</h3><p>In the Game 5 sample, filter Support. Compare Nimbus with Gossamer, then try the opponent's reply. A zero means no lineup fits your current assumptions. A stretch pick can change that.</p>
      <h3>3. Follow the series</h3><p>Choose the first drafting team independently of map color. Each draft follows 6 bans, 6 picks, 4 bans and 4 picks. All 10 picks lock for both sides in later games. Bans reset. Plan up to five games without simulating scores.</p>
      <h3>Bring your own practice sheet</h3><p>Export JSON before replacing your board. Open imports a validated file. Session changes are kept locally when browser storage is available. Use synthetic or authorized data only.</p>
      <p><b>Source template</b> · ${html(series.source)} New series keep the source pool. Any edits are local scenarios.</p>
      <p>For pre-match planning only. No live game, telemetry or official assets. See the repository for the <a href="docs/METHOD.md" target="_blank" rel="noopener">calculation and sources</a>.</p>`);
  }

  function openMenu() {
    modal('Open a series', `<p>Opening a board replaces the current one. Export first to keep your changes.</p>
      <div class="menu">
        <button data-act="sample3"><b>Game 3 · The flex pick</b><small>20 locks · Compare Kestrel and Onyx</small></button>
        <button data-act="sample5"><b>Game 5 · Last support</b><small>40 locks · Compare Nimbus and Gossamer</small></button>
        <button data-act="blank"><b>New series</b><small>Keep the current pool and choose who drafts first</small></button>
        <button data-act="import"><b>Import JSON</b><small>Open a saved board or a converted roster</small></button>
      </div>`);
  }

  function startMenu(reset) {
    modal('Who drafts first?',`<p>${reset?'Start a new series with the current pool. All existing picks and bans will clear.':'All ten picks join the shared lock list. Bans reset for the new game.'} Draft order is independent of map color.</p>
      <div class="menu">${pair(t=>`<button data-act="${reset?'reset':'advance'}" data-team="${t}"><b>${dot(t)}${html(series.teams[t])}</b></button>`)}</div>`);
  }
  function exportBoard() {
    const blob=new Blob([JSON.stringify(series,null,2)+'\n'],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='lastpick-g'+series.games.length+'-turn'+series.games.at(-1).actions.length+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  }

  document.addEventListener('click', e=>{
    const button=e.target.closest('[data-act]');
    if(!button) return;
    e.preventDefault();
    const {act,role,name,game,team}=button.dataset;
    try {
      switch(act) {
        case 'draft': case 'history':
          dlg.close();
          page=act;
          historyIndex=game===undefined?series.games.length-1:Number(game);
          render();
          window.scrollTo(0,0);
          break;
        case 'open':case 'load':openMenu();break;
        case 'blank':startMenu(true);break;
        case 'next':startMenu(false);break;
        case 'reset':save({...series,games:[{first:+team,actions:[]}]},'New series started',true);break;
        case 'advance':save(Draft.advance(series,+team),'Bans cleared · 10 new locks',true);break;
        case 'sample3':case 'sample5':
          imported=false;
          save(act==='sample3'?Example:{...Example,...LatePlan},'Synthetic series loaded',true);
          break;
        case 'import':$('#file').click();break;
        case 'export':exportBoard();break;
        case 'guide':guide();break;
        case 'close':dlg.close();break;
        case 'undo':save(Draft.undo(series),'Undid the last step',true);break;
        case 'routes':explain();break;
        case 'lane':case 'role':
          filter.role=role;
          if(act==='lane') filter={role,set:'available',query:''};
          render();
          if(act==='lane') $('#pool').scrollIntoView({block:'start'});
          else document.querySelector('.roles .on').focus({preventScroll:true});
          break;
        case 'focus':
          filter={role:'All',set:'available',query:''};
          render();
          $('#query').focus();
          $('#pool').scrollIntoView({block:'start'});
          break;
        case 'locks':case 'clear':
          filter={role:'All',set:act==='locks'&&filter.set!=='locked'?'locked':'available',query:''};
          render();break;
        case 'inspect':inspect(name);break;
        case 'edit':edit(name);break;
        case 'flags':{
          const comfort=sides.map(t=>$('#flag'+t).checked);
          const pool=series.pool.map(x=>x.name===name?{...x,comfort}:x);
          save({...series,pool},'Practice pool updated');
          break;
        }
        case 'commit':
          save(Draft.play(series,name),name+(result.turn.kind==='ban'?' banned':' picked'),true);
          break;
        case 'poolinfo':modal('Reading the pool',`<p>${pair(t=>`${dot(t)} ${html(series.teams[t])}<br>`)}</p><p>Each colored dot marks a team that has practiced this option. An empty dot means the option is outside its comfort pool. Select an available name to compare it, or edit its comfort flags.</p><p>Use the status menu to inspect earlier locks and this game's bans. Select a name to see why it is unavailable.</p>`);break;
      }
    } catch (err) {modal('Could not apply change',`<p>${html(err.message)}</p>`)}
  });
  document.addEventListener('input', e=>{
    if(e.target.id==='query'){filter.query=e.target.value;drawTiles()}
  });
  document.addEventListener('change',async e=>{
    const el=e.target;
    if(el.id==='set'){
      filter.set=el.value;
      $('[data-act="locks"]').classList.toggle('selected',filter.set==='locked');
      drawTiles();
    }
    if(el.id==='other'){other=el.value;preview();$('#other').focus()}
    if(el.id==='file'&&el.files[0]) {
      const f=el.files[0];
      el.value='';
      try {
        if(f.size>1024*1024) throw new Error('Choose a JSON file under 1 MiB.');
        const bytes=new Uint8Array(await f.arrayBuffer());
        const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':'utf-8';
        const next=Draft.validate(JSON.parse(new TextDecoder(encoding,{fatal:true}).decode(bytes)));
        imported=true;
        save(next,'Series imported',true);
      } catch(err){modal('Import rejected',`<p>${html(err.message)}</p><p>Your existing board is unchanged.</p><button class="btn" data-act="import">Choose another file</button>`)}
    }
  });
  render();
})();
