import React, { useEffect, useState } from 'react';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  MessageCircle, 
  ShieldAlert, 
  Sparkles, 
  Copy, 
  Check, 
  Gift,
  HeartHandshake,
  Globe2
} from 'lucide-react';
import { GuestMessage, AlertLevel } from '../types';
import { RadarChart } from './RadarChart';
import { buildMultilingualReply, ReplyLanguage } from '../utils/sentiment';

interface AlertDetailModalProps {
  message: GuestMessage | null;
  onClose: () => void;
  onUpdateStatus: (
    messageId: string, 
    newStatus: 'pending' | 'investigating' | 'action_taken' | 'resolved',
    resolutionNotes?: string,
    compensationApplied?: string
  ) => void;
}

export const AlertDetailModal: React.FC<AlertDetailModalProps> = ({
  message,
  onClose,
  onUpdateStatus,
}) => {
  const [copiedScript, setCopiedScript] = useState(false);
  const [replyLang, setReplyLang] = useState<ReplyLanguage>('zh-TW');
  const [resolutionNote, setResolutionNote] = useState('');
  const [selectedCompensation, setSelectedCompensation] = useState('');
  const [guestFeedbackAfter, setGuestFeedbackAfter] = useState('非常滿意，讚揚飯店主動貼心');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCopiedScript(false);
    setReplyLang('zh-TW');
    setResolutionNote('');
    setSelectedCompensation(message?.analysis?.compensationOption || '');
    setGuestFeedbackAfter('非常滿意，讚揚飯店主動貼心，化解不悅');
    setIsSubmitting(false);
  }, [message?.id]);

  if (!message || !message.analysis) return null;

  const { analysis } = message;
  const activeScript =
    replyLang === 'zh-TW'
      ? analysis.empathyScript
      : buildMultilingualReply(message, replyLang, 'luxury');

  const getAlertBadge = (level: AlertLevel) => {
    switch (level) {
      case 'red':
        return {
          bg: 'bg-red-500/10 border-red-500/30 text-red-400',
          dot: 'bg-red-500',
          label: '紅色緊急 · 立即主動關懷 (SLA 5分鐘)',
        };
      case 'orange':
        return {
          bg: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
          dot: 'bg-orange-500',
          label: '橙色警示 · 客房設備/環境關注 (SLA 10分鐘)',
        };
      case 'yellow':
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
          dot: 'bg-amber-500',
          label: '黃色關注 · 輕度不滿與疑慮 (SLA 15分鐘)',
        };
      default:
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          dot: 'bg-emerald-500',
          label: '綠色正常 · 正面好評滿意體驗',
        };
    }
  };

  const alertStyle = getAlertBadge(analysis.alertLevel);

  const handleCopyScript = () => {
    if (activeScript) {
      navigator.clipboard.writeText(activeScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    }
  };

  const handleClaim = () => {
    onUpdateStatus(message.id, 'investigating');
  };

  const handleResolve = () => {
    setIsSubmitting(true);
    const finalComp = selectedCompensation || analysis.compensationOption;
    const finalNote = resolutionNote || `已由當值同仁主動親自接洽處理，提供：${finalComp}。旅客回饋：${guestFeedbackAfter}`;
    
    setTimeout(() => {
      onUpdateStatus(message.id, 'resolved', finalNote, finalComp);
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl border ${alertStyle.bg}`}>
              <ShieldAlert className="w-5 h-5 text-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${alertStyle.bg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${alertStyle.dot} animate-ping`}></span>
                  {alertStyle.label}
                </span>
                <span className="text-xs text-slate-500">案件編號: {message.id}</span>
              </div>
              <h2 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
                客房 {message.roomNumber} · {message.guestName}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-normal">
                  {message.channel}
                </span>
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Guest Raw Message Quote */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 relative">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="flex items-center gap-1.5 font-medium text-amber-400">
                <MessageCircle className="w-3.5 h-3.5" /> 旅客原始反映文字
              </span>
              <span>接收時間: {message.createdAt}</span>
            </div>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed font-normal">
              「{message.text}」
            </p>
          </div>

          {/* AI Sentiment Radar Diagnostic Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Multi-dimensional Radar Chart */}
            <div className="md:col-span-5 p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 flex flex-col items-center justify-center">
              <div className="w-full flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 多維情緒雷達圖
                </span>
                <span className="text-xs font-mono text-amber-400 font-bold">
                  風險指數: {analysis.riskScore}/100
                </span>
              </div>

              <RadarChart 
                scores={analysis.radarScores} 
                size={230} 
                highlightColor={analysis.alertLevel === 'red' ? '#ef4444' : analysis.alertLevel === 'orange' ? '#f97316' : '#f59e0b'}
              />

              <div className="w-full grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">主要情緒:</span>
                  <span className="font-semibold text-white">{analysis.sentiment} ({analysis.sentimentEnglish})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">急迫程度:</span>
                  <span className="font-semibold text-red-400 font-mono">{analysis.radarScores.urgency}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">分類歸屬:</span>
                  <span className="font-semibold text-amber-300">{analysis.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">責任單位:</span>
                  <span className="font-semibold text-slate-200">{analysis.department}</span>
                </div>
              </div>
            </div>

            {/* Right: Root Cause & AI Analysis */}
            <div className="md:col-span-7 space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> AI 根因診斷 (Root Cause)
                </h3>
                <p className="text-sm text-slate-200 font-medium leading-relaxed">
                  {analysis.rootCause}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {analysis.keyPhrases.map((phrase, idx) => (
                    <span 
                      key={idx}
                      className="text-xs px-2 py-0.5 rounded bg-slate-800/80 text-amber-300/90 border border-slate-700/60"
                    >
                      #{phrase}
                    </span>
                  ))}
                </div>
              </div>

              {/* Empathy Script for Staff */}
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                    <HeartHandshake className="w-3.5 h-3.5 text-amber-400" /> AI 推薦同理心對話話術
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-0.5 bg-slate-950/60 border border-slate-700/70 rounded-md p-0.5">
                      <Globe2 className="w-3 h-3 text-slate-400 mx-1" />
                      {([
                        ['zh-TW', '中'],
                        ['en', 'EN'],
                        ['ja', '日'],
                        ['ko', '韓'],
                      ] as const).map(([id, label]) => (
                        <button
                          key={id}
                          onClick={() => setReplyLang(id)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                            replyLang === id
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleCopyScript}
                      className="flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:text-amber-300 px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 transition-colors cursor-pointer"
                    >
                      {copiedScript ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedScript ? '已複製' : '複製'}</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-amber-100/90 italic leading-relaxed bg-slate-950/40 p-3 rounded-lg border border-amber-500/20">
                  "{activeScript}"
                </p>
              </div>

              {/* Suggested Compensation / Care Action */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-emerald-400" /> AI 建議主動關懷處置方案
                </h3>
                <p className="text-xs sm:text-sm text-slate-200">
                  {analysis.compensationOption}
                </p>
                <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>建議黃金處置時限: </span>
                  <span className="text-amber-400 font-mono font-bold">{analysis.slaMinutes} 分鐘內完成主動關切</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Execution Section */}
          <div className="pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 第一線同仁處理紀錄與結案回報
            </h3>

            {message.status === 'resolved' ? (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-sm space-y-1">
                <div className="font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 本案已由 {message.assignedStaff?.name || '當值同仁'} 成功主動關懷結案
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  處置內容: {message.resolutionNotes}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      選擇或自訂關懷補償項目:
                    </label>
                    <input
                      type="text"
                      value={selectedCompensation}
                      onChange={(e) => setSelectedCompensation(e.target.value)}
                      placeholder="例如：延遲退房至14:00、房型升等、大廳吧調飲券"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      旅客接受關懷後滿意反饋:
                    </label>
                    <select
                      value={guestFeedbackAfter}
                      onChange={(e) => setGuestFeedbackAfter(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="非常滿意，讚揚飯店主動貼心，化解不悅">🌟 非常滿意，讚揚飯店主動貼心 (化解危機)</option>
                      <option value="滿意處置速度，接受致歉與升等">👍 滿意處置速度，接受致歉與補償</option>
                      <option value="情緒已平復，同意繼續觀察">👌 情緒已平復，同意繼續觀察</option>
                      <option value="仍有疑慮，已轉請大廳經理親訪">⚠️ 仍有疑慮，已轉請大廳經理親訪</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    同仁執行關懷細節備註 (SOP 留存):
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="請記錄與旅客互動之細節（如：已由房務領班親送全新備品並親自致歉，旅客神色放鬆並表達謝意）..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  {message.status === 'pending' && (
                    <button
                      onClick={handleClaim}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
                    >
                      接單負責 (標記為關切處理中)
                    </button>
                  )}

                  <button
                    onClick={handleResolve}
                    disabled={isSubmitting}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all shadow-lg shadow-emerald-950/40 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSubmitting ? '處理記錄存檔中...' : '完成主動關懷 · 滿意結案'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
