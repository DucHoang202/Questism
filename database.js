// ============================================================
// DATABASE.JS — Central State Management
// All reads/writes go through DB object. Persisted to localStorage.
// ============================================================

const DB = (() => {
  const KEY = 'systemDB_v1';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch { }
    return null;
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { }
  }

  function getDefault() {
    return {
      player: {
        name: "HA DO WAN", level: 100, job: "GAMER SHUTTLE", status: "BỊ PHONG ẤN",
        stats: {
          hp: { current: 1000, max: 1000, sealed_max: 49000, desc: "HP — sức chịu đựng thể chất. Cao = bền bỉ hơn trong thử thách." },
          mp: { current: 100, max: 100, sealed_max: 49000, desc: "MP — năng lượng tập trung. Cao = kỹ năng đặc biệt hiệu quả hơn." },
          atk: { current: 1, max: 999, sealed_max: 999, desc: "ATK — sức mạnh hành động. Tăng khi hoàn thành thử thách khó." },
          def: { current: 1, max: 999, sealed_max: 999, desc: "DEF — chịu đựng thất bại. Cao = phục hồi nhanh hơn." },
          agi: { current: 1, max: 999, sealed_max: 999, desc: "AGI — tốc độ hành động. Tăng khi hình thành thói quen tốt." },
          spt: { current: 1, max: 999, sealed_max: 999, desc: "SPT — ý chí và tinh thần. Chỉ số ẩn quan trọng nhất." }
        },
        neutral_points: 5,
        items: []
      },
      skills: {
        active: [
          { id: 'sk_a1', title: 'Bắt Tay Chiến Lược', icon: '🤝', desc: 'Bắt tay bạn bè sẽ có tỉ lệ 70% nhận được 1 nụ cười.', effect: 'Tăng tỉ lệ nhận phản hồi tích cực từ người khác lên 70%.', expires: null, locked: false, level: 1 }
        ],
        passive: [
          { id: 'sk_p1', title: 'Chiếc Lưỡi Tinh Tế', icon: '🗣️', desc: 'Ra ngoài nắng buổi sáng 3 phút sẽ tăng sự tỉnh táo và cảm thấy mùi cây cối thoảng nhẹ.', effect: 'Speaking IELTS 6.0 — Tự tin giao tiếp tiếng Anh.', expires: null, locked: false, level: 1 }
        ],
        slots: 9
      },
      daily: {
        missions: [
          { id: 'dm1', title: 'Luyện nói tiếng Anh 15 phút', completed: false, deadline: null, reward: { type: 'stat', stat: 'spt', amount: 2 } },
          { id: 'dm2', title: 'Học từ vựng IELTS 20 từ', completed: false, deadline: null, reward: { type: 'stat', stat: 'atk', amount: 1 } },
          { id: 'dm3', title: 'Chống đẩy 30 cái', completed: false, deadline: null, reward: { type: 'neutral', amount: 1 } }
        ],
        history: []
      },
      missions: {
        big_goal: { id: 'bg1', title: 'Đạt Speaking IELTS 6.0 – 6.5', desc: 'Nâng trình độ Speaking từ 5.5 lên 6.0-6.5 IELTS', completed: false, created: Date.now() },
        last_big_completed: null,
        tasks: [
          {
            id: 'task1', title: 'Luyện Speaking với AI 20 phút/ngày trong 7 ngày',
            desc: 'Dùng app AI để luyện phát âm và diễn đạt tự nhiên. Ghi âm lại mỗi buổi để so sánh tiến bộ.',
            status: 'active',
            deadline: Date.now() + 48 * 3600 * 1000,
            rewards: [{ type: 'stat', stat: 'spt', amount: 3, label: 'SPT +3' }, { type: 'neutral', amount: 2, label: '2 điểm trung tính' }],
            accepted: true,
            punished: false,
            created: Date.now()
          }
        ],
        pending: null,
        punishments: []
      },
      geminiKey: ''
    };
  }

  let _data = load() || getDefault();

  return {
    get() { return _data; },
    save() { save(_data); },
    reset() { _data = getDefault(); save(_data); },
    getKey() { return _data.geminiKey || localStorage.getItem('gk') || ''; },
    setKey(k) { _data.geminiKey = k; localStorage.setItem('gk', k); save(_data); },

    // Player
    getPlayer() { return _data.player; },
    savePlayer(p) { _data.player = p; save(_data); },
    addStat(stat, amount) {
      const s = _data.player.stats[stat];
      if (s) { s.current = Math.min(s.max, s.current + amount); save(_data); }
    },
    addNeutral(n) { _data.player.neutral_points = (_data.player.neutral_points || 0) + n; save(_data); },
    spendNeutral(n) { _data.player.neutral_points = Math.max(0, (_data.player.neutral_points || 0) - n); save(_data); },
    deductStat(stat, amount) {
      const s = _data.player.stats[stat];
      if (s) { s.current = Math.max(0, s.current - amount); save(_data); }
    },

    // Skills
    getSkills() { return _data.skills; },
    addSkill(type, skill) { _data.skills[type].push(skill); save(_data); },
    updateSkill(type, id, updates) {
      const arr = _data.skills[type];
      const idx = arr.findIndex(s => s.id === id);
      if (idx !== -1) { arr[idx] = { ...arr[idx], ...updates }; save(_data); }
    },
    deleteSkill(id) {
      ['active', 'passive'].forEach(t => {
        _data.skills[t] = _data.skills[t].filter(s => s.id !== id);
      });
      save(_data);
    },

    // Daily
    getDaily() { return _data.daily; },
    addDailyMission(m) { _data.daily.missions.push(m); save(_data); },
    completeDailyMission(id) {
      const m = _data.daily.missions.find(x => x.id === id);
      if (m && !m.completed) { m.completed = true; save(_data); return m; }
      return null;
    },
    deleteDailyMission(id) { _data.daily.missions = _data.daily.missions.filter(x => x.id !== id); save(_data); },
    updateDailyMission(id, updates) {
      const m = _data.daily.missions.find(x => x.id === id);
      if (m) { Object.assign(m, updates); save(_data); }
    },
    resetDailyCompleted() { _data.daily.missions.forEach(m => m.completed = false); save(_data); },
    archiveDaily(date) {
      _data.daily.history.push({ date, missions: JSON.parse(JSON.stringify(_data.daily.missions)) });
      save(_data);
    },

    // Missions / Tasks
    getMissions() { return _data.missions; },
    getBigGoal() { return _data.missions.big_goal; },
    setBigGoal(g) { _data.missions.big_goal = g; save(_data); },
    completeBigGoal() {
      _data.missions.last_big_completed = { ..._data.missions.big_goal, completed: true, completedAt: Date.now() };
      _data.missions.big_goal.completed = true;
      save(_data);
    },
    getTasks() { return _data.missions.tasks || []; },
    addTask(t) { _data.missions.tasks.push(t); save(_data); },
    updateTask(id, updates) {
      const t = _data.missions.tasks.find(x => x.id === id);
      if (t) { Object.assign(t, updates); save(_data); }
    },
    deleteTask(id) { _data.missions.tasks = _data.missions.tasks.filter(x => x.id !== id); save(_data); },
    completeTask(id) {
      const t = _data.missions.tasks.find(x => x.id === id);
      if (t) { t.status = 'completed'; t.completedAt = Date.now(); save(_data); return t; }
      return null;
    },
    setPending(m) { _data.missions.pending = m; save(_data); },
    clearPending() { _data.missions.pending = null; save(_data); },
    addPunishment(p) { _data.missions.punishments.unshift(p); save(_data); }
  };
})();

