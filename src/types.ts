export type SentimentType = '開心' | '平靜' | '焦慮' | '不滿' | '憤怒';
export type SentimentEnglish = 'Delighted' | 'Satisfied' | 'Anxious' | 'Disappointed' | 'Frustrated';
export type AlertLevel = 'green' | 'yellow' | 'orange' | 'red';

export type ComplaintCategory =
  | '等待時間'
  | '房間清潔'
  | '設備故障'
  | '服務態度'
  | '噪音環境'
  | '餐飲品質'
  | '正面好評'
  | '其他諮詢';

export type ChannelType =
  | '房內智慧助理'
  | 'LINE官方客服'
  | '問卷即時填寫'
  | '櫃檯客服紀錄'
  | '電話語音轉文字';

export type VIPTier = '一般旅客' | '銀卡貴賓' | '金卡VIP' | '黑卡大使';

export interface Guest {
  id: string;
  name: string;
  roomNumber: string;
  vipTier: VIPTier;
  checkInDate: string;
  checkOutDate: string;
  avatar: string;
  stayCount: number;
  phone: string;
}

export interface RadarScores {
  urgency: number; // 0-100 (急迫性)
  dissatisfaction: number; // 0-100 (不滿度)
  anxiety: number; // 0-100 (焦慮度)
  patience: number; // 0-100 (殘餘耐心，低為危險)
  satisfaction: number; // 0-100 (滿意度)
}

export interface SentimentAnalysis {
  sentiment: SentimentType;
  sentimentEnglish: SentimentEnglish;
  riskScore: number; // 0-100
  alertLevel: AlertLevel;
  radarScores: RadarScores;
  category: ComplaintCategory;
  department: string;
  rootCause: string;
  keyPhrases: string[];
  suggestedAction: string;
  empathyScript: string;
  compensationOption: string;
  slaMinutes: number;
}

export type RoleView = 'all' | 'frontdesk' | 'manager' | 'guest';

export interface GuestMessage {
  id: string;
  guestId: string;
  guestName: string;
  roomNumber: string;
  vipTier?: VIPTier;
  channel: ChannelType;
  text: string;
  createdAt: string;
  timestamp?: number;
  analysis?: SentimentAnalysis;
  status: 'pending' | 'investigating' | 'action_taken' | 'resolved';
  assignedStaff?: {
    name: string;
    department: string;
    phone: string;
  };
  resolutionNotes?: string;
  resolutionTime?: string;
  compensationApplied?: string;
  guestFeedbackAfter?: string;
}

export interface HotelKPIs {
  totalMonitored: number;
  activeAlerts: number;
  criticalAlerts: number;
  resolvedToday: number;
  avgResponseTimeMin: number;
  proactiveCareRate: number; // % 挽回率
  npsScore: number;
  csatScore: number;
}
