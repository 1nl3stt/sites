let isLoginMode = true

function initAuth() {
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
}

function toggleAuthMode() {
  isLoginMode = !isLoginMode
  const btn = document.getElementById('authSubmitBtn')
  const title = document.getElementById('authModalTitle')
  const toggleText = document.getElementById('authToggleText')
  const toggleLink = document.getElementById('authToggleLink')

  if (btn) btn.textContent = isLoginMode ? 'Giriş Yap' : 'Kayıt Ol'
  if (title) title.textContent = isLoginMode ? 'Giriş Yap' : 'Kayıt Ol'
  if (toggleText) toggleText.textContent = isLoginMode ? 'Hesabın yok mu?' : 'Zaten hesabın var mı?'
  if (toggleLink) toggleLink.textContent = isLoginMode ? 'Kayıt Ol' : 'Giriş Yap'
}

function handleAuth(e) {
  e.preventDefault()
  const email = document.getElementById('authEmail').value.trim()
  const password = document.getElementById('authPassword').value.trim()

  if (!email || !password) {
    showToast('Tüm alanları doldurun', 'error')
    return
  }

  if (!isLoginMode && password.length < 6) {
    showToast('Şifre en az 6 karakter olmalı', 'error')
    return
  }

  let users = JSON.parse(localStorage.getItem('users') || '[]')

  if (isLoginMode) {
    const user = users.find(u => u.email === email && u.password === password)
    if (!user) {
      showToast('E-posta veya şifre hatalı', 'error')
      return
    }
    localStorage.setItem('user', JSON.stringify({
      email: user.email,
      username: user.username,
      role: user.role || 'user'
    }))
    showToast('Giriş başarılı', 'success')
    setTimeout(() => window.location.href = 'index.html', 500)
  } else {
    if (users.find(u => u.email === email)) {
      showToast('Bu e-posta zaten kayıtlı', 'error')
      return
    }
    const newUser = {
      email,
      password,
      username: email.split('@')[0],
      role: users.length === 0 ? 'admin' : 'user',
      createdAt: new Date().toISOString()
    }
    users.push(newUser)
    localStorage.setItem('users', JSON.stringify(users))
    localStorage.setItem('user', JSON.stringify({
      email: newUser.email,
      username: newUser.username,
      role: newUser.role
    }))
    showToast('Kayıt başarılı', 'success')
    setTimeout(() => window.location.href = 'index.html', 500)
  }
}

function discordLogin() {
  const clientId = 'YOUR_DISCORD_CLIENT_ID'
  const redirectUri = window.location.origin + '/login.html'
  window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=identify%20email`
}

function googleLogin() {
  const clientId = 'YOUR_GOOGLE_CLIENT_ID'
  const redirectUri = window.location.origin + '/login.html'
  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=email%20profile`
}

function handleOAuthRedirect() {
  const hash = window.location.hash
  if (hash) {
    const params = new URLSearchParams(hash.substring(1))
    const token = params.get('access_token')
    if (token) {
      localStorage.setItem('oauth_token', token)
      fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(r => r.json())
      .then(data => {
        if (data.email) {
          let users = JSON.parse(localStorage.getItem('users') || '[]')
          let user = users.find(u => u.email === data.email)
          if (!user) {
            user = {
              email: data.email,
              username: data.username || data.email.split('@')[0],
              password: '',
              role: users.length === 0 ? 'admin' : 'user',
              createdAt: new Date().toISOString()
            }
            users.push(user)
            localStorage.setItem('users', JSON.stringify(users))
          }
          localStorage.setItem('user', JSON.stringify({
            email: user.email,
            username: user.username,
            role: user.role
          }))
          window.location.href = 'index.html'
        }
      })
      .catch(() => {})
    }
  }
}

function closeAuthModal() {
  const modal = document.getElementById('authModal')
  if (modal) modal.classList.remove('active')
}

function showToast(msg, type) {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

document.addEventListener('DOMContentLoaded', () => {
  initAuth()
  handleOAuthRedirect()
})
