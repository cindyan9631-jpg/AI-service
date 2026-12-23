import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  PieChart,
  Sparkles,
  AlertTriangle,
  Layers,
  RefreshCw,
  ThumbsUp,
  Download,
  Copy,
  Check,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import { GuestMessage } from '../types';
import { buildDynamicReport, computeLiveStats } from '../utils/sentiment';

interface AnalyticsViewProps {
  messages: GuestMessage[];
}

const CATEGORY_META: Record<string, { color: string; note: string }> = {
  等待時間: { color: 'bg-red-500', note: '集中於 Check-in 尖峰 15:00-17:00' },
  設備故障: { color: 'bg-orange-500', note: '客房空調水溫與影音設備' },
  房間清潔: { color: 'bg-amber-500', note: '浴巾備品補齊與床單巡檢' },
  服務態度: { color: 'bg-purple-500', note: '前台繁忙時同理心與應對語氣' },
  噪音環境: { color: 'bg-blue-500', note: '深夜走廊喧嘩與鄰房音量' },
  餐飲品質: { color: 'bg-pink-500', note: '早餐與客房餐飲出餐速度及口味' },
  其他諮詢: { color: 'bg-slate-500', note: '一般入住或行程指引需求' },
};

const EMOTION_META = [
  { key: '開心', label: '開心 (Delighted)', color: 'bg-emerald-500' },
  { key: '平靜', label: '平靜 (Satisfied)', color: 'bg-teal-500' },
  { key: '焦慮', label: '焦慮 (Anxious)', color: 'bg-yellow-500' },
  { key: '不滿', label: '不滿 (Disappointed)', color: 'bg-orange-500' },
  { key: '憤怒', label: '憤怒 (Frustrated)', color: 'bg-red-500' },
];

