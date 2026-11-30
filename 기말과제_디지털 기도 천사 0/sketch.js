const DEMO_MODE_DEFAULT = false;
const QR_LIB_URL =
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js";
const MYEONGJO_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500;600;700;800&display=swap";
const APP_FONT_FAMILY =
  "'Noto Serif KR', 'AppleMyungjo', 'Batang', '바탕', serif";
const P5_FONT_FAMILY = "Noto Serif KR, AppleMyungjo, Batang, serif";

let video;
let bodyPose;
let poses = [];

let stopButton;
let micFallbackButton;
let homeNavBtn;

let accountOverlay;
let contactsOverlay;
let homeOverlay;
let archiveOverlay;
let archiveDetailOverlay;
let resultOverlay;
let shareOverlay;

let isModelReady = false;
let isCameraReady = false;
let poseDetectStarted = false;
let isRecognized = false;
let qrLibPromise = null;

let isDemoMode = DEMO_MODE_DEFAULT;
let demoUserName = "체험자";
let appStep = "home";
let isOnboardingFlow = false;

const MIN_CONFIDENCE = 0.05;
const TARGET_HOLD_MS = 3000;
const POSE_WARMUP_MS = 600;
const POSE_GRACE_MS = 550;

let holdElapsedMs = 0;
let poseEnteredAt = 0;
let lastPoseDetectedAt = 0;
let detectReason = "";

const UA = navigator.userAgent || "";
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(UA);
const IS_IOS = /iPhone|iPad|iPod/i.test(UA);
const IS_IOS_CHROME = /CriOS/i.test(UA);
const IS_IN_APP_BROWSER = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(UA);
const IS_SECURE_CONTEXT =
  window.isSecureContext ||
  location.hostname === "localhost" ||
  location.hostname === "127.0.0.1";

const ACCOUNT_STORAGE_KEY = "digital_prayer_angel_account_v1";
const ACCOUNT_SKIPPED_KEY = "digital_prayer_angel_account_skipped_v1";
const CONTACTS_STORAGE_KEY = "digital_prayer_angel_contacts_v1";
const ARCHIVE_STORAGE_KEY = "digital_prayer_angel_archive_v1";
const DEMO_ARCHIVE_STORAGE_KEY = "digital_prayer_angel_demo_archive_v1";

let userAccount = null;
let savedContacts = [];
let editingContactId = null;

let archivedPrayers = [];
let currentDetailId = null;
let currentResultRecord = null;
let currentShareRecord = null;
let lastRenderedArchiveCols = 0;

const DEFAULT_TARGETS = [
  "엄마",
  "아빠",
  "이모님",
  "이모",
  "할머니",
  "할아버지",
  "언니",
  "오빠",
  "누나",
  "형",
  "동생",
  "친구",
  "선생님",
  "교수님",
  "동기",
  "선배",
  "후배",
];

const PRAYER_THEMES = [
  {
    name: "건강과 회복",
    keywords: [
      "건강",
      "아프",
      "아픈",
      "병원",
      "수술",
      "회복",
      "낫게",
      "낫기",
      "몸",
      "피곤",
      "치료",
    ],
    phrase: "몸과 마음의 건강과 회복을 바라며",
  },
  {
    name: "평안과 위로",
    keywords: [
      "평안",
      "위로",
      "힘들",
      "지치",
      "걱정",
      "불안",
      "눈물",
      "슬프",
      "쉬게",
      "안식",
      "마음",
    ],
    phrase: "지친 마음에 따뜻한 위로와 평안이 깃들길 바라며",
  },
  {
    name: "감사와 축복",
    keywords: ["감사", "고마", "축복", "행복", "기쁨", "웃음", "은혜", "지켜"],
    phrase: "늘 감사하는 마음으로 행복한 날들을 축복하며",
  },
  {
    name: "학업과 일",
    keywords: [
      "시험",
      "합격",
      "공부",
      "과제",
      "졸업",
      "직장",
      "취업",
      "회사",
      "일",
      "잘되",
      "지혜",
      "앞길",
      "진로",
    ],
    phrase: "맡겨진 일과 앞길에 좋은 열매가 있길 응원하며",
  },
  {
    name: "사랑과 화목",
    keywords: ["사랑", "화목", "이해", "용서", "함께", "가족", "화해", "따뜻"],
    phrase: "서로 깊이 이해하고 사랑이 넘치길 바라며",
  },
];

const SPEECH_CORRECTIONS = [
  [/하나\s*님/g, "하나님"],
  [/주\s*님/g, "주님"],
  [/예수\s*님/g, "예수님"],
  [/이모\s*님/g, "이모님"],
  [/할머\s*니/g, "할머니"],
  [/할아버\s*지/g, "할아버지"],
  [/교수\s*님/g, "교수님"],
  [/선생\s*님/g, "선생님"],
  [/아맨|아면|아맹/g, "아멘"],
  [/평한/g, "평안"],
  [/기도\s*합니다/g, "기도합니다"],
  [/기도\s*드립니다/g, "기도드립니다"],
  [/감사\s*합니다/g, "감사합니다"],
  [/건강\s*하게/g, "건강하게"],
];

const PRAYER_HINT_WORDS = [
  "하나님",
  "주님",
  "예수님",
  "기도",
  "아멘",
  "축복",
  "은혜",
  "평안",
  "감사",
  "건강",
  "위로",
  "사랑",
  "지켜",
  "회복",
];

let recognition = null;
let isListening = false;
let finalTranscript = "";
let interimTranscript = "";
let lastFinalPiece = "";
let speechErrorMsg = "";
let recordingStartedAt = null;
let recognitionRestartTimer = null;

let chimeCtx = null;

let audioCtx = null;
let micStream = null;
let analyserNode = null;
let micDataArray = null;
let smoothedMicLevel = 0;
let quietFrameCount = 0;
let hasDetectedAnyVoice = false;

let ripples = [];
let lastBeatCycle = -1;
let secondBeatSpawned = false;
let lastVoiceRippleTime = 0;
let voiceBoost = 0;

function loadMyeongjoWebFont() {
  if (document.getElementById("prayer-myeongjo-font")) return;
  const link = document.createElement("link");
  link.id = "prayer-myeongjo-font";
  link.rel = "stylesheet";
  link.href = MYEONGJO_FONT_URL;
  document.head.appendChild(link);
}

function getProtestantCrossSVG(size = 96, color = "#4f2e19") {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="26.5" y="3" width="11" height="58" rx="3.4" fill="${color}" />
      <rect x="8" y="18" width="48" height="10.5" rx="3.4" fill="${color}" />
      <rect x="30.1" y="6" width="3.8" height="52" rx="1.9" fill="#f7dca7" opacity="0.34" />
      <rect x="11.5" y="21.3" width="41" height="3.8" rx="1.9" fill="#f7dca7" opacity="0.34" />
    </svg>
  `;
}

function getAngelWingSVG(direction = "left") {
  const flip =
    direction === "right" ? 'transform="scale(-1, 1) translate(-52, 0)"' : "";
  return `
    <svg width="58" height="58" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="opacity: 0.88;">
      <g ${flip}>
        <path d="M46 31C38 28 32 22 25 14C19 7 12 6 7 10C11 14 14 17 19 20C13 18 8 18 5 22C9 25 14 26 20 27C14 28 10 30 8 34C14 35 20 34 26 33C22 36 19 39 17 42C25 42 35 38 46 31Z"
          fill="#f2e4d2" stroke="#8f633b" stroke-width="1.35" stroke-linejoin="round" />
        <path d="M42 29C34 25 27 20 20 13" stroke="#fffaf2" stroke-width="1.3" stroke-linecap="round" opacity="0.78" />
      </g>
    </svg>
  `;
}

function getAngelSilhouettesSVG() {
  return `
    <svg width="62" height="42" viewBox="0 0 80 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="40" cy="8.5" rx="9.5" ry="3.2" stroke="#c48f44" stroke-width="2.1" />
      <path d="M35 28C26 21 15 15 6 19C9 26 15 29 22 31C14 32 9 35 8 40C16 41 25 39 33 34Z"
        fill="#f5e9da" stroke="#8f633b" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M45 28C54 21 65 15 74 19C71 26 65 29 58 31C66 32 71 35 72 40C64 41 55 39 47 34Z"
        fill="#f5e9da" stroke="#8f633b" stroke-width="1.5" stroke-linejoin="round" />
      <circle cx="40" cy="18.5" r="5.8" fill="#6b4227" />
      <path d="M32 45C33 34 35.5 27 40 27C44.5 27 47 34 48 45C44.5 47 35.5 47 32 45Z" fill="#59351e" />
      <circle cx="40" cy="34" r="2.3" fill="#fae4b8" />
    </svg>
  `;
}

function getHandsHoldingHeartSVG() {
  return `
    <svg width="118" height="74" viewBox="0 0 120 74" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g stroke="#b88446" stroke-width="1.7" stroke-linecap="round" opacity="0.72">
        <line x1="60" y1="3.5" x2="60" y2="7.5" />
        <line x1="47" y1="6.5" x2="49.5" y2="9.8" />
        <line x1="73" y1="6.5" x2="70.5" y2="9.8" />
      </g>

      <path d="M60 46.5C60 46.5 40.5 34.8 40.5 22.5C40.5 16.6 45.1 12.2 50.8 12.2C54.7 12.2 58.1 14.3 60 17.5C61.9 14.3 65.3 12.2 69.2 12.2C74.9 12.2 79.5 16.6 79.5 22.5C79.5 34.8 60 46.5 60 46.5Z"
        fill="#d94848" stroke="#7a2424" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M46.5 19.5C46.5 17.4 48.2 15.8 50.3 15.8" stroke="#ffd6d6" stroke-width="1.9" stroke-linecap="round" />

      <path d="M25 43.5C32 42.2 40 44.5 48.5 48.2C53.5 50.4 57.5 52.5 59.5 54.5C55.2 57.6 48 58.6 39.5 56.5C32.5 54.8 26.5 51.8 22.5 49.5Z"
        fill="#f7dec8" stroke="#7a5236" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M31 40.5C37 37.8 43.5 39.2 49 43" stroke="#7a5236" stroke-width="1.4" stroke-linecap="round" />

      <path d="M95 43.5C88 42.2 80 44.5 71.5 48.2C66.5 50.4 62.5 52.5 60.5 54.5C64.8 57.6 72 58.6 80.5 56.5C87.5 54.8 93.5 51.8 97.5 49.5Z"
        fill="#f7dec8" stroke="#7a5236" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M89 40.5C83 37.8 76.5 39.2 71 43" stroke="#7a5236" stroke-width="1.4" stroke-linecap="round" />

      <path d="M4 54.5L24.5 41L31 53.5L11 69Z"
        fill="#3a6ea5" stroke="#224469" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M21.5 43.2L27.5 55" stroke="#dceaff" stroke-width="2.2" stroke-linecap="round" />

      <path d="M116 54.5L95.5 41L89 53.5L109 69Z"
        fill="#734b94" stroke="#462a5e" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M98.5 43.2L92.5 55" stroke="#f0e0ff" stroke-width="2.2" stroke-linecap="round" />
    </svg>
  `;
}

async function setup() {
  createCanvas(windowWidth, windowHeight);

  loadMyeongjoWebFont();
  injectShelfStyles();
  textFont(P5_FONT_FAMILY);

  ensureQRLibraryLoaded();

  loadAccount();
  loadContacts();
  loadArchive();
  checkAndImportSyncFromHash();

  initCamera();

  stopButton = createButton("기도 종료");
  styleActionButton(stopButton, "#4a3222");
  stopButton.hide();
  stopButton.mousePressed(stopPrayerRecording);

  micFallbackButton = createButton("🎤 터치해 녹음 시작");
  micFallbackButton.size(200, 44);
  micFallbackButton.style("font-family", APP_FONT_FAMILY);
  micFallbackButton.style("font-size", "14px");
  micFallbackButton.style("font-weight", "bold");
  micFallbackButton.style("background-color", "#7c5338");
  micFallbackButton.style("color", "#fffaf5");
  micFallbackButton.style("border", "1px solid #d4bfa8");
  micFallbackButton.style("border-radius", "22px");
  micFallbackButton.style("box-shadow", "0 4px 12px rgba(45,28,16,0.35)");
  micFallbackButton.style("cursor", "pointer");
  micFallbackButton.style("z-index", "12");
  micFallbackButton.hide();
  micFallbackButton.mousePressed(() => {
    micFallbackButton.hide();
    speechErrorMsg = "";
    isListening = true;
    try {
      recognition.start();
    } catch (e) {
      speechErrorMsg = "마이크 권한을 허용한 뒤 다시 시도해 주세요.";
    }
  });

  homeNavBtn = createButton("← 홈");
  homeNavBtn.style("font-family", APP_FONT_FAMILY);
  homeNavBtn.style("padding", "8px 14px");
  homeNavBtn.style("font-size", "13px");
  homeNavBtn.style("font-weight", "bold");
  homeNavBtn.style("background-color", "rgba(59, 40, 28, 0.72)");
  homeNavBtn.style("color", "#faf5ef");
  homeNavBtn.style("border", "1px solid rgba(230, 210, 190, 0.45)");
  homeNavBtn.style("border-radius", "18px");
  homeNavBtn.style("cursor", "pointer");
  homeNavBtn.style("z-index", "10");
  homeNavBtn.hide();
  homeNavBtn.mousePressed(goToHome);

  positionButtons();

  createAccountOverlay();
  createContactsOverlay();
  createHomeOverlay();
  createArchiveOverlay();
  createArchiveDetailOverlay();
  createResultOverlay();
  createShareOverlay();
  [
    accountOverlay,
    contactsOverlay,
    homeOverlay,
    archiveOverlay,
    archiveDetailOverlay,
    resultOverlay,
    shareOverlay,
  ].forEach(enableNativeMobileScroll);

  initSpeechRecognition();

  if (isDemoMode) {
    goToHome();
  } else if ((!userAccount || !userAccount.name) && !isAccountSkipped()) {
    goToAccountSetup(true);
  } else {
    goToHome();
  }

  try {
    bodyPose = await ml5.bodyPose();
    if (bodyPose && bodyPose.ready) {
      await bodyPose.ready;
    }
    isModelReady = true;
    tryStartPoseDetection();
    updateHomeModelStatus();
  } catch (err) {
    console.error("모델 로드 오류:", err);
  }
}

function enableNativeMobileScroll(el) {
  if (!el) return;
  const stopBubble = (e) => e.stopPropagation();
  el.addEventListener("touchstart", stopBubble, { passive: true });
  el.addEventListener("touchmove", stopBubble, { passive: true });
}

function touchMoved() {
  if (
    appStep === "home" ||
    appStep === "archive" ||
    appStep === "account" ||
    appStep === "contacts" ||
    appStep === "result" ||
    (shareOverlay && shareOverlay.style.display !== "none") ||
    (archiveDetailOverlay && archiveDetailOverlay.style.display !== "none")
  ) {
    return true;
  }
  return false;
}

function ensureQRLibraryLoaded() {
  if (typeof window.qrcode === "function") return Promise.resolve(true);
  if (qrLibPromise) return qrLibPromise;

  qrLibPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${QR_LIB_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () =>
        resolve(typeof window.qrcode === "function"),
      );
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = QR_LIB_URL;
    script.async = true;
    script.onload = () => resolve(typeof window.qrcode === "function");
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return qrLibPromise;
}

function encodeUTF8BytesToBinaryString(str) {
  if (typeof TextEncoder !== "undefined") {
    const bytes = new TextEncoder().encode(str);
    let out = "";
    for (let i = 0; i < bytes.length; i++) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }
  return unescape(encodeURIComponent(str));
}

function clearQRCanvas() {
  const canvas = document.getElementById("s-qr-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function renderSmsQRCode(phoneRaw, messageRaw) {
  const canvas = document.getElementById("s-qr-canvas");
  const hintEl = document.getElementById("s-qr-hint");
  if (!canvas || !hintEl) return;

  const phoneClean = (phoneRaw || "").replace(/[^0-9+*#]/g, "");
  const bodyClean = (messageRaw || "").trim();

  if (!bodyClean) {
    clearQRCanvas();
    hintEl.style.color = "#8c725e";
    hintEl.textContent = "문구를 입력하면 문자 QR 코드가 자동으로 생성됩니다.";
    return;
  }

  if (typeof window.qrcode !== "function") {
    hintEl.style.color = "#7c5338";
    hintEl.textContent = "문자 QR 코드를 준비하는 중입니다...";
    ensureQRLibraryLoaded().then((ok) => {
      if (ok) {
        renderSmsQRCode(phoneRaw, messageRaw);
      } else {
        hintEl.style.color = "#8c4a2f";
        hintEl.textContent =
          "QR 생성기를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.";
      }
    });
    return;
  }

  const smsPayload = `SMSTO:${phoneClean}:${bodyClean}`;

  try {
    const qr = window.qrcode(0, "L");
    qr.addData(encodeUTF8BytesToBinaryString(smsPayload), "Byte");
    qr.make();

    const count = qr.getModuleCount();
    const quietZone = 3;
    const totalModules = count + quietZone * 2;
    const targetSize = 220;
    const cellSize = Math.max(2, Math.floor(targetSize / totalModules));
    const drawSize = cellSize * totalModules;

    canvas.width = drawSize;
    canvas.height = drawSize;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, drawSize, drawSize);

    ctx.fillStyle = "#2b1d14";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(
            (c + quietZone) * cellSize,
            (r + quietZone) * cellSize,
            cellSize,
            cellSize,
          );
        }
      }
    }

    if (!phoneClean) {
      hintEl.style.color = "#7c5338";
      hintEl.textContent =
        "📱 안드로이드는 바로 스캔 가능 · 아이폰은 위 칸에 받는 번호를 입력해 주세요";
    } else {
      hintEl.style.color = "#4a6b3b";
      hintEl.textContent = `✓ ${phoneClean} 문자 QR 준비 완료! 휴대폰 카메라로 스캔해 주세요.`;
    }
  } catch (err) {
    console.error("QR 생성 오류:", err);
    hintEl.style.color = "#8c4a2f";
    hintEl.textContent =
      "문구가 너무 길어 QR을 만들지 못했습니다. 문구를 조금만 줄여 주세요.";
  }
}

function toggleAppMode() {
  isDemoMode = !isDemoMode;
  loadArchive();

  if (
    !isDemoMode &&
    (!userAccount || !userAccount.name) &&
    !isAccountSkipped()
  ) {
    goToAccountSetup(true);
  } else {
    goToHome();
  }
}

function clearSensitiveInputs() {
  const phoneInput = document.getElementById("s-phone-input");
  if (phoneInput) phoneInput.value = "";
  const emailInput = document.getElementById("s-email-input");
  if (emailInput) emailInput.value = "";
  const statusEl = document.getElementById("s-status");
  if (statusEl) statusEl.textContent = "";
  clearQRCanvas();
}

function prepareNextTester() {
  clearSensitiveInputs();
  demoUserName = "체험자";

  const demoInput = document.getElementById("h-demo-name-input");
  if (demoInput) demoInput.value = "";

  goToHome();
}

function clearAllDemoArchive() {
  if (
    !confirm(
      "선반에 모인 모든 체험 기도 하트를 삭제할까요?\n(전시가 모두 끝난 뒤 정리할 때만 사용해 주세요)",
    )
  ) {
    return;
  }

  archivedPrayers = [];
  persistArchive();
  renderArchiveList();
}

function isAccountSkipped() {
  try {
    return localStorage.getItem(ACCOUNT_SKIPPED_KEY) === "true";
  } catch (e) {
    return false;
  }
}

function setAccountSkipped(flag) {
  try {
    if (flag) {
      localStorage.setItem(ACCOUNT_SKIPPED_KEY, "true");
    } else {
      localStorage.removeItem(ACCOUNT_SKIPPED_KEY);
    }
  } catch (e) {}
}

function loadAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    userAccount = raw ? JSON.parse(raw) : null;
  } catch (e) {
    userAccount = null;
  }
}

function saveAccountData(accountObj) {
  userAccount = accountObj;
  setAccountSkipped(false);
  try {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(userAccount));
  } catch (e) {
    console.warn("계정 저장 실패:", e);
  }
  updateHomeStats();
}

function getUserName() {
  if (isDemoMode) {
    return demoUserName && demoUserName.trim() ? demoUserName.trim() : "체험자";
  }
  return userAccount && userAccount.name ? userAccount.name : "나";
}

function getRecordAuthorName(item) {
  if (item && item.authorName && item.authorName.trim()) {
    return item.authorName.trim();
  }
  if (item && item.header) {
    const m = item.header.match(/^([^\s]+?)(?:\(이\)가|[이가])\s/);
    if (m && m[1]) {
      return m[1] === "내" ? "나" : m[1];
    }
  }
  return getUserName();
}

function loadContacts() {
  try {
    const raw = localStorage.getItem(CONTACTS_STORAGE_KEY);
    savedContacts = raw ? JSON.parse(raw) : [];
  } catch (e) {
    savedContacts = [];
  }
}

function persistContacts() {
  try {
    localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(savedContacts));
  } catch (e) {
    console.warn("연락처 저장 실패:", e);
  }
  updateHomeStats();
}

function loadArchive() {
  try {
    const key = isDemoMode ? DEMO_ARCHIVE_STORAGE_KEY : ARCHIVE_STORAGE_KEY;
    const raw = localStorage.getItem(key);
    archivedPrayers = raw ? JSON.parse(raw) : [];
  } catch (e) {
    archivedPrayers = [];
  }
}

function persistArchive() {
  try {
    const key = isDemoMode ? DEMO_ARCHIVE_STORAGE_KEY : ARCHIVE_STORAGE_KEY;
    localStorage.setItem(key, JSON.stringify(archivedPrayers));
  } catch (e) {
    console.warn("아카이빙 저장 실패:", e);
  }
  updateHomeStats();
}

function getTargetSearchTerms() {
  const terms = [];
  if (!isDemoMode) {
    savedContacts.forEach((c) => {
      if (c.name) terms.push(c.name);
      if (c.pronunciation && c.pronunciation !== c.name) {
        terms.push(c.pronunciation);
      }
    });
  } else {
    DEFAULT_TARGETS.forEach((name) => {
      if (!terms.includes(name)) terms.push(name);
    });
  }
  return terms;
}

function encodeSyncData(obj) {
  const jsonStr = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(jsonStr);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeSyncData(encoded) {
  let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const jsonStr = new TextDecoder().decode(bytes);
  return JSON.parse(jsonStr);
}

function buildAccountSyncUrl() {
  if (!userAccount || !userAccount.name) return "";
  const compactPayload = {
    a: {
      n: userAccount.name,
      c: userAccount.contact || "",
      v: Boolean(userAccount.voiceChecked),
    },
    l: savedContacts.map((c) => [
      c.name || "",
      c.pronunciation || "",
      c.phone || "",
      c.kakaoId || "",
      c.email || "",
    ]),
  };
  const encoded = encodeSyncData(compactPayload);
  const baseUrl = `${location.origin}${location.pathname}`;
  return `${baseUrl}#sync=${encoded}`;
}

