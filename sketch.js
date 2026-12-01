// ==========================================
// 1. 全域變數、地圖資料、飛鏢題庫與 NPC 導航設定
// ==========================================
let camYaw = Math.PI / 4;      // 水平旋轉角
let camPitch = -0.60;          // 俯仰角
let camZoom = 1.68;            // 預設放大跟隨倍率
const DEFAULT_YAW = Math.PI / 4;
const DEFAULT_PITCH = -0.60;
const DEFAULT_ZOOM = 1.68;

// 鏡頭平滑跟隨目標點
const camLookAt = { x: 0, y: -12, z: 15 };

let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let wantJump = false;

// 測驗、通關與計分狀態
let score = 0;
let answeredCount = 0;
let activeQuizIndex = -1;
let cooldownQuizIndex = -1;
let isModalOpen = false;
let isVictoryOpen = false;
let pendingVictoryAfterClose = false;
let navTargetIndex = 0;
let navBanner;

// 玩家角色自訂與面板收合狀態
const playerAppearance = {
  nickname: "快樂小玩家",
  shirtHex: "#ef4444",
  hairHex: "#1e293b",
  hasHat: true,
  hasBackpack: true,
  hasPet: true,
  panelCollapsed: false
};

// 6 枚集章徽章設定（對應 1～6 題，共 6 枚）
const STAMP_BADGES = [
  { name: "第1章 靶高徽章", color: "#38bdf8", zoneIndex: 0 },
  { name: "第2章 站位徽章", color: "#f472b6", zoneIndex: 1 },
  { name: "第3章 滿分徽章", color: "#34d399", zoneIndex: 2 },
  { name: "第4章 紅心徽章", color: "#fbbf24", zoneIndex: 3 },
  { name: "第5章 出鏢徽章", color: "#818cf8", zoneIndex: 4 },
  { name: "第6章 握鏢徽章", color: "#2dd4bf", zoneIndex: 5 }
];

// 3D 貼圖快取
let zoneBadgeTexPending = [];
let zoneBadgeTexSolved = [];
let npcBadgeTex = [];
let playerNameTex = null;
let cachedPlayerName = "";

// 5 座島嶼資料（頂面 y = 0，島心距 360，半寬 115）
const ISLANDS = [
  { name: "中央交通島", x: 0,    z: 0,    w: 230, d: 230, col: [238, 232, 220] },
  { name: "公園島",     x: -360, z: 0,    w: 230, d: 230, col: [154, 198, 138] },
  { name: "學校島",     x: 360,  z: 0,    w: 230, d: 230, col: [242, 235, 222] },
  { name: "市場島",     x: 0,    z: 360,  w: 230, d: 230, col: [228, 218, 204] },
  { name: "水岸島",     x: 0,    z: -360, w: 230, d: 230, col: [212, 174, 132] }
];

// 4 座橋樑資料（兩端深入島嶼內部重疊，確保主角無縫走上橋樑）
const BRIDGES = [
  { x: -180, z: 0,    w: 160, d: 62 },
  { x: 180,  z: 0,    w: 160, d: 62 },
  { x: 0,    z: 180,  w: 62,  d: 160 },
  { x: 0,    z: -180, w: 62,  d: 160 }
];

// 6 個圓環觸發點（1~6 編號與各島場景名稱相符）
const QUIZ_ZONES = [
  { id: 1, label: "中央交通路口", x: -55,  z: -55,  radius: 17, solved: false },
  { id: 2, label: "中央轉運站",   x: 55,   z: 55,   radius: 17, solved: false },
  { id: 3, label: "公園足球場",   x: -325, z: 58,   radius: 17, solved: false },
  { id: 4, label: "水岸河濱步道", x: -45,  z: -325, radius: 17, solved: false },
  { id: 5, label: "學校校舍前",   x: 315,  z: 56,   radius: 17, solved: false },
  { id: 6, label: "市場攤販街",   x: -58,  z: 315,  radius: 17, solved: false }
];

// 頭頂有「?」的飛鏢提示 NPC
const HINT_NPCS = [
  { name: "靶高教練",   quizIdx: 0, x: -85,  z: -25,  shirt: [96, 165, 250],  hint: "標準飛鏢靶的靶心（Bull）離地高度是 173 公分（5 英尺 8 英寸）。" },
  { name: "站位指導",   quizIdx: 1, x: 85,   z: 25,   shirt: [244, 114, 182], hint: "軟式飛鏢標準投擲線（Throw Line）距離靶面通常是 244 公分（8 英尺）。" },
  { name: "計分裁判",   quizIdx: 2, x: -395, z: 25,   shirt: [52, 211, 153],  hint: "單輪丟出 3 支鏢，全部命中最高分的 20 分三倍區（T20）就是 180 分！" },
  { name: "紅心達人",   quizIdx: 3, x: 45,   z: -395, shirt: [251, 191, 36],  hint: "靶心正中央的內紅心（Double Bull / 雙牛眼）通常算 50 分。" },
  { name: "出鏢學長",   quizIdx: 4, x: 395,  z: 22,   shirt: [129, 140, 248], hint: "出鏢後手腕與手指順勢往前延伸（Follow-through），能讓彈道更穩定。" },
  { name: "握鏢小幫手", quizIdx: 5, x: 42,   z: 392,  shirt: [45, 212, 191],  hint: "握鏢時重心靠近鏢身平衡點，手指輕放不死捏，釋放時才不會歪掉。" }
];

// 飛鏢題庫陣列（6 題）
const QUESTIONS = [
  {
    question: "在標準飛鏢比賽中，飛鏢靶正中央「紅心（Bull）」距離地面的標準垂直高度是多少公分？",
    options: ["150 公分", "173 公分", "185 公分", "200 公分"],
    answer: 1,
    explanation: "國際標準飛鏢靶心高度為 173 公分（5 英尺 8 英寸），無論男女與身高皆採用相同靶高。"
  },
  {
    question: "在常見的軟式飛鏢（Soft Darts）標準規則中，投擲線（Oche / Throw Line）距離靶面的距離是？",
    options: ["180 公分", "210 公分", "244 公分（8 英尺）", "300 公分"],
    answer: 2,
    explanation: "軟式飛鏢標準投擲距離為 244 公分（8 英尺）；硬式鋼鏢（Steel Darts）則為 237 公分（7 英尺 9.25 英寸）。"
  },
  {
    question: "飛鏢一輪共有 3 支鏢，若 3 支全部射中最高分的 20 分「三倍區（Triple 20）」，單輪總分是多少？",
    options: ["60 分", "120 分", "150 分", "180 分"],
    answer: 3,
    explanation: "單支三倍 20 分為 20 × 3 = 60 分，3 支全中就是 60 × 3 = 180 分，是飛鏢中最經典的滿分一輪。"
  },
  {
    question: "在飛鏢計分中，射中靶心最內圈的「內紅心（Double Bull / 雙牛眼）」一般計為幾分？",
    options: ["25 分", "50 分", "60 分", "100 分"],
    answer: 1,
    explanation: "外紅心（Single Bull）通常為 25 分，最中央的內紅心（Double Bull）則為 50 分。"
  },
  {
    question: "投擲飛鏢時，為什麼教練常提醒出手後要保持「跟進動作（Follow-through）」？",
    options: [
      "能讓鏢身旋轉更快、軌跡更穩定，減少手腕提前下壓造成的偏低",
      "可以讓飛鏢在空中轉彎飛回手上",
      "能把輕鏢變成重鏢",
      "只是為了擺姿勢好看，對準度沒有影響"
    ],
    answer: 0,
    explanation: "完整的跟進動作能讓手臂與手腕自然延伸完成釋放，避免提前收手或下壓導致鏢落點偏低。"
  },
  {
    question: "在飛鏢比賽或雙打／團體賽中，若要提高連續命中同一個目標區的穩定度，下列哪種做法最關鍵？",
    options: [
      "每次都換不同重量與握法的鏢",
      "保持站姿、握點與瞄準點一致，並搭配穩定呼吸與節奏",
      "閉上眼睛靠感覺盲射",
      "每次丟鏢都大幅助跑往前衝"
    ],
    answer: 1,
    explanation: "飛鏢是高度仰賴「重複性」的精準運動，固定站位、握點、視線焦點與出鏢節奏，才能穩定複製好手感。"
  }
];

