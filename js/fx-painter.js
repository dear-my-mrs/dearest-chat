/* 디어리스트 챗 — 크랙 페인터(NAI V4.5/V5 · V5 배터리 보호) + 앰비언트 웨더 FX + 챗 플러스(캡처·EPUB/로그) + 크랙 라이브러리 연동 */
(function (global) {
  'use strict';

  const R = global.DearestRenderer;
  const L = global.DearestLlm;

  // ==================== 1. 순수 JS ZIP 해제 / 생성 유틸 (NAI 응답 & EPUB 생성 겸용) ====================
  async function inflateRaw(u8) {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    w.write(u8);
    w.close();
    const chunks = [];
    const r = ds.readable.getReader();
    let total = 0;
    for (;;) {
      const { value, done } = await r.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.byteLength;
    }
    return out;
  }

  async function extractFirstImageFromZip(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    // 이미 PNG/WebP 단일 바이너리인 경우 그대로 반환
    if (u8.length > 8 && dv.getUint32(0) === 0x89504e47) {
      return new Blob([u8], { type: 'image/png' });
    }
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error('NovelAI 응답 압축 형식을 해석하지 못했어요.');
    const cdPos = dv.getUint32(eocd + 16, true);
    if (dv.getUint32(cdPos, true) !== 0x02014b50) throw new Error('ZIP 중앙 디렉터리를 찾지 못했어요.');
    const method = dv.getUint16(cdPos + 10, true);
    const compSize = dv.getUint32(cdPos + 20, true);
    const localOff = dv.getUint32(cdPos + 42, true);
    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const slice = u8.subarray(start, start + compSize);
    const raw = method === 0 ? slice : await inflateRaw(slice);
    return new Blob([raw], { type: 'image/png' });
  }

  // CRC32 & 무압축(STORE) 표준 ZIP 빌더 (아이폰 도서 앱 호환 EPUB 생성용)
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeStoreZipBlob(entries, mime = 'application/zip') {
    const enc = new TextEncoder();
    const localParts = [];
    const cdParts = [];
    let offset = 0;

    for (const ent of entries) {
      const nameBytes = enc.encode(ent.name);
      const dataBytes = typeof ent.data === 'string' ? enc.encode(ent.data) : ent.data;
      const crc = crc32(dataBytes);
      const size = dataBytes.byteLength;

      const lh = new Uint8Array(30 + nameBytes.length);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(8, 0, true); // STORE
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, size, true);
      ldv.setUint32(22, size, true);
      ldv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      const cd = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(cd.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, size, true);
      cdv.setUint32(24, size, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      cdParts.push(cd);

      offset += lh.byteLength + size;
    }

    let cdSize = 0;
    for (const c of cdParts) cdSize += c.byteLength;
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, cdSize, true);
    edv.setUint32(16, offset, true);

    return new Blob([...localParts, ...cdParts, eocd], { type: mime });
  }

  // ==================== 2. 크랙 페인터 (NovelAI V4.5 / V5 + V5 무료 배터리 보호 절대 규칙) ====================
  async function naiFetchRaw(pathUrl, { method = 'GET', headers = {}, body = null, proxyUrl = '' }) {
    // 1) 윈도우 PC 보조 유저스크립트 브릿지(GM_xmlhttpRequest)가 있으면 프록시 없이 즉시 CORS 우회!
    if (global.__DEAREST_WEB_BRIDGE__?.gmFetchBuffer) {
      return global.__DEAREST_WEB_BRIDGE__.gmFetchBuffer(pathUrl, { method, headers, body });
    }
    // 2) iOS / 모바일 웹앱 등에서는 설정된 CORS 프록시 Worker 경유 (없으면 직접 호출 시도)
    const cleanProxy = String(proxyUrl || '').trim().replace(/\/+$/, '');
    const targetUrl = cleanProxy ? `${cleanProxy}?url=${encodeURIComponent(pathUrl)}` : pathUrl;
    const res = await fetch(targetUrl, { method, headers, body });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`NovelAI 요청 오류 (HTTP ${res.status}): ${txt.slice(0, 140)}`);
    }
    return res.arrayBuffer();
  }

  async function checkNaiStatus(naiKey, proxyUrl = '') {
    if (!naiKey) throw new Error('NovelAI API 토큰(pst-...)을 먼저 설정해 주세요.');
    const buf = await naiFetchRaw('https://api.novelai.net/user/data', {
      method: 'GET',
      headers: { Authorization: `Bearer ${naiKey}` },
      proxyUrl,
    });
    const data = JSON.parse(new TextDecoder('utf-8').decode(buf));
    const sub = data?.subscription || {};
    const tier = sub.tier ?? 0;
    const tierName = ['Paper', 'Tablet', 'Scroll', 'Opus'][tier] || `Tier ${tier}`;
    const steps = sub.trainingStepsLeft || {};
    const anlas = Number(steps.fixedTrainingStepsLeft || 0) + Number(steps.purchasedTrainingSteps || 0);
    // V5 배터리 필드 확인 (v5.freeHigh 등 서버 응답 구조 모두 포괄)
    const v5Info = data?.v5 || sub?.v5 || data?.imageGenerationLimits?.v5 || null;
    const freeHigh = v5Info && v5Info.freeHigh != null ? Number(v5Info.freeHigh) : null;
    return { tier, tierName, anlas, v5Info, freeHigh, raw: data };
  }

  async function buildScenePromptFromTurn({ turnText, story, room = null, prefs, secrets }) {
    const spec =
      global.DearestRpHelper?.pickAutoCheapModelSpec?.(prefs, secrets, room?.id) ||
      L.resolveModelSpec(prefs?.activeModel, prefs, secrets, room?.id);
    const styleTags =
      room?.painterStyleTags ||
      story?.painterStyleTags ||
      prefs?.painterStyleTags ||
      'masterpiece, very aesthetic, cinematic lighting';
    const charTags =
      room?.painterCharTags ||
      story?.painterCharTags ||
      prefs?.painterCharTags ||
      '(장면 묘사에서 추론)';
    const sys = `당신은 NovelAI V4.5/V5 애니메이션 일러스트용 Danbooru 태그 설계자입니다.
주어진 한국어 소설 장면에서 가장 시각적으로 인상적인 한 순간을 골라, 영어 Danbooru 정규 태그만 쉼표로 나열한 JSON을 출력하세요. 설명은 쓰지 마세요.`;
    const usr = `[작품 제목]: ${story?.title || ''}
[스타일 기본 태그]: ${styleTags}
[캐릭터 외형 메모]: ${charTags}

[장면 본문]
${R.splitVisibleAndComments(turnText).visible.slice(0, 2200)}

아래 JSON 형식으로만 답하세요:
\`\`\`json
{
  "base": "인원수(1boy/1girl/2boys 등), 구도(upper body/cowboy shot 등), 배경, 조명, 분위기 단부루 태그",
  "char1": "첫 번째 등장인물의 성별(boy/girl), 머리색, 눈색, 복장, 표정, 자세 단부루 태그",
  "char2": "두 번째 인물이 화면에 함께 나올 때만 작성 (단독 샷이면 빈 문자열)"
}
\`\`\``;

    const reply = await L.streamLlmCall(
      spec,
      { systemTop: sys, systemStatic: sys, bottomForce: '', prefill: '', messages: [{ role: 'user', content: usr }] },
      { ...prefs, maxTokens: 900, temperature: 0.35, thinkLevel: 'off', _taskKind: 'painter_prompt' }
    );
    const m = reply.match(/```(?:json)?\s*([\s\S]*?)```/i) || reply.match(/(\{[\s\S]*\})/);
    if (!m) throw new Error('장면 태그 분석 JSON을 추출하지 못했어요.');
    return JSON.parse(m[1]);
  }

  async function generateNaiIllustration({
    naiKey,
    proxyUrl = '',
    model = 'nai-diffusion-4-5-full',
    basePrompt = '',
    charPrompts = [],
    negativePrompt = '',
    orientation = 'landscape', // 'landscape' (1216x832) | 'portrait' (832x1216) | 'square' (1024x1024)
  }) {
    if (!naiKey) throw new Error('채팅방 우측 메뉴 → [삽화 (NovelAI)]에서 NovelAI 토큰(pst-...)을 먼저 연결해 주세요.');
    const isV5 = /nai-diffusion-5/i.test(model);

    // [절대 규칙] NAI V5 호출 전 실시간 배터리(v5.freeHigh) 검사 — freeHigh <= 3이면 유료 안라스(29+5=34) 차감 방지를 위해 즉시 차단!
    const status = await checkNaiStatus(naiKey, proxyUrl);
    if (isV5) {
      if (status.freeHigh !== null && status.freeHigh <= 3) {
        throw new Error(
          `[V5 배터리 보호 중단] 현재 V5 무료 배터리가 ${status.freeHigh} (기준: 3 이하 차단)입니다. 유료 안라스(장당 29+5 안라스)가 본 생성 비용으로 소모되지 않도록 호출을 즉시 중단했습니다. 배터리 충전 후 다시 시도하거나 V4.5 모델을 사용해 주세요.`
        );
      }
      if (status.freeHigh === null && status.tier < 3) {
        throw new Error(
          `[V5 안라스 보호 중단] V5 무료 배터리 잔량(v5.freeHigh)을 확인할 수 없고 Opus 등급이 아니어서 유료 안라스 차감 방지를 위해 V5 호출을 중단했습니다. V4.5 모델을 사용해 주세요.`
        );
      }
    }

    const dims =
      orientation === 'portrait'
        ? { width: 832, height: 1216 }
        : orientation === 'square'
        ? { width: 1024, height: 1024 }
        : { width: 1216, height: 832 };

    const seed = Math.floor(Math.random() * 4294967295);
    const defaultNeg =
      'lowres, artistic error, worst quality, bad quality, jpeg artifacts, very displeasing, bad anatomy, bad hands, multiple views, watermark, text, signature';
    const finalNeg = [defaultNeg, negativePrompt].filter(Boolean).join(', ');

    const validChars = (charPrompts || []).map((c) => String(c || '').trim()).filter(Boolean);
    const charCaptions = validChars.map((c) => ({
      char_caption: c,
      centers: [{ x: 0.5, y: 0.5 }],
    }));
    const negCaptions = validChars.map(() => ({
      char_caption: '',
      centers: [{ x: 0.5, y: 0.5 }],
    }));

    const payload = {
      input: basePrompt,
      model,
      action: 'generate',
      parameters: {
        params_version: isV5 ? 4 : 3,
        width: dims.width,
        height: dims.height,
        scale: isV5 ? 5 : 6,
        sampler: 'k_euler_ancestral',
        steps: 28,
        n_samples: 1,
        ucPreset: 0,
        qualityToggle: true,
        autoSmea: false,
        dynamic_thresholding: false,
        controlnet_strength: 1,
        legacy: false,
        add_original_image: true,
        cfg_rescale: 0,
        noise_schedule: 'karras',
        legacy_v3_extend: false,
        skip_cfg_above_sigma: null,
        use_coords: false,
        seed,
        negative_prompt: finalNeg,
        v4_prompt: {
          caption: {
            base_caption: basePrompt,
            char_captions: charCaptions,
          },
          use_coords: false,
          use_order: true,
        },
        v4_negative_prompt: {
          caption: {
            base_caption: finalNeg,
            char_captions: negCaptions,
          },
          legacy_uc: false,
        },
      },
    };

    let bodyData;
    const headers = { Authorization: `Bearer ${naiKey}` };
    if (isV5) {
      const fd = new FormData();
      fd.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }), 'blob');
      bodyData = fd;
    } else {
      headers['Content-Type'] = 'application/json';
      bodyData = JSON.stringify(payload);
    }

    const zipBuf = await naiFetchRaw('https://image.novelai.net/ai/generate-image', {
      method: 'POST',
      headers,
      body: bodyData,
      proxyUrl,
    });

    const pngBlob = await extractFirstImageFromZip(zipBuf);
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(pngBlob);
    });

    return { dataUrl, seed, model, basePrompt, charPrompts: validChars, anlasLeft: status.anlas };
  }

  // ==================== 3. 앰비언트 웨더 FX (시간대·날씨 파티클 캔버스 & WebAudio 환경음/BGM) ====================
  const WeatherEngine = (() => {
    let canvas = null;
    let ctx = null;
    let rafId = 0;
    let loopGen = 0;
    let configuredMode = 'off'; // off | auto | petals | rain | snow | fireflies
    let activeKind = 'off'; // off | rain | snow | petal | firefly | leaf | bokeh
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let particles = [];
    let resizeObs = null;
    let observedParent = null;

    function detectWeatherFromText(text) {
      const t = String(text || '').slice(0, 900);
      if (/폭설|진눈깨비|눈보라|첫눈|함박눈|눈송이|\(눈\)/.test(t)) return 'snow';
      if (/폭우|소나기|장대비|빗줄기|빗방울|빗소리|가랑비|\(비\)/.test(t)) return 'rain';
      if (/벚꽃|꽃잎|꽃비/.test(t)) return 'petal';
      if (/단풍|낙엽/.test(t)) return 'leaf';
      if (/반딧불|별빛|심야|한밤/.test(t)) return 'firefly';
      return 'off';
    }

    function normalizeWeatherKind(k) {
      if (k === 'petals') return 'petal';
      if (k === 'fireflies') return 'firefly';
      if (k === 'leaves') return 'leaf';
      return k || 'off';
    }

    function spawnParticles(w, h, kind) {
      const count = kind === 'rain' ? 88 : kind === 'snow' ? 68 : kind === 'firefly' ? 42 : 44;
      particles = Array.from({ length: count }, (_, idx) => ({
        x: ((idx + Math.random()) / count) * w,
        y: Math.random() * h,
        r:
          kind === 'bokeh'
            ? 12 + Math.random() * 22
            : kind === 'snow'
            ? 2.2 + Math.random() * 3.4
            : kind === 'petal' || kind === 'leaf'
            ? 2.8 + Math.random() * 3.4
            : 2.0 + Math.random() * 2.8,
        vx: kind === 'rain' ? -1.4 : (Math.random() - 0.5) * 0.85,
        vy:
          kind === 'rain'
            ? 10.5 + Math.random() * 5.5
            : kind === 'firefly' || kind === 'bokeh'
            ? -0.35 - Math.random() * 0.45
            : 0.95 + Math.random() * 1.45,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function syncCanvasMetrics(reseedIfNeeded = false) {
      if (!canvas) return;
      const parent = canvas.parentElement;
      const rect = parent?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };
      const nextW = Math.max(240, Math.floor(rect.width || window.innerWidth || 800));
      const nextH = Math.max(240, Math.floor(rect.height || window.innerHeight || 600));
      const nextDpr = Math.min(2, window.devicePixelRatio || 1);
      const changed = nextW !== cssW || nextH !== cssH || nextDpr !== dpr;
      if (!changed) return;
      const prevW = cssW || nextW;
      const prevH = cssH || nextH;
      cssW = nextW;
      cssH = nextH;
      dpr = nextDpr;
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length && !reseedIfNeeded) {
        const sx = cssW / Math.max(1, prevW);
        const sy = cssH / Math.max(1, prevH);
        for (const p of particles) {
          p.x = Math.min(cssW, Math.max(0, p.x * sx));
          p.y = Math.min(cssH, Math.max(0, p.y * sy));
        }
      } else if (activeKind !== 'off') {
        spawnParticles(cssW, cssH, activeKind);
      }
    }

    function ensureResizeWatch(canvasEl) {
      const parent = canvasEl?.parentElement || null;
      if (observedParent === parent) return;
      if (resizeObs) {
        try { resizeObs.disconnect(); } catch (_) {}
      }
      observedParent = parent;
      if (parent && typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(() => {
          if (!canvas || activeKind === 'off') {
            syncCanvasMetrics(false);
            if (ctx && activeKind === 'off') ctx.clearRect(0, 0, cssW, cssH);
            return;
          }
          syncCanvasMetrics(false);
        });
        resizeObs.observe(parent);
      }
    }

    function drawFrame(myGen) {
      if (myGen !== loopGen || !canvas || !ctx || activeKind === 'off') return;
      const w = cssW;
      const h = cssH;
      if (w <= 0 || h <= 0) {
        rafId = requestAnimationFrame(() => drawFrame(myGen));
        return;
      }
      const isDark = document.documentElement.getAttribute('data-color-mode') === 'dark';
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.phase += 0.026;
        p.x += p.vx + (activeKind !== 'rain' ? Math.sin(p.phase) * 0.5 : 0);
        p.y += p.vy;

        if (p.y > h + 24) { p.y = -16; p.x = Math.random() * w; }
        if (p.y < -24) { p.y = h + 16; p.x = Math.random() * w; }
        if (p.x > w + 24) p.x = -16;
        if (p.x < -24) p.x = w + 16;

        ctx.save();
        if (activeKind === 'rain') {
          ctx.strokeStyle = isDark ? 'rgba(155, 200, 255, 0.46)' : 'rgba(84, 136, 214, 0.44)';
          ctx.lineWidth = isDark ? 1.25 : 1.35;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.8, p.y + p.vy * 1.45);
          ctx.stroke();
        } else if (activeKind === 'snow') {
          if (isDark) {
            ctx.fillStyle = 'rgba(242, 247, 255, 0.80)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // 밝은(#ffffff) 배경에서도 흰 눈이 묻히지 않도록 은은한 아이스 블루-슬레이트 톤 + 외곽선 적용
            ctx.fillStyle = 'rgba(162, 188, 226, 0.78)';
            ctx.strokeStyle = 'rgba(120, 152, 202, 0.48)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (activeKind === 'petal') {
          ctx.fillStyle = isDark ? 'rgba(255, 176, 206, 0.70)' : 'rgba(244, 134, 176, 0.66)';
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.65, p.r * 0.95, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'leaf') {
          ctx.fillStyle = isDark ? 'rgba(232, 132, 68, 0.62)' : 'rgba(216, 108, 46, 0.60)';
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.7, p.r, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'firefly') {
          const pulse = (Math.sin(p.phase * 1.8) + 1) / 2;
          const alpha = 0.28 + pulse * 0.56;
          const haloR = p.r * 2.5;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
          if (isDark) {
            grad.addColorStop(0, `rgba(255, 240, 140, ${alpha.toFixed(2)})`);
            grad.addColorStop(1, 'rgba(255, 224, 96, 0)');
          } else {
            grad.addColorStop(0, `rgba(234, 168, 22, ${Math.min(0.92, alpha + 0.1).toFixed(2)})`);
            grad.addColorStop(1, 'rgba(234, 168, 22, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'bokeh') {
          ctx.fillStyle = isDark ? 'rgba(130, 180, 255, 0.11)' : 'rgba(120, 165, 235, 0.14)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(() => drawFrame(myGen));
    }

    function setEffect(canvasEl, kind, latestSceneText = '') {
      canvas = canvasEl;
      configuredMode = kind || 'off';
      if (!canvas) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        activeKind = 'off';
        return;
      }
      ensureResizeWatch(canvas);
      const nextResolved =
        configuredMode === 'auto'
          ? detectWeatherFromText(latestSceneText)
          : normalizeWeatherKind(configuredMode);
      const nextKind = nextResolved || 'off';

      const wasRunningSameKind = activeKind === nextKind && nextKind !== 'off' && rafId !== 0;
      activeKind = nextKind;
      canvas.parentElement?.setAttribute('data-weather-active', activeKind !== 'off' ? activeKind : 'off');
      syncCanvasMetrics(false);

      if (activeKind === 'off') {
        loopGen++;
        cancelAnimationFrame(rafId);
        rafId = 0;
        particles = [];
        if (ctx) ctx.clearRect(0, 0, cssW || canvas.width, cssH || canvas.height);
        return;
      }

      if (wasRunningSameKind && particles.length > 0) {
        return;
      }

      loopGen++;
      const myGen = loopGen;
      cancelAnimationFrame(rafId);
      spawnParticles(cssW, cssH, activeKind);
      // 첫 프레임을 즉시 그려 설정창을 닫자마자 빈 프레임 없이 배경 효과가 보이게 함
      drawFrame(myGen);
    }

    function getState() {
      return {
        mode: configuredMode,
        activeKind,
        running: Boolean(activeKind !== 'off' && rafId !== 0),
        particleCount: particles.length,
        width: cssW,
        height: cssH,
      };
    }

    return { setEffect, detectWeatherFromText, getState };
  })();

  // 순수 WebAudio 환경 효과음 + 실시간 출력 신호(AnalyserNode) 계측 + 저장 선택/실제 재생 상태 분리 엔진
  const SoundEngine = (() => {
    let audioCtx = null;
    let analyserNode = null;
    let masterOutGain = null;
    let activeNodes = [];
    let gainNode = null;
    let htmlAudio = null;
    let playToken = 0;

    let selectedPreset = 'off';
    let playingPreset = 'off';
    let status = 'off'; // 'off' | 'playing' | 'waiting' | 'error'
    let currentVolume = 0.35;
    let errorMessage = '';
    const listeners = new Set();

    function emit() {
      const snap = getState();
      listeners.forEach((fn) => {
        try { fn(snap); } catch (_) {}
      });
    }

    function onStateChange(fn) {
      if (typeof fn !== 'function') return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    }

    function stopNodesOnly() {
      for (const n of activeNodes) {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      }
      activeNodes = [];
      if (gainNode) {
        try { gainNode.disconnect(); } catch (_) {}
        gainNode = null;
      }
      if (htmlAudio) {
        try { htmlAudio.pause(); } catch (_) {}
      }
    }

    function stopAll() {
      playToken++;
      stopNodesOnly();
      selectedPreset = 'off';
      playingPreset = 'off';
      status = 'off';
      errorMessage = '';
      emit();
    }

    function setVolume(volume = 0.35) {
      const clamped = Math.min(1, Math.max(0.02, Number(volume) || 0.35));
      currentVolume = clamped;
      if (gainNode && audioCtx) {
        try {
          gainNode.gain.setTargetAtTime(Math.min(0.85, clamped), audioCtx.currentTime, 0.03);
        } catch (_) {
          gainNode.gain.value = Math.min(0.85, clamped);
        }
      }
      if (htmlAudio) {
        htmlAudio.volume = clamped;
      }
      emit();
    }

    function ensureAudioGraphSync() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = new AC();
        analyserNode = audioCtx.createAnalyser();
        analyserNode.fftSize = 2048;
        masterOutGain = audioCtx.createGain();
        masterOutGain.gain.value = 1.0;
        masterOutGain.connect(analyserNode);
        analyserNode.connect(audioCtx.destination);
      }
      return audioCtx;
    }

    function buildPresetBuffer(ac, normPreset) {
      const sr = ac.sampleRate;
      const seconds = 4;
      const bufferSize = sr * seconds;
      const buffer = ac.createBuffer(1, bufferSize, sr);
      const out = buffer.getChannelData(0);

      let b0 = 0, b1 = 0, b2 = 0;
      let crackleEnv = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // 부드러운 핑크/브라운 노이즈 합성
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        const pink = (b0 + b1 + b2 + white * 0.1848) * 0.13;

        if (normPreset === 'rain') {
          // 창가 빗소리: 촘촘한 빗줄기 + 간헐적 창유리 빗방울 맺힘
          if (Math.random() < 0.0045) crackleEnv = 0.42 + Math.random() * 0.35;
          crackleEnv *= 0.985;
          out[i] = pink * 0.95 + white * crackleEnv * 0.45;
        } else if (normPreset === 'fire') {
          // 벽난로 장작 소리: 따뜻한 저역 잉걸불 + 자연스러운 장작 타닥거림
          if (Math.random() < 0.0018) crackleEnv = 0.65 + Math.random() * 0.55;
          crackleEnv *= 0.965;
          out[i] = b0 * 0.42 + white * crackleEnv * 0.72;
        } else if (normPreset === 'cafe') {
          // 조용한 심야 실내: 포근하고 낮은 실내 공기음과 잔잔한 공간 울림
          const t = i / sr;
          const hum = Math.sin(2 * Math.PI * 110 * t) * 0.018 + Math.sin(2 * Math.PI * 165 * t) * 0.01;
          out[i] = b0 * 0.36 + pink * 0.28 + hum;
        } else {
          // 새벽 숲 바람: 부드러운 공기 결 (LFO 필터 스윕과 결합)
          out[i] = pink * 0.88 + b0 * 0.24;
        }
      }
      // 루프 경계 클릭 방지 크로스페이드 (32ms)
      const fadeSamples = Math.min(2048, Math.floor(sr * 0.032));
      for (let i = 0; i < fadeSamples; i++) {
        const k = i / fadeSamples;
        out[i] *= k;
        out[bufferSize - 1 - i] *= k;
      }
      return buffer;
    }

    async function playAmbientPreset(preset, volume = 0.35, customUrl = '') {
      const myToken = ++playToken;
      stopNodesOnly();

      if (!preset || preset === 'off') {
        selectedPreset = 'off';
        playingPreset = 'off';
        status = 'off';
        errorMessage = '';
        emit();
        return { ok: true, status: 'off' };
      }

      selectedPreset = preset;
      currentVolume = Math.min(1, Math.max(0.02, Number(volume) || 0.35));
      const normPreset = preset === 'fireplace' ? 'fire' : preset;

      if (normPreset === 'custom' && customUrl) {
        if (!htmlAudio) {
          htmlAudio = new Audio();
          htmlAudio.loop = true;
        }
        htmlAudio.src = customUrl;
        htmlAudio.volume = currentVolume;
        try {
          await htmlAudio.play();
          if (myToken !== playToken) return { ok: false, status };
          playingPreset = preset;
          status = 'playing';
          errorMessage = '';
          emit();
          return { ok: true, status: 'playing' };
        } catch (err) {
          if (myToken !== playToken) return { ok: false, status };
          playingPreset = 'off';
          status = 'waiting';
          errorMessage = '브라우저 자동 재생 제한으로 대기 중입니다. 재생 버튼을 한 번 눌러 주세요.';
          emit();
          return { ok: false, status: 'waiting', error: errorMessage };
        }
      }

      // 사용자 클릭 제스처 스택 안에서 즉시 AudioContext 생성 및 resume() 동기 호출!
      const ac = ensureAudioGraphSync();
      if (!ac) {
        playingPreset = 'off';
        status = 'error';
        errorMessage = '이 브라우저에서 WebAudio 오디오 출력을 지원하지 않습니다.';
        emit();
        return { ok: false, status: 'error', error: errorMessage };
      }

      let resumePromise = null;
      if (ac.state === 'suspended') {
        try {
          resumePromise = ac.resume();
        } catch (_) {}
      }

      if (resumePromise) {
        await Promise.race([
          resumePromise.catch(() => {}),
          new Promise((r) => setTimeout(r, 320)),
        ]);
      }

      if (myToken !== playToken) return { ok: false, status };

      if (ac.state !== 'running') {
        playingPreset = 'off';
        status = 'waiting';
        errorMessage = '자동 재생이 차단되어 대기 중입니다. 한 번 눌러 소리를 켜 주세요.';
        emit();
        return { ok: false, status: 'waiting', error: errorMessage };
      }

      try {
        const buffer = buildPresetBuffer(ac, normPreset);
        const src = ac.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const filter = ac.createBiquadFilter();
        if (normPreset === 'rain') {
          filter.type = 'bandpass';
          filter.frequency.value = 1050;
          filter.Q.value = 0.62;
        } else if (normPreset === 'fire') {
          filter.type = 'lowpass';
          filter.frequency.value = 680;
          filter.Q.value = 0.7;
        } else if (normPreset === 'cafe') {
          filter.type = 'lowpass';
          filter.frequency.value = 430;
          filter.Q.value = 0.65;
        } else {
          // 새벽 숲 바람: 느린 LFO로 필터 중심 주파수가 바람결처럼 오르내림
          filter.type = 'bandpass';
          filter.frequency.value = 520;
          filter.Q.value = 1.25;
          const lfo = ac.createOscillator();
          const lfoGain = ac.createGain();
          lfo.type = 'sine';
          lfo.frequency.value = 0.14;
          lfoGain.gain.value = 190;
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
          activeNodes.push(lfo, lfoGain);
        }

        gainNode = ac.createGain();
        gainNode.gain.value = Math.min(0.85, Math.max(0.02, currentVolume));

        src.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterOutGain);
        src.start();
        activeNodes.push(src, filter);

        playingPreset = preset;
        status = 'playing';
        errorMessage = '';
        emit();
        return { ok: true, status: 'playing' };
      } catch (err) {
        stopNodesOnly();
        playingPreset = 'off';
        status = 'error';
        errorMessage = String(err?.message || '오디오 재생 중 오류가 발생했습니다.');
        emit();
        return { ok: false, status: 'error', error: errorMessage };
      }
    }

    function getState() {
      const ctxRunning = Boolean(audioCtx && audioCtx.state === 'running');
      const effectiveStatus =
        status === 'playing' && !ctxRunning
          ? 'waiting'
          : status;
      return {
        status: effectiveStatus,
        selectedPreset,
        playingPreset: effectiveStatus === 'playing' ? playingPreset : 'off',
        volume: currentVolume,
        contextState: audioCtx ? audioCtx.state : 'uninitialized',
        activeStreamCount: activeNodes.filter((n) => typeof n.loop === 'boolean').length + (htmlAudio && !htmlAudio.paused ? 1 : 0),
        errorMessage,
      };
    }

    function measureOutputSignal() {
      const st = getState();
      if (!analyserNode || !audioCtx || audioCtx.state !== 'running') {
        return { ...st, rms: 0, peak: 0 };
      }
      const buf = new Float32Array(analyserNode.fftSize);
      analyserNode.getFloatTimeDomainData(buf);
      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = Math.abs(buf[i]);
        sumSq += v * v;
        if (v > peak) peak = v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      return {
        ...st,
        rms: Math.round(rms * 100000) / 100000,
        peak: Math.round(peak * 100000) / 100000,
      };
    }

    // 테스트 및 브라우저 자동재생 정책 재현 검증용 컨텍스트 일시정지 헬퍼
    async function suspendForAutoplayCheck(savedPreset = 'rain', volume = 0.35) {
      stopNodesOnly();
      if (audioCtx && audioCtx.state === 'running') {
        try { await audioCtx.suspend(); } catch (_) {}
      }
      selectedPreset = savedPreset;
      playingPreset = 'off';
      currentVolume = volume;
      status = savedPreset && savedPreset !== 'off' ? 'waiting' : 'off';
      errorMessage = status === 'waiting' ? '자동 재생이 차단되어 대기 중입니다. 한 번 눌러 소리를 켜 주세요.' : '';
      emit();
      return getState();
    }

    return {
      playAmbientPreset,
      stopAll,
      setVolume,
      getCurrent: () => (getState().status === 'playing' ? playingPreset : 'off'),
      getState,
      measureOutputSignal,
      onStateChange,
      suspendForAutoplayCheck,
    };
  })();

  const AmbientAudio = {
    play: (preset, volume = 0.35, customUrl = '') => SoundEngine.playAmbientPreset(preset, volume, customUrl),
    restoreForRoom: (preset, volume = 0.35, customUrl = '') => {
      if (!preset || preset === 'off') {
        SoundEngine.stopAll();
        return Promise.resolve({ ok: true, status: 'off' });
      }
      const st = SoundEngine.getState();
      if (st.status === 'playing' && st.playingPreset === preset) {
        SoundEngine.setVolume(volume);
        return Promise.resolve({ ok: true, status: 'playing' });
      }
      return SoundEngine.playAmbientPreset(preset, volume, customUrl);
    },
    stop: () => SoundEngine.stopAll(),
    setVolume: (volume) => SoundEngine.setVolume(volume),
    getCurrent: () => SoundEngine.getCurrent(),
    getState: () => SoundEngine.getState(),
    measureOutputSignal: () => SoundEngine.measureOutputSignal(),
    onStateChange: (fn) => SoundEngine.onStateChange(fn),
  };

  async function checkNovelAiAccountStatus(opts = {}) {
    const token = typeof opts === 'string' ? opts : (opts?.naiKey || opts?.apiKey || opts?.token || '');
    const proxyUrl = typeof opts === 'object' ? (opts?.proxyUrl || '') : '';
    const st = await checkNaiStatus(token, proxyUrl);
    return {
      ...st,
      anlasTotal: st.anlas,
      tierLabel: st.tierName,
      v5FreeHigh: st.freeHigh,
    };
  }

  // ==================== 4. 크랙 라이브러리 서재 전송 & TXT/MD/HTML/JSON/EPUB 내보내기 ====================
  async function collectVaultTurnImagesMap(room) {
    const map = new Map();
    const painter = global.DearestCrackPainter;
    if (!painter?.Vault || !room?.id) return map;
    try {
      const recs = await painter.Vault.roomList(room.id);
      for (const rec of recs || []) {
        const cur = (rec.history || [])[rec.index || 0] || (rec.history || [])[(rec.history || []).length - 1];
        if (!cur?.imageId) continue;
        const blob = await painter.Vault.imageBlob(cur.imageId);
        if (!blob) continue;
        const dataUrl = await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result || '');
          fr.onerror = () => res('');
          fr.readAsDataURL(blob);
        });
        if (dataUrl) {
          const list = map.get(rec.messageKey) || [];
          list.push(dataUrl);
          map.set(rec.messageKey, list);
        }
      }
    } catch (_) {}
    return map;
  }

  function buildCrackLibraryBookPayload(story, room, persona, vaultImagesMap = null) {
    const title = story?.title || room?.title || '디어리스트 대화';
    const userName = persona?.name || room?.userName || '유저';
    const ctx = { userName, charName: title };

    const turns = (room?.turns || []).map((t, idx) => {
      const isPrologue = Boolean(t.prologue || (idx === 0 && !t.user));
      const aIdx = t.activeIdx || 0;
      const rep = (t.replies || [])[aIdx];
      const msgKey = `dc_${t.id || `t${idx}`}_${rep?.id || `r${aIdx}`}`;
      const vaultUrls = vaultImagesMap?.get(msgKey) || [];
      const legacyUrls = (rep?.illustrations || []).map((il) => il.dataUrl || il.url).filter(Boolean);
      const illustUrls = [...new Set([...vaultUrls, ...legacyUrls])];
      return {
        no: isPrologue ? 0 : idx,
        prologue: isPrologue,
        label: isPrologue ? '프롤로그' : `${idx}턴`,
        user: t.user?.content
          ? {
              content: R.splitVisibleAndComments(R.applyMacros(t.user.content, ctx)).visible,
              images: [],
              createdAt: t.user.createdAt || null,
            }
          : null,
        replies: rep
          ? [
              {
                content: R.splitVisibleAndComments(R.applyMacros(rep.content || '', ctx)).visible,
                images: illustUrls,
                createdAt: rep.createdAt || null,
                model: rep.model || '',
              },
            ]
          : [],
      };
    });

    return {
      source: 'dearest-chat',
      exportedAt: new Date().toISOString(),
      chatId: room?.id || '',
      storyId: story?.id || '',
      title,
      subtitle: room?.startSetName || '',
      coverUrl: story?.coverUrl || '',
      meta: {
        storyName: title,
        chatTitle: room?.title || '',
        personaName: userName,
        longTermMemory: room?.rpMemory || null,
      },
      turns,
    };
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function shareOrDownloadBlob(blob, filename, title = '디어리스트 챗') {
    // iOS 홈 화면 웹앱에서는 네이티브 공유 시트(파일에 저장 / 크랙 라이브러리로 열기) 우선 지원
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS && navigator.canShare) {
      try {
        const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title });
          return true;
        }
      } catch (e) {
        if (e?.name === 'AbortError') return false;
      }
    }
    downloadBlob(blob, filename);
    return true;
  }

  async function exportRoomLog(format, story, room, persona) {
    const vaultMap = await collectVaultTurnImagesMap(room);
    const payload = buildCrackLibraryBookPayload(story, room, persona, vaultMap);
    const safeTitle = String(payload.title).replace(/[\\/:*?"<>|]/g, '_').slice(0, 44) || '대화로그';
    const turnCnt = payload.turns.filter((t) => !t.prologue).length;
    const stem = `${safeTitle}_${turnCnt}턴`;

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      return shareOrDownloadBlob(blob, `${stem}_서재호환.json`, payload.title);
    }

    if (format === 'txt') {
      const lines = [`『${payload.title}』 (${payload.subtitle || '기본'})`, ''];
      for (const t of payload.turns) {
        lines.push(`===== ${t.prologue ? '프롤로그' : `TURN ${t.no}`} =====`);
        if (t.user?.content) lines.push(`[${payload.meta.personaName}]\n${t.user.content}\n`);
        for (const r of t.replies) lines.push(`${r.content}\n`);
      }
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      return shareOrDownloadBlob(blob, `${stem}.txt`, payload.title);
    }

    if (format === 'md') {
      const lines = [`# ${payload.title}`, ''];
      for (const t of payload.turns) {
        lines.push(`## ${t.prologue ? '프롤로그' : `${t.no}턴`}`, '');
        if (t.user?.content) lines.push(`> **${payload.meta.personaName}**  \n> ${t.user.content.replace(/\n/g, '\n> ')}`, '');
        for (const r of t.replies) lines.push(r.content, '');
      }
      const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
      return shareOrDownloadBlob(blob, `${stem}.md`, payload.title);
    }

    if (format === 'html') {
      const secs = payload.turns
        .map((t) => {
          const uHtml = t.user?.content
            ? `<div class="m u"><p class="who">${R.escHtml(payload.meta.personaName)}</p>${R.renderMarkdown(t.user.content, { mode: 'auto', story }).html}</div>`
            : '';
          const aHtml = t.replies
            .map((r) => `<div class="m a">${R.renderMarkdown(r.content, { mode: 'auto', story }).html}</div>`)
            .join('');
          return `<section class="t"><h2>${R.escHtml(t.label)}</h2>${uHtml}${aHtml}</section>`;
        })
        .join('\n');
      const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${R.escHtml(payload.title)}</title><style>body{max-width:740px;margin:0 auto;padding:32px 20px;font:16.5px/1.85 "Gowun Batang","Apple SD Gothic Neo",serif;background:#fbf8f1;color:#26221d}h1{font-size:24px;margin-bottom:28px}section.t{margin-bottom:36px;padding-bottom:24px;border-bottom:1px solid rgba(0,0,0,.09)}h2{font-size:13px;color:#8a7f72}.m.u{background:rgba(0,122,255,.08);padding:12px 16px;border-radius:12px;margin-bottom:16px}.who{font-weight:700;font-size:13px;margin:0 0 4px;color:#0066cc}pre{background:rgba(0,0,0,.05);padding:12px;border-radius:8px;overflow-x:auto}img{max-width:100%;border-radius:10px}</style></head><body><h1>${R.escHtml(payload.title)}</h1>${secs}</body></html>`;
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      return shareOrDownloadBlob(blob, `${stem}.html`, payload.title);
    }

    if (format === 'epub') {
      // 표준 EPUB 3.0 전자책 생성 (iOS Apple Books & 크랙 라이브러리 완벽 호환)
      const bookId = `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
      const xhtmlParagraphs = (txt) =>
        String(txt || '')
          .split(/\n{2,}/)
          .map((p) => `<p>${R.escHtml(p.trim()).replace(/\n/g, '<br/>')}</p>`)
          .join('');

      const chapterBody = payload.turns
        .map((t) => {
          const u = t.user?.content
            ? `<div class="m u"><p class="who">${R.escHtml(payload.meta.personaName)}</p>${xhtmlParagraphs(t.user.content)}</div>`
            : '';
          const a = t.replies.map((r) => `<div class="m a">${xhtmlParagraphs(r.content)}</div>`).join('');
          return `<section class="t"><h2>${R.escHtml(t.label)}</h2>${u}${a}</section>`;
        })
        .join('\n');

      const entries = [
        { name: 'mimetype', data: 'application/epub+zip' },
        {
          name: 'META-INF/container.xml',
          data: `<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
        },
        {
          name: 'OEBPS/style.css',
          data: `body{font-family:serif;line-height:1.8;color:#222}h2{font-size:0.9em;color:#777;margin-top:1.8em}.m.u{background:#f2f5fa;padding:0.7em 1em;border-radius:8px;margin-bottom:1em}.who{font-weight:bold;font-size:0.85em;color:#246}`,
        },
        {
          name: 'OEBPS/nav.xhtml',
          data: `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ko"><head><meta charset="utf-8"/><title>목차</title></head><body><nav epub:type="toc"><h1>${R.escHtml(payload.title)}</h1><ol><li><a href="c1.xhtml">본문</a></li></ol></nav></body></html>`,
        },
        {
          name: 'OEBPS/c1.xhtml',
          data: `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ko"><head><meta charset="utf-8"/><title>${R.escHtml(payload.title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body><h1>${R.escHtml(payload.title)}</h1>${chapterBody}</body></html>`,
        },
        {
          name: 'OEBPS/content.opf',
          data: `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="BookId">${bookId}</dc:identifier><dc:title>${R.escHtml(payload.title)}</dc:title><dc:language>ko</dc:language><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`,
        },
      ];
      const epubBlob = makeStoreZipBlob(entries, 'application/epub+zip');
      return shareOrDownloadBlob(epubBlob, `${stem}.epub`, payload.title);
    }
  }

  // 크랙 라이브러리 웹 서재(https://dear-my-mrs.github.io/crack-library/)로 원클릭 보내기
  async function sendToCrackLibrary(story, room, persona, libraryUrl = 'https://dear-my-mrs.github.io/crack-library/') {
    const vaultMap = await collectVaultTurnImagesMap(room);
    const payload = buildCrackLibraryBookPayload(story, room, persona, vaultMap);
    const targetOrigin = new URL(libraryUrl).origin;
    const win = window.open(libraryUrl, 'crack_library_window');

    if (!win) {
      // 모바일 standalone 등에서 팝업이 막힌 경우 즉시 서재 호환 JSON 공유/다운로드 제공
      await exportRoomLog('json', story, room, persona);
      return { mode: 'file' };
    }

    // postMessage 핸드셰이크 시도 (3.5초 대기 후 응답 없으면 서재용 JSON 파일도 함께 받아 드래그로 넣을 수 있게 폴백)
    const pushed = await new Promise((resolve) => {
      let done = false;
      const pingTimer = setInterval(() => {
        try { win.postMessage({ type: 'CRACK_LIBRARY_PING' }, targetOrigin); } catch (_) {}
      }, 350);
      const timeout = setTimeout(() => {
        if (done) return;
        done = true;
        clearInterval(pingTimer);
        window.removeEventListener('message', onMsg);
        resolve(false);
      }, 3600);

      function onMsg(e) {
        if (e.origin !== targetOrigin) return;
        if (e.data?.type === 'CRACK_LIBRARY_READY') {
          clearInterval(pingTimer);
          win.postMessage({ type: 'CRACK_LIBRARY_PUSH_BOOK', payload, requestId: 'dc_push' }, targetOrigin);
        } else if (e.data?.type === 'CRACK_LIBRARY_IMPORT_OK') {
          done = true;
          clearInterval(pingTimer);
          clearTimeout(timeout);
          window.removeEventListener('message', onMsg);
          resolve(true);
        }
      }
      window.addEventListener('message', onMsg);
    });

    if (!pushed) {
      await exportRoomLog('json', story, room, persona);
      return { mode: 'fallback-json' };
    }
    return { mode: 'direct' };
  }

  async function ensureHtml2CanvasLoaded() {
    if (typeof global.html2canvas === 'function') return global.html2canvas;
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-h2c-loader="1"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('캡처 라이브러리를 불러오지 못했어요.')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.dataset.h2cLoader = '1';
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload = () => resolve();
      s.onerror = () => {
        s.remove();
        reject(new Error('캡처 라이브러리(html2canvas)를 불러오지 못했어요. 네트워크 연결을 확인해 주세요.'));
      };
      document.head.appendChild(s);
    });
    return global.html2canvas;
  }

  // 대화 카드 단일 이미지 캡처 (기존 '장면 이미지로 저장' 보존 + 웹폰트 로드 완료 보장)
  async function captureElementAsPng(targetEl, filename = '디어리스트챗_캡처.png') {
    if (document.fonts?.ready) {
      try { await document.fonts.ready; } catch (_) {}
    }
    const h2c = await ensureHtml2CanvasLoaded();
    const layoutEl = document.querySelector('#viewChatRoom .chat-layout');
    const bg =
      (layoutEl && getComputedStyle(layoutEl).backgroundColor) ||
      getComputedStyle(document.documentElement).getPropertyValue('--chat-bg').trim() ||
      '#161618';
    const canvas = await h2c(targetEl, {
      backgroundColor: bg,
      scale: Math.min(2, window.devicePixelRatio || 2),
      useCORS: true,
      logging: false,
      ignoreElements: (el) =>
        el.nodeType === 1 &&
        el.matches('button, [role="button"], .msg-footer, .msg-actions, .hidden-comment-box, .kp-bar, .kp-msg-btn'),
    });
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('캡처 이미지를 생성하지 못했어요.');
    await shareOrDownloadBlob(blob, filename, '대화 캡처');
    return blob;
  }

  // ==================== 5. 선택형 대화 캡처 (원본 크랙 채팅 편의 기능 v2.2.1 startCapture 1:1 이식) ====================
  const SelectiveCapture = (() => {
    const GROUP = '#chatMessages > .msg-row';
    const SKIP_SELECTOR = [
      'button',
      '[role="button"]',
      '.msg-footer',
      '.msg-actions',
      '.act-btn',
      '.msg-badge',
      '.hidden-comment-box',
      '.cm-illust-cap',
      '.kp-msg-btn',
      '.kp-bar',
      '.kp-nav',
      '.kp-dots',
      '#dc-capbar',
      '#btnResumeAmbientHeader',
      '#pendingOocStrip',
    ].join(',');
    const MAX_CSS_HEIGHT = 12000;

    let styleEl = null;
    let bar = null;
    let lastPickedEl = null;
    let busy = false;
    let activeRoomSnapshot = '';
    const picked = new Set();

    function ensureStyle() {
      if (styleEl && styleEl.isConnected) return;
      styleEl = document.createElement('style');
      styleEl.dataset.dcCap = '1';
      styleEl.textContent = `
        html.dc-cap-picking ${GROUP} {
          cursor: pointer !important;
          -webkit-user-select: none !important;
          user-select: none !important;
          border-radius: 10px;
          transition: outline-color 0.12s ease, background-color 0.12s ease;
        }
        html.dc-cap-picking ${GROUP} * {
          pointer-events: none !important;
        }
        html.dc-cap-picking ${GROUP}:hover {
          outline: 2px dashed var(--accent, #7f5cc9);
          outline-offset: 6px;
        }
        html.dc-cap-picking ${GROUP}.dc-cap-picked {
          outline: 2px solid var(--accent, #7f5cc9);
          outline-offset: 6px;
          background: rgba(127, 92, 201, 0.08);
        }
        #dc-capbar {
          position: fixed;
          left: 50%;
          top: 62px;
          transform: translateX(-50%);
          z-index: 2147482500;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          max-width: calc(100vw - 20px);
          padding: 8px 10px 8px 14px;
          border-radius: 12px;
          background: var(--panel, rgba(255, 255, 255, 0.96));
          color: var(--label, #1f1c29);
          border: 1px solid var(--win-border, rgba(127, 92, 201, 0.28));
          font: 13px/1.38 var(--font, sans-serif);
          -webkit-backdrop-filter: blur(20px) saturate(1.4);
          backdrop-filter: blur(20px) saturate(1.4);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
        }
        #dc-capbar .dc-cap-msg {
          min-width: 140px;
          margin-right: 4px;
          line-height: 1.35;
        }
        #dc-capbar .dc-cap-msg b { font-weight: 700; color: var(--accent, #7f5cc9); }
        #dc-capbar .dc-cap-msg small {
          display: block;
          font-size: 11.5px;
          color: var(--label-2, #6f6a82);
          margin-top: 1px;
        }
        #dc-capbar .dc-cap-acts {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        #dc-capbar .dc-cap-btn {
          appearance: none;
          height: 28px;
          padding: 0 11px;
          border-radius: 7px;
          border: 1px solid var(--btn-border, rgba(127, 92, 201, 0.28));
          background: var(--btn-bg, #ffffff);
          color: var(--label, #1f1c29);
          font: 600 12.5px/1 var(--font, sans-serif);
          cursor: pointer;
          white-space: nowrap;
        }
        #dc-capbar .dc-cap-btn:hover:not(:disabled) {
          background: var(--btn-hover, #f5f0ff);
        }
        #dc-capbar .dc-cap-btn.key {
          background: #7f5cc9;
          border-color: #6b48b5;
          color: #ffffff;
        }
        #dc-capbar .dc-cap-btn.key:hover:not(:disabled) {
          background: #6f4cb9;
        }
        #dc-capbar .dc-cap-btn:disabled {
          opacity: 0.44;
          cursor: default;
        }
        #dc-capbar .dc-cap-sep {
          width: 1px;
          height: 18px;
          background: var(--border-subtle, rgba(127, 127, 127, 0.25));
          margin: 0 2px;
        }
      `;
      document.head.appendChild(styleEl);
    }

    const groups = () => Array.from(document.querySelectorAll(GROUP));
    function inConversationOrder(list) {
      const all = groups();
      return list
        .filter((g) => g && g.isConnected)
        .sort((a, b) => all.indexOf(a) - all.indexOf(b));
    }

    function setMsg(mainHtml, subText = '') {
      if (!bar) return;
      const msgEl = bar.querySelector('.dc-cap-msg');
      if (msgEl) {
        msgEl.innerHTML = `${mainHtml}${subText ? `<small>${R.escHtml(subText)}</small>` : ''}`;
      }
    }

    function renderBar() {
      if (!bar) return;
      const n = Array.from(picked).filter((g) => g.isConnected).length;
      if (!busy) {
        setMsg(
          n ? `<b>${n}개</b> 골랐어요` : '찍을 메시지를 누르세요',
          '내 메시지와 AI 답변을 각각 고를 수 있어요 · Shift 클릭은 범위 선택'
        );
      }
      bar.querySelectorAll('[data-need]').forEach((b) => {
        b.disabled = busy || n === 0;
      });
      bar.querySelectorAll('[data-a="visible"]').forEach((b) => {
        b.disabled = busy;
      });
    }

    function toggleRow(g, useRange) {
      if (useRange && lastPickedEl && lastPickedEl !== g && lastPickedEl.isConnected) {
        const all = groups();
        const i = all.indexOf(lastPickedEl);
        const j = all.indexOf(g);
        if (i >= 0 && j >= 0) {
          for (let k = Math.min(i, j); k <= Math.max(i, j); k++) {
            picked.add(all[k]);
            all[k].classList.add('dc-cap-picked');
          }
          lastPickedEl = g;
          renderBar();
          return;
        }
      }
      if (picked.has(g)) {
        picked.delete(g);
        g.classList.remove('dc-cap-picked');
      } else {
        picked.add(g);
        g.classList.add('dc-cap-picked');
      }
      lastPickedEl = g;
      renderBar();
    }

    function onClickCapture(e) {
      if (!bar) return;
      if (e.target.closest('#dc-capbar')) return;
      const g = e.target.closest(GROUP);
      if (!g) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (busy) return;
      toggleRow(g, Boolean(e.shiftKey));
    }

    function onMouseDownCapture(e) {
      if (bar && !busy && e.shiftKey && e.target.closest(GROUP)) {
        e.preventDefault();
      }
    }

    function onKeyDownCapture(e) {
      if (e.key === 'Escape' && bar && !busy) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        stop();
      }
    }

    function pickVisible() {
      const scroller = document.getElementById('chatScrollArea');
      const vr = scroller
        ? scroller.getBoundingClientRect()
        : { top: 0, bottom: window.innerHeight };
      for (const g of groups()) {
        const r = g.getBoundingClientRect();
        if (r.bottom > vr.top + 8 && r.top < vr.bottom - 8 && r.height > 0) {
          picked.add(g);
          g.classList.add('dc-cap-picked');
        }
      }
      renderBar();
    }

    async function fetchAsDataUrl(url) {
      if (!url || url.startsWith('data:')) return url || null;
      try {
        if (global.__DEAREST_WEB_BRIDGE__?.gmFetchBuffer && /^https?:\/\//i.test(url)) {
          const buf = await global.__DEAREST_WEB_BRIDGE__.gmFetchBuffer(url, { method: 'GET' });
          const blob = new Blob([buf]);
          return await new Promise((res) => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result || null);
            fr.onerror = () => res(null);
            fr.readAsDataURL(blob);
          });
        }
        const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (!resp.ok) return null;
        const blob = await resp.blob();
        return await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result || null);
          fr.onerror = () => res(null);
          fr.readAsDataURL(blob);
        });
      } catch (_) {
        return null;
      }
    }

    async function prepareFontsAndImages(list) {
      if (document.fonts?.ready) {
        try { await document.fonts.ready; } catch (_) {}
      }
      const imgEls = [];
      const urls = new Set();
      for (const g of list) {
        g.querySelectorAll('img').forEach((img) => {
          if (img.closest(SKIP_SELECTOR)) return;
          imgEls.push(img);
          const u = img.currentSrc || img.src;
          if (u) urls.add(u);
        });
      }
      await Promise.all(
        imgEls.map((img) =>
          img.complete
            ? (img.decode ? img.decode().catch(() => {}) : Promise.resolve())
            : new Promise((res) => {
                img.addEventListener('load', () => res(), { once: true });
                img.addEventListener('error', () => res(), { once: true });
                setTimeout(res, 4000);
              })
        )
      );
      const inlinedMap = new Map();
      let failedExternal = 0;
      await Promise.all(
        Array.from(urls).map(async (u) => {
          const d = await fetchAsDataUrl(u);
          if (d) inlinedMap.set(u, d);
          else if (/^https?:\/\//i.test(u) && !u.startsWith(location.origin)) failedExternal++;
        })
      );
      return { inlinedMap, failedExternal };
    }

    function resolveChatBackground() {
      const layout = document.querySelector('#viewChatRoom .chat-layout');
      if (layout) {
        const c = getComputedStyle(layout).backgroundColor;
        if (c && !/rgba\(0,\s*0,\s*0,\s*0\)|transparent/i.test(c)) return c;
      }
      return document.documentElement.getAttribute('data-color-mode') === 'dark' ? '#18171f' : '#ffffff';
    }

    async function renderRowCanvas(h2c, g, scale, bg, inlinedMap, stripUninlined = false) {
      const capId = 'dc_cap_' + Math.random().toString(36).slice(2, 9);
      g.setAttribute('data-dc-cap', capId);
      const rowWidth = Math.max(280, Math.round(g.getBoundingClientRect().width));
      const computedFont = getComputedStyle(document.documentElement).getPropertyValue('--chat-font-family').trim();
      const computedWeight = getComputedStyle(document.documentElement).getPropertyValue('--chat-font-weight').trim() || '400';
      const dlgTint = getComputedStyle(document.documentElement).getPropertyValue('--dlg-hl').trim();
      const dlgInk = getComputedStyle(document.documentElement).getPropertyValue('--dlg-hl-ink').trim();
      const dlgLine = getComputedStyle(document.documentElement).getPropertyValue('--dlg-hl-line').trim();
      try {
        return await h2c(g, {
          backgroundColor: bg,
          scale,
          width: rowWidth,
          useCORS: true,
          logging: false,
          ignoreElements: (el) => el.nodeType === 1 && el.matches(SKIP_SELECTOR),
          onclone: (doc) => {
            doc.documentElement.classList.remove('dc-cap-picking');
            doc.querySelectorAll('.dc-cap-picked').forEach((x) => x.classList.remove('dc-cap-picked'));
            const root = doc.querySelector(`[data-dc-cap="${capId}"]`);
            if (!root) return;
            root.classList.add('dc-capture-stage');
            root.style.width = `${rowWidth}px`;
            root.style.margin = '0';
            if (computedFont) root.style.fontFamily = computedFont;
            root.style.fontWeight = computedWeight;
            if (dlgTint && dlgTint !== 'transparent') {
              root.querySelectorAll('.dlg-quote').forEach((q) => {
                q.style.backgroundColor = dlgTint;
                if (dlgInk) q.style.color = dlgInk;
                q.style.boxShadow = 'none';
              });
            }
            root.querySelectorAll(SKIP_SELECTOR).forEach((el) => el.remove());
            root.querySelectorAll('img').forEach((img) => {
              const src = img.currentSrc || img.src;
              const dataUrl = inlinedMap.get(src);
              if (dataUrl) {
                img.removeAttribute('srcset');
                img.src = dataUrl;
              } else if (stripUninlined && /^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
                img.remove();
              }
            });
          },
        });
      } finally {
        g.removeAttribute('data-dc-cap');
      }
    }

    function chunkRows(list, maxCssH = MAX_CSS_HEIGHT) {
      const out = [];
      let cur = [];
      let h = 0;
      for (const g of list) {
        const gh = Math.max(40, g.getBoundingClientRect().height);
        if (cur.length && h + gh > maxCssH) {
          out.push(cur);
          cur = [];
          h = 0;
        }
        cur.push(g);
        h += gh;
      }
      if (cur.length) out.push(cur);
      return out;
    }

    async function shoot(mode = 'save', opts = {}) {
      if (busy) return null;
      const ordered = inConversationOrder(Array.from(picked));
      if (!ordered.length) return null;

      let h2c;
      try {
        h2c = await ensureHtml2CanvasLoaded();
      } catch (err) {
        setMsg('캡처 도구를 불러오지 못했어요', err.message || '네트워크 연결을 확인해 주세요');
        return { ok: false, error: err.message };
      }

      busy = true;
      renderBar();
      document.documentElement.classList.remove('dc-cap-picking');

      try {
        const bg = resolveChatBackground();
        const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio || 2));
        const PAD = 28;
        const GAP = 22;
        setMsg('글꼴과 이미지를 준비하고 있어요…');
        const { inlinedMap } = await prepareFontsAndImages(ordered);
        const parts = chunkRows(ordered, Number(opts.maxCssHeight) || MAX_CSS_HEIGHT);

        if (mode === 'copy' && parts.length > 1) {
          setMsg(
            `길이가 길어 <b>${parts.length}장</b>으로 나뉘어요`,
            '클립보드에는 1장만 복사할 수 있어요 · 오른쪽 「이미지 저장」으로 나눠 받아 주세요'
          );
          return { ok: false, reason: 'multi_page_copy', pageCount: parts.length };
        }

        const blobs = [];
        const pageMeta = [];
        let done = 0;
        for (const part of parts) {
          const buildPartBlob = async (stripUninlined) => {
            const canvases = [];
            for (const g of part) {
              if (!stripUninlined) setMsg(`이미지 그리는 중 (${++done}/${ordered.length})`);
              canvases.push(await renderRowCanvas(h2c, g, scale, bg, inlinedMap, stripUninlined));
            }
            const maxW = Math.max(...canvases.map((c) => c.width));
            const outW = Math.round(maxW + PAD * 2 * scale);
            const outH = Math.round(
              canvases.reduce((acc, c) => acc + c.height, 0) + (PAD * 2 + GAP * Math.max(0, canvases.length - 1)) * scale
            );
            const out = document.createElement('canvas');
            out.width = outW;
            out.height = outH;
            const cx = out.getContext('2d');
            cx.fillStyle = bg;
            cx.fillRect(0, 0, outW, outH);
            let y = Math.round(PAD * scale);
            for (const c of canvases) {
              // 각 메시지 행이 원래 전체 폭으로 찍히므로 좌측 패딩 기준으로 정렬 (우측 사용자 말풍선은 내부 우측 정렬 유지)
              cx.drawImage(c, Math.round(PAD * scale), y);
              y += c.height + Math.round(GAP * scale);
            }
            const blob = await new Promise((res, rej) => {
              try {
                out.toBlob((b) => (b ? res(b) : rej(new Error('PNG 변환 실패'))), 'image/png');
              } catch (taintErr) {
                rej(taintErr);
              }
            });
            return { blob, width: outW, height: outH };
          };

          let built;
          try {
            built = await buildPartBlob(false);
          } catch (_) {
            // 외부 CORS 차단 이미지로 캔버스 오염 시 해당 외부 이미지만 제외하고 재시도
            built = await buildPartBlob(true);
          }
          blobs.push(built.blob);
          pageMeta.push({ width: built.width, height: built.height, bytes: built.blob.size });
        }

        const resultInfo = {
          ok: true,
          mode,
          selectedCount: ordered.length,
          orderedTurnRoles: ordered.map((g) => `${g.dataset.turnIdx}:${g.classList.contains('user') ? 'user' : 'assistant'}`),
          pageCount: blobs.length,
          pages: pageMeta,
          blobs,
        };
        api.lastResult = resultInfo;

        if (mode === 'copy') {
          if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
            setMsg('이 브라우저에서 이미지 클립보드 복사가 제한되어 있어요', '오른쪽 「이미지 저장」을 눌러 PNG 파일로 저장해 주세요');
            return { ...resultInfo, ok: false, reason: 'clipboard_unsupported' };
          }
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobs[0] })]);
            setMsg('<b>클립보드에 복사했어요</b>', '붙여 넣을 곳에서 Ctrl+V (또는 붙여넣기)');
          } catch (clipErr) {
            setMsg(
              '클립보드 복사 권한이 차단되었어요',
              `원인: ${String(clipErr?.message || '브라우저 권한 제한').slice(0, 48)} · 「이미지 저장」을 이용해 주세요`
            );
            return { ...resultInfo, ok: false, reason: 'clipboard_denied' };
          }
        } else if (!opts.skipDownload) {
          const rawTitle = (document.getElementById('chatRoomStoryTitle')?.textContent || document.title || '디어리스트챗')
            .replace(/[\\/:*?"<>|]/g, ' ')
            .trim() || '디어리스트챗';
          const d = new Date();
          const pad2 = (n) => String(n).padStart(2, '0');
          const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
          for (let i = 0; i < blobs.length; i++) {
            if (i > 0) await new Promise((r) => setTimeout(r, 360));
            const fname = `${rawTitle} ${stamp}${blobs.length > 1 ? ` (${i + 1})` : ''}.png`;
            downloadBlob(blobs[i], fname);
          }
          setMsg(`<b>이미지 저장 완료</b>${blobs.length > 1 ? ` (${blobs.length}장)` : ''}`, '다운로드 폴더를 확인해 주세요');
        }
        return resultInfo;
      } catch (err) {
        setMsg('캡처하지 못했어요', String(err?.message || err).slice(0, 76));
        return { ok: false, error: String(err?.message || err) };
      } finally {
        busy = false;
        if (bar) {
          document.documentElement.classList.add('dc-cap-picking');
          const n = Array.from(picked).filter((g) => g.isConnected).length;
          bar.querySelectorAll('[data-need]').forEach((b) => { b.disabled = n === 0; });
          bar.querySelectorAll('[data-a="visible"]').forEach((b) => { b.disabled = false; });
        }
      }
    }

    function start(roomId = '') {
      if (bar) {
        renderBar();
        return true;
      }
      const rows = groups();
      if (!rows.length) return false;
      ensureStyle();
      activeRoomSnapshot = String(roomId || '');
      bar = document.createElement('div');
      bar.id = 'dc-capbar';
      bar.innerHTML = `
        <div class="dc-cap-msg"></div>
        <div class="dc-cap-acts">
          <button type="button" class="dc-cap-btn" data-a="visible">보이는 것 모두</button>
          <span class="dc-cap-sep"></span>
          <button type="button" class="dc-cap-btn" data-a="cancel">닫기</button>
          <button type="button" class="dc-cap-btn" data-a="copy" data-need>복사</button>
          <button type="button" class="dc-cap-btn key" data-a="save" data-need>이미지 저장</button>
        </div>`;
      bar.addEventListener('click', (e) => {
        const act = e.target.closest('[data-a]')?.dataset.a;
        if (act === 'cancel') stop();
        else if (act === 'visible') pickVisible();
        else if (act === 'copy') shoot('copy');
        else if (act === 'save') shoot('save');
      });
      document.body.appendChild(bar);
      document.documentElement.classList.add('dc-cap-picking');
      document.addEventListener('click', onClickCapture, true);
      document.addEventListener('mousedown', onMouseDownCapture, true);
      window.addEventListener('keydown', onKeyDownCapture, true);
      renderBar();
      return true;
    }

    function stop() {
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('mousedown', onMouseDownCapture, true);
      window.removeEventListener('keydown', onKeyDownCapture, true);
      try { window.getSelection()?.removeAllRanges(); } catch (_) {}
      document.documentElement.classList.remove('dc-cap-picking');
      picked.forEach((g) => g.classList.remove('dc-cap-picked'));
      picked.clear();
      lastPickedEl = null;
      busy = false;
      activeRoomSnapshot = '';
      if (bar) {
        bar.remove();
        bar = null;
      }
    }

    function stopIfRoomChanged(nextRoomId = '') {
      if (!bar) return;
      if (!nextRoomId || (activeRoomSnapshot && activeRoomSnapshot !== String(nextRoomId))) {
        stop();
      }
    }

    const api = {
      start,
      stop,
      stopIfRoomChanged,
      isActive: () => Boolean(bar),
      getPickedCount: () => Array.from(picked).filter((g) => g.isConnected).length,
      pickVisible,
      shoot,
      lastResult: null,
    };
    return api;
  })();

  global.DearestFxPainter = {
    checkNaiStatus,
    checkNovelAiAccountStatus,
    buildScenePromptFromTurn,
    generateNaiIllustration,
    WeatherEngine,
    SoundEngine,
    AmbientAudio,
    get Painter() {
      return global.DearestCrackPainter || null;
    },
    buildCrackLibraryBookPayload,
    exportRoomLog,
    sendToCrackLibrary,
    captureElementAsPng,
    SelectiveCapture,
  };
})(window);
