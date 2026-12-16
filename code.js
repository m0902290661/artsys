/**
 * ==========================================
 * 弘明實驗高級中學 - 美術歷程管理系統核心後端
 * ==========================================
 */

const SPREADSHEET_ID = "1O2wUFvNN9mnIaI09kxaeyHI_UcDy77u5E1TTVlz82uA";
const MAIN_FOLDER_ID = "1yrORQBOk72ghb5vVPRhMs0gSOVy0HEPi";
const SESSION_TTL_HOURS = 8;

const USER_HEADERS = ["studentId", "name", "className", "club", "password", "sessionToken", "sessionExpiresAt"];
const REPORT_HEADERS = ["createdAt", "reportType", "studentId", "studentName", "className", "contact", "subject", "description", "status", "handledAt", "handledBy"];
const SUBMISSION_HEADERS = ["task", "studentId", "studentName", "className", "filename", "url", "createdAt", "status", "revokedAt", "rejectReason"];
const UNLOCK_HEADERS = ["studentId", "task"];
const SCHEDULE_HEADERS = ["task", "deadline", "note", "attachmentUrl", "attachmentName"];
const OPTION_HEADERS = ["type", "value"];
const ANNOUNCEMENT_HEADERS = ["createdAt", "title", "content", "attachmentUrl", "attachmentName", "author"];

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var action = params.action;
  
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch(err) {
    return jsonOutput({ success: false, message: "資料庫連線失敗，請檢查 SPREADSHEET_ID 是否正確。" });
  }

  if (action === "getSchedule") return jsonOutput(getScheduleRows_(ss));
  if (action === "getOptions") return jsonOutput(getOptionRows_(ss));
  if (action === "getAnnouncements") return jsonOutput(getAnnouncementRows_(ss));

  if (action === "getSubmissions") {
    var adminSession = requireSession_(ss, params, true);
    if (!adminSession.success) return jsonOutput(adminSession);
    return jsonOutput(getSubmissionRows_(ss));
  }

  if (action === "getMySubmissions") {
    var mySession = requireSession_(ss, params, false);
    if (!mySession.success) return jsonOutput(mySession);
    if (mySession.user.studentId.toString() !== (params.studentId || "").toString()) {
      return jsonOutput({ success: false, message: "登入狀態不符，請重新登入。" });
    }
    return jsonOutput(getSubmissionRows_(ss).filter(function (item) {
      return item.studentId.toString() === (params.studentId || "").toString();
    }));
  }

  if (action === "getUsers") {
    var usersSession = requireSession_(ss, params, true);
    if (!usersSession.success) return jsonOutput(usersSession);
    
    return jsonOutput(getSheetObjects_(ss, "users", USER_HEADERS).map(function (user) {
      delete user.sessionToken;
      delete user.sessionExpiresAt;
      return user;
    }));
  }

  if (action === "getReports") {
    var reportsSession = requireSession_(ss, params, true);
    if (!reportsSession.success) return jsonOutput(reportsSession);
    return jsonOutput(getReportRows_(ss));
  }

  if (action === "validateSession") return jsonOutput(requireSession_(ss, params, false));
  if (action === "authCheck") return authCheck_();

  return jsonOutput({ success: false, message: "未知的 GET action" });
}

