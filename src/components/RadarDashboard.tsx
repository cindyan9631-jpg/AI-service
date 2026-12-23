import React, { useMemo, useState } from 'react';
import { 
  Clock, 
  ArrowRight, 
  HeartHandshake, 
  CheckCircle2, 
  Search, 
  Sparkles,
  BellRing,
  RotateCcw,
  Crown
} from 'lucide-react';
import { GuestMessage, AlertLevel } from '../types';
import { INITIAL_GUESTS } from '../mockData';
import { computeLiveStats } from '../utils/sentiment';

interface RadarDashboardProps {
  messages: GuestMessage[];
  onSelectMessage: (message: GuestMessage) => void;
  onOpenSimulator: () => void;
  onResetDemo?: () => void;
}

export const RadarDashboard: React.FC<RadarDashboardProps> = ({
  messages,
  onSelectMessage,
  onOpenSimulator,
  onResetDemo,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Filter messages
  const filteredMessages = messages.filter((msg) => {
    if (selectedLevel !== 'all' && msg.analysis?.alertLevel !== selectedLevel) return false;
    if (selectedCategory !== 'all' && msg.analysis?.category !== selectedCategory) return false;
    if (filterStatus !== 'all' && msg.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = msg.text.toLowerCase().includes(q);
      const matchName = msg.guestName.toLowerCase().includes(q);
      const matchRoom = msg.roomNumber.toLowerCase().includes(q);
      const matchCategory = msg.analysis?.category.toLowerCase().includes(q);
      if (!matchText && !matchName && !matchRoom && !matchCategory) return false;
    }
    return true;
  });

  // Calculate live statistics
  const liveStats = useMemo(() => computeLiveStats(messages), [messages]);
  const total = messages.length;
  const redCount = liveStats.redAlerts;
  const orangeCount = liveStats.orangeAlerts;
  const yellowCount = liveStats.yellowAlerts;
  const resolvedCount = messages.filter((m) => m.status === 'resolved').length;
  const activeAlerts = redCount + orangeCount + yellowCount;

  const getGuestVip = (msg: GuestMessage) =>
    msg.vipTier || INITIAL_GUESTS.find((g) => g.roomNumber === msg.roomNumber || g.name === msg.guestName)?.vipTier;

  const getAlertBadgeProps = (level?: AlertLevel) => {
    switch (level) {
      case 'red':
        return {
          border: 'border-red-500/40 hover:border-red-500/80 bg-red-950/20',
          badge: 'bg-red-500/20 text-red-400 border border-red-500/40',
          ping: 'bg-red-500',
          title: '紅色緊急',
        };
      case 'orange':
        return {
          border: 'border-orange-500/30 hover:border-orange-500/70 bg-orange-950/20',
          badge: 'bg-orange-500/20 text-orange-400 border border-orange-500/40',
          ping: 'bg-orange-500',
          title: '橙色警示',
        };
      case 'yellow':
        return {
          border: 'border-amber-500/30 hover:border-amber-500/70 bg-amber-950/20',
          badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/40',
          ping: 'bg-amber-500',
          title: '黃色關注',
        };
      default:
        return {
          border: 'border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-950/10',
          badge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40',
          ping: 'bg-emerald-500',
          title: '綠色正常',
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Intelligence KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Alerts */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">當前待處置預警</span>
            <span className="p-1.5 rounded-lg bg-red-500/10 text-red-400">
              <BellRing className="w-4 h-4 animate-bounce" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white">{activeAlerts}</span>
            <span className="text-xs text-red-400 font-medium">件待主動介入</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="text-red-400 font-semibold">{redCount} 紅色緊急</span>
            <span>·</span>
            <span className="text-orange-400 font-semibold">{orangeCount} 橙色</span>
            <span>·</span>
            <span className="text-amber-400 font-semibold">{yellowCount} 黃色</span>
          </div>
        </div>

        {/* KPI 2: Recovery Rate */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">主動關懷挽回率</span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <HeartHandshake className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-400">{liveStats.recoveryRate}</span>
            <span className="text-xs text-emerald-500 font-medium">即時計算</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 truncate">
            預警已結案 {liveStats.resolvedAlerts} / {liveStats.totalAlerts} 件
          </div>
        </div>

        {/* KPI 3: Response Speed SLA */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">平均黃金響應時限</span>
            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-400">6.2</span>
            <span className="text-xs text-slate-300 font-medium">分鐘</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            SLA 達標率 96.5% (目標 ≤ 10分)
          </div>
        </div>

        {/* KPI 4: CSAT & Today Resolved */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">今日結案與滿意指數</span>
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-white">{resolvedCount} 案</span>
            <span className="text-xs text-blue-400 font-medium">滿意度 {liveStats.avgSatisfaction} 分</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            全通路監控總計 {total} 筆旅客反饋
          </div>
        </div>
      </div>

      {/* Radar Filter & Search Strip */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋房號、旅客姓名、客訴分類、關鍵字..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Level Filter */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 text-[11px] mr-1 hidden sm:inline">等級:</span>
            {['all', 'red', 'orange', 'yellow'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSelectedLevel(lvl)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedLevel === lvl
                    ? lvl === 'red'
                      ? 'bg-red-500 text-white'
                      : lvl === 'orange'
                      ? 'bg-orange-500 text-white'
                      : lvl === 'yellow'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-700 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl === 'all' ? '全部燈號' : lvl === 'red' ? '紅色緊急' : lvl === 'orange' ? '橙色警示' : '黃色關注'}
              </button>
            ))}
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1 text-xs rounded-md bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">所有客訴分類</option>
            <option value="等待時間">等待時間 (Check-in/排隊)</option>
            <option value="房間清潔">房間清潔 (布巾/衛浴)</option>
            <option value="設備故障">設備故障 (空調/冷熱水)</option>
            <option value="服務態度">服務態度 (應對/禮賓)</option>
            <option value="噪音環境">噪音環境 (隔音/喧鬧)</option>
            <option value="餐飲品質">餐飲品質 (出餐/口味)</option>
            <option value="正面好評">正面好評 (滿意表揚)</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1 text-xs rounded-md bg-slate-800 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">所有處理狀態</option>
            <option value="pending">待主動關懷 (Pending)</option>
            <option value="investigating">派工處置中 (In Progress)</option>
            <option value="resolved">已成功結案 (Resolved)</option>
          </select>

          {/* Quick simulator trigger button */}
          <button
            onClick={onOpenSimulator}
            className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-colors font-medium ml-auto cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>模擬旅客即時反饋</span>
          </button>

          {onResetDemo && (
            <button
              onClick={onResetDemo}
              title="還原預設示範資料"
              className="flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">重置</span>
            </button>
          )}
        </div>
      </div>

      {/* Alert Feed Grid */}
      <div className="space-y-3">
        {filteredMessages.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">當前篩選條件下無待處置案件</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              目前全館旅客情緒穩定，雷達持續以 0.5 秒頻率監聽各通路回饋。
            </p>
            <button
              onClick={onOpenSimulator}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>點此模擬一筆新的客訴危機</span>
            </button>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const badgeProps = getAlertBadgeProps(msg.analysis?.alertLevel);
            const isResolved = msg.status === 'resolved';

            return (
              <div
                key={msg.id}
                onClick={() => onSelectMessage(msg)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  badgeProps.border
                } ${isResolved ? 'opacity-70 bg-slate-900/60' : 'bg-slate-900 shadow-lg'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  {/* Left: Guest info & quote */}
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Room and Name */}
                      <span className="font-mono font-bold text-sm sm:text-base text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                        Room {msg.roomNumber}
                      </span>
                      <span className="font-semibold text-sm text-slate-200">{msg.guestName}</span>

                      {/* VIP Badge */}
                      {(() => {
                        const vip = getGuestVip(msg);
                        if (!vip || vip === '一般旅客') return null;
                        return (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                            <Crown className="w-3 h-3" /> {vip}
                          </span>
                        );
                      })()}

                      {/* Alert Level Pill */}
                      {msg.analysis && (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeProps.badge}`}>
                          {!isResolved && (
                            <span className={`w-1.5 h-1.5 rounded-full ${badgeProps.ping} animate-ping`}></span>
                          )}
                          {badgeProps.title} · 風險 {msg.analysis.riskScore}%
                        </span>
                      )}

                      {/* Category */}
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-medium">
                        {msg.analysis?.category}
                      </span>

                      {/* Channel & Time */}
                      <span className="text-xs text-slate-500">
                        {msg.channel} · {msg.createdAt}
                      </span>
                    </div>

                    {/* Verbatim message */}
                    <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                      「{msg.text}」
                    </p>

                    {/* AI Root Cause & Recommendation Preview */}
                    {msg.analysis && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-1">
                        <div className="text-slate-400 flex items-center gap-1.5">
                          <span className="text-amber-400 font-medium">AI 根因:</span>
                          <span className="text-slate-300 line-clamp-1">{msg.analysis.rootCause}</span>
                        </div>
                        <div className="text-slate-400 flex items-center gap-1.5">
                          <span className="text-emerald-400 font-medium">責任部門:</span>
                          <span className="text-slate-300">{msg.analysis.department}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Action & SLA */}
                  <div className="sm:self-center flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                    {isResolved ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/30">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 已滿意結案
                      </span>
                    ) : (
                      <>
                        <div className="text-right text-[11px] text-slate-400">
                          <span>SLA 目標: </span>
                          <span className="text-amber-400 font-mono font-bold">
                            {msg.analysis?.slaMinutes || 10} 分鐘
                          </span>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectMessage(msg);
                          }}
                          className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold shadow-md shadow-amber-950/30 transition-all cursor-pointer"
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span>主動關懷處置</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
