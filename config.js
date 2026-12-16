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
  const user = Auth.getUser();
  if (user) {
    url.searchParams.append("studentId", user.studentId);
    url.searchParams.append("sessionToken", Auth.getToken());
  }
  Object.keys(params).forEach(k => url.searchParams.append(k, params[k]));

  const res = await fetch(url.toString(), { method: "GET" });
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
    body: JSON.stringify(body)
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