function doPost(e) {
  var params = getParams(e);
  var action = params.action;
  
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch(err) {
    return jsonOutput({ success: false, message: "資料庫連線失敗，請檢查 SPREADSHEET_ID 是否正確。" });
  }
  
  var userSheet = getSheet_(ss, "users", USER_HEADERS);
  var userData = userSheet.getDataRange().getValues();

  if (action === "login") return login_(userSheet, userData, params);
  if (action === "signup") return signup_(userSheet, userData, params);
  if (action === "logout") return logout_(userSheet, userData, params);

  if (action === "addSchedule") {
    var addSession = requireSession_(ss, params, true);
    if (!addSession.success) return jsonOutput(addSession);
    return addSchedule_(ss, params);
  }

  if (action === "editSchedule") {
    var editSession = requireSession_(ss, params, true);
    if (!editSession.success) return jsonOutput(editSession);
    return editSchedule_(ss, params);
  }

  if (action === "deleteSchedule") {
    var deleteSession = requireSession_(ss, params, true);
    if (!deleteSession.success) return jsonOutput(deleteSession);
    return deleteSchedule_(ss, params);
  }

  if (action === "addAnnouncement") {
    var addAnnSession = requireSession_(ss, params, true);
    if (!addAnnSession.success) return jsonOutput(addAnnSession);
    return addAnnouncement_(ss, params, addAnnSession.user);
  }

  if (action === "editAnnouncement") {
    var editAnnSession = requireSession_(ss, params, true);
    if (!editAnnSession.success) return jsonOutput(editAnnSession);
    return editAnnouncement_(ss, params, editAnnSession.user);
  }

  if (action === "deleteAnnouncement") {
    var delAnnSession = requireSession_(ss, params, true);
    if (!delAnnSession.success) return jsonOutput(delAnnSession);
    return deleteAnnouncement_(ss, params);
  }

  if (action === "deleteSubmission") {
    var delSubSession = requireSession_(ss, params, true);
    if (!delSubSession.success) return jsonOutput(delSubSession);
    return deleteSubmission_(ss, params);
  }

  if (action === "rejectSubmission") {
    var rejectSubSession = requireSession_(ss, params, true);
    if (!rejectSubSession.success) return jsonOutput(rejectSubSession);
    return rejectSubmission_(ss, params);
  }

  if (action === "addUnlock") {
    var unlockSession = requireSession_(ss, params, true);
    if (!unlockSession.success) return jsonOutput(unlockSession);
    return addUnlock_(ss, params);
  }

  if (action === "clearSubmissions") {
    var clearSession = requireSession_(ss, params, true);
    if (!clearSession.success) return jsonOutput(clearSession);
    return clearSubmissions_(ss, params);
  }

  if (action === "addUser") {
    var addUserSession = requireSession_(ss, params, true);
    if (!addUserSession.success) return jsonOutput(addUserSession);
    return addUser_(userSheet, userData, params);
  }

  if (action === "editUser") {
    var editUserSession = requireSession_(ss, params, true);
    if (!editUserSession.success) return jsonOutput(editUserSession);
    return editUser_(userSheet, userData, params);
  }

  if (action === "deleteUser") {
    var delUserSession = requireSession_(ss, params, true);
    if (!delUserSession.success) return jsonOutput(delUserSession);
    return deleteUser_(userSheet, userData, params);
  }

  if (action === "updateReportStatus") {
    var reportStatusSession = requireSession_(ss, params, true);
    if (!reportStatusSession.success) return jsonOutput(reportStatusSession);
    return updateReportStatus_(ss, params, reportStatusSession.user);
  }

  if (action === "uploadPDF") {
    var uploadSession = requireSession_(ss, params, false);
    if (!uploadSession.success) return jsonOutput(uploadSession);
    if (uploadSession.user.studentId.toString() !== (params.studentId || "").toString()) {
      return jsonOutput({ success: false, message: "登入狀態不符，請重新登入。" });
    }
    return uploadPdf_(ss, params);
  }

  if (action === "revokeSubmission") {
    var revokeSession = requireSession_(ss, params, false);
    if (!revokeSession.success) return jsonOutput(revokeSession);
    if (revokeSession.user.studentId.toString() !== (params.studentId || "").toString()) {
      return jsonOutput({ success: false, message: "登入狀態不符，請重新登入。" });
    }
    return revokeSubmission_(ss, params);
  }

  if (action === "submitReport") {
    var reportSession = requireSession_(ss, params, false);
    if (!reportSession.success) return jsonOutput(reportSession);
    if (reportSession.user.studentId.toString() !== (params.studentId || "").toString()) {
      return jsonOutput({ success: false, message: "登入狀態不符，請重新登入。" });
    }
    return submitReport_(ss, params, reportSession.user);
  }

  return jsonOutput({ success: false, message: "未知的 POST action" });
}

function clearSystemCache_() {
  try {
    var cache = CacheService.getScriptCache();
    cache.removeAll(["schedule", "options", "announcements"]);
  } catch(e) {}
}

function getOptionRows_(ss) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get("options");
  if (cached) return JSON.parse(cached);

  var sheet = getSheet_(ss, "options", OPTION_HEADERS);
  var data = sheet.getDataRange().getValues();
  var classes = [];
  var clubs = [];

  for (var i = 1; i < data.length; i++) {
    var type = data[i][0].toString().trim();
    var val = data[i][1].toString().trim();
    if (type === "class") classes.push(val);
    if (type === "club") clubs.push(val);
  }
  var result = { classes: classes, clubs: clubs };
  cache.put("options", JSON.stringify(result), 1800);
  return result;
}

