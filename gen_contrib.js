const fs = require('fs');
const data = JSON.parse(fs.readFileSync(process.env.USERPROFILE + '/gh_contrib_clean.json', 'utf8'));
const jsonData = JSON.stringify(data);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>GitHub Contributions - jelaludo</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    background: #0d1117;
    color: #c9d1d9;
    padding: 24px 20px;
  }
  h1 {
    text-align: center;
    font-size: 32px;
    margin-bottom: 6px;
    color: #f0f6fc;
  }
  .subtitle {
    text-align: center;
    color: #8b949e;
    margin-bottom: 16px;
    font-size: 16px;
  }
  .total-contributions {
    text-align: center;
    font-size: 20px;
    color: #f0f6fc;
    margin-bottom: 16px;
  }
  .total-contributions span {
    color: #3fb950;
    font-weight: 700;
    font-size: 28px;
  }
  .sparkline-section {
    max-width: 960px;
    margin: 0 auto 16px auto;
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 6px;
    padding: 12px 16px;
  }
  .sparkline-title {
    font-size: 16px;
    font-weight: 600;
    color: #f0f6fc;
    margin-bottom: 8px;
  }
  .legend {
    max-width: 960px;
    margin: 0 auto 12px auto;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 3px;
    font-size: 13px;
    color: #8b949e;
  }
  .legend .swatch {
    width: 11px;
    height: 11px;
    border-radius: 2px;
    display: inline-block;
  }
  .all-grids {
    max-width: 960px;
    margin: 0 auto;
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 6px;
    padding: 12px 16px;
  }
  .month-header {
    position: relative;
    height: 18px;
    margin-left: 60px;
    margin-bottom: 4px;
  }
  .month-header span {
    position: absolute;
    font-size: 13px;
    color: #8b949e;
  }
  .year-row {
    display: flex;
    align-items: center;
    margin-bottom: 3px;
  }
  .year-label {
    width: 36px;
    font-size: 15px;
    font-weight: 600;
    color: #8b949e;
    text-align: right;
    margin-right: 4px;
    flex-shrink: 0;
  }
  .year-count {
    width: 28px;
    font-size: 12px;
    color: #58a6ff;
    text-align: right;
    margin-right: 6px;
    flex-shrink: 0;
  }
  .weeks {
    display: flex;
    gap: 2px;
  }
  .week {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .day {
    width: 11px;
    height: 11px;
    border-radius: 2px;
    outline: 1px solid rgba(27,31,35,0.06);
  }
  .day:hover {
    outline: 2px solid #58a6ff;
    outline-offset: -1px;
  }
  .tooltip {
    position: fixed;
    background: #1c2128;
    border: 1px solid #444c56;
    border-radius: 6px;
    padding: 5px 8px;
    font-size: 11px;
    color: #c9d1d9;
    pointer-events: none;
    z-index: 1000;
    display: none;
    white-space: nowrap;
  }
  .tooltip strong { color: #f0f6fc; }
</style>
</head>
<body>

<h1>jelaludo's GitHub Contributions</h1>
<p class="subtitle">2018 &mdash; 2026</p>
<div class="total-contributions">
  <span id="grand-total"></span> total contributions
</div>

<div class="sparkline-section">
  <div class="sparkline-title">Contributions over time</div>
  <canvas id="sparkline" width="900" height="100" style="width:100%;max-width:900px;"></canvas>
</div>

<div class="legend">
  Less
  <div class="swatch" style="background:#161b22"></div>
  <div class="swatch" style="background:#0e4429"></div>
  <div class="swatch" style="background:#006d32"></div>
  <div class="swatch" style="background:#26a641"></div>
  <div class="swatch" style="background:#39d353"></div>
  More
</div>

<div class="all-grids">
  <div class="month-header" id="month-header"></div>
  <div id="graphs"></div>
</div>
<div class="tooltip" id="tooltip"></div>

<script>
const data = ${jsonData};
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const colorMap = {
  '#ebedf0': '#161b22',
  '#9be9a8': '#0e4429',
  '#40c463': '#006d32',
  '#30a14e': '#26a641',
  '#216e39': '#39d353'
};

let grandTotal = 0;
data.forEach(y => grandTotal += y.total);
document.getElementById('grand-total').textContent = grandTotal.toLocaleString();

// --- Month header: use the longest year (full year) to position labels ---
// Find a full-year entry for month positioning
const fullYear = data.find(y => y.year >= 2019 && y.year <= 2025) || data[0];
const mhEl = document.getElementById('month-header');
let lastMonth = -1;
fullYear.weeks.forEach((week, wi) => {
  const m = new Date(week.contributionDays[0].date + 'T00:00:00').getMonth();
  if (m !== lastMonth) {
    lastMonth = m;
    const span = document.createElement('span');
    span.textContent = monthNames[m];
    span.style.left = (wi * 13) + 'px'; // 11px day + 2px gap
    mhEl.appendChild(span);
  }
});

// --- Sparkline ---
const monthlyTotals = [];
data.forEach(yearData => {
  const monthBuckets = {};
  yearData.weeks.forEach(week => {
    week.contributionDays.forEach(day => {
      const m = day.date.substring(0, 7);
      monthBuckets[m] = (monthBuckets[m] || 0) + day.contributionCount;
    });
  });
  Object.keys(monthBuckets).sort().forEach(m => {
    monthlyTotals.push({ month: m, count: monthBuckets[m] });
  });
});
const seen = new Set();
const uniqueMonthly = monthlyTotals.filter(m => {
  if (seen.has(m.month)) return false;
  seen.add(m.month);
  return true;
}).sort((a, b) => a.month.localeCompare(b.month));

const canvas = document.getElementById('sparkline');
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
canvas.width = 900 * dpr;
canvas.height = 100 * dpr;
ctx.scale(dpr, dpr);

const maxCount = Math.max(...uniqueMonthly.map(m => m.count), 1);
const barWidth = Math.max(2, (880 / uniqueMonthly.length) - 1);
const gap = 1;

uniqueMonthly.forEach((m, i) => {
  const x = 10 + i * (barWidth + gap);
  const h = (m.count / maxCount) * 85;
  const y = 92 - h;
  const intensity = m.count / maxCount;
  let color;
  if (m.count === 0) color = '#161b22';
  else if (intensity < 0.25) color = '#0e4429';
  else if (intensity < 0.5) color = '#006d32';
  else if (intensity < 0.75) color = '#26a641';
  else color = '#39d353';
  ctx.fillStyle = color;
  ctx.fillRect(x, y, barWidth, h);
});
ctx.fillStyle = '#8b949e';
ctx.font = '10px -apple-system, sans-serif';
let labelYear = '';
uniqueMonthly.forEach((m, i) => {
  const yr = m.month.substring(0, 4);
  if (yr !== labelYear) {
    labelYear = yr;
    ctx.fillText(yr, 10 + i * (barWidth + gap), 8);
  }
});

// --- Contribution grids ---
const container = document.getElementById('graphs');
const tooltip = document.getElementById('tooltip');
const sortedData = [...data].reverse();

sortedData.forEach((yearData) => {
  const row = document.createElement('div');
  row.className = 'year-row';

  const label = document.createElement('div');
  label.className = 'year-label';
  label.textContent = yearData.year;
  row.appendChild(label);

  const count = document.createElement('div');
  count.className = 'year-count';
  count.textContent = yearData.total;
  row.appendChild(count);

  const weeksContainer = document.createElement('div');
  weeksContainer.className = 'weeks';

  yearData.weeks.forEach(week => {
    const weekDiv = document.createElement('div');
    weekDiv.className = 'week';
    week.contributionDays.forEach(day => {
      const dayDiv = document.createElement('div');
      dayDiv.className = 'day';
      dayDiv.style.backgroundColor = colorMap[day.color] || day.color;
      dayDiv.addEventListener('mouseenter', (e) => {
        const c = day.contributionCount;
        const dateStr = new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', {
          weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
        });
        tooltip.innerHTML = '<strong>' + c + ' contribution' + (c !== 1 ? 's' : '') + '</strong> on ' + dateStr;
        tooltip.style.display = 'block';
        tooltip.style.left = (e.clientX + 12) + 'px';
        tooltip.style.top = (e.clientY - 30) + 'px';
      });
      dayDiv.addEventListener('mousemove', (e) => {
        tooltip.style.left = (e.clientX + 12) + 'px';
        tooltip.style.top = (e.clientY - 30) + 'px';
      });
      dayDiv.addEventListener('mouseleave', () => {
        tooltip.style.display = 'none';
      });
      weekDiv.appendChild(dayDiv);
    });
    weeksContainer.appendChild(weekDiv);
  });

  row.appendChild(weeksContainer);
  container.appendChild(row);
});
</script>
</body>
</html>`;

fs.writeFileSync(process.env.USERPROFILE + '/github_contributions.html', html);
console.log('Done! Written to ~/github_contributions.html');
