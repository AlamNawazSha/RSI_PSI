// State Management
let appState = {
  quizType: null, // 'psi' or 'rsi'
  currentIndex: 0,
  answers: {},    // questionId -> { a: score, b: score }
  isAnswered: false
};

// PSI Dimension Mappings (QId -> [OptionA_Dimension, OptionB_Dimension])
const psiMappings = {
  1: ['E', 'I'],
  2: ['N', 'S'],
  3: ['T', 'F'],
  4: ['P', 'J'],
  5: ['I', 'E'],
  6: ['S', 'N'],
  7: ['T', 'F'],
  8: ['P', 'J'],
  9: ['I', 'E'],
  10: ['N', 'S'],
  11: ['T', 'F'],
  12: ['P', 'J'],
  13: ['I', 'E'],
  14: ['N', 'S'],
  15: ['F', 'T'],
  16: ['P', 'J'],
  17: ['I', 'E'],
  18: ['N', 'S'],
  19: ['F', 'T'],
  20: ['J', 'P'],
  21: ['E', 'I'],
  22: ['N', 'S'],
  23: ['F', 'T'],
  24: ['J', 'P'],
  25: ['E', 'I'],
  26: ['S', 'N'],
  27: ['T', 'F'],
  28: ['P', 'J'],
  29: ['E', 'I'],
  30: ['N', 'S'],
  31: ['F', 'T'],
  32: ['J', 'P']
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  checkSavedProgress();
});

// Event Listeners Setup
function initEventListeners() {
  // Navigation Tab Buttons
  document.getElementById('nav-home').addEventListener('click', () => showView('home-view'));
  document.getElementById('nav-psi').addEventListener('click', () => selectAssessment('psi'));
  document.getElementById('nav-rsi').addEventListener('click', () => selectAssessment('rsi'));

  // Dashboard Card Clicks
  document.getElementById('card-psi').addEventListener('click', () => selectAssessment('psi'));
  document.getElementById('card-rsi').addEventListener('click', () => selectAssessment('rsi'));

  // Quiz Navigation
  document.getElementById('btn-back').addEventListener('click', handleBack);
  document.getElementById('btn-next').addEventListener('click', handleNext);

  // Global Actions
  document.getElementById('btn-reset').addEventListener('click', handleReset);
  // Print/PDF button is now handled by pdf-email.js
}

// Select assessment mode (PSI or RSI)
function selectAssessment(type) {
  appState.quizType = type;
  appState.currentIndex = 0;
  appState.answers = {};
  appState.isAnswered = false;

  // Apply Dynamic Colors / Theme Variable Override
  const root = document.documentElement;
  if (type === 'psi') {
    root.style.setProperty('--accent-color', 'var(--psi-primary)');
    root.style.setProperty('--accent-glow', 'var(--psi-glow)');
    root.style.setProperty('--accent-gradient', 'var(--psi-gradient)');
    document.getElementById('quiz-title-text').innerText = 'Personality Style Inventory (PSI)';
  } else {
    root.style.setProperty('--accent-color', 'var(--rsi-primary)');
    root.style.setProperty('--accent-glow', 'var(--rsi-glow)');
    root.style.setProperty('--accent-gradient', 'var(--rsi-gradient)');
    document.getElementById('quiz-title-text').innerText = 'Career Drivers Inventory (RSI)';
  }

  // Update Nav Active States
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`nav-${type}`).classList.add('active');

  // Check Local Storage
  const saved = localStorage.getItem(`progress_${type}`);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (confirm('You have saved progress for this assessment. Do you want to resume?')) {
        appState.currentIndex = parsed.currentIndex;
        appState.answers = parsed.answers;
      }
    } catch (e) {
      console.error('Error loading progress', e);
    }
  }

  showView('quiz-view');
  loadQuestion();
}