// 主角狀態
const player = {
  x: 0,
  y: 0,
  z: 15,
  vy: 0,
  speed: 4.5,
  jumpForce: -8.5,
  gravity: 0.42,
  onGround: true,
  yaw: 0
};

// 點對點往返移動的路人與騎腳踏車的人
const travelers = [
  { a: { x: -420, z: -45 }, b: { x: -300, z: 35 },  speed: 1.0, hasBike: false, shirt: [251, 146, 60],  t: 0,   dir: 1 },
  { a: { x: 300,  z: 45 },  b: { x: 420,  z: -35 }, speed: 0.9, hasBike: false, shirt: [192, 132, 252], t: 0.4, dir: 1 },
  { a: { x: -310, z: 8 },   b: { x: 75,   z: -8 },  speed: 2.2, hasBike: true,  shirt: [52, 211, 153],  t: 0.2, dir: 1 },
  { a: { x: 310,  z: -8 },  b: { x: -75,  z: 8 },   speed: 2.3, hasBike: true,  shirt: [250, 204, 21],  t: 0.7, dir: -1 }
];

// HTML UI 元素參考
let scoreHud;
let sidebarPanel;
let stampTitleEl;
let stampCircles = [];
let charBodyEl;
let charCollapseBtn;
let nicknameInput;
let shirtColorInput;
let hairColorInput;
let hatCheckbox;
let backpackCheckbox;
let petCheckbox;
let modalBackdrop;
let modalCard;
let victoryBackdrop;
let victoryCard;

function isAnyOverlayOpen() {
  return isModalOpen || isVictoryOpen;
}

function isTypingInInput() {
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || active.isContentEditable;
}

function hexToRgb(hex, fallback = [239, 68, 68]) {
  if (!hex || typeof hex !== "string") return fallback;
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  return [r, g, b];
}

// ==========================================
// 2. 初始化、高清晰度 3D 標示貼圖、可收合側邊欄、題庫視窗與通關畫面
// ==========================================
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke();
  buildBadgeTextures();
  updatePlayerNameTexture();
  createHud();
  createSidePanel();
  createQuizModal();
  createVictoryModal();
  updateStampUI();
  applyPanelCollapseState();
}

function buildBadgeTextures() {
  zoneBadgeTexPending = QUIZ_ZONES.map((z) =>
    makeSignGraphics(`${z.id} ${z.label}`, "#ffffff", "#ea580c", "#0f172a", 640, 168, 66)
  );
  zoneBadgeTexSolved = QUIZ_ZONES.map((z) =>
    makeSignGraphics(`✓ ${z.id} ${z.label}`, "#dcfce7", "#16a34a", "#14532d", 640, 168, 62)
  );
  npcBadgeTex = HINT_NPCS.map((npc) =>
    makeSignGraphics(`? ${npc.name}`, "#fef08a", "#ca8a04", "#713f12", 520, 150, 60)
  );
}

function updatePlayerNameTexture() {
  const display = (playerAppearance.nickname || "").trim() || "快樂小玩家";
  if (display === cachedPlayerName && playerNameTex) return;
  cachedPlayerName = display;
  playerNameTex = makeSignGraphics(display, "rgba(15, 23, 42, 0.88)", "#38bdf8", "#ffffff", 460, 116, 46);
}

function makeSignGraphics(text, bgHex, borderHex, textHex, w, h, fontPx) {
  const g = createGraphics(w, h);
  g.clear();
  g.fill(bgHex);
  g.stroke(borderHex);
  g.strokeWeight(14);
  g.rect(10, 10, w - 20, h - 20, 999);

  g.noStroke();
  g.fill(textHex);
  g.textAlign(CENTER, CENTER);
  g.textSize(fontPx);
  g.textStyle(BOLD);
  g.text(text, w / 2, h / 2 + 3);
  return g;
}

function updateFollowTarget() {
  const targetX = player.x;
  const targetY = player.y - 12;
  const targetZ = player.z;

  camLookAt.x = lerp(camLookAt.x, targetX, 0.14);
  camLookAt.y = lerp(camLookAt.y, targetY, 0.14);
  camLookAt.z = lerp(camLookAt.z, targetZ, 0.14);
}

function getCameraPosition() {
  camPitch = constrain(camPitch, -1.35, -0.24);
  const radius = 820;
  return {
    x: camLookAt.x + radius * cos(camPitch) * cos(camYaw),
    y: camLookAt.y + radius * sin(camPitch),
    z: camLookAt.z + radius * cos(camPitch) * sin(camYaw)
  };
}

function drawBillboardBadge(tex, x, y, z, w, h) {
  if (!tex) return;
  const camPos = getCameraPosition();
  const dx = camPos.x - x;
  const dz = camPos.z - z;
  const yawToCam = atan2(dx, dz);

  push();
  translate(x, y, z);
  rotateY(yawToCam);
  noStroke();
  texture(tex);
  plane(w, h);
  pop();
}

function createHud() {
  scoreHud = createDiv("");
  scoreHud.style("position", "fixed");
  scoreHud.style("top", "18px");
  scoreHud.style("left", "274px");
  scoreHud.style("background", "rgba(255, 255, 255, 0.96)");
  scoreHud.style("backdrop-filter", "blur(8px)");
  scoreHud.style("padding", "11px 20px");
  scoreHud.style("border-radius", "16px");
  scoreHud.style("font-size", "17px");
  scoreHud.style("font-weight", "800");
  scoreHud.style("color", "#0f172a");
  scoreHud.style("box-shadow", "0 8px 24px rgba(15, 23, 42, 0.14)");
  scoreHud.style("pointer-events", "none");
  scoreHud.style("user-select", "none");
  scoreHud.style("z-index", "20");
  updateScoreHud();

  const helpBtn = createButton("HELP 導航提示 (H)");
  helpBtn.style("position", "fixed");
  helpBtn.style("top", "18px");
  helpBtn.style("right", "18px");
  helpBtn.style("background", "#fbbf24");
  helpBtn.style("color", "#0f172a");
  helpBtn.style("font-weight", "800");
  helpBtn.style("font-size", "16px");
  helpBtn.style("border", "2px solid #d97706");
  helpBtn.style("border-radius", "999px");
  helpBtn.style("padding", "11px 20px");
  helpBtn.style("cursor", "pointer");
  helpBtn.style("box-shadow", "0 8px 24px rgba(15, 23, 42, 0.16)");
  helpBtn.style("z-index", "20");
  helpBtn.mousePressed(triggerHelpNavigation);

  navBanner = createDiv("飛鏢挑戰已就緒｜走進 1～6 圓環答題，靠近「?」NPC 或按 HELP 可取得提示！");
  navBanner.style("position", "fixed");
  navBanner.style("top", "18px");
  navBanner.style("left", "50%");
  navBanner.style("transform", "translateX(-50%)");
  navBanner.style("background", "rgba(15, 23, 42, 0.92)");
  navBanner.style("backdrop-filter", "blur(8px)");
  navBanner.style("color", "#fef08a");
  navBanner.style("padding", "11px 22px");
  navBanner.style("border-radius", "16px");
  navBanner.style("font-size", "15px");
  navBanner.style("font-weight", "700");
  navBanner.style("line-height", "1.4");
  navBanner.style("box-shadow", "0 8px 24px rgba(0, 0, 0, 0.20)");
  navBanner.style("pointer-events", "none");
  navBanner.style("user-select", "none");
  navBanner.style("z-index", "20");
  navBanner.style("width", "min(520px, 36vw)");
  navBanner.style("text-align", "center");

  const tip = createDiv("左鍵拖曳旋轉 ｜ 滾輪縮放 ｜ Q/E 轉視角 ｜ R 重設 ｜ 方向鍵/WASD 移動 ｜ 空白鍵跳躍 ｜ H 導航");
  tip.style("position", "fixed");
  tip.style("bottom", "16px");
  tip.style("left", "56%");
  tip.style("transform", "translateX(-50%)");
  tip.style("background", "rgba(255, 255, 255, 0.95)");
  tip.style("backdrop-filter", "blur(8px)");
  tip.style("padding", "10px 22px");
  tip.style("border-radius", "999px");
  tip.style("font-size", "14px");
  tip.style("font-weight", "700");
  tip.style("color", "#1e293b");
  tip.style("box-shadow", "0 6px 20px rgba(15, 23, 42, 0.14)");
  tip.style("pointer-events", "none");
  tip.style("user-select", "none");
  tip.style("white-space", "nowrap");
  tip.style("z-index", "20");
}

