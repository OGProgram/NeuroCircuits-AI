/* Pure analysis layer. This file works identically in a browser and in the Node tests. */
(function (root) {
  'use strict';
  const sum = a => a.reduce((s, v) => s + v, 0);
  const zeros = n => Array(n).fill(0);
  const add = (target, values) => values.forEach((v, i) => { target[i] += v; });

  // Filter before summing. A donor contributes one profile regardless of sample size.
  function cohort(data, filter = {}) {
    const rows = [], regional = {}, typeCounts = zeros(data.types.length);
    const byPathology = data.levels.map(() => [0, 0]);
    for (const donor of data.donors) {
      if (filter.status && filter.status !== donor.status) continue;
      if (filter.pathology && filter.pathology !== donor.pathology) continue;
      const counts = zeros(data.types.length), parts = [];
      const group = data.states.indexOf(donor.status);
      for (const [code, values] of Object.entries(donor.regions)) {
        if (filter.region && code !== filter.region) continue;
        const n = sum(values);
        if (!n) continue;
        if (!regional[code]) regional[code] = {code, donors:[0,0], nuclei:[0,0]};
        regional[code].nuclei[group] += n;
        regional[code].donors[group]++;
        parts.push({code, n});
        add(counts, values);
      }
      const n = sum(counts);
      if (!n) continue;
      rows.push({id:donor.id, status:donor.status, pathology:donor.pathology,
        parts, counts, n, shares:counts.map(v => v / n)});
      byPathology[data.levels.indexOf(donor.pathology)][group]++;
      add(typeCounts, counts);
    }
    const regions = Object.values(regional).sort((a,b) =>
      sum(b.nuclei) - sum(a.nuclei) || a.code.localeCompare(b.code));
    return {rows, regions, byPathology, typeCounts, nuclei:sum(typeCounts)};
  }

  // Seeded Mulberry32 for repeatable k-means++ initializations.
  function generator(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }
  function squared(a, b) {
    let s = 0;
    for (let j=0; j<a.length; j++) s += (a[j] - b[j]) ** 2;
    return s;
  }
  function startCenters(vectors, k, random) {
    const result = [vectors[Math.floor(random() * vectors.length)]];
    while (result.length < k) {
      const w = vectors.map(x => Math.min(...result.map(c => squared(x, c))));
      let r = random() * sum(w);
      const index = w.findIndex(v => { r -= v; return r < 0; });
      result.push(vectors[index < 0 ? w.findLastIndex(v => v > 0) : index]);
    }
    return result;
  }
  function lloyd(vectors, k, random) {
    let centers = startCenters(vectors, k, random), old = [];
    for (let step = 0; step < 100; step++) {
      const labels = vectors.map(v => {
        const ds = centers.map(c => squared(v,c));
        return ds.indexOf(Math.min(...ds));
      });
      if (labels.every((label,i) => label === old[i])) {
        const loss = sum(vectors.map((v,i) => squared(v, centers[labels[i]])));
        return {labels, loss, centers};
      }
      const sizes = zeros(k);
      centers = Array.from({length:k}, () => zeros(vectors[0].length));
      vectors.forEach((v,i) => { add(centers[labels[i]], v); sizes[labels[i]]++; });
      if (sizes.includes(0)) return null; // Discard an empty-cluster start.
      centers = centers.map((c,i) => c.map(v => v / sizes[i]));
      old = labels;
    }
    return null; // Reject unconverged restarts.
  }

  // Mean of per-donor silhouettes, with singleton clusters assigned zero.
  function silhouette(vectors, labels, k) {
    const sizes = zeros(k);
    labels.forEach(c => sizes[c]++);
    const scores = vectors.map((x,i) => {
      const own = labels[i];
      if (sizes[own] < 2) return 0;
      const dist = zeros(k);
      vectors.forEach((y,j) => { dist[labels[j]] += Math.sqrt(squared(x,y)); });
      const a = dist[own] / (sizes[own] - 1);
      const b = Math.min(...dist.map((d,c) => c === own ? Infinity : d / sizes[c]));
      return (b - a) / (Math.max(a,b) || 1);
    });
    return sum(scores) / scores.length;
  }
  function cluster(rows, k) {
    if (!Number.isInteger(k) || k < 2 || k > 5) throw new RangeError('Choose 2 to 5 clusters.');
    if (rows.length < 2*k) {
      return {error:'Choose a broader cohort or fewer clusters. This view requires at least ' +
          (2*k) + ' donors for ' + k + ' clusters.'};
    }
    // No identifiers, cognitive status, pathology or absolute sample sizes enter the fit.
    const vectors = rows.map(row => row.shares.map(Math.sqrt));
    if (new Set(vectors.map(v => v.join(','))).size < k) {
      return {error:'Too few distinct profiles. Choose fewer clusters or broaden the filters.'};
    }
    const random = generator(2026);
    let best;
    for (let i=0; i<24; i++) {
      const trial = lloyd(vectors, k, random);
      if (trial && (!best || trial.loss < best.loss)) best = trial;
    }
    if (!best) return {error:'No fit converged. Change the number of clusters or the filters.'};
    const groups = best.centers.map((_,index) => {
      const members = rows.filter((r,i) => best.labels[i] === index);
      const means = members[0].shares.map((_,j) => sum(members.map(d=>d.shares[j])) / members.length);
      return {members, means, index};
    }).sort((a,b) => a.means[0] - b.means[0]);
    const labels = best.labels.map(label => groups.findIndex(g => g.index === label));
    return {groups, labels, k, loss:best.loss, score:silhouette(vectors, labels, k)};
  }

  function findRows(data, rows, text, key, direction) {
    const query = text.trim().toLowerCase();
    const selected = rows.filter(row => row.id.toLowerCase().includes(query));
    const value = row => {
      if (key === 'regions') return row.parts.length;
      if (key === 'pathology') return data.levels.indexOf(row.pathology);
      if (key === 'share') return row.shares[0];
      return row[key];
    };
    return selected.sort((a,b) => {
      const x = value(a), y = value(b);
      return direction * (x < y ? -1 : x > y ? 1 : 0) || a.id.localeCompare(b.id);
    });
  }
  const letter = i => String.fromCharCode(65+i);
  // All CSV values come from controlled labels and numbers. Table search text never enters a CSV.
  function csv(data, rows, model) {
    const headers = ['Donor code','Cognitive status','AD neuropathological change',
      'Region codes','Immune nuclei', ...data.types];
    if (model) headers.push('K','Cluster','Mean silhouette');
    const content = rows.map((d,i) => {
      const values = [d.id,d.status,d.pathology,d.parts.map(p => p.code).join('|'),d.n,...d.counts];
      if (model) values.push(model.k,letter(model.labels[i]),model.score.toFixed(6));
      return values;
    });
    return [headers,...content].map(record => record.map(value =>
      '"' + String(value).replaceAll('"','""') + '"').join(',')).join('\r\n') + '\r\n';
  }
  root.Cohort = {cohort, cluster, silhouette, findRows, csv, letter, sum};
  if (typeof module !== 'undefined') module.exports = root.Cohort;
})(globalThis);
