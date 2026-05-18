const sourceEl = document.getElementById('source');
const presetEl = document.getElementById('preset');
const vrpFileEl = document.getElementById('vrp_file');
const algorithmEl = document.getElementById('algorithm');
const btnSolve = document.getElementById('btnSolve');
const btnCompare = document.getElementById('btnCompare');
const metaEl = document.getElementById('meta');
const tbody = document.querySelector('#resultTable tbody');
const routeAlgorithmEl = document.getElementById('routeAlgorithm');
const canvas = document.getElementById('routeCanvas');
const ctx = canvas.getContext('2d');

let latestNodes = [];
let latestRoutesByAlgorithm = null;

function getPayloadBase() {
  const [n, cap, seed] = presetEl.value.split('|').map(Number);
  return {
    source: sourceEl.value,
    n_customers: n,
    capacity: cap,
    seed,
    vrp_file: vrpFileEl.value,
  };
}

function setRows(rows) {
  tbody.innerHTML = '';
  rows.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.algorithm}</td>
      <td>${r.time_ms.toFixed(4)}</td>
      <td>${r.cost.toFixed(4)}</td>
      <td>${r.valid_capacity}</td>
      <td>${r.vehicles}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderMeta(meta) {
  if (!meta) {
    metaEl.textContent = 'Chưa có kết quả';
    return;
  }

  const items = [];
  if (meta.type) items.push(`<span class="meta-item">Loại dữ liệu: ${meta.type}</span>`);
  if (meta.instance_name) items.push(`<span class="meta-item">Instance: ${meta.instance_name}</span>`);
  if (meta.vrp_file) items.push(`<span class="meta-item">File: ${meta.vrp_file}</span>`);
  if (meta.n_customers !== undefined) items.push(`<span class="meta-item">Số khách hàng: ${meta.n_customers}</span>`);
  if (meta.capacity !== undefined) items.push(`<span class="meta-item">Capacity: ${meta.capacity}</span>`);
  if (meta.seed !== undefined && meta.seed !== null) items.push(`<span class="meta-item">Seed: ${meta.seed}</span>`);

  metaEl.innerHTML = `<div class="meta-row">${items.join('')}</div>`;
}

function colorForIndex(i) {
  const palette = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#be185d'];
  return palette[i % palette.length];
}

function drawRoutes(nodes, routes) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!nodes || !routes || !routes.length) return;

  const legendItems = routes.map((_, idx) => ({
    label: `Route ${idx + 1}`,
    color: colorForIndex(idx)
  }));

  const drawLegend = () => {
    const legendX = 14;
    const legendY = 14;
    const lineH = 18;

    const boxW = 120;
    const boxH = legendItems.length * lineH + 14;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.fillRect(legendX - 8, legendY - 8, boxW, boxH);
    ctx.strokeRect(legendX - 8, legendY - 8, boxW, boxH);

    legendItems.forEach((item, i) => {
      const y = legendY + i * lineH;
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(legendX, y);
      ctx.lineTo(legendX + 20, y);
      ctx.stroke();

      ctx.fillStyle = '#111827';
      ctx.font = '12px Arial';
      ctx.fillText(item.label, legendX + 28, y + 4);
    });
  };

  drawLegend();

  // redraw legend at the end so it stays on top
  const drawLegendOnTop = drawLegend;

  const margin = 30;
  const xs = nodes.map(n => n.x);
  const ys = nodes.map(n => n.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);

  const scaleX = (canvas.width - margin * 2) / (maxX - minX || 1);
  const scaleY = (canvas.height - margin * 2) / (maxY - minY || 1);

  const pos = {};
  for (const n of nodes) {
    pos[n.id] = {
      x: margin + (n.x - minX) * scaleX,
      y: canvas.height - (margin + (n.y - minY) * scaleY),
      isDepot: n.is_depot
    };
  }

  routes.forEach((route, idx) => {
    ctx.strokeStyle = colorForIndex(idx);
    ctx.lineWidth = 2;
    ctx.beginPath();
    route.forEach((nodeId, i) => {
      const p = pos[nodeId];
      if (!p) return;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  });

  for (const n of nodes) {
    const p = pos[n.id];
    ctx.beginPath();
    if (p.isDepot) {
      ctx.fillStyle = '#ef4444';
      ctx.rect(p.x - 5, p.y - 5, 10, 10);
      ctx.fill();
    } else {
      ctx.fillStyle = '#111827';
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLegendOnTop();
}

function resetRouteSelectorForSingleRun(algorithmName) {
  latestRoutesByAlgorithm = null;
  routeAlgorithmEl.innerHTML = '';
  const option = document.createElement('option');
  option.value = algorithmName;
  option.textContent = `${algorithmName} (Run 1 thuật toán)`;
  routeAlgorithmEl.appendChild(option);
  routeAlgorithmEl.disabled = true;
}

function fillRouteSelectorForCompare(routesByAlgorithm, preferredAlgorithm) {
  routeAlgorithmEl.innerHTML = '';
  const algorithms = Object.keys(routesByAlgorithm || {});

  algorithms.forEach(algo => {
    const option = document.createElement('option');
    option.value = algo;
    option.textContent = algo;
    routeAlgorithmEl.appendChild(option);
  });

  if (!algorithms.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Không có route để hiển thị';
    routeAlgorithmEl.appendChild(option);
    routeAlgorithmEl.disabled = true;
    return;
  }

  routeAlgorithmEl.disabled = false;

  const hasPreferred = preferredAlgorithm && algorithms.includes(preferredAlgorithm);
  routeAlgorithmEl.value = hasPreferred ? preferredAlgorithm : algorithms[0];
}

function drawSelectedCompareRoute() {
  if (!latestRoutesByAlgorithm) return;
  const selectedAlgo = routeAlgorithmEl.value;
  const routes = latestRoutesByAlgorithm[selectedAlgo];
  if (routes) drawRoutes(latestNodes, routes);
}

async function runSolve() {
  const payload = { ...getPayloadBase(), algorithm: algorithmEl.value };
  const res = await fetch('/api/solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) { alert(data.detail || 'Lỗi'); return; }

  renderMeta(data.meta);
  setRows([{
    algorithm: data.algorithm,
    time_ms: data.time_ms,
    cost: data.cost,
    valid_capacity: data.valid_capacity,
    vehicles: data.vehicles,
  }]);

  latestNodes = data.nodes;
  drawRoutes(data.nodes, data.routes);
  resetRouteSelectorForSingleRun(data.algorithm);
}

async function runCompare() {
  const payload = getPayloadBase();
  const res = await fetch('/api/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) { alert(data.detail || 'Lỗi'); return; }

  renderMeta(data.meta);
  setRows(data.results);

  latestNodes = data.nodes;
  latestRoutesByAlgorithm = data.routes_by_algorithm;
  fillRouteSelectorForCompare(latestRoutesByAlgorithm, algorithmEl.value);
  drawSelectedCompareRoute();
}

routeAlgorithmEl.addEventListener('change', drawSelectedCompareRoute);
btnSolve.addEventListener('click', runSolve);
btnCompare.addEventListener('click', runCompare);
