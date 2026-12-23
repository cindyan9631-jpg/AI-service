import React, { useState } from 'react';
import { 
  Send, 
  Sparkles, 
  Smartphone, 
  MessageCircle, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight,
  RefreshCw,
  Building,
  User,
  HeartHandshake
} from 'lucide-react';
import { PRESET_TEST_CASES } from '../mockData';
import { ChannelType, GuestMessage, SentimentAnalysis } from '../types';
import { generateHeuristicAnalysis } from '../utils/sentiment';
import { RadarChart } from './RadarChart';

interface GuestSimulatorProps {
  onNewMessageAnalyzed: (newMessage: GuestMessage) => void;
  onGoToRadar: () => void;
}

export const GuestSimulator: React.FC<GuestSimulatorProps> = ({
  onNewMessageAnalyzed,
  onGoToRadar,
}) => {
  const [guestName, setGuestName] = useState('林書豪 先生');
  const [roomNumber, setRoomNumber] = useState('1502');
  const [channel, setChannel] = useState<ChannelType>('LINE官方客服');
  const [inputText, setInputText] = useState(
    '我們一家老小下午三點就在大廳排隊辦入住，現在都快四點了還進不去！櫃檯小姐態度極度不耐煩，連一杯水都沒有奉上，老人家站到膝蓋發痛，這就是你們號稱的頂級五星級服務嗎？！'
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalyzedResult, setLastAnalyzedResult] = useState<{
    message: GuestMessage;
    source: string;
    latencyMs: number;
  } | null>(null);

  const handleApplyPreset = (preset: (typeof PRESET_TEST_CASES)[0]) => {
    setGuestName(preset.guestName);
    setRoomNumber(preset.roomNumber);
    setChannel(preset.channel);
    setInputText(preset.text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setLastAnalyzedResult(null);

    const t0 = performance.now();
    let analysis: SentimentAnalysis | null = null;
    let source = 'gemini-2.5-flash';

    try {
      const response = await fetch('/api/analyze-sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputText,
          guestName,
          roomNumber,
          channel,
        }),
      });

      if (response.ok) {
        const resData = await response.json();
        if (resData.success && resData.data) {
          analysis = resData.data;
          source = resData.source || 'gemini-3.8-flash';
        }
      }
    } catch (err) {
      console.warn('Backend API unavailable, using internal sentiment engine:', err);
    }

    if (!analysis) {
      analysis = generateHeuristicAnalysis(inputText);
      source = 'heuristic-engine';
    }

    const latencyMs = Math.max(12, Math.round(performance.now() - t0));

    const newMessage: GuestMessage = {
      id: `msg-${Date.now().toString().slice(-4)}`,
      guestId: `g-${Math.floor(Math.random() * 900 + 100)}`,
      guestName,
      roomNumber,
      channel,
      text: inputText,
      createdAt: '剛剛',
      timestamp: Date.now(),
      status: 'pending',
      analysis,
    };

    setLastAnalyzedResult({
      message: newMessage,
      source,
      latencyMs,
    });

    onNewMessageAnalyzed(newMessage);
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Smartphone className="w-4 h-4" /> 旅客體驗模擬器 (Guest Experience Portal)
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-1">
              即時測試：輸入旅客回饋，觀察 AI 情緒雷達即刻反應
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              旅客透過房內智慧助理、LINE 客服或意見卡反映感受。AI 會在 0.5 秒內完成情緒辨識、問題歸類、計算客訴爆發風險，並即刻通知相關責任單位。
            </p>
          </div>
        </div>
      </div>

      {/* Preset Test Scenarios */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 快速載入真實飯店測試情境：
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PRESET_TEST_CASES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 transition-all text-xs cursor-pointer group"
            >
              <div className="font-semibold text-slate-200 group-hover:text-amber-300">
                {preset.title}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                房號 {preset.roomNumber} · {preset.guestName}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Simulator Form and Live Feedback Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Console */}
        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-4 p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                旅客姓名:
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                入住房號:
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
                className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                反映通訊管道:
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as ChannelType)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="房內智慧助理">房內智慧助理</option>
                <option value="LINE官方客服">LINE官方客服</option>
                <option value="問卷即時填寫">問卷即時填寫</option>
                <option value="櫃檯客服紀錄">櫃檯客服紀錄</option>
                <option value="電話語音轉文字">電話語音轉文字</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              旅客反饋文字內容 (可輸入任何抱怨、困擾或讚美):
            </label>
            <textarea
              rows={5}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="請輸入旅客的留言或對話文字..."
              required
              className="w-full p-3 text-xs sm:text-sm rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-amber-500 leading-relaxed resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isAnalyzing || !inputText.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-950/40 transition-all cursor-pointer disabled:opacity-50"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>AI 情緒雷達深度辨識中...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>發送並由 AI 情緒雷達即時分析</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Real-time Analysis Card */}
        <div className="lg:col-span-6">
          {lastAnalyzedResult ? (
            <div className="p-5 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="text-xs font-semibold text-white">AI 情緒雷達分析完成</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono border border-amber-500/20">
                    {lastAnalyzedResult.source}
                  </span>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  響應時間: {lastAnalyzedResult.latencyMs}ms
                </span>
              </div>

              {/* Status Header */}
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">辨識情緒:</span>
                  <div className="text-xl font-bold text-white flex items-center gap-2">
                    {lastAnalyzedResult.message.analysis?.sentiment}
                    <span className="text-xs font-normal text-slate-400">
                      ({lastAnalyzedResult.message.analysis?.sentimentEnglish})
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400">客訴爆發風險:</span>
                  <div className={`text-xl font-mono font-bold ${
                    (lastAnalyzedResult.message.analysis?.riskScore || 0) >= 70 ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    {lastAnalyzedResult.message.analysis?.riskScore}%
                  </div>
                </div>
              </div>

              {/* Radar Chart Display */}
              {lastAnalyzedResult.message.analysis && (
                <div className="flex justify-center py-2 bg-slate-950/40 rounded-xl border border-slate-800">
                  <RadarChart 
                    scores={lastAnalyzedResult.message.analysis.radarScores} 
                    size={200}
                    highlightColor={lastAnalyzedResult.message.analysis.alertLevel === 'red' ? '#ef4444' : '#f59e0b'}
                  />
                </div>
              )}

              {/* Root Cause & Department */}
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
                <div className="text-slate-400">
                  <strong className="text-amber-400">問題根本原因: </strong>
                  {lastAnalyzedResult.message.analysis?.rootCause}
                </div>
                <div className="text-slate-400">
                  <strong className="text-emerald-400">即時推播責任單位: </strong>
                  {lastAnalyzedResult.message.analysis?.department} · 建議黃金時限 {lastAnalyzedResult.message.analysis?.slaMinutes} 分鐘
                </div>
              </div>

              {/* Empathy Script */}
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-200">
                <div className="font-semibold text-amber-300 mb-1 flex items-center gap-1">
                  <HeartHandshake className="w-3.5 h-3.5" /> 系統已產出同理心話術與關懷方案：
                </div>
                <p className="italic text-slate-300">
                  "{lastAnalyzedResult.message.analysis?.empathyScript}"
                </p>
              </div>

              {/* Action Jump Button */}
              <button
                onClick={onGoToRadar}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <span>前往「即時情緒雷達」查看接單與主動關懷流程</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <MessageCircle className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="text-sm font-semibold text-slate-300">尚未執行模擬分析</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                在左側選擇一組測試情境或輸入自訂留言，點擊發送即可觀看 AI 雷達如何於毫秒內辨識情緒並生成處置指南。
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