function addAnnouncement_(ss, params, user) {
  var sheet = getSheet_(ss, "announcements", ANNOUNCEMENT_HEADERS);
  var attachmentUrl = "";
  var attachmentName = "";
  var authorName = params.author || (user ? user.name : "管理員");

  if (params.attachmentBase64) {
    try {
      var mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
      var attachmentFolder = getOrCreateFolder_(mainFolder, "公告附件");
      var base64 = params.attachmentBase64.indexOf(",") >= 0 ? params.attachmentBase64.split(",")[1] : params.attachmentBase64;
      var decoded = Utilities.base64Decode(base64);
      var blob = Utilities.newBlob(decoded, params.attachmentMimeType || "application/octet-stream", params.attachmentFileName || "announcement_attachment");
      var file = attachmentFolder.createFile(blob);
      attachmentUrl = file.getUrl();
      attachmentName = params.attachmentFileName || file.getName();
    } catch(e) {
      return jsonOutput({ success: false, message: "附件上傳失敗：" + e.toString() });
    }
  }

  sheet.appendRow([new Date(), params.title || "", params.content || "", attachmentUrl, attachmentName, authorName]);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "公告已發布。" });
}

function editAnnouncement_(ss, params, user) {
  var sheet = getSheet_(ss, "announcements", ANNOUNCEMENT_HEADERS);
  var rowNumber = Number(params.id) + 2; 
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要編輯的公告項目" });
  }

  var currentRow = sheet.getRange(rowNumber, 1, 1, 6).getValues()[0];
  var createdAt = currentRow[0] || new Date();
  var attachmentUrl = currentRow[3] || "";
  var attachmentName = currentRow[4] || "";
  var authorName = params.author || currentRow[5] || (user ? user.name : "管理員");

  if (params.removeAttachment === "true") {
    if (attachmentUrl) trashDriveFileByUrl_(attachmentUrl);
    attachmentUrl = "";
    attachmentName = "";
  }

  if (params.attachmentBase64) {
    try {
      if (attachmentUrl && params.removeAttachment !== "true") trashDriveFileByUrl_(attachmentUrl);
      var mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
      var attachmentFolder = getOrCreateFolder_(mainFolder, "公告附件");
      var base64 = params.attachmentBase64.indexOf(",") >= 0 ? params.attachmentBase64.split(",")[1] : params.attachmentBase64;
      var decoded = Utilities.base64Decode(base64);
      var blob = Utilities.newBlob(decoded, params.attachmentMimeType || "application/octet-stream", params.attachmentFileName || "announcement_attachment");
      var file = attachmentFolder.createFile(blob);
      attachmentUrl = file.getUrl();
      attachmentName = params.attachmentFileName || file.getName();
    } catch(e) {
      return jsonOutput({ success: false, message: "附件上傳失敗：" + e.toString() });
    }
  }

  sheet.getRange(rowNumber, 1, 1, 6).setValues([[createdAt, params.title || "", params.content || "", attachmentUrl, attachmentName, authorName]]);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "公告內容已更新。" });
}

function deleteAnnouncement_(ss, params) {
  var sheet = getSheet_(ss, "announcements", ANNOUNCEMENT_HEADERS);
  var rowNumber = Number(params.id) + 2;
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要刪除的公告" });
  }
  
  var attachmentUrl = sheet.getRange(rowNumber, 4).getValue();
  if (attachmentUrl) {
    trashDriveFileByUrl_(attachmentUrl);
  }

  sheet.deleteRow(rowNumber);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "公告已刪除。" });
}

function getAnnouncementRows_(ss) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get("announcements");
  if (cached) return JSON.parse(cached);

  var sheet = getSheet_(ss, "announcements", ANNOUNCEMENT_HEADERS);
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    if (!data[i][1] && !data[i][2]) continue;
    list.push({ 
      id: i - 1, 
      createdAt: data[i][0],
      title: data[i][1], 
      content: data[i][2], 
      attachmentUrl: data[i][3] || "",
      attachmentName: data[i][4] || "",
      author: data[i][5] || "管理員"
    });
  }
  list.reverse();
  cache.put("announcements", JSON.stringify(list), 600);
  return list;
}

