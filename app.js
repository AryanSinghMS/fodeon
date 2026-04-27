if(!AppStore.getUser() || AppStore.isAdmin()) window.location.href = 'index.html';

// Maintenance check
if(typeof DB !== 'undefined' && DB.settings && DB.settings.maintenance) {
  document.body.innerHTML = '<div style="display:grid;place-items:center;height:100vh;text-align:center;padding:20px"><div class="card"><h1>🛠️ Under Maintenance</h1><p style="color:var(--dim);margin-top:10px">The admin has placed the system in maintenance mode. Please check back later.</p><button class="btn btn-outline" style="margin-top:20px" onclick="AppStore.logout()">Logout</button></div></div>';
  throw new Error("Maintenance Mode");
}

const state = {
  profile: AppStore.getProfile(),
  meals: AppStore.getMeals(),
  goals: { cal: 2000, protein: 120, carbs: 200, fat: 60, sugar: 40, fiber: 25 },
  currentView: 'dashboard'
};

if(!state.profile) window.location.href = 'setup.html';

// Set up UI
$('#nav-name').textContent = state.profile.name;
$('#nav-avatar').textContent = state.profile.name.charAt(0).toUpperCase();
if(state.profile.goal === 'loss') state.goals.cal = 1800;
if(state.profile.goal === 'gain') state.goals.cal = 2600;

// === NAVIGATION ===
$$('.nav-links button').forEach(b => {
  b.addEventListener('click', () => navigate(b.dataset.view));
});

