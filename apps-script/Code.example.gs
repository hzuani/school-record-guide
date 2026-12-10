// 1·2학년 학년말 생기부 입력 안내 웹앱 · made by hzuani (github.com/hzuani)
const DATA_FOLDER_ID = 'YOUR_PRIVATE_GOOGLE_DRIVE_FOLDER_ID';
const TEACHER_PASSWORD = 'CHANGE_ME_TEACHER_PASSWORD';
const ADMIN_PASSWORD = 'CHANGE_ME_ADMIN_PASSWORD';
const ALLOWED_DOMAIN = 'example.hs.kr';
const MAX_PW_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 600; // 5회 실패 시 10분 잠금
// 혹시 예외로 허용할 교직원 이메일이 있으면 여기에 소문자로 추가하세요.
// (드라이브 폴더에 '추가허용계정.txt'를 만들어 한 줄에 하나씩 적어도 재배포 없이 바로 적용됩니다.)
const EXTRA_ALLOWED_EMAILS = [];

function escapeHtml_(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getExtraAllowedSet_() {
  const set = {};
  for (let i = 0; i < EXTRA_ALLOWED_EMAILS.length; i++) {
    const e = String(EXTRA_ALLOWED_EMAILS[i] || '').trim().toLowerCase();
    if (e) set[e] = true;
  }
  try {
    const f = findFileInRoot_('추가허용계정.txt');
    if (f) {
      const lines = f.getBlob().getDataAsString('UTF-8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim().toLowerCase();
        if (line && line.indexOf('#') !== 0) set[line] = true;
      }
    }
  } catch (e) {}
  return set;
}

function isStudentEmail_(email) {
  const parts = String(email || '').trim().toLowerCase().split('@');
  if (parts.length !== 2) return true;
  const local = parts[0];
  // 1) 아이디가 숫자로 시작하는 경우 (예: 10701, 20315, 202610701 등 학번 형태)
  if (/^\d/.test(local)) return true;
  // 2) 학생 접두사 + 숫자 4자리 이상인 경우 (예: mh202610101, s2610101, st2026...)
  if (/^(mh|s|st|stu)[_-]?\d{4,}$/i.test(local)) return true;
  return false;
}

function checkTeacherAccess_() {
  const email = (Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) {
    return {
      allowed: false,
      email: '',
      reason: '로그인된 학교 계정을 확인하지 못했어요. 크롬에 여러 구글 계정이 함께 로그인되어 있다면 시크릿 창이나 학교 계정 프로필에서 다시 열어 주세요.'
    };
  }
  const suffix = '@' + ALLOWED_DOMAIN;
  if (email.slice(-suffix.length) !== suffix) {
    return {
      allowed: false,
      email: email,
      reason: '소속 학교 교직원 계정(@' + ALLOWED_DOMAIN + ')으로 로그인해야 열 수 있어요.'
    };
  }
  if (!isStudentEmail_(email)) {
    return { allowed: true, email: email };
  }
  // 학생 형태로 보일 때만 예외 허용 목록 확인 (일반 선생님 접속 속도 유지)
  const extra = getExtraAllowedSet_();
  if (extra[email]) {
    return { allowed: true, email: email };
  }
  return {
    allowed: false,
    email: email,
    reason: '학생 계정(학번 형태)으로는 접근할 수 없어요. 교직원인데도 이 화면이 보이면 생기부 담당 선생님께 계정 주소를 알려 주세요.'
  };
}

function assertTeacherAccess_() {
  const res = checkTeacherAccess_();
  if (!res.allowed) {
    throw new Error('교직원 전용 페이지입니다. ' + res.reason);
  }
  return res.email;
}

function buildBlockedHtml_(info) {
  const emailLine = info.email
    ? '<p class="acct">현재 계정: <strong>' + escapeHtml_(info.email) + '</strong></p>'
    : '';
  const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>접근 제한 · 1·2학년 생활기록부 입력 안내</title>'
    + '<style>'
    + 'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f6f5f0;color:#1b2430;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;padding:24px;box-sizing:border-box;word-break:keep-all;}'
    + '.card{max-width:460px;width:100%;background:#fff;border:1px solid #e2dfd6;border-radius:16px;padding:32px 28px;box-shadow:0 12px 32px rgba(29,59,99,.08);text-align:center;}'
    + '.badge{display:inline-block;padding:5px 12px;border-radius:999px;background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:700;margin-bottom:14px;}'
    + 'h1{margin:0 0 12px;font-size:21px;color:#1d3b63;}'
    + 'p{margin:0 0 12px;font-size:14.5px;line-height:1.65;color:#475569;}'
    + '.acct{margin-top:16px;padding:10px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:13.5px;color:#334155;}'
    + '.credit{position:fixed;right:14px;bottom:10px;font-size:11px;color:#94a3b8;font-weight:600;letter-spacing:.02em;}'
    + '.credit span{color:#1d3b63;}'
    + '</style></head><body>'
    + '<div class="card">'
    + '<div class="badge">접근 제한</div>'
    + '<h1>교직원 전용 페이지입니다</h1>'
    + '<p>' + escapeHtml_(info.reason) + '</p>'
    + emailLine
    + '</div>'
    + '<div class="credit">hzuani<span>.</span></div>'
    + '</body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('접근 제한 · 1·2학년 생활기록부 입력 안내')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function doGet() {
  const access = checkTeacherAccess_();
  if (!access.allowed) {
    return buildBlockedHtml_(access);
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('2026학년도 1·2학년 학년말 생기부 입력 안내')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function verifyPassword_(pw, email) {
  const cacheKey = 'pw_fail_' + String(email || 'anon').toLowerCase();
  let cache = null;
  let fails = 0;
  try {
    cache = CacheService.getScriptCache();
    fails = Number(cache.get(cacheKey) || '0');
  } catch (e) {}

  if (fails >= MAX_PW_ATTEMPTS) {
    throw new Error('비밀번호를 ' + MAX_PW_ATTEMPTS + '회 이상 틀려 10분간 잠겼어요. 잠시 후 다시 시도해 주세요.');
  }

  const s = String(pw || '');
  if (s === ADMIN_PASSWORD || s === TEACHER_PASSWORD) {
    if (cache && fails > 0) {
      try { cache.remove(cacheKey); } catch (e) {}
    }
    return s === ADMIN_PASSWORD ? 'admin' : 'teacher';
  }

  const nextFails = fails + 1;
  if (cache) {
    try { cache.put(cacheKey, String(nextFails), LOCKOUT_SECONDS); } catch (e) {}
  }
  const left = MAX_PW_ATTEMPTS - nextFails;
  if (left <= 0) {
    throw new Error('비밀번호를 ' + MAX_PW_ATTEMPTS + '회 틀려 10분간 잠겼어요. 잠시 후 다시 시도해 주세요.');
  }
  throw new Error('비밀번호가 맞지 않아요. 다시 확인해 주세요. (남은 기회 ' + left + '회)');
}

function findFileInRoot_(name) {
  const folder = DriveApp.getFolderById(DATA_FOLDER_ID);
  const it = folder.getFilesByName(name);
  return it.hasNext() ? it.next() : null;
}

function readJsonFile_(name) {
  const f = findFileInRoot_(name);
  if (!f) throw new Error('드라이브에서 ' + name + ' 파일을 찾지 못했어요.');
  return JSON.parse(f.getBlob().getDataAsString('UTF-8'));
}

function writeTextFile_(name, text, mimeType) {
  const folder = DriveApp.getFolderById(DATA_FOLDER_ID);
  const existing = findFileInRoot_(name);
  if (existing) {
    existing.setContent(text);
    return existing.getId();
  }
  const created = folder.createFile(name, text, mimeType || 'application/json');
  return created.getId();
}

function unlockAndGetData(password) {
  const email = assertTeacherAccess_();
  const role = verifyPassword_(password, email);
  const data = readJsonFile_('데이터.json');
  return {
    role: role,
    isAdmin: role === 'admin',
    userEmail: email,
    data: data
  };
}

function getAsset(category, key, password) {
  const email = assertTeacherAccess_();
  verifyPassword_(password, email);
  const data = readJsonFile_('데이터.json');
  const overrides = (data.assetOverrides && data.assetOverrides[category]) || {};
  if (overrides[key] && overrides[key].fileId) {
    const f = DriveApp.getFileById(overrides[key].fileId);
    const blob = f.getBlob();
    return {
      filename: overrides[key].filename || f.getName(),
      mime: overrides[key].mime || blob.getContentType(),
      b64: Utilities.base64Encode(blob.getBytes())
    };
  }
  let bundleName = '';
  if (category === 'guides') bundleName = '기재요령_묶음.json';
  else if (category === 'originals') bundleName = '원본엑셀_묶음.json';
  else if (category === 'confirmations') {
    bundleName = String(key).indexOf('2/') === 0 ? '봉사확인서_2학년.json' : '봉사확인서_1학년.json';
  } else {
    throw new Error('알 수 없는 자료 분류입니다: ' + category);
  }
  const bundle = readJsonFile_(bundleName);
  const item = bundle[key];
  if (!item) throw new Error('요청한 자료를 찾지 못했어요: ' + key);
  return item;
}

function uploadAsset(category, key, filename, mime, b64, password) {
  const email = assertTeacherAccess_();
  if (verifyPassword_(password, email) !== 'admin') throw new Error('관리자 비밀번호가 필요해요.');
  const folder = DriveApp.getFolderById(DATA_FOLDER_ID);
  const safeName = category + '_' + String(key).replace(/[^0-9A-Za-z가-힣._-]/g, '_') + '__' + filename;
  const bytes = Utilities.base64Decode(b64);
  const blob = Utilities.newBlob(bytes, mime || 'application/octet-stream', safeName);
  const existing = findFileInRoot_(safeName);
  if (existing) existing.setTrashed(true);
  const created = folder.createFile(blob);
  return { fileId: created.getId(), filename: filename, mime: mime || 'application/octet-stream' };
}

function saveAppData(dataJson, password) {
  const email = assertTeacherAccess_();
  if (verifyPassword_(password, email) !== 'admin') throw new Error('관리자 비밀번호가 필요해요.');
  JSON.parse(dataJson); // JSON 유효성 검증
  writeTextFile_('데이터.json', dataJson, 'application/json');
  return { ok: true, savedAt: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') };
}
