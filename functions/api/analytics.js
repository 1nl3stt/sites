async function getViews(env) {
  if (env && env.APPS_KV) {
    return parseInt(await env.APPS_KV.get('views')) || 0
  }
  return 0
}

async function setViews(env, views) {
  if (env && env.APPS_KV) {
    await env.APPS_KV.put('views', String(views))
  }
}

export async function onRequestGet(context) {
  const { env } = context
  const views = await getViews(env)
  return new Response(JSON.stringify({ views }), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestPost(context) {
  const { env } = context
  let views = await getViews(env)
  views++
  await setViews(env, views)
  return new Response(JSON.stringify({ views }), {
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
  })
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  })
}
