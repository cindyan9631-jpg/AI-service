import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Globe2,
  Copy,
  Check,
  Kanban,
  ArrowRight,
  CheckCircle2,
  BellRing,
  Lightbulb,
  MessageSquareHeart,
  Clock,
  Users,
  TrendingUp,
  Mic,
  Star,
  CalendarClock,
  ShieldCheck,
  Award,
  Send,
  Smartphone,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { GuestMessage } from '../types';
import {
  buildMultilingualReply,
  buildStaffAlertPreview,
  generateHeuristicAnalysis,
  ReplyLanguage,
  ReplyTone,
} from '../utils/sentiment';

interface SmartCopilotViewProps {
  messages: GuestMessage[];
  onSelectMessage: (msg: GuestMessage) => void;
  onUpdateStatus: (
    messageId: string,
    newStatus: 'pending' | 'investigating' | 'action_taken' | 'resolved',
    resolutionNotes?: string,
    compensationApplied?: string
  ) => void;
  onOpenSurvey?: () => void;
  onImportExternalReviews?: (imported: GuestMessage[]) => void;
}

const LANGUAGES: { id: ReplyLanguage; label: string; flag: string }[] = [
  { id: 'zh-TW', label: '繁體中文', flag: 'TW' },
  { id: 'en', label: 'English', flag: 'EN' },
  { id: 'ja', label: '日本語', flag: 'JP' },
  { id: 'ko', label: '한국어', flag: 'KR' },
];

const TONES: { id: ReplyTone; label: string }[] = [
  { id: 'luxury', label: '五星奢華禮賓' },
  { id: 'warm', label: '溫暖親切關懷' },
  { id: 'concise', label: '快速精簡告知' },
  { id: 'apology', label: '主管親自致歉' },
];