function login_(userSheet, userData, params) {
  var headerMap = getHeaderMap_(userSheet, USER_HEADERS);
  var tokenCol = headerMap.sessionToken + 1;
  var studentId = (params.studentId || "").toString().trim();
  var password = (params.password || "").toString();

  if (!studentId || !password) return jsonOutput({ success: false, message: "請輸入學號與密碼。" });

  for (var i = 1; i < userData.length; i++) {
    if (userData[i][0].toString() === studentId && userData[i][4].toString() === password) {
      var token = Utilities.getUuid() + "-" + new Date().getTime();
      var expiresAt = new Date(new Date().getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
      
      userSheet.getRange(i + 1, tokenCol, 1, 2).setValues([[token, expiresAt]]);
      SpreadsheetApp.flush();
      
      return jsonOutput({
        success: true,
        message: "登入成功",
        sessionToken: token,
        sessionExpiresAt: expiresAt,
        user: {
          studentId: userData[i][0],
          name: userData[i][1],
          className: userData[i][2],
          club: userData[i][3],
          sessionToken: token,
          sessionExpiresAt: expiresAt
        }
      });
    }
  }
  return jsonOutput({ success: false, message: "學號或密碼錯誤" });
}

function logout_(userSheet, userData, params) {
  var headerMap = getHeaderMap_(userSheet, USER_HEADERS);
  var studentId = (params.studentId || params.adminId || "").toString().trim();
  var sessionToken = (params.sessionToken || "").toString();

  if (!studentId || !sessionToken) return jsonOutput({ success: true, message: "已登出。" });

  for (var i = 1; i < userData.length; i++) {
    if (userData[i][headerMap.studentId].toString() !== studentId) continue;
    if ((userData[i][headerMap.sessionToken] || "").toString() === sessionToken) {
      userSheet.getRange(i + 1, headerMap.sessionToken + 1, 1, 2).setValues([["", ""]]);
      SpreadsheetApp.flush();
    }
    return jsonOutput({ success: true, message: "已登出。" });
  }
  return jsonOutput({ success: true, message: "已登出。" });
}

function signup_(userSheet, userData, params) {
  var studentId = (params.studentId || "").toString().trim();
  var password = (params.password || "").toString();
  if (!studentId || !password) return jsonOutput({ success: false, message: "缺少學號或密碼配置。" });

  for (var i = 1; i < userData.length; i++) {
    if (userData[i][0].toString() === studentId) {
      if (userData[i][4] !== "") return jsonOutput({ success: false, message: "該學號已開通" });
      userSheet.getRange(i + 1, 5).setValue(password);
      return jsonOutput({ success: true, message: "帳號開通成功！" });
    }
  }
  return jsonOutput({ success: false, message: "找不到此學號，請聯繫管理員建立基本資料。" });
}

function addSchedule_(ss, params) {
  var sheet = getSheet_(ss, "schedule", SCHEDULE_HEADERS);
  var attachmentUrl = "";
  var attachmentName = "";

  if (params.attachmentBase64) {
    try {
      var mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
      var attachmentFolder = getOrCreateFolder_(mainFolder, "時程項目附件");
      var base64 = params.attachmentBase64.indexOf(",") >= 0 ? params.attachmentBase64.split(",")[1] : params.attachmentBase64;
      var decoded = Utilities.base64Decode(base64);
      var blob = Utilities.newBlob(decoded, params.attachmentMimeType || "application/octet-stream", params.attachmentFileName || "attachment");
      var file = attachmentFolder.createFile(blob);
      attachmentUrl = file.getUrl();
      attachmentName = params.attachmentFileName || file.getName();
    } catch(e) {
      return jsonOutput({ success: false, message: "附件上傳失敗：" + e.toString() });
    }
  }

  sheet.appendRow([params.task, params.deadline, params.note || "", attachmentUrl, attachmentName]);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "時程已新增" });
}

