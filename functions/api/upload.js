export async function onRequestPost(context) {
  const { request, env } = context
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!file) {
      return new Response(JSON.stringify({ error: 'Dosya gerekli' }), { status: 400, headers })
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return new Response(JSON.stringify({ error: 'Sadece JPEG, PNG, GIF ve WebP dosyalarına izin verilir' }), { status: 400, headers })
    }

    if (file.size > 5 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Dosya boyutu 5MB\'dan küçük olmalı' }), { status: 400, headers })
    }

    const buffer = await file.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))
    const dataUri = `data:${file.type};base64,${base64}`

    if (env && env.APPS_KV) {
      const id = 'upload-' + Date.now()
      await env.APPS_KV.put(`upload:${id}`, dataUri)
      return new Response(JSON.stringify({ success: true, url: dataUri, id }), { headers })
    }

    return new Response(JSON.stringify({ success: true, url: dataUri }), { headers })
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Yükleme başarısız: ' + e.message }), { status: 500, headers })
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
