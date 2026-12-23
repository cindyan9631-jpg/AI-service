export interface TableColumn {
  name: string;
  type: string;
  constraints: string;
  description: string;
  isPrimaryKey?: boolean;
  isForeignKey?: boolean;
  references?: string;
}

export interface DatabaseTable {
  tableName: string;
  displayName: string;
  description: string;
  category: 'core' | 'intelligence' | 'operations' | 'analytics';
  columns: TableColumn[];
  indexes: string[];
}

export const DATABASE_TABLES: DatabaseTable[] = [
  {
    tableName: 'guests',
    displayName: '旅客資料表 (Guest Master)',
    description: '儲存旅客基本資料、會員身分、VIP等級及歷史住宿統計',
    category: 'core',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '旅客唯一識別碼 (UUIDv7)', isPrimaryKey: true },
      { name: 'full_name', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: '旅客全名/稱謂' },
      { name: 'phone_number', type: 'VARCHAR(30)', constraints: 'INDEXED', description: '行動電話 (用於SMS/LINE關懷)' },
      { name: 'email', type: 'VARCHAR(255)', constraints: 'UNIQUE', description: '電子郵件信箱' },
      { name: 'vip_tier', type: 'ENUM', constraints: "'STANDARD', 'SILVER', 'GOLD_VIP', 'AMBASSADOR'", description: '貴賓會員級別' },
      { name: 'lifetime_stays', type: 'INT', constraints: 'DEFAULT 0', description: '累積入住次數' },
      { name: 'preferences_json', type: 'JSONB', constraints: 'DEFAULT \'{}\'', description: '常客個人喜好 (如高樓層、安靜房、特定茶品)' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP', description: '會員建檔時間' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP', description: '資料最後變更時間' },
    ],
    indexes: ['idx_guests_phone (phone_number)', 'idx_guests_vip (vip_tier)'],
  },
  {
    tableName: 'stays',
    displayName: '住宿訂單與客房表 (Booking Stays)',
    description: '記錄當次訂單、房號、房型、入住/退房時間及當前住宿狀態',
    category: 'core',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '住宿訂單識別碼 (UUID)', isPrimaryKey: true },
      { name: 'guest_id', type: 'VARCHAR(36)', constraints: 'NOT NULL REFERENCES guests(id)', description: '關聯旅客 ID', isForeignKey: true, references: 'guests.id' },
      { name: 'room_number', type: 'VARCHAR(10)', constraints: 'NOT NULL INDEXED', description: '指派客房房號 (如 1208, 1502)' },
      { name: 'room_type', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: '客房房型 (如 行政豪華海景套房)' },
      { name: 'floor_number', type: 'INT', constraints: 'NOT NULL', description: '所屬樓層 (用於樓層熱區雷達分析)' },
      { name: 'check_in_time', type: 'TIMESTAMPTZ', constraints: 'NOT NULL', description: '實際辦理入住時間' },
      { name: 'check_out_time', type: 'TIMESTAMPTZ', constraints: 'NULLABLE', description: '預計/實際退房時間' },
      { name: 'stay_status', type: 'ENUM', constraints: "'RESERVED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'", description: '在住狀態' },
    ],
    indexes: ['idx_stays_room_status (room_number, stay_status)', 'idx_stays_guest_id (guest_id)'],
  },
  {
    tableName: 'guest_feedback_messages',
    displayName: '旅客訊息與文字回饋表 (Feedback Messages)',
    description: '全通路收集之旅客文字、語音轉文字、問卷意見或櫃檯登記內容',
    category: 'intelligence',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '訊息記錄唯一識別碼', isPrimaryKey: true },
      { name: 'stay_id', type: 'VARCHAR(36)', constraints: 'NOT NULL REFERENCES stays(id)', description: '關聯當次住宿', isForeignKey: true, references: 'stays.id' },
      { name: 'guest_id', type: 'VARCHAR(36)', constraints: 'NOT NULL REFERENCES guests(id)', description: '關聯旅客', isForeignKey: true, references: 'guests.id' },
      { name: 'channel', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: '通路來源 (房內助理/LINE/問卷/電話/櫃檯)' },
      { name: 'raw_content', type: 'TEXT', constraints: 'NOT NULL', description: '旅客原始反饋文字' },
      { name: 'received_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP INDEXED', description: '接收訊息之精確時間戳' },
      { name: 'processing_status', type: 'VARCHAR(20)', constraints: "'PENDING', 'ANALYZED', 'RESOLVED'", description: '系統處理狀態' },
    ],
    indexes: ['idx_messages_received_at (received_at DESC)', 'idx_messages_stay_id (stay_id)'],
  },
  {
    tableName: 'sentiment_analyses',
    displayName: 'AI 情緒雷達深度分析表記錄 (Sentiment Intelligence)',
    description: '由 Gemini 3.8 Flash 分析提取的情緒、風險等級、多維雷達分數與客訴根因',
    category: 'intelligence',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '分析記錄 UUID', isPrimaryKey: true },
      { name: 'message_id', type: 'VARCHAR(36)', constraints: 'UNIQUE REFERENCES guest_feedback_messages(id)', description: '關聯訊息 ID', isForeignKey: true, references: 'guest_feedback_messages.id' },
      { name: 'primary_sentiment', type: 'VARCHAR(30)', constraints: 'NOT NULL', description: '主要情緒 (開心/平靜/焦慮/不滿/憤怒)' },
      { name: 'risk_score', type: 'INT', constraints: 'CHECK(risk_score BETWEEN 0 AND 100)', description: '負面情緒與爆發客訴風險評分' },
      { name: 'alert_level', type: 'ENUM', constraints: "'GREEN', 'YELLOW', 'ORANGE', 'RED'", description: '預警燈號等級' },
      { name: 'radar_scores_json', type: 'JSONB', constraints: 'NOT NULL', description: '多維情緒指數 {urgency, dissatisfaction, anxiety, patience, satisfaction}' },
      { name: 'category', type: 'VARCHAR(50)', constraints: 'NOT NULL INDEXED', description: '客訴核心分類 (等待時間/設備故障/房間清潔等)' },
      { name: 'department', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: '負責應對處置之主要部門' },
      { name: 'root_cause', type: 'TEXT', constraints: 'NOT NULL', description: 'AI 診斷之問題根本原因 (Root Cause)' },
      { name: 'key_phrases', type: 'TEXT[]', constraints: 'NOT NULL', description: '情緒關鍵字擷取陣列' },
      { name: 'sla_target_minutes', type: 'INT', constraints: 'DEFAULT 15', description: '建議處置黃金響應時限 (分鐘)' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP', description: 'AI 推論完成時間' },
    ],
    indexes: ['idx_sentiment_alert_level (alert_level)', 'idx_sentiment_category (category)', 'idx_sentiment_risk (risk_score DESC)'],
  },
  {
    tableName: 'radar_alerts',
    displayName: '即時警示與派工通知表 (Alert Dispatch)',
    description: '即時廣播推播至櫃檯、房務或工程主管手機與工作站的預警案件',
    category: 'operations',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '警示案件編號 (如 ALT-202611-001)', isPrimaryKey: true },
      { name: 'sentiment_analysis_id', type: 'VARCHAR(36)', constraints: 'REFERENCES sentiment_analyses(id)', description: '關聯情緒分析結果', isForeignKey: true, references: 'sentiment_analyses.id' },
      { name: 'alert_severity', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: '警示等級 (RED/ORANGE/YELLOW)' },
      { name: 'target_department', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: '指派推播部門' },
      { name: 'assigned_staff_name', type: 'VARCHAR(100)', constraints: 'NULLABLE', description: '接單/指派負責員工姓名' },
      { name: 'dispatch_status', type: 'ENUM', constraints: "'DISPATCHED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED'", description: '派工作業狀態' },
      { name: 'dispatched_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP', description: '警示發出時間' },
      { name: 'acknowledged_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE', description: '員工點擊接案時間 (計算SLA)' },
      { name: 'resolved_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE', description: '關懷結案時間' },
    ],
    indexes: ['idx_alerts_status (dispatch_status)', 'idx_alerts_severity (alert_severity)'],
  },
  {
    tableName: 'proactive_interventions',
    displayName: '主動關懷處置紀錄表 (Care Interventions)',
    description: '員工親自關心、採納之 AI 同理心話術、贈送之補償方案與旅客後續滿意度回饋',
    category: 'operations',
    columns: [
      { name: 'id', type: 'VARCHAR(36)', constraints: 'PRIMARY KEY', description: '關懷紀錄 UUID', isPrimaryKey: true },
      { name: 'alert_id', type: 'VARCHAR(36)', constraints: 'REFERENCES radar_alerts(id)', description: '關聯警示事件', isForeignKey: true, references: 'radar_alerts.id' },
      { name: 'handler_name', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: '執行關懷處置之員工姓名與職稱' },
      { name: 'empathy_script_used', type: 'TEXT', constraints: 'NULLABLE', description: '實際使用的溝通/安撫話術' },
      { name: 'action_taken_detail', type: 'TEXT', constraints: 'NOT NULL', description: '處置過程說明 (如工程師親臨更換空調風機)' },
      { name: 'compensation_item', type: 'VARCHAR(255)', constraints: 'NULLABLE', description: '所提供之安撫補償 (如延遲退房、房型升等、調飲券)' },
      { name: 'guest_recovery_sentiment', type: 'VARCHAR(50)', constraints: 'NULLABLE', description: '事後回訪/關懷後旅客情緒 (如 感謝、非常滿意)' },
      { name: 'prevented_complaint', type: 'BOOLEAN', constraints: 'DEFAULT TRUE', description: '是否成功攔截潛在外部正式客訴' },
      { name: 'completed_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT CURRENT_TIMESTAMP', description: '處置完成時間' },
    ],
    indexes: ['idx_interventions_alert (alert_id)', 'idx_interventions_prevented (prevented_complaint)'],
  },
];