function editSchedule_(ss, params) {
  var sheet = getSheet_(ss, "schedule", SCHEDULE_HEADERS);
  var rowNumber = Number(params.id) + 2; 
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要編輯的時程項目" });
  }

  var currentRow = sheet.getRange(rowNumber, 1, 1, 5).getValues()[0];
  var attachmentUrl = currentRow[3] || "";
  var attachmentName = currentRow[4] || "";

  if (params.removeAttachment === "true") {
    if (attachmentUrl) trashDriveFileByUrl_(attachmentUrl);
    attachmentUrl = "";
    attachmentName = "";
  }

  if (params.attachmentBase64) {
    try {
      if (attachmentUrl && params.removeAttachment !== "true") trashDriveFileByUrl_(attachmentUrl);
      var mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
      var attachmentFolder = getOrCreateFolder_(mainFolder, "時程項目附件");
      var base64 = params.attachmentBase64.indexOf(",") >= 0 ? params.attachmentBase64.split(",")[1] : params.attachmentBase64;
      var decoded = Utilities.base64Decode(base64);
      var blob = Utilities.newBlob(decoded, params.attachmentMimeType || "application/octet-stream", params.attachmentFileName || "attachment");
      var file = attachmentFolder.createFile(blob);
      attachmentUrl = file.getUrl();
      attachmentName = params.attachmentFileName || file.getName();
    } catch(e) {
      return jsonOutput({ success: false, message: "附件上傳失敗：" + e.toString() });
    }
  }

  sheet.getRange(rowNumber, 1, 1, 5).setValues([[params.task, params.deadline, params.note || "", attachmentUrl, attachmentName]]);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "時程項目已更新" });
}

function deleteSchedule_(ss, params) {
  var sheet = getSheet_(ss, "schedule", SCHEDULE_HEADERS);
  var rowNumber = Number(params.id) + 2;
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要刪除的時程" });
  }

  var attachmentUrl = sheet.getRange(rowNumber, 4).getValue();
  if (attachmentUrl) {
    trashDriveFileByUrl_(attachmentUrl);
  }

  sheet.deleteRow(rowNumber);
  clearSystemCache_();
  return jsonOutput({ success: true, message: "時程已刪除" });
}

function getScheduleRows_(ss) {
  var cache = CacheService.getScriptCache();
  var cached = cache.get("schedule");
  if (cached) return JSON.parse(cached);

  var sheet = getSheet_(ss, "schedule", SCHEDULE_HEADERS);
  var data = sheet.getDataRange().getValues();
  var scheduleList = [];
  for (var i = 1; i < data.length; i++) {
    scheduleList.push({ 
      id: i - 1, 
      task: data[i][0], 
      deadline: data[i][1], 
      note: data[i][2],
      attachmentUrl: data[i][3] || "",
      attachmentName: data[i][4] || ""
    });
  }
  cache.put("schedule", JSON.stringify(scheduleList), 600);
  return scheduleList;
}

function addUnlock_(ss, params) {
  var sheet = getSheet_(ss, "unlocks", UNLOCK_HEADERS);
  sheet.appendRow([params.targetStudentId, params.task]);
  return jsonOutput({ success: true, message: "已授予該生遲交權限。" });
}

function isUnlocked_(ss, studentId, task) {
  var sheet = getSheet_(ss, "unlocks", UNLOCK_HEADERS);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0].toString() === studentId.toString() && data[i][1].toString() === task.toString()) {
      sheet.deleteRow(i + 1); 
      return true;
    }
  }
  return false;
}

function uploadPdf_(ss, params) {
  try {
    var studentId = (params.studentId || "").toString().trim();
    var task = (params.scheduleTask || params.task || "未分類項目").toString().trim();
    var fileName = params.filename || (studentId + "_" + task + ".pdf");
    var fileData = params.fileBase64 || params.file || "";
    
    if (!studentId || !fileData) return jsonOutput({ success: false, message: "缺少學號或檔案數據。" });

    var activeSubmission = findActiveSubmission_(ss, studentId, task);
    if (activeSubmission) {
      if (activeSubmission.status === "rejected") {
        return jsonOutput({ success: false, message: "此作業已被退件，請先點擊「撤銷當前繳交」刪除舊檔後，再重新上傳。" });
      }
      return jsonOutput({ success: false, message: "此項目已繳交。請先至「已繳交內容」撤銷後，再重新提交。" });
    }

    var sched = getScheduleRows_(ss);
    var item = sched.find(function(r) { return r.task === task; });
    if (item && item.deadline) {
      var deadlineDate = new Date(item.deadline);
      if (deadlineDate.getHours() === 0 && deadlineDate.getMinutes() === 0) {
        deadlineDate.setHours(23, 59, 59, 999); 
      }
      if (new Date() > deadlineDate) {
        if (!isUnlocked_(ss, studentId, task)) {
          return jsonOutput({ success: false, message: "已超過截止日期，且未獲管理員解鎖權限。" });
        }
      }
    }

    var taskName = sanitizeFolderName_(task);
    var mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
    var taskFolder = getOrCreateFolder_(mainFolder, taskName);
    var targetFolder = getOrCreateFolder_(taskFolder, studentId);

    var base64 = fileData.indexOf(",") >= 0 ? fileData.split(",")[1] : fileData;
    var decoded = Utilities.base64Decode(base64);
    var blob = Utilities.newBlob(decoded, "application/pdf", fileName);
    var file = targetFolder.createFile(blob);

    appendSubmission_(ss, params, file);
    return jsonOutput({ success: true, message: "檔案上傳成功！", url: file.getUrl() });

  } catch (err) {
    return jsonOutput({ success: false, message: "上傳失敗: " + err.toString() });
  }
}

