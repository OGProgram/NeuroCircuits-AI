/* NeuroCircuits AI. The DOM is driven by a single cohort and view state. */
(() => {
  'use strict';
  const data = window.SEAAD;
  const {cohort, cluster, csv, findRows, letter, sum} = window.Cohort;
  const $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-US');
  const pct = (v, places=1) => v && v*100 < 10**(-places)
      ? '<' + (10**(-places)).toFixed(places) + '%' : (v*100).toFixed(places) + '%';
  const plural = (n,s) => fmt(n) + ' ' + s + (n===1?'':'s');
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
      .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const paths = {
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    people:'<circle cx="9" cy="8" r="3.7"/><path d="M2 20v-1.4a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V20M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a5 5 0 0 1 4 5v1"/>',
    book:'<path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/>',
    stars:'<path d="M10 3.5c1 6.4 2 7.5 8.5 8.5C12 13 11 14 10 20.5 9 14 8 13 1.5 12 8 11 9 10 10 3.5ZM19 2v5m-2.5-2.5h5M19 17v4m-2-2h4"/>',
    brain:'<path d="M12 5a3.3 3.3 0 0 1 6.5.6A4.5 4.5 0 0 1 21 12a4.4 4.4 0 0 1-2 6.5A3.7 3.7 0 0 1 12 19V5a3.3 3.3 0 0 0-6.5.6A4.5 4.5 0 0 0 3 12a4.4 4.4 0 0 0 2 6.5A3.7 3.7 0 0 0 12 19M5.5 5.6q.5 3 3 3M18.5 5.6q-.5 3-3 3M5 18.5q-.3-3.6 3-4.3M19 18.5q.3-3.6-3-4.3M12 9q-1 3-3 3"/>',
    cell:'<path d="M20.5 6.6c2 2.7 2 7.3-.2 10.3-2.3 3.2-6.4 5.8-10 4.8C5.6 20.4 2.5 17 2 13 1.6 9.6 4.7 3.8 9.7 2.4c4.1-1.2 8.7 1.3 10.8 4.2Z"/><circle cx="11" cy="11.5" r="3.6"/><path d="M15 17h.1M17 8h.1M6.3 15H6"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    activity:'<path d="M2 12h4l3-9 5 18 3-9h5"/>',
    down:'<path d="m6 9 6 6 6-6"/>', right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',
    reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
    download:'<path d="M4 16v3q0 2 2 2h12q2 0 2-2v-3M12 3v12m-5-5 5 5 5-5"/>',
    search:'<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.35"/>',
    light:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4"/>',
    x:'<path d="M6 6l12 12M18 6 6 18"/>', lab:'<path d="M9 3v7L3 19q-1 2 1.5 2h15q2.5 0 1.5-2l-6-9V3M7 3h10M6 15h12"/>',
    sort:'<path d="m8 8 4-4 4 4m0 8-4 4-4-4"/>',
    table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.8">${paths[name]}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
  const info = (topic, title) => `<button class="infobtn" data-info="${topic}" aria-label="${title}" aria-haspopup="dialog">${icon('info')}</button>`;
  const options = (title, entries) => `<option value="">${title}</option>` +
    entries.map(([v,label])=>`<option value="${v}">${label}</option>`).join('');
  $('region').innerHTML = options('All brain regions',Object.entries(data.regions).map(([code,name]) => [code,code+' · '+name]));
  $('status').innerHTML = options('All cognitive statuses',data.states.map(x=>[x,x]));
  $('pathology').innerHTML = options('All pathology levels',data.levels.map(x=>[x,x==='Not AD'?x:x+' pathology']));
  // Retain full choice names in native menus and use compact defaults when space is limited.
  const narrow = matchMedia('(max-width:925px)');
  function adaptLabels() {
    $('status').options[0].text=narrow.matches?'Cognitive status':'All cognitive statuses';
    $('pathology').options[0].text=narrow.matches?'AD pathology':'All pathology levels';
  }
  narrow.addEventListener('change',adaptLabels);
  adaptLabels();
  const names = {overview:'Cohort overview',donors:'Donor explorer',clustering:'AI clustering'};
  const filters = ['region','status','pathology'];
  const state = {view:'overview', unit:'nuclei', k:2, search:'', page:0, sort:'id', dir:1, group:-1};
  const colors = ['#6755e7','#22b6ae','#ffae66','#afa3f5','#448ed3'];
  const pageSize = 10;
  let current, model, matched, previousFocus, toastTimer;
  const getFilters = () => Object.fromEntries(filters.map(key=>[key,$(key).value]));
  const goTo = () => {
    const hash = location.hash.slice(1);
    if (hash === 'main' && current) return;
    if ($('dialog').open) $('dialog').close();
    state.view = Object.hasOwn(names,hash)?hash:'overview';
    document.title = 'NeuroCircuits AI | ' + names[state.view];
    document.querySelectorAll('nav a').forEach(a=>{
      if (a.hash === '#'+state.view) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    state.search=''; state.page=0; state.group=-1;
    render();
    window.scrollTo(0,0);
    if (hash) $('main').focus({preventScroll:true});
  };
  function heading() {
    const {nuclei,rows,regions,typeCounts} = current;
    if (state.view !== 'overview') {
      const sub = state.view === 'donors'
        ? 'Select a donor code to see regional counts and cell composition.'
        : 'Group donors by the mix of immune cell supertypes in their samples.';
      return `<section class="subhead"><div><h1>${names[state.view]}</h1><p>${sub}</p></div>
        <div class="small-count">${icon('people')} ${plural(rows.length,'donor')}<b>·</b> ${fmt(nuclei)} nuclei</div></section>`;
    }
    const metrics = [['cell',nuclei,'Immune nuclei'],['people',rows.length,'Donors'],
      ['brain',regions.length,'Brain regions'],['layers',typeCounts.filter(Boolean).length,'Cell supertypes']];
    return `<section class="hero"><img alt="" src="assets/brain.png" class="brain-art">
      <div class="hero-copy"><h1>Cohort overview</h1>
        <p>Seattle Alzheimer’s Disease Brain Cell Atlas (SEA-AD)</p></div>
      <dl class="stats">${metrics.map(([sym,n,title])=>`<div><dt><span>${icon(sym)}</span>${title}</dt><dd>${fmt(n)}</dd></div>`).join('')}</dl>
      </section>`;
  }

  // A common baseline and a common scale across both status series.
  function regionChart() {
    const unit = state.unit, list = current.regions, isN = unit === 'nuclei';
    const peak = Math.max(...list.flatMap(r=>r[unit]));
    const step = [1,2,3,4,5,6,8,10,12,15,20,25,30,40,50,100,200,250,500,1000,1500,2000,2500,3000,4000,5000,6000,8000,10000].find(v=>v*4>=peak);
    const top = step*4;
    const scale = Array.from({length:5},(_,i)=>{
      const v=i*step;
      return `<span class="tick" style="bottom:${25*i}%"><span>${v>=1000?v/1000+'k':v}</span></span>`;
    }).join('');
    const bars = list.map(r=>{
      const label = `${data.regions[r.code]} (${r.code})\nNo dementia  ·  ${fmt(r[unit][0])} ${unit}\nDementia  ·  ${fmt(r[unit][1])} ${unit}`;
      return `<button class="bar-pair" data-region="${r.code}" data-tip="${esc(label)}" aria-label="${esc(label)}. View region details.">
        ${r[unit].map((v,i)=>`<span class="bar series${i}" style="height:${v/top*100}%"></span>`).join('')}
        <span class="x-label">${r.code}</span></button>`;
    }).join('');
    return `<section class="panel regions">
      <div class="panel-head"><h2>${isN?'Nuclei':'Donors'} by brain region ${info('regions','Regional counts and abbreviations')}</h2>
      <div class="switch" role="group" aria-label="Chart unit">${['nuclei','donors'].map(u=>`<button data-unit="${u}" aria-pressed="${unit===u}">${u==='nuclei'?'Nuclei':'Donors'}</button>`).join('')}</div></div>
      <div class="legend">${data.states.map((s,i)=>`<span><i class="dot series${i}"></i>${s}</span>`).join('')}</div>
      <div class="plot-wrap"><div class="barplot">${scale}<div class="columns">${bars}</div></div></div>
      ${list.length===1?`<p class="chart-note">${data.regions[list[0].code]} · ${fmt(sum(list[0][unit]))} ${unit}</p>`:''}
      </section>`;
  }
  function pathology() {
    const n = current.rows.length;
    let start=0;
    const arcs = current.byPathology.map((counts,i)=>{
      const share = sum(counts)/n*100;
      const gap = share===100 ? 0 : Math.min(.55,share/3);
      const piece = `<circle cx="100" cy="100" r="83" pathLength="100" stroke="${colors[i]}" stroke-dasharray="${share-gap} ${100-share+gap}" stroke-dashoffset="${-start-gap/2}" />`;
      start+=share;
      return share?piece:'';
    }).join('');
    const total0=sum(current.byPathology.map(row=>row[0]));
    const group=total0?0:1;
    const a=current.byPathology[0][group], b=total0||n;
    const opts=getFilters();
    const insight=opts.pathology ? `<strong>${total0} of ${n}</strong> selected ${n===1?'donor':'donors'} had no dementia.` :
      `<strong>${a} of ${b}</strong> ${b===1?'donor':'donors'} ${group?'with':'without'} dementia had high AD pathology.`;
    return `<section class="panel pathology">
      <div class="panel-head"><h2>AD pathology ${info('pathology','Pathology by cognitive status')}</h2></div>
      <div class="ring-wrap"><div class="ring">
        <svg aria-hidden="true" viewBox="0 0 200 200"><g fill="none" stroke-width="30" transform="rotate(-90 100 100)">${arcs}</g></svg>
        <div><b>${n}</b><span>${n===1?'Donor':'Donors'}</span></div></div>
        <div class="ring-list">${data.levels.map((label,i)=>{
          const count=sum(current.byPathology[i]);
          return `<button data-level="${label}" ${count?'':'disabled'} aria-label="${label}, ${count} donors. Show donors.">
          <i class="dot" style="background:${colors[i]}"></i><span>${label}</span><b>${count}</b><span class="percent">${pct(count/n)}</span></button>`;
        }).join('')}</div></div>
      <div class="insight">${icon('light')}<span>${insight}</span></div></section>`;
  }

  function typesTable(counts, total, rows) {
    const include = Boolean(rows);
    return `<div class="table-wrap"><table class="type-table"><thead><tr><th>Supertype</th><th>Nuclei</th><th>Share</th>${include?'<th>Donors</th>':''}</tr></thead>
      <tbody>${counts.map((n,i)=>({i,n})).sort((a,b)=>b.n-a.n).map(({i,n})=>{
        const p=n/total;
        return `<tr><th scope="row">${data.types[i]}</th><td>${fmt(n)}</td>
          <td><div class="progress"><span><i style="width:${100*p}%"></i></span>${pct(p,p<.01?2:1)}</div></td>${include?`<td>${rows.filter(r=>r.counts[i]>0).length}</td>`:''}</tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function overview() {
    return `<div class="dashboard">
      ${regionChart()}${pathology()}
      <section class="panel types"><div class="panel-head"><h2>Cell supertypes ${info('types','About cell supertypes')}</h2></div>
      ${typesTable(current.typeCounts,current.nuclei,current.rows)}</section>
      <section class="panel ai-preview"><div class="panel-head"><h2>${icon('stars')} AI clustering</h2><span class="tag">K-means</span></div>
      ${model.error?`<p>${model.error}</p>`:`<p>${plural(current.rows.length,'donor')} grouped by immune cell composition.</p>${scatter(true)}
      <div class="cluster-legend">${groupLegend()}</div>`}
      <a class="outline" href="#clustering">Explore clusters</a></section></div>`;
  }

  function donors() {
    return `<section class="panel donor-panel"><div class="panel-head">
      <h2>Donor records <span id="donor-count" class="tag">${current.rows.length}</span></h2>
      <label class="search">${icon('search')}<input id="search" type="search" autocomplete="off" maxlength="24" aria-label="Find a donor code" placeholder="Search donor code" value="${esc(state.search)}"></label></div>
      <div id="donor-list"></div></section>`;
  }
  function drawRows() {
    matched=findRows(data,current.rows,state.search,state.sort,state.dir);
    $('export').disabled=!matched.length;
    $('donor-count').textContent=matched.length;
    $('announce').textContent=plural(matched.length,'matching donor');
    if(!matched.length) {
      $('donor-list').innerHTML=`<div class="empty"><h3>No matching donor codes</h3><p>Try a shorter code such as 01.</p><button class="outline" id="clearSearch">Clear search</button></div>`;
      return;
    }
    const first=state.page*pageSize, visible=matched.slice(first,first+pageSize);
    const headers = [['id','Donor code'],['status','Cognitive status'],['pathology','AD pathology'],['regions','Regions'],['n','Nuclei'],['share','Micro-PVM_2 share']];
    $('donor-list').innerHTML=`<div class="table-wrap"><table class="donors"><thead><tr>${headers.map(([key,label])=>{
      const active=state.sort===key;
      return `<th ${active?`aria-sort="${state.dir===1?'ascending':'descending'}"`:''}><button data-sort="${key}">${label}${icon(active?'down':'sort')}</button></th>`;
    }).join('')}</tr></thead><tbody>${visible.map(row=>`<tr data-open="${row.id}">
      <th scope="row"><button class="textbtn" data-donor="${row.id}">${row.id}</button></th>
      <td>${row.status}</td><td>${row.pathology}</td><td>${row.parts.length}</td><td>${fmt(row.n)}</td>
      <td>${pct(row.shares[0])}</td></tr>`).join('')}</tbody></table></div>
      <div class="pager"><span>Showing ${first+1}–${first+visible.length} of ${plural(matched.length,'donor')}</span>
      <div><button class="icon-btn" data-page="-1" aria-label="Previous page" ${!first?'disabled':''}>${icon('left')}</button>
      ${state.page+1} / ${Math.ceil(matched.length/pageSize)}
      <button class="icon-btn" data-page="1" aria-label="Next page" ${first+pageSize>=matched.length?'disabled':''}>${icon('right')}</button></div></div>`;
  }


  const shape = i => `<span class="point p${i}" style="--dot:${colors[i]}"></span>`;
  const groupLegend = () => model.groups.map((g,i)=>`<span>${shape(i)}${letter(i)} · ${plural(g.members.length,'donor')}</span>`).join('');
  function scatter(compact=false) {
    const points = current.rows.map((d,i) => {
      const group=model.labels[i];
      const tooltip=`${d.id} · Cluster ${letter(group)}\nMicro-PVM_2  ·  ${pct(d.shares[0])}\nMicro-PVM_2_3-SEAAD  ·  ${pct(d.shares[1])}`;
      const style=`left:${d.shares[0]*100}%;bottom:${d.shares[1]*100}%`;
      return compact?`<span class="smallpt" style="${style}">${shape(group)}</span>`:
        `<button class="pt" style="${style}" tabindex="-1" aria-label="${esc(tooltip)}" data-tip="${esc(tooltip)}" data-donor="${d.id}">${shape(group)}</button>`;
    }).join('');
    const ticks = [0,25,50,75,100].map(v=>`<span class="yt" style="bottom:${v}%">${v}%</span><span class="xt" style="left:${v}%">${v}%</span>`).join('');
    return `<div class="scatter ${compact?'compact':''}"><div class="ylabel">Micro-PVM_2_3-SEAAD</div>
      <div class="scatter-map" role="group" aria-label="Donors plotted by two supertype shares. Group assignments are available under cluster members.">
      ${ticks}${points}</div><div class="xlabel">Micro-PVM_2</div></div>`;
  }
  function clustering() {
    const selector=`<div class="model-controls"><div class="model-label">${icon('stars')}<b>K-means</b> ${info('model','How the AI works')}</div>
      <div class="choose"><span>Clusters (k)</span><div class="switch" role="group" aria-label="Number of clusters">${[2,3,4,5].map(k=>`<button data-k="${k}" aria-pressed="${k===state.k}">${k}</button>`).join('')}</div></div>
      ${model.error?'':`<div class="score">Mean silhouette <b>${model.score.toFixed(3)}</b> ${info('score','How to read the silhouette score')}</div>`}</div>`;
    if (model.error) return selector+`<div class="empty panel"><h2>Too little data to group</h2><p>${model.error}</p>
      <button class="outline" data-reset>Reset filters</button></div>`;
    const tiny=model.groups.some(g=>g.members.length<3);
    return selector+`<div class="dashboard model-grid">
      <section class="panel model-chart">
        <div class="panel-head"><h2>Donor profiles</h2>${info('plot','Reading the donor plot')}</div>
        <div class="cluster-legend">${groupLegend()}</div>
        ${scatter()}<p class="fine">Each point represents one donor. The plot shows two of the eight supertype shares used to form the clusters.</p>
      </section>
      <section class="panel explanation"><div class="panel-head"><h2>What the groups mean</h2></div>
        <p>The model compares each donor’s mix of immune cells. Neither cognitive status nor pathology is a model input.</p>
        <div class="means"><h3>Mean Micro-PVM_2 share</h3>${model.groups.map((g,i)=>
          `<div class="mean-row">${shape(i)} Cluster ${letter(i)}<div class="track"><i style="width:${g.means[0]*100}%;background:${colors[i]}"></i></div><b>${pct(g.means[0])}</b></div>`).join('')}</div>
        <p>${tiny?'At least one group has fewer than three donors. Its average can change sharply. ':''}Sampling differences can drive these patterns. The groups do not establish disease stages or gene expression states.</p>
        <button class="textbtn" data-info="model">${icon('book')} Method and limitations</button>
      </section></div>
      <section class="panel members">
        <div class="panel-head"><h2>Cluster members</h2>
        <label class="field"><select id="group" aria-label="Show cluster members"><option value="-1">All clusters</option>${model.groups.map((g,i)=>`<option value="${i}">Cluster ${letter(i)}</option>`).join('')}</select>${icon('down')}</label></div>
        <div id="member-list"></div></section>
      <section class="panel means-table"><div class="panel-head"><h2>Mean share by cluster ${info('mean','How these shares are calculated')}</h2></div>
      <div class="table-wrap"><table class="type-table"><thead><tr><th>Supertype</th>${model.groups.map((g,i)=>`<th>Cluster ${letter(i)}</th>`).join('')}</tr></thead>
      <tbody>${data.types.map((t,j)=>`<tr><th scope="row">${t}</th>${model.groups.map(g=>`<td>${pct(g.means[j],2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      </section>`;
  }
  function drawMembers() {
    $('member-list').innerHTML=model.groups.map((g,i)=>state.group<0||state.group===i?
      `<div class="member-group"><h3>${shape(i)} Cluster ${letter(i)} · ${plural(g.members.length,'donor')}</h3>
      <div class="codes">${g.members.map(d=>`<button data-donor="${d.id}">${d.id}</button>`).join('')}</div></div>`:'').join('');
  }
  function render() {
    hideTip();
    const f=getFilters();
    current=cohort(data,f);
    $('reset').hidden=!Object.values(f).some(Boolean);
    filters.forEach(k=>$(k).parentElement.classList.toggle('active',Boolean(f[k])));
    $('region').title=f.region?data.regions[f.region]:'Brain region';
    $('intro').innerHTML=heading();
    matched=current.rows;
    model=state.view==='donors'?null:cluster(current.rows,state.k);
    const empty=!current.rows.length;
    $('export').disabled=empty || (state.view==='clustering' && Boolean(model.error));
    const what=state.view==='clustering'?'cluster assignments for the whole filtered cohort':'matching donor records';
    $('export').title='Export '+what;
    $('export').setAttribute('aria-label','Export CSV of '+what);
    $('announce').textContent=plural(current.rows.length,'donor')+', '+fmt(current.nuclei)+' nuclei.';
    if(empty) {
      $('content').innerHTML=`<section class="empty panel">${icon('search')}<h2>No donors match these filters</h2>
      <p>Try a different region, cognitive status or pathology level.</p>
      <button class="primary" data-reset>Reset filters</button></section>`;
      return;
    }
    $('content').innerHTML=({overview,donors,clustering})[state.view]();
    if(state.view==='donors') drawRows();
    if(state.view==='clustering'&&!model.error) {
      drawMembers();
      $('announce').textContent+=` ${state.k} clusters, mean silhouette ${model.score.toFixed(3)}.`;
    }
  }

  // Explanations and data tables are available without hovering a chart.
  function dialog(title,body) {
    hideTip();
    if(!$('dialog').open) previousFocus=document.activeElement;
    $('modalTitle').textContent=title;
    $('modalContent').innerHTML=body;
    if(!$('dialog').open) $('dialog').showModal();
    $('modalContent').scrollTop=0;
    $('close').focus();
  }
  function showDonor(id) {
    const row=current.rows.find(d=>d.id===id);
    if (!row) return;
    const group=state.view==='clustering'?' · Cluster '+letter(model.labels[current.rows.indexOf(row)]):'';
    dialog('Donor '+row.id+group,`<p>${row.status} · ${row.pathology==='Not AD'?'Pathology classified as Not AD':row.pathology+' AD pathology'}</p>
      <h3>${fmt(row.n)} nuclei across ${plural(row.parts.length,'region')}</h3>
      <ul class="breakdown">${row.parts.slice().sort((a,b)=>b.n-a.n).map(p=>`<li><span>${p.code} · ${data.regions[p.code]}</span><b>${fmt(p.n)}</b></li>`).join('')}</ul>
      <h3>Cell composition</h3>${typesTable(row.counts,row.n)}
      <p class="fine">Only the selected regions contribute to these counts. Donor codes are specific to this application.</p>`);
  }
  function showRegion(code) {
    const r=current.regions.find(region=>region.code===code);
    dialog(data.regions[code]+' ('+code+')',`<p>Counts for the current cohort in this brain region.</p>
      <div class="table-wrap"><table class="type-table"><thead><tr><th>Cognitive status</th><th>Donors</th><th>Nuclei</th></tr></thead>
      <tbody>${data.states.map((s,i)=>`<tr><th scope="row">${s}</th><td>${r.donors[i]}</td><td>${fmt(r.nuclei[i])}</td></tr>`).join('')}
      <tr><th>Total</th><td>${sum(r.donors)}</td><td>${fmt(sum(r.nuclei))}</td></tr></tbody></table></div>
      <p>One donor may provide samples from several regions.</p>
      <button class="primary" data-filter-region="${code}">View ${code} donors</button>`);
  }
  const references=`<h3>Data and credit</h3>
    <p>Allen Institute (2026). <a href="https://brain-map.org/consortia/sea-ad/our-data" target="_blank" rel="noopener">Seattle Alzheimer’s Disease Brain Cell Atlas (SEA-AD)</a>. June multiregion release, immune nuclei. This app uses a coded summary of the inspection export.</p>
    <p>Travaglini, K. J., Gabitto, M. I., Ding, Y., et al. (2026). <a href="https://doi.org/10.64898/2026.07.01.734821" target="_blank" rel="noopener">Multiregional single-cell profiling reveals shared and specialized cellular vulnerability in Alzheimer’s disease</a>. bioRxiv preprint.</p>`;
  function explain(topic) {
    const notes={
      guide:['Data guide',`<p>Use the three filters together to select a cohort. Your selection carries over when you switch views. Reset restores all 84 donors.</p>
      <h3>What the counts mean</h3><p>A nucleus is one recorded sample from a cell. A donor is a person who contributed tissue. Each donor counts once in the overview and once in each region they contributed to.</p>
      <p>Choose a pair of bars to inspect a region. Select a pathology level in the legend to see the corresponding donors.</p>
      <div class="links"><button data-info="regions">Brain region codes and counts</button><button data-info="pathology">Cognition and AD pathology</button><button data-info="types">Cell labels and gene data</button><button data-info="model">AI clustering method</button></div>
      <h3>CSV exports</h3><p>The overview exports one row per filtered donor. The donor view also respects code searches across all pages. The AI view exports the whole filtered cohort with group assignments, k and the mean silhouette. The member selector only narrows the visible list.</p>
      ${references}`],
      about:['About NeuroCircuits AI',`<p><strong>Mohammed Haque</strong><br>York College · Fall Semester 2026</p>
      <p>This front end explores the immune cell samples available for an Alzheimer’s research project. The long-term question is whether microglial gene expression patterns recur across donors, brain regions and studies.</p>
      <p>This version uses only metadata. It runs in your browser and makes no diagnostic or treatment recommendations. The brain illustration is decorative.</p>${references}`],
      regions:['Brain regions',`<p>The chart orders regions by nucleus count. A donor can appear in multiple regions, so adding regional donor counts would count some people more than once.</p>
        <div class="table-wrap"><table class="type-table"><thead><tr><th>Region</th><th>Donors</th><th>Nuclei</th></tr></thead><tbody>
        ${current.regions.map(r=>`<tr><th scope="row">${r.code} · ${data.regions[r.code]}</th><td>${sum(r.donors)}</td><td>${fmt(sum(r.nuclei))}</td></tr>`).join('')}</tbody></table></div>
        <p class="fine">Values reflect your filters. Select a region on the chart for a breakdown by cognitive status.</p>`],
      pathology:['Cognition and AD pathology',`<p>AD stands for Alzheimer’s disease. Pathology describes changes in brain tissue. Cognitive status records whether a donor had dementia. They measure different things.</p>
        <div class="table-wrap"><table class="type-table"><thead><tr><th>AD pathology</th><th>No dementia</th><th>Dementia</th></tr></thead>
        <tbody>${current.byPathology.map((v,i)=>`<tr><th scope="row">${data.levels[i]}</th><td>${v[0]}</td><td>${v[1]}</td></tr>`).join('')}</tbody></table></div>
        <p>The chart uses unique donors in the current selection. “Not AD” is the atlas category for pathology and does not describe cognitive status.</p>`],
      types:['Cell supertypes',`<p>A supertype is an annotation assigned by the atlas. The numbers and suffixes in the table are the original label names. Micro-PVM covers microglia and perivascular macrophages. These labels alone cannot isolate a pure population of microglia.</p>
        <p>The table’s share is the number of selected nuclei with that label divided by all selected nuclei. One donor can contribute to several labels.</p>
        <p>The export lists 36,601 gene features but omits the gene-by-nucleus expression measurements. The app can compare cell composition only.</p>`],
      model:['How the AI works',`<p>The question is whether donors have similar mixtures of immune cell annotations. A chart can show two proportions at once. K-means compares all eight together without using a diagnosis as a target.</p>
      <h3>From counts to groups</h3><ol><li>Pool each donor’s selected regions. Divide each supertype count by that donor’s total nuclei, then take the square root of each share.</li>
      <li>Fit k-means with the chosen number of groups. Each donor has equal weight. Keep the lowest sum of squared distances from 24 seeded k-means++ starts.</li>
      <li>Order groups by mean Micro-PVM_2 share. Letters can change when you change filters or k.</li></ol>
      <h3>Interpret with care</h3><p>Two groups is the starting choice. Try another k and compare the silhouette score. A fit requires at least twice as many donors as clusters and at least k distinct profiles. Small clusters can be unstable.</p>
      <p>Region coverage, sampling depth and processing can affect composition. These groups cannot show gene activity, disease causation or diagnosis.</p>
      <button class="textbtn" data-info="score">Read the silhouette score</button>`],
      score:['Mean silhouette',`<p>For each donor, the model compares average distance to its own group with average distance to the closest other group. The score averages those comparisons across donors.</p>
        <p>Values near 1 suggest clearer separation. Values near 0 suggest overlap. Negative values indicate that some donors may fit more closely with another group. A donor alone in its group scores 0.</p>
        <p>Compare different values of k on the same cohort. This score does not measure diagnostic accuracy or prove that biological subtypes exist.</p>`],
      mean:['Mean supertype shares',`<p>First compute the share of each supertype separately within each donor. Then average those shares across the donors in a cluster. Each person has the same influence on the mean, even if their sample contains more nuclei.</p>`],
      plot:['Reading the plot',`<p>Each point represents a donor. The horizontal axis shows the percentage of their nuclei labeled Micro-PVM_2. The vertical axis shows the percentage labeled Micro-PVM_2_3-SEAAD.</p>
        <p>Shapes and colors indicate cluster membership. Points may overlap because the model uses six additional features. Select a point or choose a donor code under Cluster members to inspect the full profile.</p>`]
    };
    dialog(...notes[topic]);
  }


  function showTip(el) {
    const tip=$('tip'), r=el.getBoundingClientRect();
    tip.textContent=el.dataset.tip;
    tip.hidden=false;
    const width=tip.offsetWidth, height=tip.offsetHeight;
    tip.style.left=Math.max(6,Math.min(innerWidth-width-6,r.x+(r.width-width)/2))+'px';
    tip.style.top=(r.top>=height+10?r.top-height-9:r.bottom+9)+'px';
  }
  function hideTip(){ $('tip').hidden=true; }
  function resetPage() {
    state.page=0;
    state.search='';
    state.group=-1;
    render();
  }
  function resetFilters() {
    filters.forEach(k=>$(k).value='');
    resetPage();
    $('region').focus({preventScroll:true});
  }
  function jumpToDonors(field,value) {
    $('dialog').close();
    $(field).value=value;
    location.hash='donors';
  }
  function download() {
    const isAI=state.view==='clustering';
    if(!matched.length || (isAI && model.error)) return;
    const payload=csv(data,matched,isAI?model:null);
    const url=URL.createObjectURL(new Blob([payload],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='NeuroCircuits_'+(isAI?'clusters_k'+state.k:'donors')+'_'+matched.length+'.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
    $('toast').textContent='CSV prepared for '+plural(matched.length,'donor')+'.';
    $('toast').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
  }
  $('dialog').addEventListener('close',()=>{
    if(previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    hideTip();
  });
  $('dialog').addEventListener('click',ev=>{
    if(ev.target!==$('dialog')) return;
    const r=$('dialog').getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom) $('dialog').close();
  });
  filters.forEach(key=>$(key).addEventListener('change',resetPage));
  $('reset').addEventListener('click',resetFilters);
  $('guide').addEventListener('click',()=>explain('guide'));
  $('about').addEventListener('click',()=>explain('about'));
  $('close').addEventListener('click',()=>$('dialog').close());
  $('export').addEventListener('click',download);
  document.addEventListener('click',e=>{
    const t=e.target.closest('button,[data-open]');
    if(!t) return;
    const a=t.dataset;
    if(a.info) explain(a.info);
    else if(a.donor || a.open) {
      if(a.open) t.querySelector('button').focus({preventScroll:true});
      showDonor(a.donor||a.open);
    } else if(a.region) showRegion(a.region);
    else if(a.filterRegion) jumpToDonors('region',a.filterRegion);
    else if(a.level) jumpToDonors('pathology',a.level);
    else if('reset' in a) resetFilters();
    else if(a.unit || a.k) {
      if(a.unit) state.unit=a.unit;
      if(a.k) { state.k=Number(a.k); state.group=-1; }
      render();
      document.querySelector(a.unit?'[data-unit="'+a.unit+'"]':'[data-k="'+a.k+'"]').focus({preventScroll:true});
    } else if(a.sort) {
      state.dir=state.sort===a.sort?-state.dir:1;
      state.sort=a.sort;
      state.page=0;
      drawRows();
      document.querySelector('[data-sort="'+a.sort+'"]').focus({preventScroll:true});
    } else if(a.page) {
      state.page+=Number(a.page);
      drawRows();
      const same=document.querySelector('[data-page="'+a.page+'"]');
      (same.disabled?document.querySelector('[data-page]:not(:disabled)'):same)?.focus({preventScroll:true});
    } else if(t.id==='clearSearch') {
      state.search=''; $('search').value=''; drawRows(); $('search').focus();
    }
  });
  document.addEventListener('input',ev=>{
    if(ev.target.id==='search') { state.search=ev.target.value; state.page=0; drawRows(); }
  });
  document.addEventListener('change',ev=>{
    if(ev.target.id==='group') { state.group=Number(ev.target.value); drawMembers(); }
  });
  document.addEventListener('pointerover',ev=>{
    const t=ev.target.closest('[data-tip]');
    if(t && ev.pointerType!=='touch') showTip(t);
  });
  document.addEventListener('pointerout',ev=>{if(ev.target.closest('[data-tip]')) hideTip();});
  document.addEventListener('focusin',ev=>{if(ev.target.dataset.tip) showTip(ev.target);});
  document.addEventListener('focusout',hideTip);
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape') hideTip();});
  window.addEventListener('scroll',hideTip,true);
  window.addEventListener('resize',hideTip);
  document.querySelector('.skip').addEventListener('click',ev=>{
    ev.preventDefault();
    $('main').focus();
  });
  window.addEventListener('hashchange',goTo);
  goTo();
})();

