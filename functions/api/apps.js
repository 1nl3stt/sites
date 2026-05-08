const DEFAULT_APPS = [
  { id: 'ai-chatbot', title: 'AI Chatbot', image: 'https://picsum.photos/seed/chatbot/500/300', url: 'https://example.com', description: 'Google AI Studio ile yapılmış chatbot', category: 'chat', featured: true, createdAt: '2026-01-01T00:00:00Z' },
  { id: 'image-generator', title: 'Image Generator', image: 'https://picsum.photos/seed/imagegen/500/300', url: 'https://example.com', description: 'Yapay zeka ile görsel oluşturma aracı', category: 'image', featured: true, createdAt: '2026-01-15T00:00:00Z' },
  { id: 'text-summarizer', title: 'Text Summarizer', image: 'https://picsum.photos/seed/summarizer/500/300', url: 'https://example.com', description: 'Uzun metinleri özetleyen AI aracı', category: 'text', featured: false, createdAt: '2026-02-01T00:00:00Z' },
  { id: 'code-assistant', title: 'Code Assistant', image: 'https://picsum.photos/seed/code/500/300', url: 'https://example.com', description: 'AI destekli kod yazma asistanı', category: 'code', featured: false, createdAt: '2026-02-10T00:00:00Z' },
  { id: 'music-composer', title: 'Music Composer', image: 'https://picsum.photos/seed/music/500/300', url: 'https://example.com', description: 'Yapay zeka ile müzik besteleme', category: 'music', featured: false, createdAt: '2026-03-01T00:00:00Z' },
  { id: 'video-editor', title: 'Video Editor AI', image: 'https://picsum.photos/seed/video/500/300', url: 'https://example.com', description: 'AI destekli video düzenleme aracı', category: 'video', featured: false, createdAt: '2026-03-15T00:00:00Z' }
]

async function getApps(env) {
  if (env && env.APPS_KV) {
    const data = await env.APPS_KV.get('apps', 'json')
    return data || DEFAULT_APPS
  }
  return DEFAULT_APPS
}

async function setApps(env, apps) {
  if (env && env.APPS_KV) {
    await env.APPS_KV.put('apps', JSON.stringify(apps))
  }
}

export async function onRequestGet(context) {
  const { env } = context
  const apps = await getApps(env)
  return new Response(JSON.stringify(apps), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestPost(context) {
  const { request, env } = context
  const apps = await getApps(env)

  try {
    const body = await request.json()

    if (Array.isArray(body)) {
      await setApps(env, body)
      return new Response(JSON.stringify({ success: true, apps: body }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      })
    }

    const newApp = {
      id: body.id || 'app-' + Date.now(),
      title: body.title,
      image: body.image || '',
      url: body.url,
      description: body.description || '',
      category: body.category || '',
      featured: body.featured || false,
      createdAt: body.createdAt || new Date().toISOString()
    }

    if (!newApp.title || !newApp.url) {
      return new Response(JSON.stringify({ error: 'Başlık ve link zorunludur' }), {
        status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      })
    }

    apps.push(newApp)
    await setApps(env, apps)

    return new Response(JSON.stringify({ success: true, app: newApp }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Geçersiz JSON' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }
}

export async function onRequestPut(context) {
  const { request, env } = context
  const apps = await getApps(env)

  try {
    const body = await request.json()
    const idx = apps.findIndex(a => a.id === body.id)

    if (idx === -1) {
      return new Response(JSON.stringify({ error: 'Uygulama bulunamadı' }), {
        status: 404, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      })
    }

    apps[idx] = { ...apps[idx], ...body }
    await setApps(env, apps)

    return new Response(JSON.stringify({ success: true, app: apps[idx] }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Geçersiz JSON' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const id = url.searchParams.get('id')

  if (!id) {
    return new Response(JSON.stringify({ error: 'ID gerekli' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  let apps = await getApps(env)
  const idx = apps.findIndex(a => a.id === id)

  if (idx === -1) {
    return new Response(JSON.stringify({ error: 'Uygulama bulunamadı' }), {
      status: 404, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  apps.splice(idx, 1)
  await setApps(env, apps)

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  })
}
