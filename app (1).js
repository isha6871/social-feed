/* ============================================================
   DATA LAYER — LocalStorage persistence
   ============================================================ */
const DB = {
  get users()  { return JSON.parse(localStorage.getItem('nx_users')  || '[]'); },
  set users(v) { localStorage.setItem('nx_users',  JSON.stringify(v)); },
  get posts()  { return JSON.parse(localStorage.getItem('nx_posts')  || '[]'); },
  set posts(v) { localStorage.setItem('nx_posts',  JSON.stringify(v)); },
  get session(){ return JSON.parse(localStorage.getItem('nx_session') || 'null'); },
  set session(v){ localStorage.setItem('nx_session', JSON.stringify(v)); },
};

/* seed demo users */
if (DB.users.length === 0) {
  DB.users = [
    { id:'u1', username:'isha_dev',  email:'isha@cu.edu',   password:'isha123',  color:'av-purple' },
    { id:'u2', username:'raj_codes', email:'raj@cu.edu',    password:'raj123',   color:'av-teal'   },
    { id:'u3', username:'priya_ui',  email:'priya@cu.edu',  password:'priya123', color:'av-coral'  },
    { id:'u4', username:'aryan_ml',  email:'aryan@cu.edu',  password:'aryan123', color:'av-amber'  },
  ];
}

/* seed demo posts */
if (DB.posts.length === 0) {
  DB.posts = [
    {
      id:'p1', userId:'u2', username:'raj_codes', color:'av-teal',
      content:'Just deployed my first Express.js REST API! The feeling when Postman returns 200 OK is unmatched 🚀 #MERNStack #WebDev',
      timestamp: Date.now() - 3600000, likes:['u3','u4'], comments:[
        { id:'c1', userId:'u3', username:'priya_ui', color:'av-coral', text:'Congrats! That 200 hit different 🎉', timestamp: Date.now()-3000000 }
      ]
    },
    {
      id:'p2', userId:'u3', username:'priya_ui', color:'av-coral',
      content:'CSS Grid just clicked for me today. I feel like I unlocked a superpower ✨ The two-dimensional layout control is insane. #frontend #CSS',
      timestamp: Date.now() - 7200000, likes:['u1'], comments:[]
    },
    {
      id:'p3', userId:'u4', username:'aryan_ml',  color:'av-amber',
      content:'useState vs useReducer — when do you actually switch? I\'ve been defaulting to useState for everything and I think that\'s wrong lol. Thoughts? #React #JavaScript',
      timestamp: Date.now() - 86400000, likes:['u1','u2','u3'], comments:[
        { id:'c2', userId:'u2', username:'raj_codes', color:'av-teal', text:'useReducer when state logic is complex or the next state depends on previous. Great question!', timestamp: Date.now()-80000000 }
      ]
    },
  ];
}

/* ============================================================
   UTILITIES
   ============================================================ */
const COLORS = ['av-purple', 'av-teal', 'av-coral', 'av-amber', 'av-indigo', 'av-rose', 'av-green'];
let currentUser = null;

function uid() { return 'x' + Math.random().toString(36).slice(2, 10); }

function timeAgo(ts) {
  const d = Date.now() - ts;
  if (d < 60000) return 'just now';
  if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
  if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
  return Math.floor(d / 86400000) + 'd ago';
}

function initials(name) { return name.slice(0, 2).toUpperCase(); }