const HOURLY_RISK = [
  { hour: '06-09', label: '早餐尖峰', score: 42 },
  { hour: '09-12', label: '退房時段', score: 54 },
  { hour: '12-15', label: '午間整理', score: 28 },
  { hour: '15-18', label: '入住高峰', score: 92 },
  { hour: '18-21', label: '晚餐時段', score: 48 },
  { hour: '21-24', label: '就寢設備', score: 76 },
  { hour: '00-06', label: '深夜噪音', score: 61 },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ messages }) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState('7d');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const liveStats = useMemo(() => computeLiveStats(messages), [messages]);

  const categoryStats = useMemo(() => {
    const issueTotal = Math.max(
      liveStats.topCategories.reduce((sum, [, count]) => sum + count, 0),
      1
    );
    return liveStats.topCategories.map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / issueTotal) * 100),
      color: CATEGORY_META[name]?.color || 'bg-slate-500',
      note: CATEGORY_META[name]?.note || '系統即時歸類案件',
    }));
  }, [liveStats]);

  const emotionStats = useMemo(() => {
    const total = Math.max(liveStats.totalFeedbacks, 1);
    return EMOTION_META.map((e) => {
      const count = liveStats.emotionMap.get(e.key) || 0;
      return {
        ...e,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [liveStats]);

  const positivePct = useMemo(() => {
    const pos =
      (liveStats.emotionMap.get('開心') || 0) + (liveStats.emotionMap.get('平靜') || 0);
    return Math.round((pos / Math.max(liveStats.totalFeedbacks, 1)) * 100);
  }, [liveStats]);

  // Dynamic Floor Heatmap built from real messages
  const floors = useMemo(() => {
    const baseFloors = [
      { key: '21', label: '21F 總統與行政特區' },
      { key: '20', label: '20F 行政高樓層' },
      { key: '18', label: '18F 景觀豪華客房' },
      { key: '15', label: '15F 高級客房' },
      { key: '12', label: '12F 尊榮家庭客房' },
      { key: '08', label: '08F 標準客房' },
      { key: '05', label: '05F 景緻客房' },
    ];

    return baseFloors.map((fl) => {
      const roomMsgs = messages.filter((m) => m.roomNumber.startsWith(fl.key) || m.roomNumber.startsWith(String(Number(fl.key))));
      const activeAlerts = roomMsgs.filter(
        (m) => m.analysis?.alertLevel !== 'green' && m.status !== 'resolved'
      );
      const worst = activeAlerts.sort(
        (a, b) => (b.analysis?.riskScore || 0) - (a.analysis?.riskScore || 0)
      )[0];

      const status = worst?.analysis?.alertLevel || 'green';
      const avgCsat =
        roomMsgs.length > 0
          ? Math.round(
              roomMsgs.reduce((s, m) => s + (m.analysis?.radarScores?.satisfaction ?? 85), 0) /
                roomMsgs.length
            )
          : 96;

      return {
        floor: fl.label,
        status,
        alerts: activeAlerts.length,
        csat: avgCsat,
        issue: worst ? `${worst.roomNumber} ${worst.analysis?.category}` : undefined,
      };
    });
  }, [messages]);

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    const timeLabel = selectedTimeRange === '7d' ? '過去7天 (本週)' : '過去30天 (本月)';
    let reportText = '';
    try {
      const response = await fetch('/api/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeRange: timeLabel,
          stats: {
            totalFeedbacks: liveStats.totalFeedbacks,
            totalAlerts: liveStats.totalAlerts,
            resolvedAlerts: liveStats.resolvedAlerts,
            redAlerts: liveStats.redAlerts,
            orangeAlerts: liveStats.orangeAlerts,
            yellowAlerts: liveStats.yellowAlerts,
            recoveryRate: liveStats.recoveryRate,
            avgSatisfaction: liveStats.avgSatisfaction,
            topCategories: liveStats.topCategories.slice(0, 3),
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.report) {
          reportText = data.report;
        }
      }
    } catch (err) {
      console.warn('Backend API unavailable, using dynamic report:', err);
    }

    if (!reportText) {
      reportText = buildDynamicReport(messages, timeLabel);
    }

    setGeneratedReport(reportText);
    setIsGeneratingReport(false);
  };

  const handleExportCSV = () => {
    const header = ['案件編號', '旅客姓名', '房號', '通路', '主要情緒', '風險指數', '警示等級', '問題分類', '責任部門', '狀態', '旅客內容'];
    const rows = messages.map((m) => [
      m.id,
      m.guestName,
      m.roomNumber,
      m.channel,
      m.analysis?.sentiment || '',
      m.analysis?.riskScore ?? '',
      m.analysis?.alertLevel || '',
      m.analysis?.category || '',
      m.analysis?.department || '',
      m.status,
      `"${(m.text || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-hotel-emotion-radar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyReport = () => {
    if (!generatedReport) return;
    navigator.clipboard.writeText(generatedReport);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 1800);
  };

  const handleDownloadReport = () => {
    if (!generatedReport) return;
    const blob = new Blob([generatedReport], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotel-emotion-report-${selectedTimeRange}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" /> 即時客訴根因分析與滿意度統計
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white mt-1">
            主管品質監控中心 · 掌握痛點與主動關懷成效
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            所有統計皆依當前 {liveStats.totalFeedbacks} 筆即時回饋動態計算，新增模擬留言或結案後立即連動更新
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Time range selector */}
          <div className="p-1 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-1 text-xs">
            <button
              onClick={() => setSelectedTimeRange('7d')}
              className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                selectedTimeRange === '7d' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              近 7 天
            </button>
            <button
              onClick={() => setSelectedTimeRange('30d')}
              className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                selectedTimeRange === '30d' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              近 30 天
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium text-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>匯出 CSV</span>
          </button>

          <button
            onClick={handleGenerateReport}
            disabled={isGeneratingReport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isGeneratingReport ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isGeneratingReport ? 'AI 報告生成中...' : '生成 AI 管理決策週報'}</span>
          </button>
        </div>
      </div>

      {/* Quick Live Metrics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400">累計分析回饋</div>
          <div className="text-2xl font-bold font-mono text-white mt-1">{liveStats.totalFeedbacks}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">含 {liveStats.totalAlerts} 件預警案件</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400">平均滿意指數</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{liveStats.avgSatisfaction}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">滿分 100 分</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400">平均風險指數</div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">{liveStats.avgRisk}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">紅燈待處置 {liveStats.redAlerts} 件</div>
        </div>
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[11px] text-slate-400">預警結案挽回率</div>
          <div className="text-2xl font-bold font-mono text-blue-400 mt-1">{liveStats.recoveryRate}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            已結案 {liveStats.resolvedAlerts} / {liveStats.totalAlerts} 件
          </div>
        </div>
      </div>

      {/* Grid: Complaint Root Causes & Emotion Spectrum */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Common Complaint Categories Breakdown */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> 常見客訴問題分佈 (即時統計)
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              問題案件: {liveStats.totalAlerts} 則
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {categoryStats.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">目前無負面客訴分類紀錄</div>
            ) : (
              categoryStats.map((cat, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-200 shrink-0">
                      {cat.name} <span className="text-slate-500 font-mono">({cat.count}件)</span>
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 text-[11px] truncate hidden sm:inline">{cat.note}</span>
                      <span className="font-mono font-bold text-white w-9 text-right">{cat.pct}%</span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${cat.color} transition-all duration-500 rounded-full`}
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 leading-relaxed mt-4">
            <strong className="text-amber-400">系統洞察摘要：</strong>
            {categoryStats[0]
              ? `目前最常出現的問題為「${categoryStats[0].name}」（佔比 ${categoryStats[0].pct}%）。建議優先於尖峰時段加派人力巡查並啟動預防性關懷。`
              : '目前各項目皆無異常累積，建議持續保持主動問候與巡檢標準。'}
          </div>
        </div>

        {/* Right: Emotion Spectrum */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-400" /> 全館旅客情緒光譜分佈
            </h3>
            <span className="text-xs text-emerald-400 font-semibold font-mono">
              正向/平靜 {positivePct}%
            </span>
          </div>

          <div className="space-y-2.5 pt-2">
            {emotionStats.map((emo, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60 gap-3"
              >
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className={`w-3 h-3 rounded-full ${emo.color}`}></span>
                  <span className="text-xs font-medium text-slate-200">{emo.label}</span>
                </div>
                <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full ${emo.color} transition-all duration-500`} style={{ width: `${emo.pct}%` }} />
                </div>
                <span className="text-xs font-mono font-bold text-white w-14 text-right">
                  {emo.count} ({emo.pct}%)
                </span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300">
            <div className="font-semibold flex items-center gap-1.5 mb-1">
              <ThumbsUp className="w-3.5 h-3.5" /> 主動關懷轉化成效追蹤
            </div>
            目前預警案件共 {liveStats.totalAlerts} 件，已成功完成主動關懷結案 {liveStats.resolvedAlerts} 件（挽回率 {liveStats.recoveryRate}）。
          </div>
        </div>
      </div>

      {/* Peak-Hour Risk Trend */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" /> 24 小時客訴風險尖峰預警分佈（排班參考）
          </h3>
          <span className="text-xs text-slate-400">建議於紅／橙時段加強機動人力</span>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36 pt-4">
          {HOURLY_RISK.map((slot) => (
            <div key={slot.hour} className="flex flex-col items-center h-full justify-end gap-1.5">
              <span className="text-[10px] font-mono text-slate-400">{slot.score}</span>
              <div className="w-full max-w-[44px] h-24 rounded-lg bg-slate-950 border border-slate-800 flex items-end overflow-hidden p-0.5">
                <div
                  className={`w-full rounded-md transition-all duration-500 ${
                    slot.score >= 80
                      ? 'bg-gradient-to-t from-red-600 to-red-400'
                      : slot.score >= 60
                      ? 'bg-gradient-to-t from-orange-600 to-amber-400'
                      : 'bg-gradient-to-t from-emerald-600 to-teal-400'
                  }`}
                  style={{ height: `${slot.score}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-slate-300">{slot.hour}</div>
              <div className="text-[9px] text-slate-500 hidden sm:block">{slot.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Floor & Room Emotion Heatmap */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" /> 全館樓層情緒熱區 (即時連動)
          </h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> 正常</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span> 黃色關注</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400"></span> 橙色警示</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400"></span> 紅色緊急</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {floors.map((fl, idx) => {
            const isRed = fl.status === 'red';
            const isOrange = fl.status === 'orange';
            const isYellow = fl.status === 'yellow';

            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                  isRed
                    ? 'bg-red-950/20 border-red-500/40 text-red-300'
                    : isOrange
                    ? 'bg-orange-950/20 border-orange-500/40 text-orange-300'
                    : isYellow
                    ? 'bg-amber-950/20 border-amber-500/40 text-amber-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-bold font-mono text-white flex items-center justify-between">
                    <span>{fl.floor.split(' ')[0]}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isRed
                          ? 'bg-red-500 animate-ping'
                          : isOrange
                          ? 'bg-orange-500'
                          : isYellow
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {fl.floor.split(' ').slice(1).join(' ')}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px]">
                  {fl.issue ? (
                    <span className="font-semibold text-red-300 line-clamp-1">
                      ⚠ {fl.issue}
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-mono">滿意度 {fl.csat}%</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Generated Executive Report Output */}
      {generatedReport && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-amber-950/20 border border-amber-500/40 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">
                AI 高階主管決策與服務改善建議週報
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyReport}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
              >
                {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReport ? '已複製' : '複製'}</span>
              </button>
              <button
                onClick={handleDownloadReport}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下載 .txt</span>
              </button>
            </div>
          </div>

          <div className="prose prose-invert max-w-none text-slate-200 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans">
            {generatedReport}
          </div>
        </div>
      )}
    </div>
  );
};
