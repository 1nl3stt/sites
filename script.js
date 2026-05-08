let apps = []
let currentAppId = null
let currentCategory = 'all'
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]')
let comments = JSON.parse(localStorage.getItem('comments') || '{}')

const API_BASE = '/api'

async function loadApps() {
  try {
    const res = await fetch('apps.json')
    apps = await res.json()
  } catch {
    apps = JSON.parse(localStorage.getItem('apps') || '[]')
  }
  render()
}

function getCategories() {
  const cats = ['all', ...new Set(apps.map(a => a.category))]
  return cats
}

function render() {
  const container = document.getElementById('apps')
  const empty = document.getElementById('emptyState')
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase()
  const sortBy = document.getElementById('sortSelect')?.value || 'newest'

  let filtered = apps.filter(a => {
    const matchCat = currentCategory === 'all' || a.category === currentCategory
    const matchSearch = a.title.toLowerCase().includes(searchTerm) ||
      a.description.toLowerCase().includes(searchTerm)
    return matchCat && matchSearch
  })

  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'newest': return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      case 'oldest': return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      case 'az': return a.title.localeCompare(b.title)
      case 'za': return b.title.localeCompare(a.title)
      default: return 0
    }
  })

  if (filtered.length === 0) {
    container.innerHTML = ''
    empty.style.display = 'block'
    return
  }
  empty.style.display = 'none'

  container.innerHTML = filtered.map(a => {
    const isFav = favorites.includes(a.id)
    const cats = a.category ? `<span class="category-tag">${a.category}</span>` : ''
    return `
      <div class="card">
        <button class="fav-btn ${isFav ? 'favorited' : ''}" onclick="toggleFavorite('${a.id}')">
          ${isFav ? '♥' : '♡'}
        </button>
        <img src="${a.image}" alt="${a.title}" loading="lazy" onerror="this.src='https://picsum.photos/500/300'">
        <div class="card-content">
          ${cats}
          <h2>${a.title}</h2>
          <p>${a.description}</p>
          <div class="card-actions">
            <a href="${a.url}" target="_blank">Aç</a>
            <button class="comment-btn" onclick="openComments('${a.id}')">💬 Yorumlar</button>
          </div>
        </div>
      </div>
    `
  }).join('')
}

function renderCategories() {
  const cats = getCategories()
  const container = document.getElementById('categories')
  const labels = { all: 'Tümü', chat: 'Sohbet', image: 'Görsel', text: 'Metin', code: 'Kod', music: 'Müzik', video: 'Video', other: 'Diğer' }

  container.innerHTML = cats.map(c =>
    `<button class="category-btn ${c === currentCategory ? 'active' : ''}" onclick="filterCategory('${c}')">
      ${labels[c] || c}
    </button>`
  ).join('')
}

function filterCategory(cat) {
  currentCategory = cat
  renderCategories()
  render()
}

function toggleFavorite(id) {
  const idx = favorites.indexOf(id)
  if (idx > -1) favorites.splice(idx, 1)
  else favorites.push(id)
  localStorage.setItem('favorites', JSON.stringify(favorites))
  render()
}

function openComments(appId) {
  currentAppId = appId
  const app = apps.find(a => a.id === appId)
  document.getElementById('commentModalTitle').textContent = `Yorumlar - ${app ? app.title : ''}`
  renderComments()
  document.getElementById('commentModal').classList.add('active')
}

function closeCommentModal() {
  document.getElementById('commentModal').classList.remove('active')
}

function renderComments() {
  const list = document.getElementById('commentList')
  const appComments = comments[currentAppId] || []
  if (appComments.length === 0) {
    list.innerHTML = '<p style="color:var(--text2);font-size:14px">Henüz yorum yok.</p>'
    return
  }
  list.innerHTML = appComments.map(c => `
    <div class="comment">
      <div class="comment-author">${c.author}</div>
      <div class="comment-text">${c.text}</div>
      <div class="comment-date">${new Date(c.date).toLocaleDateString('tr-TR')}</div>
    </div>
  `).join('')
}

function submitComment() {
  const input = document.getElementById('commentInput')
  const text = input.value.trim()
  if (!text || !currentAppId) return

  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const author = user ? user.username || user.email : 'Misafir'

  if (!comments[currentAppId]) comments[currentAppId] = []
  comments[currentAppId].push({ author, text, date: new Date().toISOString() })
  localStorage.setItem('comments', JSON.stringify(comments))
  input.value = ''
  renderComments()
  showToast('Yorum eklendi', 'success')
}

function showToast(msg, type = 'info') {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

function toggleChat() {
  document.getElementById('chatBox').classList.toggle('open')
}

function sendChat() {
  const input = document.getElementById('chatInput')
  const text = input.value.trim()
  if (!text) return

  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const author = user ? user.username || user.email : 'Misafir'

  const msgs = document.getElementById('chatMessages')
  const div = document.createElement('div')
  div.className = 'msg self'
  div.innerHTML = `<div class="msg-author">${author}</div>${text}`
  msgs.appendChild(div)
  msgs.scrollTop = msgs.scrollHeight

  let chatHistory = JSON.parse(localStorage.getItem('chatHistory') || '[]')
  chatHistory.push({ author, text, date: new Date().toISOString() })
  if (chatHistory.length > 100) chatHistory = chatHistory.slice(-100)
  localStorage.setItem('chatHistory', JSON.stringify(chatHistory))
  input.value = ''
}

function loadChat() {
  const msgs = document.getElementById('chatMessages')
  const chatHistory = JSON.parse(localStorage.getItem('chatHistory') || '[]')
  msgs.innerHTML = chatHistory.map(m => `
    <div class="msg ${m.author === (JSON.parse(localStorage.getItem('user') || '{}').username || '') ? 'self' : 'other'}">
      <div class="msg-author">${m.author}</div>
      ${m.text}
    </div>
  `).join('')
  msgs.scrollTop = msgs.scrollHeight
}

function initTheme() {
  const saved = localStorage.getItem('theme') || 'dark'
  document.documentElement.setAttribute('data-theme', saved)
  const btn = document.getElementById('themeToggle')
  if (btn) btn.textContent = saved === 'dark' ? '🌙' : '☀️'
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme')
  const next = current === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  localStorage.setItem('theme', next)
  const btn = document.getElementById('themeToggle')
  if (btn) btn.textContent = next === 'dark' ? '🌙' : '☀️'
}

function updateAuthUI() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const link = document.getElementById('authLink')
  if (link) {
    if (user) {
      link.textContent = `👤 ${user.username || user.email}`
      link.href = '#'
      link.onclick = (e) => {
        e.preventDefault()
        if (confirm('Çıkış yapmak istediğinize emin misiniz?')) {
          localStorage.removeItem('user')
          updateAuthUI()
          showToast('Çıkış yapıldı', 'info')
        }
      }
    } else {
      link.textContent = 'Giriş Yap'
      link.href = 'login.html'
      link.onclick = null
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme()
  updateAuthUI()

  const themeBtn = document.getElementById('themeToggle')
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme)

  const searchInput = document.getElementById('searchInput')
  if (searchInput) searchInput.addEventListener('input', render)

  const sortSelect = document.getElementById('sortSelect')
  if (sortSelect) sortSelect.addEventListener('change', render)

  loadApps()
  loadChat()

  setInterval(loadChat, 5000)
})
