import { GuestMessage, SentimentAnalysis } from '../types';

export type ReplyLanguage = 'zh-TW' | 'en' | 'ja' | 'ko';
export type ReplyTone = 'luxury' | 'warm' | 'concise' | 'apology';

export function generateHeuristicAnalysis(text: string): SentimentAnalysis {
  let sentiment: SentimentAnalysis['sentiment'] = '平靜';
  let sentimentEnglish: SentimentAnalysis['sentimentEnglish'] = 'Satisfied';
  let riskScore = 15;
  let alertLevel: SentimentAnalysis['alertLevel'] = 'green';
  let category: SentimentAnalysis['category'] = '其他諮詢';
  let department: SentimentAnalysis['department'] = '櫃檯客務部';
  let rootCause = '旅客日常一般諮詢或服務互動';
  let keyPhrases = ['一般諮詢'];
  let suggestedAction = '維持熱情親切態度，確認旅客入住需求並主動提供協助。';
  let empathyScript = '您好！非常高興為您服務，請問今天有什麼我可以立即協助您的嗎？';
  let compensationOption = '主動致贈手繪旅遊地圖及館內設施指南。';
  let slaMinutes = 30;

  let urgency = 20;
  let dissatisfaction = 10;
  let anxiety = 15;
  let patience = 85;
  let satisfaction = 80;

  // Pattern detection
  if (/等很久|排隊|太久|慢死|多久|進不去|還沒好|等待|退房等|還沒拿到/.test(text)) {
    category = '等待時間';
    department = '櫃檯客務部';
    rootCause = '辦理入住/退房人流尖峰導致等候過長，缺乏即時引導與奉茶緩解';
    sentiment = /很差|氣死|爛|差勁|不耐煩|受不了/.test(text) ? '憤怒' : '不滿';
    sentimentEnglish = sentiment === '憤怒' ? 'Frustrated' : 'Disappointed';
    riskScore = sentiment === '憤怒' ? 88 : 68;
    alertLevel = sentiment === '憤怒' ? 'red' : 'orange';
    urgency = 85;
    dissatisfaction = 78;
    anxiety = 62;
    patience = 20;
    satisfaction = 25;
    keyPhrases = ['等待時間過長', '排隊壅塞', '等候未獲安撫'];
    suggestedAction = '立即請大廳副理親自奉上迎賓特色茶點，並安排專屬快速通道立即完成入住房卡設定。';
    empathyScript = '貴賓您好，非常抱歉讓您舟車勞頓抵達後還要久候！我是大廳副理，已為您備好專屬房卡，請容我親自為您遞送並引導入房。';
    compensationOption = '提供延遲退房至 14:00 及大廳酒吧精緻迎賓調飲兌換券。';
    slaMinutes = 5;
  } else if (/冷氣|壞掉|故障|不冷|熱風|電視|熱水|插座|漏水|馬桶|吹風機|wifi|網路|沒電|怪聲|空調/.test(text)) {
    category = '設備故障';
    department = '工程維修部';
    rootCause = '客房硬體機能異常影響休息品質，旅客無法享受標準住宿配備';
    sentiment = /睡不著|熱死|無法|冷氣一直|哭|熱醒/.test(text) ? '焦慮' : '不滿';
    sentimentEnglish = sentiment === '焦慮' ? 'Anxious' : 'Disappointed';
    riskScore = 78;
    alertLevel = 'orange';
    urgency = 90;
    dissatisfaction = 72;
    anxiety = 78;
    patience = 32;
    satisfaction = 28;
    keyPhrases = ['客房設備故障', '影響休息', '需即時工程排查'];
    suggestedAction = '10分鐘內派資深工程師攜帶替換備品至客房檢修；若無法在15分鐘內排除，立即安排同級或升等客房換房。';
    empathyScript = '十分抱歉讓房內設備影響了您的寶貴休憩時間！我們工程師已在前往您房間的路上，若造成不便我們隨時為您安排換房。';
    compensationOption = '若檢修超過15分鐘直接升等行政景觀套房，並致贈主廚手工點心盒。';
    slaMinutes = 10;
  } else if (/髒|頭髮|污漬|黃漬|毛巾|浴巾|灰塵|臭|味道|蟑螂|蟲|沒換|被單|床單|清潔|垃圾/.test(text)) {
    category = '房間清潔';
    department = '房務部';
    rootCause = '客房清潔巡檢疏漏，觸及五星級旅客對衛生安全的底線標準';
    sentiment = '憤怒';
    sentimentEnglish = 'Frustrated';
    riskScore = 92;
    alertLevel = 'red';
    urgency = 95;
    dissatisfaction = 92;
    anxiety = 70;
    patience = 12;
    satisfaction = 12;
    keyPhrases = ['客房衛生不佳', '清潔標準疑慮', '嚴重影響體驗'];
    suggestedAction = '房務主管親自登門深致歉意，立即更換全新高溫消毒備品，並指派兩位資深房務員徹底重新整理或立即更換全新房間。';
    empathyScript = '非常慚愧讓您遇到衛生細節不周的情況！這絕不符合我們的清潔標準，房務主管正親自帶領專員前往為您全面重整並安排換房。';
    compensationOption = '客房全面升等，免除當晚客房清潔服務費，並贈送雙人自助晚餐招待券。';
    slaMinutes = 8;
  } else if (/早餐|晚餐|餐廳|鬆餅|上菜|出餐|冷掉|難吃|太鹹|口味|餐點|咖啡|餐飲|自助餐|吃不到/.test(text)) {
    category = '餐飲品質';
    department = '餐飲部';
    rootCause = '餐飲出餐節奏或菜色品質不如預期，導致用餐體驗與行程受影響';
    sentiment = /趕不上|來不及|空著肚子|氣|差/.test(text) ? '焦慮' : '不滿';
    sentimentEnglish = sentiment === '焦慮' ? 'Anxious' : 'Disappointed';
    riskScore = /趕不上|來不及|空著肚子/.test(text) ? 74 : 62;
    alertLevel = riskScore >= 70 ? 'orange' : 'yellow';
    urgency = 80;
    dissatisfaction = 68;
    anxiety = 70;
    patience = 35;
    satisfaction = 38;
    keyPhrases = ['餐飲出餐延誤', '口味品質疑慮', '影響後續行程'];
    suggestedAction = '由餐廳副理立即前往關懷，加速出餐或提供主廚特製外帶餐盒，必要時減免該筆餐飲費用。';
    empathyScript = '貴賓您好，非常抱歉讓您的用餐體驗打折了！我已請廚房為您優先處理並準備貼心外帶餐點，請讓我們為您挽回這份美好時光。';
    compensationOption = '當次餐點費用減免或贈送大廳酒吧飲品與手工甜點兌換券。';
    slaMinutes = 10;
  } else if (/態度|冷漠|兇|白眼|不理|忽視|生氣|叫經理|主管|投訴/.test(text)) {
    category = '服務態度';
    department = '當值大廳經理';
    rootCause = '前線人員溝通語氣或情緒管理未達標準，使旅客感受到被忽視或不尊重';
    sentiment = '憤怒';
    sentimentEnglish = 'Frustrated';
    riskScore = 95;
    alertLevel = 'red';
    urgency = 95;
    dissatisfaction = 95;
    anxiety = 60;
    patience = 10;
    satisfaction = 10;
    keyPhrases = ['服務應對不佳', '要求主管出面', '高度客訴風險'];
    suggestedAction = '由當值大廳副理親自至旅客所在位置或致電，以誠懇同理心全神傾聽，不辯解、專注解決問題，並記錄當班同仁狀況。';
    empathyScript = '貴賓您好，我是今日的當值客務經理。得知方才同仁的服務讓您感到不適，我感到無比自責與遺憾，特此前來親自向您致歉。';
    compensationOption = '經理親筆簽名致歉函、升級行政酒廊使用禮遇，並承諾專人追蹤後續每項服務。';
    slaMinutes = 5;
  } else if (/吵|隔音|聲音|施工|隔壁|大聲|音樂|腳步聲|派對|重低音/.test(text)) {
    category = '噪音環境';
    department = '櫃檯客務部';
    rootCause = '客房周遭環境音量干擾休息，旅客睡眠品質受損產生煩躁焦慮';
    sentiment = '焦慮';
    sentimentEnglish = 'Anxious';
    riskScore = 72;
    alertLevel = 'orange';
    urgency = 80;
    dissatisfaction = 65;
    anxiety = 85;
    patience = 30;
    satisfaction = 35;
    keyPhrases = ['環境噪音困擾', '睡眠障礙', '需要安靜空間'];
    suggestedAction = '值班主管主動聯絡鄰房或噪音源頭溝通；如為外在不可抗力，立即為旅客更換至安靜高樓層角落客房。';
    empathyScript = '知道噪音打擾了您的休息真是太過意不去了！我們已為您準備了極為靜謐的高樓層客房，行李由我們為您移轉，您先安心放鬆。';
    compensationOption = '贈送天然薰衣草舒眠精油噴霧、降噪耳塞組及延後退房。';
    slaMinutes = 15;
  } else if (/好吃|讚|很棒|親切|謝謝|感謝|滿意|舒服|乾淨|美麗|專業|貼心|景觀好|感動|超棒/.test(text)) {
    category = '正面好評';
    department = '櫃檯客務部';
    rootCause = '員工親切服務與設施品質超越旅客期待，產生高滿意度';
    sentiment = '開心';
    sentimentEnglish = 'Delighted';
    riskScore = 5;
    alertLevel = 'green';
    urgency = 10;
    dissatisfaction = 5;
    anxiety = 5;
    patience = 95;
    satisfaction = 98;
    keyPhrases = ['五星服務體驗', '由衷讚賞', '忠誠回頭客潛力'];
    suggestedAction = '於系統內標記該名旅客喜好，回傳真摯感謝訊息，並內部表揚受提及的優秀員工。';
    empathyScript = '聽到您住得如此舒心，全體團隊都倍感溫暖與鼓舞！您的肯定是我們最珍貴的動力，期待為您留下更多美好回憶！';
    compensationOption = '在系統建立 VIP 喜好檔案，下次入住享迎賓特調與房型優先安排。';
    slaMinutes = 60;
  } else if (/來不及|急|擔心|焦慮|找不到|怎麼辦|緊張/.test(text)) {
    category = '其他諮詢';
    department = '櫃檯客務部';
    rootCause = '旅客面臨突發狀況或資訊不確定，需要即時主動引導與協助';
    sentiment = '焦慮';
    sentimentEnglish = 'Anxious';
    riskScore = 48;
    alertLevel = 'yellow';
    urgency = 70;
    dissatisfaction = 35;
    anxiety = 80;
    patience = 50;
    satisfaction = 55;
    keyPhrases = ['急迫協助需求', '情緒焦慮', '需即時指引'];
    suggestedAction = '立即致電旅客確認需求，指派禮賓專員協助處理交通、寄物或館內指引。';
    empathyScript = '別擔心，請交給我們來幫您處理！我現在立刻確認最新狀況並即時向您回報。';
    compensationOption = '主動提供專人導引與即時聯繫窗口卡片。';
    slaMinutes = 10;
  }

  // Risk amplifier modifiers (real-world hospitality sensitivity cues)
  if (category !== '正面好評') {
    const bonusTags: string[] = [];
    if (/老人|長輩|小孩|嬰兒|懷孕|輪椅/.test(text)) {
      riskScore += 7;
      urgency += 8;
      patience -= 8;
      bonusTags.push('高關懷族群同行');
    }
    if (/明天.*演講|會議|競標|婚禮|趕飛機|行程|退房/.test(text)) {
      riskScore += 6;
      anxiety += 10;
      urgency += 8;
      bonusTags.push('重要行程時間壓力');
    }
    if (/google|一星|1星|負評|po網|爆料|新聞|投訴|消保|退錢/.test(text)) {
      riskScore += 10;
      dissatisfaction += 10;
      bonusTags.push('外部輿情擴散風險');
    }
    if (bonusTags.length > 0) {
      keyPhrases = [...keyPhrases.slice(0, 2), ...bonusTags.slice(0, 2)];
    }

    riskScore = Math.max(0, Math.min(100, riskScore));
    urgency = Math.max(0, Math.min(100, urgency));
    dissatisfaction = Math.max(0, Math.min(100, dissatisfaction));
    anxiety = Math.max(0, Math.min(100, anxiety));
    patience = Math.max(0, Math.min(100, patience));
    satisfaction = Math.max(0, Math.min(100, satisfaction));

    if (riskScore >= 82) {
      alertLevel = 'red';
      slaMinutes = Math.min(slaMinutes, 5);
    } else if (riskScore >= 60) {
      alertLevel = 'orange';
      slaMinutes = Math.min(slaMinutes, 10);
    } else if (riskScore >= 35) {
      alertLevel = 'yellow';
    } else {
      alertLevel = 'green';
    }
  }

  return {
    sentiment,
    sentimentEnglish,
    riskScore,
    alertLevel,
    radarScores: { urgency, dissatisfaction, anxiety, patience, satisfaction },
    category,
    department,
    rootCause,
    keyPhrases,
    suggestedAction,
    empathyScript,
    compensationOption,
    slaMinutes,
  };
}

