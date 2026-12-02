const surfaceType = document.getElementById('surfaceType');
const wallRow = document.getElementById('wallRow');
const windowRow = document.getElementById('windowRow');
const tileSizeSelect = document.getElementById('tileSize');
const customTileRow = document.getElementById('customTileRow');
const patternSelect = document.getElementById('pattern');

surfaceType.addEventListener('change', () => {
  const showWall = surfaceType.value !== 'floor';
  wallRow.style.display = showWall ? 'grid' : 'none';
  windowRow.style.display = showWall ? 'grid' : 'none';
});
tileSizeSelect.addEventListener('change', () => {
  customTileRow.style.display = tileSizeSelect.value === 'custom' ? 'grid' : 'none';
});
patternSelect.addEventListener('change', () => {
  const w = document.getElementById('wastage');
  const p = patternSelect.value;
  if (p === 'straight' || p === 'brick') w.value = 10;
  else if (p === 'diagonal') w.value = 15;
  else if (p === 'herringbone') w.value = 18;
});

function getTileSize() {
  const val = tileSizeSelect.value;
  if (val === 'custom') return { l: +document.getElementById('customTileL').value, w: +document.getElementById('customTileW').value };
  const [l, w] = val.split('x').map(Number);
  return { l, w };
}

const tileStatus = document.createElement('p');
tileStatus.id = 'tile-estimate-status';
tileStatus.setAttribute('role', 'status');
document.querySelector('button[onclick="calculate()"]').before(tileStatus);
const tileFields = {
  roomLength: 'Enter a room length of at least 0.1 m.',
  roomWidth: 'Enter a room width of at least 0.1 m.',
  wallHeight: 'Enter a wall height of at least 0.5 m.',
  doorCount: 'Enter a whole number of doors from 0 to 10.',
  windowCount: 'Enter a whole number of windows from 0 to 20.',
  customTileL: 'Enter a tile length of at least 1 cm.',
  customTileW: 'Enter a tile width of at least 1 cm.',
  groutWidth: 'Enter a grout width from 0 to 10 mm.',
  wastage: 'Enter a waste allowance from 0 to 30 percent.',
  tilesPerBox: 'Enter the number of tiles in one box as a positive whole number.',
  pricePerTile: 'Enter a nonnegative price per tile or leave the price blank.'
};