function renderAccountSyncQR(syncUrl) {
  const canvas = document.getElementById("acc-sync-qr-canvas");
  const hintEl = document.getElementById("acc-sync-qr-hint");
  if (!canvas || !hintEl) return;

  if (!syncUrl) {
    hintEl.style.color = "#8c4a2f";
    hintEl.textContent = "먼저 내 이름을 입력하고 계정을 저장해 주세요.";
    return;
  }

  if (typeof window.qrcode !== "function") {
    hintEl.style.color = "#7c5338";
    hintEl.textContent = "연결 QR 코드를 준비하는 중입니다...";
    ensureQRLibraryLoaded().then((ok) => {
      if (ok) {
        renderAccountSyncQR(syncUrl);
      } else {
        hintEl.style.color = "#8c4a2f";
        hintEl.textContent =
          "QR 생성기를 불러오지 못했습니다. 아래 '연결 링크 복사'를 이용해 주세요.";
      }
    });
    return;
  }

  try {
    const qr = window.qrcode(0, "L");
    qr.addData(encodeUTF8BytesToBinaryString(syncUrl), "Byte");
    qr.make();

    const count = qr.getModuleCount();
    const quietZone = 3;
    const totalModules = count + quietZone * 2;
    const targetSize = 210;
    const cellSize = Math.max(2, Math.floor(targetSize / totalModules));
    const drawSize = cellSize * totalModules;

    canvas.width = drawSize;
    canvas.height = drawSize;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, drawSize, drawSize);

    ctx.fillStyle = "#2b1d14";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(
            (c + quietZone) * cellSize,
            (r + quietZone) * cellSize,
            cellSize,
            cellSize,
          );
        }
      }
    }

    hintEl.style.color = "#4a6b3b";
    hintEl.textContent =
      "✓ 다른 기기 카메라로 스캔하면 내 계정과 연락처가 바로 연결됩니다.";
  } catch (err) {
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    hintEl.style.color = "#8c4a2f";
    hintEl.textContent =
      "연락처가 많아 QR에 다 담지 못했습니다. 아래 '연결 링크 복사'나 '백업 파일 저장'을 이용해 주세요.";
  }
}

function checkAndImportSyncFromHash() {
  const hash = window.location.hash || "";
  if (!hash.startsWith("#sync=")) return false;

  const encoded = hash.slice(6).trim();
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}

  if (!encoded) return false;

  try {
    const data = decodeSyncData(encoded);
    if (!data || !data.a || !data.a.n) return false;

    const incomingName = String(data.a.n).trim();
    const incomingContacts = Array.isArray(data.l)
      ? data.l
          .filter((row) => Array.isArray(row) && row[0])
          .map((row, idx) => ({
            id: `ct_sync_${Date.now()}_${idx}`,
            name: String(row[0] || "").trim(),
            pronunciation: String(row[1] || row[0] || "").trim(),
            phone: String(row[2] || "").trim(),
            kakaoId: String(row[3] || "").trim(),
            email: String(row[4] || "").trim(),
          }))
      : [];

    if (userAccount && userAccount.name) {
      const ok = confirm(
        `다른 기기에서 보낸 "${incomingName}" 계정(연락처 ${incomingContacts.length}명)으로 이 기기를 덮어쓸까요?`,
      );
      if (!ok) return false;
    }

    saveAccountData({
      name: incomingName,
      contact: String(data.a.c || "").trim(),
      voiceChecked: Boolean(data.a.v),
      updatedAt: new Date().toISOString(),
    });
    savedContacts = incomingContacts;
    persistContacts();

    alert(
      `"${incomingName}" 계정과 연락처 ${incomingContacts.length}명이 이 기기에 연결되었습니다.`,
    );
    return true;
  } catch (err) {
    console.warn("계정 연결 링크 해석 실패:", err);
    return false;
  }
}

function exportFullBackupFile() {
  const backupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    account: userAccount,
    contacts: savedContacts,
    archive: archivedPrayers,
  };
  const blob = new Blob([JSON.stringify(backupData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  link.download = `기도천사_백업_${today}.json`;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importFullBackupFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      if (!parsed || (!parsed.account && !Array.isArray(parsed.contacts))) {
        alert("올바른 기도 천사 백업 파일(.json)이 아닙니다.");
        return;
      }

      if (parsed.account && parsed.account.name) {
        saveAccountData(parsed.account);
      }
      if (Array.isArray(parsed.contacts)) {
        savedContacts = parsed.contacts;
        persistContacts();
      }
      if (Array.isArray(parsed.archive)) {
        archivedPrayers = parsed.archive;
        persistArchive();
      }

      alert(
        `백업 복원 완료!\n계정: ${getUserName()} · 연락처 ${savedContacts.length}명 · 기도 ${archivedPrayers.length}개`,
      );
      goToHome();
    } catch (err) {
      alert("백업 파일을 읽지 못했습니다. 파일을 다시 확인해 주세요.");
    }
  };
  reader.readAsText(file, "utf-8");
}

function unlockChimeAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!chimeCtx) chimeCtx = new AudioCtx();
    if (chimeCtx.state === "suspended") chimeCtx.resume();
  } catch (e) {}
}

function playGentleStartChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!chimeCtx) chimeCtx = new AudioCtx();
    if (chimeCtx.state === "suspended") chimeCtx.resume();

    const now = chimeCtx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = chimeCtx.createOscillator();
      const gain = chimeCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);

      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.45);

      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.48);
    });
  } catch (e) {}
}

function initCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    console.warn("이 환경에서는 카메라 API를 사용할 수 없습니다 (HTTPS 필요).");
    return;
  }

  try {
    video = createCapture(
      {
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      },
      () => {
        isCameraReady = true;
        tryStartPoseDetection();
        updateHomeModelStatus();
      },
    );

    video.elt.setAttribute("playsinline", "");
    video.elt.setAttribute("webkit-playsinline", "");
    video.elt.setAttribute("autoplay", "");
    video.elt.setAttribute("muted", "");
    video.elt.muted = true;
    video.hide();

    video.elt.addEventListener("loadeddata", () => {
      isCameraReady = true;
      tryStartPoseDetection();
      updateHomeModelStatus();
    });
  } catch (err) {
    console.error("카메라 초기화 오류:", err);
  }
}

function tryStartPoseDetection() {
  if (poseDetectStarted) return;
  if (!isModelReady || !bodyPose) return;
  if (!video || !video.elt || video.elt.videoWidth === 0) return;

  try {
    bodyPose.detectStart(video, gotPoses);
    poseDetectStarted = true;
    updateHomeModelStatus();
  } catch (err) {
    console.warn("모션 감지 시작 재시도 대기:", err);
  }
}

function styleActionButton(btn, bgColor) {
  btn.size(160, 52);
  btn.style("font-family", APP_FONT_FAMILY);
  btn.style("font-size", "18px");
  btn.style("font-weight", "bold");
  btn.style("background-color", bgColor);
  btn.style("color", "#faf5ef");
  btn.style("border", "1px solid rgba(235, 215, 195, 0.35)");
  btn.style("border-radius", "26px");
  btn.style("box-shadow", "0 4px 14px rgba(40, 24, 14, 0.4)");
  btn.style("cursor", "pointer");
  btn.style("z-index", "10");
}

function getArchiveColumns() {
  const vw = window.innerWidth || 460;
  if (vw >= 1120) return 6;
  if (vw >= 840) return 5;
  if (vw >= 580) return 4;
  return 3;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  positionButtons();

  if (
    appStep === "archive" &&
    getArchiveColumns() !== lastRenderedArchiveCols
  ) {
    renderArchiveList();
  }
}

function positionButtons() {
  if (stopButton) stopButton.position(width / 2 - 80, height - 86);
  if (micFallbackButton) {
    micFallbackButton.position(width / 2 - 100, height - 142);
  }
  if (homeNavBtn) homeNavBtn.position(16, 80);
}

function gotPoses(results) {
  poses = results;
}