export function buildMultilingualReply(
  msg: GuestMessage,
  lang: ReplyLanguage,
  tone: ReplyTone
): string {
  const name = msg.guestName || '貴賓';
  const room = msg.roomNumber ? ` ${msg.roomNumber} 房` : '';
  const roomEn = msg.roomNumber ? `Room ${msg.roomNumber}` : 'your room';
  const category = msg.analysis?.category || '其他諮詢';
  const comp = msg.analysis?.compensationOption || '專屬迎賓禮遇與專人協助';
  const isPositive = category === '正面好評';

  if (lang === 'en') {
    if (isPositive) {
      return `Dear ${name}, thank you so much for your kind words regarding your stay in ${roomEn}. We are delighted to hear you had a wonderful experience and have shared your compliments with our team. We look forward to welcoming you back soon!`;
    }
    if (tone === 'concise') {
      return `Hi ${name}, we sincerely apologize for the ${category === '等待時間' ? 'waiting time' : category === '設備故障' ? 'room facility issue' : category === '房間清潔' ? 'housekeeping oversight' : category === '噪音環境' ? 'noise disturbance' : 'inconvenience'} at ${roomEn}. Our ${msg.analysis?.department || 'duty team'} is handling this immediately and will update you within ${msg.analysis?.slaMinutes || 10} minutes.`;
    }
    if (tone === 'apology') {
      return `Dear ${name}, I am the Duty Manager on shift. Please accept my deepest apologies for the experience you encountered in ${roomEn}. This falls short of our five-star standards. I am personally overseeing the resolution right now, and we would like to offer you the following goodwill gesture: ${comp}. May I call or visit you shortly?`;
    }
    return `Dear ${name}, thank you for letting us know right away. We are truly sorry for the inconvenience affecting your stay in ${roomEn}. Our dedicated team is already on the way to resolve this promptly. As a token of our care, we would like to arrange a special gesture for you so the rest of your stay is truly relaxing.`;
  }

  if (lang === 'ja') {
    if (isPositive) {
      return `${name}様、この度はご滞在について温かいお言葉をいただき誠にありがとうございます。スタッフ一同大変嬉しく存じます。またのお越しを心よりお待ちしております。`;
    }
    if (tone === 'concise') {
      return `${name}様、${roomEn}にてご不便をおかけし大変申し訳ございません。現在担当部署が至急対応しており、${msg.analysis?.slaMinutes || 10}分以内に改めてご連絡いたします。`;
    }
    return `${name}様、この度は私どもの至らぬ点により大変ご迷惑をおかけしましたことを心よりお詫び申し上げます。直ちに責任者がお部屋へお伺いし、迅速に改善いたします。今後とも快適にお過ごしいただけるよう、特別なおもてなしをご用意しております。`;
  }

  if (lang === 'ko') {
    if (isPositive) {
      return `${name} 고객님, 소중한 후기를 남겨주셔서 진심으로 감사드립니다. 고객님의 따뜻한 말씀은 저희 직원 모두에게 큰 힘이 됩니다. 다음에도 더욱 완벽한 서비스로 모시겠습니다.`;
    }
    return `${name} 고객님, ${roomEn} 이용 중 불편을 드려 진심으로 사과드립니다. 현재 담당 부서가 즉시 확인 및 조치 중이며, ${msg.analysis?.slaMinutes || 10}분 이내에 빠른 안내를 드리겠습니다. 편안한 투숙이 되실 수 있도록 최선을 다하겠습니다.`;
  }

  // Traditional Chinese (zh-TW)
  if (isPositive) {
    return `${name} 您好！由衷感謝您對${room}住宿體驗的肯定與讚美，全體團隊看到您的回饋都備感溫暖與鼓舞！我們已將您的喜好記錄於貴賓檔案中，期待下次再次為您創造更美好的回憶！`;
  }

  switch (tone) {
    case 'concise':
      return `${name} 您好，非常抱歉讓您在${room}遇到「${category}」的不便。${msg.analysis?.department || '責任單位'}已立即接單處置中，預計於 ${msg.analysis?.slaMinutes || 10} 分鐘內完成並主動向您回報！`;
    case 'warm':
      return `${name} 您好，真的太不好意思讓您受到影響了！我們完全理解您的感受，團隊已經立刻動身前往協助處理，希望能幫您把好心情找回來。稍後也會為您送上：${comp}，請放心交給我們！`;
    case 'apology':
      return `${name} 您好，我是今日的當值客務經理。得知您在${room}發生「${category}」的狀況，我感到無比自責，這絕不符合本館的服務標準。我已親自督導${msg.analysis?.department || '相關部門'}全力排除問題，並為您安排：${comp}。請問方便讓我親自向您致意嗎？`;
    default:
      return msg.analysis?.empathyScript || `${name} 您好，非常抱歉讓您久候或感到不便，我們已安排專人立即為您處理！`;
  }
}

