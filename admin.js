let editingAppId = null

function initAdmin() {
  const saved = localStorage.getItem('theme') || 'dark'
  document.documentElement.setAttribute('data-theme', saved)
  const btn = document.getElementById('themeToggle')
  if (btn) {
    btn.textContent = saved === 'dark' ? '🌙' : '☀️'
    btn.addEventListener('click', function() {
      const cur = document.documentElement.getAttribute('data-theme')
      const next = cur === 'dark' ? 'light' : 'dark'
      document.documentElement.setAttribute('data-theme', next)
      localStorage.setItem('theme', next)
      btn.textContent = next === 'dark' ? '🌙' : '☀️'
    })
  }

  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const link = document.getElementById('authLink')
  if (link) {
    if (user) {
      link.textContent = user.username || user.email
      link.href = '#'
      link.onclick = function(e) {
        e.preventDefault()
        if (confirm('Çıkış yapmak istediğinize emin misiniz?')) {
          localStorage.removeItem('user')
          window.location.reload()
        }
      }
    }
  }

  if (!user || user.role !== 'admin') {
    document.querySelector('.admin-main').innerHTML = `
      <div class="container">
        <div class="empty-state">
          <h3>Yetkiniz Yok</h3>
          <p>Admin paneline erişmek için admin yetkilerine sahip olmalısınız.</p>
          <a href="login.html" style="display:inline-block;margin-top:12px;padding:10px 20px;background:var(--accent);color:white;border-radius:8px;text-decoration:none">Giriş Yap</a>
        </div>
      </div>
    `
    return
  }

  loadAdminData()
}

function showAdminPage(page) {
  document.querySelectorAll('.admin-page').forEach(p => p.style.display = 'none')
  const el = document.getElementById('page-' + page)
  if (el) el.style.display = 'block'

  document.querySelectorAll('.admin-sidebar a').forEach(a => a.classList.remove('active'))
  const activeLink = Array.from(document.querySelectorAll('.admin-sidebar a')).find(a => a.textContent.includes(page === 'dashboard' ? 'Dashboard' : ''))
  if (page === 'dashboard') {
    document.querySelector('.admin-sidebar a:first-child').classList.add('active')
  } else {
    const links = document.querySelectorAll('.admin-sidebar a')
    for (const a of links) {
      if (a.textContent.toLowerCase().includes(page)) {
        a.classList.add('active')
        break
      }
    }
  }

  if (page === 'apps') renderAppsTable()
  if (page === 'users') renderUsersTable()
  if (page === 'comments') renderCommentsTable()
  if (page === 'chat') renderChatTable()
  if (page === 'dashboard') loadDashboardStats()
  if (page === 'settings') loadSettings()
}

function loadAdminData() {
  loadDashboardStats()
  renderAppsTable()
  renderUsersTable()
  renderCommentsTable()
  renderChatTable()
  loadSettings()
}

function loadDashboardStats() {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const users = JSON.parse(localStorage.getItem('users') || '[]')
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')

  let totalComments = 0
  Object.values(comments).forEach(c => totalComments += c.length)

  const views = JSON.parse(localStorage.getItem('views') || '0')

  document.getElementById('statApps').textContent = apps.length
  document.getElementById('statUsers').textContent = users.length
  document.getElementById('statComments').textContent = totalComments
  document.getElementById('statViews').textContent = views
}