function injectShelfStyles() {
  if (document.getElementById("prayer-shelf-style")) return;
  const style = document.createElement("style");
  style.id = "prayer-shelf-style";
  style.textContent = `
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      overscroll-behavior: none;
      font-family: ${APP_FONT_FAMILY};
      font-weight: 500;
    }
    button, input, textarea, select, summary {
      font-family: ${APP_FONT_FAMILY};
      font-weight: 500;
    }
    .prayer-scroll-overlay {
      position: fixed !important;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: 100%;
      height: 100dvh;
      overflow-y: auto !important;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y !important;
      overscroll-behavior-y: contain;
      padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px)) !important;
      font-family: ${APP_FONT_FAMILY};
      font-weight: 500;
    }
    .prayer-scroll-overlay * {
      touch-action: pan-y;
    }
    .prayer-scroll-overlay > div {
      margin: 0 auto !important;
      max-height: none !important;
      overflow-y: visible !important;
    }
    .sanctuary-emblem-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin: 0 auto 14px;
    }
    .sanctuary-cross-orb {
      width: 128px;
      height: 128px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 28%, #fffaf0 0%, #f1dfc5 62%, #dec099 100%);
      border: 2.5px solid #c69a5c;
      display: flex;
      justify-content: center;
      align-items: center;
      box-shadow:
        0 10px 28px rgba(72, 42, 18, 0.28),
        0 0 0 6px rgba(198, 154, 92, 0.22),
        inset 0 2px 10px rgba(255, 250, 240, 0.85);
      flex-shrink: 0;
    }
    .sanctuary-divider {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin: 0 auto 12px;
      width: 72%;
      color: #7d5632;
      font-size: 12px;
    }
    .sanctuary-divider::before,
    .sanctuary-divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, rgba(125,86,50,0) 0%, rgba(125,86,50,0.6) 50%, rgba(125,86,50,0) 100%);
    }
    .shelf-wall {
      display: flex;
      flex-direction: column;
      gap: 30px;
      padding: 8px 0 20px;
      width: 100%;
    }
    .shelf-unit {
      position: relative;
      display: flex;
      flex-direction: column;
      width: 100%;
    }
    .shelf-items-row {
      display: grid;
      grid-template-columns: repeat(var(--shelf-cols, 3), minmax(0, 1fr));
      align-items: end;
      gap: 14px;
      padding: 12px 10px 0;
      min-height: 134px;
      position: relative;
      z-index: 2;
    }
    .shelf-heart-slot {
      background: transparent;
      border: none;
      padding: 0 2px 2px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      cursor: pointer;
      transition: transform 0.18s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .shelf-heart-slot:hover,
    .shelf-heart-slot:active {
      transform: translateY(-6px) scale(1.05);
    }
    .shelf-heart-orb {
      width: 76px;
      height: 76px;
      border-radius: 50%;
      background: radial-gradient(circle at 32% 28%, #fffdf9 0%, #f5eadf 52%, #e4d1be 100%);
      border: 1.8px solid #e7d7c6;
      box-shadow:
        inset 0 -6px 10px rgba(120, 82, 52, 0.18),
        0 10px 18px rgba(56, 32, 14, 0.24);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36px;
      position: relative;
    }
    .shelf-heart-owner {
      margin-top: -11px;
      z-index: 2;
      background: #faf4ec;
      color: #4a3222;
      border: 1px solid #d4bfa7;
      border-radius: 12px;
      padding: 3px 11px;
      font-size: 12.5px;
      font-weight: 800;
      max-width: 96%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      box-shadow: 0 3px 6px rgba(48,28,12,0.16);
    }
    .shelf-contact-shadow {
      width: 66px;
      max-width: 84%;
      height: 11px;
      margin-top: 7px;
      border-radius: 50%;
      background: radial-gradient(
        ellipse at center,
        rgba(38, 20, 8, 0.54) 0%,
        rgba(46, 24, 10, 0.25) 54%,
        rgba(46, 24, 10, 0) 80%
      );
      filter: blur(1px);
    }
    .shelf-time-row {
      display: grid;
      grid-template-columns: repeat(var(--shelf-cols, 3), minmax(0, 1fr));
      gap: 14px;
      padding: 8px 10px 0;
      align-items: center;
      position: relative;
      z-index: 2;
    }
    .shelf-time-tag {
      background: rgba(252, 246, 238, 0.94);
      color: #4a3222;
      border-radius: 10px;
      padding: 7px 8px;
      font-size: 12.5px;
      line-height: 1.38;
      font-weight: 700;
      text-align: center;
      border: 1px solid rgba(186, 154, 122, 0.55);
      box-shadow: 0 3px 8px rgba(52, 28, 12, 0.14);
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);
}

function stopSpeechAndMic() {
  isListening = false;
  if (recognitionRestartTimer) {
    clearTimeout(recognitionRestartTimer);
    recognitionRestartTimer = null;
  }
  if (recognition) {
    try {
      recognition.stop();
    } catch (e) {}
  }
  stopMicMeter();
}

function hideAllOverlays() {
  clearSensitiveInputs();
  [
    accountOverlay,
    contactsOverlay,
    homeOverlay,
    archiveOverlay,
    archiveDetailOverlay,
    resultOverlay,
    shareOverlay,
  ].forEach((el) => {
    if (el) el.style.display = "none";
  });
}

function goToAccountSetup(onboarding = false) {
  stopSpeechAndMic();
  isOnboardingFlow = onboarding;
  appStep = "account";

  if (stopButton) stopButton.hide();
  if (micFallbackButton) micFallbackButton.hide();
  if (homeNavBtn) homeNavBtn.hide();
  hideAllOverlays();

  populateAccountForm();
  if (accountOverlay) {
    accountOverlay.scrollTop = 0;
    accountOverlay.style.display = "block";
  }
}

function goToContactsSetup(onboarding = false) {
  stopSpeechAndMic();
  isOnboardingFlow = onboarding;
  appStep = "contacts";

  if (stopButton) stopButton.hide();
  if (micFallbackButton) micFallbackButton.hide();
  if (homeNavBtn) homeNavBtn.hide();
  hideAllOverlays();

  refreshContactsScreenHeader();
  renderContactsList();
  if (contactsOverlay) {
    contactsOverlay.scrollTop = 0;
    contactsOverlay.style.display = "block";
  }
}

function goToHome() {
  stopSpeechAndMic();

  isOnboardingFlow = false;
  appStep = "home";
  isRecognized = false;
  holdElapsedMs = 0;
  lastPoseDetectedAt = 0;

  if (stopButton) stopButton.hide();
  if (micFallbackButton) micFallbackButton.hide();
  if (homeNavBtn) homeNavBtn.hide();
  hideAllOverlays();

  updateHomeStats();
  updateHomeModelStatus();
  if (homeOverlay) {
    homeOverlay.scrollTop = 0;
    homeOverlay.style.display = "block";
  }
}

function goToCameraPose() {
  stopSpeechAndMic();
  unlockChimeAudio();

  if (!video) {
    initCamera();
  }
  if (video && video.elt && typeof video.elt.play === "function") {
    video.elt.play().catch(() => {});
  }

  appStep = "pose";
  isRecognized = false;
  holdElapsedMs = 0;
  poseEnteredAt = millis();
  lastPoseDetectedAt = 0;
  detectReason = "";

  hideAllOverlays();

  if (stopButton) stopButton.hide();
  if (micFallbackButton) micFallbackButton.hide();
  if (homeNavBtn) homeNavBtn.show();
}

function goToArchive() {
  stopSpeechAndMic();

  appStep = "archive";

  if (stopButton) stopButton.hide();
  if (micFallbackButton) micFallbackButton.hide();
  if (homeNavBtn) homeNavBtn.hide();
  hideAllOverlays();

  renderArchiveList();
  if (archiveOverlay) {
    archiveOverlay.scrollTop = 0;
    archiveOverlay.style.display = "block";
  }
}

function createAccountOverlay() {
  accountOverlay = document.createElement("div");
  accountOverlay.className = "prayer-scroll-overlay";
  Object.assign(accountOverlay.style, {
    position: "fixed",
    inset: "0",
    background: "linear-gradient(180deg, #e5d5c1 0%, #cfb79c 100%)",
    color: "#3b281c",
    display: "none",
    flexDirection: "column",
    alignItems: "center",
    overflowY: "auto",
    padding: "24px 18px 48px",
    boxSizing: "border-box",
    zIndex: "105",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
  });

  accountOverlay.innerHTML = `
    <div style="width: 100%; max-width: 420px; margin: auto 0;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <button id="acc-back-btn" type="button"
          style="padding: 8px 14px; background: #fffdf9; color: #4a3222; border: 1px solid #c9b095; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
          ← 홈으로
        </button>
        <div id="acc-step-badge" style="font-size: 12px; font-weight: bold; color: #5c3920; background: #f3e6d6; padding: 5px 11px; border-radius: 12px; border: 1px solid #d4b99d;">
          1 / 2단계 · 내 계정 만들기
        </div>
      </div>

      <div style="text-align: center; margin-bottom: 20px;">
        <div style="display: inline-flex; justify-content: center; align-items: center; width: 76px; height: 76px; border-radius: 50%; background: #f5e6d2; border: 2px solid #c69a5c; margin-bottom: 8px; box-shadow: 0 6px 16px rgba(72,42,18,0.18);">
          ${getProtestantCrossSVG(52, "#4f2e19")}
        </div>
        <h2 id="acc-title" style="margin: 0 0 6px; font-size: 23px; font-weight: 800; color: #2b1a10;">내 계정 만들기</h2>
        <p style="margin: 0; font-size: 13px; font-weight: 500; color: #523927; line-height: 1.55;">
          기도를 전할 때 표시될 내 이름과 연락처를 저장해 주세요.<br>
          지금은 건너뛰고 나중에 홈 화면에서 설정할 수도 있습니다.
        </p>
      </div>

      <div style="background: #fffdf9; border: 1px solid #d4bfa7; border-radius: 18px; padding: 18px; box-shadow: 0 6px 18px rgba(68,44,24,0.1); margin-bottom: 16px;">
        <label style="display: block; font-size: 13px; font-weight: bold; color: #4a3222; margin-bottom: 6px;">내 이름 또는 별명 *</label>
        <input id="acc-name-input" type="text" placeholder="예: 민수, 엄마, 지민"
          style="width: 100%; box-sizing: border-box; padding: 12px; border: 1.5px solid #dfd0bf; border-radius: 12px; font-size: 15px; font-weight: 500; background: #faf5ef; color: #3b281c; margin-bottom: 14px;">

        <label style="display: block; font-size: 13px; font-weight: bold; color: #4a3222; margin-bottom: 6px;">내 연락처 (선택 · 전화번호/이메일/카톡ID)</label>
        <input id="acc-contact-input" type="text" placeholder="예: 010-1234-5678 또는 이메일/카톡ID"
          style="width: 100%; box-sizing: border-box; padding: 12px; border: 1.5px solid #dfd0bf; border-radius: 12px; font-size: 15px; font-weight: 500; background: #faf5ef; color: #3b281c; margin-bottom: 16px;">

        <div style="background: #f5ebe0; border: 1px solid #e2d0bd; border-radius: 12px; padding: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
            <span style="font-size: 12px; font-weight: bold; color: #5c3d28;">🎤 목소리 인식 테스트 (선택)</span>
            <button id="acc-voice-test-btn" type="button"
              style="padding: 6px 11px; background: #7c5338; color: #fffaf5; border: none; border-radius: 9px; font-size: 12px; font-weight: bold; cursor: pointer;">
              구절 읽어보기
            </button>
          </div>
          <div style="font-size: 12px; font-weight: 500; color: #6e523e; line-height: 1.45; margin-bottom: 4px;">
            "항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라"
          </div>
          <div id="acc-voice-status" style="font-size: 11px; font-weight: 500; color: #8c725e; min-height: 15px;">
            기도할 때 마이크가 내 목소리를 잘 인식하는지 미리 확인해 볼 수 있습니다.
          </div>
        </div>
      </div>

      <button id="acc-save-btn" type="button"
        style="width: 100%; padding: 15px; background: #7c5338; color: #fffaf5; border: none; border-radius: 16px; font-size: 16px; font-weight: bold; cursor: pointer; box-shadow: 0 6px 16px rgba(92,60,38,0.28); margin-bottom: 10px;">
        저장하고 가족·친구 연락처 입력하기 →
      </button>

      <button id="acc-skip-btn" type="button"
        style="width: 100%; padding: 13px; background: #f6ede1; color: #4a3222; border: 1px solid #cbb194; border-radius: 14px; font-size: 14px; font-weight: bold; cursor: pointer; margin-bottom: 8px;">
        건너뛰기 · 나중에 설정하고 바로 시작
      </button>

      <button id="acc-to-contacts-btn" type="button"
        style="display: none; width: 100%; padding: 13px; background: #f6ede1; color: #4a3222; border: 1px solid #cbb194; border-radius: 14px; font-size: 14px; font-weight: bold; cursor: pointer; margin-bottom: 12px;">
        가족·친구 연락처 관리로 이동 →
      </button>

      <div style="background: #fdf8f0; border: 1px solid #d4bfa7; border-radius: 16px; padding: 14px; margin: 10px 0 12px; text-align: left;">
        <div style="font-size: 13px; font-weight: bold; color: #4a3222; margin-bottom: 6px;">
          📱 다른 기기에 내 계정 연결 (서버 없음)
        </div>
        <div style="font-size: 11.5px; color: #6e523e; line-height: 1.48; margin-bottom: 10px;">
          QR·링크로 다른 기기에 내 계정과 연락처를 바로 옮기거나, 기도 기록까지 백업 파일(.json)로 저장·복원할 수 있습니다.
        </div>

        <div id="acc-export-group" style="display: none; flex-direction: column; gap: 7px; margin-bottom: 7px;">
          <button id="acc-sync-qr-btn" type="button"
            style="width: 100%; padding: 10px; background: #6b4227; color: #fffaf5; border: none; border-radius: 11px; font-size: 13px; font-weight: bold; cursor: pointer;">
            📲 다른 기기 연결 QR · 링크 보기
          </button>

          <div id="acc-sync-qr-box" style="display: none; background: #fffdf9; border: 1px solid #dfd0bf; border-radius: 12px; padding: 12px; text-align: center;">
            <canvas id="acc-sync-qr-canvas" width="210" height="210"
              style="display: block; margin: 0 auto 8px; border-radius: 6px; image-rendering: pixelated; max-width: 100%;"></canvas>
            <div id="acc-sync-qr-hint" style="font-size: 11.5px; color: #7c5338; font-weight: bold; line-height: 1.45; margin-bottom: 8px;"></div>
            <button id="acc-sync-copy-btn" type="button"
              style="width: 100%; padding: 9px; background: #efe3d6; color: #4a3222; border: 1px solid #d4bfa7; border-radius: 10px; font-size: 12.5px; font-weight: bold; cursor: pointer;">
              🔗 연결 링크 복사하기
            </button>
          </div>

          <button id="acc-export-btn" type="button"
            style="width: 100%; padding: 10px; background: #efe3d6; color: #4a3222; border: 1px solid #d4bfa7; border-radius: 11px; font-size: 12.5px; font-weight: bold; cursor: pointer;">
            💾 전체 백업 파일 저장 (계정·연락처·기도선반)
          </button>
        </div>

        <button id="acc-import-btn" type="button"
          style="width: 100%; padding: 10px; background: #fffdf9; color: #5c3920; border: 1.5px dashed #bfa181; border-radius: 11px; font-size: 12.5px; font-weight: bold; cursor: pointer;">
          📂 기존 백업 파일 불러오기 (.json)
        </button>
        <input id="acc-import-input" type="file" accept=".json,application/json" style="display: none;">
      </div>

      <div style="text-align: center; margin-top: 6px;">
        <button id="acc-demo-switch-btn" type="button"
          style="background: transparent; border: none; color: #594130; font-size: 12px; font-weight: 500; text-decoration: underline; cursor: pointer; padding: 4px;">
          체험 모드로 전환하기
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(accountOverlay);

  const nameInput = document.getElementById("acc-name-input");
  const contactInput = document.getElementById("acc-contact-input");
  const voiceBtn = document.getElementById("acc-voice-test-btn");
  const voiceStatus = document.getElementById("acc-voice-status");
  const syncQrBtn = document.getElementById("acc-sync-qr-btn");
  const syncQrBox = document.getElementById("acc-sync-qr-box");
  const syncCopyBtn = document.getElementById("acc-sync-copy-btn");
  const exportBtn = document.getElementById("acc-export-btn");
  const importBtn = document.getElementById("acc-import-btn");
  const importInput = document.getElementById("acc-import-input");

  let voiceCheckedTemp = false;

  document.getElementById("acc-back-btn").addEventListener("click", goToHome);
  document.getElementById("acc-skip-btn").addEventListener("click", () => {
    setAccountSkipped(true);
    goToHome();
  });
  document
    .getElementById("acc-demo-switch-btn")
    .addEventListener("click", () => {
      isDemoMode = true;
      loadArchive();
      goToHome();
    });
  document
    .getElementById("acc-to-contacts-btn")
    .addEventListener("click", () => goToContactsSetup(false));

  syncQrBtn.addEventListener("click", () => {
    const isOpen = syncQrBox.style.display === "block";
    if (isOpen) {
      syncQrBox.style.display = "none";
      return;
    }
    syncQrBox.style.display = "block";
    renderAccountSyncQR(buildAccountSyncUrl());
  });

  syncCopyBtn.addEventListener("click", async () => {
    const url = buildAccountSyncUrl();
    if (!url) return;
    try {
      await copyTextToClipboard(url);
      alert(
        "연결 링크가 복사되었습니다!\n다른 기기(카톡 나와의 채팅 등)로 보내 열면 내 계정과 연락처가 바로 연결됩니다.",
      );
    } catch (e) {
      alert("링크 복사에 실패했습니다.");
    }
  });

  exportBtn.addEventListener("click", exportFullBackupFile);
  importBtn.addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importFullBackupFile(file);
    importInput.value = "";
  });

  voiceBtn.addEventListener("click", () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      voiceStatus.style.color = "#8c4a2f";
      voiceStatus.textContent =
        "현재 브라우저는 음성 인식을 지원하지 않습니다. (Chrome 권장)";
      return;
    }

    stopSpeechAndMic();
    const testRec = new SpeechRecognition();
    testRec.lang = "ko-KR";
    testRec.interimResults = false;
    testRec.maxAlternatives = 1;

    voiceStatus.style.color = "#7c5338";
    voiceStatus.textContent = "듣고 있어요... 위 문장을 편안히 읽어 주세요.";
    voiceBtn.disabled = true;

    testRec.onresult = (event) => {
      const spoken = (event.results[0][0].transcript || "").trim();
      voiceCheckedTemp = true;
      voiceStatus.style.color = "#4a6b3b";
      voiceStatus.textContent = `✓ 목소리 확인 완료: "${spoken}"`;
    };

    testRec.onerror = () => {
      voiceStatus.style.color = "#8c4a2f";
      voiceStatus.textContent =
        "목소리가 잘 들리지 않았습니다. 마이크 권한을 확인하고 다시 눌러주세요.";
    };

    testRec.onend = () => {
      voiceBtn.disabled = false;
    };

    try {
      testRec.start();
    } catch (e) {
      voiceBtn.disabled = false;
    }
  });

  document.getElementById("acc-save-btn").addEventListener("click", () => {
    const name = nameInput.value.trim();
    const contact = contactInput.value.trim();

    if (!name) {
      alert("내 이름이나 별명을 입력해 주세요.");
      nameInput.focus();
      return;
    }

    saveAccountData({
      name,
      contact,
      voiceChecked:
        voiceCheckedTemp || Boolean(userAccount && userAccount.voiceChecked),
      updatedAt: new Date().toISOString(),
    });

    if (isOnboardingFlow) {
      goToContactsSetup(true);
    } else {
      alert("내 계정 정보가 저장되었습니다.");
      goToHome();
    }
  });
}

function populateAccountForm() {
  const backBtn = document.getElementById("acc-back-btn");
  const stepBadge = document.getElementById("acc-step-badge");
  const titleEl = document.getElementById("acc-title");
  const saveBtn = document.getElementById("acc-save-btn");
  const skipBtn = document.getElementById("acc-skip-btn");
  const toContactsBtn = document.getElementById("acc-to-contacts-btn");
  const nameInput = document.getElementById("acc-name-input");
  const contactInput = document.getElementById("acc-contact-input");
  const voiceStatus = document.getElementById("acc-voice-status");
  const exportGroup = document.getElementById("acc-export-group");
  const syncQrBox = document.getElementById("acc-sync-qr-box");

  nameInput.value = userAccount && userAccount.name ? userAccount.name : "";
  contactInput.value =
    userAccount && userAccount.contact ? userAccount.contact : "";

  if (syncQrBox) syncQrBox.style.display = "none";
  if (exportGroup) {
    exportGroup.style.display =
      userAccount && userAccount.name ? "flex" : "none";
  }

  if (userAccount && userAccount.voiceChecked) {
    voiceStatus.style.color = "#4a6b3b";
    voiceStatus.textContent =
      "✓ 이전에 목소리 확인을 마쳤습니다. (다시 테스트 가능)";
  } else {
    voiceStatus.style.color = "#8c725e";
    voiceStatus.textContent =
      "기도할 때 마이크가 내 목소리를 잘 인식하는지 미리 확인해 볼 수 있습니다.";
  }

  if (isOnboardingFlow) {
    backBtn.style.visibility = "hidden";
    stepBadge.textContent = "1 / 2단계 · 내 계정 만들기";
    titleEl.textContent = "내 계정 만들기";
    saveBtn.textContent = "저장하고 가족·친구 연락처 입력하기 →";
    skipBtn.style.display = "block";
    toContactsBtn.style.display = "none";
  } else {
    backBtn.style.visibility = "visible";
    stepBadge.textContent =
      userAccount && userAccount.name ? "내 계정 관리" : "내 계정 만들기";
    titleEl.textContent =
      userAccount && userAccount.name ? "내 계정 정보 수정" : "내 계정 만들기";
    saveBtn.textContent = "내 계정 저장하기";
    skipBtn.style.display = "none";
    toContactsBtn.style.display = "block";
  }
}

