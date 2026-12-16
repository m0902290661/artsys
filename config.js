/**
 * 弘明實驗高級中學 - 美術歷程管理系統 前端核心設定
 */
const GAS_API_URL = "https://script.google.com/macros/s/AKfycbxkkWnbUwNH_7V_SegdLYMrVmy9Tam2N2l5y7D_wtq29fzLMMROsQ5DWg348z3dkd-J/exec";

const Auth = {
  saveSession(data) {
    localStorage.setItem("hm_art_user", JSON.stringify(data.user));
    localStorage.setItem("hm_art_token", data.sessionToken);
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem("hm_art_user"));
    } catch (e) {
      return null;
    }
  },
  getToken() {
    return localStorage.getItem("hm_art_token") || "";
  },
  clearSession() {
    localStorage.removeItem("hm_art_user");
    localStorage.removeItem("hm_art_token");
  },
  isAdmin() {
    const u = this.getUser();
    return u && u.className === "管理員";
  }
};

async function apiGet(action, params = {}) {
  const url = new URL(GAS_API_URL);
  url.searchParams.append("action", action);

  // 公開查詢不需要帶 studentId 與 sessionToken，避免網址過長或被快取干擾
  const publicActions = ["getSchedule", "getOptions", "getAnnouncements", "authCheck"];
  if (!publicActions.includes(action)) {
    const user = Auth.getUser();
    if (user) {
      url.searchParams.append("studentId", user.studentId);
      url.searchParams.append("sessionToken", Auth.getToken());
    }
  }

  Object.keys(params).forEach(k => url.searchParams.append(k, params[k]));

  // 加上時間戳記防止瀏覽器快取舊錯誤，並明確允許跟隨 Google 302 轉址
  url.searchParams.append("_t", Date.now());

  const res = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow"
  });
  return await res.json();
}

async function apiPost(action, payload = {}) {
  const user = Auth.getUser();
  const body = {
    action,
    ...payload
  };
  if (user) {
    body.studentId = body.studentId || user.studentId;
    body.sessionToken = Auth.getToken();
  }

  const res = await fetch(GAS_API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
    redirect: "follow"
  });
  return await res.json();
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("zh-TW", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
}

/**
 * 安全跳脫 HTML 並自動將文字中的 http/https 網址轉為超連結
 */
function linkifyText(text) {
  if (!text) return "";
  const escaped = String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const urlRegex = /(https?:\/\/[^\s<>"'，。、；：！？（）【】「」]+)/g;
  return escaped.replace(urlRegex, function (url) {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  });
}

/**
 * 讀取選取的檔案並轉為 GAS 附件上傳所需格式
 */
function readAttachmentFile(fileInput) {
  return new Promise((resolve, reject) => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      resolve(null);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error("附件檔案大小不可超過 20MB！"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        attachmentBase64: reader.result,
        attachmentMimeType: file.type || "application/octet-stream",
        attachmentFileName: file.name
      });
    };
    reader.onerror = () => reject(new Error("讀取附件檔案失敗"));
    reader.readAsDataURL(file);
  });
}