function renderAppsTable() {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const tbody = document.getElementById('appsTableBody')
  tbody.innerHTML = apps.map(a => `
    <tr>
      <td>${a.id}</td>
      <td>${a.title}</td>
      <td>${a.category || '-'}</td>
      <td class="actions">
        <button class="edit-btn" onclick="editApp('${a.id}')">Düzenle</button>
        <button class="delete-btn" onclick="deleteApp('${a.id}')">Sil</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--text2)">Henüz uygulama yok</td></tr>'
}

function showAddAppForm() {
  editingAppId = null
  document.getElementById('appFormTitle').textContent = 'Yeni Uygulama'
  document.getElementById('appId').value = ''
  document.getElementById('appTitle').value = ''
  document.getElementById('appImage').value = ''
  document.getElementById('appUrl').value = ''
  document.getElementById('appCategory').value = ''
  document.getElementById('appDescription').value = ''
  document.getElementById('appFeatured').checked = false
  document.getElementById('appForm').style.display = 'block'
}

function editApp(id) {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const app = apps.find(a => a.id === id)
  if (!app) return

  editingAppId = id
  document.getElementById('appFormTitle').textContent = 'Uygulamayı Düzenle'
  document.getElementById('appId').value = app.id
  document.getElementById('appTitle').value = app.title
  document.getElementById('appImage').value = app.image
  document.getElementById('appUrl').value = app.url
  document.getElementById('appCategory').value = app.category || ''
  document.getElementById('appDescription').value = app.description
  document.getElementById('appFeatured').checked = app.featured || false
  document.getElementById('appForm').style.display = 'block'
}

function saveApp() {
  const id = document.getElementById('appId').value.trim() || 'app-' + Date.now()
  const title = document.getElementById('appTitle').value.trim()
  const image = document.getElementById('appImage').value.trim()
  const url = document.getElementById('appUrl').value.trim()
  const category = document.getElementById('appCategory').value
  const description = document.getElementById('appDescription').value.trim()
  const featured = document.getElementById('appFeatured').checked

  if (!title || !url) {
    showToast('Başlık ve link zorunludur', 'error')
    return
  }

  let apps = JSON.parse(localStorage.getItem('apps') || '[]')

  if (editingAppId) {
    const idx = apps.findIndex(a => a.id === editingAppId)
    if (idx > -1) {
      apps[idx] = { ...apps[idx], id, title, image, url, category, description, featured }
    }
    showToast('Uygulama güncellendi', 'success')
  } else {
    apps.push({ id, title, image, url, category, description, featured, createdAt: new Date().toISOString() })
    showToast('Uygulama eklendi', 'success')
  }

  localStorage.setItem('apps', JSON.stringify(apps))
  document.getElementById('appForm').style.display = 'none'
  renderAppsTable()
}

function cancelAppForm() {
  document.getElementById('appForm').style.display = 'none'
  editingAppId = null
}

function deleteApp(id) {
  if (!confirm('Bu uygulamayı silmek istediğinize emin misiniz?')) return
  let apps = JSON.parse(localStorage.getItem('apps') || '[]')
  apps = apps.filter(a => a.id !== id)
  localStorage.setItem('apps', JSON.stringify(apps))
  renderAppsTable()
  showToast('Uygulama silindi', 'success')
}

function renderUsersTable() {
  const users = JSON.parse(localStorage.getItem('users') || '[]')
  const tbody = document.getElementById('usersTableBody')
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.email}</td>
      <td>${u.username || '-'}</td>
      <td>${u.role || 'user'}</td>
      <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString('tr-TR') : '-'}</td>
      <td class="actions">
        ${u.role !== 'admin' ? `<button class="delete-btn" onclick="deleteUser('${u.email}')">Sil</button>` : '<span style="color:var(--text2);font-size:12px">Admin</span>'}
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text2)">Henüz kullanıcı yok</td></tr>'
}

function deleteUser(email) {
  if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return
  let users = JSON.parse(localStorage.getItem('users') || '[]')
  users = users.filter(u => u.email !== email)
  localStorage.setItem('users', JSON.stringify(users))
  renderUsersTable()
  showToast('Kullanıcı silindi', 'success')
}

function renderCommentsTable() {
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')
  const tbody = document.getElementById('commentsTableBody')
  let html = ''
  Object.entries(comments).forEach(([appId, cmts]) => {
    cmts.forEach((c, i) => {
      html += `
        <tr>
          <td>${c.author}</td>
          <td>${appId}</td>
          <td>${c.text}</td>
          <td>${c.date ? new Date(c.date).toLocaleDateString('tr-TR') : '-'}</td>
          <td class="actions">
            <button class="delete-btn" onclick="deleteComment('${appId}', ${i})">Sil</button>
          </td>
        </tr>
      `
    })
  })
  tbody.innerHTML = html || '<tr><td colspan="5" style="text-align:center;color:var(--text2)">Henüz yorum yok</td></tr>'
}

function deleteComment(appId, idx) {
  if (!confirm('Bu yorumu silmek istediğinize emin misiniz?')) return
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')
  if (comments[appId]) {
    comments[appId].splice(idx, 1)
    if (comments[appId].length === 0) delete comments[appId]
    localStorage.setItem('comments', JSON.stringify(comments))
    renderCommentsTable()
    showToast('Yorum silindi', 'success')
  }
}

function renderChatTable() {
  const chat = JSON.parse(localStorage.getItem('chatHistory') || '[]')
  const tbody = document.getElementById('chatTableBody')
  tbody.innerHTML = chat.map((m, i) => `
    <tr>
      <td>${m.author}</td>
      <td>${m.text}</td>
      <td>${m.date ? new Date(m.date).toLocaleDateString('tr-TR') : '-'}</td>
      <td class="actions">
        <button class="delete-btn" onclick="deleteChatMessage(${i})">Sil</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--text2)">Henüz mesaj yok</td></tr>'
}

function deleteChatMessage(idx) {
  if (!confirm('Bu mesajı silmek istediğinize emin misiniz?')) return
  let chat = JSON.parse(localStorage.getItem('chatHistory') || '[]')
  chat.splice(idx, 1)
  localStorage.setItem('chatHistory', JSON.stringify(chat))
  renderChatTable()
  showToast('Mesaj silindi', 'success')
}

function loadSettings() {
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  document.getElementById('siteTitle').value = settings.siteTitle || ''
  document.getElementById('aiProvider').value = settings.aiProvider || 'google'
  document.getElementById('aiApiKey').value = settings.aiApiKey || ''
}

function updateAdminPassword() {
  const pwd = document.getElementById('adminPassword').value.trim()
  if (!pwd || pwd.length < 6) {
    showToast('Şifre en az 6 karakter olmalı', 'error')
    return
  }
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.adminPassword = pwd
  localStorage.setItem('settings', JSON.stringify(settings))
  document.getElementById('adminPassword').value = ''
  showToast('Admin şifresi güncellendi', 'success')
}

function updateSiteTitle() {
  const title = document.getElementById('siteTitle').value.trim()
  if (!title) {
    showToast('Başlık girin', 'error')
    return
  }
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.siteTitle = title
  localStorage.setItem('settings', JSON.stringify(settings))
  document.querySelector('.logo').innerHTML = title
  showToast('Site başlığı güncellendi', 'success')
}

function saveAISettings() {
  const provider = document.getElementById('aiProvider').value
  const apiKey = document.getElementById('aiApiKey').value.trim()
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.aiProvider = provider
  settings.aiApiKey = apiKey
  localStorage.setItem('settings', JSON.stringify(settings))
  showToast('API ayarları kaydedildi', 'success')
}

function showToast(msg, type) {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

document.addEventListener('DOMContentLoaded', initAdmin)
