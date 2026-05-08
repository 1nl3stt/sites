async function getUsers(env) {
  if (env && env.APPS_KV) {
    return (await env.APPS_KV.get('users', 'json')) || []
  }
  return []
}

async function setUsers(env, users) {
  if (env && env.APPS_KV) {
    await env.APPS_KV.put('users', JSON.stringify(users))
  }
}

export async function onRequestPost(context) {
  const { request, env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const body = await request.json()
    const { action, email, password, username } = body

    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'E-posta ve şifre gerekli' }), { status: 400, headers })
    }

    const users = await getUsers(env)

    if (action === 'register') {
      if (password.length < 6) {
        return new Response(JSON.stringify({ error: 'Şifre en az 6 karakter' }), { status: 400, headers })
      }
      if (users.find(u => u.email === email)) {
        return new Response(JSON.stringify({ error: 'Bu e-posta zaten kayıtlı' }), { status: 400, headers })
      }

      const newUser = {
        email,
        password,
        username: username || email.split('@')[0],
        role: users.length === 0 ? 'admin' : 'user',
        createdAt: new Date().toISOString()
      }
      users.push(newUser)
      await setUsers(env, users)

      return new Response(JSON.stringify({
        success: true,
        user: { email: newUser.email, username: newUser.username, role: newUser.role }
      }), { headers })
    }

    if (action === 'login') {
      const user = users.find(u => u.email === email && u.password === password)
      if (!user) {
        return new Response(JSON.stringify({ error: 'E-posta veya şifre hatalı' }), { status: 401, headers })
      }
      return new Response(JSON.stringify({
        success: true,
        user: { email: user.email, username: user.username, role: user.role }
      }), { headers })
    }

    return new Response(JSON.stringify({ error: 'Geçersiz action' }), { status: 400, headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Geçersiz istek' }), { status: 400, headers })
  }
}

export async function onRequestGet(context) {
  const { env } = context
  const users = await getUsers(env)
  return new Response(JSON.stringify(users.map(u => ({
    email: u.email, username: u.username, role: u.role, createdAt: u.createdAt
  }))), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestDelete(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const email = url.searchParams.get('email')

  if (!email) {
    return new Response(JSON.stringify({ error: 'E-posta gerekli' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  let users = await getUsers(env)
  users = users.filter(u => u.email !== email)
  await setUsers(env, users)

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  })
}