// ============================================================
// SHARED UTILITIES
// ============================================================

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment" } // camera sau
  });
  document.getElementById("camera").srcObject = stream;
}

startCamera();
async function callAI(prompt, temp = 0.8) {
  const key = DB.getKey();
  if (!key) throw new Error('Chưa có Gemini API Key!');
  const r = await fetch(`${GEMINI_URL}?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: temp, maxOutputTokens: 600 } })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || 'Lỗi API');
  const raw = d.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return JSON.parse(raw.replace(/```json[\s\S]*?```|```/g, '').trim());
}

function toast(msg, err = false) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = err ? 'toast err show' : 'toast show';
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 3500);
}

function uid() { return 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7); }

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isExpired(deadline) { return deadline && Date.now() > deadline; }

function daysLeft(dateStr) {
  if (!dateStr) return null;
  return Math.max(0, Math.ceil((new Date(dateStr) - new Date()) / 86400000));
}

// Speech Recognition Navigation
function initSpeech() {
  try {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.start();
    recognition.onresult = function (event) {
      const text = event.results[event.results.length - 1][0].transcript.toLowerCase();
      if (text.includes('trang chủ')) window.location.href = 'index.html';
      if (text.includes('mission')) window.location.href = 'mission.html';
      if (text.includes('skill')) window.location.href = 'skill.html';
      if (text.includes('goal')) window.location.href = 'goal.html';
      if (text.includes('daily')) window.location.href = 'daily.html';
      if (text.includes('status')) window.location.href = 'char.html';
      if (text.includes("close")) {
        ipcRenderer.send("hide-window");
      }
    };
    recognition.onerror = () => { };
  } catch { }
}
const { app, BrowserWindow, Tray, Menu, ipcMain } = require('electron');
const path = require('path');

