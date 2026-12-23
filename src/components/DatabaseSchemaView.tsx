import React, { useState } from 'react';
import { 
  Database, 
  Table, 
  Key, 
  Link, 
  Copy, 
  Check, 
  Code2, 
  Terminal, 
  Layers,
  Sparkles,
  Search,
  ExternalLink
} from 'lucide-react';
import { DATABASE_TABLES, SQL_DDL_POSTGRES } from '../databaseSchema';

export const DatabaseSchemaView: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState(DATABASE_TABLES[0].tableName);
  const [copiedSql, setCopiedSql] = useState(false);
  const [activeTab, setActiveTab] = useState<'tables' | 'erd' | 'ddl' | 'queries'>('tables');

  const currentTable = DATABASE_TABLES.find((t) => t.tableName === selectedTable) || DATABASE_TABLES[0];

  const handleCopySql = () => {
    navigator.clipboard.writeText(SQL_DDL_POSTGRES);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Database className="w-4 h-4" /> 關聯資料庫架構設計 (Database Architecture & DDL)
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-1">
              全套關聯表設計 · 專為 AI 實時情緒雷達與派工 SLA 打造
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              包含旅客主檔 (Guests)、住宿客房 (Stays)、全通路反饋 (Messages)、Gemini 深度情緒維度 (Sentiment Intelligence)、即時預警派工 (Alerts) 及主動關懷挽回 (Interventions) 六大核心實體。
            </p>
          </div>

          {/* Sub Navigation */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl text-xs">
            <button
              onClick={() => setActiveTab('tables')}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                activeTab === 'tables' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              資料表架構
            </button>
            <button
              onClick={() => setActiveTab('erd')}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                activeTab === 'erd' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              實體關係 (ERD)
            </button>
            <button
              onClick={() => setActiveTab('ddl')}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                activeTab === 'ddl' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              SQL DDL 腳本
            </button>
            <button
              onClick={() => setActiveTab('queries')}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                activeTab === 'queries' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              核心業務查詢
            </button>
          </div>
        </div>
      </div>

      {/* View Mode 1: Table Inspector */}
      {activeTab === 'tables' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Table List Selector */}
          <div className="lg:col-span-4 space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              核心資料表清單 ({DATABASE_TABLES.length})：
            </label>
            {DATABASE_TABLES.map((tbl) => {
              const isSelected = tbl.tableName === selectedTable;
              return (
                <button
                  key={tbl.tableName}
                  onClick={() => setSelectedTable(tbl.tableName)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-white">{tbl.tableName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-normal">
                      {tbl.columns.length} 欄位
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 line-clamp-1">
                    {tbl.displayName}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Table Details */}
          <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-bold text-amber-400">{currentTable.tableName}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {currentTable.displayName}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {currentTable.description}
                </p>
              </div>
            </div>

            {/* Column Schema Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 px-3 font-semibold">欄位名稱 (Column)</th>
                    <th className="py-2.5 px-3 font-semibold">資料型別 (Type)</th>
                    <th className="py-2.5 px-3 font-semibold">約束條件 (Constraints)</th>
                    <th className="py-2.5 px-3 font-semibold">業務意義與說明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {currentTable.columns.map((col, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-semibold text-white flex items-center gap-1.5">
                        {col.isPrimaryKey && <Key className="w-3 h-3 text-amber-400" />}
                        {col.isForeignKey && <Link className="w-3 h-3 text-blue-400" />}
                        {col.name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-amber-300/80">{col.type}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">{col.constraints}</td>
                      <td className="py-2.5 px-3 text-slate-300">{col.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Indexes */}
            <div className="pt-3 border-t border-slate-800">
              <div className="text-xs font-semibold text-slate-400 mb-1.5">最佳化高並發索引 (Indexes)：</div>
              <div className="flex flex-wrap gap-2">
                {currentTable.indexes.map((idxStr, i) => (
                  <span key={i} className="text-xs font-mono px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                    {idxStr}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Mode 2: Interactive ERD Visualizer */}
      {activeTab === 'erd' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" /> 系統實體關聯圖 (Entity Relationship Diagram - ERD)
            </h3>
            <span className="text-xs text-slate-400">1:N 階層關聯模型</span>
          </div>

          {/* Interactive Visual Graph Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* 1. guests */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-mono font-bold text-xs text-amber-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Table className="w-3.5 h-3.5" /> guests (旅客主檔)
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (UUID)</li>
                <li>full_name (VARCHAR)</li>
                <li>phone_number (VARCHAR)</li>
                <li>vip_tier (ENUM)</li>
                <li>preferences_json (JSONB)</li>
              </ul>
            </div>

            {/* 2. stays */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-mono font-bold text-xs text-blue-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Table className="w-3.5 h-3.5" /> stays (住宿與客房)
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (UUID)</li>
                <li className="text-blue-300 flex items-center gap-1"><Link className="w-3 h-3 text-blue-400" /> FK guest_id -&gt; guests.id</li>
                <li>room_number (VARCHAR)</li>
                <li>floor_number (INT)</li>
                <li>stay_status (ENUM)</li>
              </ul>
            </div>

            {/* 3. guest_feedback_messages */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-mono font-bold text-xs text-purple-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Table className="w-3.5 h-3.5" /> guest_feedback_messages
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (UUID)</li>
                <li className="text-blue-300 flex items-center gap-1"><Link className="w-3 h-3 text-blue-400" /> FK stay_id -&gt; stays.id</li>
                <li>channel (VARCHAR)</li>
                <li>raw_content (TEXT)</li>
                <li>received_at (TIMESTAMPTZ)</li>
              </ul>
            </div>

            {/* 4. sentiment_analyses */}
            <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/30 space-y-2 shadow-lg">
              <div className="font-mono font-bold text-xs text-emerald-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> sentiment_analyses (AI雷達)
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (UUID)</li>
                <li className="text-blue-300 flex items-center gap-1"><Link className="w-3 h-3 text-blue-400" /> FK message_id (UNIQUE)</li>
                <li className="text-red-400">risk_score (INT 0-100)</li>
                <li className="text-amber-300">alert_level (ENUM)</li>
                <li>radar_scores_json (JSONB)</li>
                <li>category (VARCHAR)</li>
                <li>root_cause (TEXT)</li>
              </ul>
            </div>

            {/* 5. radar_alerts */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-mono font-bold text-xs text-red-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Table className="w-3.5 h-3.5" /> radar_alerts (警示派工)
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (VARCHAR)</li>
                <li className="text-blue-300 flex items-center gap-1"><Link className="w-3 h-3 text-blue-400" /> FK sentiment_analysis_id</li>
                <li>target_department (VARCHAR)</li>
                <li>assigned_staff_name (VARCHAR)</li>
                <li>dispatch_status (ENUM)</li>
                <li>dispatched_at (TIMESTAMPTZ)</li>
              </ul>
            </div>

            {/* 6. proactive_interventions */}
            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-2">
              <div className="font-mono font-bold text-xs text-emerald-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <Table className="w-3.5 h-3.5" /> proactive_interventions (主動關懷)
              </div>
              <ul className="text-xs font-mono text-slate-400 space-y-1">
                <li className="text-amber-300 font-semibold flex items-center gap-1"><Key className="w-3 h-3 text-amber-400" /> PK id (UUID)</li>
                <li className="text-blue-300 flex items-center gap-1"><Link className="w-3 h-3 text-blue-400" /> FK alert_id</li>
                <li>empathy_script_used (TEXT)</li>
                <li>compensation_item (VARCHAR)</li>
                <li>guest_recovery_sentiment (VARCHAR)</li>
                <li>prevented_complaint (BOOLEAN)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* View Mode 3: SQL DDL */}
      {activeTab === 'ddl' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                PostgreSQL 生產環境 DDL 建表與索引指令碼
              </h3>
            </div>
            <button
              onClick={handleCopySql}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-950" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? '已複製 SQL' : '一鍵複製 DDL'}</span>
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto leading-relaxed max-h-[500px]">
            {SQL_DDL_POSTGRES}
          </pre>
        </div>
      )}

      {/* View Mode 4: Core Queries */}
      {activeTab === 'queries' && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Terminal className="w-4 h-4 text-emerald-400" /> 雷達核心即時查詢範例 (High Performance SQL Queries)
          </h3>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-amber-400">
                1. 查詢逾時未接單之高風險紅色緊急客訴 (SLA Breaches Detector)
              </div>
              <pre className="text-xs font-mono text-slate-300 overflow-x-auto p-2 bg-slate-900/60 rounded">
{`SELECT a.id AS alert_id, s.room_number, g.full_name, g.vip_tier,
       sa.risk_score, sa.category, sa.root_cause,
       EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - a.dispatched_at))/60 AS waiting_minutes
FROM radar_alerts a
JOIN sentiment_analyses sa ON a.sentiment_analysis_id = sa.id
JOIN guest_feedback_messages m ON sa.message_id = m.id
JOIN stays s ON m.stay_id = s.id
JOIN guests g ON s.guest_id = g.id
WHERE a.alert_severity = 'RED'
  AND a.dispatch_status = 'DISPATCHED'
  AND a.acknowledged_at IS NULL
ORDER BY sa.risk_score DESC;`}
              </pre>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-semibold text-emerald-400">
                2. 統計各部門主動關懷成功率與潛在客訴挽回率 (Department Recovery ROI)
              </div>
              <pre className="text-xs font-mono text-slate-300 overflow-x-auto p-2 bg-slate-900/60 rounded">
{`SELECT sa.department,
       COUNT(a.id) AS total_dispatched_alerts,
       SUM(CASE WHEN p.prevented_complaint = TRUE THEN 1 ELSE 0 END) AS successfully_recovered,
       ROUND(SUM(CASE WHEN p.prevented_complaint = TRUE THEN 1.0 ELSE 0 END) / COUNT(a.id) * 100, 1) AS recovery_rate_pct
FROM radar_alerts a
JOIN sentiment_analyses sa ON a.sentiment_analysis_id = sa.id
LEFT JOIN proactive_interventions p ON a.id = p.alert_id
GROUP BY sa.department
ORDER BY recovery_rate_pct DESC;`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
