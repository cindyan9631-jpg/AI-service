import React from 'react';
import { 
  GitPullRequest, 
  ArrowRight, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ShieldCheck, 
  Sparkles, 
  HeartHandshake, 
  TrendingUp, 
  AlertTriangle,
  Zap,
  Users
} from 'lucide-react';

export const WorkflowView: React.FC = () => {
  const sopSteps = [
    {
      num: '01',
      title: '多管道毫秒捕獲',
      subtitle: '即時監聽與語音轉文字',
      desc: '從房內智慧助理、LINE 官方帳號、入住問卷及櫃檯諮詢中，無縫接收旅客文字或語意對話。',
      sla: '< 1 秒',
      icon: Zap,
    },
    {
      num: '02',
      title: 'Gemini 3.8 Flash 深度情緒辨識',
      subtitle: '多維雷達與根因萃取',
      desc: '評估急迫度、焦慮指數、不滿程度與殘存耐心，精準診斷問題根因 (如：排隊過久、空調運轉異音)。',
      sla: '0.3 秒',
      icon: Sparkles,
    },
    {
      num: '03',
      title: '分級警示智慧派工',
      subtitle: '責任部門與值班人員推播',
      desc: '依風險評分自動標記紅/橙/黃燈，秒速通知大廳副理、工程師或房務督導，並鎖定客房房號與 VIP 等級。',
      sla: '< 2 分鐘',
      icon: Users,
    },
    {
      num: '04',
      title: '同理心話術與主動關懷方案',
      subtitle: '第一線親臨或致電溫暖介入',
      desc: '員工採用 AI 推薦之同理心話術開場，攜帶精緻迎賓茶點或無縫換房，化解旅客無助與焦慮。',
      sla: '5 分鐘黃金SLA',
      icon: HeartHandshake,
    },
    {
      num: '05',
      title: '滿意結案與常客 CRM 沉澱',
      subtitle: '將負面危機轉化為五星忠誠',
      desc: '記錄處置細節與旅客反饋，喜好標籤寫入常客資料庫，並將問題匯入主管每週品質改善清單。',
      sla: '持續循環',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/30">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <GitPullRequest className="w-4 h-4" /> 核心管理哲學與服務轉型流程
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            從「被動處理客訴」徹底翻轉為「主動關心旅客」
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            現代旅客面對不適時，往往不願在現場衝突，而是在退房後留下致命的公開差評。AI 旅館情緒雷達讓飯店在旅客情緒尚未沸騰前，提早介入並給予超乎預期的溫暖關懷，使潛在危機轉化為品牌忠誠度。
          </p>
        </div>
      </div>

      {/* Side-by-side Paradigm Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Old Passive Model */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-red-500/30 space-y-4">
          <div className="flex items-center justify-between border-b border-red-500/20 pb-3">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-400" />
              <h3 className="text-base font-bold text-white">過去：被動消極的傳統處理模式</h3>
            </div>
            <span className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-semibold">
              痛點模式
            </span>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-slate-300">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-red-400 font-bold font-mono">01.</span>
              <div>
                <strong className="text-white block mb-0.5">旅客遭遇問題卻默默忍耐</strong>
                Check-in 排隊 40 分鐘或客房設備故障，旅客怕麻煩未主動至櫃檯發飆。
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-red-400 font-bold font-mono">02.</span>
              <div>
                <strong className="text-white block mb-0.5">飯店人員毫不知情</strong>
                前台與主管缺乏情緒雷達，誤以為平安無事，錯過黃金處置時間。
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-red-400 font-bold font-mono">03.</span>
              <div>
                <strong className="text-white block mb-0.5">退房後在 OTA 留下 1 星毀滅差評</strong>
                旅客在 Google Map / TripAdvisor 痛斥服務爛，公關事後發樣板道歉信於事無補。
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300">
            <strong>代價：</strong>品牌聲譽受損、高昂退款成本、流失高價值回頭客。
          </div>
        </div>

        {/* New AI Proactive Model */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 space-y-4 shadow-xl shadow-emerald-950/20">
          <div className="flex items-center justify-between border-b border-emerald-500/20 pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white">現在：AI 情緒雷達主動關懷模式</h3>
            </div>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold">
              主動守護
            </span>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-slate-300">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-emerald-400 font-bold font-mono">01.</span>
              <div>
                <strong className="text-white block mb-0.5">AI 毫秒捕捉微弱負面訊號</strong>
                旅客在客服打下「等很久」或「冷氣吹出來是溫的」，AI 0.3 秒即刻標記風險。
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-emerald-400 font-bold font-mono">02.</span>
              <div>
                <strong className="text-white block mb-0.5">自動推播與同理心話術支援</strong>
                主管收到即時警示，攜帶專屬同理心話術與預先核准之補償方案主動聯繫旅客。
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-emerald-400 font-bold font-mono">03.</span>
              <div>
                <strong className="text-white block mb-0.5">轉化為感動的 5 星讚賞</strong>
                旅客為飯店的主動與敏捷感到驚豔，在評論中主動讚揚員工貼心，成為忠誠回頭客。
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300">
            <strong>效益：</strong>客訴未升級率 91.2%、Google 1星負評減少 78%、提升員工溝通自信。
          </div>
        </div>
      </div>

      {/* Golden 5-Minute Care SOP Flowchart */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              五星級「黃金 5 分鐘主動關懷」標準作業流程 (SOP)
            </h3>
          </div>
          <span className="text-xs text-amber-400 font-mono">全自動閉環系統</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {sopSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3 relative group hover:border-amber-500/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-mono font-bold text-amber-400 text-sm">{step.num}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {step.sla}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="p-1.5 rounded-lg bg-slate-900 text-amber-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-white">{step.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed mt-2">
                    {step.desc}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-900 text-[10px] text-amber-400/80 font-medium">
                  {step.subtitle}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Measurable ROI Impact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-3xl font-extrabold font-mono text-emerald-400">-78%</div>
          <div className="text-xs font-semibold text-white mt-1">外部公開負評率</div>
          <div className="text-[11px] text-slate-400 mt-1">大幅減少 TripAdvisor / Google 1星惡評</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-3xl font-extrabold font-mono text-amber-400">+34%</div>
          <div className="text-xs font-semibold text-white mt-1">常客再訪意願 (NPS)</div>
          <div className="text-[11px] text-slate-400 mt-1">主動關懷創造深刻溫暖記憶</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-3xl font-extrabold font-mono text-blue-400">6.2 分鐘</div>
          <div className="text-xs font-semibold text-white mt-1">平均問題化解時限</div>
          <div className="text-[11px] text-slate-400 mt-1">遠優於傳統人工調查之 45 分鐘</div>
        </div>
      </div>
    </div>
  );
};