function createContactsOverlay() {
  contactsOverlay = document.createElement("div");
  contactsOverlay.className = "prayer-scroll-overlay";
  Object.assign(contactsOverlay.style, {
    position: "fixed",
    inset: "0",
    background: "linear-gradient(180deg, #e5d5c1 0%, #cfb79c 100%)",
    color: "#3b281c",
    display: "none",
    flexDirection: "column",
    alignItems: "center",
    overflowY: "auto",
    padding: "20px 16px 48px",
    boxSizing: "border-box",
    zIndex: "106",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
  });

  contactsOverlay.innerHTML = `
    <div style="width: 100%; max-width: 450px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <button id="ct-back-btn" type="button"
          style="padding: 8px 14px; background: #fffdf9; color: #4a3222; border: 1px solid #c9b095; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
          ← 이전
        </button>
        <div id="ct-step-badge" style="font-size: 12px; font-weight: bold; color: #5c3920; background: #f3e6d6; padding: 5px 11px; border-radius: 12px; border: 1px solid #d4b99d;">
          2 / 2단계 · 연락처 등록
        </div>
      </div>

      <h2 style="margin: 0 0 6px; font-size: 22px; font-weight: 800; color: #2b1a10;">기도를 전할 분들 등록</h2>
      <p style="margin: 0 0 16px; font-size: 13px; font-weight: 500; color: #523927; line-height: 1.5;">
        가족·친구의 이름과 연락처를 등록하면 기도 중 언급된 상대를 자동으로 찾고 전송 창에 연락처가 채워집니다.<br>
        본인 연락처가 없다면 보호자 연락처를 입력해도 됩니다.
      </p>

      <div style="background: #fffdf9; border: 1px solid #d4bfa7; border-radius: 18px; padding: 16px; box-shadow: 0 5px 16px rgba(68,44,24,0.1); margin-bottom: 18px;">
        <label style="display: block; font-size: 13px; font-weight: bold; color: #4a3222; margin-bottom: 6px;">이름 또는 호칭 *</label>
        <div style="display: flex; gap: 8px; margin-bottom: 8px;">
          <input id="ct-name-input" type="text" placeholder="예: 엄마, 이모님, 민수"
            style="flex: 1; min-width: 0; padding: 10px 12px; border: 1.5px solid #dfd0bf; border-radius: 10px; font-size: 14px; font-weight: 500; background: #faf5ef; color: #3b281c;">
          <button id="ct-pronounce-btn" type="button"
            style="padding: 10px 11px; background: #efe3d6; color: #5c3d28; border: 1px solid #d9c5b2; border-radius: 10px; font-size: 12px; font-weight: bold; cursor: pointer; white-space: nowrap;">
            🎤 발음해보기
          </button>
        </div>
        <div id="ct-pronounce-status" style="font-size: 11px; font-weight: 500; color: #8c725e; margin-bottom: 12px; min-height: 15px;">
          '발음해보기'로 이름을 말해 두면 기도할 때 인식 정확도가 높아집니다.
        </div>

        <label style="display: block; font-size: 13px; font-weight: bold; color: #4a3222; margin-bottom: 6px;">전화번호 (선택 · 보호자 가능)</label>
        <input id="ct-phone-input" type="tel" placeholder="예: 010-1234-5678"
          style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #dfd0bf; border-radius: 10px; font-size: 14px; font-weight: 500; background: #faf5ef; color: #3b281c; margin-bottom: 10px;">

        <div style="display: flex; gap: 8px; margin-bottom: 12px;">
          <div style="flex: 1;">
            <label style="display: block; font-size: 12px; font-weight: bold; color: #5e4738; margin-bottom: 4px;">카톡 계정 (선택)</label>
            <input id="ct-kakao-input" type="text" placeholder="카톡 ID 또는 이름"
              style="width: 100%; box-sizing: border-box; padding: 9px 10px; border: 1px solid #dfd0bf; border-radius: 10px; font-size: 13px; font-weight: 500; background: #faf5ef; color: #3b281c;">
          </div>
          <div style="flex: 1;">
            <label style="display: block; font-size: 12px; font-weight: bold; color: #5e4738; margin-bottom: 4px;">이메일 (선택)</label>
            <input id="ct-email-input" type="email" placeholder="mom@email.com"
              style="width: 100%; box-sizing: border-box; padding: 9px 10px; border: 1px solid #dfd0bf; border-radius: 10px; font-size: 13px; font-weight: 500; background: #faf5ef; color: #3b281c;">
          </div>
        </div>

        <div style="display: flex; gap: 8px;">
          <button id="ct-save-btn" type="button"
            style="flex: 1; padding: 12px; background: #7c5338; color: #fffaf5; border: none; border-radius: 11px; font-size: 14px; font-weight: bold; cursor: pointer;">
            연락처 추가하기
          </button>
          <button id="ct-cancel-edit-btn" type="button"
            style="display: none; padding: 12px 15px; background: #efe3d6; color: #4a3222; border: none; border-radius: 11px; font-size: 13px; font-weight: bold; cursor: pointer;">
            취소
          </button>
        </div>
      </div>

      <div style="margin-bottom: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-size: 14px; font-weight: bold; color: #3b2416;">등록된 소중한 분들</span>
          <span id="ct-count-badge" style="font-size: 13px; font-weight: bold; color: #5c3920;">0명</span>
        </div>
        <div id="ct-list" style="display: flex; flex-direction: column; gap: 8px;"></div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 8px;">
        <button id="ct-done-btn" type="button"
          style="width: 100%; padding: 15px; background: #4a3222; color: #faf5ef; border: none; border-radius: 15px; font-size: 16px; font-weight: bold; cursor: pointer;">
          설정 완료 · 시작하기
        </button>
        <button id="ct-edit-account-btn" type="button"
          style="width: 100%; padding: 11px; background: #f6ede1; color: #5c3920; border: 1px solid #cbb194; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
          내 계정 정보 수정하기
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(contactsOverlay);

  const nameInput = document.getElementById("ct-name-input");
  const phoneInput = document.getElementById("ct-phone-input");
  const kakaoInput = document.getElementById("ct-kakao-input");
  const emailInput = document.getElementById("ct-email-input");
  const pronounceBtn = document.getElementById("ct-pronounce-btn");
  const pronounceStatus = document.getElementById("ct-pronounce-status");
  const saveBtn = document.getElementById("ct-save-btn");
  const cancelEditBtn = document.getElementById("ct-cancel-edit-btn");

  let lastSpokenPronunciation = "";

  function resetContactForm() {
    editingContactId = null;
    nameInput.value = "";
    phoneInput.value = "";
    kakaoInput.value = "";
    emailInput.value = "";
    lastSpokenPronunciation = "";
    saveBtn.textContent = "연락처 추가하기";
    cancelEditBtn.style.display = "none";
    pronounceStatus.style.color = "#8c725e";
    pronounceStatus.textContent =
      "'발음해보기'로 이름을 말해 두면 기도할 때 인식 정확도가 높아집니다.";
  }

  document.getElementById("ct-back-btn").addEventListener("click", () => {
    resetContactForm();
    if (isOnboardingFlow) {
      goToAccountSetup(true);
    } else {
      goToHome();
    }
  });

  document.getElementById("ct-done-btn").addEventListener("click", () => {
    resetContactForm();
    goToHome();
  });

  document
    .getElementById("ct-edit-account-btn")
    .addEventListener("click", () => {
      resetContactForm();
      goToAccountSetup(false);
    });

  cancelEditBtn.addEventListener("click", resetContactForm);

  pronounceBtn.addEventListener("click", () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      pronounceStatus.style.color = "#8c4a2f";
      pronounceStatus.textContent =
        "이 브라우저는 음성 발음 인식을 지원하지 않습니다.";
      return;
    }

    stopSpeechAndMic();
    const rec = new SpeechRecognition();
    rec.lang = "ko-KR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    pronounceStatus.style.color = "#7c5338";
    pronounceStatus.textContent =
      "듣고 있어요... 등록할 이름을 또박또박 말해 주세요.";
    pronounceBtn.disabled = true;

    rec.onresult = (event) => {
      const spoken = (event.results[0][0].transcript || "").trim();
      lastSpokenPronunciation = spoken;
      if (!nameInput.value.trim()) {
        nameInput.value = spoken;
      }
      pronounceStatus.style.color = "#4a6b3b";
      pronounceStatus.textContent = `✓ 인식된 발음: "${spoken}"`;
    };

    rec.onerror = () => {
      pronounceStatus.style.color = "#8c4a2f";
      pronounceStatus.textContent =
        "목소리가 잘 들리지 않았습니다. 다시 눌러주세요.";
    };

    rec.onend = () => {
      pronounceBtn.disabled = false;
    };

    try {
      rec.start();
    } catch (e) {
      pronounceBtn.disabled = false;
    }
  });

  saveBtn.addEventListener("click", () => {
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const kakaoId = kakaoInput.value.trim();
    const email = emailInput.value.trim();

    if (!name) {
      alert("이름 또는 호칭을 입력해 주세요.");
      nameInput.focus();
      return;
    }

    const entry = {
      id:
        editingContactId ||
        `ct_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name,
      pronunciation: lastSpokenPronunciation || name,
      phone,
      kakaoId,
      email,
    };

    if (editingContactId) {
      const idx = savedContacts.findIndex((c) => c.id === editingContactId);
      if (idx >= 0) savedContacts[idx] = entry;
    } else {
      savedContacts.push(entry);
    }

    persistContacts();
    resetContactForm();
    refreshContactsScreenHeader();
    renderContactsList();
  });

  contactsOverlay._startEdit = (contactId) => {
    const target = savedContacts.find((c) => c.id === contactId);
    if (!target) return;
    editingContactId = target.id;
    nameInput.value = target.name || "";
    phoneInput.value = target.phone || "";
    kakaoInput.value = target.kakaoId || "";
    emailInput.value = target.email || "";
    lastSpokenPronunciation = target.pronunciation || "";
    saveBtn.textContent = "연락처 수정 저장";
    cancelEditBtn.style.display = "inline-block";
    pronounceStatus.style.color = "#6e4b32";
    pronounceStatus.textContent = `저장된 발음: "${target.pronunciation || target.name}"`;
    nameInput.focus();
  };
}

function refreshContactsScreenHeader() {
  const backBtn = document.getElementById("ct-back-btn");
  const stepBadge = document.getElementById("ct-step-badge");
  const doneBtn = document.getElementById("ct-done-btn");
  const editAccountBtn = document.getElementById("ct-edit-account-btn");

  if (isOnboardingFlow) {
    backBtn.textContent = "← 1단계로";
    stepBadge.textContent = "2 / 2단계 · 연락처 등록";
    doneBtn.textContent =
      savedContacts.length === 0
        ? "건너뛰기 · 디지털 기도 천사 시작하기"
        : "설정 완료 · 디지털 기도 천사 시작하기";
    editAccountBtn.style.display = "none";
  } else {
    backBtn.textContent = "← 홈으로";
    stepBadge.textContent = "연락처 관리";
    doneBtn.textContent = "완료 · 홈으로 돌아가기";
    editAccountBtn.style.display = "block";
    editAccountBtn.textContent =
      userAccount && userAccount.name
        ? "내 계정 정보 수정하기"
        : "내 계정 만들기";
  }
}

function renderContactsList() {
  const listEl = document.getElementById("ct-list");
  const countEl = document.getElementById("ct-count-badge");
  if (!listEl || !countEl) return;

  countEl.textContent = `${savedContacts.length}명`;
  listEl.innerHTML = "";

  if (savedContacts.length === 0) {
    const empty = document.createElement("div");
    empty.style.cssText =
      "padding: 20px; text-align: center; background: #fffdf9; border: 1.5px dashed #c9b095; border-radius: 14px; font-size: 13px; font-weight: 500; color: #755d4c;";
    empty.textContent =
      "아직 등록된 연락처가 없습니다. 나중에 홈 화면에서도 언제든 추가·수정할 수 있습니다.";
    listEl.appendChild(empty);
    return;
  }

  savedContacts.forEach((item) => {
    const row = document.createElement("div");
    row.style.cssText =
      "display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #fffdf9; border: 1px solid #d4bfa7; padding: 12px 14px; border-radius: 14px;";

    const infoWrap = document.createElement("div");
    infoWrap.style.cssText = "min-width: 0; flex: 1;";

    const nameRow = document.createElement("div");
    nameRow.style.cssText =
      "font-weight: bold; font-size: 15px; color: #3b281c; margin-bottom: 3px;";
    nameRow.textContent =
      item.pronunciation && item.pronunciation !== item.name
        ? `${item.name} (발음: ${item.pronunciation})`
        : item.name;

    const details = [];
    if (item.phone) details.push(`📱 ${item.phone}`);
    if (item.kakaoId) details.push(`💬 ${item.kakaoId}`);
    if (item.email) details.push(`📧 ${item.email}`);

    const detailEl = document.createElement("div");
    detailEl.style.cssText =
      "font-size: 12px; font-weight: 500; color: #755d4c; word-break: break-all;";
    detailEl.textContent = details.join(" · ") || "이름만 등록됨";

    infoWrap.appendChild(nameRow);
    infoWrap.appendChild(detailEl);

    const btnWrap = document.createElement("div");
    btnWrap.style.cssText = "display: flex; gap: 6px; flex-shrink: 0;";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "수정";
    editBtn.style.cssText =
      "padding: 6px 10px; font-size: 12px; font-weight: bold; background: #efe3d6; color: #4a3222; border: none; border-radius: 8px; cursor: pointer;";
    editBtn.addEventListener("click", () =>
      contactsOverlay._startEdit(item.id),
    );

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "삭제";
    delBtn.style.cssText =
      "padding: 6px 10px; font-size: 12px; font-weight: bold; background: #f5e6dc; color: #8c4a2f; border: 1px solid #e0c8b6; border-radius: 8px; cursor: pointer;";
    delBtn.addEventListener("click", () => {
      if (!confirm(`"${item.name}" 연락처를 삭제할까요?`)) return;
      savedContacts = savedContacts.filter((c) => c.id !== item.id);
      if (editingContactId === item.id) editingContactId = null;
      persistContacts();
      refreshContactsScreenHeader();
      renderContactsList();
    });

    btnWrap.appendChild(editBtn);
    btnWrap.appendChild(delBtn);

    row.appendChild(infoWrap);
    row.appendChild(btnWrap);
    listEl.appendChild(row);
  });
}

function draw() {
  if (
    appStep === "account" ||
    appStep === "contacts" ||
    appStep === "home" ||
    appStep === "archive"
  ) {
    background(204, 180, 152);
    return;
  }

  background(26, 17, 12);

  let vw = video && video.elt ? video.elt.videoWidth : 0;
  let vh = video && video.elt ? video.elt.videoHeight : 0;

  if (!vw || !vh) {
    drawUI();
    return;
  }

  if (isModelReady && !poseDetectStarted) {
    tryStartPoseDetection();
  }

  let scaleFactor = max(width / vw, height / vh);
  let drawW = vw * scaleFactor;
  let drawH = vh * scaleFactor;
  let offsetX = (width - drawW) / 2;
  let offsetY = (height - drawH) / 2;

  push();
  translate(width, 0);
  scale(-1, 1);

  image(video, offsetX, offsetY, drawW, drawH);

  if (isModelReady && poseDetectStarted && appStep === "pose") {
    checkLenientPrayerPose(vw, vh, offsetX, offsetY, scaleFactor);
  }
  pop();

  if (appStep === "recording" || appStep === "analyzing") {
    updateMicLevel();
    drawHeartbeatRippleEffect(appStep === "analyzing");
  }

  drawUI();
}

function checkLenientPrayerPose(vw, vh, offsetX, offsetY, scaleFactor) {
  const now = millis();

  if (now - poseEnteredAt < POSE_WARMUP_MS) {
    holdElapsedMs = 0;
    detectReason = "";
    return;
  }

  const dt = min(deltaTime || 16, 100);

  if (poses.length === 0) {
    if (now - lastPoseDetectedAt > POSE_GRACE_MS) {
      holdElapsedMs = max(0, holdElapsedMs - dt * 0.18);
      if (holdElapsedMs <= 0) detectReason = "";
    }
    return;
  }

  let pose = poses[0];
  let nose = pose.nose;
  let le = pose.left_ear;
  let re = pose.right_ear;
  let ls = pose.left_shoulder;
  let rs = pose.right_shoulder;
  let lel = pose.left_elbow;
  let rel = pose.right_elbow;
  let lw = pose.left_wrist;
  let rw = pose.right_wrist;

  let hasNose = nose && nose.confidence > MIN_CONFIDENCE;
  let hasLE = le && le.confidence > MIN_CONFIDENCE;
  let hasRE = re && re.confidence > MIN_CONFIDENCE;
  let hasLS = ls && ls.confidence > MIN_CONFIDENCE;
  let hasRS = rs && rs.confidence > MIN_CONFIDENCE;
  let hasLEl = lel && lel.confidence > MIN_CONFIDENCE;
  let hasREl = rel && rel.confidence > MIN_CONFIDENCE;
  let hasLW = lw && lw.confidence > MIN_CONFIDENCE;
  let hasRW = rw && rw.confidence > MIN_CONFIDENCE;

  const toScreenX = (x) => offsetX + x * scaleFactor;
  const toScreenY = (y) => offsetY + y * scaleFactor;

  noStroke();
  fill(238, 208, 158, 220);
  if (hasLW) circle(toScreenX(lw.x), toScreenY(lw.y), 14);
  if (hasRW) circle(toScreenX(rw.x), toScreenY(rw.y), 14);

  let shoulderY = null;
  let bodyCenterX = vw / 2;
  if (hasLS && hasRS) {
    shoulderY = (ls.y + rs.y) / 2;
    bodyCenterX = (ls.x + rs.x) / 2;
  } else if (hasLS) {
    shoulderY = ls.y;
    bodyCenterX = ls.x;
  } else if (hasRS) {
    shoulderY = rs.y;
    bodyCenterX = rs.x;
  }

  let earY = null;
  if (hasLE && hasRE) {
    earY = (le.y + re.y) / 2;
  } else if (hasLE) {
    earY = le.y;
  } else if (hasRE) {
    earY = re.y;
  }

  let prayingNow = false;
  let currentReason = "";
  let effectX = width / 2;
  let effectY = height / 2;

  if (hasLW && hasRW) {
    let handDist = dist(lw.x, lw.y, rw.x, rw.y);
    if (handDist < vw * 0.62) {
      prayingNow = true;
      currentReason = "두 손 모음 인식";
      effectX = toScreenX((lw.x + rw.x) / 2);
      effectY = toScreenY((lw.y + rw.y) / 2);
    }
  }

  if (!prayingNow && (hasLW || hasRW)) {
    let activeWrist = hasLW ? lw : rw;
    let upperLimitY = shoulderY !== null ? shoulderY + vh * 0.42 : vh * 0.88;
    let closeToBody = abs(activeWrist.x - bodyCenterX) < vw * 0.58;

    if (activeWrist.y < upperLimitY && closeToBody) {
      prayingNow = true;
      currentReason = "기도 손 자세 인식";
      effectX = toScreenX(activeWrist.x);
      effectY = toScreenY(activeWrist.y);
    }
  }

  if (!prayingNow && (hasLEl || hasREl)) {
    let elbowLimitY = shoulderY !== null ? shoulderY + vh * 0.44 : vh * 0.85;
    if (hasLEl && hasREl) {
      let elbowDist = dist(lel.x, lel.y, rel.x, rel.y);
      let avgElbowY = (lel.y + rel.y) / 2;
      if (elbowDist < vw * 0.68 && avgElbowY < elbowLimitY) {
        prayingNow = true;
        currentReason = "기도 자세 인식";
        effectX = toScreenX((lel.x + rel.x) / 2);
        effectY = toScreenY(avgElbowY);
      }
    } else {
      let activeElbow = hasLEl ? lel : rel;
      if (
        activeElbow.y < elbowLimitY &&
        abs(activeElbow.x - bodyCenterX) < vw * 0.58
      ) {
        prayingNow = true;
        currentReason = "기도 자세 인식";
        effectX = toScreenX(activeElbow.x);
        effectY = toScreenY(activeElbow.y);
      }
    }
  }

  if (!prayingNow && hasNose && shoulderY !== null) {
    if (nose.y > shoulderY - vh * 0.22) {
      prayingNow = true;
      currentReason = "고개 숙인 자세 인식";
      effectX = toScreenX(nose.x);
      effectY = toScreenY(nose.y);
    }
  }

  if (!prayingNow && hasNose && earY !== null) {
    if (nose.y > earY + vh * 0.015) {
      prayingNow = true;
      currentReason = "고개 숙인 자세 인식";
      effectX = toScreenX(nose.x);
      effectY = toScreenY(nose.y);
    }
  }

  if (prayingNow) {
    lastPoseDetectedAt = now;
    detectReason = currentReason;
    holdElapsedMs = min(TARGET_HOLD_MS, holdElapsedMs + dt);

    let ratio = holdElapsedMs / TARGET_HOLD_MS;
    noStroke();
    fill(204, 152, 92, 115);
    circle(effectX, effectY, 56 + ratio * 18);

    noFill();
    stroke(248, 228, 192, 235);
    strokeWeight(4);
    arc(effectX, effectY, 80, 80, -HALF_PI, -HALF_PI + TWO_PI * ratio);
  } else {
    if (now - lastPoseDetectedAt > POSE_GRACE_MS) {
      holdElapsedMs = max(0, holdElapsedMs - dt * 0.18);
      if (holdElapsedMs <= 0) {
        detectReason = "";
      }
    }
  }

  if (!isRecognized && holdElapsedMs >= TARGET_HOLD_MS) {
    isRecognized = true;
    playGentleStartChime();
    startPrayerRecording(true);
  }
}

