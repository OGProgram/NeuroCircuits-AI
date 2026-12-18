// Run from the project root with: node --test tests/core.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../docs/data.js');
const data = globalThis.SEAAD;
const {cohort,cluster,silhouette,findRows,csv,letter,sum} = require('../docs/analysis.js');
const all = cohort(data);
const near = (a,b,tolerance=1e-9) => assert.ok(Math.abs(a-b)<tolerance, a+' differs from '+b);

test('The metadata extract has 84 coded people, 532 samples by donor and region, and 240,651 nuclei',()=>{
  assert.equal(data.features,36601);
  assert.equal(data.donors.length,84);
  assert.equal(new Set(data.donors.map(d=>d.id)).size,84);
  assert.equal(sum(all.rows.map(d=>d.parts.length)),532);
  assert.equal(all.nuclei,240651);
  assert.equal(all.regions.length,10);
  assert.deepEqual(all.typeCounts,[141248,53815,29805,7909,4607,1767,1458,42]);
  data.donors.forEach(d=>{
    assert.match(d.id,/^D-\d{3}$/);
    assert.deepEqual(Object.keys(d).sort(),['id','pathology','regions','status']);
    Object.values(d.regions).forEach(record=>{
      assert.equal(record.length,8);
      assert.ok(record.every(n=>Number.isInteger(n)&&n>=0));
    });
  });
});
test('Donor pathology table and cognitive counts match the inspection',()=>{
  assert.deepEqual(all.byPathology,[[11,31],[14,7],[8,4],[9,0]]);
  for (const status of data.states) assert.equal(cohort(data,{status}).rows.length,42);
  const group=cohort(data,{status:'No dementia',pathology:'High'});
  assert.equal(group.rows.length,11);
  assert.equal(group.nuclei,38320);
});
test('One region includes only its own samples, with a unique donor denominator',()=>{
  const mec=cohort(data,{region:'MEC'});
  assert.deepEqual(mec.regions,[{code:'MEC',nuclei:[33051,30086],donors:[42,39]}]);
  assert.equal(mec.nuclei,63137);
  assert.equal(mec.rows.length,81);
  assert.equal(cohort(data,{region:'MTG'}).rows.length,84);
});
test('All 165 filter combinations preserve totals, donors, and normalized shares',()=>{
  let combinations=0;
  for(const status of ['',...data.states]) for(const pathology of ['',...data.levels])
    for(const region of ['',...Object.keys(data.regions)]) {
      const x=cohort(data,{status,pathology,region});
      assert.equal(sum(x.byPathology.map(sum)),x.rows.length);
      assert.equal(sum(x.regions.map(r=>sum(r.nuclei))),x.nuclei);
      assert.equal(sum(x.typeCounts),x.nuclei);
      assert.equal(new Set(x.rows.map(d=>d.id)).size,x.rows.length);
      for(const row of x.rows) {
        if(status) assert.equal(row.status,status);
        if(pathology) assert.equal(row.pathology,pathology);
        if(region) assert.deepEqual(row.parts.map(p=>p.code),[region]);
        near(sum(row.shares),1);
        assert.equal(row.n,sum(row.counts));
      }
      combinations++;
    }
  assert.equal(combinations,165);
});
test('No invented records for combinations with no data',()=>{
  const none=cohort(data,{status:'Dementia',pathology:'Not AD'});
  assert.equal(none.nuclei,0);
  assert.equal(none.rows.length,0);
  assert.ok(cluster(none.rows,2).error);
});
test('Search and numeric sorts attach the correct code to each donor',()=>{
  assert.equal(findRows(data,all.rows,'d-001','id',1).length,1);
  assert.equal(findRows(data,all.rows,'D-999','id',1).length,0);
  assert.equal(findRows(data,all.rows,'','n',1)[0].n,512);
  assert.equal(findRows(data,all.rows,'','n',-1)[0].n,7284);
  assert.equal(findRows(data,all.rows,'','id',-1)[0].id,'D-084');
});
test('Full-cohort cluster sizes and mean silhouettes are reproducible for each k',()=>{
  const sizes=[[33,51],[21,26,37],[7,14,26,37],[7,13,17,15,32]];
  for (let k=2;k<=5;k++) {
    const m=cluster(all.rows,k);
    assert.deepEqual(m.labels,cluster(all.rows,k).labels);
    assert.deepEqual(m.groups.map(g=>g.members.length),sizes[k-2]);
    assert.equal(m.score.toFixed(3),['0.396','0.292','0.297','0.268'][k-2]);
    m.groups.forEach(g=>near(sum(g.means),1));
  }
});
test('Labels, donor codes and absolute sample counts cannot influence clustering',()=>{
  const changed=all.rows.map(d=>({...d,id:'other',pathology:'test',status:'test',n:99999}));
  assert.deepEqual(cluster(changed,3).labels,cluster(all.rows,3).labels);
});
test('The model recovers two unambiguous artificial mixtures',()=>{
  const inputs=[.05,.95,.06,.94,.03,.97].map(p=>({shares:[p,1-p]}));
  const m=cluster(inputs,2);
  assert.deepEqual(m.labels,[0,1,0,1,0,1]);
  assert.ok(m.score>.90);
});
test('Invalid k, small selections, and identical profiles are handled explicitly',()=>{
  assert.throws(()=>cluster(all.rows,1),RangeError);
  assert.throws(()=>cluster(all.rows,6),RangeError);
  assert.ok(cluster(all.rows.slice(0,5),3).error);
  assert.ok(cluster(Array(10).fill(all.rows[0]),2).error);
});
test('The silhouette formula agrees with a hand-calculated example and a singleton',()=>{
  near(silhouette([[0],[1],[5],[6]],[0,0,1,1],2),(4.5/5.5+3.5/4.5)/2);
  near(silhouette([[0],[1],[5]],[0,0,1],2),(.8+.75+0)/3);
});
test('CSV exports exactly the selected people and the correct assignments',()=>{
  const group=cohort(data,{pathology:'High',status:'No dementia'});
  const m=cluster(group.rows,2);
  const file=csv(data,group.rows,m).trim().split('\r\n');
  assert.equal(file.length,12);
  group.rows.forEach((r,i)=>{
    const cols=JSON.parse('['+file[i+1]+']');
    assert.equal(cols.length,16);
    assert.equal(cols[0],r.id);
    assert.equal(cols[14],letter(m.labels[i]));
    assert.equal(Number(cols[4]),sum(cols.slice(5,13).map(Number)));
    near(Number(cols[15]),m.score,1e-6);
  });
  assert.ok(!csv(data,all.rows).includes('Mean silhouette'));
});
test('Every allowed fit across the entire filter grid produces finite, complete results',()=>{
  for(const status of ['',...data.states]) for(const pathology of ['',...data.levels])
    for(const region of ['',...Object.keys(data.regions)]) {
      const {rows}=cohort(data,{region,status,pathology});
      for(let k=2;k<=5;k++){
        const m=cluster(rows,k);
        if(rows.length<2*k) {assert.ok(m.error);continue;}
        assert.equal(m.labels.length,rows.length);
        assert.equal(new Set(m.labels).size,k);
        assert.ok(m.score>=-1 && m.score<=1);
        assert.ok(m.loss>=0);
        m.labels.forEach((label,i)=>assert.ok(m.groups[label].members.includes(rows[i])));
      }
    }
});
test('The deployable HTML uses only bundled scripts, fonts, and images',()=>{
  const folder=path.join(__dirname,'..','docs');
  const html=fs.readFileSync(path.join(folder,'index.html'),'utf8');
  const css=fs.readFileSync(path.join(folder,'style.css'),'utf8');
  assert.ok(html.includes('src="app.js"'));
  const assets=[...html.matchAll(/(?:src|href)="([^"#:]+)"/g), ...css.matchAll(/url\("([^"]+)"\)/g)];
  assert.ok(assets.length>=7);
  assets.forEach(([,item])=>assert.ok(fs.existsSync(path.join(folder,item)),item));
  assert.ok(fs.existsSync(path.join(folder,'assets','brain.png')));
  assert.ok(!/<script[^>]+src="https?:/.test(html));
});