// Load current question to UI
function loadQuestion() {
  const data = assessmentData[appState.quizType];
  const question = data.questions[appState.currentIndex];
  const total = data.questions.length;

  // Update Progress Bar & Counter
  const progressPercent = (appState.currentIndex / total) * 100;
  document.getElementById('quiz-progress-fill').style.width = `${progressPercent}%`;
  document.getElementById('quiz-progress-text').innerText = `Question ${appState.currentIndex + 1} of ${total}`;

  // Populate Options Texts
  document.getElementById('opt-a-text').innerText = question.option_a.text;
  document.getElementById('opt-b-text').innerText = question.option_b.text;

  // Populate Option Codes
  document.getElementById('opt-a-code').innerText = `Option A`;
  document.getElementById('opt-b-code').innerText = `Option B`;

  // Setup Point Distribution Mechanics
  const maxPoints = appState.quizType === 'psi' ? 5 : 3;
  document.getElementById('max-points-label').innerText = maxPoints;

  // Create Visual Slider
  const sliderContainer = document.getElementById('slider-wrapper');
  sliderContainer.innerHTML = `
    <input type="range" class="distribution-slider" id="point-slider" 
           min="0" max="${maxPoints}" step="1" value="${Math.ceil(maxPoints / 2)}">
  `;

  // Quick Select Buttons
  const quickBtnsContainer = document.getElementById('quick-select-buttons');
  quickBtnsContainer.innerHTML = '';

  for (let i = 0; i <= maxPoints; i++) {
    const a = maxPoints - i;
    const b = i;
    const btn = document.createElement('button');
    btn.className = 'quick-btn';
    btn.innerText = `${a} - ${b}`;
    btn.dataset.a = a;
    btn.dataset.b = b;
    btn.addEventListener('click', () => setPoints(a, b));
    quickBtnsContainer.appendChild(btn);
  }

  // Check if we have an existing answer for this question
  const savedAns = appState.answers[question.id];
  const slider = document.getElementById('point-slider');

  if (savedAns) {
    appState.isAnswered = true;
    updateVisuals(savedAns.a, savedAns.b);
    slider.value = savedAns.b;
  } else {
    // Start as NOT answered to force the user to interact
    appState.isAnswered = false;
    updateVisuals(0, 0);
    document.getElementById('btn-next').disabled = true;
  }

  // Setup Slider Event Listeners
  slider.addEventListener('input', (e) => {
    const b = parseInt(e.target.value);
    const a = maxPoints - b;
    appState.isAnswered = true;
    setPoints(a, b);
  });

  // Option Card Direct Click (allocates max points to that card)
  document.getElementById('card-opt-a').onclick = () => setPoints(maxPoints, 0);
  document.getElementById('card-opt-b').onclick = () => setPoints(0, maxPoints);

  // Back button visibility
  document.getElementById('btn-back').style.visibility = appState.currentIndex === 0 ? 'hidden' : 'visible';
  document.getElementById('btn-next').innerText = appState.currentIndex === total - 1 ? 'Finish & Reveal Results' : 'Next Question';
}

// Set points and update UI state
function setPoints(a, b) {
  const question = assessmentData[appState.quizType].questions[appState.currentIndex];
  appState.answers[question.id] = { a, b };
  appState.isAnswered = true;

  // Update UI Elements
  updateVisuals(a, b);

  // Set slider value
  const slider = document.getElementById('point-slider');
  if (slider) slider.value = b;

  // Enable Next button
  document.getElementById('btn-next').disabled = false;

  // Save Progress
  saveCurrentProgress();
}

