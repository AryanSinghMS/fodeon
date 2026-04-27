const defaultFoods = [
  {id:1,name:"Grilled Chicken Breast",emoji:"🍗",cal:165,protein:31,carbs:0,fat:3.6,fiber:0,score:9,cat:"protein",tags:["lean","high-protein"],sugar:0},
  {id:2,name:"Brown Rice",emoji:"🍚",cal:216,protein:5,carbs:45,fat:1.8,fiber:3.5,score:8,cat:"grain",tags:["whole-grain","complex-carb"],sugar:0.7},
  {id:3,name:"Avocado",emoji:"🥑",cal:160,protein:2,carbs:9,fat:15,fiber:7,score:9,cat:"fruit",tags:["healthy-fat","fiber"],sugar:0.7},
  {id:4,name:"Salmon Fillet",emoji:"🐟",cal:208,protein:20,carbs:0,fat:13,fiber:0,score:10,cat:"protein",tags:["omega-3","lean"],sugar:0},
  {id:5,name:"Sweet Potato",emoji:"🍠",cal:103,protein:2,carbs:24,fat:0.1,fiber:3.8,score:9,cat:"vegetable",tags:["complex-carb","vitamin-a"],sugar:4.2},
  {id:16,name:"Cheese Burger",emoji:"🍔",cal:520,protein:24,carbs:40,fat:28,fiber:2,score:4,cat:"fast-food",tags:["processed","high-fat"],sugar:8},
  {id:17,name:"French Fries",emoji:"🍟",cal:312,protein:3.4,carbs:41,fat:15,fiber:3.8,score:3,cat:"fast-food",tags:["fried","high-sodium"],sugar:0.3},
  {id:18,name:"Soda",emoji:"🥤",cal:140,protein:0,carbs:39,fat:0,fiber:0,score:1,cat:"beverage",tags:["sugar","empty-cal"],sugar:39},
  {id:19,name:"Pizza Slice",emoji:"🍕",cal:285,protein:12,carbs:36,fat:10,fiber:2.5,score:4,cat:"fast-food",tags:["processed","high-sodium"],sugar:3},
  {id:25,name:"Grilled Chicken Wrap",emoji:"🌯",cal:320,protein:28,carbs:30,fat:10,fiber:4,score:8,cat:"meal",tags:["balanced","high-protein"],sugar:2},
  {id:26,name:"Quinoa Bowl",emoji:"🥗",cal:350,protein:14,carbs:45,fat:12,fiber:8,score:9,cat:"meal",tags:["balanced","fiber"],sugar:3}
];

const defaultUsers = [
  {id:"userlog", name: "Demo User", goal: "Balanced Health", status: "Active", last: "Just now"},
  {id:"sarah_k", name: "Sarah K.", goal: "Weight Loss", status: "Active", last: "1 hour ago"},
  {id:"mike23", name: "Mike Davis", goal: "Muscle Gain", status: "Inactive", last: "2 days ago"},
  {id:"jess_f", name: "Jessica F.", goal: "Weight Loss", status: "Suspended", last: "1 week ago"}
];

// Initialize Storage
if(!localStorage.getItem('app_foods')) localStorage.setItem('app_foods', JSON.stringify(defaultFoods));
if(!localStorage.getItem('app_users')) localStorage.setItem('app_users', JSON.stringify(defaultUsers));
if(!localStorage.getItem('app_settings')) localStorage.setItem('app_settings', JSON.stringify({ maintenance: false, signups: true, ai_strictness: 'Balanced' }));

const DB = {
  get foods() { return JSON.parse(localStorage.getItem('app_foods')); },
  set foods(v) { localStorage.setItem('app_foods', JSON.stringify(v)); },
  
  get users() { return JSON.parse(localStorage.getItem('app_users')); },
  set users(v) { localStorage.setItem('app_users', JSON.stringify(v)); },
  
  get settings() { return JSON.parse(localStorage.getItem('app_settings')); },
  set settings(v) { localStorage.setItem('app_settings', JSON.stringify(v)); },

  alternatives: {
    16: [25, 1],
    17: [5],
    18: [],
    19: [26]
  },
  tips: [
    {icon:"💧",title:"Stay Hydrated",text:"Drink water before meals to control appetite."},
    {icon:"🌙",title:"Avoid Late Snacking",text:"Stop eating 2-3 hours before bed."},
    {icon:"🥦",title:"Eat Greens First",text:"Start meals with vegetables to increase fiber."},
    {icon:"🧠",title:"Mindful Eating",text:"Chew slowly. It takes 20 mins to feel full."}
  ]
};

// --- Session & State Management across pages ---
const AppStore = {
  getUser: () => sessionStorage.getItem('currentUser'),
  isAdmin: () => sessionStorage.getItem('isAdmin') === 'true',
  
  getProfile: () => {
    const p = sessionStorage.getItem('profile');
    return p ? JSON.parse(p) : null;
  },
  saveProfile: (profile) => sessionStorage.setItem('profile', JSON.parse(JSON.stringify(profile))),
  
  getMeals: () => {
    const m = sessionStorage.getItem('meals');
    return m ? JSON.parse(m) : { breakfast: [], lunch: [], dinner: [], snacks: [] };
  },
  saveMeals: (meals) => sessionStorage.setItem('meals', JSON.stringify(meals)),
  
  getLogs: () => {
    const l = localStorage.getItem('admin_logs');
    return l ? JSON.parse(l) : [
      {time: "10:02", user: "system", action: "Database sync complete"}
    ];
  },
  addLog: (action) => {
    const logs = AppStore.getLogs();
    const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    const user = AppStore.getUser() || 'system';
    logs.unshift({time, user, action});
    localStorage.setItem('admin_logs', JSON.stringify(logs));
  },
  
  logout: () => {
    sessionStorage.clear();
    window.location.href = 'index.html';
  }
};

// General Utilities
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

function showToast(msg) {
  let t = $('#toast');
  if(!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg; 
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
