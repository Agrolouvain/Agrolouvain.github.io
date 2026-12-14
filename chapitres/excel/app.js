document.addEventListener('DOMContentLoaded', () => {

  // ═══════════════════════════════════════
  // 0. NAVIGATION PAR ONGLETS (SANS SCROLL INFINI)
  // ═══════════════════════════════════════
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
      window.scrollTo({ top: document.getElementById('levelTabs').offsetTop - 10, behavior: 'smooth' });
    });
  });

  // ═══════════════════════════════════════
  // 1. GRILLE EXCEL INTERACTIVE (+ NOTATION SCIENTIFIQUE)
  // ═══════════════════════════════════════
  const COLS = 5, ROWS = 5;
  const colLetters = ['A', 'B', 'C', 'D', 'E'];
  const grid = document.getElementById('excelGrid');
  const cellRef = document.getElementById('cellRef');
  const formulaInput = document.getElementById('formulaInput');
  const colHeaders = document.getElementById('colHeaders');
  let selectedCell = null;

  colLetters.forEach(c => {
    const s = document.createElement('span');
    s.textContent = c;
    colHeaders.appendChild(s);
  });

  for (let r = 1; r <= ROWS; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < COLS; c++) {
      const td = document.createElement('td');
      td.dataset.col = colLetters[c];
      td.dataset.row = r;
      td.dataset.name = colLetters[c] + r;
      td.dataset.value = '';
      td.addEventListener('click', () => selectCell(td));
      tr.appendChild(td);
    }
    grid.appendChild(tr);
  }

  function selectCell(td) {
    document.querySelectorAll('.excel-grid td.selected').forEach(t => t.classList.remove('selected'));
    td.classList.add('selected');
    selectedCell = td;
    cellRef.textContent = td.dataset.name;
    formulaInput.value = td.dataset.value;
    formulaInput.focus();
  }

  formulaInput.addEventListener('input', () => {
    if (!selectedCell) return;
    const val = formulaInput.value;
    selectedCell.dataset.value = val;
    if (val.startsWith('=')) {
      const result = evaluateFormula(val);
      selectedCell.textContent = result;
      selectedCell.classList.add('has-formula');
    } else if (/^-?\d+([.,]\d+)?e[+-]?\d+$/i.test(val.trim())) {
      const num = parseFloat(val.replace(',', '.'));
      selectedCell.textContent = num.toExponential(2).replace('e+', 'E+');
      selectedCell.classList.remove('has-formula');
    } else {
      selectedCell.textContent = val;
      selectedCell.classList.remove('has-formula');
    }
  });

  function evaluateFormula(formula) {
    try {
      let expr = formula.slice(1).replace(/,/g, '.');
      expr = expr.replace(/SOMME$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let sum = 0;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell) sum += parseFloat(cell.dataset.value.replace(',', '.')) || 0;
        }
        return sum;
      });
      expr = expr.replace(/MOYENNE$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let sum = 0, count = 0;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell && cell.dataset.value) { sum += parseFloat(cell.dataset.value.replace(',', '.')) || 0; count++; }
        }
        return count ? sum / count : 0;
      });
      expr = expr.replace(/MAX$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let max = -Infinity;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell) { const v = parseFloat(cell.dataset.value.replace(',', '.')); if (!isNaN(v)) max = Math.max(max, v); }
        }
        return max === -Infinity ? 0 : max;
      });
      expr = expr.replace(/[A-E](\d)/g, (match) => {
        const cell = document.querySelector(`.excel-grid td[data-name="${match}"]`);
        return cell ? (parseFloat(cell.dataset.value.replace(',', '.')) || 0) : 0;
      });
      const result = Function('"use strict"; return (' + expr + ')')();
      if (typeof result === 'number') {
        if (Math.abs(result) >= 1e9) return result.toExponential(2).replace('e+', 'E+');
        return Number.isInteger(result) ? result : result.toFixed(2);
      }
      return 'Erreur';
    } catch {
      return 'Erreur';
    }
  }

  // ═══════════════════════════════════════
  // 2. CURSEURS & SIMULATEUR D'EXTENSION
  // ═══════════════════════════════════════
  const cursorDescriptions = {
    select: '<strong>✚ Sélectionner :</strong> Sert uniquement à sélectionner une ou plusieurs cellules. Ne tire pas avec ce curseur !',
    fill: '<strong>➕ Poignée de recopie (Croix noire fine) :</strong> Apparaît tout en bas à droite de la sélection. Permet d’étendre une formule ou une suite logique (1, 2 → 3, 4, 5).',
    move: '<strong>✥ Déplacer :</strong> Apparaît sur le bord de la cellule. Permet de glisser-déposer le contenu ailleurs sans le copier.'
  };

  document.querySelectorAll('.cursor-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.cursor-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      document.getElementById('cursorExplain').innerHTML = cursorDescriptions[card.dataset.cursor];
    });
  });

  const autofillPreset = document.getElementById('autofillPreset');
  const autofillPreview = document.getElementById('autofillPreview');

  function renderAutofill(filled = false) {
    const mode = autofillPreset.value;
    let rows = [];
    if (mode === 'seq') {
      rows = [
        { a: '1', b: '' },
        { a: '2', b: '' },
        { a: filled ? '3' : '', b: '' },
        { a: filled ? '4' : '', b: '' },
        { a: filled ? '5' : '', b: '' }
      ];
    } else if (mode === 'even') {
      rows = [
        { a: '5', b: '' },
        { a: '10', b: '' },
        { a: filled ? '15' : '', b: '' },
        { a: filled ? '20' : '', b: '' },
        { a: filled ? '25' : '', b: '' }
      ];
    } else {
      rows = [
        { a: '10', b: '20 (=A1*2)' },
        { a: '15', b: filled ? '30 (=A2*2)' : '' },
        { a: '25', b: filled ? '50 (=A3*2)' : '' },
        { a: '40', b: filled ? '80 (=A4*2)' : '' },
        { a: '50', b: filled ? '100 (=A5*2)' : '' }
      ];
    }

    autofillPreview.innerHTML = `
      <table class="mini-sim-table">
        <tr><th>Col A</th><th>Col B</th></tr>
        ${rows.map((r, i) => `
          <tr>
            <td class="${filled && i >= 2 && mode !== 'formula' ? 'auto-filled' : ''}">${r.a}</td>
            <td class="${filled && i >= 1 && mode === 'formula' ? 'auto-filled' : ''}">${r.b}</td>
          </tr>
        `).join('')}
      </table>
    `;
  }
  renderAutofill(false);

  autofillPreset.addEventListener('change', () => renderAutofill(false));
  document.getElementById('btnDragFill').addEventListener('click', () => renderAutofill(true));
  document.getElementById('btnDoubleClickFill').addEventListener('click', () => {
    autofillPreset.value = 'formula';
    renderAutofill(true);
  });
  document.getElementById('btnResetFill').addEventListener('click', () => renderAutofill(false));

  // ═══════════════════════════════════════
  // 3. ANATOMIE D'UNE FORMULE
  // ═══════════════════════════════════════
  document.querySelectorAll('.formula-part').forEach(part => {
    part.addEventListener('click', () => {
      document.querySelectorAll('.formula-part').forEach(p => p.classList.remove('active'));
      part.classList.add('active');
      document.getElementById('anatomyExplain').textContent = part.dataset.explain;
    });
  });

  // ═══════════════════════════════════════
  // 4. BLOQUER LES CELLULES ($) & CELLULES FIXES
  // ═══════════════════════════════════════
  const articles = [
    { name: 'Clé USB', ht: 10 },
    { name: 'Souris', ht: 25 },
    { name: 'Clavier', ht: 50 },
    { name: 'Écran', ht: 200 }
  ];
  let dollarMode = 'absolute';

  function renderDollarTable() {
    const tva = parseFloat(document.getElementById('fixedParamVal').value) || 0;
    const tbody = document.getElementById('dollarBody');
    const explain = document.getElementById('dollarExplain');
    tbody.innerHTML = '';

    articles.forEach((art, idx) => {
      const rowNum = idx + 2;
      let formulaTxt = '', resultTxt = '', rowClass = '';

      if (dollarMode === 'hardcoded') {
        formulaTxt = `=B${rowNum}*1.21`;
        resultTxt = (art.ht * 1.21).toFixed(2) + ' €';
        rowClass = tva !== 21 ? 'cell-danger' : '';
      } else if (dollarMode === 'relative') {
        formulaTxt = `=B${rowNum}*D${idx + 1}`;
        resultTxt = idx === 0 ? (art.ht * (1 + tva / 100)).toFixed(2) + ' €' : '0.00 € (D' + (idx + 1) + ' est vide !)';
        rowClass = idx > 0 ? 'cell-danger' : '';
      } else {
        formulaTxt = `=B${rowNum}*(1+$D$1/100)`;
        resultTxt = (art.ht * (1 + tva / 100)).toFixed(2) + ' €';
        rowClass = 'cell-success';
      }

      tbody.innerHTML += `
        <tr>
          <td>${art.name}</td>
          <td>${art.ht} €</td>
          <td><code>${formulaTxt}</code></td>
          <td class="${rowClass}"><strong>${resultTxt}</strong></td>
        </tr>
      `;
    });

    if (dollarMode === 'hardcoded') {
      explain.innerHTML = '❌ <strong>Danger :</strong> Si la TVA passe à 6% ou 12% dans D1, tes formules restent bloquées à 1.21 ! Il faut tout retaper à la main.';
    } else if (dollarMode === 'relative') {
      explain.innerHTML = '⚠️ <strong>Erreur classique :</strong> En tirant vers le bas sans <code>$</code>, D1 devient D2, D3, D4 (des cases vides) !';
    } else {
      explain.innerHTML = '✅ <strong>Parfait :</strong> Grâce à <code>$D$1</code>, toutes les lignes pointent vers la cellule fixe D1. Change la TVA au-dessus : tout se met à jour !';
    }
  }

  document.getElementById('fixedParamVal').addEventListener('input', renderDollarTable);
  document.getElementById('btnModeHardcoded').addEventListener('click', () => { dollarMode = 'hardcoded'; renderDollarTable(); });
  document.getElementById('btnModeRelative').addEventListener('click', () => { dollarMode = 'relative'; renderDollarTable(); });
  document.getElementById('btnModeAbsolute').addEventListener('click', () => { dollarMode = 'absolute'; renderDollarTable(); });
  renderDollarTable();

  // ═══════════════════════════════════════
  // 5. TABLEAU INTELLIGENT, LISTE DÉROULANTE & MISE EN FORME COND.
  // ═══════════════════════════════════════
  let smartRows = [
    { name: 'Anna', status: 'Présent', note: 15 },
    { name: 'Lucas', status: 'Présent', note: 10 },
    { name: 'Mia', status: 'Dispensé', note: 18 }
  ];

  function renderSmartTable() {
    const threshold = parseInt(document.getElementById('condThreshold').value);
    document.getElementById('condThresholdVal').textContent = threshold;
    const tbody = document.getElementById('smartTableBody');
    tbody.innerHTML = '';

    smartRows.forEach((row, i) => {
      const passed = row.note >= threshold;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${row.name}</td>
        <td>
          <select class="dropdown-sim" data-idx="${i}">
            <option ${row.status === 'Présent' ? 'selected' : ''}>Présent</option>
            <option ${row.status === 'Absent' ? 'selected' : ''}>Absent</option>
            <option ${row.status === 'Dispensé' ? 'selected' : ''}>Dispensé</option>
          </select>
        </td>
        <td class="${passed ? 'cond-green' : 'cond-red'}">
          <input type="number" class="smart-note-input" data-idx="${i}" value="${row.note}" min="0" max="20" style="width:55px">
        </td>
        <td><code>=SI(C${i + 2}>=${threshold};"Réussi";"Échec")</code> → <strong>${passed ? 'Réussi ✅' : 'Échec ❌'}</strong></td>
      `;
      tbody.appendChild(tr);
    });

    document.querySelectorAll('.smart-note-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        smartRows[e.target.dataset.idx].note = parseFloat(e.target.value) || 0;
        renderSmartTable();
      });
    });
  }

  document.getElementById('condThreshold').addEventListener('input', renderSmartTable);
  document.getElementById('btnAddTableRow').addEventListener('click', () => {
    const names = ['Noah', 'Léa', 'Hugo', 'Chloé', 'Tom'];
    const randomName = names[smartRows.length % names.length];
    smartRows.push({ name: randomName, status: 'Présent', note: 13 });
    renderSmartTable();
  });
  renderSmartTable();

  // ═══════════════════════════════════════
  // 6. GRAPHIQUE AVANCÉ (TENDANCE, R², LOG, AXES)
  // ═══════════════════════════════════════
  const xValues = [1, 2, 3, 4, 5];
  let yValues = [12, 24, 33, 48, 62];
  let chartType = 'scatter';
  let myChart = null;

  const cellSelect = document.getElementById('chartCellSelect');
  xValues.forEach((x, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `Point X = ${x}`;
    cellSelect.appendChild(opt);
  });
  document.getElementById('chartCellVal').value = yValues[0];

  function computeLinearRegression(xs, ys) {
    const n = xs.length;
    const sumX = xs.reduce((a, b) => a + b, 0);
    const sumY = ys.reduce((a, b) => a + b, 0);
    const sumXY = xs.reduce((acc, x, i) => acc + x * ys[i], 0);
    const sumX2 = xs.reduce((acc, x) => acc + x * x, 0);
    const sumY2 = ys.reduce((acc, y) => acc + y * y, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    const rNum = n * sumXY - sumX * sumY;
    const rDen = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    const r2 = rDen === 0 ? 0 : Math.pow(rNum / rDen, 2);

    return { slope, intercept, r2 };
  }

  function createChart() {
    const ctx = document.getElementById('myChart').getContext('2d');
    if (myChart) myChart.destroy();

    const showTrend = document.getElementById('toggleTrendline').checked;
    const isLog = document.getElementById('toggleLogScale').checked;
    const yMin = parseFloat(document.getElementById('axisYMin').value);
    const yMax = parseFloat(document.getElementById('axisYMax').value);

    const reg = computeLinearRegression(xValues, yValues);
    const eqBox = document.getElementById('trendlineEquationBox');

    if (showTrend) {
      eqBox.style.display = 'block';
      eqBox.innerHTML = `📐 <strong>Équation :</strong> y = ${reg.slope.toFixed(2)}x + ${reg.intercept.toFixed(2)} &nbsp;|&nbsp; <strong>R² = ${reg.r2.toFixed(4)}</strong> &nbsp;|&nbsp; Formule Excel : <code>=DROITEREG(B2:B6;A2:A6)</code>`;
    } else {
      eqBox.style.display = 'none';
    }

    const mainDataset = chartType === 'scatter'
      ? {
          label: 'Mesures labo',
          data: xValues.map((x, i) => ({ x, y: yValues[i] })),
          backgroundColor: '#ec407a',
          pointRadius: 7
        }
      : {
          label: 'Mesures',
          data: yValues,
          backgroundColor: ['#f8bbd0', '#b3e5fc', '#c8e6c9', '#d1c4e9', '#ffe0b2'],
          borderColor: '#42a5f5',
          borderWidth: 2,
          tension: 0.3
        };

    const datasets = [mainDataset];

    if (showTrend) {
      datasets.push({
        type: 'line',
        label: 'Courbe de tendance',
        data: chartType === 'scatter'
          ? xValues.map(x => ({ x, y: reg.slope * x + reg.intercept }))
          : xValues.map(x => reg.slope * x + reg.intercept),
        borderColor: '#7e57c2',
        borderDash: [6, 6],
        borderWidth: 2,
        pointRadius: 0,
        fill: false
      });
    }

    myChart = new Chart(ctx, {
      type: chartType,
      data: {
        labels: xValues.map(x => `X=${x}`),
        datasets
      },
      options: {
        responsive: true,
        scales: {
          x: chartType === 'scatter' ? { type: 'linear', title: { display: true, text: 'Variable X' } } : {},
          y: {
            type: isLog ? 'logarithmic' : 'linear',
            min: isLog ? Math.max(1, yMin) : yMin,
            max: yMax,
            title: { display: true, text: isLog ? 'Valeur Y (Échelle Log)' : 'Valeur Y' }
          }
        }
      }
    });
  }
  createChart();

  document.querySelectorAll('.btn-chart').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-chart').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      chartType = btn.dataset.type;
      createChart();
    });
  });

  document.getElementById('toggleTrendline').addEventListener('change', createChart);
  document.getElementById('toggleLogScale').addEventListener('change', createChart);
  document.getElementById('btnApplyAxis').addEventListener('click', createChart);
  document.getElementById('btnApplyChart').addEventListener('click', () => {
    const idx = parseInt(cellSelect.value);
    yValues[idx] = parseFloat(document.getElementById('chartCellVal').value) || 1;
    createChart();
  });

  // ═══════════════════════════════════════
  // 7. TRIER & FILTRER
  // ═══════════════════════════════════════
  const students = [
    { name: 'Lucas', age: 21, grade: 12 },
    { name: 'Anna', age: 22, grade: 15 },
    { name: 'Mia', age: 20, grade: 18 },
    { name: 'Noah', age: 21, grade: 10 },
    { name: 'Léa', age: 23, grade: 14 },
    { name: 'Hugo', age: 20, grade: 8 }
  ];
  let currentData = [...students];
  const dataBody = document.getElementById('dataBody');

  function renderTable(data) {
    dataBody.innerHTML = '';
    data.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.name}</td><td>${s.age}</td><td>${s.grade}</td>`;
      dataBody.appendChild(tr);
    });
  }
  renderTable(currentData);

  document.querySelectorAll('.btn-sort').forEach(btn => {
    if (!btn.dataset.col) return;
    btn.addEventListener('click', () => {
      const col = btn.dataset.col;
      currentData.sort((a, b) => col === 'name' ? a.name.localeCompare(b.name) : a[col] - b[col]);
      renderTable(currentData);
    });
  });

  document.getElementById('btnFilter').addEventListener('click', () => {
    dataBody.querySelectorAll('tr').forEach((tr, i) => {
      tr.style.display = currentData[i].grade > 12 ? '' : 'none';
    });
  });

  document.getElementById('btnReset').addEventListener('click', () => {
    currentData = [...students];
    renderTable(currentData);
  });

  // ═══════════════════════════════════════
  // 8. MISSION & QUIZ COMPLET
  // ═══════════════════════════════════════
  document.getElementById('btnCheckMission').addEventListener('click', () => {
    const feedback = document.getElementById('missionFeedback');
    let allCorrect = true;
    const checks = [
      { id: 'mTotal', valid: ['=somme(b1:b4)', 280] },
      { id: 'mMean', valid: ['=moyenne(b1:b4)', 70] },
      { id: 'mMax', valid: ['=max(b1:b4)', 120] }
    ];
    checks.forEach(({ id, valid }) => {
      const input = document.getElementById(id);
      const val = input.value.trim().toLowerCase();
      const isCorrect = valid.includes(val) || valid.includes(parseFloat(val));
      input.classList.remove('correct', 'wrong');
      if (isCorrect) input.classList.add('correct');
      else { input.classList.add('wrong'); allCorrect = false; }
    });
    feedback.textContent = allCorrect
      ? '🎉 Parfait ! Les 3 formules sont correctes.'
      : '❌ Certaines formules ne sont pas correctes.';
    feedback.className = allCorrect ? 'mission-feedback success' : 'mission-feedback error';
  });

  document.getElementById('btnShowSolution').addEventListener('click', () => {
    document.getElementById('solutionPanel').classList.toggle('open');
  });

  const quizData = [
    { q: 'Comment écrire le nombre scientifique 10¹⁰ dans Excel ?', opts: ['10^10', '1e10', '=PUISSANCE(10)', '10*10'], correct: 1 },
    { q: 'Quel curseur permet d’étendre une formule vers le bas ?', opts: ['La croix blanche épaisse', 'La croix noire fine (+) en bas à droite', 'Les 4 flèches', 'Le curseur texte'], correct: 1 },
    { q: 'Quelle écriture bloque totalement la cellule D1 lors de la recopie ?', opts: ['D1', '$D1', 'D$1', '$D$1'], correct: 3 },
    { q: 'Pourquoi faut-il mettre un taux de TVA dans une cellule fixe plutôt que dans la formule ?', opts: ['Excel interdit les chiffres dans les formules', 'Pour modifier la valeur en 1 clic sans refaire toutes les formules', 'Pour trier plus vite', 'Pour créer un graphique'], correct: 1 },
    { q: 'Quel raccourci transforme une plage en vrai Tableau Excel où les formules s’étendent toutes seules ?', opts: ['Ctrl + Z', 'Ctrl + T', 'Ctrl + F', 'Alt + F4'], correct: 1 },
    { q: 'Quelle fonction calcule la pente et l’ordonnée à l’origine d’une droite de régression en cellule ?', opts: ['=MOYENNE()', '=DROITEREG()', '=COURBE()', '=TENDANCE.R2()'], correct: 1 },
    { q: 'Où crée-t-on une liste déroulante dans Excel ?', opts: ['Insertion → Graphiques', 'Données → Validation des données', 'Accueil → Mise en forme conditionnelle', 'Affichage → Figer les volets'], correct: 1 },
    { q: 'Que fait un double-clic sur la croix noire (+) en bas à droite d’une cellule avec formule ?', opts: ['Efface la formule', 'Étend automatiquement la formule jusqu’en bas du tableau voisin', 'Ouvre les options d’axe', 'Bloque la cellule avec des $'], correct: 1 }
  ];

  const quizContainer = document.getElementById('quizContainer');
  let score = 0, answered = 0;

  quizData.forEach((item, qi) => {
    const div = document.createElement('div');
    div.className = 'quiz-question';
    div.innerHTML = `<p>${qi + 1}. ${item.q}</p>`;
    const optsDiv = document.createElement('div');
    optsDiv.className = 'quiz-options';

    item.opts.forEach((opt, oi) => {
      const btn = document.createElement('div');
      btn.className = 'quiz-opt';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('disabled')) return;
        optsDiv.querySelectorAll('.quiz-opt').forEach(o => o.classList.add('disabled'));
        if (oi === item.correct) { btn.classList.add('correct'); score++; }
        else { btn.classList.add('wrong'); optsDiv.children[item.correct].classList.add('correct'); }
        answered++;
        if (answered === quizData.length) {
          const result = document.getElementById('quizResult');
          result.classList.add('show');
          result.textContent = `🏅 Score final : ${score}/${quizData.length} !`;
          result.className = score >= 6 ? 'quiz-result show perfect' : 'quiz-result show good';
        }
      });
      optsDiv.appendChild(btn);
    });
    div.appendChild(optsDiv);
    quizContainer.appendChild(div);
  });
});