function createSidePanel() {
  sidebarPanel = createDiv("");
  sidebarPanel.style("position", "fixed");
  sidebarPanel.style("top", "16px");
  sidebarPanel.style("left", "16px");
  sidebarPanel.style("width", "238px");
  sidebarPanel.style("display", "flex");
  sidebarPanel.style("flex-direction", "column");
  sidebarPanel.style("gap", "12px");
  sidebarPanel.style("z-index", "30");
  sidebarPanel.style("font-family", "sans-serif");

  // 1. 集章進度卡片（共 6 枚）
  const stampCard = createDiv("");
  stampCard.parent(sidebarPanel);
  stampCard.style("background", "rgba(255, 252, 247, 0.96)");
  stampCard.style("backdrop-filter", "blur(8px)");
  stampCard.style("border", "2px solid #f59e0b");
  stampCard.style("border-radius", "16px");
  stampCard.style("padding", "12px 14px");
  stampCard.style("box-shadow", "0 8px 22px rgba(15, 23, 42, 0.14)");

  stampTitleEl = createDiv("🏆 集章進度：0 / 6");
  stampTitleEl.parent(stampCard);
  stampTitleEl.style("font-size", "15px");
  stampTitleEl.style("font-weight", "800");
  stampTitleEl.style("color", "#1e293b");
  stampTitleEl.style("margin-bottom", "10px");

  const badgeRow = createDiv("");
  badgeRow.parent(stampCard);
  badgeRow.style("display", "flex");
  badgeRow.style("align-items", "center");
  badgeRow.style("justify-content", "space-between");
  badgeRow.style("gap", "4px");

  stampCircles = [];
  STAMP_BADGES.forEach((b) => {
    const circle = createDiv("☆");
    circle.parent(badgeRow);
    circle.attribute("title", b.name);
    circle.style("width", "29px");
    circle.style("height", "29px");
    circle.style("border-radius", "50%");
    circle.style("display", "flex");
    circle.style("align-items", "center");
    circle.style("justify-content", "center");
    circle.style("font-size", "14px");
    circle.style("font-weight", "800");
    circle.style("border", "2px solid #d97706");
    circle.style("background", "#fde68a");
    circle.style("color", "#92400e");
    circle.style("user-select", "none");
    stampCircles.push(circle);
  });

  // 2. 可收合的玩家角色設定卡片
  const charCard = createDiv("");
  charCard.parent(sidebarPanel);
  charCard.style("background", "rgba(255, 255, 255, 0.96)");
  charCard.style("backdrop-filter", "blur(8px)");
  charCard.style("border", "1.5px solid #cbd5e1");
  charCard.style("border-radius", "16px");
  charCard.style("padding", "12px 14px");
  charCard.style("box-shadow", "0 8px 22px rgba(15, 23, 42, 0.14)");
  charCard.style("color", "#0f172a");

  const headerRow = createDiv("");
  headerRow.parent(charCard);
  headerRow.style("display", "flex");
  headerRow.style("align-items", "center");
  headerRow.style("justify-content", "space-between");
  headerRow.style("gap", "8px");

  const charTitle = createDiv("👤 玩家角色設定");
  charTitle.parent(headerRow);
  charTitle.style("font-size", "15px");
  charTitle.style("font-weight", "800");
  charTitle.style("color", "#0f172a");

  charCollapseBtn = createButton("收合 ▲");
  charCollapseBtn.parent(headerRow);
  charCollapseBtn.style("padding", "4px 9px");
  charCollapseBtn.style("font-size", "12px");
  charCollapseBtn.style("font-weight", "700");
  charCollapseBtn.style("border", "1px solid #cbd5e1");
  charCollapseBtn.style("border-radius", "8px");
  charCollapseBtn.style("background", "#f8fafc");
  charCollapseBtn.style("color", "#334155");
  charCollapseBtn.style("cursor", "pointer");
  charCollapseBtn.mousePressed(() => {
    playerAppearance.panelCollapsed = !playerAppearance.panelCollapsed;
    applyPanelCollapseState();
  });

  charBodyEl = createDiv("");
  charBodyEl.parent(charCard);
  charBodyEl.style("margin-top", "10px");

  const nickLabel = createDiv("玩家暱稱：");
  nickLabel.parent(charBodyEl);
  nickLabel.style("font-size", "13px");
  nickLabel.style("font-weight", "700");
  nickLabel.style("color", "#475569");
  nickLabel.style("margin-bottom", "5px");

  nicknameInput = createInput(playerAppearance.nickname);
  nicknameInput.parent(charBodyEl);
  nicknameInput.attribute("maxlength", "12");
  nicknameInput.style("width", "100%");
  nicknameInput.style("box-sizing", "border-box");
  nicknameInput.style("padding", "7px 10px");
  nicknameInput.style("border", "1.5px solid #cbd5e1");
  nicknameInput.style("border-radius", "8px");
  nicknameInput.style("font-size", "14px");
  nicknameInput.style("font-weight", "600");
  nicknameInput.style("color", "#0f172a");
  nicknameInput.style("margin-bottom", "10px");
  nicknameInput.input(() => {
    playerAppearance.nickname = nicknameInput.value();
    updatePlayerNameTexture();
  });

  // 上衣顏色列
  const shirtRow = createDiv("");
  shirtRow.parent(charBodyEl);
  shirtRow.style("display", "flex");
  shirtRow.style("align-items", "center");
  shirtRow.style("justify-content", "space-between");
  shirtRow.style("margin-bottom", "8px");

  const shirtLabel = createSpan("上衣顏色：");
  shirtLabel.parent(shirtRow);
  shirtLabel.style("font-size", "13px");
  shirtLabel.style("font-weight", "700");
  shirtLabel.style("color", "#475569");

  shirtColorInput = createInput(playerAppearance.shirtHex, "color");
  shirtColorInput.parent(shirtRow);
  shirtColorInput.style("width", "44px");
  shirtColorInput.style("height", "24px");
  shirtColorInput.style("border", "1px solid #94a3b8");
  shirtColorInput.style("border-radius", "5px");
  shirtColorInput.style("padding", "0");
  shirtColorInput.style("cursor", "pointer");
  shirtColorInput.input(() => {
    playerAppearance.shirtHex = shirtColorInput.value();
  });

  // 頭髮顏色列
  const hairRow = createDiv("");
  hairRow.parent(charBodyEl);
  hairRow.style("display", "flex");
  hairRow.style("align-items", "center");
  hairRow.style("justify-content", "space-between");
  hairRow.style("margin-bottom", "10px");

  const hairLabel = createSpan("頭髮顏色：");
  hairLabel.parent(hairRow);
  hairLabel.style("font-size", "13px");
  hairLabel.style("font-weight", "700");
  hairLabel.style("color", "#475569");

  hairColorInput = createInput(playerAppearance.hairHex, "color");
  hairColorInput.parent(hairRow);
  hairColorInput.style("width", "44px");
  hairColorInput.style("height", "24px");
  hairColorInput.style("border", "1px solid #94a3b8");
  hairColorInput.style("border-radius", "5px");
  hairColorInput.style("padding", "0");
  hairColorInput.style("cursor", "pointer");
  hairColorInput.input(() => {
    playerAppearance.hairHex = hairColorInput.value();
  });

  // 配件勾選框
  hatCheckbox = makeToggleRow(charBodyEl, "戴帽子", playerAppearance.hasHat, (val) => {
    playerAppearance.hasHat = val;
  });
  backpackCheckbox = makeToggleRow(charBodyEl, "背背包", playerAppearance.hasBackpack, (val) => {
    playerAppearance.hasBackpack = val;
  });
  petCheckbox = makeToggleRow(charBodyEl, "帶著寵物", playerAppearance.hasPet, (val) => {
    playerAppearance.hasPet = val;
  });

  // 底部操作說明小字
  const panelHint = createDiv("💡 方向鍵或WASD移動｜拖曳旋轉視角");
  panelHint.parent(charBodyEl);
  panelHint.style("margin-top", "10px");
  panelHint.style("padding-top", "8px");
  panelHint.style("border-top", "1px solid #e2e8f0");
  panelHint.style("font-size", "12px");
  panelHint.style("color", "#64748b");
  panelHint.style("font-weight", "600");
}

