/**
 * 비전보드 만들기 - 선생님 구글 드라이브에 저장하는 부분 (구글 Apps Script)
 *
 * 설치
 * 1. script.google.com 에서 새 프로젝트를 만든다.
 * 2. Code.gs 내용을 모두 지우고 이 파일 내용을 붙여 넣는다.
 * 3. 아래 CLASS_CODE 에 우리 반만 아는 코드를 정한다. 코드를 넣은 파일은 깃허브에 올리지 않는다.
 * 4. 배포 > 새 배포 > 유형: 웹 앱
 *    실행 사용자: 나 / 액세스 권한이 있는 사용자: 모든 사용자
 * 5. 권한을 승인하고, 나온 웹 앱 주소를 index.html 의 save-url 에 넣는다.
 *
 * 깃허브 없이 쓰려면 3번 뒤에 파일 추가(+) > HTML 로 index 를 만들어 index.html 내용을 붙여 넣는다.
 * 그러면 웹 앱 주소를 그대로 학생에게 나눠 주면 된다.
 *
 * 고친 파일로 바꿀 때: 내용을 새로 붙여 넣고
 * 배포 > 배포 관리 > 연필 > 버전: 새 버전 > 배포. 주소는 그대로다.
 *
 * 학생이 '저장'을 누르면 내 드라이브의 FOLDER_NAME 폴더에 PDF 와 JPG 가 저장된다.
 * 같은 학생이 고쳐서 다시 저장하면 새 파일로 바뀌고, 전에 저장한 파일은 휴지통으로 간다.
 */

/** 드라이브에 만들어질 폴더 이름 */
const FOLDER_NAME = '우리 반 비전보드';

/** 학급 코드. 정해 두면 이 코드를 아는 사람만 저장할 수 있다. 비워 두면 묻지 않는다. */
const CLASS_CODE = '';

/** 파일 하나의 최대 크기 (MB) */
const MAX_MB = 15;

/** 하루에 받을 저장 횟수. 누가 장난으로 계속 보내도 드라이브가 가득 차지 않게 한다. */
const MAX_A_DAY = 1000;

function doGet() {
  let page;
  try {
    page = HtmlService.createHtmlOutputFromFile('index');
  } catch (e) {
    page = HtmlService.createHtmlOutput('<p>비전보드를 저장하는 주소예요. 선생님이 나눠 준 비전보드 주소로 들어가 주세요.</p>');
  }
  return page.setTitle('비전보드 만들기').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** 깃허브에서 연 비전보드가 보내는 요청을 받는다. */
function doPost(e) {
  let out;
  try {
    const data = JSON.parse(e.postData.contents);
    out = data.fn === 'getConfig' ? getConfig() : data.fn === 'saveBoard' ? saveBoard(data) : { ok: false, message: '알 수 없는 요청이에요.' };
  } catch (err) {
    console.error(err);
    out = { ok: false, message: '저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function getConfig() {
  return { needCode: CLASS_CODE !== '' };
}

function saveBoard(data) {
  if (CLASS_CODE !== '' && String(data.code || '') !== CLASS_CODE) {
    return { ok: false, need: 'code', message: '학급 코드가 맞지 않아요. 다시 확인해 주세요.' };
  }
  const name = String(data.name || '').replace(/[\\/:*?"<>|\r\n]/g, ' ').trim().slice(0, 30);
  if (!name) return { ok: false, message: '번호와 이름을 먼저 써 주세요.' };

  const pdf = decode_(data.pdf, [0x25, 0x50, 0x44, 0x46]);
  const jpg = decode_(data.jpg, [0xff, 0xd8, 0xff]);
  if (!pdf || !jpg) return { ok: false, message: '파일이 너무 크거나 올바르지 않아요.' };

  if (!count_()) return { ok: false, message: '오늘 저장할 수 있는 횟수를 넘었어요. 선생님께 말씀드려 주세요.' };

  const phone = data.kind === 'phone';
  const base = name + '_비전보드' + (phone ? '_휴대폰' : '');
  const folder = getFolder_();
  const made = [
    folder.createFile(Utilities.newBlob(pdf, 'application/pdf', base + '.pdf')).getId(),
    folder.createFile(Utilities.newBlob(jpg, 'image/jpeg', base + '.jpg')).getId()
  ];

  /* 보드마다 있는 긴 번호로 전에 저장한 파일을 찾아 휴지통으로 옮긴다. 새 파일을 다 만든 뒤에만 옮긴다. */
  if (/^[a-z0-9]{16}$/.test(String(data.id || ''))) {
    const props = PropertiesService.getScriptProperties();
    const key = 'board_' + data.id + (phone ? '_phone' : '');
    const before = props.getProperty(key);
    props.setProperty(key, made.join(','));
    if (before) before.split(',').forEach(id => trash_(id));
  }
  return { ok: true };
}

/** 오늘 저장한 횟수를 하나 올린다. 정한 횟수를 넘으면 false. */
function count_() {
  const props = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  const [day, n] = String(props.getProperty('COUNT') || '').split(':');
  const now = day === today ? Number(n) + 1 : 1;
  if (now > MAX_A_DAY) return false;
  props.setProperty('COUNT', today + ':' + now);
  return true;
}

/** 전에 저장한 파일 하나를 휴지통으로 옮긴다. 선생님이 이미 지웠으면 그냥 넘어간다. */
function trash_(id) {
  try {
    DriveApp.getFileById(id).setTrashed(true);
  } catch (e) {
    console.log('전 파일을 찾지 못함: ' + id);
  }
}

/** base64 를 풀고, 크기와 파일 앞부분이 맞는지 확인한다. */
function decode_(text, head) {
  if (typeof text !== 'string' || text.length > MAX_MB * 1024 * 1024 * 4 / 3) return null;
  const bytes = Utilities.base64Decode(text);
  return head.every((b, i) => (bytes[i] & 0xff) === b) ? bytes : null;
}

/** 저장 폴더를 찾고, 없으면 만든다. 여러 명이 동시에 저장해도 폴더는 하나만 만든다. */
function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const find = () => {
    const id = props.getProperty('FOLDER_ID');
    if (!id) return null;
    try {
      const f = DriveApp.getFolderById(id);
      return f.isTrashed() ? null : f;
    } catch (e) {
      return null;
    }
  };
  const found = find();
  if (found) return found;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const again = find();
    if (again) return again;
    const made = DriveApp.createFolder(FOLDER_NAME);
    props.setProperty('FOLDER_ID', made.getId());
    return made;
  } finally {
    lock.releaseLock();
  }
}
