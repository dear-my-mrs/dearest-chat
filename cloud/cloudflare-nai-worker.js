// 디어리스트 챗 — 아이폰(iOS PWA)에서 NovelAI 실시간 삽화 생성을 위한 무료 Cloudflare Worker CORS 중계기
// 사용법: Cloudflare Workers 무료 계정 -> Create Worker -> 이 코드 붙여넣고 Deploy -> 생성된 주소를 디어리스트 챗 [설정 -> NAI 삽화 -> 프록시 URL]에 입력!

const ALLOWED_HOSTS = new Set(['api.novelai.net', 'image.novelai.net']);

export default {
  async fetch(request) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const reqUrl = new URL(request.url);
    const target = reqUrl.searchParams.get('url');
    if (!target) {
      return new Response('Dearest Chat NAI Relay Ready', { status: 200, headers: corsHeaders });
    }

    let parsed;
    try {
      parsed = new URL(target);
    } catch {
      return new Response('Invalid target URL', { status: 400, headers: corsHeaders });
    }

    if (!ALLOWED_HOSTS.has(parsed.hostname)) {
      return new Response('Host not allowed', { status: 403, headers: corsHeaders });
    }

    const upstream = await fetch(parsed.toString(), {
      method: request.method,
      headers: {
        Authorization: request.headers.get('Authorization') || '',
        ...(request.headers.get('Content-Type') ? { 'Content-Type': request.headers.get('Content-Type') } : {}),
      },
      body: request.method === 'GET' ? undefined : request.body,
    });

    const respHeaders = new Headers(corsHeaders);
    const ct = upstream.headers.get('Content-Type');
    if (ct) respHeaders.set('Content-Type', ct);

    return new Response(upstream.body, {
      status: upstream.status,
      headers: respHeaders,
    });
  },
};
