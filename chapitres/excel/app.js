document.addEventListener('DOMContentLoaded', () => {

  // ═══════════════════════════════════════
  // SECTION 1 : GRILLE EXCEL INTERACTIVE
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
    } else {
      selectedCell.textContent = val;
      selectedCell.classList.remove('has-formula');
    }
  });

  function evaluateFormula(formula) {
    try {
      let expr = formula.slice(1);
      // Remplacer SOMME(B1:B5)
      expr = expr.replace(/SOMME$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let sum = 0;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell) sum += parseFloat(cell.dataset.value) || 0;
        }
        return sum;
      });
      // Remplacer MOYENNE(B1:B5)
      expr = expr.replace(/MOYENNE$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let sum = 0, count = 0;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell && cell.dataset.value) { sum += parseFloat(cell.dataset.value) || 0; count++; }
        }
        return count ? sum / count : 0;
      });
      // Remplacer MAX(B1:B5)
      expr = expr.replace(/MAX$(\w+)(\d+):(\w+)(\d+)$/gi, (m, c1, r1, c2, r2) => {
        let max = -Infinity;
        for (let r = parseInt(r1); r <= parseInt(r2); r++) {
          const cell = document.querySelector(`.excel-grid td[data-name="${c1}${r}"]`);
          if (cell) { const v = parseFloat(cell.dataset.value); if (!isNaN(v)) max = Math.max(max, v); }
        }
        return max === -Infinity ? 0 : max;
      });
      // Remplacer les références simples A1, B2, etc.
      expr = expr.replace(/[A-E](\d)/g, (match) => {
        const cell = document.querySelector(`.excel-grid td[data-name="${match}"]`);
        return cell ? (parseFloat(cell.dataset.value) || 0) : 0;
      });
      const result = Function('"use strict"; return (' + expr + ')')();
      return typeof result === 'number' ? (Number.isInteger(result) ? result : result.toFixed(2)) : 'Erreur';
    } catch {
      return 'Erreur';
    }
  }

  // ═══════════════════════════════════════
  // SECTION 2 : ANATOMIE + SLIDER
  // ═══════════════════════════════════════
  document.querySelectorAll('.formula-part').forEach(part => {
    part.addEventListener('click', () => {
      document.querySelectorAll('.formula-part').forEach(p => p.classList.remove('active'));
      part.classList.add('active');
      document.getElementById('anatomyExplain').textContent = part.dataset.explain;
    });
  });

  const slider = document.getElementById('rangeSlider');
  const sliderVal = document.getElementById('sliderVal');
  const sliderResult = document.getElementById('sliderResult');

  slider.addEventListener('input', () => {
    const n = parseInt(slider.value);
    sliderVal.textContent = n;
    const sum = n * 30;
    sliderResult.innerHTML = `Formule : <code>=SOMME(B1:B${n})</code> → Résultat : <strong>${sum}</strong>`;
  });

  // ═══════════════════════════════════════
  // SECTION 3 : TRIER & FILTRER
  // ═══════════════════════════════════════
  const students = [
    { name: 'Lucas', age: 21, grade: 12 },
    { name: 'Anna', age: 22, grade: 15 },
    { name: 'Mia', age: 20, grade: 18 },
    { name: 'Noah', age: 21, grade: 10 },
    { name: 'Léa', age: 23, grade: 14 },
    { name: 'Hugo', age: 20, grade: 8 },
    { name: 'Chloé', age: 22, grade: 16 },
    { name: 'Tom', age: 21, grade: 11 }
  ];
  let currentData = [...students];
  const dataBody = document.getElementById('dataBody');

  function renderTable(data, animate = true) {
    dataBody.innerHTML = '';
    data.forEach((s, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.name}</td><td>${s.age}</td><td>${s.grade}</td>`;
      if (animate) {
        tr.style.opacity = '0';
        tr.style.transform = 'translateY(20px)';
        setTimeout(() => { tr.style.opacity = '1'; tr.style.transform = 'translateY(0)'; }, i * 80);
      }
      dataBody.appendChild(tr);
    });
  }
  renderTable(currentData);

  document.querySelectorAll('.btn-sort').forEach(btn => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.col;
      currentData.sort((a, b) => {
        if (col === 'name') return a.name.localeCompare(b.name);
        return a[col] - b[col];
      });
      renderTable(currentData);
    });
  });

  document.getElementById('btnFilter').addEventListener('click', () => {
    const rows = dataBody.querySelectorAll('tr');
    rows.forEach((tr, i) => {
      const grade = currentData[i] ? currentData[i].grade : 0;
      if (grade <= 12) tr.classList.add('filtered-out');
      else tr.classList.remove('filtered-out');
    });
  });

  document.getElementById('btnReset').addEventListener('click', () => {
    currentData = [...students];
    renderTable(currentData);
  });

  // ═══════════════════════════════════════
  // SECTION 4 : GRAPHIQUE CHART.JS
  // ═══════════════════════════════════════
  const chartLabels = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai'];
  let chartValues = [30, 45, 60, 40, 70];
  let chartType = 'bar';
  let myChart = null;

  const cellSelect = document.getElementById('chartCellSelect');
  chartLabels.forEach((label, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = label;
    cellSelect.appendChild(opt);
  });
  document.getElementById('chartCellVal').value = chartValues[0];

  function createChart() {
    const ctx = document.getElementById('myChart').getContext('2d');
    if (myChart) myChart.destroy();

    const colors = ['#f8bbd0', '#b3e5fc', '#c8e6c9', '#d1c4e9', '#ffe0b2'];

    myChart = new Chart(ctx, {
      type: chartType,
      data: {
        labels: chartLabels,
        datasets: [{
          label: 'Valeurs',
          data: chartValues,
          backgroundColor: chartType === 'pie' ? colors : colors.map(c => c + 'cc'),
          borderColor: colors,
          borderWidth: 2,
          fill: chartType === 'line',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        animation: { duration: 800, easing: 'easeOutBounce' },
        plugins: {
          legend: { display: chartType === 'pie' }
        },
        scales: chartType === 'pie' ? {} : {
          y: { beginAtZero: true, max: 100, title: { display: true, text: 'Valeur' } },
          x: { title: { display: true, text: 'Mois' } }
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

  document.getElementById('btnApplyChart').addEventListener('click', () => {
    const idx = parseInt(document.getElementById('chartCellSelect').value);
    const val = parseInt(document.getElementById('chartCellVal').value);
    chartValues[idx] = val;
    if (myChart) {
      myChart.data.datasets[0].data = chartValues;
      myChart.update();
    }
  });

  // ═══════════════════════════════════════
  // SECTION 5 : MISSION BUDGET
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
      const numVal = parseFloat(val);
      const isCorrect = valid.includes(val) || valid.includes(numVal);
      input.classList.remove('correct', 'wrong');
      if (isCorrect) input.classList.add('correct');
      else { input.classList.add('wrong'); allCorrect = false; }
    });

    if (allCorrect) {
      feedback.textContent = '🎉 Parfait ! Les 3 formules sont correctes. Badge débloqué : 📊 Excel Explorer !';
      feedback.className = 'mission-feedback success';
    } else {
      feedback.textContent = '❌ Certaines formules ne sont pas correctes. Regarde les cellules en rouge.';
      feedback.className = 'mission-feedback error';
    }
  });

  document.getElementById('btnShowSolution').addEventListener('click', () => {
    document.getElementById('solutionPanel').classList.toggle('open');
  });

  // ═══════════════════════════════════════
  // SECTION 6 : EXERCICE
  // ═══════════════════════════════════════
  document.getElementById('btnExoSolution').addEventListener('click', () => {
    document.getElementById('exoSolutionPanel').classList.toggle('open');
  });

  // ═══════════════════════════════════════
  // SECTION 7 : QUIZ
  // ═══════════════════════════════════════
  const quizData = [
    {
      q: 'Quelle formule calcule la somme des cellules A1 à A10 ?',
      opts: ['=SOMME(A1:A10)', '=ADD(A1,A10)', '=TOTAL(A1→A10)', '=SUM(A1+A10)'],
      correct: 0
    },
    {
      q: 'Que se passe-t-il si tu tapes « Bonjour » dans une cellule sans le signe = ?',
      opts: ['Erreur', 'Ceci est une formule', 'Ceci est du texte', 'La cellule devient grise'],
      correct: 2
    },
    {
      q: 'Quel type de graphique est le plus adapté pour montrer une part du tout ?',
      opts: ['Courbe', 'Barres', 'Camembert', 'Nuage de points'],
      correct: 2
    },
    {
      q: 'La référence « B3 » désigne…',
      opts: ['Ligne 3, colonne B', 'Colonne B, ligne 3', 'La 3e cellule de la ligne B', 'Une formule'],
      correct: 1
    },
    {
      q: 'Dans Excel, pour recopier une formule vers le bas, tu utilises…',
      opts: ['Ctrl+C puis Ctrl+V', 'La poignée en bas à droite de la cellule', 'Le bouton Annuler', 'Aucune de ces réponses'],
      correct: 1
    }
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
        if (answered === quizData.length) showQuizResult();
      });
      optsDiv.appendChild(btn);
    });

    div.appendChild(optsDiv);
    quizContainer.appendChild(div);
  });

  function showQuizResult() {
    const result = document.getElementById('quizResult');
    result.classList.add('show');
    if (score === 5) {
      result.textContent = '🏅 5/5 — Parfait ! Badge Excel Expert débloqué !';
      result.className = 'quiz-result show perfect';
    } else if (score >= 3) {
      result.textContent = `👍 ${score}/5 — Bien joué ! Revoyez les sections pour les erreurs.`;
      result.className = 'quiz-result show good';
    } else {
      result.textContent = `📖 ${score}/5 — Pas grave, relisez les sections et réessayez !`;
      result.className = 'quiz-result show try';
    }
  }

});