function applyPanelCollapseState() {
  if (!charBodyEl || !charCollapseBtn) return;
  if (playerAppearance.panelCollapsed) {
    charBodyEl.style("display", "none");
    charCollapseBtn.html("展開 ▼");
  } else {
    charBodyEl.style("display", "block");
    charCollapseBtn.html("收合 ▲");
  }
}

function makeToggleRow(parentCard, labelText, initialVal, onChange) {
  const row = createDiv("");
  row.parent(parentCard);
  row.style("display", "flex");
  row.style("align-items", "center");
  row.style("gap", "8px");
  row.style("margin-bottom", "6px");
  row.style("font-size", "13px");
  row.style("font-weight", "700");
  row.style("color", "#1e293b");
  row.style("cursor", "pointer");

  const cb = createCheckbox("", initialVal);
  cb.parent(row);
  cb.style("cursor", "pointer");
  cb.style("margin", "0");

  const txt = createSpan(labelText);
  txt.parent(row);

  cb.changed(() => {
    onChange(Boolean(cb.checked()));
  });

  return cb;
}

function getUnlockedStampCount() {
  let count = 0;
  for (const badge of STAMP_BADGES) {
    if (QUIZ_ZONES[badge.zoneIndex] && QUIZ_ZONES[badge.zoneIndex].solved) {
      count += 1;
    }
  }
  return count;
}

function updateStampUI() {
  const unlockedCount = getUnlockedStampCount();
  if (stampTitleEl) {
    stampTitleEl.html(`🏆 集章進度：${unlockedCount} / ${STAMP_BADGES.length}`);
  }

  STAMP_BADGES.forEach((badge, idx) => {
    const circle = stampCircles[idx];
    if (!circle) return;
    const isUnlocked = QUIZ_ZONES[badge.zoneIndex] && QUIZ_ZONES[badge.zoneIndex].solved;
    if (isUnlocked) {
      circle.html("★");
      circle.style("background", badge.color);
      circle.style("border-color", "#0f766e");
      circle.style("color", "#ffffff");
    } else {
      circle.html("☆");
      circle.style("background", "#fde68a");
      circle.style("border-color", "#d97706");
      circle.style("color", "#92400e");
    }
  });
}

function updateScoreHud() {
  if (!scoreHud) return;
  scoreHud.html(`得分：${score} 分 ｜ 答對：${answeredCount} / ${QUESTIONS.length}`);
}

function checkNearbyNpcHints() {
  for (const npc of HINT_NPCS) {
    const d = dist(player.x, player.z, npc.x, npc.z);
    if (d < 24) {
      const targetZone = QUIZ_ZONES[npc.quizIdx];
      navBanner.html(
        `<strong>? ${npc.name}</strong>（第 ${targetZone.id} 題・${targetZone.label}）：${npc.hint}`
      );
      return;
    }
  }
}

function triggerHelpNavigation() {
  const unsolvedIndices = QUIZ_ZONES
    .map((z, idx) => (!z.solved ? idx : -1))
    .filter((idx) => idx !== -1);

  if (unsolvedIndices.length === 0) {
    openVictoryModal();
    return;
  }

  const pick = unsolvedIndices[navTargetIndex % unsolvedIndices.length];
  navTargetIndex += 1;

  const zone = QUIZ_ZONES[pick];
  const npc = HINT_NPCS[pick];
  const dx = zone.x - player.x;
  const dz = zone.z - player.z;
  const distance = Math.round(Math.hypot(dx, dz));

  let dirHint = "";
  if (Math.abs(dx) > Math.abs(dz)) {
    dirHint = dx > 0 ? "往 +X（右前方）" : "往 -X（左後方）";
  } else {
    dirHint = dz > 0 ? "往 +Z（右後方）" : "往 -Z（左前方）";
  }

  navBanner.html(
    `<strong>HELP 導航</strong>：前往 <strong>第 ${zone.id} 題（${zone.label}）</strong>，約 ${dirHint} 走 ${distance} 單位｜提示：${npc.hint}`
  );
}

function createQuizModal() {
  modalBackdrop = createDiv("");
  modalBackdrop.style("position", "fixed");
  modalBackdrop.style("inset", "0");
  modalBackdrop.style("background", "rgba(15, 23, 42, 0.50)");
  modalBackdrop.style("display", "none");
  modalBackdrop.style("align-items", "center");
  modalBackdrop.style("justify-content", "center");
  modalBackdrop.style("z-index", "100");

  modalCard = createDiv("");
  modalCard.parent(modalBackdrop);
  modalCard.style("width", "min(580px, 92vw)");
  modalCard.style("background", "#ffffff");
  modalCard.style("border-radius", "22px");
  modalCard.style("padding", "26px");
  modalCard.style("box-shadow", "0 24px 60px rgba(0, 0, 0, 0.28)");
  modalCard.style("color", "#0f172a");
  modalCard.style("font-family", "sans-serif");
}

function createVictoryModal() {
  victoryBackdrop = createDiv("");
  victoryBackdrop.style("position", "fixed");
  victoryBackdrop.style("inset", "0");
  victoryBackdrop.style("background", "rgba(15, 23, 42, 0.58)");
  victoryBackdrop.style("backdrop-filter", "blur(4px)");
  victoryBackdrop.style("display", "none");
  victoryBackdrop.style("align-items", "center");
  victoryBackdrop.style("justify-content", "center");
  victoryBackdrop.style("z-index", "120");

  victoryCard = createDiv("");
  victoryCard.parent(victoryBackdrop);
  victoryCard.style("width", "min(520px, 92vw)");
  victoryCard.style("background", "linear-gradient(180deg, #ffffff 0%, #fffbeb 100%)");
  victoryCard.style("border", "3px solid #f59e0b");
  victoryCard.style("border-radius", "26px");
  victoryCard.style("padding", "32px 28px");
  victoryCard.style("box-shadow", "0 28px 70px rgba(0, 0, 0, 0.35)");
  victoryCard.style("color", "#0f172a");
  victoryCard.style("font-family", "sans-serif");
  victoryCard.style("text-align", "center");
}