async function startMicMeter() {
  if (IS_MOBILE) return;

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(micStream);
    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 256;
    source.connect(analyserNode);
    micDataArray = new Uint8Array(analyserNode.fftSize);
  } catch (err) {
    console.warn("마이크 음량 측정 비활성화:", err);
  }
}

function stopMicMeter() {
  smoothedMicLevel = 0;
  quietFrameCount = 0;
  if (micStream) {
    micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
  }
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch (e) {}
    audioCtx = null;
  }
  analyserNode = null;
  micDataArray = null;
}

function updateMicLevel() {
  if (!analyserNode || !micDataArray || appStep !== "recording") {
    smoothedMicLevel = lerp(smoothedMicLevel, 0, 0.15);
    return;
  }

  analyserNode.getByteTimeDomainData(micDataArray);
  let sumSq = 0;
  for (let i = 0; i < micDataArray.length; i++) {
    let v = (micDataArray[i] - 128) / 128;
    sumSq += v * v;
  }
  let rms = Math.sqrt(sumSq / micDataArray.length);
  let normalized = constrain(rms * 5.2, 0, 1);
  smoothedMicLevel = lerp(smoothedMicLevel, normalized, 0.22);

  if (smoothedMicLevel > 0.12) {
    quietFrameCount = 0;
    hasDetectedAnyVoice = true;
    voiceBoost = max(voiceBoost, min(1.0, smoothedMicLevel * 1.2));

    const now = millis();
    if (now - lastVoiceRippleTime > 280) {
      lastVoiceRippleTime = now;
      const baseDiameter = min(width, height) * 0.24;
      spawnRipple(width / 2, height * 0.41, baseDiameter, "voice");
    }
  } else {
    quietFrameCount++;
  }
}

function spawnRipple(cx, cy, baseDiameter, type = "beat") {
  const maxDim = max(width, height) * 0.75;

  if (type === "voice") {
    ripples.push({
      x: cx + random(-6, 6),
      y: cy + random(-6, 6),
      d: baseDiameter * 0.95,
      maxD: maxDim,
      speed: 4.2,
      alpha: 185,
      weight: 3.0,
      isVoice: true,
    });
  } else if (type === "subbeat") {
    ripples.push({
      x: cx,
      y: cy,
      d: baseDiameter * 0.9,
      maxD: maxDim * 0.72,
      speed: 2.6,
      alpha: 115,
      weight: 1.5,
      isVoice: false,
    });
  } else {
    ripples.push({
      x: cx,
      y: cy,
      d: baseDiameter * 0.92,
      maxD: maxDim * 0.88,
      speed: 3.1,
      alpha: 155,
      weight: 2.2,
      isVoice: false,
    });
  }
}

function drawHeartbeatRippleEffect(isAnalyzing) {
  noStroke();
  fill(22, 14, 10, 168);
  rect(0, 0, width, height);

  const cx = width / 2;
  const cy = height * 0.41;
  const baseDiameter = min(width, height) * 0.24;

  const cycleMs = isAnalyzing ? 1500 : 1150;
  const now = millis();
  const cycleIdx = Math.floor(now / cycleMs);
  const phase = (now % cycleMs) / cycleMs;

  let beat = 0;
  if (phase < 0.14) {
    beat = sin((phase / 0.14) * PI);
  } else if (phase >= 0.17 && phase < 0.31) {
    beat = sin(((phase - 0.17) / 0.14) * PI) * 0.65;
  }

  if (cycleIdx !== lastBeatCycle) {
    lastBeatCycle = cycleIdx;
    secondBeatSpawned = false;
    spawnRipple(cx, cy, baseDiameter, "beat");
  }
  if (!secondBeatSpawned && phase >= 0.18) {
    secondBeatSpawned = true;
    spawnRipple(cx, cy, baseDiameter, "subbeat");
  }

  voiceBoost = lerp(voiceBoost, 0, 0.08);

  noFill();
  for (let i = ripples.length - 1; i >= 0; i--) {
    let r = ripples[i];

    let progress = r.d / r.maxD;
    r.d += r.speed * (1.15 - progress * 0.55);
    let currentAlpha = r.alpha * pow(1 - progress, 1.45);
    let currentWeight = max(0.5, r.weight * (1 - progress * 0.6));

    if (progress >= 1 || currentAlpha <= 2) {
      ripples.splice(i, 1);
      continue;
    }

    if (r.isVoice) {
      stroke(246, 222, 180, currentAlpha);
    } else {
      stroke(206, 158, 108, currentAlpha);
    }
    strokeWeight(currentWeight);
    circle(r.x, r.y, r.d);

    if (r.d > baseDiameter * 1.15) {
      stroke(240, 214, 178, currentAlpha * 0.36);
      strokeWeight(max(0.4, currentWeight * 0.5));
      circle(r.x, r.y, r.d - 14);
    }
  }

  let pulseDiameter =
    baseDiameter *
    (1 + beat * 0.18 + voiceBoost * 0.14 + smoothedMicLevel * 0.08);

  noStroke();
  fill(212, 162, 102, 42 + beat * 30);
  circle(cx, cy, pulseDiameter * 1.54);

  fill(224, 178, 118, 72 + beat * 36);
  circle(cx, cy, pulseDiameter * 1.24);

  stroke(244, 214, 158, 225);
  strokeWeight(2.6);
  fill(112, 72, 46, 242);
  circle(cx, cy, pulseDiameter);

  noStroke();
  fill(255, 234, 192, 70 + beat * 55 + voiceBoost * 35);
  circle(cx, cy - pulseDiameter * 0.04, pulseDiameter * 0.6);

  push();
  rectMode(CENTER);
  const crossH = pulseDiameter * 0.6;
  const crossW = pulseDiameter * 0.41;
  const barThick = max(4.5, pulseDiameter * 0.095);
  const crossBarY = cy - crossH * 0.14;

  noStroke();
  fill(255, 224, 162, 100 + beat * 60);
  rect(cx, cy, barThick + 5.5, crossH + 5.5, barThick * 0.5);
  rect(cx, crossBarY, crossW + 5.5, barThick + 5.5, barThick * 0.5);

  fill(255, 249, 236, 252);
  rect(cx, cy, barThick, crossH, barThick * 0.32);
  rect(cx, crossBarY, crossW, barThick, barThick * 0.32);
  pop();

  if (
    !isAnalyzing &&
    analyserNode &&
    quietFrameCount > 210 &&
    !hasDetectedAnyVoice
  ) {
    fill(245, 228, 210, 220);
    textFont(P5_FONT_FAMILY);
    textAlign(CENTER, CENTER);
    textSize(13);
    text(
      "목소리가 작게 들려요. 마이크에 조금 더 가까이서 말씀해 주세요.",
      cx,
      cy + baseDiameter * 0.95,
    );
  }
}

function correctPrayerText(text) {
  let result = text.replace(/\s+/g, " ").trim();
  for (let [pattern, replacement] of SPEECH_CORRECTIONS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

function pickBestAlternative(resultList) {
  let bestText = "";
  let bestScore = -999;
  const searchTerms = getTargetSearchTerms();

  for (let j = 0; j < resultList.length; j++) {
    const rawCandidate = (resultList[j].transcript || "").trim();
    if (!rawCandidate) continue;

    const candidate = correctPrayerText(rawCandidate);
    const confidence =
      typeof resultList[j].confidence === "number" &&
      resultList[j].confidence > 0
        ? resultList[j].confidence
        : 0.5;

    let score = confidence * 4 + (j === 0 ? 1.5 : 0);

    searchTerms.forEach((term) => {
      if (isTargetMentioned(candidate, term)) {
        score += 5;
      }
    });

    PRAYER_HINT_WORDS.forEach((word) => {
      if (candidate.includes(word)) score += 2;
    });

    PRAYER_THEMES.forEach((theme) => {
      theme.keywords.forEach((kw) => {
        if (candidate.includes(kw)) score += 1.2;
      });
    });

    if (score > bestScore) {
      bestScore = score;
      bestText = candidate;
    }
  }

  return bestText;
}

function initSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    if (IS_IOS_CHROME) {
      speechErrorMsg =
        "아이폰 Chrome은 웹 음성 인식을 지원하지 않습니다. Safari에서 열어주세요.";
    } else if (IS_IN_APP_BROWSER) {
      speechErrorMsg =
        "앱 내 브라우저에서는 음성 인식이 제한됩니다. 외부 브라우저로 열어주세요.";
    } else {
      speechErrorMsg =
        "이 브라우저는 음성 인식을 지원하지 않습니다. (Chrome 권장)";
    }
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "ko-KR";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 5;

  recognition.onresult = (event) => {
    let interim = "";
    let hasNewSpeech = false;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        const bestPiece = pickBestAlternative(res);
        if (bestPiece && bestPiece !== lastFinalPiece) {
          hasNewSpeech = true;
          lastFinalPiece = bestPiece;
          finalTranscript += bestPiece + ". ";
        }
      } else {
        const tempPiece = correctPrayerText(res[0].transcript || "");
        if (tempPiece.length > 0) hasNewSpeech = true;
        interim += tempPiece + " ";
      }
    }
    interimTranscript = interim.trim();

    if (hasNewSpeech && appStep === "recording") {
      hasDetectedAnyVoice = true;
      quietFrameCount = 0;
      voiceBoost = 1.0;
      if (micFallbackButton) micFallbackButton.hide();

      const now = millis();
      if (now - lastVoiceRippleTime > 240) {
        lastVoiceRippleTime = now;
        const baseDiameter = min(width, height) * 0.24;
        spawnRipple(width / 2, height * 0.41, baseDiameter, "voice");
      }
    }
  };

  recognition.onerror = (event) => {
    console.warn("음성 인식 오류:", event.error);
    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {
      speechErrorMsg =
        "자동 마이크 시작이 차단되었습니다. 아래 버튼을 한 번 눌러 시작해 주세요.";
      isListening = false;
      if (appStep === "recording" && micFallbackButton) {
        micFallbackButton.show();
      }
    } else if (event.error === "audio-capture") {
      speechErrorMsg =
        "마이크를 사용할 수 없습니다. 기기 연결을 확인해 주세요.";
      isListening = false;
    } else if (event.error === "network") {
      speechErrorMsg = "인터넷 연결을 확인해 주세요.";
    }
  };

  recognition.onend = () => {
    if (isListening && appStep === "recording") {
      if (recognitionRestartTimer) clearTimeout(recognitionRestartTimer);
      recognitionRestartTimer = setTimeout(() => {
        if (isListening && appStep === "recording") {
          try {
            recognition.start();
          } catch (e) {}
        }
      }, 220);
    }
  };
}

function startPrayerRecording(isAutoTriggered = false) {
  if (!IS_SECURE_CONTEXT) {
    alert(
      "HTTPS 또는 localhost 환경에서 접속해야 마이크와 음성 인식이 작동합니다.",
    );
    goToHome();
    return;
  }

  if (!recognition) {
    alert(
      speechErrorMsg ||
        "음성 인식을 사용할 수 없는 브라우저입니다. Chrome을 사용해 주세요.",
    );
    goToHome();
    return;
  }

  appStep = "recording";
  finalTranscript = "";
  interimTranscript = "";
  lastFinalPiece = "";
  speechErrorMsg = "";
  isListening = true;
  hasDetectedAnyVoice = false;
  quietFrameCount = 0;
  recordingStartedAt = new Date();

  ripples = [];
  lastBeatCycle = -1;
  secondBeatSpawned = false;
  voiceBoost = 0;

  homeNavBtn.hide();
  micFallbackButton.hide();
  stopButton.show();

  if (!IS_MOBILE) {
    startMicMeter();
  }

  try {
    recognition.start();
  } catch (e) {
    console.warn("음성 인식 시작 중 오류:", e);
    isListening = false;
    speechErrorMsg = isAutoTriggered
      ? "브라우저 정책으로 자동 녹음이 보류되었습니다. 아래 버튼을 눌러주세요."
      : "음성 인식을 시작하지 못했습니다. 마이크 권한을 확인해 주세요.";
    micFallbackButton.show();
  }
}

