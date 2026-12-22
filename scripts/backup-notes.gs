/**
 * 익명 쪽지 백업 (Google Apps Script)
 *
 * 매일 한 번, 10일 동안 새 쪽지가 없거나 그만둔 지 10일이 지난 대화를 내 구글 드라이브에 저장하고
 * 저장된 것을 확인한 뒤에만 앱에서 지운다. 설치 방법은 README의 "쪽지 백업".
 *
 * 스크립트 속성: APP_URL(예: https://nowteenshigh.vercel.app), ADMIN_API_TOKEN
 */
var FOLDER_NAME = "나우틴즈 쪽지 백업";

/** 처음 한 번만 실행한다. 매일 새벽 4시쯤 backupNotes가 돌게 한다. */
function install() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "backupNotes") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("backupNotes").timeBased().everyDays(1).atHour(4).create();
  backupNotes();
}

function backupNotes() {
  var threads = callApp("get");
  if (threads.length === 0) return;

  var startedAt = Date.now();
  var root = backupFolder();
  var folders = pairFolders(root);
  var saved = [];
  var failed = [];
  for (var i = 0; i < threads.length; i++) {
    // Apps Script는 6분이 지나면 멈춘다. 그 전에 끝내고 남은 대화는 다음 날 이어서 한다.
    if (Date.now() - startedAt > 4 * 60 * 1000) break;
    var t = threads[i];
    if (saveThread(root, folders, t)) saved.push({ id: t.id, lastId: t.lastId });
    else failed.push(t.id);
  }
  // 제대로 저장된 대화만 앱에서 지운다.
  if (saved.length > 0) callApp("post", saved);
  if (failed.length > 0) {
    throw new Error("저장을 확인하지 못해 앱에 남겨 둔 대화: " + failed.join(", "));
  }
}

/** 두 사람의 폴더에 대화 하나를 파일 하나로 저장하고, 다시 읽어 똑같은지 돌려준다. */
function saveThread(root, folders, thread) {
  var people = thread.people.slice().sort(function (a, b) { return a.id - b.id; });
  var key = pairKey(people);
  if (!folders[key]) {
    folders[key] = root.createFolder(key + " " + people[0].name + " ↔ " + people[1].name);
  }
  var day = Utilities.formatDate(new Date(thread.messages[0].createdAt), "Asia/Seoul", "yyyy-MM-dd");
  var name = day + " 대화 " + thread.id + ".txt";
  var text = threadText(thread);
  // 지난번에 저장만 되고 앱에서 지우지 못한 대화면 같은 파일을 덮어쓴다.
  var same = folders[key].getFilesByName(name);
  var file = same.hasNext() ? same.next().setContent(text) : folders[key].createFile(name, text, "text/plain");
  return DriveApp.getFileById(file.getId()).getBlob().getDataAsString("UTF-8") === text;
}

/** 두 고유번호를 작은 것부터 이은 값(예: 012-034). 누가 먼저 보냈든 같다. */
function pairKey(people) {
  return people.map(function (p) { return ("00" + p.id).slice(-Math.max(3, String(p.id).length)); }).join("-");
}

/** 이미 있는 짝 폴더. 이름 앞의 번호로 찾으므로 번호는 지우지 않는다. */
function pairFolders(root) {
  var found = {};
  var list = root.getFolders();
  while (list.hasNext()) {
    var folder = list.next();
    var key = folder.getName().match(/^\d+-\d+/);
    if (key) found[key[0]] = folder;
  }
  return found;
}

function threadText(thread) {
  var lines = thread.messages.map(function (m) {
    var at = Utilities.formatDate(new Date(m.createdAt), "Asia/Seoul", "yyyy-MM-dd HH:mm");
    return "[" + at + "] " + m.sender + ": " + m.content;
  });
  var names = thread.people.map(function (p) { return p.name + "(" + p.id + ")"; });
  return [names.join(" ↔ ") + " · 대화 " + thread.id].concat(lines).join("\n");
}

/** 내 드라이브에 만든다. 이 폴더는 공유하지 않는다. 폴더 번호를 기억해 이름을 바꿔도 찾는다. */
function backupFolder() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("FOLDER_ID");
  if (id) return DriveApp.getFolderById(id);
  var folder = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty("FOLDER_ID", folder.getId());
  return folder;
}

function callApp(method, body) {
  var props = PropertiesService.getScriptProperties();
  var options = {
    method: method,
    headers: { Authorization: "Bearer " + props.getProperty("ADMIN_API_TOKEN") },
    muteHttpExceptions: true,
  };
  if (body) {
    options.contentType = "application/json";
    options.payload = JSON.stringify(body);
  }
  var url = props.getProperty("APP_URL").replace(/\/+$/, "") + "/api/admin/notes/archive";
  var response = UrlFetchApp.fetch(url, options);
  if (response.getResponseCode() !== 200) {
    throw new Error("앱 응답 " + response.getResponseCode() + ": " + response.getContentText().slice(0, 200));
  }
  return JSON.parse(response.getContentText());
}