export const SQL_DDL_POSTGRES = `-- =========================================================================
-- AI 旅館情緒雷達系統 (AI Hotel Sentiment Radar) - PostgreSQL 關聯資料庫 DDL
-- 具備時間序列高效率索引、JSONB 多維指標與高並發警示派工追蹤
-- =========================================================================

-- 1. 旅客主檔表 (Guests Master)
CREATE TABLE guests (
    id VARCHAR(36) PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(30),
    email VARCHAR(255) UNIQUE,
    vip_tier VARCHAR(20) DEFAULT 'STANDARD' CHECK (vip_tier IN ('STANDARD', 'SILVER', 'GOLD_VIP', 'AMBASSADOR')),
    lifetime_stays INT DEFAULT 0,
    preferences_json JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_guests_phone ON guests (phone_number);
CREATE INDEX idx_guests_vip ON guests (vip_tier);

-- 2. 住宿訂單與客房表 (Stays & Rooms)
CREATE TABLE stays (
    id VARCHAR(36) PRIMARY KEY,
    guest_id VARCHAR(36) NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
    room_number VARCHAR(10) NOT NULL,
    room_type VARCHAR(50) NOT NULL,
    floor_number INT NOT NULL,
    check_in_time TIMESTAMPTZ NOT NULL,
    check_out_time TIMESTAMPTZ,
    stay_status VARCHAR(20) DEFAULT 'CHECKED_IN' CHECK (stay_status IN ('RESERVED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_stays_room_status ON stays (room_number, stay_status);
CREATE INDEX idx_stays_floor ON stays (floor_number);

-- 3. 旅客文字與回饋紀錄表 (Feedback Messages)
CREATE TABLE guest_feedback_messages (
    id VARCHAR(36) PRIMARY KEY,
    stay_id VARCHAR(36) NOT NULL REFERENCES stays(id) ON DELETE CASCADE,
    guest_id VARCHAR(36) NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
    channel VARCHAR(50) NOT NULL, -- '房內智慧助理', 'LINE官方客服', '問卷即時填寫', '櫃檯客服紀錄'
    raw_content TEXT NOT NULL,
    received_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    processing_status VARCHAR(20) DEFAULT 'PENDING'
);
CREATE INDEX idx_messages_received_at ON guest_feedback_messages (received_at DESC);
CREATE INDEX idx_messages_stay ON guest_feedback_messages (stay_id);

-- 4. AI 情緒深度分析與雷達數值表 (Sentiment Intelligence by Gemini)
CREATE TABLE sentiment_analyses (
    id VARCHAR(36) PRIMARY KEY,
    message_id VARCHAR(36) UNIQUE NOT NULL REFERENCES guest_feedback_messages(id) ON DELETE CASCADE,
    primary_sentiment VARCHAR(30) NOT NULL, -- '開心', '平靜', '焦慮', '不滿', '憤怒'
    risk_score INT NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
    alert_level VARCHAR(20) NOT NULL CHECK (alert_level IN ('GREEN', 'YELLOW', 'ORANGE', 'RED')),
    radar_scores_json JSONB NOT NULL, -- {"urgency": 90, "dissatisfaction": 85, "anxiety": 70, "patience": 15, "satisfaction": 20}
    category VARCHAR(50) NOT NULL, -- '等待時間', '房間清潔', '設備故障', '服務態度', '噪音環境', '餐飲品質'
    department VARCHAR(50) NOT NULL,
    root_cause TEXT NOT NULL,
    key_phrases TEXT[] NOT NULL,
    suggested_action TEXT NOT NULL,
    empathy_script TEXT NOT NULL,
    compensation_option TEXT NOT NULL,
    sla_target_minutes INT DEFAULT 15,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sentiment_alert_level ON sentiment_analyses (alert_level);
CREATE INDEX idx_sentiment_category ON sentiment_analyses (category);
CREATE INDEX idx_sentiment_risk ON sentiment_analyses (risk_score DESC);

-- 5. 即時雷達預警與員工派工表 (Radar Alert Dispatches)
CREATE TABLE radar_alerts (
    id VARCHAR(36) PRIMARY KEY,
    sentiment_analysis_id VARCHAR(36) NOT NULL REFERENCES sentiment_analyses(id) ON DELETE CASCADE,
    alert_severity VARCHAR(20) NOT NULL CHECK (alert_severity IN ('RED', 'ORANGE', 'YELLOW', 'GREEN')),
    target_department VARCHAR(50) NOT NULL,
    assigned_staff_name VARCHAR(100),
    dispatch_status VARCHAR(20) DEFAULT 'DISPATCHED' CHECK (dispatch_status IN ('DISPATCHED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED')),
    dispatched_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ
);
CREATE INDEX idx_alerts_dispatch_status ON radar_alerts (dispatch_status);
CREATE INDEX idx_alerts_severity ON radar_alerts (alert_severity);

-- 6. 主動關懷處置紀錄表 (Proactive Care & Recovery Interventions)
CREATE TABLE proactive_interventions (
    id VARCHAR(36) PRIMARY KEY,
    alert_id VARCHAR(36) NOT NULL REFERENCES radar_alerts(id) ON DELETE CASCADE,
    handler_name VARCHAR(100) NOT NULL,
    empathy_script_used TEXT,
    action_taken_detail TEXT NOT NULL,
    compensation_item VARCHAR(255),
    guest_recovery_sentiment VARCHAR(50), -- 處置後旅客反饋
    prevented_complaint BOOLEAN DEFAULT TRUE,
    completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_interventions_alert ON proactive_interventions (alert_id);
CREATE INDEX idx_interventions_prevented ON proactive_interventions (prevented_complaint);
`;