function stopPrayerRecording() {
  appStep = "analyzing";
  stopButton.hide();
  micFallbackButton.hide();

  const recordedAt = recordingStartedAt || new Date();
  const durationSec = Math.max(
    1,
    Math.round((Date.now() - recordedAt.getTime()) / 1000),
  );

  stopSpeechAndMic();

  setTimeout(() => {
    const fullText = correctPrayerText(
      (finalTranscript + " " + interimTranscript).trim(),
    );
    const analysis = analyzePrayer(fullText);

    let savedRecord = null;
    if (!analysis.isEmpty) {
      savedRecord = savePrayerToArchive(analysis, recordedAt, durationSec);
    }

    showResultCard(analysis, savedRecord);
  }, 900);
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isTargetMentioned(text, targetName) {
  if (!targetName) return false;
  if (targetName.length === 1) {
    const pattern = new RegExp(
      `(^|[\\s,.!?"'‘’“”])${escapeRegExp(targetName)}(?=$|[\\s,.!?"'‘’“”은는이가을를의에게한테도만님아])`,
    );
    return pattern.test(text);
  }
  return text.includes(targetName);
}

function findMentionedTargets(cleaned) {
  const foundNames = [];
  const matchedContactIds = [];

  if (!isDemoMode) {
    savedContacts.forEach((c) => {
      const hitByName = isTargetMentioned(cleaned, c.name);
      const hitByPron =
        c.pronunciation &&
        c.pronunciation !== c.name &&
        isTargetMentioned(cleaned, c.pronunciation);

      if (hitByName || hitByPron) {
        if (!foundNames.includes(c.name)) foundNames.push(c.name);
        if (!matchedContactIds.includes(c.id)) matchedContactIds.push(c.id);
      }
    });
  } else {
    DEFAULT_TARGETS.forEach((name) => {
      if (isTargetMentioned(cleaned, name) && !foundNames.includes(name)) {
        foundNames.push(name);
      }
    });
  }

  const uniqueTargets = foundNames.filter(
    (name) =>
      !foundNames.some((other) => other !== name && other.includes(name)),
  );

  return { uniqueTargets, matchedContactIds };
}

function formatSubjectName(name) {
  if (!name || name === "나") return "내가";
  return hasBatchim(name) ? `${name}이` : `${name}가`;
}

function analyzePrayer(rawText) {
  const cleaned = correctPrayerText(rawText)
    .replace(/\.+/g, ".")
    .replace(/\.\s*\./g, ".")
    .trim();

  if (!cleaned) {
    return {
      isEmpty: true,
      targets: [],
      matchedContactIds: [],
      themes: [],
      isSelfPrayer: true,
      header: "인식된 기도 내용이 없습니다",
      summary:
        "목소리가 작았거나 마이크 권한이 차단되었을 수 있습니다. 다시 시도해 주세요.",
      rawText: "",
    };
  }

  const { uniqueTargets, matchedContactIds } = findMentionedTargets(cleaned);

  const matchedThemes = [];
  for (let theme of PRAYER_THEMES) {
    const hitCount = theme.keywords.filter((kw) => cleaned.includes(kw)).length;
    if (hitCount > 0) {
      matchedThemes.push({ ...theme, score: hitCount });
    }
  }
  matchedThemes.sort((a, b) => b.score - a.score);

  const sentences = cleaned
    .split(/[.?!\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  let bestSentence = cleaned;
  let bestScore = -1;

  for (let s of sentences) {
    let score = 0;
    uniqueTargets.forEach((t) => {
      if (isTargetMentioned(s, t)) score += 3;
    });
    PRAYER_THEMES.forEach((theme) => {
      theme.keywords.forEach((kw) => {
        if (s.includes(kw)) score += 2;
      });
    });
    if (s.length >= 10 && s.length <= 55) score += 1;

    if (score > bestScore) {
      bestScore = score;
      bestSentence = s;
    }
  }

  if (bestSentence.length > 60) {
    bestSentence = bestSentence.slice(0, 58).trim() + "...";
  }

  const isSelfPrayer = uniqueTargets.length === 0;
  const targetLabel = isSelfPrayer ? "미래의 나" : uniqueTargets.join(", ");
  const subjectText = formatSubjectName(getUserName());
  const objParticle = hasBatchim(targetLabel) ? "을" : "를";

  const header = isSelfPrayer
    ? `${subjectText} 미래의 자신을 위해 기도를 했습니다`
    : `${subjectText} ${targetLabel}${objParticle} 위해 기도를 했습니다`;

  let themeLine = "진심을 담아 조용히 마음을 모으며";
  if (matchedThemes.length === 1) {
    themeLine = matchedThemes[0].phrase;
  } else if (matchedThemes.length >= 2) {
    themeLine = `${matchedThemes[0].name} 및 ${matchedThemes[1].name}을 진심으로 바라며`;
  }

  const summary = `${targetLabel}의 하루를 떠올리며 ${themeLine}, "${bestSentence}"라고 마음을 담아 기도했습니다.`;

  return {
    isEmpty: false,
    targets: uniqueTargets,
    matchedContactIds,
    isSelfPrayer,
    themes: matchedThemes.map((t) => t.name),
    header,
    summary,
    rawText: cleaned,
  };
}

function hasBatchim(word) {
  if (!word) return false;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function formatKoreanDateTime(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const dayName = days[dateObj.getDay()];

  const hour24 = dateObj.getHours();
  const period = hour24 < 12 ? "오전" : "오후";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const min = String(dateObj.getMinutes()).padStart(2, "0");

  return `${y}.${m}.${d} (${dayName}) ${period} ${hour12}:${min}`;
}

function formatShelfLabelParts(item) {
  if (item.recordedAtISO) {
    const dObj = new Date(item.recordedAtISO);
    if (!isNaN(dObj.getTime())) {
      const m = String(dObj.getMonth() + 1).padStart(2, "0");
      const d = String(dObj.getDate()).padStart(2, "0");
      const hour24 = dObj.getHours();
      const period = hour24 < 12 ? "오전" : "오후";
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      const min = String(dObj.getMinutes()).padStart(2, "0");
      return {
        dateLine: `${m}.${d}`,
        timeLine: `${period} ${hour12}:${min}`,
      };
    }
  }
  return {
    dateLine: "기도 기록",
    timeLine: item.recordedAtLabel ? item.recordedAtLabel.slice(-8) : "",
  };
}

function formatDuration(sec) {
  if (sec < 60) return `${sec}초`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s === 0 ? `${m}분` : `${m}분 ${s}초`;
}

function savePrayerToArchive(analysis, recordedAt, durationSec) {
  const record = {
    id: `${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    heart: "❤️",
    authorName: getUserName(),
    recordedAtISO: recordedAt.toISOString(),
    recordedAtLabel: formatKoreanDateTime(recordedAt),
    durationLabel: formatDuration(durationSec),
    targets: analysis.targets,
    matchedContactIds: analysis.matchedContactIds || [],
    isSelfPrayer: analysis.isSelfPrayer,
    themes: analysis.themes,
    header: analysis.header,
    summary: analysis.summary,
    rawText: analysis.rawText,
  };

  archivedPrayers.unshift(record);
  persistArchive();
  return record;
}

function updateArchivedSummary(recordId, newSummary) {
  const target = archivedPrayers.find((p) => p.id === recordId);
  if (!target) return;
  target.summary = newSummary;
  persistArchive();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const lines = [];
  const paragraphs = text.split("\n");
  paragraphs.forEach((p) => {
    let line = "";
    for (let ch of p) {
      const testLine = line + ch;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
  });
  return lines;
}

function drawRoundedBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
  }
  ctx.closePath();
}

function downloadPrayerCardImage(record, customSummary) {
  const c = document.createElement("canvas");
  c.width = 760;
  c.height = 920;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, "#faf5ef");
  grad.addColorStop(1, "#ede0d0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = "#fffdf9";
  ctx.strokeStyle = "#d9c5b2";
  ctx.lineWidth = 3;
  drawRoundedBox(ctx, 44, 44, c.width - 88, c.height - 88, 32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#efe3d6";
  ctx.beginPath();
  ctx.arc(c.width / 2, 165, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.font = "58px sans-serif";
  ctx.fillText("❤️", c.width / 2, 184);

  ctx.fillStyle = "#8c5e3c";
  ctx.font = `700 22px ${APP_FONT_FAMILY}`;
  ctx.fillText("디지털 기도 천사", c.width / 2, 268);

  ctx.fillStyle = "#8c725e";
  ctx.font = `500 18px ${APP_FONT_FAMILY}`;
  ctx.fillText(record.recordedAtLabel || "", c.width / 2, 302);

  ctx.fillStyle = "#3b281c";
  ctx.font = `700 28px ${APP_FONT_FAMILY}`;
  const headerLines = wrapCanvasText(ctx, record.header, c.width - 170);
  let y = 368;
  headerLines.forEach((ln) => {
    ctx.fillText(ln, c.width / 2, y);
    y += 40;
  });

  const boxTop = y + 18;
  const boxH = 320;
  ctx.fillStyle = "#faf5ef";
  ctx.strokeStyle = "#e4d4c3";
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, 84, boxTop, c.width - 168, boxH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#3b281c";
  ctx.textAlign = "left";
  ctx.font = `500 23px ${APP_FONT_FAMILY}`;
  const bodyLines = wrapCanvasText(
    ctx,
    customSummary || record.summary,
    c.width - 230,
  ).slice(0, 7);
  let by = boxTop + 56;
  bodyLines.forEach((ln) => {
    ctx.fillText(ln, 115, by);
    by += 38;
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#8c725e";
  ctx.font = `500 18px ${APP_FONT_FAMILY}`;
  ctx.fillText(
    "전달하지 못했던 따뜻한 기도 마음을 담았습니다",
    c.width / 2,
    825,
  );

  const link = document.createElement("a");
  link.download = `기도카드_${Date.now()}.png`;
  link.href = c.toDataURL("image/png");
  link.click();
}

function buildShareMessage(record) {
  return `❤️ ${record.header}\n\n${record.summary}\n\n- 디지털 기도 천사`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const temp = document.createElement("textarea");
  temp.value = text;
  temp.style.position = "fixed";
  temp.style.left = "-9999px";
  document.body.appendChild(temp);
  temp.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(temp);
  return ok;
}

function createShareOverlay() {
  shareOverlay = document.createElement("div");
  shareOverlay.className = "prayer-scroll-overlay";
  Object.assign(shareOverlay.style, {
    position: "fixed",
    inset: "0",
    backgroundColor: "rgba(32, 21, 14, 0.78)",
    display: "none",
    justifyContent: "center",
    alignItems: "center",
    padding: "16px",
    boxSizing: "border-box",
    zIndex: "150",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
    overflowY: "auto",
  });

  shareOverlay.innerHTML = `
    <div style="width: 100%; max-width: 440px; margin: auto 0; background: #faf5ef; color: #3b281c; border-radius: 20px; padding: 20px 18px; box-shadow: 0 14px 36px rgba(32,20,12,0.42); text-align: center; max-height: 92vh; overflow-y: auto; border: 1px solid #e4d4c3;">
      <div style="font-size: 30px; margin-bottom: 2px;">❤️</div>
      <h3 id="s-title" style="margin: 0 0 5px; font-size: 18px; font-weight: 800; color: #3b281c;">기도하는 마음 보내기</h3>
      <p id="s-subtitle" style="margin: 0 0 12px; font-size: 12px; font-weight: 500; color: #7b6250; line-height: 1.45;"></p>

      <div id="s-contact-chips" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-bottom: 10px;"></div>
      <div id="s-kakao-guide" style="display: none; background: #f3e8dc; border: 1px solid #decbb8; border-radius: 10px; padding: 8px 10px; font-size: 12px; font-weight: 500; color: #5c3d28; margin-bottom: 10px; text-align: left;"></div>

      <div style="display: flex; gap: 6px; margin-bottom: 10px; text-align: left;">
        <div style="flex: 1; min-width: 0;">
          <label id="s-phone-label" style="display: block; font-size: 11.5px; font-weight: bold; color: #5c3d28; margin-bottom: 4px;">
            📱 문자 받을 번호
          </label>
          <input id="s-phone-input" type="tel" autocomplete="off" placeholder="010-1234-5678"
            style="width: 100%; box-sizing: border-box; padding: 10px; border: 1.5px solid #d9c5b2; border-radius: 10px; font-size: 13px; font-weight: 500; background: #fffdf9; color: #3b281c;">
        </div>
        <div style="flex: 1; min-width: 0;">
          <label style="display: block; font-size: 11.5px; font-weight: bold; color: #5c3d28; margin-bottom: 4px;">
            📧 이메일 주소
          </label>
          <input id="s-email-input" type="email" autocomplete="off" placeholder="email@example.com"
            style="width: 100%; box-sizing: border-box; padding: 10px; border: 1.5px solid #d9c5b2; border-radius: 10px; font-size: 13px; font-weight: 500; background: #fffdf9; color: #3b281c;">
        </div>
      </div>

      <div id="s-qr-section" style="background: #fffdf9; border: 1.5px solid #e4d4c3; border-radius: 16px; padding: 12px; margin-bottom: 10px;">
        <canvas id="s-qr-canvas" width="220" height="220"
          style="display: block; margin: 0 auto; border-radius: 8px; image-rendering: pixelated; max-width: 100%;"></canvas>
        <div id="s-qr-hint" style="margin-top: 8px; font-size: 11.5px; color: #7c5338; font-weight: bold; line-height: 1.45;">
          휴대폰 기본 카메라로 스캔하면 문자 앱이 열립니다.
        </div>
      </div>

      <div style="text-align: left; margin-bottom: 10px;">
        <label style="display: block; font-size: 12px; font-weight: bold; color: #5c3d28; margin-bottom: 4px;">
          ✏️ 전송될 기도 문구
        </label>
        <textarea id="s-message-box" rows="4"
          style="width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1.5px solid #dfd0bf; border-radius: 12px; font-size: 13.5px; font-weight: 500; line-height: 1.5; color: #3b281c; background: #fffdf9; resize: vertical; font-family: inherit;"></textarea>
      </div>

      <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px;">
        <div id="s-mobile-btns" style="display: none; gap: 8px;">
          <button id="s-kakao-btn" type="button"
            style="flex: 1; padding: 12px; background: #8c5e3c; color: #fffaf5; border: none; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
            💬 카톡 간편 공유
          </button>
          <button id="s-sms-btn" type="button"
            style="flex: 1; padding: 12px; background: #7c5338; color: #fffaf5; border: none; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
            ✉️ 문자 보내기
          </button>
        </div>

        <button id="s-email-btn" type="button"
          style="width: 100%; padding: 11px; background: #593b26; color: #fffaf5; border: none; border-radius: 12px; font-size: 13.5px; font-weight: bold; cursor: pointer;">
          📧 이메일로 보내기
        </button>

        <div style="display: flex; gap: 8px;">
          <button id="s-card-btn" type="button"
            style="flex: 1; padding: 11px; background: #6e4b32; color: #fffaf5; border: none; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
            🖼️ 기도 카드 저장
          </button>
          <button id="s-copy-btn" type="button"
            style="flex: 1; padding: 11px; background: #efe3d6; color: #4a3222; border: 1px solid #decbb8; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
            📋 문구 복사하기
          </button>
        </div>
      </div>

      <div id="s-status" style="font-size: 12px; color: #6e4b32; min-height: 16px; margin-bottom: 8px; font-weight: bold; line-height: 1.4;"></div>

      <button id="s-close-btn" type="button"
        style="width: 100%; padding: 12px; background: #3b281c; color: #faf5ef; border: none; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
        닫기
      </button>
    </div>
  `;

  document.body.appendChild(shareOverlay);

  const msgBox = document.getElementById("s-message-box");
  const phoneInput = document.getElementById("s-phone-input");
  const emailInput = document.getElementById("s-email-input");
  const statusEl = document.getElementById("s-status");

  function refreshQR() {
    if (!IS_MOBILE) {
      if (!isDemoMode && !phoneInput.value.trim()) {
        clearQRCanvas();
        return;
      }
      renderSmsQRCode(phoneInput.value, msgBox.value);
    }
  }

  phoneInput.addEventListener("input", refreshQR);
  msgBox.addEventListener("input", refreshQR);

  function closeShareModal() {
    shareOverlay.style.display = "none";
    clearSensitiveInputs();
  }

  document.getElementById("s-email-btn").addEventListener("click", () => {
    const text = msgBox.value.trim();
    if (!text) return;

    const emailAddress = emailInput.value.trim();
    if (!isDemoMode && !emailAddress) {
      statusEl.style.color = "#8c4a2f";
      statusEl.textContent =
        "언급된 분의 이메일이 등록되어 있지 않습니다. 연락처 관리에서 추가해 주세요.";
      return;
    }
    const subject = currentShareRecord
      ? `[디지털 기도 천사] ${currentShareRecord.header} ❤️`
      : "[디지털 기도 천사] 기도하는 마음을 전합니다 ❤️";

    const mailtoUrl = `mailto:${encodeURIComponent(emailAddress)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    statusEl.style.color = "#5c3d28";
    statusEl.textContent = emailAddress
      ? `${emailAddress} 주소로 이메일 앱을 여는 중입니다...`
      : "이메일 앱을 여는 중입니다...";
    window.location.href = mailtoUrl;
  });

  document.getElementById("s-card-btn").addEventListener("click", () => {
    if (!currentShareRecord) return;
    downloadPrayerCardImage(currentShareRecord, currentShareRecord.summary);
    statusEl.style.color = "#4a6b3b";
    statusEl.textContent = "✓ 하트 기도 카드 이미지가 저장되었습니다.";
  });

  document.getElementById("s-copy-btn").addEventListener("click", async () => {
    const text = msgBox.value.trim();
    if (!text) return;
    try {
      await copyTextToClipboard(text);
      statusEl.style.color = "#4a6b3b";
      statusEl.textContent = "✓ 기도 문구가 클립보드에 복사되었습니다.";
    } catch (e) {
      statusEl.style.color = "#8c4a2f";
      statusEl.textContent = "복사에 실패했습니다.";
    }
  });

  document.getElementById("s-kakao-btn").addEventListener("click", async () => {
    const text = msgBox.value.trim();
    if (!text) return;

    if (navigator.share) {
      try {
        await navigator.share({ title: "디지털 기도 천사 ❤️", text });
        statusEl.style.color = "#4a6b3b";
        statusEl.textContent = "✓ 공유 창을 통해 마음을 전달했습니다.";
      } catch (err) {
        if (err && err.name !== "AbortError") {
          await copyTextToClipboard(text);
          statusEl.textContent = "✓ 문구가 복사되었습니다.";
        }
      }
    } else {
      await copyTextToClipboard(text);
      statusEl.style.color = "#5c3d28";
      statusEl.textContent =
        "✓ 문구가 복사되었습니다. 카카오톡에 붙여넣기 해주세요.";
    }
  });

  document.getElementById("s-sms-btn").addEventListener("click", () => {
    const text = msgBox.value.trim();
    if (!text) return;

    const phoneOnly = phoneInput.value.trim().replace(/[^0-9+*#]/g, "");
    if (!isDemoMode && !phoneOnly) {
      statusEl.style.color = "#8c4a2f";
      statusEl.textContent =
        "언급된 분의 전화번호가 등록되어 있지 않습니다. 연락처 관리에서 추가해 주세요.";
      return;
    }
    const separator = IS_IOS ? "&" : "?";
    window.location.href = `sms:${phoneOnly}${separator}body=${encodeURIComponent(text)}`;
  });

  document
    .getElementById("s-close-btn")
    .addEventListener("click", closeShareModal);

  shareOverlay.addEventListener("click", (e) => {
    if (e.target === shareOverlay) {
      closeShareModal();
    }
  });
}

function getSendableContactsForRecord(record) {
  if (!record || record.isSelfPrayer || isDemoMode) return [];
  const idList = record.matchedContactIds || [];
  const targetList = record.targets || [];
  return savedContacts.filter(
    (c) => idList.includes(c.id) || targetList.includes(c.name),
  );
}

function canSendRecord(record) {
  if (!record || record.isSelfPrayer) return false;
  if (isDemoMode) return true;
  return getSendableContactsForRecord(record).length > 0;
}

function applyContactToShareModal(contact) {
  const phoneInput = document.getElementById("s-phone-input");
  const emailInput = document.getElementById("s-email-input");
  const msgBox = document.getElementById("s-message-box");
  const kakaoGuide = document.getElementById("s-kakao-guide");
  const hintEl = document.getElementById("s-qr-hint");

  const lockFields = !isDemoMode;
  phoneInput.readOnly = lockFields;
  emailInput.readOnly = lockFields;
  phoneInput.style.background = lockFields ? "#f2e9de" : "#fffdf9";
  emailInput.style.background = lockFields ? "#f2e9de" : "#fffdf9";

  if (!contact) {
    phoneInput.value = "";
    emailInput.value = "";
    kakaoGuide.style.display = "none";
  } else {
    phoneInput.value = contact.phone || "";
    emailInput.value = contact.email || "";
    if (contact.kakaoId) {
      kakaoGuide.style.display = "block";
      kakaoGuide.textContent = `💬 ${contact.name}님의 저장된 카톡 계정: "${contact.kakaoId}"`;
    } else {
      kakaoGuide.style.display = "none";
    }
  }

  if (!IS_MOBILE) {
    if (lockFields && !phoneInput.value.trim()) {
      clearQRCanvas();
      if (hintEl) {
        hintEl.style.color = "#8c4a2f";
        hintEl.textContent =
          "이 분의 전화번호가 등록되어 있지 않습니다. 연락처 관리에서 번호를 입력해 주세요.";
      }
    } else {
      renderSmsQRCode(phoneInput.value, msgBox.value);
    }
  }
}

function openShareModal(record) {
  if (!record) return;

  if (!canSendRecord(record)) {
    alert("기도문에 언급된 등록 연락처가 없어 보낼 수 없습니다.");
    return;
  }

  currentShareRecord = record;
  const matchedContacts = getSendableContactsForRecord(record);
  const targetText = isDemoMode
    ? (record.targets || []).join(", ")
    : matchedContacts.map((c) => c.name).join(", ");

  const titleEl = document.getElementById("s-title");
  const subtitleEl = document.getElementById("s-subtitle");
  const qrSection = document.getElementById("s-qr-section");
  const mobileBtns = document.getElementById("s-mobile-btns");
  const phoneInput = document.getElementById("s-phone-input");
  const emailInput = document.getElementById("s-email-input");
  const msgBox = document.getElementById("s-message-box");
  const chipsEl = document.getElementById("s-contact-chips");
  const kakaoGuide = document.getElementById("s-kakao-guide");

  titleEl.textContent = `${targetText}에게 마음 보내기`;
  msgBox.value = buildShareMessage(record);
  document.getElementById("s-status").textContent = "";
  chipsEl.innerHTML = "";
  kakaoGuide.style.display = "none";

  if (!IS_MOBILE) {
    qrSection.style.display = "block";
    mobileBtns.style.display = "none";
    subtitleEl.textContent = isDemoMode
      ? "번호를 입력해 QR로 문자를 보내거나, 이메일·카드로 전달할 수 있습니다."
      : "기도문에 언급된 분의 등록 연락처로만 문자 QR · 이메일을 보낼 수 있습니다.";
  } else {
    qrSection.style.display = "none";
    mobileBtns.style.display = "flex";
    subtitleEl.textContent = isDemoMode
      ? "번호나 이메일을 입력해 카톡·문자·이메일로 보낼 수 있습니다."
      : "기도문에 언급된 분의 등록 연락처로만 문자·이메일을 보낼 수 있습니다.";
  }

  if (isDemoMode) {
    applyContactToShareModal(null);
    phoneInput.value = "";
    emailInput.value = "";
    shareOverlay.scrollTop = 0;
    shareOverlay.style.display = "block";
    if (!IS_MOBILE) {
      renderSmsQRCode(phoneInput.value, msgBox.value);
    }
    return;
  }

  let selectedId = matchedContacts[0] ? matchedContacts[0].id : null;
  applyContactToShareModal(matchedContacts[0] || null);

  function renderChips() {
    chipsEl.innerHTML = "";
    matchedContacts.forEach((c) => {
      const isSelected = c.id === selectedId;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = c.name;
      chip.style.cssText = isSelected
        ? "padding: 5px 11px; font-size: 12px; font-weight: bold; border-radius: 12px; cursor: pointer; background: #7c5338; color: #fffaf5; border: 1px solid #7c5338;"
        : "padding: 5px 11px; font-size: 12px; font-weight: bold; border-radius: 12px; cursor: pointer; background: #efe3d6; color: #5c3d28; border: 1px solid #decbb8;";
      chip.addEventListener("click", () => {
        selectedId = c.id;
        applyContactToShareModal(c);
        renderChips();
      });
      chipsEl.appendChild(chip);
    });
  }

  if (matchedContacts.length > 0) renderChips();
  shareOverlay.scrollTop = 0;
  shareOverlay.style.display = "block";
}

function drawUI() {
  let barHeight = 68;
  fill(42, 28, 19, 185);
  noStroke();
  rect(0, 0, width, barHeight);

  if (
    appStep === "pose" &&
    isModelReady &&
    !isRecognized &&
    holdElapsedMs > 0
  ) {
    let progressW = map(holdElapsedMs, 0, TARGET_HOLD_MS, 0, width);
    fill(218, 166, 98);
    rect(0, barHeight - 5, progressW, 5);
  }

  fill(250, 243, 235);
  textFont(P5_FONT_FAMILY);
  textAlign(CENTER, CENTER);
  textSize(width < 500 ? 14 : 18);

  if (!IS_SECURE_CONTEXT) {
    text(
      "보안 연결(HTTPS)이 아니어서 카메라가 차단되었습니다.",
      width / 2,
      barHeight / 2,
    );
  } else if (!video || !video.elt || video.elt.videoWidth === 0) {
    text(
      "카메라를 켜는 중입니다... 권한 팝업에서 허용을 눌러주세요.",
      width / 2,
      barHeight / 2,
    );
  } else if (!isModelReady) {
    text("AI 모션 모델을 불러오는 중입니다...", width / 2, barHeight / 2);
  } else if (appStep === "recording") {
    if (frameCount % 50 < 25) {
      fill(232, 184, 118);
      circle(width / 2 - 135, barHeight / 2, 11);
    }
    fill(250, 243, 235);
    text(
      "기도를 듣고 있습니다... 마치면 종료를 눌러주세요.",
      width / 2 + 8,
      barHeight / 2,
    );

    let liveText = (finalTranscript + interimTranscript).trim();
    if (liveText || speechErrorMsg) {
      let boxW = min(width - 40, 560);
      let boxH = 82;
      let boxX = (width - boxW) / 2;
      let boxY = height - 236;

      fill(42, 28, 19, 195);
      stroke(214, 174, 120, 125);
      strokeWeight(1);
      rect(boxX, boxY, boxW, boxH, 14);
      noStroke();

      fill(250, 242, 232);
      textFont(P5_FONT_FAMILY);
      textSize(14);
      textAlign(LEFT, TOP);
      let displayStr =
        speechErrorMsg ||
        (liveText.length > 90 ? "..." + liveText.slice(-88) : liveText);
      text(displayStr, boxX + 16, boxY + 14, boxW - 32, boxH - 24);
    }
  } else if (appStep === "analyzing") {
    text(
      "기도 내용을 정리하고 있습니다... 잠시만 기다려 주세요.",
      width / 2,
      barHeight / 2,
    );
  } else if (appStep === "pose") {
    if (millis() - poseEnteredAt < POSE_WARMUP_MS) {
      text("카메라 앞에 편안히 자리 잡아 주세요...", width / 2, barHeight / 2);
    } else if (detectReason) {
      const remainSec = Math.max(
        0.1,
        (TARGET_HOLD_MS - holdElapsedMs) / 1000,
      ).toFixed(1);
      text(
        `${detectReason} 중 · ${remainSec}초 더 유지하면 자동 녹음됩니다`,
        width / 2,
        barHeight / 2,
      );
    } else {
      text(
        "두 손을 모으거나 살짝 고개를 숙이고 3초 유지하면 녹음이 시작됩니다.",
        width / 2,
        barHeight / 2,
      );
    }
  }
}

function getMobileWarningMessage() {
  if (!IS_SECURE_CONTEXT) {
    return "⚠️ 현재 HTTPS 보안 연결이 아닙니다. 모바일에서는 HTTPS 주소로 접속해야 카메라·음성이 작동합니다.";
  }
  if (IS_IN_APP_BROWSER) {
    return "⚠️ 앱 내 브라우저에서는 카메라·음성이 차단될 수 있습니다. 외부 브라우저(Chrome/Safari)로 열어주세요.";
  }
  if (IS_IOS_CHROME) {
    return "⚠️ 아이폰 Chrome에서는 웹 음성 인식이 제한됩니다. Safari 브라우저에서 열어주세요.";
  }
  return "";
}

function createHomeOverlay() {
  homeOverlay = document.createElement("div");
  homeOverlay.className = "prayer-scroll-overlay";
  Object.assign(homeOverlay.style, {
    position: "fixed",
    inset: "0",
    background:
      "radial-gradient(circle at 50% 10%, #dfd0bc 0%, #c8b094 55%, #ae9070 100%)",
    color: "#2a1a10",
    display: "none",
    flexDirection: "column",
    alignItems: "center",
    padding: "24px 20px 44px",
    boxSizing: "border-box",
    zIndex: "100",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
    overflowY: "auto",
  });

  const warnMsg = getMobileWarningMessage();
  const warnHtml = warnMsg
    ? `<div style="background: #f5e6cf; color: #6b441e; border: 1px solid #c9a77a; border-radius: 12px; padding: 10px 12px; font-size: 12px; font-weight: 500; line-height: 1.45; text-align: left; margin-bottom: 14px;">${warnMsg}</div>`
    : "";

  homeOverlay.innerHTML = `
    <div style="width: 100%; max-width: 400px; text-align: center; margin: auto 0;">
      ${warnHtml}

      <div id="h-demo-badge" style="display: none; margin-bottom: 10px;">
        <span style="display: inline-block; font-size: 12px; font-weight: bold; color: #4a2e1b; background: #f3e6d6; border: 1px solid #c9ad8e; padding: 5px 12px; border-radius: 14px;">
          ✨ 체험 모드 · 하트와 별명은 선반 보관 · 연락처는 즉시 초기화
        </span>
      </div>

      <div style="display: flex; justify-content: center; margin-bottom: 6px; opacity: 0.95;">
        ${getAngelSilhouettesSVG()}
      </div>

      <div class="sanctuary-emblem-wrap">
        ${getAngelWingSVG("left")}
        <div class="sanctuary-cross-orb">
          ${getProtestantCrossSVG(96, "#4f2e19")}
        </div>
        ${getAngelWingSVG("right")}
      </div>

      <h1 style="margin: 0 0 8px; font-size: 27px; font-weight: 800; color: #2a1a10;">
        디지털 기도 천사
      </h1>

      <div class="sanctuary-divider">✚</div>

      <p style="margin: 0 0 18px; font-size: 13px; font-weight: 500; color: #442d1d; line-height: 1.65; word-break: keep-all;">
        "그러므로 너희 죄를 서로 고백하며 병이 낫기를 위하여 서로 기도하라 의인의 간구는 역사하는 힘이 큼이니라"
        <span style="display: block; margin-top: 5px; font-size: 11.5px; font-weight: bold; color: #633e22;">
          — 야고보서 5장 16절
        </span>
      </p>

      <div id="h-demo-name-wrap" style="display: none; background: #fdf8f0; border: 1px solid #cbb194; border-radius: 14px; padding: 12px 14px; margin-bottom: 14px; text-align: left;">
        <label style="display: block; font-size: 12px; font-weight: bold; color: #5c3d28; margin-bottom: 6px;">체험 별명 (선반 하트 아래에 표시 · 비워두면 '체험자')</label>
        <input id="h-demo-name-input" type="text" autocomplete="off" placeholder="예: 지민, 토끼, 홍길동"
          style="width: 100%; box-sizing: border-box; padding: 9px 11px; border: 1px solid #d4bea5; border-radius: 10px; font-size: 14px; font-weight: 500; background: #faf5ef; color: #3b281c;">
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        <button id="h-start-btn" type="button"
          style="width: 100%; padding: 16px; background: linear-gradient(180deg, #73492e 0%, #56341f 100%); color: #fffaf5; border: 1px solid #966643; border-radius: 16px; font-size: 17px; font-weight: bold; cursor: pointer; box-shadow: 0 6px 18px rgba(56, 33, 18, 0.34);">
          기도하러 가기
        </button>

        <button id="h-archive-btn" type="button"
          style="width: 100%; padding: 15px 18px; background: #fdf8f0; color: #3b2618; border: 1.5px solid #bfa181; border-radius: 16px; font-size: 16px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 12px rgba(56, 33, 18, 0.14);">
          <span style="font-size: 18px;">❤️</span>
          <span>기도 하트 선반</span>
          <span style="font-size: 18px;">❤️</span>
        </button>

        <button id="h-demo-reset-btn" type="button"
          style="display: none; width: 100%; padding: 12px; background: #f3e6d6; color: #4a2e1b; border: 1px solid #cbb194; border-radius: 14px; font-size: 13px; font-weight: bold; cursor: pointer;">
          ✨ 다음 체험자 준비 (별명·연락처 입력칸 비우기)
        </button>

        <div id="h-normal-btns" style="display: flex; gap: 8px; margin-top: 2px;">
          <button id="h-account-btn" type="button"
            style="flex: 1; padding: 12px 8px; background: #f3e6d6; color: #3b2618; border: 1px solid #c5a98a; border-radius: 14px; font-size: 13px; font-weight: bold; cursor: pointer;">
            내 계정 만들기
          </button>
          <button id="h-contacts-btn" type="button"
            style="flex: 1; padding: 12px 8px; background: #f3e6d6; color: #3b2618; border: 1px solid #c5a98a; border-radius: 14px; font-size: 13px; font-weight: bold; cursor: pointer;">
            연락처 관리 (0명)
          </button>
        </div>
      </div>

      <div style="margin-top: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px;">
        <div id="h-model-status" style="font-size: 12px; font-weight: bold; color: #594130;">
          모션 인식 준비 중...
        </div>
        <button id="h-mode-toggle-btn" type="button"
          style="background: transparent; border: none; color: #594130; font-size: 12px; font-weight: 500; text-decoration: underline; cursor: pointer; padding: 4px;">
          체험 모드(사전 설정 생략)로 전환
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(homeOverlay);

  const demoNameInput = document.getElementById("h-demo-name-input");
  demoNameInput.addEventListener("input", () => {
    demoUserName = demoNameInput.value.trim() || "체험자";
    updateHomeStats();
  });

  document
    .getElementById("h-start-btn")
    .addEventListener("click", goToCameraPose);
  document
    .getElementById("h-archive-btn")
    .addEventListener("click", goToArchive);
  document
    .getElementById("h-demo-reset-btn")
    .addEventListener("click", prepareNextTester);
  document
    .getElementById("h-account-btn")
    .addEventListener("click", () => goToAccountSetup(false));
  document
    .getElementById("h-contacts-btn")
    .addEventListener("click", () => goToContactsSetup(false));
  document
    .getElementById("h-mode-toggle-btn")
    .addEventListener("click", toggleAppMode);
}

function updateHomeStats() {
  const demoBadge = document.getElementById("h-demo-badge");
  const demoNameWrap = document.getElementById("h-demo-name-wrap");
  const demoResetBtn = document.getElementById("h-demo-reset-btn");
  const normalBtns = document.getElementById("h-normal-btns");
  const modeToggleBtn = document.getElementById("h-mode-toggle-btn");
  const accountBtn = document.getElementById("h-account-btn");
  const contactsBtn = document.getElementById("h-contacts-btn");

  if (isDemoMode) {
    if (demoBadge) demoBadge.style.display = "block";
    if (demoNameWrap) demoNameWrap.style.display = "block";
    if (demoResetBtn) demoResetBtn.style.display = "block";
    if (normalBtns) normalBtns.style.display = "none";
    if (modeToggleBtn) {
      modeToggleBtn.textContent = "정식 모드(계정·연락처 설정)로 전환";
    }
  } else {
    if (demoBadge) demoBadge.style.display = "none";
    if (demoNameWrap) demoNameWrap.style.display = "none";
    if (demoResetBtn) demoResetBtn.style.display = "none";
    if (normalBtns) normalBtns.style.display = "flex";
    if (modeToggleBtn) {
      modeToggleBtn.textContent = "체험 모드(사전 설정 생략)로 전환";
    }
    if (accountBtn) {
      accountBtn.textContent =
        userAccount && userAccount.name ? "내 계정 수정" : "내 계정 만들기";
    }
  }

  if (contactsBtn) {
    contactsBtn.textContent = `연락처 관리 (${savedContacts.length}명)`;
  }
}

function updateHomeModelStatus() {
  const statusEl = document.getElementById("h-model-status");
  if (!statusEl) return;
  if (!IS_SECURE_CONTEXT) {
    statusEl.style.color = "#7d2f18";
    statusEl.textContent = "HTTPS 주소로 접속해야 카메라·음성이 열립니다";
  } else if (isModelReady) {
    statusEl.style.color = "#462c1a";
    statusEl.textContent = "✓ 카메라 모션 인식 준비 완료";
  } else {
    statusEl.style.color = "#594130";
    statusEl.textContent = "모션 인식 모델을 준비하고 있습니다...";
  }
}

function createArchiveOverlay() {
  archiveOverlay = document.createElement("div");
  archiveOverlay.className = "prayer-scroll-overlay";
  Object.assign(archiveOverlay.style, {
    position: "fixed",
    inset: "0",
    background:
      "radial-gradient(circle at 50% 0%, #e6d8c6 0%, #d4be9f 70%, #c1a382 100%)",
    color: "#2b1a10",
    display: "none",
    flexDirection: "column",
    alignItems: "center",
    overflowY: "auto",
    padding: "20px 20px 56px",
    boxSizing: "border-box",
    zIndex: "110",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
  });

  archiveOverlay.innerHTML = `
    <div style="width: 100%; max-width: 1080px;">
      <div style="display: flex; justify-content: flex-start; align-items: center; margin-bottom: 8px;">
        <button id="a-back-btn" type="button"
          style="padding: 8px 14px; background: #fffdf9; color: #4a3222; border: 1px solid #c9b095; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
          ← 홈으로
        </button>
      </div>

      <div style="text-align: center; max-width: 540px; margin: 0 auto 24px;">
        <div style="display: flex; justify-content: center; margin-bottom: 4px;">
          ${getHandsHoldingHeartSVG()}
        </div>

        <h2 style="margin: 0 0 10px; font-size: 24px; font-weight: 800; color: #2b1a10;">
          기도 하트 선반
        </h2>

        <div id="a-total-badge" style="display: inline-block; font-size: 14px; font-weight: bold; color: #5c3920; background: #f6ede1; padding: 6px 14px; border-radius: 14px; border: 1px solid #cbb194; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(56,33,18,0.08);">
          ❤️ 0개 보관 중
        </div>

        <p id="a-desc" style="margin: 0; font-size: 13px; font-weight: 500; color: #442d1d; line-height: 1.65; word-break: keep-all;">
          "욥이 그의 친구들을 위하여 기도할 때 여호와께서 욥의 곤경을 돌이키시고 여호와께서 욥에게 이전 모든 소유보다 갑절이나 주신지라"
          <span style="display: block; margin-top: 5px; font-size: 11.5px; font-weight: bold; color: #633e22;">
            — 욥기 42장 10절
          </span>
        </p>
      </div>

      <div id="a-list" class="shelf-wall"></div>

      <div id="a-clear-all-wrap" style="display: none; text-align: center; margin-top: 24px;">
        <button id="a-clear-all-btn" type="button"
          style="background: transparent; border: none; color: #594130; font-size: 12px; font-weight: 500; text-decoration: underline; cursor: pointer; padding: 6px;">
          선반 전체 비우기 (전시 종료 후)
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(archiveOverlay);

  document.getElementById("a-back-btn").addEventListener("click", goToHome);
  document
    .getElementById("a-clear-all-btn")
    .addEventListener("click", clearAllDemoArchive);
}

function renderArchiveList() {
  const listEl = document.getElementById("a-list");
  const totalEl = document.getElementById("a-total-badge");
  const clearAllWrap = document.getElementById("a-clear-all-wrap");
  if (!listEl || !totalEl) return;

  const cols = getArchiveColumns();
  lastRenderedArchiveCols = cols;
  listEl.style.setProperty("--shelf-cols", String(cols));

  totalEl.textContent = `❤️ ${archivedPrayers.length}개 보관 중`;

  if (clearAllWrap) {
    clearAllWrap.style.display =
      isDemoMode && archivedPrayers.length > 0 ? "block" : "none";
  }

  listEl.innerHTML = "";

  if (archivedPrayers.length === 0) {
    const emptyShelf = document.createElement("div");
    emptyShelf.className = "shelf-unit";
    emptyShelf.innerHTML = `
      <div style="min-height: 146px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 4px; position: relative; z-index: 2;">
        <div style="width: 76px; height: 76px; border-radius: 50%; border: 2px dashed #9a7754; display: flex; align-items: center; justify-content: center; font-size: 32px; opacity: 0.82; margin-bottom: 10px;">🤍</div>
        <div style="font-size: 15px; font-weight: bold; color: #4a2e1b;">선반이 아직 비어 있어요</div>
        <div class="shelf-contact-shadow"></div>
      </div>
      <div style="text-align: center; margin-top: 8px;">
        <span style="font-size: 13px; color: #4a2e1b; font-weight: bold;">첫 기도를 남기면 빨간 하트가 여기에 놓입니다</span>
      </div>
    `;

    const btnWrap = document.createElement("div");
    btnWrap.style.cssText = "text-align: center; margin-top: 22px;";

    const goPrayBtn = document.createElement("button");
    goPrayBtn.type = "button";
    goPrayBtn.textContent = "첫 기도 하러 가기";
    goPrayBtn.style.cssText =
      "padding: 13px 24px; background: #6b4227; color: #fffaf5; border: none; border-radius: 14px; font-size: 15px; font-weight: bold; cursor: pointer; box-shadow: 0 5px 14px rgba(56,33,18,0.28);";
    goPrayBtn.addEventListener("click", goToCameraPose);

    btnWrap.appendChild(goPrayBtn);
    listEl.appendChild(emptyShelf);
    listEl.appendChild(btnWrap);
    return;
  }

  for (let i = 0; i < archivedPrayers.length; i += cols) {
    const rowItems = archivedPrayers.slice(i, i + cols);

    const shelfUnit = document.createElement("div");
    shelfUnit.className = "shelf-unit";

    const itemsRow = document.createElement("div");
    itemsRow.className = "shelf-items-row";

    const timeRow = document.createElement("div");
    timeRow.className = "shelf-time-row";

    for (let slotIdx = 0; slotIdx < cols; slotIdx++) {
      const item = rowItems[slotIdx];

      if (!item) {
        itemsRow.appendChild(document.createElement("div"));
        timeRow.appendChild(document.createElement("div"));
        continue;
      }

      const ownerName = getRecordAuthorName(item);

      const heartBtn = document.createElement("button");
      heartBtn.type = "button";
      heartBtn.className = "shelf-heart-slot";
      heartBtn.setAttribute(
        "aria-label",
        `${ownerName}님의 ${item.recordedAtLabel} 기도 보기`,
      );

      const orb = document.createElement("div");
      orb.className = "shelf-heart-orb";
      orb.textContent = item.heart || "❤️";

      const ownerPill = document.createElement("div");
      ownerPill.className = "shelf-heart-owner";
      ownerPill.textContent = ownerName;

      const shadow = document.createElement("div");
      shadow.className = "shelf-contact-shadow";

      heartBtn.appendChild(orb);
      heartBtn.appendChild(ownerPill);
      heartBtn.appendChild(shadow);
      heartBtn.addEventListener("click", () => openArchiveDetail(item.id));
      itemsRow.appendChild(heartBtn);

      const parts = formatShelfLabelParts(item);
      const timeTag = document.createElement("button");
      timeTag.type = "button";
      timeTag.className = "shelf-time-tag";
      timeTag.innerHTML = `<div>${parts.dateLine}</div><div style="color:#7c5338; font-weight:700;">${parts.timeLine}</div>`;
      timeTag.addEventListener("click", () => openArchiveDetail(item.id));
      timeRow.appendChild(timeTag);
    }

    shelfUnit.appendChild(itemsRow);
    shelfUnit.appendChild(timeRow);
    listEl.appendChild(shelfUnit);
  }
}

function createArchiveDetailOverlay() {
  archiveDetailOverlay = document.createElement("div");
  archiveDetailOverlay.className = "prayer-scroll-overlay";
  Object.assign(archiveDetailOverlay.style, {
    position: "fixed",
    inset: "0",
    backgroundColor: "rgba(18, 11, 6, 0.84)",
    display: "none",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    boxSizing: "border-box",
    zIndex: "130",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
    overflowY: "auto",
  });

  archiveDetailOverlay.innerHTML = `
    <div style="width: 100%; max-width: 420px; margin: auto 0; background: linear-gradient(180deg, #4a3020 0%, #342014 100%); color: #fbf3e8; border-radius: 20px; padding: 24px 20px; box-shadow: 0 16px 40px rgba(14, 7, 3, 0.58); text-align: center; max-height: 88vh; overflow-y: auto; border: 1.5px solid #7d593e;">
      <div id="ad-heart" style="font-size: 42px; margin-bottom: 4px; filter: drop-shadow(0 3px 8px rgba(0,0,0,0.35));">❤️</div>
      <div id="ad-time" style="font-size: 12px; font-weight: 500; color: #d8bfa4; margin-bottom: 10px;"></div>
      <div id="ad-header" style="font-size: 18px; font-weight: bold; margin-bottom: 12px; line-height: 1.4; color: #fff6e8;"></div>

      <div id="ad-tags" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-bottom: 16px;"></div>

      <div id="ad-summary" style="background: linear-gradient(180deg, #fff9de 0%, #fcebba 100%); border: 1.5px solid #d9b462; border-radius: 14px; padding: 18px 16px; font-size: 15.5px; font-weight: 500; line-height: 1.65; text-align: left; margin-bottom: 14px; color: #2b1a0e; box-shadow: inset 0 1px 6px rgba(255, 252, 235, 0.85), 0 4px 12px rgba(18, 9, 3, 0.25);"></div>

      <details style="text-align: left; font-size: 12px; color: #dec7ad; margin-bottom: 16px;">
        <summary style="cursor: pointer; font-weight: bold;">녹음된 원문 보기</summary>
        <p id="ad-raw" style="margin: 8px 0 0; font-weight: 500; line-height: 1.5; background: #2b1a10; padding: 10px; border-radius: 8px; color: #ead8c3; border: 1px solid #63442f;"></p>
      </details>

      <div style="display: flex; flex-direction: column; gap: 8px;">
        <button id="ad-share-btn" type="button"
          style="width: 100%; padding: 13px; background: linear-gradient(180deg, #b87e44 0%, #96612f 100%); color: #fffaf2; border: 1px solid #d49e62; border-radius: 12px; font-size: 15px; font-weight: bold; cursor: pointer; box-shadow: 0 4px 12px rgba(18, 9, 3, 0.28);">
          📱 문자 QR · 이메일 · 카드 저장
        </button>

        <div style="display: flex; gap: 8px;">
          <button id="ad-delete-btn" type="button"
            style="padding: 13px 16px; background: #573927; color: #f0cbb5; border: 1px solid #7d5740; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
            삭제
          </button>
          <button id="ad-close-btn" type="button"
            style="flex: 1; padding: 13px; background: #23150d; color: #f7ebdc; border: 1px solid #5e402c; border-radius: 12px; font-size: 15px; font-weight: bold; cursor: pointer;">
            선반으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(archiveDetailOverlay);

  document.getElementById("ad-share-btn").addEventListener("click", () => {
    const item = archivedPrayers.find((p) => p.id === currentDetailId);
    if (item) openShareModal(item);
  });

  document.getElementById("ad-close-btn").addEventListener("click", () => {
    archiveDetailOverlay.style.display = "none";
    currentDetailId = null;
  });

  archiveDetailOverlay.addEventListener("click", (e) => {
    if (e.target === archiveDetailOverlay) {
      archiveDetailOverlay.style.display = "none";
      currentDetailId = null;
    }
  });

  document.getElementById("ad-delete-btn").addEventListener("click", () => {
    if (!currentDetailId) return;
    if (!confirm("이 기도 하트를 선반에서 내릴까요?")) return;
    archivedPrayers = archivedPrayers.filter((p) => p.id !== currentDetailId);
    persistArchive();
    archiveDetailOverlay.style.display = "none";
    currentDetailId = null;
    renderArchiveList();
  });
}

function openArchiveDetail(recordId) {
  const item = archivedPrayers.find((p) => p.id === recordId);
  if (!item) return;

  currentDetailId = recordId;
  const ownerName = getRecordAuthorName(item);

  document.getElementById("ad-heart").textContent = item.heart || "❤️";
  document.getElementById("ad-time").textContent = item.durationLabel
    ? `${item.recordedAtLabel} · 녹음 ${item.durationLabel}`
    : item.recordedAtLabel;
  document.getElementById("ad-header").textContent = item.header;
  document.getElementById("ad-summary").textContent = item.summary;
  document.getElementById("ad-raw").textContent = item.rawText || "(내용 없음)";
  const shareBtn = document.getElementById("ad-share-btn");
  if (canSendRecord(item)) {
    shareBtn.style.display = "block";
    shareBtn.textContent = IS_MOBILE
      ? "💌 카톡 · 문자 · 이메일로 보내기"
      : "📱 문자 QR · 이메일 · 카드 저장";
  } else {
    shareBtn.style.display = "none";
  }

  const tagsEl = document.getElementById("ad-tags");
  tagsEl.innerHTML = "";
  const badges = [`기도한 사람: ${ownerName}`];
  if (item.isSelfPrayer) {
    badges.push("대상: 미래의 나");
  } else {
    (item.targets || []).forEach((t) => badges.push(`대상: ${t}`));
  }
  (item.themes || []).slice(0, 2).forEach((th) => badges.push(`#${th}`));

  badges.forEach((label, idx) => {
    const span = document.createElement("span");
    span.textContent = label;
    span.style.cssText =
      idx === 0
        ? "font-size: 12px; font-weight: bold; background: #b57c42; color: #fffaf2; padding: 4px 11px; border-radius: 12px;"
        : "font-size: 12px; font-weight: bold; background: #5b3d29; color: #f4e4cf; border: 1px solid #845e43; padding: 4px 11px; border-radius: 12px;";
    tagsEl.appendChild(span);
  });

  archiveDetailOverlay.scrollTop = 0;
  archiveDetailOverlay.style.display = "block";
}

function createResultOverlay() {
  resultOverlay = document.createElement("div");
  resultOverlay.className = "prayer-scroll-overlay";
  Object.assign(resultOverlay.style, {
    position: "fixed",
    inset: "0",
    backgroundColor: "rgba(18, 11, 6, 0.84)",
    display: "none",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    boxSizing: "border-box",
    zIndex: "120",
    fontFamily: APP_FONT_FAMILY,
    fontWeight: "500",
    overflowY: "auto",
  });

  resultOverlay.innerHTML = `
    <div style="width: 100%; max-width: 420px; margin: auto 0; background: linear-gradient(180deg, #4a3020 0%, #342014 100%); color: #fbf3e8; border-radius: 20px; padding: 24px 20px; box-shadow: 0 16px 40px rgba(14, 7, 3, 0.58); text-align: center; max-height: 90vh; overflow-y: auto; border: 1.5px solid #7d593e;">
      <div style="font-size: 42px; margin-bottom: 4px; filter: drop-shadow(0 3px 8px rgba(0,0,0,0.35));">❤️</div>
      <div id="r-archive-badge" style="display: inline-block; font-size: 12px; font-weight: bold; color: #f4e4cf; background: #5b3d29; border: 1px solid #845e43; padding: 4px 11px; border-radius: 12px; margin-bottom: 10px;">
        ✓ 하트 선반에 보관되었습니다
      </div>
      <div id="r-header" style="font-size: 18px; font-weight: bold; margin-bottom: 12px; line-height: 1.4; color: #fff6e8;"></div>

      <div id="r-tags" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-bottom: 16px;"></div>

      <div style="text-align: left; margin-bottom: 12px;">
        <textarea id="r-summary-edit" rows="4"
          style="width: 100%; box-sizing: border-box; background: linear-gradient(180deg, #fff9de 0%, #fcebba 100%); border: 1.5px solid #d9b462; border-radius: 14px; padding: 16px; font-size: 15.5px; font-weight: 500; line-height: 1.65; color: #2b1a0e; resize: vertical; font-family: inherit; box-shadow: inset 0 1px 6px rgba(255, 252, 235, 0.85), 0 4px 12px rgba(18, 9, 3, 0.25);"></textarea>
        <div id="r-edit-hint" style="font-size: 11px; font-weight: 500; color: #d8bfa4; margin-top: 5px; text-align: right;">
          오타가 있으면 위 요약문을 직접 눌러 수정할 수 있습니다 (자동 저장)
        </div>
      </div>

      <details style="text-align: left; font-size: 12px; color: #dec7ad; margin-bottom: 16px;">
        <summary style="cursor: pointer; font-weight: bold;">녹음된 원문 보기</summary>
        <p id="r-raw" style="margin: 8px 0 0; font-weight: 500; line-height: 1.5; background: #2b1a10; padding: 10px; border-radius: 8px; color: #ead8c3; border: 1px solid #63442f;"></p>
      </details>

      <div id="r-send-prompt" style="background: #3d2618; border: 1px solid #6f4d35; border-radius: 14px; padding: 14px; margin-bottom: 14px;">
        <div id="r-send-question" style="font-size: 14px; font-weight: bold; color: #f7e6cf; margin-bottom: 10px;">
          이 기도의 마음을 보낼까요?
        </div>
        <button id="r-send-yes-btn" type="button"
          style="width: 100%; padding: 13px; background: linear-gradient(180deg, #b87e44 0%, #96612f 100%); color: #fffaf2; border: 1px solid #d49e62; border-radius: 12px; font-size: 15px; font-weight: bold; cursor: pointer; box-shadow: 0 4px 12px rgba(18, 9, 3, 0.28);">
          예, 마음 보내기
        </button>
      </div>

      <div style="display: flex; flex-direction: column; gap: 8px;">
        <button id="r-archive-btn" type="button"
          style="width: 100%; padding: 13px; background: #23150d; color: #f7ebdc; border: 1px solid #5e402c; border-radius: 12px; font-size: 15px; font-weight: bold; cursor: pointer;">
          기도 하트 선반에서 보기
        </button>
        <div style="display: flex; gap: 8px;">
          <button id="r-home-btn" type="button"
            style="flex: 1; padding: 13px; background: #573927; color: #f4e4cf; border: 1px solid #7d5740; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
            홈으로
          </button>
          <button id="r-retry-btn" type="button"
            style="flex: 1; padding: 13px; background: #69452f; color: #fff6e8; border: 1px solid #966849; border-radius: 12px; font-size: 14px; font-weight: bold; cursor: pointer;">
            다시 기도하기
          </button>
        </div>
        <button id="r-demo-reset-btn" type="button"
          style="display: none; width: 100%; padding: 11px; background: transparent; color: #e6cba8; border: 1px dashed #8a6449; border-radius: 12px; font-size: 13px; font-weight: bold; cursor: pointer;">
          ✨ 체험 마치기 · 다음 체험자 준비 (하트는 선반에 유지)
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(resultOverlay);

  const summaryEditEl = document.getElementById("r-summary-edit");
  summaryEditEl.addEventListener("input", () => {
    if (currentResultRecord) {
      currentResultRecord.summary = summaryEditEl.value;
      updateArchivedSummary(currentResultRecord.id, summaryEditEl.value);
    }
  });

  document.getElementById("r-send-yes-btn").addEventListener("click", () => {
    if (currentResultRecord) {
      currentResultRecord.summary = summaryEditEl.value.trim();
      updateArchivedSummary(
        currentResultRecord.id,
        currentResultRecord.summary,
      );
      openShareModal(currentResultRecord);
    }
  });

  document
    .getElementById("r-archive-btn")
    .addEventListener("click", goToArchive);
  document.getElementById("r-home-btn").addEventListener("click", goToHome);
  document
    .getElementById("r-retry-btn")
    .addEventListener("click", goToCameraPose);
  document
    .getElementById("r-demo-reset-btn")
    .addEventListener("click", prepareNextTester);
}

function showResultCard(analysis, savedRecord) {
  appStep = "result";
  currentResultRecord = savedRecord;

  const archiveBadge = document.getElementById("r-archive-badge");
  const sendPrompt = document.getElementById("r-send-prompt");
  const sendQuestion = document.getElementById("r-send-question");
  const sendYesBtn = document.getElementById("r-send-yes-btn");
  const summaryEdit = document.getElementById("r-summary-edit");
  const editHint = document.getElementById("r-edit-hint");
  const demoResetBtn = document.getElementById("r-demo-reset-btn");

  demoResetBtn.style.display = isDemoMode ? "block" : "none";

  if (savedRecord) {
    archiveBadge.style.display = "inline-block";
    archiveBadge.textContent = `✓ ${savedRecord.recordedAtLabel} 선반에 보관 완료`;
    summaryEdit.readOnly = false;
    editHint.style.display = "block";

    if (canSendRecord(savedRecord)) {
      const targetNames = isDemoMode
        ? analysis.targets.join(", ")
        : getSendableContactsForRecord(savedRecord)
            .map((c) => c.name)
            .join(", ");
      sendPrompt.style.display = "block";
      sendQuestion.textContent = `${targetNames}에게 이 기도 마음을 보낼까요?`;
      sendYesBtn.textContent = IS_MOBILE
        ? "예, 카톡 · 문자 · 이메일로 보내기"
        : "예, 문자 QR · 이메일 · 카드 저장";
    } else {
      sendPrompt.style.display = "none";
    }
  } else {
    archiveBadge.style.display = "none";
    sendPrompt.style.display = "none";
    summaryEdit.readOnly = true;
    editHint.style.display = "none";
  }

  document.getElementById("r-header").textContent = analysis.header;
  summaryEdit.value = analysis.summary;
  document.getElementById("r-raw").textContent =
    analysis.rawText || "(내용 없음)";

  const tagsEl = document.getElementById("r-tags");
  tagsEl.innerHTML = "";

  const badgeList = [];
  if (!analysis.isEmpty) {
    badgeList.push(`기도한 사람: ${getUserName()}`);
    if (analysis.isSelfPrayer) {
      badgeList.push("대상: 미래의 나");
    } else {
      analysis.targets.forEach((t) => badgeList.push(`대상: ${t}`));
    }
    analysis.themes.slice(0, 2).forEach((th) => badgeList.push(`#${th}`));
  }

  badgeList.forEach((label, idx) => {
    const span = document.createElement("span");
    span.textContent = label;
    span.style.cssText =
      idx === 0
        ? "font-size: 12px; font-weight: bold; background: #b57c42; color: #fffaf2; padding: 4px 11px; border-radius: 12px;"
        : "font-size: 12px; font-weight: bold; background: #5b3d29; color: #f4e4cf; border: 1px solid #845e43; padding: 4px 11px; border-radius: 12px;";
    tagsEl.appendChild(span);
  });

  resultOverlay.scrollTop = 0;
  resultOverlay.style.display = "block";
}