const EXTENSION_IDEAS = [
  {
    icon: Mic,
    tag: '語音 AI',
    title: '房內電話語音即時情緒辨識',
    desc: '串接 Whisper 語音轉文字＋語調分析，旅客打電話到總機語氣急促時，系統自動在螢幕跳出紅色警示與安撫話術。',
    impact: '攔截電話客訴 +40%',
    phase: 'V2 推薦',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
  {
    icon: Star,
    tag: '外部輿情',
    title: 'Google / Booking / Agoda 評論整合雷達',
    desc: '每日自動同步外部訂房平台評論，將「房內發霉」「隔音差」等關鍵詞歸入同一份部門改善排行榜，避免負評擴散。',
    impact: '1 星負評降低 65%',
    phase: 'V2 推薦',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    icon: CalendarClock,
    tag: '主動關懷',
    title: '離店前 2 小時黃金微問卷',
    desc: '退房前透過 LINE 自動發送 10 秒情緒溫度計（1-5 臉譜），分數 ≤ 3 顆星立刻通知值班副理趁旅客離開前當面挽回。',
    impact: '挽回率提升至 92%',
    phase: '立即可做',
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  },
  {
    icon: ShieldCheck,
    tag: '風險預測',
    title: '入住前客訴風險預警標籤',
    desc: '結合歷史入住紀錄、西曬房型、節假日排隊尖峰預測，在旅客還沒開口抱怨前先預冷空調、預備長輩友善通道。',
    impact: '預防性滿意度 +22%',
    phase: 'V3 進階',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  },
  {
    icon: Users,
    tag: '跨部門協作',
    title: '房務／工程 PMS 雙向自動派工',
    desc: '偵測到「冷氣不冷」自動建立工程工單、「毛巾污漬」自動指派房務領班，完成後拍照回傳並更新雷達狀態。',
    impact: '平均處理時間 -55%',
    phase: 'V2 推薦',
    color: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  },
  {
    icon: Award,
    tag: '正向激勵',
    title: '員工服務表揚與紅利牆',
    desc: '情緒雷達不只能抓負評！當旅客提到某位櫃檯或房務人員貼心服務時，自動計入「暖心英雄榜」作為績效加分依據。',
    impact: '員工留任與士氣 ↑',
    phase: '立即可做',
    color: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
  },
];

export const SmartCopilotView: React.FC<SmartCopilotViewProps> = ({
  messages,
  onSelectMessage,
  onUpdateStatus,
  onOpenSurvey,
  onImportExternalReviews,
}) => {
  const [selectedId, setSelectedId] = useState<string>(messages[0]?.id || '');
  const [lang, setLang] = useState<ReplyLanguage>('zh-TW');
  const [tone, setTone] = useState<ReplyTone>('luxury');
  const [copiedReply, setCopiedReply] = useState(false);
  const [copiedPush, setCopiedPush] = useState(false);
  const [copiedSurveyUrl, setCopiedSurveyUrl] = useState(false);
  const [importedNotice, setImportedNotice] = useState<string | null>(null);
  const [roleLens, setRoleLens] = useState<'frontdesk' | 'manager' | 'guest'>('frontdesk');

  const surveyUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?view=survey` : '/?view=survey';

  const handleCopySurveyUrl = () => {
    navigator.clipboard.writeText(surveyUrl);
    setCopiedSurveyUrl(true);
    setTimeout(() => setCopiedSurveyUrl(false), 1800);
  };

  const handleSyncExternalReviews = () => {
    if (!onImportExternalReviews) return;
    const samples: Omit<GuestMessage, 'analysis'>[] = [
      {
        id: 'ext-google-01',
        guestId: 'ext-1',
        guestName: '周子軒（Google 評論）',
        roomNumber: '0912',
        channel: '問卷即時填寫',
        text: '退房排隊等了快 30 分鐘，後面要趕高鐵真的很焦慮，希望尖峰時段能多開快速退房櫃檯。',
        createdAt: '剛剛（Google 匯入）',
        timestamp: Date.now(),
        status: 'pending',
      },
      {
        id: 'ext-booking-02',
        guestId: 'ext-2',
        guestName: 'Kenji Sato（Booking.com）',
        roomNumber: '1604',
        channel: '問卷即時填寫',
        text: '早餐咖啡和熱食補充非常快，櫃檯人員非常親切貼心，海景房間也非常乾淨舒服，下次還會再來！',
        createdAt: '剛剛（Booking 匯入）',
        timestamp: Date.now(),
        status: 'resolved',
      },
      {
        id: 'ext-agoda-03',
        guestId: 'ext-3',
        guestName: '林佳穎（Agoda 評論）',
        roomNumber: '1107',
        channel: '問卷即時填寫',
        text: '半夜浴室熱水忽冷忽熱而且蓮蓬頭漏水，打去總機等了一陣子才有人接聽。',
        createdAt: '剛剛（Agoda 匯入）',
        timestamp: Date.now(),
        status: 'pending',
      },
    ];
    const enriched: GuestMessage[] = samples.map((s) => ({
      ...s,
      analysis: generateHeuristicAnalysis(s.text),
    }));
    onImportExternalReviews(enriched);
    setImportedNotice('已同步 Google / Booking.com / Agoda 共 3 則最新評論至雷達與統計中心！');
    setTimeout(() => setImportedNotice(null), 4000);
  };

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) || messages[0],
    [messages, selectedId]
  );

  const generatedReply = useMemo(
    () => (selectedMessage ? buildMultilingualReply(selectedMessage, lang, tone) : ''),
    [selectedMessage, lang, tone]
  );

  const pushPreview = useMemo(
    () => (selectedMessage ? buildStaffAlertPreview(selectedMessage) : ''),
    [selectedMessage]
  );

  const pendingList = messages.filter((m) => m.status === 'pending' && m.analysis?.alertLevel !== 'green');
  const inProgressList = messages.filter(
    (m) => m.status === 'investigating' || m.status === 'action_taken'
  );
  const resolvedList = messages.filter((m) => m.status === 'resolved');

  const handleCopy = (text: string, type: 'reply' | 'push') => {
    navigator.clipboard.writeText(text);
    if (type === 'reply') {
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 1800);
    } else {
      setCopiedPush(true);
      setTimeout(() => setCopiedPush(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro & Role Perspective Switcher */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <Lightbulb className="w-4 h-4" /> AI 延伸模組 · 智慧協作與創新想法
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white mt-1">
            多語系安撫助手 × 跨部門派工看板 × 未來擴充藍圖
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            從「偵測到負面情緒」更進一步延伸到實際落地：跨國旅客多語系回覆、即時 LINE 員工警報推播、視覺化派工看板，以及下階段可擴充的創新功能。
          </p>
        </div>

        {/* Role Lens */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs shrink-0 self-start">
          {[
            { id: 'frontdesk' as const, label: '櫃檯／客服' },
            { id: 'manager' as const, label: '旅館主管' },
            { id: 'guest' as const, label: '旅客視角' },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setRoleLens(r.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                roleLens === r.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Role Insight Strip */}
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
        <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 font-bold shrink-0 w-fit">
          {roleLens === 'frontdesk'
            ? '櫃檯／客服人員視角'
            : roleLens === 'manager'
            ? '旅館主管視角'
            : '旅客體驗視角'}
        </span>
        <span className="text-amber-100 leading-relaxed">
          {roleLens === 'frontdesk' &&
            '強調「秒懂怎麼回、快速接單」：看到推播立刻複製多語系同理心話術，並一鍵把案件推進跨部門處置流程，不怕繁忙時說錯話。'}
          {roleLens === 'manager' &&
            '強調「全館視野與責任追蹤」：透過派工看板監控哪一區、哪個部門尚有逾期紅燈案件，並利用未來擴充藍圖規劃導入 PMS 與外部輿情整合。'}
          {roleLens === 'guest' &&
            '強調「被即時理解與重視」：不用重複向多位員工說明困擾，發出訊息 5-10 分鐘內即可收到母語（繁中／英／日／韓）溫暖回應與貼心補償。'}
        </span>
      </div>

      {/* Quick Live Prototypes: Guest Survey URL & External Review Sync */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/25 to-slate-900 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4" /> 旅客手機端 10 秒微問卷（獨立網址）
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
              已上線可用
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            可放在房內 QR Code 或退房前 2 小時 LINE 推播中，旅客送出後將直接觸發後台雷達警示。
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="flex-1 min-w-0 truncate px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-amber-200">
              {surveyUrl}
            </code>
            <button
              onClick={handleCopySurveyUrl}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
            >
              {copiedSurveyUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSurveyUrl ? '已複製' : '複製'}
            </button>
            {onOpenSurvey && (
              <button
                onClick={onOpenSurvey}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                開啟
              </button>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/20 to-slate-900 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Star className="w-4 h-4" /> 外部輿情同步模擬（Google / Booking / Agoda）
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
              可互動展示
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            一鍵模擬抓回三大訂房平台的最新評論，自動完成 AI 情緒歸類並寫入雷達、樓層熱區與報表統計。
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSyncExternalReviews}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              一鍵同步 3 則外部平台評論
            </button>
            {importedNotice && (
              <span className="text-[11px] text-emerald-300 font-medium">{importedNotice}</span>
            )}
          </div>
        </div>
      </div>

      {/* Multilingual Reply Generator + Staff Push Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Multilingual Empathy Generator */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-amber-400" /> AI 多語系同理心回覆生成器
            </h3>
            <select
              value={selectedMessage?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500 max-w-full sm:max-w-[240px]"
            >
              {messages.map((m) => (
                <option key={m.id} value={m.id}>
                  Room {m.roomNumber} · {m.guestName} ({m.analysis?.category || '諮詢'})
                </option>
              ))}
            </select>
          </div>

          {selectedMessage && (
            <>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                <span className="text-slate-500 mr-1">旅客原文：</span>「{selectedMessage.text}」
              </div>

              {/* Language & Tone Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-400">目標回覆語言：</span>
                  <div className="flex flex-wrap gap-1.5">
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setLang(item.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs border transition-all cursor-pointer ${
                          lang === item.id
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/40'
                        }`}
                      >
                        <span className="font-mono text-[10px] mr-1 opacity-80">{item.flag}</span>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-400">溝通語氣策略：</span>
                  <div className="flex flex-wrap gap-1.5">
                    {TONES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTone(t.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs border transition-all cursor-pointer ${
                          tone === t.id
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-semibold'
                            : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Output Box */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-950/25 to-slate-950 border border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <MessageSquareHeart className="w-3.5 h-3.5" /> 建議立即發送之回覆草稿
                  </span>
                  <button
                    onClick={() => handleCopy(generatedReply, 'reply')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    {copiedReply ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedReply ? '已複製' : '複製回覆'}</span>
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {generatedReply}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Right: LINE / Staff Push Alert Card Preview */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <BellRing className="w-4 h-4 text-emerald-400" /> 員工即時推播通知預覽
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
              LINE Notify / Slack
            </span>
          </div>

          <div className="rounded-xl bg-[#0b141a] border border-emerald-500/25 p-4 space-y-3 font-sans">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-800/80">
              <span className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <Send className="w-3.5 h-3.5" />
              </span>
              <div>
                <div className="text-xs font-bold text-white">旅館值班警報機器人</div>
                <div className="text-[10px] text-slate-400">即時同步至櫃檯 / 房務 / 工程群組</div>
              </div>
            </div>
            <pre className="text-[11px] sm:text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans bg-slate-900/70 p-3 rounded-lg border border-slate-800">
              {pushPreview}
            </pre>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                onClick={() => handleCopy(pushPreview, 'push')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-colors"
              >
                {copiedPush ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPush ? '已複製推播內容' : '複製通知訊息'}</span>
              </button>
              {selectedMessage && (
                <button
                  onClick={() => onSelectMessage(selectedMessage)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <span>開啟案件處置</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Kanban Dispatch Board */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Kanban className="w-4 h-4 text-amber-400" /> 跨部門主動關懷派工看板 (Kanban)
          </h3>
          <span className="text-xs text-slate-400">
            點擊卡片按鈕可快速推進處理狀態，並即時同步雲端儲存
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Column 1: Pending */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-red-500/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-red-400">待主動關懷</span>
              <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-mono">
                {pendingList.length}
              </span>
            </div>
            {pendingList.length === 0 ? (
              <div className="text-[11px] text-slate-500 py-6 text-center">目前無待處理案件</div>
            ) : (
              pendingList.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-red-500/40 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white">Room {m.roomNumber}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-300 font-mono">
                      風險 {m.analysis?.riskScore}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 font-medium">{m.guestName} · {m.analysis?.category}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" />
                    <span>{m.analysis?.department} · SLA {m.analysis?.slaMinutes}分</span>
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      onClick={() => onUpdateStatus(m.id, 'investigating')}
                      className="flex-1 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold cursor-pointer"
                    >
                      接單處置 →
                    </button>
                    <button
                      onClick={() => onSelectMessage(m)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      詳情
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Column 2: In Progress */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-amber-500/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-amber-400">跨部門處置中</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                {inProgressList.length}
              </span>
            </div>
            {inProgressList.length === 0 ? (
              <div className="text-[11px] text-slate-500 py-6 text-center">尚無處置中案件</div>
            ) : (
              inProgressList.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/40 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-white">Room {m.roomNumber}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      處理中
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 font-medium">{m.guestName} · {m.analysis?.category}</div>
                  <div className="text-[11px] text-slate-500">
                    負責：{m.assignedStaff?.name || m.analysis?.department}
                  </div>
                  <div className="flex gap-1.5 pt-1">
                    <button
                      onClick={() =>
                        onUpdateStatus(
                          m.id,
                          'resolved',
                          `已於派工看板確認完成主動關懷並獲旅客正面回饋。`,
                          m.analysis?.compensationOption
                        )
                      }
                      className="flex-1 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      標記結案 ✓
                    </button>
                    <button
                      onClick={() => onSelectMessage(m)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      詳情
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Column 3: Resolved */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-emerald-500/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-emerald-400">已滿意結案</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                {resolvedList.length}
              </span>
            </div>
            {resolvedList.length === 0 ? (
              <div className="text-[11px] text-slate-500 py-6 text-center">尚無結案紀錄</div>
            ) : (
              resolvedList.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMessage(m)}
                  className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 space-y-1.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-slate-200">Room {m.roomNumber}</span>
                    <span className="text-[10px] inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> 已結案
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">{m.guestName} · {m.analysis?.category}</div>
                  <div className="text-[11px] text-slate-500 line-clamp-1">
                    {m.resolutionNotes || '已完成主動關懷並紀錄存檔'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Innovation Roadmap Ideas Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> 系統延伸創新藍圖（可作為專題報告或下一版亮點）
          </h3>
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> 6 大高價值擴充方向
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXTENSION_IDEAS.map((idea, idx) => {
            const Icon = idea.icon;
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 transition-all space-y-3 flex flex-col"
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${idea.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {idea.tag}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                    {idea.phase}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">{idea.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed flex-1">{idea.desc}</p>
                <div className="pt-2 border-t border-slate-800/80 text-[11px] font-semibold text-emerald-400">
                  預期效益：{idea.impact}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