let mainWindow;
let tray;

app.whenReady().then(() => {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600
  });

  mainWindow.loadFile('index.html');

  tray = new Tray(path.join(__dirname, 'icon.png'));

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Mở App', click: () => mainWindow.show() },
    { label: 'Thoát', click: () => app.quit() }
  ]);

  tray.setContextMenu(contextMenu);
});

// 🎤 Nhận lệnh từ voice
ipcMain.on("hide-window", () => {
  mainWindow.hide(); // ẩn xuống tray
});

ipcMain.on("quit-app", () => {
  app.quit(); // thoát hẳn
});
// Stat rewards
function applyRewards(rewards) {
  if (!rewards) return;
  for (const r of rewards) {
    if (r.type === 'stat' && DB.getPlayer().stats[r.stat]) DB.addStat(r.stat, r.amount || 1);
    else if (r.type === 'neutral') DB.addNeutral(r.amount || 1);
    else if (r.type === 'skill' && r.skill) DB.addSkill(r.skillType || 'passive', r.skill);
  }
}

function applyPenalty(stats) {
  // Deduct random stat
  const keys = Object.keys(DB.getPlayer().stats);
  const stat = stats || keys[Math.floor(Math.random() * keys.length)];
  DB.deductStat(stat, 2);
  DB.addNeutral(-1);
  return stat;
}

// Auto-generate rewards with AI
async function autoReward(taskTitle, taskDesc) {
  try {
    const p = await callAI(`Đánh giá nhiệm vụ: "${taskTitle}". Mô tả: "${taskDesc}".
Trả về JSON phần thưởng phù hợp. Nếu dễ thì +1 điểm, trung bình +2, khó +3. 30% xác suất thêm kỹ năng.
Format: {"rewards":[{"type":"stat","stat":"spt","amount":2,"label":"SPT +2"},{"type":"neutral","amount":1,"label":"+1 trung tính"}], "skill": null hoặc {"type":"passive","title":"Tên kỹ năng ngắn","icon":"emoji","desc":"Mô tả kỹ năng thực tế, kiểu fact cuộc sống tốt","effect":"Hiệu ứng cụ thể"}}
stat có thể là: hp,mp,atk,def,agi,spt. Chỉ JSON.`);
    const rewards = p.rewards || [];
    if (p.skill) {
      const sk = { id: uid(), level: 1, locked: false, expires: null, ...p.skill };
      rewards.push({ type: 'skill', skillType: p.skill.type || 'passive', skill: sk, label: `🏆 ${sk.title}` });
    }
    return rewards;
  } catch {
    return [{ type: 'stat', stat: 'spt', amount: 1, label: 'SPT +1' }];
  }
}
