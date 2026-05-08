async function getMessages(env) {
  if (env && env.APPS_KV) {
    return (await env.APPS_KV.get('chatMessages', 'json')) || []
  }
  return []
}

async function setMessages(env, messages) {
  if (env && env.APPS_KV) {
    await env.APPS_KV.put('chatMessages', JSON.stringify(messages))
  }
}

export async function onRequestGet(context) {
  const { env } = context
  const messages = await getMessages(env)
  return new Response(JSON.stringify(messages), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestPost(context) {
  const { request, env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const body = await request.json()
    const { author, text } = body

    if (!text) {
      return new Response(JSON.stringify({ error: 'Mesaj gerekli' }), { status: 400, headers })
    }

    const messages = await getMessages(env)
    messages.push({ author: author || 'Misafir', text, date: new Date().toISOString() })

    if (messages.length > 200) {
      messages.splice(0, messages.length - 200)
    }

    await setMessages(env, messages)

    return new Response(JSON.stringify({ success: true }), { headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Geçersiz istek' }), { status: 400, headers })
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const idx = parseInt(url.searchParams.get('index'))

  if (isNaN(idx)) {
    return new Response(JSON.stringify({ error: 'index gerekli' }), {
      status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    })
  }

  const messages = await getMessages(env)
  if (messages[idx]) {
    messages.splice(idx, 1)
    await setMessages(env, messages)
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