function appendSubmission_(ss, params, file) {
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  sheet.appendRow([
    params.scheduleTask || params.task || "",
    params.studentId || "",
    params.studentName || "",
    params.className || "",
    params.filename || file.getName(),
    file.getUrl(),
    new Date(),
    "active",
    "",
    ""
  ]);
}

function getSubmissionRows_(ss) {
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  var data = sheet.getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    if (!data[i][0] && !data[i][1] && !data[i][4]) continue;
    rows.push({
      id: i + 1,
      task: data[i][0],
      studentId: data[i][1],
      studentName: data[i][2],
      className: data[i][3],
      filename: data[i][4],
      url: data[i][5],
      createdAt: data[i][6],
      status: data[i][7] || "active",
      revokedAt: data[i][8] || "",
      rejectReason: data[i][9] || ""
    });
  }
  return rows;
}

function findActiveSubmission_(ss, studentId, task) {
  var rows = getSubmissionRows_(ss);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].studentId.toString() === studentId.toString() && rows[i].task.toString() === task.toString() && rows[i].status !== "revoked") {
      return rows[i];
    }
  }
  return null;
}

function revokeSubmission_(ss, params) {
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  var rowNumber = Number(params.id);
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要撤銷的繳交紀錄" });
  }

  var row = sheet.getRange(rowNumber, 1, 1, SUBMISSION_HEADERS.length).getValues()[0];
  if (row[1].toString() !== (params.studentId || "").toString()) {
    return jsonOutput({ success: false, message: "只能撤銷自己的繳交紀錄" });
  }
  if ((row[7] || "active") === "revoked") {
    return jsonOutput({ success: false, message: "此繳交紀錄已撤銷" });
  }

  if (row[5]) {
    trashDriveFileByUrl_(row[5]);
  }

  sheet.getRange(rowNumber, 6, 1, 5).setValues([["", new Date(), "revoked", new Date(), ""]]);
  return jsonOutput({ success: true, message: "已撤銷繳交紀錄並刪除雲端檔案，可以重新提交此項目。" });
}

function rejectSubmission_(ss, params) {
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  var rowNumber = Number(params.id);
  var reason = (params.rejectReason || "").toString().trim();

  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要退件的紀錄。" });
  }

  sheet.getRange(rowNumber, 8).setValue("rejected");
  sheet.getRange(rowNumber, 10).setValue(reason);
  SpreadsheetApp.flush();

  return jsonOutput({ success: true, message: "已成功退件並附上私人訊息。" });
}

function deleteSubmission_(ss, params) {
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  var rowNumber = Number(params.id);
  
  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) {
    return jsonOutput({ success: false, message: "找不到要刪除的繳交紀錄 (ID: " + params.id + ")" });
  }

  try {
    var fileUrl = sheet.getRange(rowNumber, 6).getValue();
    if (fileUrl) {
      trashDriveFileByUrl_(fileUrl);
    }

    sheet.deleteRow(rowNumber);
    SpreadsheetApp.flush();
    
    return jsonOutput({ success: true, message: "紀錄與對應之雲端檔案皆已完全刪除。" });
  } catch(err) {
    return jsonOutput({ success: false, message: "刪除失敗: " + err.toString() });
  }
}

function deleteUser_(userSheet, userData, params) {
  var targetId = (params.id || "").toString().trim();
  for (var i = 1; i < userData.length; i++) {
    if (userData[i][0].toString() === targetId) {
      userSheet.deleteRow(i + 1);
      return jsonOutput({ success: true, message: "學生帳號已刪除。" });
    }
  }
  return jsonOutput({ success: false, message: "找不到要刪除的帳號。" });
}