// Update badges, glows, and active states
function updateVisuals(a, b) {
  const badgeA = document.getElementById('badge-score-a');
  const badgeB = document.getElementById('badge-score-b');
  const cardA = document.getElementById('card-opt-a');
  const cardB = document.getElementById('card-opt-b');

  badgeA.innerText = a;
  badgeB.innerText = b;

  if (!appState.isAnswered) {
    badgeA.innerText = '-';
    badgeB.innerText = '-';
    badgeA.classList.remove('glow');
    badgeB.classList.remove('glow');
    cardA.classList.remove('active');
    cardB.classList.remove('active');
    return;
  }

  // Highlights
  if (a > 0) {
    badgeA.classList.add('glow');
    cardA.classList.add('active');
  } else {
    badgeA.classList.remove('glow');
    cardA.classList.remove('active');
  }

  if (b > 0) {
    badgeB.classList.add('glow');
    cardB.classList.add('active');
  } else {
    badgeB.classList.remove('glow');
    cardB.classList.remove('active');
  }

  // Update quick buttons active class
  document.querySelectorAll('.quick-btn').forEach(btn => {
    if (parseInt(btn.dataset.a) === a && parseInt(btn.dataset.b) === b) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// Next/Back handlers
function handleNext() {
  if (!appState.isAnswered) return;

  const total = assessmentData[appState.quizType].questions.length;
  if (appState.currentIndex < total - 1) {
    appState.currentIndex++;
    loadQuestion();
  } else {
    calculateAndShowResults();
  }
}

function handleBack() {
  if (appState.currentIndex > 0) {
    appState.currentIndex--;
    loadQuestion();
  }
}

// Progress preservation
function saveCurrentProgress() {
  const data = {
    currentIndex: appState.currentIndex,
    answers: appState.answers
  };
  localStorage.setItem(`progress_${appState.quizType}`, JSON.stringify(data));
}

function checkSavedProgress() {
  // Let the user know if they can resume anything
  const hasPsi = localStorage.getItem('progress_psi');
  const hasRsi = localStorage.getItem('progress_rsi');

  if (hasPsi || hasRsi) {
    // Just visually update or allow resume on click (handled in selectAssessment)
  }
}

// Reset operations
function handleReset() {
  const quizName = appState.quizType === 'psi' ? 'Personality (PSI)' : 'Career Drivers (RSI)';
  const msg = appState.quizType
    ? `Are you sure you want to reset the ${quizName} test? All progress will be lost.`
    : 'Are you sure you want to reset? All progress will be lost.';

  if (confirm(msg)) {
    // Clear saved progress from storage
    if (appState.quizType) {
      localStorage.removeItem(`progress_${appState.quizType}`);
      localStorage.removeItem(`results_${appState.quizType}`);
    }
    // Reset all state
    appState.answers = {};
    appState.currentIndex = 0;
    appState.isAnswered = false;
    appState.quizType = null;
    // Navigate back to home dashboard
    showView('home-view');
  }
}

// Navigate View Panels
function showView(viewId) {
  document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
  document.getElementById(viewId).classList.add('active');

  // Highlight navigation items
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  if (viewId === 'home-view') {
    document.getElementById('nav-home').classList.add('active');
    appState.quizType = null;
  } else if (appState.quizType) {
    document.getElementById(`nav-${appState.quizType}`).classList.add('active');
  }
}

/* -------------------------------------------------------------
   SCORING & RESULTS CALCULATION ENGINES
------------------------------------------------------------- */

function calculateAndShowResults() {
  // Clear save progress since it's completed
  localStorage.removeItem(`progress_${appState.quizType}`);

  if (appState.quizType === 'psi') {
    calculatePSI();
  } else {
    calculateRSI();
  }
}

// 1. PSI Scoring (MBTI Calculations)
function calculatePSI() {
  const answers = appState.answers;
  const questions = assessmentData.psi.questions;

  // Initialize scores
  let scores = { E: 0, I: 0, N: 0, S: 0, T: 0, F: 0, P: 0, J: 0 };

  questions.forEach(q => {
    const allocation = answers[q.id];
    if (!allocation) return;

    const mapping = psiMappings[q.id];
    if (!mapping) return;

    const dimA = mapping[0];
    const dimB = mapping[1];

    scores[dimA] += allocation.a;
    scores[dimB] += allocation.b;
  });

  // Determine Type letters
  const codeE_I = scores.E > scores.I ? 'E' : (scores.I > scores.E ? 'I' : 'X');
  const codeN_S = scores.N > scores.S ? 'N' : (scores.S > scores.N ? 'S' : 'X');
  const codeT_F = scores.T > scores.F ? 'T' : (scores.F > scores.T ? 'F' : 'X');
  const codeP_J = scores.P > scores.J ? 'P' : (scores.J > scores.P ? 'J' : 'X');

  // Handle ties (X values)
  let personalityType = `${codeE_I}${codeN_S}${codeT_F}${codeP_J}`;

  // Find profile match. If there is a tie, we look for matches or combine them.
  // Standard MBTI uses ties to present options, we will look up the profile.
  // If a letter is X, we can default to one or show standard, e.g., default 'I', 'N', 'T', 'J' if equal
  const cleanType = personalityType.replace(/X/g, (match, offset) => {
    if (offset === 0) return 'I';
    if (offset === 1) return 'N';
    if (offset === 2) return 'T';
    if (offset === 3) return 'J';
  });

  renderPSIResults(personalityType, cleanType, scores);

  // Save results to Firestore
  if (typeof saveResultsToFirestore === 'function') {
    saveResultsToFirestore('psi', scores, {
      rawType: personalityType,
      cleanType: cleanType,
      title: assessmentData.psi.personality_types[cleanType]?.title || personalityType
    });
  }
}

function renderPSIResults(rawType, typeKey, scores) {
  const profile = assessmentData.psi.personality_types[typeKey] || {
    title: `PERSONALITY TYPE: ${rawType}`,
    description: "You have equal scores in one or more dimensions. Below is one of your potential profiles.",
    characteristics: [],
    strengths: [],
    development_areas: []
  };

  // Build UI Results View
  document.getElementById('results-type-badge').innerText = rawType;
  document.getElementById('results-type-title').innerText = profile.title;
  document.getElementById('results-type-desc').innerText = profile.description;

  // Render Dimension Bars
  const dimensionsContainer = document.getElementById('results-dimensions');
  dimensionsContainer.innerHTML = '';

  const dimPairs = [
    { left: 'I', right: 'E', nameLeft: 'Introvert', nameRight: 'Extravert' },
    { left: 'N', right: 'S', nameLeft: 'Intuitive', nameRight: 'Sensing' },
    { left: 'T', right: 'F', nameLeft: 'Thinking', nameRight: 'Feeling' },
    { left: 'P', right: 'J', nameLeft: 'Perceiving', nameRight: 'Judging' }
  ];

  dimPairs.forEach(pair => {
    const valL = scores[pair.left];
    const valR = scores[pair.right];
    const total = valL + valR || 1;
    const pctL = (valL / total) * 100;
    const pctR = (valR / total) * 100;

    const winner = valL > valR ? pair.left : (valR > valL ? pair.right : null);

    const row = document.createElement('div');
    row.className = 'dimension-row';
    row.innerHTML = `
      <div class="dim-label left-align ${winner === pair.left ? 'winner' : ''}">
        <span>${pair.left}</span>
        <span>${pair.nameLeft} (${valL})</span>
      </div>
      <div class="dim-bar-track">
        <div class="dim-bar-divider"></div>
        <div class="dim-bar-fill ${winner === pair.left ? 'left-fill' : 'right-fill'}" 
             style="width: ${winner === pair.left ? pctL / 2 : pctR / 2}%; ${winner === pair.left ? 'right: 50%' : 'left: 50%'}">
        </div>
      </div>
      <div class="dim-label right-align ${winner === pair.right ? 'winner' : ''}">
        <span>${pair.right}</span>
        <span>${pair.nameRight} (${valR})</span>
      </div>
    `;
    dimensionsContainer.appendChild(row);
  });

  // Render Details (Accordion style)
  const detailContainer = document.getElementById('results-details');
  detailContainer.innerHTML = `
    <div class="accordion-section">
      <!-- Core Characteristics -->
      <div class="accordion-item active" id="acc-char">
        <div class="accordion-header" onclick="toggleAccordion('acc-char')">
          <span>Core Characteristics</span>
          <span class="icon">▼</span>
        </div>
        <div class="accordion-content">
          <div class="traits-grid">
            ${profile.characteristics.map(c => `
              <div class="trait-pill">
                <strong>${c.dimension}</strong>
                <span>${c.trait}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      
      <!-- Key Strengths -->
      <div class="accordion-item" id="acc-strengths">
        <div class="accordion-header" onclick="toggleAccordion('acc-strengths')">
          <span>Key Strengths</span>
          <span class="icon">▼</span>
        </div>
        <div class="accordion-content">
          <ul class="bullet-list">
            ${profile.strengths.filter(s => s !== "SUITABLE CAREER AREAS" && s !== "Career Domain" && s !== "Placement Roles" && !s.includes("Indicates")).map(s => `
              <li>${s}</li>
            `).join('')}
          </ul>
        </div>
      </div>
      
      <!-- Development Areas -->
      <div class="accordion-item" id="acc-dev">
        <div class="accordion-header" onclick="toggleAccordion('acc-dev')">
          <span>Development Areas</span>
          <span class="icon">▼</span>
        </div>
        <div class="accordion-content">
          <ul class="bullet-list">
            ${profile.development_areas.filter(d => d !== "Relevant Job Profiles (MCA Focus)").map(d => `
              <li>${d}</li>
            `).join('')}
          </ul>
        </div>
      </div>
      
      <!-- Suggested Job Profiles -->
      <div class="accordion-item" id="acc-careers">
        <div class="accordion-header" onclick="toggleAccordion('acc-careers')">
          <span>Suitable Career Domains & Jobs</span>
          <span class="icon">▼</span>
        </div>
        <div class="accordion-content">
          <div class="career-recommendations">
            <p style="margin-bottom: 1rem; font-style: italic; color: var(--text-muted);">
              Based on your personality profile, the following organizational areas match your style:
            </p>
            <div class="career-grid-layout">
              ${renderSuggestedCareers(profile)}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  showView('results-view');
}

// Career extraction utility
function renderSuggestedCareers(profile) {
  // Look up placement fields inside strengths / dev areas
  // For PSI sheets, we found tables:
  // Strengths column had Domains: Leadership & Coordination, HR & Org, Consulting, Customer Experience, Social Impact, Placement Roles.
  // Dev Areas column had exact job profiles: Program Manager, Talent Development, Change Management, Client Success, EdTech, Management Trainee.

  const domains = profile.strengths.filter((s, idx) => {
    return idx >= profile.strengths.indexOf("Career Domain") + 1 && idx < profile.strengths.indexOf("Placement Roles");
  });

  const jobs = profile.development_areas.filter((d, idx) => {
    return idx >= profile.development_areas.indexOf("Relevant Job Profiles (MCA Focus)") + 1;
  });

  let html = '';
  const count = Math.min(domains.length, jobs.length);
  for (let i = 0; i < count; i++) {
    html += `
      <div class="career-cat-card">
        <h4>${domains[i]}</h4>
        <p style="font-size: 0.95rem; line-height: 1.4;">${jobs[i]}</p>
      </div>
    `;
  }

  if (html === '') {
    return `<div class="career-cat-card" style="grid-column: 1/-1">
      <h4>Technology & Development</h4>
      <p>System analysis, software architecture, technical management, business process consulting.</p>
    </div>`;
  }

  return html;
}

// 2. RSI Scoring (Career Driver Calculations)
function calculateRSI() {
  const answers = appState.answers;
  const questions = assessmentData.rsi.questions;

  // Initialize scores per category letter
  let scores = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0, H: 0, I: 0 };

  questions.forEach(q => {
    const allocation = answers[q.id];
    if (!allocation) return;

    scores[q.option_a.code] += allocation.a;
    scores[q.option_b.code] += allocation.b;
  });

  // Ranks (sort descending)
  let rankedDrivers = Object.keys(scores).map(code => {
    return {
      code: code,
      score: scores[code],
      details: assessmentData.rsi.career_drivers[code]
    };
  }).sort((x, y) => y.score - x.score);

  renderRSIResults(rankedDrivers);

  // Save results to Firestore
  if (typeof saveResultsToFirestore === 'function') {
    saveResultsToFirestore('rsi', scores, {
      topDriver: rankedDrivers[0]?.details?.name || 'Unknown',
      topThree: rankedDrivers.slice(0, 3).map(d => d.details?.name),
      allScores: rankedDrivers.map(d => ({ name: d.details?.name, score: d.score }))
    });
  }
}

function renderRSIResults(rankedDrivers) {
  // Top anchor details
  const topAnchor = rankedDrivers[0];

  document.getElementById('results-type-badge').innerText = topAnchor.details.name;
  document.getElementById('results-type-title').innerText = `Primary Career Anchor: ${topAnchor.details.name}`;
  document.getElementById('results-type-desc').innerText = `Your key motivation is: ${topAnchor.details.description}`;

  // Render Anchors Cards (Top 3)
  const dimensionsContainer = document.getElementById('results-dimensions');
  dimensionsContainer.innerHTML = '<h3>Your Top 3 Career Anchors</h3>';

  const anchorsGrid = document.createElement('div');
  anchorsGrid.className = 'anchors-layout mt-4';

  for (let i = 0; i < 3; i++) {
    const driver = rankedDrivers[i];
    const card = document.createElement('div');
    card.className = 'anchor-card';
    card.innerHTML = `
      <div class="anchor-badge">${i + 1}</div>
      <div class="anchor-title">${driver.details.name}</div>
      <div class="anchor-desc">${driver.details.description.substring(0, 150)}...</div>
      <div class="anchor-concern">Key Concern: <strong>${driver.details.key_concern}</strong></div>
    `;
    anchorsGrid.appendChild(card);
  }
  dimensionsContainer.appendChild(anchorsGrid);

  // Render Ranked Bar Graph
  const detailContainer = document.getElementById('results-details');

  // We determine maximum possible score for percentage (maximum possible is 24 points per category)
  // Let's draw the full layout
  detailContainer.innerHTML = `
    <div class="chart-container">
      <h3>Detailed Career Driver Scores</h3>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">
        Click on any career driver row to inspect its full profile and definitions.
      </p>
      
      <div class="bar-graph-vertical">
        ${rankedDrivers.map((d, index) => {
    // Max score in any category typically doesn't exceed 24.
    const pct = (d.score / 24) * 100;
    return `
            <div class="bar-row ${index === 0 ? 'rank-1' : ''}" id="bar-row-${d.code}" onclick="inspectDriver('${d.code}', ${JSON.stringify(d.details).replace(/"/g, '&quot;')})">
              <div class="bar-title">${d.details.name}</div>
              <div class="bar-track">
                <div class="bar-fill" style="width: ${pct}%"></div>
              </div>
              <div class="bar-val">${d.score} pts</div>
            </div>
          `;
  }).join('')}
      </div>
    </div>
    
    <!-- Dynamic Description Card -->
    <div class="accordion-item active" id="driver-inspector" style="margin-top: 1.5rem;">
      <div class="accordion-header">
        <span id="inspector-name">${topAnchor.details.name}</span>
      </div>
      <div class="accordion-content" style="max-height: none; padding: 1.5rem;">
        <p style="font-size: 1.05rem; line-height: 1.6; margin-bottom: 1.25rem;" id="inspector-desc">
          ${topAnchor.details.description}
        </p>
        <div class="anchor-concern" style="border-top: 1px solid rgba(255, 255, 255, 0.05); padding-top: 1rem; font-size: 0.95rem;">
          The primary driver concern is: <strong id="inspector-concern" style="color: var(--accent-color); font-size: 1.1rem;">${topAnchor.details.key_concern}</strong>
        </div>
      </div>
    </div>
  `;

  showView('results-view');
}

// Active inspector for RSI bar graphs click
window.inspectDriver = function (code, details) {
  // Highlight clicked row
  document.querySelectorAll('.bar-row').forEach(row => row.classList.remove('active'));
  document.getElementById(`bar-row-${code}`).classList.add('active');

  // Update inspector panel
  document.getElementById('inspector-name').innerText = details.name;
  document.getElementById('inspector-desc').innerText = details.description;
  document.getElementById('inspector-concern').innerText = details.key_concern;
};

// Accordion collapse logic
window.toggleAccordion = function (id) {
  const element = document.getElementById(id);
  const active = element.classList.contains('active');

  if (active) {
    element.classList.remove('active');
    element.querySelector('.accordion-content').style.maxHeight = '0px';
  } else {
    element.classList.add('active');
    const content = element.querySelector('.accordion-content');
    content.style.maxHeight = content.scrollHeight + 'px';
  }
};