let tilePurchaseRows = [];
document.getElementById('exportTilePurchase').addEventListener('click', () => {
  if (!tilePurchaseRows.length) return;
  const csv = tilePurchaseRows.map(([label, value]) => '"' + label.replace(/"/g, '""') + '",' + value).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tiles.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function clearTileEstimate() {
  tilePurchaseRows = [];
  document.getElementById('resultCard').style.display = 'none';
  document.getElementById('costSection').style.display = 'none';
  for (const id of ['resultGrid', 'costValue', 'costNote', 'tileViz']) {
    document.getElementById(id).replaceChildren();
  }
}

function tileInputsChanged(event) {
  const hadResult = document.getElementById('resultCard').style.display === 'block';
  clearTileEstimate();
  event.target.removeAttribute('aria-invalid');
  if (event.target.getAttribute('aria-describedby') === tileStatus.id) event.target.removeAttribute('aria-describedby');
  if (hadResult) tileStatus.textContent = 'Calculate again to update your tile estimate.';
  else if (tileStatus.dataset.error === event.target.id) {
    tileStatus.textContent = '';
    delete tileStatus.dataset.error;
  }
}

for (const id of [...Object.keys(tileFields), 'surfaceType', 'tileSize', 'pattern']) {
  const control = document.getElementById(id);
  control.addEventListener('input', tileInputsChanged);
  control.addEventListener('change', tileInputsChanged);
}

function validTileInputs() {
  for (const [id, message] of Object.entries(tileFields)) {
    if (surfaceType.value === 'floor' && ['wallHeight', 'doorCount', 'windowCount'].includes(id)) continue;
    if (tileSizeSelect.value !== 'custom' && ['customTileL', 'customTileW'].includes(id)) continue;
    const field = document.getElementById(id);
    if (id === 'pricePerTile' && field.value === '' && !field.validity.badInput) continue;
    const value = field.valueAsNumber;
    const count = id === 'doorCount' || id === 'windowCount' || id === 'tilesPerBox';
    if (!Number.isFinite(value) || field.validity.rangeUnderflow || field.validity.rangeOverflow || (count && !Number.isInteger(value))) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', tileStatus.id);
      tileStatus.textContent = message;
      tileStatus.dataset.error = id;
      field.focus();
      return false;
    }
  }
  return true;
}

function calculate() {
  clearTileEstimate();
  if (!validTileInputs()) return;
  tileStatus.textContent = '';
  delete tileStatus.dataset.error;
  const rl = +document.getElementById('roomLength').value;
  const rw = +document.getElementById('roomWidth').value;
  const st = surfaceType.value;
  const wh = +document.getElementById('wallHeight').value;
  const doors = +document.getElementById('doorCount').value;
  const windows = +document.getElementById('windowCount').value;
  const tile = getTileSize();
  const grout = +document.getElementById('groutWidth').value / 1000; // mm to m
  const wastePct = +document.getElementById('wastage').value;
  const price = +document.getElementById('pricePerTile').value;

  const result = EngineeringMaterialsEngine.tiles({roomLength:rl,roomWidth:rw,surface:st,wallHeight:wh,doors:doors,windows:windows,tileLengthCm:tile.l,tileWidthCm:tile.w,groutWidthMm:grout*1000,wastagePct:wastePct,pricePerTile:price,tilesPerBox:document.getElementById('tilesPerBox').valueAsNumber});
  if (result.error || ![result.totalArea, result.tilesPerSqm, result.cost].every(Number.isFinite) || !Number.isSafeInteger(result.totalTiles)) {
    tileStatus.textContent = 'Check the dimensions and price before calculating again.';
    return;
  }
  const totalArea=result.totalArea,tilesExact=result.tilesExact,wasteTiles=result.wasteTiles,totalTiles=result.totalTiles,tilesPerSqm=result.tilesPerSqm,boxesNeeded=result.boxesNeeded;

  let html = '';
  html += `<div class="result-box"><div class="num">${totalArea.toFixed(1)} m2</div><div class="lbl">Total Area</div></div>`;
  html += `<div class="result-box"><div class="num">${Math.ceil(tilesExact)}</div><div class="lbl">Tiles (Exact)</div></div>`;
  html += `<div class="result-box"><div class="num" style="color:#dc2626">+${wasteTiles}</div><div class="lbl">Wastage (${wastePct}%)</div></div>`;
  html += `<div class="result-box"><div class="num">${totalTiles}</div><div class="lbl">Total to Buy</div></div>`;
  html += `<div class="result-box"><div class="num">${boxesNeeded}</div><div class="lbl">Whole boxes</div></div>`;
  html += `<div class="result-box"><div class="num">${tilesPerSqm.toFixed(1)}</div><div class="lbl">Tiles per m2</div></div>`;

  html += `<div class="result-box"><div class="num">${result.tilesPerBox}</div><div class="lbl">Tiles per box</div></div>`;
  html += `<div class="result-box"><div class="num">${result.boxedTiles}</div><div class="lbl">Tiles in whole boxes</div></div>`;
  if (document.getElementById('pricePerTile').value !== '') {
    html += `<div class="result-box"><div class="num">${result.boxCost.toLocaleString(document.documentElement.lang, {maximumFractionDigits: 2})}</div><div class="lbl">Whole-box cost</div></div>`;
  }
  document.getElementById('resultGrid').innerHTML = html;
  document.getElementById('resultCard').style.display = 'block';

  // Cost
  if (document.getElementById('pricePerTile').value !== '') {
    document.getElementById('costSection').style.display = 'block';
    const cost = result.cost;
    document.getElementById('costValue').textContent = cost.toLocaleString(document.documentElement.lang, { maximumFractionDigits: 2 });
    document.getElementById('costNote').textContent = totalTiles.toLocaleString(document.documentElement.lang) + ' × ' + price.toLocaleString(document.documentElement.lang);
  } else {
    document.getElementById('costSection').style.display = 'none';
  }

  // Visualization
  const vizCols = Math.min(Math.round(rl / (tile.l / 100)), 20);
  const vizRows = Math.min(Math.round(rw / (tile.w / 100)), 15);
  const vizTotal = vizCols * vizRows;
  const vizWaste = Math.round(vizTotal * (wastePct / 100));
  let viz = `<div class="tile-viz" style="grid-template-columns:repeat(${vizCols},1fr)">`;
  for (let i = 0; i < vizTotal; i++) viz += '<div></div>';
  for (let i = 0; i < Math.min(vizWaste, vizCols); i++) viz += '<div class="waste"></div>';
  viz += '</div>';
  viz += '<p style="text-align:center;font-size:.68rem;color:#94a3b8;margin-top:6px">Visual representation (blue = tiles, red = wastage)</p>';
  document.getElementById('tileViz').innerHTML = viz;

  tilePurchaseRows = [
    ['Tiles needed', totalTiles], ['Tiles per box', result.tilesPerBox], ['Whole boxes', boxesNeeded],
    ['Tiles in whole boxes', result.boxedTiles]
  ];
  if (document.getElementById('pricePerTile').value !== '') {
    tilePurchaseRows.push(['Price per tile', price], ['Loose tile cost', result.cost], ['Whole-box cost', result.boxCost]);
  }
  document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