function navigate(view) {
  state.currentView = view;
  $$('.nav-links button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $$('#dashboard, #explore, #meals, #insights, #chat').forEach(s => s.classList.remove('active'));
  $(`#${view}`).classList.add('active');
  
  if (view === 'dashboard') renderDashboard();
  if (view === 'explore') renderExplore();
  if (view === 'meals') renderMeals();
  if (view === 'insights') renderInsights();
}

// === CORE LOGIC & HELPERS ===
const getFood = id => DB.foods.find(f => f.id === id);
const scoreClass = s => s >= 8 ? 'score-high' : s >= 5 ? 'score-mid' : 'score-low';

function getTotals() {
  let t = {cal:0, protein:0, carbs:0, fat:0, sugar:0, fiber:0, score:0, count:0};
  Object.values(state.meals).forEach(arr => arr.forEach(m => {
    const f = getFood(m.foodId); if(!f) return;
    t.cal += f.cal * m.qty; t.protein += f.protein * m.qty;
    t.carbs += f.carbs * m.qty; t.fat += f.fat * m.qty;
    t.sugar += f.sugar * m.qty; t.fiber += f.fiber * m.qty;
    t.score += f.score; t.count++;
  }));
  t.avgScore = t.count ? Math.round((t.score/t.count)*10) : 0;
  return t;
}

function getContext() {
  const h = new Date().getHours();
  if(h<11) return {p:'Morning', t:'High protein breakfast boosts focus', tip:'Focus on protein for energy'};
  if(h<15) return {p:'Afternoon', t:'Balance your plate with greens', tip:'Add greens to your lunch'};
  if(h<19) return {p:'Evening', t:'Post-workout? Grab some protein', tip:'Lighter dinners improve sleep'};
  return {p:'Night', t:'Choose low-calorie snacks if eating late', tip:'Avoid heavy carbs late'};
}

// === RENDER DASHBOARD ===
function renderDashboard() {
  const t = getTotals();
  const ctx = getContext();
  $('#dash-context').textContent = `${ctx.p} Context: ${ctx.t}`;
  
  $('#dash-score-ring').style.setProperty('--score', t.avgScore);
  $('#dash-score-ring .val').textContent = t.avgScore;
  
  $('#stat-cal').textContent = t.cal;
  $('#stat-protein').textContent = Math.round(t.protein) + 'g';
  
  setMacro('protein', t.protein, state.goals.protein);
  setMacro('carbs', t.carbs, state.goals.carbs);
  setMacro('fat', t.fat, state.goals.fat);
  
  let recs = [];
  recs.push({icon:'🎯', text: ctx.tip});
  if (t.cal > state.goals.cal * 0.9) recs.push({icon:'⚠️', text: "Approaching calorie limit."});
  if (t.protein < state.goals.protein * 0.5) recs.push({icon:'🍗', text: "Protein is low today."});
  
  $('#dash-recs').innerHTML = recs.map(r => `
    <div class="insight-row"><span class="insight-dot" style="background:var(--accent)"></span>
    <span class="insight-text">${r.icon} ${r.text}</span></div>`).join('');
}

function setMacro(id, val, goal) {
  const pct = Math.min(100, Math.round(val/goal*100));
  $(`#macro-${id}-fill`).style.width = pct + '%';
  $(`#macro-${id}-val`).textContent = `${Math.round(val)}/${goal}g`;
}

// === EXPLORE / ANALYZER ===
$('#food-search').addEventListener('input', e => renderExplore(e.target.value));

function renderExplore(query = '') {
  let foods = DB.foods;
  if (query) {
    const q = query.toLowerCase();
    foods = foods.filter(f => f.name.toLowerCase().includes(q) || f.tags.some(t => t.includes(q)));
  }
  
  $('#food-list').innerHTML = foods.map(f => `
    <div class="card food-card" onclick="showFoodDetail(${f.id})">
      <div class="food-emoji">${f.emoji}</div>
      <div class="food-info">
        <div class="food-name">${f.name}</div>
        <div class="food-cal">${f.cal} kcal · P:${f.protein}g · F:${f.fiber}g fiber</div>
      </div>
      <span class="food-score ${scoreClass(f.score)}">${f.score}/10</span>
    </div>`).join('');
}

function showFoodDetail(id) {
  const f = getFood(id); if(!f) return;
  const alts = (DB.alternatives[id]||[]).map(aid => getFood(aid)).filter(Boolean);
  
  let html = `
    <div style="text-align:center;margin-bottom:20px">
      <div style="font-size:3rem;margin-bottom:8px">${f.emoji}</div>
      <h3>${f.name}</h3>
      <span class="food-score ${scoreClass(f.score)}" style="font-size:.9rem">Health Score: ${f.score}/10</span>
    </div>
    <div class="grid-3" style="gap:10px;margin-bottom:16px;text-align:center">
      <div class="card" style="padding:10px"><div style="color:var(--accent);font-weight:700">${f.cal}</div><div style="font-size:.7rem;color:var(--dim)">Calories</div></div>
      <div class="card" style="padding:10px"><div style="color:var(--accent2);font-weight:700">${f.protein}g</div><div style="font-size:.7rem;color:var(--dim)">Protein</div></div>
      <div class="card" style="padding:10px"><div style="color:#e879f9;font-weight:700">${f.sugar}g</div><div style="font-size:.7rem;color:var(--dim)">Sugar</div></div>
    </div>
  `;

  if (alts.length > 0) {
    const a = alts[0];
    const calDiff = f.cal - a.cal;
    const proDiff = a.protein - f.protein;
    html += `
      <h4 style="color:var(--accent);margin-top:20px;font-size:.9rem">💡 Recommended Alternative</h4>
      <div class="compare-box">
        <div class="compare-card bad card">
          <div style="font-size:2rem">${f.emoji}</div>
          <div style="font-size:.8rem;font-weight:600;margin:6px 0">${f.name}</div>
          <div class="badge badge-red">Score: ${f.score}/10</div>
        </div>
        <div class="compare-arrow">→</div>
        <div class="compare-card good card" style="cursor:pointer" onclick="showFoodDetail(${a.id})">
          <div style="font-size:2rem">${a.emoji}</div>
          <div style="font-size:.8rem;font-weight:600;margin:6px 0">${a.name}</div>
          <div class="badge badge-green">Score: ${a.score}/10</div>
        </div>
      </div>
      <div class="savings-badges">
        ${calDiff > 0 ? `<span class="badge badge-green">Save ${calDiff} Calories</span>` : ''}
        ${proDiff > 0 ? `<span class="badge badge-blue">+${proDiff}g Protein</span>` : ''}
      </div>
    `;
  }

  html += `
    <div style="display:flex;gap:8px;margin-top:24px">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="addToMeal(${f.id}, 'lunch')">Log Food</button>
      <button class="btn btn-outline" onclick="$('#food-modal').classList.remove('open')">Close</button>
    </div>
  `;

  $('#food-modal').querySelector('.modal').innerHTML = html;
  $('#food-modal').classList.add('open');
  AppStore.addLog(`User viewed details for ${f.name}`);
}

function addToMeal(foodId, mealTime) {
  state.meals[mealTime].push({foodId, qty:1});
  AppStore.saveMeals(state.meals);
  $('#food-modal').classList.remove('open');
  showToast('Added to meal log! ✅');
  AppStore.addLog(`User logged food ID ${foodId}`);
  if(state.currentView === 'meals') renderMeals();
}

// === MEALS ===
function renderMeals() {
  const t = getTotals();
  $('#meals-cal-total').textContent = t.cal;
  $('#meals-cal-goal').textContent = state.goals.cal;
  $('#meals-cal-bar').style.width = Math.min(100, (t.cal/state.goals.cal)*100) + '%';
  
  ['breakfast','lunch','dinner','snacks'].forEach(meal => {
    $(`#meal-${meal}`).innerHTML = state.meals[meal].map((m,i) => {
      const f = getFood(m.foodId); if(!f) return '';
      return `<div class="meal-item">
        <span class="mi-emoji">${f.emoji}</span>
        <div class="mi-info"><div class="mi-name">${f.name}</div><div class="mi-meta">${f.cal} kcal</div></div>
        <button class="mi-del" onclick="removeMeal('${meal}',${i})">✕</button>
      </div>`;
    }).join('') || '<div style="font-size:.8rem;color:var(--dim);padding:8px">No foods logged</div>';
  });
}

function removeMeal(meal, idx) {
  state.meals[meal].splice(idx, 1);
  AppStore.saveMeals(state.meals);
  renderMeals();
}

// === INSIGHTS ===
function renderInsights() {
  $('#insights-chart').innerHTML = [60,75,40,85,90,78,0].map((s,i) => `
    <div class="chart-bar" style="height:${s?s:2}%"><span class="bar-val">${s||'-'}</span><span class="bar-label">D${i+1}</span></div>
  `).join('');
  
  const t = getTotals();
  $('#insights-list').innerHTML = `
    <div class="insight-row"><span class="insight-dot" style="background:var(--accent)"></span><span class="insight-text">Avg Score</span><span class="insight-val">${t.avgScore}/100</span></div>
    <div class="insight-row"><span class="insight-dot" style="background:var(--accent2)"></span><span class="insight-text">Fiber Intake</span><span class="insight-val">${t.fiber}g</span></div>
  `;
}

// === CHATBOT ===
$$('.quick-btn').forEach(b => {
  b.addEventListener('click', () => sendChat(b.textContent));
});
$('#btn-send-chat').addEventListener('click', () => sendChat());
$('#chat-input').addEventListener('keypress', (e) => { if(e.key === 'Enter') sendChat() });

function sendChat(msg = null) {
  const input = $('#chat-input');
  const text = msg || input.value.trim();
  if(!text) return;
  
  const chat = $('#chat-messages');
  chat.innerHTML += `<div class="chat-msg user">${text}</div>`;
  input.value = '';
  chat.scrollTop = chat.scrollHeight;
  
  setTimeout(() => {
    let reply = "I can help with that! Make sure you maintain a balanced diet.";
    let foodHtml = "";
    
    if(text.toLowerCase().includes('gym') || text.toLowerCase().includes('protein')) {
      reply = "Post-workout, you need protein to rebuild muscle. Try these:";
      foodHtml = `<div class="msg-food">🍗 Grilled Chicken (31g Protein)<br>🐟 Salmon (20g Protein)</div>`;
    } else if(text.toLowerCase().includes('snack')) {
      reply = "For a healthy snack, aim for high fiber or healthy fats:";
      foodHtml = `<div class="msg-food">🥑 Avocado (7g Fiber)<br>🫐 Blueberries (Low Cal)</div>`;
    }
    
    chat.innerHTML += `<div class="chat-msg bot">${reply}${foodHtml}</div>`;
    chat.scrollTop = chat.scrollHeight;
    AppStore.addLog(`User asked chatbot: "${text}"`);
  }, 600);
}

// Init
renderDashboard();