function trashDriveFileByUrl_(url) {
  if (!url) return { success: true, message: "沒有檔案連結。" };
  var fileId = extractDriveFileId_(url);
  if (!fileId) return { success: false, message: "無法解析雲端檔案連結。" };
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
    return { success: true, message: "檔案已移至垃圾桶。" };
  } catch (err) {
    return { success: false, message: "刪除實體檔案失敗: " + err.toString() };
  }
}

function extractDriveFileId_(url) {
  var text = String(url || "");
  var patterns = [/\/d\/([a-zA-Z0-9_-]+)/, /[?&]id=([a-zA-Z0-9_-]+)/, /\/file\/d\/([a-zA-Z0-9_-]+)/];
  for (var i = 0; i < patterns.length; i++) {
    var match = text.match(patterns[i]);
    if (match && match[1]) return match[1];
  }
  if (/^[a-zA-Z0-9_-]{20,}$/.test(text)) return text;
  return "";
}

function addUser_(userSheet, userData, params) {
  var studentId = (params.newStudentId || params.targetStudentId || "").toString().trim();
  var name = (params.name || "").toString().trim();
  var className = (params.className || "").toString().trim();
  var club = (params.club || "").toString().trim();
  var password = (params.password || "").toString();

  if (!studentId || !name || !className) return jsonOutput({ success: false, message: "請填寫學號、姓名與班級。" });
  for (var i = 1; i < userData.length; i++) {
    if (userData[i][0].toString() === studentId) return jsonOutput({ success: false, message: "此學號已存在，未新增。" });
  }
  userSheet.appendRow([studentId, name, className, club, password, "", ""]);
  return jsonOutput({ success: true, message: "人員帳號建立完畢。" });
}

function editUser_(userSheet, userData, params) {
  var originalStudentId = (params.id || "").toString().trim();
  var newStudentId = (params.newStudentId || "").toString().trim();
  var name = (params.name || "").toString().trim();
  var className = (params.className || "").toString().trim();
  var club = (params.club || "").toString().trim();
  var password = (params.password || "").toString();

  if (!originalStudentId || !newStudentId || !name || !className) return jsonOutput({ success: false, message: "學號、姓名與班級皆為必填欄位。" });

  if (originalStudentId !== newStudentId) {
    for (var i = 1; i < userData.length; i++) {
      if (userData[i][0].toString() === newStudentId) return jsonOutput({ success: false, message: "新的學號已被其他學生使用，未變更。" });
    }
  }

  for (var i = 1; i < userData.length; i++) {
    if (userData[i][0].toString() === originalStudentId) {
      userSheet.getRange(i + 1, 1, 1, 4).setValues([[newStudentId, name, className, club]]);
      if (password) userSheet.getRange(i + 1, 5, 1, 3).setValues([[password, "", ""]]);
      SpreadsheetApp.flush();
      return jsonOutput({ success: true, message: "學生資料已完全更新。" });
    }
  }
  return jsonOutput({ success: false, message: "找不到指定的學生帳號。" });
}

function submitReport_(ss, params, user) {
  var reportType = (params.reportType || "").toString().trim();
  var subject = (params.subject || "").toString().trim();
  var description = (params.description || "").toString().trim();
  var contact = (params.contact || "").toString().trim();

  if (!reportType || !subject || !description) return jsonOutput({ success: false, message: "請填寫問題類型、主旨與問題說明。" });

  var sheet = getSheet_(ss, "reports", REPORT_HEADERS);
  sheet.appendRow([
    new Date(), reportType, user.studentId || "", user.name || "", user.className || "",
    contact, subject, description, "pending", "", ""
  ]);
  return jsonOutput({ success: true, message: "問題回報已送出，請等待管理員處理。" });
}

function getReportRows_(ss) {
  var sheet = getSheet_(ss, "reports", REPORT_HEADERS);
  var data = sheet.getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    if (!data[i][0] && !data[i][2] && !data[i][6]) continue;
    rows.push({
      id: i + 1,
      createdAt: data[i][0],
      reportType: data[i][1],
      studentId: data[i][2],
      studentName: data[i][3],
      className: data[i][4],
      contact: data[i][5],
      subject: data[i][6],
      description: data[i][7],
      status: data[i][8] || "pending",
      handledAt: data[i][9] || "",
      handledBy: data[i][10] || ""
    });
  }
  return rows;
}