export function buildStaffAlertPreview(msg: GuestMessage): string {
  const levelLabel =
    msg.analysis?.alertLevel === 'red'
      ? '🔴 紅色緊急預警'
      : msg.analysis?.alertLevel === 'orange'
      ? '🟠 橙色警示通報'
      : msg.analysis?.alertLevel === 'yellow'
      ? '🟡 黃色關注提醒'
      : '🟢 正面好評通知';

  return `[AI 旅館情緒雷達・即時推播]
${levelLabel} | 風險指數 ${msg.analysis?.riskScore ?? 0}%
房號：${msg.roomNumber}（${msg.guestName}${msg.vipTier ? ` / ${msg.vipTier}` : ''}）
來源：${msg.channel} | 分類：${msg.analysis?.category || '其他諮詢'}
主要情緒：${msg.analysis?.sentiment || '平靜'} (${msg.analysis?.sentimentEnglish || 'Satisfied'})
AI 根因：${msg.analysis?.rootCause || '待確認'}
派工單位：${msg.analysis?.department || '櫃檯客務部'}
SLA 時限：${msg.analysis?.slaMinutes ?? 10} 分鐘內主動聯繫
建議處置：${msg.analysis?.suggestedAction || '請立即確認旅客狀況'}`;
}

export function computeLiveStats(messages: GuestMessage[]) {
  const total = messages.length || 1;
  const categoryMap = new Map<string, number>();
  const emotionMap = new Map<string, number>();

  for (const m of messages) {
    const cat = m.analysis?.category || '其他諮詢';
    const emo = m.analysis?.sentiment || '平靜';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    emotionMap.set(emo, (emotionMap.get(emo) || 0) + 1);
  }

  const alertMessages = messages.filter((m) => m.analysis?.alertLevel !== 'green');
  const resolvedAlerts = alertMessages.filter((m) => m.status === 'resolved');
  const redAlerts = messages.filter((m) => m.analysis?.alertLevel === 'red' && m.status !== 'resolved').length;
  const orangeAlerts = messages.filter((m) => m.analysis?.alertLevel === 'orange' && m.status !== 'resolved').length;
  const yellowAlerts = messages.filter((m) => m.analysis?.alertLevel === 'yellow' && m.status !== 'resolved').length;

  const recoveryRateNum =
    alertMessages.length > 0
      ? Math.round((resolvedAlerts.length / alertMessages.length) * 1000) / 10
      : 100;

  const avgSatisfaction = Math.round(
    messages.reduce((sum, m) => sum + (m.analysis?.radarScores?.satisfaction ?? 70), 0) / total
  );

  const avgRisk = Math.round(
    messages.reduce((sum, m) => sum + (m.analysis?.riskScore ?? 20), 0) / total
  );

  const topCategories = Array.from(categoryMap.entries())
    .filter(([name]) => name !== '正面好評')
    .sort((a, b) => b[1] - a[1]);

  return {
    totalFeedbacks: messages.length,
    totalAlerts: alertMessages.length,
    resolvedAlerts: resolvedAlerts.length,
    redAlerts,
    orangeAlerts,
    yellowAlerts,
    recoveryRate: `${recoveryRateNum}%`,
    recoveryRateNum,
    avgSatisfaction,
    avgRisk,
    categoryMap,
    emotionMap,
    topCategories,
  };
}