function toast(msg, emoji = '✦') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${emoji}</span> ${msg}`;
  document.getElementById('toasts').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

/* ============================================================
   AUTH
   ============================================================ */
window.switchTab = function(tab) {
  document.getElementById('login-form').style.display  = tab==='login'  ? '' : 'none';
  document.getElementById('signup-form').style.display = tab==='signup' ? '' : 'none';
  document.querySelectorAll('.auth-tab').forEach((t,i) => t.classList.toggle('active', (i===0)===tab==='login'));
  document.getElementById('auth-error').textContent = '';
}

function showError(msg) { document.getElementById('auth-error').textContent = msg; }

window.login = function() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const user = DB.users.find(u => u.username === username && u.password === password);
  if (!user) return showError('Invalid username or password.');
  DB.session = user;
  loadApp(user);
}

window.signup = function() {
  const username = document.getElementById('signup-username').value.trim();
  const email    = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;

  if (!username || !email || !password) return showError('All fields are required.');
  if (password.length < 6)              return showError('Password must be at least 6 chars.');
  if (DB.users.find(u => u.username === username)) return showError('Username already taken.');

  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const user = { id: uid(), username, email, password, color };
  const users = DB.users;
  users.push(user);
  DB.users = users;
  DB.session = user;
  toast('Account created! Welcome to Nexus 🎉', '🎉');
  loadApp(user);
}

window.logout = function() {
  DB.session = null;
  currentUser = null;
  document.getElementById('app').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
}

/* ============================================================
   APP INIT
   ============================================================ */
function loadApp(user) {
  currentUser = user;
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';

  // sidebar
  document.getElementById('sidebar-avatar').textContent = initials(user.username);
  document.getElementById('sidebar-avatar').className = `user-avatar-sm ${user.color}`;
  document.getElementById('sidebar-name').textContent = user.username;
  document.getElementById('sidebar-handle').textContent = '@' + user.username;

  // compose avatar
  document.getElementById('compose-avatar').textContent = initials(user.username);
  document.getElementById('compose-avatar').className = `compose-avatar ${user.color}`;

  renderPosts();
  renderSuggested();
}

/* auto login from session */
window.addEventListener('DOMContentLoaded', () => {
  const s = DB.session;
  if (s) {
    const u = DB.users.find(x => x.id === s.id);
    if (u) { loadApp(u); return; }
  }
  document.getElementById('auth-screen').style.display = 'flex';
});

/* ============================================================
   COMPOSE
   ============================================================ */
window.updateCharCount = function() {
  const val = document.getElementById('compose-text').value;
  const cnt = document.getElementById('char-count');
  const btn = document.getElementById('post-btn');
  cnt.textContent = val.length + ' / 280';
  cnt.className = 'char-count' + (val.length > 260 ? ' warn' : '') + (val.length === 280 ? ' error' : '');
  btn.disabled = val.trim().length === 0;
}

window.createPost = function() {
  const content = document.getElementById('compose-text').value.trim();
  if (!content) return;

  const post = {
    id: uid(),
    userId: currentUser.id,
    username: currentUser.username,
    color: currentUser.color,
    content,
    timestamp: Date.now(),
    likes: [],
    comments: []
  };

  const posts = DB.posts;
  posts.unshift(post);
  DB.posts = posts;

  document.getElementById('compose-text').value = '';
  updateCharCount();
  renderPosts();
  toast('Post shared!', '🚀');
}

/* ============================================================
   RENDER POSTS
   ============================================================ */
function renderPosts() {
  const container = document.getElementById('posts-container');
  const posts = DB.posts;

  if (posts.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🌐</div><p>No posts yet. Be the first to share!</p></div>`;
    return;
  }

  container.innerHTML = posts.map(post => renderPostHTML(post)).join('');
}

function renderPostHTML(post) {
  const liked  = post.likes.includes(currentUser.id);
  const isOwner= post.userId === currentUser.id;
  const cmtCount = post.comments.length;

  return `
  <div class="post-card" id="post-${post.id}">
    <div class="post-header">
      <div class="post-avatar ${post.color}">${initials(post.username)}</div>
      <div>
        <div class="post-author">${post.username}</div>
        <div class="post-handle">@${post.username}</div>
      </div>
      <div class="post-time">${timeAgo(post.timestamp)}</div>
    </div>
    <div class="post-content">${escapeHTML(post.content)}</div>
    <div class="post-actions">
      <button class="action-btn ${liked?'liked':''}" onclick="toggleLike('${post.id}')">
        <span class="icon">${liked?'❤️':'🤍'}</span>
        <span>${post.likes.length}</span>
      </button>
      <button class="action-btn" onclick="toggleComments('${post.id}')">
        <span class="icon">💬</span>
        <span>${cmtCount}</span>
      </button>
      <button class="action-btn" onclick="sharePost('${post.id}')">
        <span class="icon">↗</span> Share
      </button>
      ${isOwner ? `<button class="delete-btn" onclick="deletePost('${post.id}')" title="Delete">🗑</button>` : ''}
    </div>
    <div class="comments-section" id="cmt-${post.id}">
      <div class="comment-input-row">
        <div class="comment-avatar ${currentUser.color}">${initials(currentUser.username)}</div>
        <input class="comment-input" id="cinput-${post.id}" placeholder="Add a comment…" onkeydown="if(event.key==='Enter') addComment('${post.id}')"/>
        <button class="comment-send" onclick="addComment('${post.id}')">→</button>
      </div>
      <div id="cmts-${post.id}">
        ${post.comments.map(c => renderCommentHTML(c)).join('')}
      </div>
    </div>
  </div>`;
}

