/**
 * api.js — thin fetch wrapper that replaces all Supabase client calls.
 *
 * Every request goes through the Vite dev-server proxy (/api → localhost:8002).
 * JWT token is stored in sessionStorage (same behaviour as Supabase auth).
 */

const TOKEN_KEY = 'lexora_token';
const USER_KEY = 'lexora_user';

// ── Auth helpers ──────────────────────────────────────────────────────────────

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  const raw = sessionStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

// ── Core fetch wrapper ──────────────────────────────────────────────────────

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(path, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

// ── Auth endpoints ──────────────────────────────────────────────────────────

export async function signUp(email, password, fullName) {
  const data = await request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, full_name: fullName }),
  });
  setSession(data.access_token, data.user);
  return data;
}

export async function signIn(email, password) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setSession(data.access_token, data.user);
  return data;
}

export function signOut() {
  clearSession();
}

// ── Data endpoints (replace supabase.from().select()) ───────────────────────

export async function fetchCampaigns(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/campaigns${qs ? `?${qs}` : ''}`);
}

export async function fetchKeywords(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/keywords${qs ? `?${qs}` : ''}`);
}

export async function fetchAds(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/ads${qs ? `?${qs}` : ''}`);
}

export async function fetchLocations(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/locations${qs ? `?${qs}` : ''}`);
}

export async function fetchTraffic(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/traffic${qs ? `?${qs}` : ''}`);
}

export async function fetchCompetitors(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/competitors${qs ? `?${qs}` : ''}`);
}

export async function fetchKeywordRankings(params = {}) {
  const qs = new URLSearchParams(params).toString();
  return request(`/api/keyword-rankings${qs ? `?${qs}` : ''}`);
}

// ── Chat conversation endpoints ─────────────────────────────────────────────

export async function createConversation(title = 'New Conversation') {
  return request('/api/chat/conversations', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function getConversations(limit = 20) {
  return request(`/api/chat/conversations?limit=${limit}`);
}

export async function getConversation(conversationId) {
  return request(`/api/chat/conversations/${conversationId}`);
}

export async function deleteConversation(conversationId) {
  return request(`/api/chat/conversations/${conversationId}`, {
    method: 'DELETE',
  });
}

export async function updateConversationTitle(conversationId, title) {
  return request(`/api/chat/conversations/${conversationId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  });
}

export async function sendChatMessage(conversationId, message, conversationHistory = []) {
  return request(`/api/chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message, conversationHistory }),
  });
}

// ── AI endpoints (replace supabase.functions.invoke()) ──────────────────────

export async function getActionableInsights() {
  return request('/api/insights', { method: 'POST' });
}

export async function runClustering(entity) {
  return request(`/api/clustering/${entity}`, { method: 'POST' });
}

export async function searchLeads(payload) {
  return request('/api/lead-search', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateSalesAsset(payload) {
  return request('/api/sales-assets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateCompetitiveIntel(payload) {
  return request('/api/competitive-intel', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ── Product / Lead-gen catalogue endpoints ──────────────────────────────────

export async function fetchProductCategories() {
  return request('/api/product-categories');
}

export async function fetchProductSubcategories(categoryId) {
  return request(`/api/product-categories/${categoryId}/subcategories`);
}

// ── Sync triggers ───────────────────────────────────────────────────────────

export async function triggerGoogleAdsSync() {
  return request('/api/sync/google-ads', { method: 'POST' });
}

export async function triggerGA4Sync() {
  return request('/api/sync/ga4', { method: 'POST' });
}
