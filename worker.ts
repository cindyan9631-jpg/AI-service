import { generateHeuristicAnalysis } from './src/utils/sentiment';

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  STATE_KV?: {
    get: (key: string) => Promise<string | null>;
    put: (key: string, value: string) => Promise<void>;
  };
  GEMINI_API_KEY?: string;
}

const KV_MESSAGES_KEY = 'emotion_radar_messages_v1';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: JSON_HEADERS });
    }

    // GET /api/health
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        service: 'ai-hotel-emotion-radar',
        kvConnected: Boolean(env.STATE_KV),
        aiEngine: env.GEMINI_API_KEY ? 'gemini-2.5-flash' : 'heuristic-engine',
        timestamp: new Date().toISOString(),
      });
    }

    // GET /api/messages
    if (url.pathname === '/api/messages' && request.method === 'GET') {
      if (!env.STATE_KV) {
        return jsonResponse({ success: true, source: 'none', messages: null });
      }
      try {
        const raw = await env.STATE_KV.get(KV_MESSAGES_KEY);
        const messages = raw ? JSON.parse(raw) : null;
        return jsonResponse({ success: true, source: 'kv', messages });
      } catch (err: any) {
        return jsonResponse({ success: false, error: err?.message || 'KV read error' }, 500);
      }
    }

    // POST /api/messages
    if (url.pathname === '/api/messages' && request.method === 'POST') {
      if (!env.STATE_KV) {
        return jsonResponse({ success: false, error: 'STATE_KV not configured' }, 200);
      }
      try {
        const body: any = await request.json();
        if (!Array.isArray(body?.messages)) {
          return jsonResponse({ success: false, error: 'messages array is required' }, 400);
        }
        // Cap stored records to keep KV payload compact
        const trimmed = body.messages.slice(0, 100);
        await env.STATE_KV.put(KV_MESSAGES_KEY, JSON.stringify(trimmed));
        return jsonResponse({ success: true, count: trimmed.length });
      } catch (err: any) {
        return jsonResponse({ success: false, error: err?.message || 'KV write error' }, 500);
      }
    }

    // POST /api/analyze-sentiment
    if (url.pathname === '/api/analyze-sentiment' && request.method === 'POST') {
      try {
        const body: any = await request.json();
        const { message, guestName, roomNumber, channel } = body || {};

        if (!message || typeof message !== 'string') {
          return jsonResponse({ error: 'Message is required' }, 400);
        }

        if (env.GEMINI_API_KEY) {
          try {
            const prompt = `你是一個奢華國際五星級飯店的「AI 情緒雷達與顧客滿意度預警系統」首席分析專家。
請針對以下旅客留言/對話進行深度情緒與問題辨識，並給出專業結構化分析：

旅客姓名：${guestName || '未指定'}
房間號碼：${roomNumber || '未指定'}
通訊管道：${channel || '線上即時客服'}
旅客訊息內容：
"""
${message}
"""

請以純 JSON 格式回應，包含以下欄位：
1. sentiment: 主要情緒，可為 "開心" | "平靜" | "焦慮" | "不滿" | "憤怒"
2. sentimentEnglish: "Delighted" | "Satisfied" | "Anxious" | "Disappointed" | "Frustrated"
3. riskScore: 0 到 100 的負面情緒/客訴爆發風險指數 (0為極度開心，100為嚴重危機)
4. alertLevel: 警示等級 "green" | "yellow" | "orange" | "red"
5. radarScores: { urgency, dissatisfaction, anxiety, patience, satisfaction } (各 0-100 分)
6. category: "等待時間" | "房間清潔" | "設備故障" | "服務態度" | "噪音環境" | "餐飲品質" | "正面好評" | "其他諮詢"
7. department: "櫃檯客務部" | "房務部" | "工程維修部" | "餐飲部" | "禮賓車隊" | "當值大廳經理"
8. rootCause: 一句話根本原因
9. keyPhrases: 2-4 個關鍵詞陣列
10. suggestedAction: 即時處理建議 (30-50字)
11. empathyScript: 同理心安撫開場白話術
12. compensationOption: 建議關懷方案/補償措施
13. slaMinutes: 目標時限 (分鐘)`;

            const geminiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: { responseMimeType: 'application/json' },
                }),
              }
            );

            const geminiData: any = await geminiRes.json();
            const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (rawText) {
              const parsed = JSON.parse(rawText);
              return jsonResponse({ success: true, source: 'gemini-2.5-flash', data: parsed });
            }
          } catch (geminiErr: any) {
            console.warn('Gemini fallback:', geminiErr?.message);
          }
        }

        const fallbackResult = generateHeuristicAnalysis(message);
        return jsonResponse({ success: true, source: 'heuristic-engine', data: fallbackResult });
      } catch (err: any) {
        return jsonResponse({ error: err?.message || 'Internal server error' }, 500);
      }
    }

    // POST /api/generate-report
    if (url.pathname === '/api/generate-report' && request.method === 'POST') {
      try {
        const body: any = await request.json().catch(() => ({}));
        const timeRange = body?.timeRange || '過去7天';
        const stats = body?.stats || {};
        const totalFeedbacks = stats.totalFeedbacks ?? 0;
        const totalAlerts = stats.totalAlerts ?? 0;
        const resolvedAlerts = stats.resolvedAlerts ?? 0;
        const redAlerts = stats.redAlerts ?? 0;
        const orangeAlerts = stats.orangeAlerts ?? 0;
        const yellowAlerts = stats.yellowAlerts ?? 0;
        const recoveryRate = stats.recoveryRate || '0%';
        const avgSatisfaction = stats.avgSatisfaction ?? 0;
        const topCategories: [string, number][] = Array.isArray(stats.topCategories)
          ? stats.topCategories
          : [];

        const topSummary =
          topCategories.length > 0
            ? topCategories
                .map(([name, count], idx) => `${idx + 1}. ${name} (${count} 件)`)
                .join('、')
            : '暫無負面客訴集中項目';

        if (env.GEMINI_API_KEY) {
          try {
            const prompt = `你是一個奢華星級飯店的數位顧客體驗總監。
請根據以下即時情緒雷達統計數據，撰寫一份繁體中文高階主管「服務品質與客訴預防策略摘要報告」：
時間週期：${timeRange}
- 總回饋則數：${totalFeedbacks}
- 預警案件數：${totalAlerts}（已結案 ${resolvedAlerts} 件）
- 待處理：紅燈 ${redAlerts} 件、橙燈 ${orangeAlerts} 件、黃燈 ${yellowAlerts} 件
- 主動關懷結案挽回率：${recoveryRate}
- 平均滿意指數：${avgSatisfaction} 分
- 前三大客訴根因：${topSummary}

請包含：1. 執行摘要 2. 痛點深挖與根因診斷 3. 跨部門改善具體行動方案 4. 下一階段延伸建議。`;

            const geminiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                }),
              }
            );

            const geminiData: any = await geminiRes.json();
            const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (rawText) {
              return jsonResponse({ success: true, source: 'gemini-2.5-flash', report: rawText });
            }
          } catch (err: any) {
            console.warn('Gemini report fallback:', err?.message);
          }
        }

        const report = `【AI 旅館情緒雷達・高階主管決策週報】
統計週期：${timeRange}

■ 執行摘要 (Executive Summary)
本週期情緒雷達累計監控 ${totalFeedbacks} 筆旅客文字回饋與客服互動，平均滿意指數為 ${avgSatisfaction} 分。
預警案件共 ${totalAlerts} 件，其中已完成主動關懷結案 ${resolvedAlerts} 件，挽回率達 ${recoveryRate}。
目前尚待處理：紅色緊急 ${redAlerts} 件、橙色警示 ${orangeAlerts} 件、黃色關注 ${yellowAlerts} 件。

■ 前三大問題根因統計 (Top Root Causes)
${topSummary}

■ 跨部門改善具體行動方案 (Actionable Recommendations)
1. 櫃檯客務部：尖峰時段（15:00-17:00）啟動移動式平板預辦入住與大廳奉茶安撫機制。
2. 工程維修部：於 Check-in 前 1 小時先檢查高樓層與西曬房型空調與水壓狀況。
3. 房務部：落實浴巾備品與床品雙人核檢制，避免衛生問題觸發紅色警示。
4. 餐飲部：用餐尖峰針對逾 20 分鐘未出餐桌位主動關懷並提供彈性外帶方案。

■ 主動關懷延伸藍圖 (Next Steps)
- 整合 LINE 官方客服與 Google Reviews / Booking.com 外部評論。
- 導入離店前 2 小時黃金微問卷，提早攔截退房負評。
- 串接房務／工程工單系統與員工服務表揚紅利機制。

核心概念：讓旅館從被動處理客訴，轉變成主動關心旅客。`;

        return jsonResponse({ success: true, source: 'heuristic-engine', report });
      } catch (err: any) {
        return jsonResponse({ error: err?.message || 'Report generation failed' }, 500);
      }
    }

    // Serve static Vite build assets (SPA fallback handled by wrangler assets config)
    return env.ASSETS.fetch(request);
  },
};