export function buildDynamicReport(messages: GuestMessage[], timeRange: string): string {
  const stats = computeLiveStats(messages);
  const top3 = stats.topCategories.slice(0, 3);
  const top3Text =
    top3.length > 0
      ? top3
          .map(
            ([name, count], i) =>
              `${i + 1}. ${name}：${count} 件（佔問題案件 ${Math.round((count / Math.max(stats.totalAlerts, 1)) * 100)}%）`
          )
          .join('\n')
      : '目前無負面客訴案件，整體表現優異。';

  const positiveCount =
    (stats.emotionMap.get('開心') || 0) + (stats.emotionMap.get('平靜') || 0);
  const positivePct = Math.round((positiveCount / Math.max(stats.totalFeedbacks, 1)) * 100);

  return `【AI 旅館情緒雷達・高階主管決策週報】
統計週期：${timeRange}
報告產生時間：${new Date().toLocaleString('zh-TW')}

■ 執行摘要 (Executive Summary)
本系統目前累計監控 ${stats.totalFeedbacks} 筆旅客文字回饋與客服互動，其中正向/平靜情緒佔比 ${positivePct}%，平均滿意指數為 ${stats.avgSatisfaction} 分、平均風險指數為 ${stats.avgRisk}/100。
預警案件共 ${stats.totalAlerts} 件（已主動關懷結案 ${stats.resolvedAlerts} 件，結案挽回率 ${stats.recoveryRate}）。
目前尚待處理：紅色緊急 ${stats.redAlerts} 件、橙色警示 ${stats.orangeAlerts} 件、黃色關注 ${stats.yellowAlerts} 件。

■ 前三大問題根因分析 (Top Root Causes)
${top3Text}

■ 跨部門改善具體行動方案 (Actionable Recommendations)
1. 櫃檯客務部：於週五至週日 15:00-17:00 入住尖峰啟動「移動式平板預辦入住＋大廳奉茶」，等候超過 15 分鐘自動觸發警示。
2. 工程維修部：建立客房空調與水壓預防性巡檢表，針對西曬與高樓層房型於 Check-in 前 1 小時先預冷測試。
3. 房務部：強化浴巾與床品「雙人核檢打卡制」，降低衛生疏漏帶來的紅色危機。
4. 餐飲部：高峰期建立廚房出餐逾 20 分鐘預警，即時主動說明並提供外帶選項。

■ 主動關懷延伸建議 (Next-Step Roadmap)
- 整合 LINE 官方帳號與 Google Reviews / Booking.com 輿情，建立跨通路單一雷達視窗。
- 導入離店前 2 小時自動微問卷，在旅客離館前最後一刻化解潛在負評。
- 串接房務 PMS 系統，讓「情緒預警 → 派工 → 結案 → 滿意回訪」全程自動化留痕。

核心價值：讓旅館從被動處理客訴，真正轉變成主動關心旅客。`;
}

export const FALLBACK_MANAGEMENT_REPORT = buildDynamicReport([], '過去7天');