function openVictoryModal() {
  const maxScore = QUESTIONS.length * 10;
  const stamps = getUnlockedStampCount();
  victoryCard.html(`
    <div style="
      display:inline-block; background:#fef3c7; color:#b45309; border:2px solid #f59e0b;
      padding:6px 16px; border-radius:999px; font-size:15px; font-weight:800; margin-bottom:14px;
    ">🎯 飛鏢小鎮全關卡制霸</div>
    <h2 style="margin:0 0 10px 0; font-size:28px; font-weight:900; color:#0f172a;">恭喜通關，${cachedPlayerName}！</h2>
    <p style="margin:0 0 22px 0; font-size:16px; color:#475569; line-height:1.6;">
      你已經完成所有 6 座關卡圓環的飛鏢知識挑戰並集滿 6 枚徽章！
    </p>
    <div style="
      background:#ffffff; border:2px solid #e2e8f0; border-radius:18px;
      padding:18px; margin-bottom:24px; display:flex; justify-content:space-around; gap:12px;
    ">
      <div>
        <div style="font-size:14px; color:#64748b; font-weight:700;">最終得分</div>
        <div style="font-size:26px; font-weight:900; color:#ea580c; margin-top:4px;">${score} / ${maxScore} 分</div>
      </div>
      <div style="width:2px; background:#e2e8f0;"></div>
      <div>
        <div style="font-size:14px; color:#64748b; font-weight:700;">集章進度</div>
        <div style="font-size:26px; font-weight:900; color:#16a34a; margin-top:4px;">${stamps} / ${STAMP_BADGES.length} 枚</div>
      </div>
    </div>
    <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
      <button id="replay-btn" style="
        padding:13px 26px; border:none; border-radius:14px;
        background:#f59e0b; color:#0f172a; font-size:17px; font-weight:900;
        cursor:pointer; box-shadow:0 8px 20px rgba(245, 158, 11, 0.35);
      ">再玩一次</button>
      <button id="stay-map-btn" style="
        padding:13px 22px; border:2px solid #cbd5e1; border-radius:14px;
        background:#ffffff; color:#334155; font-size:16px; font-weight:700;
        cursor:pointer;
      ">留在島上逛逛</button>
    </div>
  `);

  isVictoryOpen = true;
  isDragging = false;
  victoryBackdrop.style("display", "flex");

  const replayBtn = victoryCard.elt.querySelector("#replay-btn");
  replayBtn.addEventListener("click", resetGame);

  const stayBtn = victoryCard.elt.querySelector("#stay-map-btn");
  stayBtn.addEventListener("click", () => {
    victoryBackdrop.style("display", "none");
    isVictoryOpen = false;
    wantJump = false;
  });
}

function resetGame() {
  score = 0;
  answeredCount = 0;
  activeQuizIndex = -1;
  cooldownQuizIndex = -1;
  isModalOpen = false;
  isVictoryOpen = false;
  pendingVictoryAfterClose = false;
  navTargetIndex = 0;

  QUIZ_ZONES.forEach((z) => {
    z.solved = false;
  });

  player.x = 0;
  player.y = 0;
  player.z = 15;
  player.vy = 0;
  player.onGround = true;
  player.yaw = 0;

  camLookAt.x = player.x;
  camLookAt.y = player.y - 12;
  camLookAt.z = player.z;

  camYaw = DEFAULT_YAW;
  camPitch = DEFAULT_PITCH;
  camZoom = DEFAULT_ZOOM;

  updateScoreHud();
  updateStampUI();
  navBanner.html("已重新開始挑戰！走進 1～6 圓環答題，靠近「?」NPC 或按 HELP 可取得提示！");
  modalBackdrop.style("display", "none");
  victoryBackdrop.style("display", "none");
}

