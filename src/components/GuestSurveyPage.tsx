import React, { useState } from 'react';
import {
  Radio,
  Send,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  HeartHandshake,
  RefreshCw,
} from 'lucide-react';
import { ChannelType, GuestMessage, SentimentAnalysis } from '../types';
import { generateHeuristicAnalysis } from '../utils/sentiment';

interface GuestSurveyPageProps {
  onSubmitted: (msg: GuestMessage) => void;
  onGoToDashboard: () => void;
}

const MOODS = [
  { score: 5, emoji: '😄', label: '非常滿意', hint: '很讚，服務貼心' },
  { score: 4, emoji: '🙂', label: '大致滿意', hint: '舒適愉快' },
  { score: 3, emoji: '😐', label: '普通', hint: '有小地方可改進' },
  { score: 2, emoji: '😟', label: '不太滿意', hint: '遇到一些困擾' },
  { score: 1, emoji: '😡', label: '非常不滿', hint: '希望立即處理' },
];

const QUICK_TAGS = [
  '等待入住太久',
  '房間冷氣不冷',
  '浴室清潔待加強',
  '隔音與噪音問題',
  '早餐出餐太慢',
  '櫃檯人員很親切',
  '景觀超美很滿意',
  '需要主管立即聯繫',
];

export const GuestSurveyPage: React.FC<GuestSurveyPageProps> = ({
  onSubmitted,
  onGoToDashboard,
}) => {
  const [mood, setMood] = useState<number>(2);
  const [guestName, setGuestName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [doneResult, setDoneResult] = useState<GuestMessage | null>(null);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    const moodLabel = MOODS.find((m) => m.score === mood)?.label || '';
    const composedText = [
      selectedTags.length > 0 ? selectedTags.join('、') : '',
      comment.trim(),
      !comment.trim() && selectedTags.length === 0 ? `離店前微問卷評分：${mood}/5（${moodLabel}）` : '',
    ]
      .filter(Boolean)
      .join('。');

    setIsSending(true);
    let analysis: SentimentAnalysis | null = null;
    try {
      const res = await fetch('/api/analyze-sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: composedText,
          guestName: guestName || '匿名貴賓',
          roomNumber: roomNumber || '未填寫',
          channel: '問卷即時填寫',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) analysis = data.data;
      }
    } catch {
      // fallback below
    }

    if (!analysis) {
      analysis = generateHeuristicAnalysis(composedText);
    }

    // Align mood score if guest explicitly rated 1-2 stars
    if (mood <= 2 && analysis.alertLevel === 'green') {
      analysis = {
        ...analysis,
        sentiment: mood === 1 ? '憤怒' : '不滿',
        sentimentEnglish: mood === 1 ? 'Frustrated' : 'Disappointed',
        riskScore: Math.max(analysis.riskScore, mood === 1 ? 84 : 62),
        alertLevel: mood === 1 ? 'red' : 'orange',
        slaMinutes: mood === 1 ? 5 : 10,
      };
    }

    const newMsg: GuestMessage = {
      id: `sv-${Date.now().toString().slice(-4)}`,
      guestId: `g-${Math.floor(Math.random() * 900 + 100)}`,
      guestName: guestName.trim() || '匿名貴賓',
      roomNumber: roomNumber.trim() || '1205',
      channel: '問卷即時填寫' as ChannelType,
      text: composedText,
      createdAt: '剛剛（離店微問卷）',
      timestamp: Date.now(),
      status: 'pending',
      analysis,
    };

    onSubmitted(newMsg);
    setDoneResult(newMsg);
    setIsSending(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-slate-950 shadow-lg">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                Grand Horizon Luxury Hotel
              </div>
              <h1 className="text-sm font-bold text-white">10 秒住宿感受微問卷</h1>
            </div>
          </div>
          <button
            onClick={onGoToDashboard}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            回雷達後台
          </button>
        </div>

        {doneResult ? (
          <div className="p-6 rounded-2xl bg-slate-900 border border-emerald-500/30 space-y-4 text-center shadow-2xl">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">感謝您的寶貴回饋！</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              AI 情緒雷達已即時收到您的心聲（分類：
              <span className="text-amber-300 font-semibold">
                {doneResult.analysis?.category}
              </span>
              ）。
              {doneResult.analysis?.alertLevel !== 'green'
                ? `我們已同步通知 ${doneResult.analysis?.department}，將於 ${doneResult.analysis?.slaMinutes} 分鐘內主動為您服務。`
                : '您的鼓勵已傳達給全體團隊，祝您旅途愉快！'}
            </p>
            <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-100/90 italic">
              「{doneResult.analysis?.empathyScript}」
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setDoneResult(null);
                  setSelectedTags([]);
                  setComment('');
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                再填一筆
              </button>
              <button
                onClick={onGoToDashboard}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                前往後台看警示 →
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-2xl"
          >
            <div>
              <div className="text-xs font-semibold text-white mb-2 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-amber-400" />
                請問您目前入住體驗感覺如何？
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.score}
                    type="button"
                    onClick={() => setMood(m.score)}
                    className={`flex flex-col items-center p-2 rounded-xl border transition-all cursor-pointer ${
                      mood === m.score
                        ? 'bg-amber-500/20 border-amber-400 scale-105'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-[10px] text-slate-300 mt-1">{m.score}分</span>
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-center text-amber-300 mt-2">
                {MOODS.find((m) => m.score === mood)?.label} ·{' '}
                {MOODS.find((m) => m.score === mood)?.hint}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">房號</label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="例如 1205"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">稱呼（選填）</label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="例如 陳小姐"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-2">
                快速點選遇到的狀況或稱讚（可複選）
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
                      selectedTags.includes(tag)
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-500/40'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                想對我們說的話（選填）
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="例如：我們等入住等了很久、冷氣有怪聲，或是想表揚某位同仁..."
                className="w-full p-3 text-xs rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg cursor-pointer disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  AI 即時分析送出中...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  送出感受給旅館團隊
                </>
              )}
            </button>

            <div className="text-[10px] text-center text-slate-500 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              送出後將同步觸發後台即時情緒雷達預警與雲端保存
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