function renderCommentHTML(c) {
  return `
  <div class="comment-item">
    <div class="comment-avatar ${c.color}">${initials(c.username)}</div>
    <div class="comment-body">
      <div class="comment-author">${c.username} <span style="color:var(--muted);font-size:0.73rem;font-weight:400">${timeAgo(c.timestamp)}</span></div>
      <div class="comment-text">${escapeHTML(c.text)}</div>
    </div>
  </div>`;
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ============================================================
   INTERACTIONS
   ============================================================ */
window.toggleLike = function(postId) {
  const posts = DB.posts;
  const post  = posts.find(p => p.id === postId);
  if (!post) return;

  const idx = post.likes.indexOf(currentUser.id);
  if (idx === -1) { post.likes.push(currentUser.id); }
  else            { post.likes.splice(idx, 1); }

  DB.posts = posts;
  const el = document.getElementById('post-' + postId);
  const wasOpen = document.getElementById('cmt-' + postId).classList.contains('open');
  el.outerHTML = renderPostHTML(post);
  if (wasOpen) document.getElementById('cmt-' + postId).classList.add('open');
}

window.toggleComments = function(postId) {
  const sec = document.getElementById('cmt-' + postId);
  sec.classList.toggle('open');
}

window.addComment = function(postId) {
  const input = document.getElementById('cinput-' + postId);
  const text  = input.value.trim();
  if (!text) return;

  const posts = DB.posts;
  const post  = posts.find(p => p.id === postId);
  if (!post) return;

  const comment = {
    id: uid(),
    userId: currentUser.id,
    username: currentUser.username,
    color: currentUser.color,
    text,
    timestamp: Date.now()
  };

  post.comments.push(comment);
  DB.posts = posts;

  input.value = '';
  document.getElementById('cmts-' + postId).insertAdjacentHTML('beforeend', renderCommentHTML(comment));
  const btn = document.querySelector(`#post-${postId} .action-btn:nth-child(2) span:last-child`);
  if (btn) btn.textContent = post.comments.length;
}

window.deletePost = function(postId) {
  const posts = DB.posts.filter(p => p.id !== postId);
  DB.posts = posts;
  const el = document.getElementById('post-' + postId);
  el.style.animation = 'none';
  el.style.opacity = '0';
  el.style.transform = 'translateX(-20px)';
  el.style.transition = 'all 0.3s ease';
  setTimeout(() => { renderPosts(); }, 300);
  toast('Post deleted.', '🗑');
}

window.sharePost = function(postId) {
  toast('Link copied to clipboard!', '🔗');
}

/* ============================================================
   SUGGESTED USERS
   ============================================================ */
function renderSuggested() {
  const others = DB.users.filter(u => u.id !== currentUser.id).slice(0, 3);
  const list   = document.getElementById('suggest-list');

  list.innerHTML = others.map(u => `
    <div class="suggest-user">
      <div class="suggest-avatar ${u.color}">${initials(u.username)}</div>
      <div class="suggest-info">
        <div class="suggest-name">${u.username}</div>
        <div class="suggest-handle">@${u.username}</div>
      </div>
      <button class="follow-btn" onclick="this.classList.toggle('following');this.textContent=this.classList.contains('following')?'Following':'Follow'">Follow</button>
    </div>
  `).join('');
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'n') {
    const textarea = document.getElementById('compose-text');
    if (textarea) textarea.focus();
  }
});
