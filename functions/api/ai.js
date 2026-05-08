const AI_PROVIDERS = {
  google: {
    name: 'Google AI Studio',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
    headers: (key) => ({ 'Content-Type': 'application/json', 'x-goog-api-key': key }),
    buildBody: (prompt) => ({ contents: [{ parts: [{ text: prompt }] }] }),
    parseResponse: (data) => data.candidates?.[0]?.content?.parts?.[0]?.text || 'Yanıt alınamadı'
  },
  openai: {
    name: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    headers: (key) => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` }),
    buildBody: (prompt) => ({ model: 'gpt-3.5-turbo', messages: [{ role: 'user', content: prompt }] }),
    parseResponse: (data) => data.choices?.[0]?.message?.content || 'Yanıt alınamadı'
  },
  anthropic: {
    name: 'Anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    headers: (key) => ({ 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }),
    buildBody: (prompt) => ({ model: 'claude-3-haiku-20240307', max_tokens: 1024, messages: [{ role: 'user', content: prompt }] }),
    parseResponse: (data) => data.content?.[0]?.text || 'Yanıt alınamadı'
  }
}

async function getAISettings(env) {
  if (env && env.APPS_KV) {
    return (await env.APPS_KV.get('aiSettings', 'json')) || { provider: 'google', apiKey: '' }
  }
  return { provider: 'google', apiKey: '' }
}

export async function onRequestPost(context) {
  const { request, env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const body = await request.json()
    const { prompt, provider, apiKey } = body

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Prompt gerekli' }), { status: 400, headers })
    }

    const settings = await getAISettings(env)
    const activeProvider = provider || settings.provider || 'google'
    const activeKey = apiKey || settings.apiKey

    if (!activeKey) {
      return new Response(JSON.stringify({ error: 'API anahtarı yapılandırılmamış. Lütfen ayarlardan API anahtarınızı girin.' }), { status: 400, headers })
    }

    const providerConfig = AI_PROVIDERS[activeProvider]
    if (!providerConfig) {
      return new Response(JSON.stringify({ error: 'Geçersiz AI sağlayıcısı' }), { status: 400, headers })
    }

    const response = await fetch(providerConfig.endpoint + (activeProvider === 'google' ? `?key=${activeKey}` : ''), {
      method: 'POST',
      headers: providerConfig.headers(activeKey),
      body: JSON.stringify(providerConfig.buildBody(prompt))
    })

    if (!response.ok) {
      const errText = await response.text()
      return new Response(JSON.stringify({ error: `API hatası: ${response.status} - ${errText}` }), { status: response.status, headers })
    }

    const data = await response.json()
    const result = providerConfig.parseResponse(data)

    return new Response(JSON.stringify({ success: true, result }), { headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'AI isteği başarısız: ' + e.message }), { status: 500, headers })
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  })
}