function openQuizModal(qIndex) {
  const q = QUESTIONS[qIndex];
  if (!q) return;

  activeQuizIndex = qIndex;
  isModalOpen = true;
  isDragging = false;

  const zone = QUIZ_ZONES[qIndex];
  const statusBadge = zone.solved
    ? `<span style="background:#dcfce7;color:#166534;padding:4px 12px;border-radius:999px;font-size:14px;font-weight:700;">已答對</span>`
    : `<span style="background:#ffedd5;color:#c2410c;padding:4px 12px;border-radius:999px;font-size:14px;font-weight:700;">飛鏢挑戰（+10分）</span>`;

  let optionsHtml = "";
  q.options.forEach((optText, idx) => {
    optionsHtml += `
      <button class="quiz-opt-btn" data-idx="${idx}" style="
        display:block; width:100%; text-align:left; margin:10px 0; padding:13px 16px;
        border:2px solid #cbd5e1; border-radius:12px; background:#f8fafc;
        color:#0f172a; font-size:16px; font-weight:600; cursor:pointer; transition:0.15s;
      ">${String.fromCharCode(65 + idx)}. ${optText}</button>
    `;
  });

  modalCard.html(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <strong style="color:#ea580c;font-size:16px;">飛鏢第 ${zone.id} 題（${zone.label}）/ 共 ${QUESTIONS.length} 題</strong>
      ${statusBadge}
    </div>
    <h3 style="margin:0 0 16px 0;font-size:20px;line-height:1.5;">${q.question}</h3>
    <div id="quiz-options-wrap">${optionsHtml}</div>
    <div id="quiz-feedback" style="margin-top:14px;font-size:16px;line-height:1.6;display:none;"></div>
    <div style="margin-top:20px;text-align:right;">
      <button id="quiz-close-btn" style="
        padding:10px 20px; border:none; border-radius:12px;
        background:#1e293b; color:#ffffff; font-size:16px; font-weight:700; cursor:pointer;
      ">繼續探索</button>
    </div>
  `);

  modalBackdrop.style("display", "flex");

  const btns = modalCard.elt.querySelectorAll(".quiz-opt-btn");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = Number(btn.getAttribute("data-idx"));
      handleAnswer(qIndex, chosen, btns);
    });
  });

  const closeBtn = modalCard.elt.querySelector("#quiz-close-btn");
  closeBtn.addEventListener("click", closeQuizModal);
}

function handleAnswer(qIndex, chosen, btns) {
  const q = QUESTIONS[qIndex];
  const zone = QUIZ_ZONES[qIndex];
  const feedbackEl = modalCard.elt.querySelector("#quiz-feedback");
  const isCorrect = chosen === q.answer;

  btns.forEach((b, idx) => {
    b.disabled = true;
    if (idx === q.answer) {
      b.style.background = "#dcfce7";
      b.style.borderColor = "#22c55e";
      b.style.color = "#14532d";
    } else if (idx === chosen && !isCorrect) {
      b.style.background = "#fee2e2";
      b.style.borderColor = "#ef4444";
      b.style.color = "#7f1d1d";
    }
  });

  if (isCorrect) {
    if (!zone.solved) {
      zone.solved = true;
      score += 10;
      answeredCount += 1;
      updateScoreHud();
      updateStampUI();
    }
    if (answeredCount === QUESTIONS.length) {
      pendingVictoryAfterClose = true;
    }
    feedbackEl.style.display = "block";
    feedbackEl.style.padding = "14px";
    feedbackEl.style.borderRadius = "12px";
    feedbackEl.style.background = "#f0fdf4";
    feedbackEl.style.color = "#166534";
    feedbackEl.innerHTML = `<strong>答對了！</strong><br>${q.explanation}`;
  } else {
    feedbackEl.style.display = "block";
    feedbackEl.style.padding = "14px";
    feedbackEl.style.borderRadius = "12px";
    feedbackEl.style.background = "#fef2f2";
    feedbackEl.style.color = "#991b1b";
    feedbackEl.innerHTML = `<strong>再試一次！</strong> 正確選項是 <strong>${String.fromCharCode(65 + q.answer)}</strong>。<br>${q.explanation}`;
  }
}

function closeQuizModal() {
  modalBackdrop.style("display", "none");
  cooldownQuizIndex = activeQuizIndex;
  activeQuizIndex = -1;
  isModalOpen = false;
  wantJump = false;

  if (pendingVictoryAfterClose) {
    pendingVictoryAfterClose = false;
    openVictoryModal();
  }
}

// ==========================================
// 3. 主迴圈、更新與鏡頭跟隨設定
// ==========================================
function draw() {
  background(143, 194, 206);

  if (!isAnyOverlayOpen()) {
    if (!isTypingInInput()) {
      if (keyIsDown(81)) camYaw += 0.025; // Q 逆時針轉視角
      if (keyIsDown(69)) camYaw -= 0.025; // E 順時針轉視角
      updatePlayer();
    }
    checkNearbyNpcHints();
    checkQuizZones();
  }
  wantJump = false;

  updateFollowTarget();
  updateCameraAndProjection();
  setupLights();

  drawSea();
  drawIslands();
  drawBridges();
  drawQuizZones();
  drawProps();
  drawHintNpcs();
  drawTravelers();
  drawPlayer();
}

function updateCameraAndProjection() {
  const hw = (width * 0.68) / camZoom;
  const hh = (height * 0.68) / camZoom;
  ortho(-hw, hw, -hh, hh, -6000, 6000);

  const camPos = getCameraPosition();
  camera(camPos.x, camPos.y, camPos.z, camLookAt.x, camLookAt.y, camLookAt.z, 0, 1, 0);
}

function setupLights() {
  noStroke();
  ambientLight(225, 228, 232);
  directionalLight(255, 252, 246, -0.45, 1, -0.35);
}

function canWalk(x, z) {
  for (const isl of ISLANDS) {
    if (
      abs(x - isl.x) <= isl.w / 2 - 4 &&
      abs(z - isl.z) <= isl.d / 2 - 4
    ) {
      return true;
    }
  }

  for (const b of BRIDGES) {
    if (
      abs(x - b.x) <= b.w / 2 - 2 &&
      abs(z - b.z) <= b.d / 2 - 2
    ) {
      return true;
    }
  }

  return false;
}

function updatePlayer() {
  const fx = -cos(camYaw);
  const fz = -sin(camYaw);
  const rx = sin(camYaw);
  const rz = -cos(camYaw);

  let dx = 0;
  let dz = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65))  { dx -= rx; dz -= rz; }
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) { dx += rx; dz += rz; }
  if (keyIsDown(UP_ARROW) || keyIsDown(87))    { dx += fx; dz += fz; }
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83))  { dx -= fx; dz -= fz; }

  const len = Math.hypot(dx, dz);
  if (len > 0) {
    dx = (dx / len) * player.speed;
    dz = (dz / len) * player.speed;

    const nextX = player.x + dx;
    const nextZ = player.z + dz;
    if (canWalk(nextX, player.z)) player.x = nextX;
    if (canWalk(player.x, nextZ)) player.z = nextZ;

    player.yaw = atan2(dx, dz);
  }

  if (wantJump && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
  }

  player.vy += player.gravity;
  player.y += player.vy;

  if (player.y >= 0) {
    player.y = 0;
    player.vy = 0;
    player.onGround = true;
  }
}

function checkQuizZones() {
  if (cooldownQuizIndex !== -1) {
    const cz = QUIZ_ZONES[cooldownQuizIndex];
    if (dist(player.x, player.z, cz.x, cz.z) > cz.radius + 4) {
      cooldownQuizIndex = -1;
    }
  }

  for (let i = 0; i < QUIZ_ZONES.length; i++) {
    if (i === cooldownQuizIndex) continue;
    const z = QUIZ_ZONES[i];
    if (dist(player.x, player.z, z.x, z.z) <= z.radius) {
      openQuizModal(i);
      break;
    }
  }
}

// ==========================================
// 4. 繪製淡藍水鏡、島嶼、橋樑、1~6 圓環標示、精緻寵物、自訂主角與場景物件
// ==========================================
function drawSea() {
  push();
  translate(0, 28, 0);
  rotateX(HALF_PI);
  fill(143, 194, 206);
  plane(4500, 4500);
  pop();

  fill(175, 216, 226, 150);
  const ripples = [
    [-180, -140, 28],
    [190, -150, 34],
    [-195, 160, 32],
    [175, 175, 26]
  ];
  for (const [rx, rz, rw] of ripples) {
    push();
    translate(rx, 27.6, rz);
    rotateX(HALF_PI);
    box(rw, 2.2, 0.4);
    pop();
  }
}

function drawIslands() {
  for (const isl of ISLANDS) {
    push();
    translate(isl.x, 0, isl.z);

    push();
    translate(0, 8, 0);
    fill(isl.col[0], isl.col[1], isl.col[2]);
    box(isl.w, 16, isl.d);
    pop();

    const stripeCount = 11;
    const step = (isl.w - 18) / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const offset = -isl.w / 2 + 12 + i * step;
      fill(i % 2 === 0 ? [250, 204, 21] : [30, 41, 59]);
      push();
      translate(offset, 8, isl.d / 2 + 0.3);
      box(step * 0.8, 4.5, 0.8);
      pop();
      push();
      translate(isl.w / 2 + 0.3, 8, offset);
      box(0.8, 4.5, step * 0.8);
      pop();
    }

    push();
    translate(0, 21, 0);
    fill(104, 86, 68);
    box(isl.w - 4, 14, isl.d - 4);
    pop();

    pop();
  }
}

function drawBridges() {
  for (const b of BRIDGES) {
    push();
    translate(b.x, -1.5, b.z);

    const visualW = b.w > b.d ? 136 : b.w;
    const visualD = b.d > b.w ? 136 : b.d;

    fill(71, 85, 105);
    box(visualW, 3.2, visualD);

    fill(250, 204, 21);
    if (visualW > visualD) {
      for (const sz of [visualD / 2 - 3, -visualD / 2 + 3]) {
        push(); translate(0, -6, sz); box(visualW, 2.2, 2.5); pop();
        for (let px = -visualW / 2 + 8; px <= visualW / 2 - 8; px += 22) {
          push(); translate(px, -3.5, sz); cylinder(1.2, 6, 6); pop();
        }
      }
    } else {
      for (const sx of [visualW / 2 - 3, -visualW / 2 + 3]) {
        push(); translate(sx, -6, 0); box(2.5, 2.2, visualD); pop();
        for (let pz = -visualD / 2 + 8; pz <= visualD / 2 - 8; pz += 22) {
          push(); translate(sx, -3.5, pz); cylinder(1.2, 6, 6); pop();
        }
      }
    }

    pop();
  }
}

function drawQuizZones() {
  const pulse = sin(frameCount * 0.06) * 0.6;
  QUIZ_ZONES.forEach((z, idx) => {
    push();
    translate(z.x, -0.7, z.z);
    rotateX(HALF_PI);

    if (z.solved) {
      fill(34, 197, 94, 215);
    } else {
      fill(249, 115, 22, 225);
    }

    torus(z.radius + pulse * 0.3, 1.8, 24, 12);
    pop();

    const tex = z.solved ? zoneBadgeTexSolved[idx] : zoneBadgeTexPending[idx];
    drawBillboardBadge(tex, z.x, -21, z.z, 54, 14);
  });
}

function drawTree(x, z, isSakura = false, s = 1) {
  push();
  translate(x, 0, z);
  scale(s);

  push();
  translate(0, -11, 0);
  fill(132, 92, 60);
  cylinder(4.5, 22, 7);
  pop();

  const colors = isSakura
    ? [[251, 182, 222], [244, 114, 182], [253, 224, 240]]
    : [[88, 168, 96],   [114, 196, 116], [66, 142, 78]];

  const crowns = [
    { r: 16.5, x: 0,   y: -28, z: 0,   c: colors[0] },
    { r: 11.5, x: 9.5, y: -24, z: 6,   c: colors[1] },
    { r: 9.0,  x: -9.5,y: -22, z: -6,  c: colors[2] }
  ];

  for (const cr of crowns) {
    push();
    translate(cr.x, cr.y, cr.z);
    fill(cr.c[0], cr.c[1], cr.c[2]);
    sphere(cr.r, 8, 6);
    pop();
  }

  pop();
}

function drawFlowerPatch(x, z, petalColor = [244, 114, 182]) {
  push();
  translate(x, 0, z);

  push();
  translate(0, -1.5, 0);
  fill(101, 163, 78);
  box(18, 3, 12);
  pop();

  fill(petalColor[0], petalColor[1], petalColor[2]);
  const buds = [
    [-5, -3], [0, -2], [5, -3],
    [-4, 2],  [2, 3],  [6, 1]
  ];
  for (const [bx, bz] of buds) {
    push();
    translate(bx, -4.2, bz);
    sphere(2.4, 7, 6);
    pop();
  }

  pop();
}

function drawRiverBoat(x, z, rotY = 0.25) {
  push();
  translate(x, 22, z);
  rotateY(rotY);

  push();
  translate(0, 0, 0);
  fill(154, 102, 58);
  box(14, 5, 28);
  pop();

  fill(217, 167, 115);
  for (const sz of [-6, 4]) {
    push();
    translate(0, -3.2, sz);
    box(11, 1.8, 4.5);
    pop();
  }

  pop();
}

function drawWaterfrontProps() {
  push();
  translate(0, -0.8, -445);
  fill(186, 134, 86);
  box(136, 1.6, 22);

  fill(120, 82, 48);
  for (let px = -60; px <= 60; px += 20) {
    push();
    translate(px, -4.5, -8);
    cylinder(1.1, 8, 6);
    pop();
  }
  push();
  translate(0, -7.5, -8);
  box(134, 1.6, 1.8);
  pop();
  pop();

  drawFlowerPatch(-85, -320, [244, 114, 182]);
  drawFlowerPatch(78,  -355, [251, 191, 36]);
  drawTree(85, -430, false, 0.92);
  drawLamp(-78, -442);
  drawRiverBoat(-118, -455, 0.35);
}

function drawMarketStall(x, z, canopyColor = [239, 68, 68], rotY = 0) {
  push();
  translate(x, 0, z);
  rotateY(rotY);

  push();
  translate(0, -6.5, 0);
  fill(194, 138, 82);
  box(32, 13, 18);
  pop();

  push();
  translate(0, -15, -11);
  fill(250, 244, 234);
  box(30, 30, 11);
  pop();

  push();
  translate(0, -26, 0);
  fill(canopyColor[0], canopyColor[1], canopyColor[2]);
  box(36, 3.2, 22);
  pop();

  fill(71, 85, 105);
  for (const sx of [-15, 15]) {
    push();
    translate(sx, -13, 9);
    cylinder(1.1, 26, 6);
    pop();
  }

  pop();
}

function drawSchoolBuilding(x, z) {
  push();
  translate(x, 0, z);

  push();
  translate(0, -17, 0);
  fill(248, 244, 236);
  box(62, 34, 28);
  pop();

  push();
  translate(0, -36, 0);
  fill(204, 102, 76);
  box(66, 5.5, 32);
  pop();

  fill(96, 165, 250);
  for (const wx of [-21, -7, 7, 21]) {
    for (const wy of [-22, -12]) {
      push();
      translate(wx, wy, 14.4);
      box(8, 5.5, 1);
      pop();
    }
  }

  pop();
}

function drawSoccerField(x, z) {
  push();
  translate(x, 0, z);

  push();
  translate(0, -0.5, 0);
  fill(74, 172, 96);
  box(64, 1, 40);
  pop();

  fill(255, 255, 255);
  push();
  translate(0, -1.1, 0);
  box(1.1, 0.3, 38);
  pop();

  push();
  translate(0, -1.1, 0);
  rotateX(HALF_PI);
  torus(7, 0.5, 16, 8);
  pop();

  for (const gx of [-29, 29]) {
    push();
    translate(gx, -5.5, 0);
    box(4, 10, 14);
    pop();
  }

  pop();
}

function drawBench(x, z, rotY = 0) {
  push();
  translate(x, 0, z);
  rotateY(rotY);

  push();
  translate(0, -8, 0);
  fill(194, 138, 82);
  box(34, 2.6, 11);
  pop();

  push();
  translate(0, -13.5, -4.5);
  rotateX(0.2);
  fill(194, 138, 82);
  box(34, 8.5, 2.2);
  pop();

  fill(71, 85, 105);
  for (const lx of [-14, 14]) {
    for (const lz of [-4, 4]) {
      push();
      translate(lx, -3.5, lz);
      cylinder(1.1, 7, 6);
      pop();
    }
  }

  pop();
}

function drawLamp(x, z) {
  push();
  translate(x, 0, z);

  push();
  translate(0, -2, 0);
  fill(71, 85, 105);
  cylinder(4.5, 4, 8);
  pop();

  push();
  translate(0, -22, 0);
  fill(71, 85, 105);
  cylinder(1.5, 40, 8);
  pop();

  push();
  translate(0, -44, 0);
  fill(254, 240, 138);
  sphere(4.6, 10, 8);
  pop();

  pop();
}

function drawProps() {
  drawSoccerField(-355, -52);
  drawTree(-435, -75, false, 1.0);
  drawTree(-435, 75,  true,  1.1);
  drawTree(-275, -75, true,  0.95);
  drawBench(-285, 82, 0.2);

  drawSchoolBuilding(355, -58);
  drawTree(275, -75, true,  1.0);
  drawTree(435, 75,  false, 0.95);
  drawTree(282, 82,  true,  0.9);
  drawLamp(275, -18);

  drawMarketStall(-58, 255, [248, 113, 113], 0);
  drawMarketStall(58,  255, [96, 165, 250],  0);
  drawTree(-85, 420, false, 0.95);
  drawTree(85,  420, true,  1.0);

  drawLamp(-82, -82);
  drawLamp(82, 82);
  drawBench(-78, 78, QUARTER_PI);

  drawTree(-85, -420, true, 1.0);
  drawBench(75, -310, PI);
  drawWaterfrontProps();
}

function drawHintNpcs() {
  const bob = sin(frameCount * 0.08) * 1.5;

  HINT_NPCS.forEach((npc, idx) => {
    push();
    translate(npc.x, 0, npc.z);

    push();
    translate(0, -12, 0);
    fill(npc.shirt[0], npc.shirt[1], npc.shirt[2]);
    box(8.5, 11, 5.5);
    pop();

    push();
    translate(0, -21, 0);
    fill(254, 224, 196);
    sphere(4.6, 10, 8);
    pop();

    push();
    translate(0, -31 + bob * 0.5, 0);
    fill(250, 204, 21);
    sphere(3.2, 10, 8);
    pop();

    pop();

    drawBillboardBadge(npcBadgeTex[idx], npc.x, -46 + bob, npc.z, 46, 13);
  });
}

function drawCompanionPet(petX, petY, petZ, yawAngle) {
  const hop = abs(sin(frameCount * 0.14)) * 3.2;
  const tailWag = sin(frameCount * 0.25) * 0.45;
  const pawSwing = sin(frameCount * 0.22) * 1.4;

  push();
  translate(petX, petY - hop, petZ);
  rotateY(yawAngle);

  // 圓潤身軀（奶油白）
  push();
  translate(0, -3.6, 0);
  fill(255, 247, 237);
  sphere(3.5, 10, 8);
  pop();

  // 可愛頭部（暖橘色）
  push();
  translate(0, -6.6, 2.2);
  fill(251, 146, 60);
  sphere(3.1, 10, 8);
  pop();

  // 左右立體小耳
  fill(234, 88, 12);
  for (const ex of [-2.1, 2.1]) {
    push();
    translate(ex, -9.2, 2.2);
    rotateZ(ex < 0 ? 0.25 : -0.25);
    cone(1.2, 2.6, 7);
    pop();
  }

  // 深色小眼睛與粉色小鼻頭
  fill(30, 41, 59);
  for (const eyeX of [-1.2, 1.2]) {
    push();
    translate(eyeX, -6.9, 5.0);
    sphere(0.55, 6, 6);
    pop();
  }
  push();
  translate(0, -6.1, 5.2);
  fill(244, 114, 182);
  sphere(0.5, 6, 6);
  pop();

  // 擺動小尾巴
  push();
  translate(0, -4.4, -3.5);
  rotateY(tailWag);
  rotateX(-0.55);
  fill(251, 146, 60);
  cone(1.3, 4.2, 7);
  pop();

  // 四隻小腳
  fill(180, 83, 9);
  const paws = [
    [-1.6, -1.0, 1.8, pawSwing],
    [1.6,  -1.0, 1.8, -pawSwing],
    [-1.6, -1.0, -1.6, -pawSwing],
    [1.6,  -1.0, -1.6, pawSwing]
  ];
  for (const [px, py, pz, sw] of paws) {
    push();
    translate(px, py, pz + sw * 0.4);
    box(1.3, 1.8, 1.6);
    pop();
  }

  pop();
}

function drawPlayer() {
  const shirtRgb = hexToRgb(playerAppearance.shirtHex, [239, 68, 68]);
  const hairRgb = hexToRgb(playerAppearance.hairHex, [30, 41, 59]);

  push();
  translate(player.x, player.y, player.z);
  rotateY(player.yaw);

  // 上衣
  push();
  translate(0, -13, 0);
  fill(shirtRgb[0], shirtRgb[1], shirtRgb[2]);
  box(9.2, 12, 6.2);
  pop();

  // 背包
  if (playerAppearance.hasBackpack) {
    push();
    translate(0, -13.5, -4.4);
    fill(146, 64, 14);
    box(6.6, 8.5, 3.4);
    pop();
  }

  // 頭部
  push();
  translate(0, -23, 0);
  fill(254, 224, 196);
  sphere(5, 10, 8);
  pop();

  // 頭髮
  push();
  translate(0, -24.2, -1.2);
  fill(hairRgb[0], hairRgb[1], hairRgb[2]);
  sphere(5.2, 10, 8);
  pop();

  // 帽子
  if (playerAppearance.hasHat) {
    push();
    translate(0, -27.5, 0);
    fill(250, 204, 21);
    cylinder(5.2, 3.2, 12);
    push();
    translate(0, -0.8, 2.5);
    box(6.4, 1.0, 4.2);
    pop();
    pop();
  }

  // 雙腿步態
  const stepSwing = sin(frameCount * 0.22) * 3.5;
  fill(30, 41, 59);
  push();
  translate(-2.5, -4, player.onGround ? stepSwing : 0);
  box(3.2, 8, 3.5);
  pop();
  push();
  translate(2.5, -4, player.onGround ? -stepSwing : 0);
  box(3.2, 8, 3.5);
  pop();

  pop();

  // 精緻隨行小寵物
  if (playerAppearance.hasPet) {
    const petX = player.x - sin(player.yaw) * 8 + cos(player.yaw) * 8.5;
    const petZ = player.z - cos(player.yaw) * 8 - sin(player.yaw) * 8.5;
    drawCompanionPet(petX, player.y, petZ, player.yaw);
  }

  // 玩家暱稱頭頂牌
  const nameHeight = playerAppearance.hasHat ? -38 : -34;
  drawBillboardBadge(playerNameTex, player.x, player.y + nameHeight, player.z, 40, 10);
}

function drawTravelers() {
  for (const tr of travelers) {
    const dist = Math.hypot(tr.b.x - tr.a.x, tr.b.z - tr.a.z);
    if (dist > 0.001) {
      tr.t += (tr.speed / dist) * tr.dir;
      if (tr.t >= 1) {
        tr.t = 1;
        tr.dir = -1;
      } else if (tr.t <= 0) {
        tr.t = 0;
        tr.dir = 1;
      }
    }

    const x = lerp(tr.a.x, tr.b.x, tr.t);
    const z = lerp(tr.a.z, tr.b.z, tr.t);
    const targetX = tr.dir === 1 ? tr.b.x : tr.a.x;
    const targetZ = tr.dir === 1 ? tr.b.z : tr.a.z;
    const angle = atan2(targetX - x, targetZ - z);

    push();
    translate(x, 0, z);
    rotateY(angle);

    push();
    translate(0, -13, 0);
    fill(tr.shirt[0], tr.shirt[1], tr.shirt[2]);
    box(8.5, 11, 5.5);
    pop();

    push();
    translate(0, -22, 0);
    fill(254, 224, 196);
    sphere(4.6, 10, 8);
    pop();

    if (tr.hasBike) {
      push();
      translate(0, -7, 0);
      fill(248, 113, 113);
      box(2.5, 2.5, 18);
      pop();

      fill(30, 41, 59);
      for (const wz of [-8, 8]) {
        push();
        translate(0, -5, wz);
        rotateZ(HALF_PI);
        cylinder(5, 2, 10);
        pop();
      }
    } else {
      const swing = sin(frameCount * 0.16 + tr.t * 10) * 3;
      fill(71, 85, 105);
      push();
      translate(-2.2, -4, swing);
      box(2.8, 8, 3);
      pop();
      push();
      translate(2.2, -4, -swing);
      box(2.8, 8, 3);
      pop();
    }

    pop();
  }
}

// ==========================================
// 5. 滑鼠拖曳旋轉、滾輪縮放與按鍵控制
// ==========================================
function mousePressed() {
  if (isAnyOverlayOpen()) return;
  if (mouseButton === LEFT && mouseX > 260 && mouseY > 65) {
    isDragging = true;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }
}

function mouseDragged() {
  if (isAnyOverlayOpen()) return;
  if (isDragging) {
    const dx = mouseX - lastMouseX;
    const dy = mouseY - lastMouseY;
    camYaw -= dx * 0.008;
    camPitch += dy * 0.008;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (isAnyOverlayOpen()) return false;
  camZoom -= event.delta * 0.0008;
  camZoom = constrain(camZoom, 0.45, 2.8);
  return false;
}

function keyPressed() {
  if (isAnyOverlayOpen() || isTypingInInput()) return;
  if (key === 'r' || key === 'R') {
    camYaw = DEFAULT_YAW;
    camPitch = DEFAULT_PITCH;
    camZoom = DEFAULT_ZOOM;
  }
  if (key === 'h' || key === 'H') {
    triggerHelpNavigation();
  }
  if (key === ' ' || keyCode === 32) {
    wantJump = true;
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}