function updateReportStatus_(ss, params, adminUser) {
  var sheet = getSheet_(ss, "reports", REPORT_HEADERS);
  var rowNumber = Number(params.id);
  var status = (params.status || "").toString();
  var allowedStatuses = ["pending", "processing", "done"];

  if (isNaN(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) return jsonOutput({ success: false, message: "找不到要更新的回報單據。" });
  if (allowedStatuses.indexOf(status) === -1) return jsonOutput({ success: false, message: "變更狀態值不合法。" });

  sheet.getRange(rowNumber, 9).setValue(status);
  if (status === "done") {
    sheet.getRange(rowNumber, 10, 1, 2).setValues([[new Date(), adminUser.name || adminUser.studentId || "管理員"]]);
  } else {
    sheet.getRange(rowNumber, 10, 1, 2).setValues([["", ""]]);
  }
  return jsonOutput({ success: true, message: "回報狀態已更新。" });
}

function clearSubmissions_(ss, params) {
  if ((params.password || "").toString() !== "990607") return jsonOutput({ success: false, message: "管理確認碼錯誤，未清除繳交紀錄。" });
  var sheet = getSheet_(ss, "submissions", SUBMISSION_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.deleteRows(2, lastRow - 1);
  return jsonOutput({ success: true, message: "全校美術檔案繳交紀錄已清空。" });
}

function requireSession_(ss, params, adminOnly) {
  var studentId = (params.studentId || params.adminId || "").toString();
  var sessionToken = (params.sessionToken || "").toString();

  if (!studentId || !sessionToken) return { success: false, message: "登入驗證已失效，請重新登入。" };

  var userSheet = getSheet_(ss, "users", USER_HEADERS);
  var headerMap = getHeaderMap_(userSheet, USER_HEADERS);
  var data = userSheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][headerMap.studentId].toString() !== studentId) continue;

    var storedToken = (data[i][headerMap.sessionToken] || "").toString();
    var expiresAt = data[i][headerMap.sessionExpiresAt];
    var expiresDate = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);

    if (!storedToken || storedToken !== sessionToken) return { success: false, message: "帳號在其他地方登入或密鑰不符，請重新登入。" };
    if (!expiresAt || Number.isNaN(expiresDate.getTime()) || expiresDate.getTime() <= new Date().getTime()) return { success: false, message: "登入已超過安全時效，請重新登入。" };

    var user = {
      studentId: data[i][headerMap.studentId],
      name: data[i][headerMap.name],
      className: data[i][headerMap.className],
      club: data[i][headerMap.club],
      sessionToken: storedToken,
      sessionExpiresAt: expiresDate
    };

    if (adminOnly && user.className !== "管理員") return { success: false, message: "您不具備管理員權限，系統已拒絕存取。" };

    return { success: true, message: "驗證通過", user: user, sessionExpiresAt: expiresDate };
  }
  return { success: false, message: "無此帳號資料，請重新登入。" };
}

function getSheet_(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    return sheet;
  }
  return sheet;
}

function getHeaderMap_(sheet, expectedHeaders) {
  var lastColumn = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  var headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    if (headers[i]) map[headers[i]] = i;
  }
  return map;
}

function getSheetObjects_(ss, sheetName, keys) {
  var sheet = getSheet_(ss, sheetName, keys);
  var data = sheet.getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var item = {};
    for (var j = 0; j < keys.length; j++) item[keys[j]] = data[i][j];
    rows.push(item);
  }
  return rows;
}

function getOrCreateFolder_(parentFolder, folderName) {
  var folders = parentFolder.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : parentFolder.createFolder(folderName);
}

function sanitizeFolderName_(name) {
  return String(name || "未分類項目").replace(/[\\/:*?"<>|#%{}~&]/g, "_").trim() || "未分類項目";
}

function jsonOutput(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function getParams(e) {
  if (e && e.postData && e.postData.contents) {
    var text = e.postData.contents;
    if (text.trim().charAt(0) === "{") return JSON.parse(text);
  }
  return (e && e.parameter) ? e.parameter : {};
}

function doOptions(e) {
  return ContentService.createTextOutput("").setMimeType(ContentService.MimeType.TEXT);
}

function authCheck_() {
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var folder = DriveApp.getFolderById(MAIN_FOLDER_ID);
    return jsonOutput({ success: true, message: "雲端 Sheet 與 Drive 授權連接狀態：完全正常", spreadsheet: ss.getName(), folder: folder.getName() });
  } catch (err) {
    return jsonOutput({ success: false, message: "權限檢查時發生錯誤: " + err.toString() });
  }
}