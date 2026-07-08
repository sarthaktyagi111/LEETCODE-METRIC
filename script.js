const API_BASE = "https://leetcode-stats-api.herokuapp.com";
const STORAGE_KEY = "lc_tracker_recent_users";
const CACHE_KEY_PREFIX = "lc_tracker_cache_";
const CACHE_TTL_MS = 5 * 60 * 1000;

const usernameInput = document.getElementById("usernameInput");
const searchBtn = document.getElementById("searchBtn");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const dashboard = document.getElementById("dashboard");

const avatarInitial = document.getElementById("avatarInitial");
const profileUsername = document.getElementById("profileUsername");
const profileRanking = document.getElementById("profileRanking");

const totalSolvedEl = document.getElementById("totalSolved");
const easySolvedEl = document.getElementById("easySolved");
const mediumSolvedEl = document.getElementById("mediumSolved");
const hardSolvedEl = document.getElementById("hardSolved");

const easyBar = document.getElementById("easyBar");
const mediumBar = document.getElementById("mediumBar");
const hardBar = document.getElementById("hardBar");
const easyCount = document.getElementById("easyCount");
const mediumCount = document.getElementById("mediumCount");
const hardCount = document.getElementById("hardCount");

const progressRing = document.getElementById("progressRing");
const progressText = document.getElementById("progressText");
const recentList = document.getElementById("recentList");

const RING_CIRCUMFERENCE = 2 * Math.PI * 60;

searchBtn.addEventListener("click", handleSearch);
usernameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch();
});

window.addEventListener("DOMContentLoaded", () => {
  renderRecentChips();
  const lastUser = getRecentUsers()[0];
  if (lastUser) {
    usernameInput.value = lastUser;
    fetchAndRender(lastUser);
  }
});

function handleSearch() {
  const username = usernameInput.value.trim();
  if (!username) {
    showError("Please enter a LeetCode username.");
    return;
  }
  fetchAndRender(username);
}

async function fetchAndRender(username) {
  hideError();
  showLoader(true);
  dashboard.classList.add("hidden");

  try {
    const data = await getStats(username);

    if (!data || data.status === "error") {
      throw new Error("User not found. Please check the username.");
    }

    renderDashboard(username, data);
    addToRecent(username);
    renderRecentChips();
  } catch (err) {
    showError(err.message || "Something went wrong while fetching stats.");
  } finally {
    showLoader(false);
  }
}

async function getStats(username) {
  const cacheKey = CACHE_KEY_PREFIX + username.toLowerCase();
  const cached = readCache(cacheKey);
  if (cached) return cached;

  const response = await fetch(`${API_BASE}/${encodeURIComponent(username)}`);
  if (!response.ok) {
    throw new Error("User not found. Please check the username.");
  }
  const data = await response.json();
  writeCache(cacheKey, data);
  return data;
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
  }
}

function renderDashboard(username, data) {
  const totalSolved = data.totalSolved ?? 0;
  const easySolved = data.easySolved ?? 0;
  const mediumSolved = data.mediumSolved ?? 0;
  const hardSolved = data.hardSolved ?? 0;
  const ranking = data.ranking ?? null;
  const acceptanceRate = data.acceptanceRate
    ? Math.round(data.acceptanceRate)
    : totalSolved
    ? Math.round((totalSolved / (data.totalQuestions || totalSolved)) * 100)
    : 0;

  avatarInitial.textContent = username.charAt(0).toUpperCase();
  profileUsername.textContent = username;
  profileRanking.textContent = ranking
    ? `Global Rank: #${ranking.toLocaleString()}`
    : "Global Rank: --";

  totalSolvedEl.textContent = totalSolved;
  easySolvedEl.textContent = easySolved;
  mediumSolvedEl.textContent = mediumSolved;
  hardSolvedEl.textContent = hardSolved;

  const maxCount = Math.max(easySolved, mediumSolved, hardSolved, 1);
  easyBar.style.width = `${(easySolved / maxCount) * 100}%`;
  mediumBar.style.width = `${(mediumSolved / maxCount) * 100}%`;
  hardBar.style.width = `${(hardSolved / maxCount) * 100}%`;
  easyCount.textContent = easySolved;
  mediumCount.textContent = mediumSolved;
  hardCount.textContent = hardSolved;

  const offset = RING_CIRCUMFERENCE * (1 - acceptanceRate / 100);
  progressRing.style.strokeDasharray = RING_CIRCUMFERENCE;
  progressRing.style.strokeDashoffset = offset;
  progressText.textContent = `${acceptanceRate}%`;

  dashboard.classList.remove("hidden");
}

function renderRecentChips() {
  const users = getRecentUsers();
  recentList.innerHTML = "";

  if (users.length === 0) {
    recentList.innerHTML =
      '<span style="color:var(--text-muted); font-size:0.85rem;">No recent searches yet.</span>';
    return;
  }

  users.forEach((user) => {
    const chip = document.createElement("span");
    chip.className = "recent-chip";
    chip.textContent = user;
    chip.addEventListener("click", () => {
      usernameInput.value = user;
      fetchAndRender(user);
    });
    recentList.appendChild(chip);
  });
}

function getRecentUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addToRecent(username) {
  let users = getRecentUsers().filter(
    (u) => u.toLowerCase() !== username.toLowerCase()
  );
  users.unshift(username);
  users = users.slice(0, 6);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch {
  }
}

function showLoader(show) {
  loader.classList.toggle("hidden", !show);
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.classList.add("hidden");
  errorBox.textContent = "";
}