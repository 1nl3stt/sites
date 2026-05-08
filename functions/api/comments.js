async function getComments(env) {
  if (env && env.APPS_KV) {
    return (await env.APPS_KV.get('comments', 'json')) || {}
  }
  return {}
}

async function setComments(env, comments) {
  if (env && env.APPS_KV) {
    await env.APPS_KV.put('comments', JSON.stringify(comments))
  }
}

export async function onRequestGet(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const appId = url.searchParams.get('appId')

  const comments = await getComments(env)

  if (appId) {
    return new Response(JSON.stringify(comments[appId] || []), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  return new Response(JSON.stringify(comments), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestPost(context) {
  const { request, env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const body = await request.json()
    const { appId, author, text } = body

    if (!appId || !text) {
      return new Response(JSON.stringify({ error: 'appId ve text gerekli' }), { status: 400, headers })
    }

    const comments = await getComments(env)
    if (!comments[appId]) comments[appId] = []
    comments[appId].push({ author: author || 'Misafir', text, date: new Date().toISOString() })
    await setComments(env, comments)

    return new Response(JSON.stringify({ success: true }), { headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Geçersiz istek' }), { status: 400, headers })
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const appId = url.searchParams.get('appId')
  const idx = parseInt(url.searchParams.get('index'))

  if (appId === null || isNaN(idx)) {
    return new Response(JSON.stringify({ error: 'appId ve index gerekli' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  const comments = await getComments(env)
  if (comments[appId] && comments[appId][idx]) {
    comments[appId].splice(idx, 1)
    if (comments[appId].length === 0) delete comments[appId]
    await setComments(env, comments)
  }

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
