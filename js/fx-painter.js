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
    let activeKind = 'off'; // off | rain | snow | petal | firefly | leaf | bokeh
    let particles = [];

    function detectWeatherFromText(text) {
      const t = String(text || '').slice(0, 600);
      if (/폭설|진눈깨비|눈보라|첫눈|함박눈|\(눈\)/.test(t)) return 'snow';
      if (/폭우|소나기|장대비|빗줄기|빗소리|\(비\)/.test(t)) return 'rain';
      if (/벚꽃|꽃잎/.test(t)) return 'petal';
      if (/단풍|낙엽/.test(t)) return 'leaf';
      if (/반딧불|별빛|심야|한밤/.test(t)) return 'firefly';
      return 'off';
    }

    function spawnParticles(w, h, kind) {
      const count = kind === 'rain' ? 75 : kind === 'snow' ? 55 : 34;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: kind === 'bokeh' ? 10 + Math.random() * 24 : 1.8 + Math.random() * 3.5,
        vx: kind === 'rain' ? -1.2 : (Math.random() - 0.5) * 0.8,
        vy: kind === 'rain' ? 11 + Math.random() * 6 : kind === 'firefly' || kind === 'bokeh' ? -0.35 - Math.random() * 0.5 : 0.9 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function loop() {
      if (!canvas || !ctx || activeKind === 'off') return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.phase += 0.025;
        p.x += p.vx + (activeKind !== 'rain' ? Math.sin(p.phase) * 0.45 : 0);
        p.y += p.vy;

        if (p.y > h + 24) { p.y = -16; p.x = Math.random() * w; }
        if (p.y < -24) { p.y = h + 16; p.x = Math.random() * w; }
        if (p.x > w + 24) p.x = -16;
        if (p.x < -24) p.x = w + 16;

        ctx.save();
        if (activeKind === 'rain') {
          ctx.strokeStyle = 'rgba(150, 195, 255, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.6, p.y + p.vy * 1.3);
          ctx.stroke();
        } else if (activeKind === 'snow') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'petal') {
          ctx.fillStyle = 'rgba(255, 183, 205, 0.52)';
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.6, p.r * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'leaf') {
          ctx.fillStyle = 'rgba(226, 125, 62, 0.46)';
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.7, p.r, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'firefly') {
          const alpha = 0.2 + ((Math.sin(p.phase * 1.8) + 1) / 2) * 0.55;
          ctx.fillStyle = `rgba(255, 236, 145, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeKind === 'bokeh') {
          ctx.fillStyle = 'rgba(130, 180, 255, 0.08)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(loop);
    }

    function normalizeWeatherKind(k) {
      if (k === 'petals') return 'petal';
      if (k === 'fireflies') return 'firefly';
      if (k === 'leaves') return 'leaf';
      return k || 'off';
    }

    function setEffect(canvasEl, kind, latestSceneText = '') {
      canvas = canvasEl;
      if (!canvas) return;
      cancelAnimationFrame(rafId);
      const resolved = kind === 'auto' ? detectWeatherFromText(latestSceneText) : normalizeWeatherKind(kind);
      activeKind = resolved || 'off';
      ctx = canvas.getContext('2d');
      const rect = canvas.parentElement?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };
      canvas.width = Math.max(320, Math.floor(rect.width));
      canvas.height = Math.max(320, Math.floor(rect.height));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (activeKind === 'off') return;
      spawnParticles(canvas.width, canvas.height, activeKind);
      rafId = requestAnimationFrame(loop);
    }

    return { setEffect, detectWeatherFromText };
  })();

  // 순수 WebAudio 환경 효과음 + 커스텀 오디오 BGM 플레이어 (외부 링크 깨짐 0%, iOS 완벽 호환)
  const SoundEngine = (() => {
    let audioCtx = null;
    let noiseNode = null;
    let gainNode = null;
    let htmlAudio = null;
    let currentPreset = 'off';

    function stopAll() {
      currentPreset = 'off';
      if (noiseNode) {
        try { noiseNode.stop(); noiseNode.disconnect(); } catch (_) {}
        noiseNode = null;
      }
      if (htmlAudio) {
        try { htmlAudio.pause(); } catch (_) {}
      }
    }

    function setVolume(volume = 0.35) {
      const clamped = Math.min(1, Math.max(0.02, Number(volume) || 0.35));
      if (gainNode && audioCtx) {
        try {
          gainNode.gain.setTargetAtTime(Math.min(0.85, clamped), audioCtx.currentTime, 0.04);
        } catch (_) {
          gainNode.gain.value = Math.min(0.85, clamped);
        }
      }
      if (htmlAudio) {
        htmlAudio.volume = clamped;
      }
    }

    function playAmbientPreset(preset, volume = 0.25, customUrl = '') {
      stopAll();
      if (!preset || preset === 'off') return;
      const normPreset = preset === 'fireplace' ? 'fire' : preset;
      currentPreset = preset;

      if (normPreset === 'custom' && customUrl) {
        if (!htmlAudio) {
          htmlAudio = new Audio();
          htmlAudio.loop = true;
        }
        htmlAudio.src = customUrl;
        htmlAudio.volume = Math.min(1, Math.max(0.02, volume));
        htmlAudio.play().catch(() => {});
        return;
      }

      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const bufferSize = audioCtx.sampleRate * 3;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const out = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // 부드러운 브라운/핑크 노이즈 합성
        out[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = out[i];
        out[i] *= 3.2;
        if (normPreset === 'fire' && Math.random() < 0.0012) {
          out[i] += (Math.random() * 2 - 1) * 0.9; // 장작 타닥거림
        } else if (normPreset === 'cafe' && Math.random() < 0.0005) {
          out[i] += (Math.random() * 2 - 1) * 0.35; // 잔잔한 실내 잔향
        }
      }

      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      if (normPreset === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 950;
        filter.Q.value = 0.55;
      } else if (normPreset === 'fire') {
        filter.type = 'lowpass';
        filter.frequency.value = 520;
      } else if (normPreset === 'cafe') {
        filter.type = 'bandpass';
        filter.frequency.value = 460;
        filter.Q.value = 0.7;
      } else {
        // 밤바람 / 실내 정적
        filter.type = 'lowpass';
        filter.frequency.value = 340;
      }

      gainNode = audioCtx.createGain();
      gainNode.gain.value = Math.min(0.85, Math.max(0.02, Number(volume) || 0.25));

      src.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      src.start();
      noiseNode = src;
    }

    return { playAmbientPreset, stopAll, setVolume, getCurrent: () => currentPreset };
  })();

  const AmbientAudio = {
    play: (preset, volume = 0.35, customUrl = '') => SoundEngine.playAmbientPreset(preset, volume, customUrl),
    stop: () => SoundEngine.stopAll(),
    setVolume: (volume) => SoundEngine.setVolume(volume),
    getCurrent: () => SoundEngine.getCurrent(),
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

  // 대화 카드 이미지 캡처 (html2canvas 지연 로드)
  async function captureElementAsPng(targetEl, filename = '디어리스트챗_캡처.png') {
    if (!global.html2canvas) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        s.onload = resolve;
        s.onerror = () => reject(new Error('캡처 라이브러리를 불러오지 못했어요.'));
        document.head.appendChild(s);
      });
    }
    const canvas = await global.html2canvas(targetEl, {
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--chat-bg').trim() || '#161618',
      scale: Math.min(2, window.devicePixelRatio || 2),
      useCORS: true,
    });
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('캡처 이미지를 생성하지 못했어요.');
    await shareOrDownloadBlob(blob, filename, '대화 캡처');
  }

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
  };
})(window);
