/* 闲鱼管家 · 管理台
 * 优先从 FastAPI 拉取数据；后端不可用时回退到本地 mock，页面仍可独立演示。 */

const API_BASE = window.__API_BASE__ || (location.protocol === 'file:' ? 'http://127.0.0.1:8000/api' : '/api');
const SITE_CONFIG = window.__XIANYU_CONFIG__ || {};
const SHOP_URL = (SITE_CONFIG.shopUrl || '').trim();
const DEMO_URL = (SITE_CONFIG.demoUrl || '').trim();
const APP_DOWNLOAD_URL = (SITE_CONFIG.appDownloadUrl || '').trim();
let apiOnline = false;

/* ---------------- mock 数据 ---------------- */
const seed = {
  accounts: [
    { id: 'a1', name: '相机小铺', uid: 'xy_88213', status: 'online', items: 6, checked: '2 分钟前', color: '#0f6b3f' },
    { id: 'a2', name: '数码清仓号', uid: 'xy_44107', status: 'degraded', items: 4, checked: '18 分钟前', color: '#2b4b7d' },
    { id: 'a3', name: '手办小站', uid: 'xy_20984', status: 'risk', items: 2, checked: '2 小时前', color: '#9c2b1a' }
  ],
  items: [
    { id: 'i1', pid: '824517093311', title: '索尼 A7M3 机身 单机身 无磕碰', price: 6280, floor: 5800, account: 'a1', status: 'on_sale', stock: 1, synced: '14:28', cat: '相机' },
    { id: 'i2', pid: '824517093312', title: '适马 24-70mm F2.8 DG DN 索尼口', price: 4150, floor: 3900, account: 'a1', status: 'on_sale', stock: 1, synced: '14:28', cat: '镜头' },
    { id: 'i3', pid: '824517093313', title: '富士 XT-4 银色机身 快门 8k', price: 5900, floor: 5500, account: 'a1', status: 'on_sale', stock: 1, synced: '14:28', cat: '相机' },
    { id: 'i4', pid: '824517093314', title: 'Keychron Q1 客制化键盘 旋钮版', price: 680, floor: 600, account: 'a1', status: 'on_sale', stock: 2, synced: '14:27', cat: '外设' },
    { id: 'i5', pid: '824517093315', title: 'iPad Pro 11 英寸 2021 128G', price: 3200, floor: 3000, account: 'a1', status: 'off_shelf', stock: 1, synced: '13:52', cat: '平板' },
    { id: 'i6', pid: '824517093316', title: '捷安特 ATX 山地车 M 码', price: 1280, floor: 1150, account: 'a1', status: 'on_sale', stock: 1, synced: '14:28', cat: '户外' },
    { id: 'i7', pid: '824517093317', title: '罗技 MX Master 3S 石墨黑', price: 420, floor: 380, account: 'a2', status: 'on_sale', stock: 3, synced: '14:20', cat: '外设' },
    { id: 'i8', pid: '824517093318', title: '大疆 Action 3 全能套装', price: 1050, floor: 950, account: 'a2', status: 'sold', stock: 0, synced: '14:20', cat: '相机' },
    { id: 'i9', pid: '824517093319', title: 'AirPods Pro 2 国行 带票', price: 890, floor: 820, account: 'a2', status: 'on_sale', stock: 1, synced: '14:20', cat: '耳机' },
    { id: 'i10', pid: '824517093320', title: '树莓派 4B 8G 带金属外壳', price: 520, floor: 480, account: 'a2', status: 'off_shelf', stock: 1, synced: '14:20', cat: '开发板' },
    { id: 'i11', pid: '824517093321', title: '高达 MG 独角兽 全装备', price: 360, floor: 320, account: 'a3', status: 'on_sale', stock: 1, synced: '12:40', cat: '模型' },
    { id: 'i12', pid: '824517093322', title: 'EVA 初号机 手办 1/7 限定', price: 1180, floor: 1050, account: 'a3', status: 'risk', stock: 1, synced: '12:40', cat: '模型' }
  ],
  actions: [
    { id: 'ACT-1042', itemId: 'i5', itemTitle: 'iPad Pro 11 英寸 2021 128G', type: 'downshelf', status: 'success', source: 'manual', reason: '线下已出', operator: 'admin', time: '13:52', retry: 0, retCode: 'SUCCESS', cost: '412ms' },
    { id: 'ACT-1041', itemId: 'i10', itemTitle: '树莓派 4B 8G 带金属外壳', type: 'downshelf', status: 'success', source: 'stock_zero', reason: '库存归零', operator: 'system', time: '11:20', retry: 0, retCode: 'SUCCESS', cost: '388ms' },
    { id: 'ACT-1040', itemId: 'i12', itemTitle: 'EVA 初号机 手办 1/7 限定', type: 'downshelf', status: 'failed_terminal', source: 'manual', reason: '整理货架', operator: 'admin', time: '10:58', retry: 0, retCode: 'PLATFORM_RISK', cost: '221ms' },
    { id: 'ACT-1039', itemId: 'i8', itemTitle: '大疆 Action 3 全能套装', type: 'downshelf', status: 'success', source: 'manual', reason: '买家已付款', operator: 'system', time: '10:22', retry: 1, retCode: 'SUCCESS', cost: '604ms' },
    { id: 'ACT-1038', itemId: 'i2', itemTitle: '适马 24-70mm F2.8 DG DN 索尼口', type: 'downshelf', status: 'failed_terminal', source: 'manual', reason: '换链接重发', operator: 'admin', time: '09:41', retry: 3, retCode: 'NETWORK_TIMEOUT', cost: '45.2s' }
  ],
  audit: [
    { time: '14:28:41', actor: 'system', action: '同步商品列表', object: 'account:a1', detail: '6 个商品，0 差异' },
    { time: '13:52:07', actor: 'admin', action: '下架商品', object: 'item:i5', detail: 'ACT-1042 · SUCCESS · 412ms' },
    { time: '13:52:06', actor: 'admin', action: '确认动作', object: 'action:ACT-1042', detail: '原因：线下已出' },
    { time: '11:20:13', actor: 'system', action: '触发库存规则', object: 'item:i10', detail: '可用库存 1 → 0' },
    { time: '11:20:13', actor: 'system', action: '下架商品', object: 'item:i10', detail: 'ACT-1041 · SUCCESS · 388ms' },
    { time: '10:58:02', actor: 'system', action: '账号进入风控', object: 'account:a3', detail: 'RGV587_ERROR，暂停全部自动动作' },
    { time: '10:58:02', actor: 'system', action: '动作终止', object: 'action:ACT-1040', detail: 'PLATFORM_RISK，不重试' },
    { time: '10:22:35', actor: 'system', action: '下架商品', object: 'item:i8', detail: 'ACT-1039 · 重试 1 次后成功' },
    { time: '09:41:10', actor: 'admin', action: '动作失败', object: 'action:ACT-1038', detail: 'NETWORK_TIMEOUT，已重试 3 次' },
    { time: '09:12:00', actor: 'admin', action: '接入账号', object: 'account:a2', detail: '扫码登录成功' }
  ],
  alerts: [
    { id: 'al1', level: 'bad', title: '账号「手办小站」进入风控', desc: '最近一次下架返回 RGV587_ERROR，该账号全部自动动作已暂停。', time: '10:58', ack: false },
    { id: 'al2', level: 'warn', title: '动作 ACT-1038 连续失败', desc: '网络超时重试 3 次仍失败，商品仍为在售，需要人工处理。', time: '09:41', ack: false },
    { id: 'al3', level: 'warn', title: '账号「数码清仓号」连接降级', desc: '最近一次保活检查超时，当前只读，写操作已暂停。', time: '09:30', ack: false }
  ]
};

const DEMO_DATE = '2026-11-14';

function fullTime(value) {
  if (!value) return '—';
  if (/^\d{2}:\d{2}$/.test(value)) return `${DEMO_DATE} ${value}:00`;
  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) return `${DEMO_DATE} ${value}`;
  return value;
}

function withFullTime(rows, field) {
  return clone(rows).map(row => ({ ...row, [field]: fullTime(row[field]) }));
}

const state = {
  page: 'overview',
  user: null,
  users: [],
  query: '',
  itemFilter: 'all',
  itemPage: 1,
  itemPageSize: 10,
  accountFilter: 'all',
  imAccountFilter: 'all',
  actionFilter: 'all',
  accounts: clone(seed.accounts),
  items: withFullTime(seed.items, 'synced'),
  actions: withFullTime(seed.actions, 'time'),
  audit: withFullTime(seed.audit, 'time'),
  alerts: withFullTime(seed.alerts, 'time'),
  dash: null,
  conversations: [],
  activeCid: null,
  activeAccountId: null,
  messages: [],
  activeDraft: null,
  model: null,
  settings: null,
  mobile: null,
  rules: [],
  imSettings: [],
  registerOpen: false,
  billing: null,
  orders: [],
  feedbacks: [],
  payConfig: null,
  payOrder: null,
  watches: [],
  watchItems: [],
  discoverItems: [],
  watchlist: [],
  discoverKeyword: '',
  discoverTab: 'feed',
  discoverDetail: null,
  discoverChats: [],
  discoverChatTimer: null
};

/* ---------------- 工具 ---------------- */
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.from((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function money(n) { return '¥' + Number(n).toLocaleString('zh-CN'); }
function yuan(cents) { return '¥' + (Number(cents || 0) / 100).toFixed(2); }
function now() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function accountOf(id) { return state.accounts.find(a => a.id === id) || { name: '未知账号', status: 'invalid', color: '#71726a' }; }
function itemOf(id) { return state.items.find(i => i.id === id); }

/* ---------------- API 适配层 ---------------- */
async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
  } catch (err) {
    throw new Error('无法连接服务器，请稍后重试');
  }
  if (!res.ok) {
    let message = res.statusText;
    let code = '';
    try {
      const body = await res.json();
      const raw = body.error || body.detail;
      if (typeof raw === 'string') message = raw;
      else if (raw) message = '请求参数有误';
      code = body.code || '';
    } catch (e) { /* 非 JSON 错误响应 */ }
    if (res.status === 401 && !path.startsWith('/auth/')) requireLogin(message);
    const err = new Error(message || '请求失败');
    err.status = res.status;
    err.code = code;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

async function loadAll() {
  const [accounts, items, actions, audit, alerts, dash, conversations, imSettings, model, appSettings, rules, users, billingInfo, orders, feedbacks, payConfig, mobileSnapshot, watchData, watchItemData, discoverData, watchlistData] = await Promise.all([
    apiFetch('/accounts'),
    apiFetch('/items'),
    apiFetch('/actions'),
    isAdmin() ? apiFetch('/audit?limit=20').catch(() => []) : Promise.resolve([]),
    isAdmin() ? apiFetch('/alerts').catch(() => []) : Promise.resolve([]),
    apiFetch('/dashboard'),
    apiFetch('/im/conversations').catch(() => []),
    apiFetch('/im/settings').catch(() => []),
    apiFetch('/im/model').catch(() => null),
    apiFetch('/settings').catch(() => null),
    apiFetch('/im/rules').catch(() => []),
    isAdmin() ? apiFetch('/users').catch(() => []) : Promise.resolve([]),
    apiFetch('/billing/plans').catch(() => null),
    apiFetch('/billing/orders').catch(() => []),
    isAdmin() ? apiFetch('/feedback').catch(() => []) : Promise.resolve([]),
    isAdmin() ? apiFetch('/billing/config').catch(() => null) : Promise.resolve(null),
    apiFetch('/mobile/snapshot').catch(() => null),
    apiFetch('/watch').catch(() => ({ watches: [] })),
    apiFetch('/watch/items?limit=60').catch(() => ({ items: [] })),
    apiFetch('/discover/items?limit=60').catch(() => ({ items: [] })),
    apiFetch('/discover/watchlist').catch(() => ({ items: [] }))
  ]);
  state.accounts = accounts;
  state.items = items;
  state.actions = actions;
  state.audit = audit;
  state.alerts = alerts;
  state.dash = dash;
  state.conversations = conversations;
  state.imSettings = imSettings;
  state.model = model;
  state.settings = appSettings;
  state.rules = rules;
  state.users = users;
  state.billing = billingInfo;
  state.orders = orders;
  state.feedbacks = feedbacks;
  state.payConfig = payConfig;
  state.mobile = mobileSnapshot;
  state.watches = (watchData && watchData.watches) || [];
  state.watchItems = (watchItemData && watchItemData.items) || [];
  state.discoverItems = (discoverData && discoverData.items) || [];
  state.watchlist = (watchlistData && watchlistData.items) || [];
  apiOnline = true;
}

async function refreshData() {
  try {
    await loadAll();
  } catch (err) {
    apiOnline = false;
    console.warn('接口刷新失败，继续使用本地数据：', err.message);
  }
  render();
}

async function syncAll(accountId) {
  if (!apiOnline) return toast('未连接后端，演示数据不会变化');
  const targets = accountId && accountId !== 'all'
    ? state.accounts.filter(a => a.id === accountId)
    : state.accounts.filter(a => a.status === 'online');
  if (!targets.length) return toast('没有可同步的在线账号');

  toast('正在同步商品列表…');
  const failures = [];
  for (const account of targets) {
    try {
      await apiFetch(`/accounts/${account.id}/sync`, { method: 'POST' });
    } catch (err) {
      failures.push(`${account.name}：${err.message}`);
    }
  }
  await refreshData();
  if (!failures.length) toast(`同步完成（${targets.length} 个账号）`);
  else if (failures.length === targets.length) toast('同步失败：' + failures[0]);
  else toast(`部分同步失败 ${failures.length}/${targets.length}：${failures[0]}`);
}

async function waitAction(id, tries = 24) {
  for (let i = 0; i < tries; i++) {
    await sleep(250);
    const action = await apiFetch(`/actions/${id}`);
    if (action.status !== 'pending' && action.status !== 'executing') return action;
  }
  return null;
}

async function checkAccount(id) {
  if (!apiOnline) return toast('已发起保活检查');
  try {
    await apiFetch(`/accounts/${id}/check`, { method: 'POST' });
    await refreshData();
    toast('保活检查完成');
  } catch (err) {
    toast('保活失败：' + err.message);
  }
}

async function setAccountOffline(id, offline) {
  if (!apiOnline) return toast('未连接后端，无法切换账号状态');
  const account = accountOf(id);
  try {
    await apiFetch(`/accounts/${id}/${offline ? 'offline' : 'online'}`, { method: 'POST' });
    await refreshData();
    toast(offline
      ? `「${account.name}」已下线，消息长连与自动回复已暂停`
      : `「${account.name}」已上线，消息长连与自动回复已恢复`);
  } catch (err) {
    toast((offline ? '下线' : '上线') + '失败：' + err.message);
  }
}

async function polishAccount(id) {
  if (!apiOnline) return toast('未连接后端，无法擦亮');
  const account = accountOf(id);
  toast(`正在擦亮「${account.name}」的在售商品…`);
  try {
    const r = await apiFetch(`/accounts/${id}/polish`, { method: 'POST' });
    await refreshData();
    const parts = [`擦亮 ${r.polished} 件`];
    if (r.skipped) parts.push(`跳过 ${r.skipped} 件（今日已擦）`);
    if (r.failed) parts.push(`失败 ${r.failed} 件`);
    toast(`「${account.name}」${parts.join('，')}`);
    if (r.errors && r.errors.length) console.warn('擦亮错误：', r.errors);
  } catch (err) {
    toast('擦亮失败：' + err.message);
  }
}

async function ackAlert(id) {
  if (apiOnline) {
    try {
      await apiFetch(`/alerts/${id}/ack`, { method: 'POST' });
    } catch (err) {
      toast('处理失败：' + err.message);
      return;
    }
  }
  const alert = state.alerts.find(a => a.id === id);
  if (alert) alert.ack = true;
  render();
  toast('告警已标记处理');
}

async function ackAllAlerts() {
  if (apiOnline) {
    try {
      await apiFetch('/alerts/ack-all', { method: 'POST' });
    } catch (err) {
      toast('处理失败：' + err.message);
      return;
    }
  }
  state.alerts.forEach(a => { a.ack = true; });
  render();
  toast('全部告警已标记处理');
}


const ITEM_STATUS = {
  on_sale: { label: '在售', cls: 'on' },
  off_shelf: { label: '已下架', cls: 'plain' },
  sold: { label: '已售', cls: 'info' },
  risk: { label: '风控冻结', cls: 'bad' },
  platform_missing: { label: '平台已消失', cls: 'warn' },
  unknown: { label: '待同步', cls: 'warn' }
};
const ACCOUNT_STATUS = {
  online: { label: '在线', cls: 'on' },
  degraded: { label: '降级', cls: 'warn' },
  risk: { label: '风控', cls: 'bad' },
  invalid: { label: '失效', cls: 'bad' },
  offline: { label: '离线', cls: 'plain' }
};
const ACTION_STATUS = {
  pending: { label: '排队中', cls: 'warn' },
  executing: { label: '执行中', cls: 'info' },
  success: { label: '成功', cls: 'on' },
  failed_retryable: { label: '待重试', cls: 'warn' },
  failed_terminal: { label: '失败', cls: 'bad' },
  cancelled: { label: '已取消', cls: 'plain' }
};

function chip(meta) { return `<span class="chip ${meta.cls}">${meta.label}</span>`; }

const ICONS = {
  grid: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.5-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M4 11V4h7l9 9-7 7-9-9z"/><circle cx="8.2" cy="8.2" r="1.3"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 3 5 14h5l-1 7 8-11h-5l1-7z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6l7-2.5z"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 5.5h16v10H9l-5 4v-14z"/><path d="M8 9h8M8 12h5"/></svg>',
  pulse: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2.2-5.2L13 17l2.2-5H21"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.7-3.2 3-4.8 5.5-4.8S14 15.8 14.7 19"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17 14.6c2 .4 3.3 1.9 3.8 4.4"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  rescan: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4.5V11h-6.5"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
  power: '<svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.2 6.8a8 8 0 1 0 11.6 0"/></svg>',
  polish: '<svg viewBox="0 0 24 24"><path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9L12 3.5z"/><path d="M18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 9.5h18M7 15h4"/></svg>'
};

/* ---------------- 账号与登录 ---------------- */
function isAdmin() { return !!state.user && state.user.role === 'admin'; }

/* 仅管理员可访问的页面 */
const ADMIN_PAGES = new Set(['users', 'audit', 'feedbacks']);
function canView(page) { return isAdmin() || !ADMIN_PAGES.has(page); }

function authMsg(id, text, kind = 'bad') {
  const el = document.getElementById(id);
  if (!el) return;
  if (!text) { el.hidden = true; el.textContent = ''; return; }
  el.hidden = false;
  el.className = 'auth-msg ' + kind;
  el.textContent = text;
}

function authPanel(name) {
  $$('[data-auth-panel]').forEach(p => { p.hidden = p.dataset.authPanel !== name; });
  if (name === 'login' || name === 'activate' || name === 'register') loadCaptcha(name);
  if (name === 'reset' && state.registerOpen) loadCaptcha('reset');
  const input = $(`[data-auth-panel="${name}"] input`);
  if (input) setTimeout(() => input.focus(), 40);
}

/* 开放注册时显示注册入口，隐藏激活相关宣传文案；激活码登录入口始终保留 */
function applyRegisterVisibility() {
  const open = !!state.registerOpen;
  const registerLink = $('#registerLink');
  if (registerLink) registerLink.hidden = !open;
  ['#loginSub', '#authFoot'].forEach(sel => {
    const el = $(sel);
    if (el) el.hidden = open;
  });
  // 开放注册后不再提激活码：用户名就是登录名，找回密码也只用用户名 + 图形验证码
  const loginUser = $('#loginUser');
  if (loginUser) loginUser.placeholder = open ? '用户名' : '你激活时设定的用户名';
  const resetUser = $('#resetUser');
  if (resetUser) resetUser.placeholder = open ? '注册时的用户名' : '你激活时设定的用户名';
  const resetSub = $('#resetSub');
  if (resetSub) {
    resetSub.textContent = open
      ? '输入注册时的用户名，填写验证码后即可重置密码。'
      : '用购买时的激活码验证身份，重置后可立即登录。';
  }
  const resetCodeField = $('#resetCodeField');
  if (resetCodeField) resetCodeField.hidden = open;
  const resetCaptchaField = $('#resetCaptchaField');
  if (resetCaptchaField) resetCaptchaField.hidden = !open;
  const resetPass = $('#resetPass');
  if (resetPass) resetPass.placeholder = open ? '6–20 位' : '6–20 位，不能与激活码相同';
}

async function loadRegisterStatus() {
  try {
    const data = await apiFetch('/auth/register-status');
    state.registerOpen = !!data.open;
  } catch (err) {
    state.registerOpen = false;
  }
  applyRegisterVisibility();
}

/* 登录 / 激活 / 注册验证码：一次性，点击图片可刷新 */
const captchaIds = { login: '', activate: '', register: '', reset: '' };
async function loadCaptcha(kind = 'login') {
  const boxIds = {
    login: '#captchaImg',
    activate: '#captchaImgActivate',
    register: '#captchaImgRegister',
    reset: '#captchaImgReset'
  };
  const box = $(boxIds[kind] || boxIds.login);
  if (!box) return;
  captchaIds[kind] = '';
  box.innerHTML = '<span class="captcha-hint">加载中…</span>';
  try {
    const data = await apiFetch('/auth/captcha');
    captchaIds[kind] = data.id;
    box.innerHTML = data.svg;
  } catch (err) {
    box.innerHTML = '<span class="captcha-hint">点此重试</span>';
  }
}

function showAuth(mode = 'login') {
  document.body.classList.remove('auth-pending');
  document.body.classList.add('auth-mode');
  const wrap = $('#authWrap');
  if (wrap) wrap.hidden = false;
  authPanel(mode);
}

function hideAuth() {
  document.body.classList.remove('auth-pending', 'auth-mode');
  const wrap = $('#authWrap');
  if (wrap) wrap.hidden = true;
}

let authRedirecting = false;
function requireLogin(message) {
  if (authRedirecting) return;
  authRedirecting = true;
  state.user = null;
  apiOnline = false;
  showAuth('login');
  if (message) authMsg('loginMsg', message, 'warn');
  setTimeout(() => { authRedirecting = false; }, 1200);
}

function updateUserBox() {
  $$('#navUsers, #navAudit, #navFeedbacks').forEach(el => { el.hidden = !isAdmin(); });
  const box = $('#userBox');
  const renew = $('#renewBtn');
  if (!box) return;
  if (!state.user) {
    box.hidden = true;
    if (renew) renew.hidden = true;
    return;
  }
  box.hidden = false;
  if (renew) {
    renew.hidden = false;
    renew.textContent = state.user.access === false ? '立即续费' : '购买 / 续费';
  }
  $('#userName').textContent = state.user.username;
  const parts = [state.user.role === 'admin' ? '管理员' : '普通账号'];
  if (state.user.role !== 'admin') {
    if (state.user.access === false) parts.push('服务已到期');
    else if (state.user.remainingDays > 0) parts.push(`剩余 ${state.user.remainingDays} 天`);
  }
  $('#userRole').textContent = parts.join(' · ');
}

function toggleUserMenu(open) {
  const menu = $('#userMenu');
  const trigger = $('#userTrigger');
  if (!menu) return;
  const next = open === undefined ? menu.hidden : open;
  menu.hidden = !next;
  if (trigger) trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
}

async function enterApp(user) {
  state.user = user || await apiFetch('/auth/me');
  hideAuth();
  if (!canView(state.page)) {
    state.page = 'overview';
    location.hash = '#overview';
  }
  updateUserBox();
  render();
  await refreshData();
}

async function doLogin(event) {
  event.preventDefault();
  const username = $('#loginUser').value.trim();
  const password = $('#loginPass').value;
  const captcha = $('#loginCaptcha').value.trim();
  if (!username || !password) return authMsg('loginMsg', '请填写用户名和密码');
  if (!captchaIds.login) {
    loadCaptcha('login');
    return authMsg('loginMsg', '验证码加载失败，请点击验证码图片重试');
  }
  if (!captcha) return authMsg('loginMsg', '请填写验证码');
  const btn = $('#loginForm button[type=submit]');
  btn.disabled = true;
  authMsg('loginMsg', '');
  try {
    const user = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password,
        remember: $('#loginRemember').checked,
        captchaId: captchaIds.login,
        captcha
      })
    });
    $('#loginPass').value = '';
    $('#loginCaptcha').value = '';
    await enterApp(user);
  } catch (err) {
    authMsg('loginMsg', err.message || '登录失败');
    $('#loginCaptcha').value = '';
    loadCaptcha('login');
  } finally {
    btn.disabled = false;
  }
}

async function doActivate(event) {
  event.preventDefault();
  const captcha = $('#actCaptcha').value.trim();
  const payload = {
    username: $('#actUser').value.trim(),
    code: $('#actCode').value.trim(),
    password: $('#actPass').value,
    confirmPassword: $('#actPass2').value,
    remember: $('#actRemember').checked,
    captchaId: captchaIds.activate,
    captcha
  };
  if (!payload.username || !payload.code || !payload.password) {
    return authMsg('activateMsg', '请填写用户名、激活码和密码');
  }
  if (payload.password !== payload.confirmPassword) {
    return authMsg('activateMsg', '两次输入的密码不一致');
  }
  if (!captchaIds.activate) {
    loadCaptcha('activate');
    return authMsg('activateMsg', '验证码加载失败，请点击验证码图片重试');
  }
  if (!captcha) return authMsg('activateMsg', '请填写验证码');
  const btn = $('#activateForm button[type=submit]');
  btn.disabled = true;
  authMsg('activateMsg', '');
  try {
    const data = await apiFetch('/auth/activate', { method: 'POST', body: JSON.stringify(payload) });
    $('#actPass').value = '';
    $('#actPass2').value = '';
    $('#actCaptcha').value = '';
    toast(`激活成功，到期日 ${data.expiresAt}`);
    await enterApp();
  } catch (err) {
    authMsg('activateMsg', err.message || '激活失败');
    $('#actCaptcha').value = '';
    loadCaptcha('activate');
  } finally {
    btn.disabled = false;
  }
}

async function doRegister(event) {
  event.preventDefault();
  const payload = {
    username: $('#regUser').value.trim(),
    password: $('#regPass').value,
    confirmPassword: $('#regPass2').value,
    remember: $('#regRemember').checked,
    captchaId: captchaIds.register,
    captcha: $('#regCaptcha').value.trim()
  };
  if (!payload.username || !payload.password) {
    return authMsg('registerMsg', '请填写用户名和密码');
  }
  if (payload.password !== payload.confirmPassword) {
    return authMsg('registerMsg', '两次输入的密码不一致');
  }
  if (payload.password.length < 6 || payload.password.length > 20) {
    return authMsg('registerMsg', '密码需 6–20 位');
  }
  if (!captchaIds.register) {
    loadCaptcha('register');
    return authMsg('registerMsg', '验证码加载失败，请点击验证码图片重试');
  }
  if (!payload.captcha) return authMsg('registerMsg', '请填写验证码');
  const btn = $('#registerForm button[type=submit]');
  btn.disabled = true;
  authMsg('registerMsg', '');
  try {
    const user = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    $('#regPass').value = '';
    $('#regPass2').value = '';
    $('#regCaptcha').value = '';
    toast(`注册成功，已赠送 ${user.trialDays || 7} 天试用，到期日 ${user.expiresAt}`);
    await enterApp(user);
  } catch (err) {
    authMsg('registerMsg', err.message || '注册失败');
    $('#regCaptcha').value = '';
    loadCaptcha('register');
  } finally {
    btn.disabled = false;
  }
}

async function doReset(event) {
  event.preventDefault();
  const open = !!state.registerOpen;
  const payload = {
    username: $('#resetUser').value.trim(),
    newPassword: $('#resetPass').value,
    confirmPassword: $('#resetPass2').value
  };
  if (!open) payload.code = $('#resetCode').value.trim();
  if (!payload.username || !payload.newPassword || (!open && !payload.code)) {
    return authMsg('resetMsg', open ? '请填写用户名和新密码' : '请填写完整的重置信息');
  }
  if (payload.newPassword !== payload.confirmPassword) {
    return authMsg('resetMsg', '两次输入的密码不一致');
  }
  if (open) {
    payload.captcha = $('#resetCaptcha').value.trim();
    if (!captchaIds.reset) {
      loadCaptcha('reset');
      return authMsg('resetMsg', '验证码加载失败，请点击验证码图片重试');
    }
    if (!payload.captcha) return authMsg('resetMsg', '请填写验证码');
    payload.captchaId = captchaIds.reset;
  }
  const btn = $('#resetForm button[type=submit]');
  btn.disabled = true;
  authMsg('resetMsg', '');
  try {
    await apiFetch('/auth/reset', { method: 'POST', body: JSON.stringify(payload) });
    $('#resetPass').value = '';
    $('#resetPass2').value = '';
    if (open) $('#resetCaptcha').value = '';
    $('#loginUser').value = payload.username;
    $('#loginPass').value = '';
    authPanel('login');
    authMsg('loginMsg', '密码已重置，请用新密码登录', 'ok');
  } catch (err) {
    authMsg('resetMsg', err.message || '重置失败');
    if (open) {
      $('#resetCaptcha').value = '';
      loadCaptcha('reset');
    }
  } finally {
    btn.disabled = false;
  }
}

async function logout() {
  toggleUserMenu(false);
  try { await apiFetch('/auth/logout', { method: 'POST' }); } catch (err) { /* 忽略退出失败 */ }
  state.user = null;
  state.users = [];
  state.accounts = [];
  state.items = [];
  state.actions = [];
  state.audit = [];
  state.alerts = [];
  state.conversations = [];
  state.messages = [];
  state.activeCid = null;
  state.activeDraft = null;
  state.dash = null;
  state.settings = null;
  state.imSettings = [];
  state.rules = [];
  apiOnline = false;
  updateUserBox();
  showAuth('login');
  authMsg('loginMsg', '');
}

function changePasswordModal() {
  toggleUserMenu(false);
  openModal({
    kicker: 'Account · Password',
    title: '修改登录密码',
    body: `
      <div class="field">
        <label for="pwOld">当前密码</label>
        <input id="pwOld" type="password" autocomplete="current-password" placeholder="输入现在使用的密码">
      </div>
      <div class="field">
        <label for="pwNew">新密码</label>
        <input id="pwNew" type="password" autocomplete="new-password" placeholder="6–20 位，不能与当前密码相同">
      </div>
      <div class="field">
        <label for="pwNew2">确认新密码</label>
        <input id="pwNew2" type="password" autocomplete="new-password" placeholder="再次输入新密码">
      </div>
      <p class="auth-msg" id="pwMsg" hidden></p>`,
    foot: `<button class="ghost-action" type="button" data-close-modal>取消</button>
           <button class="primary-btn" type="button" id="pwSubmit">保存新密码</button>`,
    onMount: () => {
      const msg = (text, kind) => {
        const el = $('#pwMsg');
        if (!el) return;
        el.textContent = text || '';
        el.hidden = !text;
        el.classList.toggle('ok', kind === 'ok');
      };
      const submit = $('#pwSubmit');
      submit.addEventListener('click', async () => {
        const oldPassword = $('#pwOld').value;
        const newPassword = $('#pwNew').value;
        const confirmPassword = $('#pwNew2').value;
        if (!oldPassword || !newPassword) return msg('请填写当前密码和新密码');
        if (newPassword.length < 6 || newPassword.length > 20) return msg('新密码需 6–20 位');
        if (newPassword === oldPassword) return msg('新密码不能与当前密码相同');
        if (newPassword !== confirmPassword) return msg('两次输入的新密码不一致');
        submit.disabled = true;
        try {
          await apiFetch('/auth/password', {
            method: 'POST',
            body: JSON.stringify({ oldPassword, newPassword, confirmPassword })
          });
          closeModal();
          await logout();
          authMsg('loginMsg', '密码已修改，请用新密码登录', 'ok');
          toast('密码已修改，请重新登录');
        } catch (err) {
          msg(err.message || '修改失败');
        } finally {
          submit.disabled = false;
        }
      });
      ['pwOld', 'pwNew', 'pwNew2'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') submit.click(); });
      });
    }
  });
}

async function renewLicense(code) {
  if (!code) return toast('请输入新的激活码');
  try {
    const data = await apiFetch('/license/renew', { method: 'POST', body: JSON.stringify({ code }) });
    state.user = { ...state.user, ...data };
    updateUserBox();
    render();
    toast(`续费成功，有效期至 ${data.expiresAt}`);
  } catch (err) {
    toast('续费失败：' + err.message);
  }
}

function accountAlertBanner() {
  if (!state.user || !state.accounts.length) return '';
  const bad = state.accounts.filter(a => a.status === 'invalid' || a.status === 'risk');
  if (!bad.length) return '';
  const first = bad[0];
  const label = first.status === 'invalid' ? '登录态已过期' : '触发平台风控';
  const more = bad.length > 1 ? `，另有 ${bad.length - 1} 个账号异常` : '';
  return `
    <div class="license-bar bad">
      <div>
        <strong>账号「${esc(first.name)}」${label}${esc(more)}</strong>
        <span>同步与自动回复已暂停，扫码成功后自动恢复。</span>
      </div>
      <button class="primary-btn small" type="button" data-relogin="${esc(first.id)}">立即重新扫码</button>
    </div>`;
}

function licenseBanner() {
  if (!state.user || state.user.role === 'admin') return '';
  const days = Number(state.user.remainingDays);
  let kind = '';
  let title = '';
  let desc = '';
  if (state.user.access === false) {
    kind = 'bad';
    title = `服务已到期${state.user.expiresAt ? `（${state.user.expiresAt}）` : ''}`;
    desc = '续费后可继续使用商品同步与自动回复。';
  } else if (Number.isFinite(days) && days <= 1) {
    kind = 'bad';
    title = days <= 0 ? '服务今天到期' : `服务明天到期（剩余 ${days} 天）`;
    desc = `到期日 ${state.user.expiresAt || '—'}，请及时续费，避免影响使用。`;
  } else {
    return '';
  }
  return `
    <div class="license-bar ${kind}">
      <div><strong>${esc(title)}</strong><span>${esc(desc)}</span></div>
      <div class="license-actions">
        <form class="license-form" data-renew>
          <input type="text" name="code" placeholder="输入新的激活码" autocomplete="off" required>
          <button class="primary-btn small" type="submit">续费</button>
        </form>
        ${SHOP_URL ? `<a class="ghost-action small" href="${esc(SHOP_URL)}" target="_blank" rel="noopener">购买 / 续费</a>` : ''}
      </div>
    </div>`;
}

async function patchUser(id, payload, successText) {
  try {
    await apiFetch(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    state.users = await apiFetch('/users');
    render();
    toast(successText);
  } catch (err) {
    toast('操作失败：' + err.message);
  }
}

function toggleUserRole(id) {
  const user = state.users.find(u => u.id === id);
  if (!user) return;
  const next = user.role === 'admin' ? 'user' : 'admin';
  patchUser(id, { role: next }, next === 'admin' ? '已设为管理员' : '已设为普通账号');
}

function toggleUserStatus(id) {
  const user = state.users.find(u => u.id === id);
  if (!user) return;
  const next = user.status === 'active' ? 'disabled' : 'active';
  patchUser(id, { status: next }, next === 'active' ? '账号已启用' : '账号已停用');
}

async function refreshUsers() {
  try {
    state.users = await apiFetch('/users');
    render();
    toast('用户列表已刷新');
  } catch (err) {
    toast('刷新失败：' + err.message);
  }
}

/* ---------------- 购买 / 个人中心 / 意见反馈 ---------------- */

function paymentPanel() {
  const p = state.payOrder;
  return `
  <section class="panel wide">
    <div class="panel-head"><h3>微信扫码支付</h3><span class="hint">订单 ${esc(p.order.orderNo)}</span></div>
    <div class="panel-body pay-body">
      <img class="pay-qr" src="${p.qrcode}" alt="微信支付二维码">
      <div class="pay-info">
        <strong>${esc(p.order.planName)} · ${yuan(p.order.priceCents)}</strong>
        <p>请使用微信扫一扫完成支付，支付成功后会自动到账并延长到期时间。</p>
        <p class="hint" id="payState">等待支付…</p>
      </div>
    </div>
  </section>`;
}

function renderBilling() {
  const b = state.billing;
  if (!b) {
    return '<div class="panel"><div class="panel-body"><p class="hint">正在加载购买信息…</p></div></div>';
  }
  const plans = (b.plans || []).map(p => `
    <article class="plan-card${p.id === 'quarter' ? ' featured' : ''}">
      ${p.id === 'quarter' ? '<span class="plan-tag">推荐</span>' : ''}
      <h3>${esc(p.name)}</h3>
      <div class="plan-price">${yuan(p.priceCents)}</div>
      <p class="plan-days">有效期 ${p.days} 天</p>
      <button class="primary-btn" type="button" data-buy-plan="${esc(p.id)}">${b.access ? '续费' : '立即购买'}</button>
    </article>`).join('');
  const expiryText = b.expiresAt ? `${b.expiresAt}（剩余 ${b.remainingDays} 天）` : '未开通';
  const hasLimit = b.accountLimit !== null && b.accountLimit !== undefined;
  const trialText = b.trial
    ? (hasLimit
        ? `试用账号最多接入 ${b.accountLimit} 个店铺，当前 ${b.accountCount} 个；购买后不限店铺数量`
        : `当前已接入 ${b.accountCount} 个店铺，接入数量不限`)
    : `已接入 ${b.accountCount} 个店铺`;
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Billing</p>
      <h1>购买与续费</h1>
      <p>微信扫码支付，购买后在现有到期日基础上叠加；${hasLimit ? '试用账号最多接入 ' + b.accountLimit + ' 个店铺，购买后不限' : '当前部署不限接入账号数量'}。</p>
    </div>
  </div>
  <section class="panel wide">
    <div class="panel-body">
      <div class="billing-summary">
        <div><span>当前到期</span><strong>${esc(expiryText)}</strong></div>
        <div><span>店铺额度</span><strong>${esc(trialText)}</strong></div>
      </div>
      ${b.payEnabled ? '' : '<p class="pay-warning">微信支付暂未配置，请联系管理员开通后再购买。</p>'}
      <div class="plan-grid">${plans}</div>
    </div>
  </section>
  ${state.payOrder ? paymentPanel() : ''}`;
}

function renderProfile() {
  const u = state.user || {};
  const b = state.billing || {};
  const rows = state.orders.map(o => `
    <tr>
      <td class="mono">${esc(o.orderNo)}</td>
      <td>${esc(o.planName)}</td>
      <td>${yuan(o.priceCents)}</td>
      <td>${o.status === 'paid' ? '<span class="chip on">已支付</span>' : '<span class="chip warn">待支付</span>'}</td>
      <td class="mono">${esc(o.createdAt || '—')}</td>
      <td class="mono">${esc(o.expiresAt || '—')}</td>
    </tr>`).join('');
  const limitText = b.accountLimit !== null && b.accountLimit !== undefined
    ? `${b.accountCount || 0} / ${b.accountLimit}（购买后不限）`
    : `${b.accountCount || 0} 个（不限）`;
  return `
  <div class="page-head">
    <div><p class="eyebrow">Account</p><h1>个人中心</h1>
      <p>查看账号状态、购买记录，也可以给管理员提交意见反馈。</p></div>
  </div>
  <div class="two-col">
    <section class="panel">
      <div class="panel-head"><h3>账号信息</h3></div>
      <div class="panel-body profile-list">
        <p><span>用户名</span><strong>${esc(u.username || '—')}</strong></p>
        <p><span>账号类型</span><strong>${u.role === 'admin' ? '管理员' : (b.trial ? '试用账号' : '正式账号')}</strong></p>
        <p><span>到期时间</span><strong>${esc(b.expiresAt || (u.role === 'admin' ? '不限' : '—'))}</strong></p>
        <p><span>剩余天数</span><strong>${u.role === 'admin' ? '不限' : `${b.remainingDays || 0} 天`}</strong></p>
        <p><span>店铺额度</span><strong>${esc(limitText)}</strong></p>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><h3>修改密码</h3><span class="hint">修改后需要重新登录</span></div>
      <div class="panel-body">
        <form id="profilePasswordForm">
          <div class="field"><label for="pfOld">当前密码</label><input id="pfOld" type="password" autocomplete="current-password" placeholder="输入现在使用的密码"></div>
          <div class="field"><label for="pfNew">新密码</label><input id="pfNew" type="password" autocomplete="new-password" placeholder="6–20 位，不能与当前密码相同"></div>
          <div class="field"><label for="pfNew2">确认新密码</label><input id="pfNew2" type="password" autocomplete="new-password" placeholder="再次输入新密码"></div>
          <div class="form-actions"><button class="primary-btn" type="submit">修改密码</button></div>
        </form>
      </div>
    </section>
  </div>
  <section class="panel wide">
    <div class="panel-head"><h3>我的订单</h3><span class="hint">最近 30 条</span></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>订单号</th><th>套餐</th><th>金额</th><th>状态</th><th>下单时间</th><th>生效到期</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6" style="color:var(--muted)">暂无订单</td></tr>'}</tbody>
      </table>
    </div>
  </section>`;
}

function renderFeedbacks() {
  if (!isAdmin()) {
    return '<div class="page-head"><div><h1>需要管理员权限</h1><p>当前账号无权查看意见反馈。</p></div></div>';
  }
  const rows = state.feedbacks.map(f => `
    <article class="feedback-item">
      <div class="feedback-head">
        <strong>${esc(f.username)}</strong>
        <span class="hint">${esc(f.createdAt)}${f.contact ? ' · 联系：' + esc(f.contact) : ''}</span>
        ${f.status === 'done' ? '<span class="chip on">已处理</span>' : '<span class="chip warn">待处理</span>'}
      </div>
      <p>${esc(f.content)}</p>
      ${f.status === 'done' ? '' : `<button class="ghost-action small" type="button" data-feedback-done="${f.id}">标记已处理</button>`}
    </article>`).join('');
  return `
  <div class="page-head">
    <div><p class="eyebrow">Admin</p><h1>意见反馈</h1><p>用户提交的反馈只有管理员能看到。</p></div>
  </div>
  <div class="feedback-list">${rows || '<p class="hint">暂无反馈</p>'}</div>`;
}

let payTimer = null;

async function buyPlan(planId) {
  if (!state.user) return;
  if (state.billing && !state.billing.payEnabled) {
    return toast('微信支付暂未配置，请联系管理员');
  }
  try {
    const order = await apiFetch('/billing/orders', {
      method: 'POST', body: JSON.stringify({ planId })
    });
    const payment = await apiFetch(`/billing/orders/${order.orderNo}/pay`, { method: 'POST' });
    state.payOrder = { order: payment.order, qrcode: payment.qrcode, codeUrl: payment.codeUrl };
    if (location.hash !== '#billing') location.hash = '#billing';
    render();
    startPayPolling(order.orderNo);
  } catch (err) {
    toast(err.message || '下单失败');
  }
}

function startPayPolling(orderNo) {
  clearInterval(payTimer);
  payTimer = setInterval(async () => {
    if (!state.payOrder) {
      clearInterval(payTimer);
      payTimer = null;
      return;
    }
    try {
      const order = await apiFetch(`/billing/orders/${orderNo}`);
      if (order.status === 'paid') {
        clearInterval(payTimer);
        payTimer = null;
        state.payOrder = null;
        state.user = await apiFetch('/auth/me').catch(() => state.user);
        toast(`支付成功，服务延长至 ${order.expiresAt}`);
        await refreshData();
      }
    } catch (err) {
      // 轮询偶发失败忽略，下一轮继续
    }
  }, 3000);
}

async function markFeedbackDone(id) {
  try {
    await apiFetch(`/feedback/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }) });
    state.feedbacks = await apiFetch('/feedback').catch(() => state.feedbacks);
    render();
  } catch (err) {
    toast(err.message || '操作失败');
  }
}

async function savePayConfig(event) {
  event.preventDefault();
  const adminPassword = $('#payAdminPassword').value;
  if (!adminPassword) return toast('请输入管理员密码进行二次校验');
  const payload = {
    adminPassword,
    enabled: $('#payEnabled').checked,
    appId: $('#payAppId').value.trim(),
    mchId: $('#payMchId').value.trim(),
    serialNo: $('#paySerialNo').value.trim(),
    notifyUrl: $('#payNotifyUrl').value.trim(),
    prices: {
      month: Math.round(Number($('#priceMonth').value || 0) * 100),
      quarter: Math.round(Number($('#priceQuarter').value || 0) * 100),
      year: Math.round(Number($('#priceYear').value || 0) * 100)
    }
  };
  ['privateKey', 'apiV3Key', 'platformPublicKey'].forEach((key, index) => {
    const value = $(['#payPrivateKey', '#payApiV3Key', '#payPlatformKey'][index]).value.trim();
    if (value) payload[key] = value;
  });
  const btn = $('#payConfigForm button[type=submit]');
  btn.disabled = true;
  try {
    state.payConfig = await apiFetch('/billing/config', { method: 'PATCH', body: JSON.stringify(payload) });
    $('#payAdminPassword').value = '';
    toast('支付设置已保存');
    await refreshData();
  } catch (err) {
    toast(err.message || '保存失败');
  } finally {
    btn.disabled = false;
  }
}

/* ---------------- 页面渲染 ---------------- */
const PAGES = {
  overview: { root: '概览', name: '今日状态', render: renderOverview },
  accounts: { root: '账号', name: '接入与保活', render: renderAccounts },
  items: { root: '商品', name: '台账', render: renderItems },
  messages: { root: '客服', name: '消息工作台', render: renderMessages },
  discover: { root: '选品', name: '发现新品', render: renderDiscover },
  actions: { root: '动作', name: '执行记录', render: renderActions },
  settings: { root: '设置', name: '回复与价格', render: renderSettings },
  billing: { root: '购买', name: '购买与续费', render: renderBilling },
  profile: { root: '我的', name: '个人中心', render: renderProfile },
  feedbacks: { root: '管理员', name: '意见反馈', render: renderFeedbacks },
  audit: { root: '审计', name: '流水与告警', render: renderAudit },
  users: { root: '管理员', name: '用户管理', render: renderUsers }
};

function fitChatLayout() {
  const grid = document.querySelector('.im-grid');
  if (!grid) return;
  if (window.innerWidth <= 720) {
    grid.style.height = '';
    return;
  }
  const top = grid.getBoundingClientRect().top + window.scrollY;
  const available = window.innerHeight - top - 12;
  grid.style.height = `${Math.max(280, available)}px`;
}

window.addEventListener('resize', fitChatLayout);

function render() {
  const meta = PAGES[state.page] || PAGES.overview;
  $('#crumbRoot').textContent = meta.root;
  $('#crumbPage').textContent = meta.name;
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === state.page));
  const unack = state.alerts.filter(a => !a.ack).length;
  const badge = $('#alertBadge');
  badge.textContent = unack;
  badge.style.display = unack ? '' : 'none';
  const unread = state.conversations.reduce((sum, c) => sum + (c.unread || 0), 0);
  const imBadge = $('#imBadge');
  if (imBadge) {
    imBadge.textContent = unread;
    imBadge.style.display = unread ? '' : 'none';
  }
  document.body.classList.toggle('messages-page', state.page === 'messages');
  if (state.page !== 'discover' || !state.discoverDetail) stopDiscoverChatPolling();
  else if (!state.discoverChatTimer) {
    loadDiscoverChats(state.discoverDetail.item_id);
    startDiscoverChatPolling(state.discoverDetail.item_id);
  }
  updateUserBox();
  $('#view').innerHTML = (state.user ? accountAlertBanner() + licenseBanner() : '') + meta.render();
  $('#view').scrollTop = 0;
  fitChatLayout();
  if (state.drawer) renderDrawer();
  if (state.page === 'messages') {
    if (!state.activeCid && state.conversations.length) {
      const first = state.conversations[0];
      state.activeCid = first.cid;
      state.activeAccountId = first.account_id;
      loadConversationMessages().then(render);
    } else {
      scrollChat();
    }
  }
}

function renderOverview() {
  const online = state.accounts.filter(a => a.status === 'online').length;
  const onSale = state.items.filter(i => i.status === 'on_sale').length;
  const unack = state.alerts.filter(a => !a.ack).length;
  const dash = state.dash || {};
  const risk = state.accounts.filter(a => a.status === 'risk').length;
  const degraded = state.accounts.filter(a => a.status === 'degraded').length;
  const zeroStock = state.items.filter(i => i.stock === 0).length;
  const todayOff = dash.week_downshelf != null
    ? dash.week_downshelf
    : state.actions.filter(a => a.type === 'downshelf' && a.status === 'success').length;
  const chart = dash.chart && dash.chart.length
    ? dash.chart
    : [{ day: '一', value: 3 }, { day: '二', value: 5 }, { day: '三', value: 2 }, { day: '四', value: 7 }, { day: '五', value: 4 }, { day: '六', value: 9 }, { day: '日', value: 6 }];
  const max = Math.max(1, ...chart.map(c => c.value));

  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Operations Overview</p>
      <h1>今天，商品状态都在掌控里</h1>
      <p>最近一次同步 ${esc(dash.last_sync_label || '—')}，${state.items.length} 个商品中 ${onSale} 个在售。所有写操作都会经过校验、回读与审计。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-refresh>立即同步</button>
      <button class="primary-btn" type="button" data-goto="items">去台账</button>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="label"><span>在线账号</span><span class="mono">${online}/${state.accounts.length}</span></div>
      <div class="num">${String(online).padStart(2, '0')}</div>
      <div class="sub">${risk} 个风控 · ${degraded} 个降级</div>
      <svg class="spark" viewBox="0 0 44 22"><path d="M2 16 10 12 18 14 26 7 34 10 42 4"/></svg>
    </div>
    <div class="kpi">
      <div class="label"><span>在售商品</span><span class="mono">SYNCED</span></div>
      <div class="num">${String(onSale).padStart(2, '0')}</div>
      <div class="sub">库存为 0 的 ${zeroStock} 个</div>
      <svg class="spark" viewBox="0 0 44 22"><path d="M2 17 10 15 18 11 26 12 34 6 42 8"/></svg>
    </div>
    <div class="kpi alert">
      <div class="label"><span>待处理告警</span><span class="mono">ALERT</span></div>
      <div class="num">${String(unack).padStart(2, '0')}</div>
      <div class="sub">风控 ${risk} · 重试失败 ${state.actions.filter(a => a.status === 'failed_terminal').length} · 降级 ${degraded}</div>
      <svg class="spark" viewBox="0 0 44 22"><path d="M2 6 10 9 18 5 26 13 34 11 42 18"/></svg>
    </div>
    <div class="kpi">
      <div class="label"><span>本周下架</span><span class="mono">7D</span></div>
      <div class="num">${String(todayOff).padStart(2, '0')}</div>
      <div class="sub">成功率 ${dash.success_rate != null ? dash.success_rate + '%' : '—'}</div>
      <svg class="spark" viewBox="0 0 44 22"><path d="M2 18 10 10 18 14 26 8 34 12 42 3"/></svg>
    </div>
  </div>

  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><h3>近 7 天下架动作</h3><span class="hint">手动 + 规则触发</span></div>
      <div class="panel-body">
        <div class="chart">
          ${chart.map((c, i) => `
            <div class="bar-col">
              <i class="bar ${i === chart.length - 1 ? '' : 'soft'}" style="height:${Math.max(8, c.value / max * 100)}%;animation-delay:${i * 60}ms"></i>
              <span>${esc(c.day)}</span>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>账号健康度</h3><span class="hint">${online} 个在线</span></div>
      <div class="panel-body health-list">
        ${state.accounts.map(a => `
          <div class="health">
            <div class="avatar" style="background:${a.color}">${esc(a.name.slice(0, 1))}</div>
            <div class="meta">
              <strong>${esc(a.name)}</strong>
              <span>${a.items} 个商品 · ${esc(a.checked)}</span>
            </div>
            <div class="bar-track"><i style="width:${a.status === 'online' ? 100 : a.status === 'degraded' ? 58 : 22}%;background:${a.status === 'online' ? 'var(--brand)' : a.status === 'degraded' ? 'var(--amber)' : 'var(--rust)'}"></i></div>
            ${chip(ACCOUNT_STATUS[a.status])}
          </div>`).join('')}
      </div>
    </section>
  </div>

  <div class="section-title"><h2>最近动作</h2><button class="link-btn" type="button" data-goto="actions">查看全部</button></div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>动作</th><th>商品</th><th>触发</th><th>状态</th><th>返回码</th><th>时间</th></tr></thead>
      <tbody>
        ${state.actions.slice(0, 5).map(a => `
          <tr data-action="${a.id}">
            <td class="mono">${a.id}</td>
            <td><div class="cell-title"><div class="thumb">${esc((itemOf(a.itemId) || {}).cat || '—')}</div><div><strong>${esc(a.itemTitle)}</strong><span>${esc(a.itemId)}</span></div></div></td>
            <td><span class="chip plain">${a.source === 'manual' ? '手动' : a.source === 'stock_zero' ? '库存归零' : '规则'}</span></td>
            <td>${chip(ACTION_STATUS[a.status])}</td>
            <td class="mono">${esc(a.retCode)}</td>
            <td class="mono">${esc(a.time)}</td>
          </tr>`).join('')}
      </tbody>
    </table>
  </div>
  <p class="footnote">数据源：${apiOnline ? 'FastAPI /api' : '本地演示数据（后端未连接）'}。账号 ${state.accounts.length} 个、商品 ${state.items.length} 个、动作 ${state.actions.length} 条。</p>`;
}

function renderAccounts() {
  const s = state.settings || {};
  const mb = state.mobile || {};
  const mobileAccounts = mb.accounts || [];
  const webConnect = s.web_connect_enabled === true;
  const appUrl = s.app_download_url || APP_DOWNLOAD_URL || '';
  const expired = state.billing && state.billing.access === false;
  const canConnect = webConnect && !expired;
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Accounts</p>
      <h1>账号接入与保活</h1>
      <p>一个账号对应一份独立登录态。写操作只在「在线」状态放行，降级与风控账号自动只读。</p>
    </div>
    <div class="page-actions">
      ${canConnect ? `<button class="primary-btn" type="button" data-connect>扫码接入账号</button>` : ''}
      ${appUrl ? `<a class="ghost-action" href="${esc(appUrl)}" target="_blank" rel="noopener">下载安卓客户端</a>` : ''}
      <button class="ghost-action" type="button" data-mobile-sync>同步手机数据</button>
    </div>
  </div>

  ${expired ? `
  <section class="panel">
    <div class="panel-head"><h3>服务已到期</h3><span class="hint">只读模式</span></div>
    <div class="panel-body">
      <p class="hint">可继续查看历史数据与导出记录，但不能再接入新店铺、也不能对已有店铺重新扫码登录。续费后自动恢复。</p>
      <div class="form-actions"><button class="primary-btn small" type="button" data-go-page="billing">前往续费</button></div>
    </div>
  </section>` : ''}

  ${webConnect ? '' : `
  <section class="panel">
    <div class="panel-head"><h3>请使用 App 客户端接入</h3><span class="hint">网页接入已关闭</span></div>
    <div class="panel-body">
      <p class="hint">为降低服务器 IP 直连闲鱼带来的风控风险，账号扫码接入与消息值守统一由手机 App 完成；网页端仅用于查看和管理已接入账号。</p>
      <div class="form-actions">
        ${appUrl
          ? `<a class="primary-btn" href="${esc(appUrl)}" target="_blank" rel="noopener">下载 App 客户端</a>`
          : '<span class="hint">管理员尚未配置 App 下载地址，请稍后再试或联系管理员。</span>'}
      </div>
    </div>
  </section>`}

  <div class="account-grid">
    ${state.accounts.map(a => `
      <article class="account-card" data-account-card="${a.id}" style="cursor:pointer" title="查看该店铺的商品台账">
        <div class="account-top">
          <div class="avatar" style="background:${a.color}">${esc(a.name.slice(0, 1))}</div>
          <div style="flex:1;min-width:0">
            <h3>${esc(a.name)}</h3>
            <p>${esc(a.uid)}</p>
          </div>
          ${chip(ACCOUNT_STATUS[a.status])}
        </div>
        <div class="account-stats">
          <div><b>${a.items}</b><span>商品</span></div>
          <div><b>${state.items.filter(i => i.account === a.id && i.status === 'on_sale').length}</b><span>在售</span></div>
          <div><b>${money(Math.round(state.items.filter(i => i.account === a.id && i.status === 'on_sale').reduce((sum, i) => sum + Number(i.price || 0), 0)))}</b><span>在售金额</span></div>
        </div>
        <div class="account-foot">
          <span class="hint">最近检查 ${esc(a.checked)}</span>
          <span class="account-actions">
            ${canConnect && a.status !== 'online' ? `<button class="icon-btn account-action rescan" type="button" data-rescan="${a.id}" title="重新扫码登录：更新该账号的登录态" aria-label="重新扫码登录">${ICONS.rescan}</button>` : ''}
            ${a.status === 'online' ? `<button class="icon-btn account-action" type="button" data-offline="${a.id}" title="下线：断开消息长连与自动回复（登录态保留，可随时重新上线）" aria-label="账号下线">${ICONS.power}</button>` : ''}
            ${a.status === 'offline' ? `<button class="icon-btn account-action" type="button" data-online="${a.id}" title="上线：恢复消息长连与自动回复" aria-label="账号上线">${ICONS.power}</button>` : ''}
            ${a.status === 'online' ? `<button class="icon-btn account-action" type="button" data-polish="${a.id}" title="擦亮：刷新该店铺在售商品的曝光（每件每天一次）" aria-label="擦亮商品">${ICONS.polish}</button>` : ''}
            <button class="icon-btn account-action" type="button" data-open-im="${a.id}" title="进入消息工作台" aria-label="进入消息工作台">${ICONS.chat}</button>
            <button class="icon-btn account-action" type="button" data-check="${a.id}" title="重新保活：检查登录态是否有效，失效会自动降级为只读" aria-label="重新保活">${ICONS.pulse}</button>
          </span>
        </div>
      </article>`).join('')}
    ${mobileAccounts.map(a => `
      <article class="account-card">
        <div class="account-top">
          <div class="avatar" style="background:#0f6b3f">${esc((a.nick || a.uid || '?').slice(0, 1))}</div>
          <div style="flex:1;min-width:0">
            <h3>${esc(a.nick || '未命名店铺')}</h3>
            <p>${esc(a.uid)}</p>
          </div>
          <span class="hint">${a.online ? '在线' : '离线'}</span>
        </div>
        <div class="account-foot">
          <span class="hint">手机端同步 · 只读</span>
          <span class="hint">${mb.updated_at ? '更新于 ' + esc(mb.updated_at) : ''}</span>
        </div>
      </article>`).join('')}
    ${canConnect ? `<button class="add-account" type="button" data-connect>
      <div style="text-align:center"><b>＋</b><span>接入一个新账号</span></div>
    </button>` : ''}
  </div>

  <p class="footnote">网页端店铺支持查看商品台账；手机端同步过来的店铺与消息为只读，需在 App 内操作。</p>`;
}

/* 手机 App 上报的只读快照：店铺与最近会话，网页端不做任何写操作 */
function mobileConversations() {
  const mb = state.mobile || {};
  const pad = n => String(n).padStart(2, '0');
  return (mb.conversations || []).map(c => {
    const d = new Date(c.ts || Date.now());
    return {
      cid: c.cid,
      peer_nick: c.peer_nick || '买家',
      last_message: c.last_text || '',
      time: `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
      unread: c.unread || 0,
      account_id: `m-${c.account_uid}`,
      account_name: c.account_nick || c.account_uid,
      item_title: c.item_title || '',
      mobile: true,
    };
  });
}

function itemScope() {
  const q = state.query.trim().toLowerCase();
  return state.items.filter(i => {
    if (state.accountFilter !== 'all' && i.account !== state.accountFilter) return false;
    if (q && !(i.title.toLowerCase().includes(q) || i.pid.includes(q))) return false;
    return true;
  });
}

function filteredItems() {
  return itemScope().filter(i => state.itemFilter === 'all' || i.status === state.itemFilter);
}

function renderItems() {
  const scoped = itemScope();
  const rows = filteredItems();
  const counts = {
    all: scoped.length,
    on_sale: scoped.filter(i => i.status === 'on_sale').length,
    off_shelf: scoped.filter(i => i.status === 'off_shelf').length,
    sold: scoped.filter(i => i.status === 'sold').length,
    risk: scoped.filter(i => i.status === 'risk').length
  };
  const pageSize = state.itemPageSize;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(Math.max(1, state.itemPage), totalPages);
  state.itemPage = page;
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const pageStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageEnd = Math.min(totalPages, pageStart + 4);
  const pageNums = [];
  for (let p = pageStart; p <= pageEnd; p += 1) pageNums.push(p);
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Inventory</p>
      <h1>商品台账</h1>
      <p>平台是唯一真源：每次同步以平台状态回写本地，下架成功后再回读确认，不靠记忆。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-refresh>立即同步</button>
      <button class="primary-btn" type="button" data-goto="accounts">管理账号</button>
    </div>
  </div>

  <div class="toolbar">
    <label class="search">
      ${ICONS.search}
      <input type="text" id="itemSearch" placeholder="搜索标题或商品 ID" value="${esc(state.query)}">
    </label>
    <div class="seg" data-seg="item">
      <button type="button" data-filter="all" class="${state.itemFilter === 'all' ? 'active' : ''}">全部 ${counts.all}</button>
      <button type="button" data-filter="on_sale" class="${state.itemFilter === 'on_sale' ? 'active' : ''}">在售 ${counts.on_sale}</button>
      <button type="button" data-filter="off_shelf" class="${state.itemFilter === 'off_shelf' ? 'active' : ''}">已下架 ${counts.off_shelf}</button>
      <button type="button" data-filter="sold" class="${state.itemFilter === 'sold' ? 'active' : ''}">已售 ${counts.sold}</button>
      <button type="button" data-filter="risk" class="${state.itemFilter === 'risk' ? 'active' : ''}">异常 ${counts.risk}</button>
    </div>
    <div class="seg account-tabs">
      <span class="tabs-label">店铺</span>
      <button type="button" data-account-tab="all" class="${state.accountFilter === 'all' ? 'active' : ''}">全部账号</button>
      ${state.accounts.map(a => `<button type="button" data-account-tab="${a.id}" class="${state.accountFilter === a.id ? 'active' : ''}">${esc(a.name)}</button>`).join('')}
    </div>
  </div>

  <div class="table-wrap">
    <table>
      <thead><tr><th>商品</th><th>账号</th><th>售价 / 底价</th><th>状态</th><th>库存</th><th>同步</th><th style="text-align:right">操作</th></tr></thead>
      <tbody>
        ${pageRows.length ? pageRows.map((i, idx) => `
          <tr data-item="${i.id}" style="animation:rise .3s ${idx * 18}ms both">
            <td><div class="cell-title">${i.image ? `<img class="thumb-img" src="${esc(String(i.image).replace(/^http:\/\//, 'https://'))}" alt="" loading="lazy">` : `<div class="thumb">${esc(i.cat)}</div>`}<div><strong>${esc(i.title)}</strong><span>${esc(i.pid)}</span></div></div></td>
            <td>${esc(accountOf(i.account).name)}</td>
            <td><span class="price">${money(i.price)}</span><br><small class="mono" style="color:var(--faint)">底 ${money(i.floor)}</small></td>
            <td>${chip(ITEM_STATUS[i.status])}</td>
            <td class="mono">${i.stock}</td>
            <td class="mono" style="color:var(--muted)">${esc(i.synced)}</td>
            <td style="text-align:right;white-space:nowrap">
              <button class="row-btn danger" type="button" data-offshelf="${i.id}" ${i.status !== 'on_sale' ? 'disabled' : ''}>下架</button>
            </td>
          </tr>`).join('') : `<tr><td colspan="7"><div class="empty"><b>没有匹配的商品</b><p>换个关键词或筛选条件试试。</p></div></td></tr>`}
      </tbody>
    </table>
  </div>
  <div class="pager">
    <span class="pager-info">共 ${rows.length} 个商品 · 第 ${page} / ${totalPages} 页</span>
    <div class="pager-btns">
      <button class="row-btn" type="button" data-item-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>上一页</button>
      ${pageNums.map(p => `<button class="row-btn ${p === page ? 'active' : ''}" type="button" data-item-page="${p}">${p}</button>`).join('')}
      <button class="row-btn" type="button" data-item-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>下一页</button>
    </div>
  </div>
  <p class="footnote">按当前店铺与搜索条件统计。下架按钮只在「在售」状态可用；点击行可查看商品详情与动作历史。</p>`;
}

function filteredActions() {
  return state.actions.filter(a => state.actionFilter === 'all' ? true : a.status === state.actionFilter);
}

function renderActions() {
  const rows = filteredActions();
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Execution Log</p>
      <h1>动作记录</h1>
      <p>每一次平台写操作都有幂等键、前后状态和返回码。失败分可重试与不可重试，风控类不自动重试。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-refresh>刷新</button>
    </div>
  </div>

  <div class="toolbar">
    <div class="seg" data-seg="action">
      ${[['all', '全部'], ['success', '成功'], ['failed_terminal', '失败'], ['pending', '排队']].map(([k, l]) =>
        `<button type="button" data-afilter="${k}" class="${state.actionFilter === k ? 'active' : ''}">${l}</button>`).join('')}
    </div>
    <span style="font-size:12px;color:var(--muted)">共 ${rows.length} 条</span>
  </div>

  <div class="table-wrap">
    <table>
      <thead><tr><th>动作 ID</th><th>商品</th><th>类型</th><th>触发</th><th>状态</th><th>返回码</th><th>耗时</th><th>时间</th><th style="text-align:right">操作</th></tr></thead>
      <tbody>
        ${rows.length ? rows.map(a => `
          <tr data-action="${a.id}">
            <td class="mono">${esc(a.id)}</td>
            <td><div class="cell-title"><div class="thumb">${esc((itemOf(a.itemId) || {}).cat || '—')}</div><div><strong>${esc(a.itemTitle)}</strong><span>${esc(a.itemId)}</span></div></div></td>
            <td>${a.type === 'downshelf' ? '下架' : '删除'}</td>
            <td><span class="chip plain">${a.source === 'manual' ? '手动' : a.source === 'stock_zero' ? '库存归零' : '规则'}</span></td>
            <td>${chip(ACTION_STATUS[a.status])}</td>
            <td class="mono">${esc(a.retCode)}</td>
            <td class="mono">${esc(a.cost || '—')}</td>
            <td class="mono" style="color:var(--muted)">${esc(a.time)}</td>
            <td style="text-align:right;white-space:nowrap">
              ${a.status === 'failed_terminal' && a.retCode !== 'PLATFORM_RISK'
                ? `<button class="row-btn" type="button" data-retry="${a.id}">重试</button>`
                : `<button class="row-btn" type="button" data-action-detail="${a.id}">详情</button>`}
            </td>
          </tr>`).join('') : `<tr><td colspan="9"><div class="empty"><b>没有符合条件的动作</b><p>调整筛选条件后再看。</p></div></td></tr>`}
      </tbody>
    </table>
  </div>
  <p class="footnote">重试只对网络类失败开放；风控与登录失效需要人工处理，避免把账号打得更死。</p>`;
}

function renderAudit() {
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Audit & Alerts</p>
      <h1>审计与告警</h1>
      <p>审计只追加不修改。告警未处理前会持续留在列表顶部，处理后仍保留记录。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-ack-all>全部标记已读</button>
    </div>
  </div>

  <div class="grid-2">
    <section class="panel">
      <div class="panel-head"><h3>操作流水</h3><span class="hint">最近 10 条</span></div>
      <div class="panel-body flush audit-list">
        ${state.audit.map(a => `
          <div class="audit-row">
            <span class="time">${esc(a.time)}</span>
            <div><strong style="font-weight:600">${esc(a.action)}</strong><div style="color:var(--muted);font-size:11.5px">${esc(a.detail)}</div></div>
            <span class="mono" style="color:var(--muted)">${esc(a.object)}</span>
            <span class="actor">${esc(a.actor)}</span>
          </div>`).join('')}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>告警</h3><span class="hint">${state.alerts.filter(a => !a.ack).length} 条未读</span></div>
      <div class="panel-body">
        ${state.alerts.map(a => `
          <div class="alert-item ${a.level === 'bad' ? 'bad' : ''}" style="${a.ack ? 'opacity:.45' : ''}">
            <span class="sev"></span>
            <div>
              <strong>${esc(a.title)}</strong>
              <p>${esc(a.desc)}</p>
              ${a.ack ? '<p style="color:var(--faint);margin-top:4px">已标记处理</p>' : `<button class="link-btn" style="margin-top:5px" type="button" data-ack="${a.id}">标记处理</button>`}
            </div>
            <span class="time">${esc(a.time)}</span>
          </div>`).join('')}
      </div>
    </section>
  </div>

  <p class="footnote">真实环境中审计记录应写入只追加表，并对买家标识做脱敏；本页数据为演示用。</p>`;
}

function renderUsers() {
  if (!isAdmin()) {
    return `
    <div class="page-head">
      <div>
        <p class="eyebrow">Admin</p>
        <h1>需要管理员权限</h1>
        <p>当前账号无权查看用户列表。</p>
      </div>
    </div>`;
  }
  const rows = state.users.map(u => {
    const isSelf = state.user && u.username === state.user.username;
    const roleChip = u.role === 'admin' ? '<span class="chip info">管理员</span>' : '<span class="chip plain">普通账号</span>';
    const statusChip = u.status === 'active' ? '<span class="chip on">正常</span>' : '<span class="chip bad">已停用</span>';
    let licenseChip = '<span class="chip plain">不适用</span>';
    if (u.role !== 'admin') {
      licenseChip = u.access
        ? `<span class="chip on">剩余 ${u.remainingDays} 天</span>`
        : '<span class="chip warn">已到期</span>';
    }
    return `
      <tr>
        <td>
          <div class="cell-title">
            <div class="thumb">${esc(u.username.slice(0, 1).toUpperCase())}</div>
            <div><strong>${esc(u.username)}</strong><span>#${u.id} · 创建于 ${esc(u.created_at || '—')}</span></div>
          </div>
        </td>
        <td>${roleChip}</td>
        <td>${statusChip}</td>
        <td>${licenseChip}</td>
        <td class="mono">${esc(u.role === 'admin' ? '—' : (u.expiresAt || '—'))}</td>
        <td class="mono">${esc(u.last_login_at || '—')}</td>
        <td>
          <div class="user-actions">
            ${isSelf
              ? '<span class="chip plain">当前登录</span>'
              : `<button class="ghost-action small" type="button" data-user-role="${u.id}">${u.role === 'admin' ? '设为普通' : '设为管理员'}</button>
                 <button class="ghost-action small" type="button" data-user-status="${u.id}">${u.status === 'active' ? '停用' : '启用'}</button>`}
          </div>
        </td>
      </tr>`;
  }).join('');

  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Users</p>
      <h1>用户管理</h1>
      <p>普通账号只能看到自己名下的店铺、商品与消息；管理员可查看全部并调整角色与状态。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-refresh-users>刷新</button>
    </div>
  </div>

  <div class="table-wrap">
    <table>
      <thead><tr><th>用户</th><th>角色</th><th>状态</th><th>服务</th><th>到期日</th><th>最后登录</th><th>操作</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" style="color:var(--muted)">暂无用户</td></tr>'}</tbody>
    </table>
  </div>

  <p class="footnote">用户由商店购买后首次激活产生，本系统不提供注册。停用账号会立即使其登录态失效；管理员账号由服务端 .env 固定维护。</p>`;
}

function renderMessages() {
  const serverCids = new Set((state.conversations || []).map(c => c.cid));
  // 同一会话若网页端已有完整数据，优先用网页端，避免重复
  const mobileConvs = mobileConversations().filter(c => !serverCids.has(c.cid));
  const convs = [...(state.conversations || []), ...mobileConvs];
  const accountMap = new Map();
  // 账号 ID 形如 a4，会话里的 account_id 是数字 4，统一成数字串再对齐
  state.accounts.forEach(a => accountMap.set(String(a.id).replace(/^a/, ''), a.name || `账号 ${a.id}`));
  ((state.mobile || {}).accounts || []).forEach(a => accountMap.set(`m-${a.uid}`, a.nick || a.uid));
  convs.forEach(c => {
    const key = String(c.account_id);
    if (!accountMap.has(key)) accountMap.set(key, c.account_name || `账号 ${c.account_id}`);
  });
  const scoped = state.imAccountFilter === 'all'
    ? convs
    : convs.filter(c => String(c.account_id) === state.imAccountFilter);
  const active = convs.find(c => c.cid === state.activeCid);
  const setting = active ? state.imSettings.find(s => s.account_id === active.account_id) : null;
  const unread = scoped.reduce((sum, c) => sum + (c.unread || 0), 0);
  const aiOn = state.model && state.model.enabled;

  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Customer Service</p>
      <h1>消息工作台</h1>
      <p>${scoped.length} 个会话，${unread} 条未读。自动回复优先走${aiOn ? '大模型' : '规则话术'}；议价按设置改当前买家的订单价。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-im-sync>刷新会话</button>
      <button class="primary-btn" type="button" data-goto="accounts">管理账号</button>
    </div>
  </div>

  <div class="seg account-tabs im-account-tabs">
    <button type="button" data-im-account-tab="all" class="${state.imAccountFilter === 'all' ? 'active' : ''}">全部店铺</button>
    ${Array.from(accountMap.entries()).map(([id, name]) => `<button type="button" data-im-account-tab="${esc(id)}" class="${state.imAccountFilter === id ? 'active' : ''}">${esc(name)}</button>`).join('')}
  </div>

  <div class="im-grid">
    <section class="conv-panel">
      <div class="conv-head">
        <h2>会话</h2>
        <div class="conv-head-tools">
          <span class="mono">${scoped.length}</span>
        </div>
      </div>
      <div class="conv-list">
        ${scoped.length ? scoped.map(c => convItem(c, active)).join('') : '<div class="conv-empty">该店铺还没有会话。点击「刷新会话」从闲鱼拉取真实私信。</div>'}
      </div>
    </section>
    <section class="chat-panel">
      ${active
        ? (active.mobile
          ? `<div class="chat-empty"><strong>${esc(active.peer_nick)} · ${esc(active.account_name)}</strong>
              <p>${esc(active.item_title || '该会话')}</p>
              <p>${esc(active.last_message || '暂无消息摘要')}</p>
              <p class="hint">该会话来自手机端同步，仅支持查看摘要；回复请在 App 内处理。</p></div>`
          : chatPane(active, state.messages || [], setting))
        : '<div class="chat-empty"><strong>选择一个会话</strong><p>左侧会话可按店铺筛选。选中后可查看历史消息、生成 AI 建议、人工接管或直接回复。</p></div>'}
    </section>
  </div>`;
}

function convItem(conv, active) {
  const initial = (conv.peer_nick || '?').slice(0, 1);
  const avatar = conv.item_image_url
    ? `<img class="conv-thumb" src="${esc(conv.item_image_url)}_400x400.jpg" alt="">`
    : `<span class="conv-avatar">${esc(initial)}</span>`;
  return `<button class="conv-item ${active && active.cid === conv.cid ? 'active' : ''}" type="button" data-conv="${esc(conv.cid)}" data-account="${conv.account_id}">
    ${avatar}
    <span class="conv-main">
      <span class="conv-line"><strong>${esc(conv.peer_nick)}</strong><span class="conv-time">${esc(conv.time)}</span></span>
      <span class="conv-item-title">${esc(conv.item_title || '未关联商品')}</span>
      <span class="conv-line"><span class="conv-last">${esc(conv.last_message || '暂无消息')}</span>${conv.unread ? `<span class="conv-unread">${conv.unread}</span>` : ''}</span>
      <span class="conv-account">${esc(conv.account_name)}${conv.takeover ? ' · 人工接管中' : ''}</span>
    </span>
  </button>`;
}

function chatPane(conv, messages, setting) {
  const autoOn = setting && setting.auto_reply_enabled;
  const connected = setting && setting.connected;
  const model = state.model;
  const aiOn = model && model.enabled;
  const itemPrice = conv.item_price_cents ? money(Math.round(conv.item_price_cents / 100)) : '';
  const itemHref = conv.item_id
    ? `https://www.goofish.com/item?id=${encodeURIComponent(conv.item_id)}`
    : '';
  const itemCard = (conv.item_title || conv.item_image_url)
    ? `<a class="chat-item" ${itemHref ? `href="${esc(itemHref)}" target="_blank" rel="noopener" title="在闲鱼打开商品" data-open-item="${esc(conv.item_id)}" data-item-account="${esc(conv.account_id)}"` : ''}>
        ${conv.item_image_url ? `<img class="chat-item-img" src="${esc(conv.item_image_url)}_400x400.jpg" alt="">` : '<span class="chat-item-img placeholder">商品</span>'}
        <span class="chat-item-meta"><strong>${esc(conv.item_title || '未关联商品')}</strong><span>${itemPrice ? esc(itemPrice) : '价格未同步'}</span></span>
        ${itemHref ? '<span class="chat-item-open">查看 ↗</span>' : ''}
      </a>`
    : '';
  return `
  <div class="chat-head">
    <div>
      <strong>${esc(conv.peer_nick)}</strong>
      <span class="chat-sub">${esc(conv.account_name)}${conv.item_id ? ' · 商品 ' + esc(conv.item_id) : ''}</span>
    </div>
    <div class="chat-tools">
      <label class="im-toggle"><input type="checkbox" id="imAutoReply" ${autoOn ? 'checked' : ''}> 自动回复</label>
      <button class="ghost-action small" type="button" data-refresh-messages>刷新消息</button>
      <button class="ghost-action small" type="button" data-suggest>AI 建议</button>
      <button class="ghost-action small" type="button" data-takeover="${conv.takeover ? '0' : '1'}">${conv.takeover ? '恢复自动回复' : '人工接管'}</button>
      <span class="im-status ${aiOn ? 'on' : ''}">${aiOn ? `DeepSeek · ${esc(model.model)}` : '规则话术'}</span>
      <span class="im-status ${connected ? 'on' : ''}">${connected ? '长连在线' : '未连接'}</span>
    </div>
  </div>
  ${itemCard}
  <div class="chat-body" id="chatBody">
    ${messages.length ? messages.map(chatBubble).join('') : '<div class="chat-empty small">还没有消息记录</div>'}
  </div>
  ${draftCard(state.activeDraft)}
  <form class="chat-composer" id="composer">
    <textarea id="chatInput" rows="2" placeholder="输入回复，Enter 发送，Shift+Enter 换行"></textarea>
    <button class="primary-btn" type="submit">发送</button>
  </form>`;
}

function draftCard(draft) {
  if (!draft) return '';
  const suggested = draft.suggested_price_cents ? money(Math.round(draft.suggested_price_cents / 100)) : '';
  const floor = draft.floor_price_cents ? money(Math.round(draft.floor_price_cents / 100)) : '';
  const tag = draft.intent === 'bargain' ? '议价建议' : 'AI 回复建议';
  return `<div class="draft-card">
    <div class="draft-head">
      <span class="draft-tag">${tag}</span>
      <span class="draft-source">${draft.source === 'llm' ? 'DeepSeek' : '规则话术'}</span>
      ${suggested ? `<span class="draft-price">建议价 ${suggested}${floor ? ` · 底价 ${floor}` : ''}</span>` : ''}
    </div>
    <div class="draft-text">${esc(draft.reply)}</div>
    ${draft.reason ? `<div class="draft-reason">${esc(draft.reason)}</div>` : ''}
    <div class="draft-actions">
      <button class="primary-btn small" type="button" data-draft-send="${draft.id}">发送</button>
      <button class="ghost-action small" type="button" data-draft-ignore="${draft.id}">忽略</button>
      <span class="draft-note">仅建议，确认后才发送，不会自动改价</span>
    </div>
  </div>`;
}

const EMOJI_MAP = {
  '尊嘟假嘟': '🥺', '捂脸哭': '😭', '笑哭': '😂', '大笑': '😄', '微笑': '🙂', '偷笑': '🤭',
  '捂脸': '🤦', '赞': '👍', '强': '👍', '爱心': '❤️', '狗头': '🐶', '无语': '😑',
  '惊讶': '😮', '难过': '😔', '生气': '😠', '哭': '😭', '害羞': '😊', '疑问': '❓',
  '白眼': '🙄', '打脸': '🫣', '吐了': '🤮', '呲牙': '😁', '机智': '🤓', '来看我': '👀',
  '比心': '🫶', '鼓掌': '👏', '祈祷': '🙏', '玫瑰': '🌹', '咖啡': '☕', '裂开': '💔',
};

function renderText(text) {
  return esc(text).replace(/\[([^\[\]]{1,10})\]/g, (match, name) => {
    const emoji = EMOJI_MAP[name];
    return emoji ? `<span class="msg-emoji" title="${esc(name)}">${emoji}</span>` : esc(name);
  });
}

function chatBubble(message) {
  const out = message.direction === 'out';
  const image = message.msg_type === 'image' && message.image_url
    ? `<a href="${esc(message.image_url)}" target="_blank" rel="noopener"><img class="bubble-image" src="${esc(message.image_url)}" alt="图片消息"></a>`
    : `<div class="bubble-text">${renderText(message.content)}</div>`;
  return `<div class="bubble-row ${out ? 'out' : ''}">
    <div class="bubble ${out ? 'out' : ''}">
      ${message.auto_reply ? '<span class="bubble-tag">自动回复</span>' : ''}
      ${image}
      <div class="bubble-time">${esc(message.time)}</div>
    </div>
  </div>`;
}

/* ---------------- 设置页 ---------------- */
const REPLY_MODES = [
  ['auto', '自动（模型优先）', '大模型可用时用模型，失败或未配置 Key 时回退规则话术'],
  ['rule', '仅规则话术', '完全离线，只按关键词规则回复，不调用模型'],
  ['llm', '仅大模型', '只调用模型；模型不可用时不自动回复']
];

function modeLabel(mode) {
  const hit = REPLY_MODES.find(m => m[0] === mode);
  return hit ? hit[1] : '自动（模型优先）';
}

function watchTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function watchPriceRange(w) {
  const min = w.min_price == null ? null : Number(w.min_price);
  const max = w.max_price == null ? null : Number(w.max_price);
  if (min == null && max == null) return '不限';
  if (min == null) return `≤ ${money(max)}`;
  if (max == null) return `≥ ${money(min)}`;
  return `${money(min)} ~ ${money(max)}`;
}

function watchItemCard(item) {
  const image = item.image_url ? String(item.image_url).replace(/^http:\/\//, 'https://') : '';
  return `<a class="account-card" href="${esc(item.item_url || '#')}" target="_blank" rel="noreferrer" style="text-decoration:none;display:block">
    <div class="cell-title" style="position:relative;z-index:1;min-width:0">
      ${image ? `<img class="thumb-img" src="${esc(image)}" alt="" loading="lazy">` : '<div class="thumb">闲鱼</div>'}
      <div style="min-width:0">
        <strong style="max-width:100%" title="${esc(item.title)}">${esc(item.title)}</strong>
        <span>${esc(item.seller_nick || '匿名卖家')}${item.area ? ' · ' + esc(item.area) : ''}</span>
      </div>
    </div>
    <div style="position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px">
      <span class="price">${item.price == null ? '价格待定' : money(item.price)}</span>
      <span class="hint" style="color:var(--faint)">${esc(watchTime(item.found_at))}</span>
    </div>
  </a>`;
}

/* ---------------- 发现新品 ---------------- */
function discoverPriceText(value) {
  return value == null || Number.isNaN(Number(value)) ? '价格待定' : money(value);
}

function discoverIsWatched(item) {
  if (!item) return false;
  if (item.watched) return true;
  return (state.watchlist || []).some(w => String(w.item_id) === String(item.item_id));
}

function discoverCard(item) {
  const image = item.image_url ? String(item.image_url).replace(/^http:\/\//, 'https://') : '';
  const watched = discoverIsWatched(item);
  return `<div class="account-card" style="display:block">
    <div class="cell-title" style="position:relative;z-index:1;min-width:0">
      ${image ? `<img class="thumb-img" src="${esc(image)}" alt="" loading="lazy">` : '<div class="thumb">闲鱼</div>'}
      <div style="min-width:0">
        <strong style="max-width:100%" title="${esc(item.title)}">${esc(item.title)}</strong>
        <span>${esc(item.seller_nick || '匿名卖家')}${item.area ? ' · ' + esc(item.area) : ''}</span>
      </div>
    </div>
    <div style="position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px">
      <span class="price">${discoverPriceText(item.price)}</span>
      ${item.keyword ? `<span class="chip plain">${esc(item.keyword)}</span>` : ''}
    </div>
    <div style="position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px">
      <span class="hint" style="color:${watched ? 'var(--brand)' : 'var(--faint)'}">${watched ? '已关注' : esc(watchTime(item.found_at))}</span>
      <span style="display:flex;gap:8px">
        ${watched
          ? `<button class="ghost-action small" type="button" data-discover-unwatch="${esc(item.item_id)}" style="color:var(--brand);border-color:var(--brand-line)">已关注</button>`
          : `<button class="ghost-action small" type="button" data-discover-watch="${esc(item.item_id)}">加入关注</button>`}
        <button class="ghost-action small" type="button" data-discover-open="${esc(item.item_id)}">查看详情</button>
      </span>
    </div>
  </div>`;
}

function discoverWatchCard(item) {
  const image = item.image_url ? String(item.image_url).replace(/^http:\/\//, 'https://') : '';
  const pct = item.change_percent == null ? null : Number(item.change_percent);
  const pctColor = pct == null ? 'var(--muted)' : pct > 0 ? 'var(--rust)' : pct < 0 ? 'var(--brand)' : 'var(--muted)';
  const pctText = pct == null ? '暂无涨跌' : `较首次 ${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
  const points = Array.isArray(item.price_points) ? item.price_points.length : (Number(item.price_points) || 0);
  return `<div class="account-card" style="display:block">
    <div class="cell-title" style="position:relative;z-index:1;min-width:0">
      ${image ? `<img class="thumb-img" src="${esc(image)}" alt="" loading="lazy">` : '<div class="thumb">闲鱼</div>'}
      <div style="min-width:0">
        <strong style="max-width:100%" title="${esc(item.title)}">${esc(item.title)}</strong>
        <span>${esc(item.seller_nick || '匿名卖家')}${item.area ? ' · ' + esc(item.area) : ''}</span>
      </div>
    </div>
    <div style="position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px">
      <span class="price">${discoverPriceText(item.price)}</span>
      <span class="mono" style="font-size:12px;color:${pctColor}">${pctText}</span>
    </div>
    <div style="position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px">
      <span class="hint" style="color:var(--faint)">价格记录 ${points} 点</span>
      <button class="ghost-action small" type="button" data-discover-open="${esc(item.item_id)}">查看详情</button>
    </div>
  </div>`;
}

function discoverPriceChart(prices) {
  const pts = (prices || [])
    .map(p => ({ price: Number(p.price), at: p.at }))
    .filter(p => Number.isFinite(p.price));
  if (pts.length < 2) {
    return '<div class="empty" style="padding:34px 12px"><b>暂无足够价格记录</b><p>等待下次扫描后，这里会显示价格曲线。</p></div>';
  }
  const W = 620, H = 200, L = 52, R = 24, T = 24, B = 30;
  const values = pts.map(p => p.price);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const min = rawMin === rawMax ? rawMin - 1 : rawMin;
  const max = rawMin === rawMax ? rawMax + 1 : rawMax;
  const x = i => L + (W - L - R) * (i / (pts.length - 1));
  const y = v => T + (H - T - B) * (1 - (v - min) / (max - min));
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.price).toFixed(1)}" r="3" fill="#0f6b3f"/>`).join('');
  const highIdx = values.indexOf(rawMax);
  const lowIdx = values.indexOf(rawMin);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="价格历史曲线">
    <line x1="${L}" y1="${y(rawMax).toFixed(1)}" x2="${W - R}" y2="${y(rawMax).toFixed(1)}" stroke="#eaeae1" stroke-dasharray="3 4"/>
    <line x1="${L}" y1="${y(rawMin).toFixed(1)}" x2="${W - R}" y2="${y(rawMin).toFixed(1)}" stroke="#eaeae1" stroke-dasharray="3 4"/>
    <text x="${L - 8}" y="${y(rawMax).toFixed(1)}" text-anchor="end" dominant-baseline="middle" font-size="10" fill="#9a9b92">¥${rawMax}</text>
    <text x="${L - 8}" y="${y(rawMin).toFixed(1)}" text-anchor="end" dominant-baseline="middle" font-size="10" fill="#9a9b92">¥${rawMin}</text>
    <polyline points="${line}" fill="none" stroke="#0f6b3f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    <text x="${x(highIdx).toFixed(1)}" y="${(y(rawMax) - 9).toFixed(1)}" text-anchor="middle" font-size="10" fill="#9c2b1a">最高 ¥${rawMax}</text>
    <text x="${x(lowIdx).toFixed(1)}" y="${(y(rawMin) + 16).toFixed(1)}" text-anchor="middle" font-size="10" fill="#0f6b3f">最低 ¥${rawMin}</text>
    <text x="${L}" y="${H - 8}" text-anchor="start" font-size="10" fill="#9a9b92">${esc(watchTime(pts[0].at))}</text>
    <text x="${W - R}" y="${H - 8}" text-anchor="end" font-size="10" fill="#9a9b92">${esc(watchTime(pts[pts.length - 1].at))}</text>
  </svg>`;
}

function discoverChatList() {
  const messages = state.discoverChats || [];
  if (!messages.length) return '<div class="chat-empty small">还没有对话记录，直接给卖家留言吧</div>';
  return messages.map(message => {
    const out = message.direction === 'out';
    const pending = out && message.status === 'pending';
    const failed = out && message.status === 'failed';
    const time = pending ? '发送中…' : failed ? '发送失败' : esc(watchTime(message.created_at));
    return `<div class="bubble-row ${out ? 'out' : ''}">
      <div class="bubble ${out ? 'out' : ''}">
        <div class="bubble-text">${esc(message.text)}</div>
        <div class="bubble-time"${failed ? ' style="color:var(--rust)"' : ''}>${time}</div>
      </div>
    </div>`;
  }).join('');
}

function renderDiscover() {
  if (state.discoverDetail) return renderDiscoverDetail();
  const items = state.discoverItems || [];
  const watchItems = state.watchlist || [];
  const tab = state.discoverTab === 'watch' ? 'watch' : 'feed';
  const keywords = (state.watches || []).map(w => w.keyword).filter(Boolean);
  const rows = tab === 'watch' ? watchItems : items;
  const emptyHtml = tab === 'watch'
    ? '<div class="empty"><b>关注列表为空</b><p>在「发现新品」里点「加入关注」，即可追踪价格变化。</p></div>'
    : `<div class="empty"><b>还没有发现商品</b><p>${keywords.length ? '换个关键词，或等待下一次自动扫描。' : '先到「设置 · 新品监控」添加关键词，系统会每 10 分钟自动扫描一次。'}</p></div>`;
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Discover</p>
      <h1>发现新品</h1>
      <p>监控关键词搜到的其他卖家新商品，可加入关注、看价格曲线、直接和卖家聊。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-discover-refresh>刷新</button>
    </div>
  </div>

  <div class="toolbar">
    <div class="seg">
      <button type="button" data-discover-tab="feed" class="${tab === 'feed' ? 'active' : ''}">发现新品（${items.length}）</button>
      <button type="button" data-discover-tab="watch" class="${tab === 'watch' ? 'active' : ''}">关注列表（${watchItems.length}）</button>
    </div>
    <label class="hint" style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted)">
      关键词
      <select id="discoverKeywordFilter" style="border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface);font:inherit;font-size:12.5px;color:var(--ink)">
        <option value="">全部关键词</option>
        ${keywords.map(k => `<option value="${esc(k)}" ${k === state.discoverKeyword ? 'selected' : ''}>${esc(k)}</option>`).join('')}
      </select>
    </label>
  </div>

  ${rows.length
    ? `<div class="account-grid">${rows.map(tab === 'watch' ? discoverWatchCard : discoverCard).join('')}</div>`
    : emptyHtml}
  `;
}

function renderDiscoverDetail() {
  const item = state.discoverDetail || {};
  const images = (Array.isArray(item.images) ? item.images : []).filter(Boolean);
  if (!images.length && item.image_url) images.push(item.image_url);
  const mainImage = images[0] ? String(images[0]).replace(/^http:\/\//, 'https://') : '';
  const thumbs = images.slice(0, 8).map(src =>
    `<img src="${esc(String(src).replace(/^http:\/\//, 'https://'))}" alt="" loading="lazy" style="width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid var(--line);background:var(--surface-2)">`
  ).join('');
  const watched = discoverIsWatched(item);
  const canChat = !!item.seller_id;
  const prices = Array.isArray(item.prices) ? item.prices : [];
  const seller = item.seller_nick || '匿名卖家';
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Discover · Detail</p>
      <h1>商品详情</h1>
      <p>查看商品信息与价格历史，也可以直接和卖家沟通。</p>
    </div>
    <div class="page-actions">
      <button class="ghost-action" type="button" data-discover-back>← 返回发现新品</button>
    </div>
  </div>

  <div class="grid-2">
    <div style="display:flex;flex-direction:column;gap:18px">
      <section class="panel">
        <div class="panel-head"><h3>商品信息</h3><span class="hint">${esc(item.keyword || '未标注关键词')}</span></div>
        <div class="panel-body">
          ${mainImage
            ? `<img src="${esc(mainImage)}" alt="" style="width:100%;max-height:340px;object-fit:contain;border-radius:12px;background:var(--surface-2);display:block">`
            : '<div class="empty" style="padding:40px 12px"><b>暂无商品图片</b><p>等待手机端重新扫描。</p></div>'}
          ${thumbs ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${thumbs}</div>` : ''}
          <h2 style="margin:16px 0 8px;font-size:17px;line-height:1.4">${esc(item.title || '未命名商品')}</h2>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="price" style="font-size:17px">${discoverPriceText(item.price)}</span>
            <span class="chip ${watched ? 'on' : 'plain'}">${watched ? '已关注' : '未关注'}</span>
            ${item.keyword ? `<span class="chip plain">${esc(item.keyword)}</span>` : ''}
          </div>
          <p class="hint" style="margin:8px 0 0;color:var(--muted)">卖家 ${esc(seller)}${item.area ? ' · ' + esc(item.area) : ''}${item.found_at ? ' · 发现于 ' + esc(watchTime(item.found_at)) : ''}</p>
          ${item.description ? `<p style="white-space:pre-wrap;word-break:break-word;margin:14px 0 0;font-size:13.5px;line-height:1.6;color:var(--ink-soft)">${esc(item.description)}</p>` : '<p class="hint" style="margin:14px 0 0;color:var(--faint)">卖家没有填写商品描述。</p>'}
          <div class="form-actions" style="display:flex;gap:9px;flex-wrap:wrap;margin-top:16px">
            ${watched
              ? `<button class="ghost-action small" type="button" data-discover-unwatch="${esc(item.item_id)}" style="color:var(--brand);border-color:var(--brand-line)">已关注</button>`
              : `<button class="ghost-action small" type="button" data-discover-watch="${esc(item.item_id)}">加入关注</button>`}
            ${item.item_url ? `<a class="ghost-action small" href="${esc(item.item_url)}" target="_blank" rel="noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">查看原商品 ↗</a>` : ''}
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h3>价格历史</h3><span class="hint">${prices.length} 条记录</span></div>
        <div class="panel-body">${discoverPriceChart(prices)}</div>
      </section>
    </div>

    <section class="panel" style="display:flex;flex-direction:column">
      <div class="panel-head"><h3>和卖家聊聊</h3><span class="hint">${esc(seller)}</span></div>
      <div class="panel-body" style="padding:0;display:flex;flex-direction:column">
        <div class="chat-body" id="discoverChatBody" style="min-height:220px;max-height:360px;overflow-y:auto">${discoverChatList()}</div>
        ${canChat ? '' : '<p class="hint" style="padding:0 16px 10px;color:var(--amber)">等手机 App 重新扫描该商品后即可对话</p>'}
        <form class="chat-composer" id="discoverChatForm" style="padding:12px 16px">
          <textarea id="discoverChatText" rows="2" placeholder="${canChat ? '输入想和卖家说的话' : '缺少卖家信息，暂时无法发送'}" ${canChat ? '' : 'disabled'}></textarea>
          <button class="primary-btn" type="submit" ${canChat ? '' : 'disabled'}>发送</button>
        </form>
      </div>
    </section>
  </div>
  `;
}

async function refreshDiscoverItems() {
  const kw = state.discoverKeyword || '';
  const data = await apiFetch(`/discover/items?limit=60${kw ? '&keyword=' + encodeURIComponent(kw) : ''}`);
  state.discoverItems = (data && data.items) || [];
}

async function refreshDiscoverData() {
  const [feed, watchlist] = await Promise.all([
    apiFetch(`/discover/items?limit=60${state.discoverKeyword ? '&keyword=' + encodeURIComponent(state.discoverKeyword) : ''}`),
    apiFetch('/discover/watchlist')
  ]);
  state.discoverItems = (feed && feed.items) || [];
  state.watchlist = (watchlist && watchlist.items) || [];
}

async function setDiscoverKeyword(value) {
  state.discoverKeyword = value;
  try {
    await refreshDiscoverItems();
    render();
  } catch (err) {
    toast('筛选失败：' + err.message);
  }
}

async function toggleDiscoverWatch(itemId, watch) {
  try {
    if (watch) await apiFetch('/discover/watch', { method: 'POST', body: JSON.stringify({ item_id: itemId }) });
    else await apiFetch(`/discover/watch/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
    if (state.discoverDetail && String(state.discoverDetail.item_id) === String(itemId)) {
      state.discoverDetail = { ...state.discoverDetail, watched: watch };
    }
    await refreshDiscoverData();
    render();
    toast(watch ? '已加入关注' : '已取消关注');
  } catch (err) {
    toast((watch ? '关注' : '取消关注') + '失败：' + err.message);
  }
}

async function openDiscoverItem(itemId) {
  try {
    const detail = await apiFetch(`/discover/items/${encodeURIComponent(itemId)}`);
    state.discoverDetail = { ...detail, item_id: (detail && detail.item_id) || itemId };
    state.discoverChats = [];
    render();
  } catch (err) {
    toast('加载详情失败：' + err.message);
  }
}

function closeDiscoverDetail() {
  state.discoverDetail = null;
  state.discoverChats = [];
  stopDiscoverChatPolling();
  render();
}

function stopDiscoverChatPolling() {
  if (state.discoverChatTimer) {
    clearInterval(state.discoverChatTimer);
    state.discoverChatTimer = null;
  }
}

function startDiscoverChatPolling(itemId) {
  stopDiscoverChatPolling();
  state.discoverChatTimer = setInterval(() => loadDiscoverChats(itemId), 5000);
}

function updateDiscoverChatBody() {
  const body = $('#discoverChatBody');
  if (!body) return;
  body.innerHTML = discoverChatList();
  body.scrollTop = body.scrollHeight;
}

async function loadDiscoverChats(itemId) {
  const id = itemId || (state.discoverDetail && state.discoverDetail.item_id);
  if (!id) return;
  try {
    const data = await apiFetch(`/discover/chats?item_id=${encodeURIComponent(id)}&since=0`);
    if (!state.discoverDetail || String(state.discoverDetail.item_id) !== String(id)) return;
    state.discoverChats = (data && data.messages) || [];
    updateDiscoverChatBody();
  } catch (err) {
    console.warn('聊天记录刷新失败：', err.message);
  }
}

async function submitDiscoverChat(e) {
  e.preventDefault();
  const item = state.discoverDetail;
  if (!item) return;
  if (!item.seller_id) return toast('缺少卖家信息，暂时无法发送');
  const input = $('#discoverChatText');
  const text = input ? input.value.trim() : '';
  if (!text) return;
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await apiFetch('/discover/chats', { method: 'POST', body: JSON.stringify({ item_id: item.item_id, text }) });
    if (input) input.value = '';
    await loadDiscoverChats(item.item_id);
  } catch (err) {
    toast('发送失败：' + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderSettings() {
  const s = state.settings;
  if (!s) {
    return `<div class="page-head"><div><p class="eyebrow">Settings</p><h1>设置</h1><p>设置加载失败，请确认后端已启动后刷新页面。</p></div></div>`;
  }
  const llm = s.llm || {};
  const pc = state.payConfig || {};
  const priceYuan = pid => {
    const plan = (pc.plans || []).find(p => p.id === pid);
    return plan ? (plan.priceCents / 100).toFixed(2) : '';
  };
  const rules = state.rules || [];
  const watches = state.watches || [];
  const watchItems = state.watchItems || [];
  return `
  <div class="page-head">
    <div>
      <p class="eyebrow">Settings</p>
      <h1>设置</h1>
      <p>回复引擎、大模型与议价底价统一在这里配置，保存后立即生效，无需重启服务。</p>
    </div>
    <div class="page-actions">
      <span class="im-status ${llm.enabled ? 'on' : ''}">${llm.enabled ? '模型已配置' : '未配置模型'}</span>
      <span class="im-status ${s.reply_mode !== 'rule' ? 'on' : ''}">${esc(modeLabel(s.reply_mode))}</span>
    </div>
  </div>

  <div class="settings-grid">
    <section class="panel">
      <div class="panel-head"><h3>回复引擎</h3><span class="hint">点击即保存</span></div>
      <div class="panel-body">
        <div class="mode-list">
          ${REPLY_MODES.map(([value, label, desc]) => `<button class="mode-item ${s.reply_mode === value ? 'active' : ''}" type="button" data-reply-mode="${value}">
            <strong>${label}</strong><span>${desc}</span>
          </button>`).join('')}
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>自动回复策略</h3><span class="hint">避免每条都回</span></div>
      <div class="panel-body">
        <form id="replyPolicyForm">
          <div class="field-row">
            <div class="field"><label for="replyDelay">合并等待（秒）</label><input type="text" id="replyDelay" value="${esc(s.reply_delay_seconds)}"></div>
            <div class="field"><label for="replyMaxChars">回复字数上限</label><input type="text" id="replyMaxChars" value="${esc(s.reply_max_chars)}"></div>
          </div>
          <label class="im-toggle"><input type="checkbox" id="replySkipSmalltalk" ${s.reply_skip_smalltalk ? 'checked' : ''}> 忽略寒暄/确认类消息（嗯、好的、谢谢等）</label>
          <label class="im-toggle"><input type="checkbox" id="autoPriceChange" ${s.auto_price_change ? 'checked' : ''}> 允许模型自动改订单价（买家拍下后，按商定价改该笔待付款订单，不动商品统一售价）</label>
          <p class="hint">连续多条消息只等待最后一次之后回复一次，最短 5 秒；回复会按字数上限自动精简。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存回复策略</button></div>
        </form>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>自提地址</h3><span class="hint">按店铺分别发送</span></div>
      <div class="panel-body">
        <form id="pickupForm">
          ${(state.accounts || []).length
            ? (state.accounts || []).map(a => `<div class="field">
                <label for="pickup-${a.id}">${esc(a.name)}</label>
                <input type="text" id="pickup-${a.id}" data-pickup-account="${a.id}" value="${esc((s.pickup_addresses || {})[a.id] || '')}" placeholder="自提地址：区 + 街道，例如 浦东新区 张江路 88 号">
              </div>`).join('')
            : '<p class="hint">还没有接入店铺账号。</p>'}
          <p class="hint">买家在对话里问地址、位置或怎么走时，会发送该会话所属店铺的地址，并提示用高德/百度地图搜索导航（闲鱼不支持打开站外链接）。未填写时不会编造，只回复确认后告知。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存自提地址</button></div>
        </form>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>每日自动擦亮</h3><span class="hint">提升在售商品曝光</span></div>
      <div class="panel-body">
        <form id="polishForm">
          <label class="im-toggle"><input type="checkbox" id="autoPolishEnabled" ${s.auto_polish_enabled ? 'checked' : ''}> 每天自动擦亮所有在线店铺的在售商品</label>
          <div class="field"><label for="autoPolishTime">执行时间（HH:MM）</label><input type="text" id="autoPolishTime" value="${esc(s.auto_polish_time || '09:00')}" placeholder="09:00"></div>
          <p class="hint">每件商品每天只能擦亮一次，重复执行会自动跳过；账号不在线时不会触发。也可以随时在「账号接入」手动擦亮。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存擦亮设置</button></div>
        </form>
      </div>
    </section>

    <section class="panel wide">
      <div class="panel-head"><h3>新品监控</h3><span class="hint">关键词 + 最新发布</span></div>
      <div class="panel-body">
        <form id="watchForm">
          <div class="field"><label for="watchKeyword">关键词</label><input type="text" id="watchKeyword" placeholder="例如：单反 / 富士 XT4"></div>
          <div class="field-row">
            <div class="field"><label for="watchMin">最低价（元）</label><input type="text" id="watchMin" placeholder="可不填"></div>
            <div class="field"><label for="watchMax">最高价（元）</label><input type="text" id="watchMax" placeholder="可不填"></div>
            <div class="field"><label for="watchDays">发布时间</label>
              <select id="watchDays">
                <option value="1" selected>1 天内</option>
                <option value="3">3 天内</option>
                <option value="7">7 天内</option>
                <option value="14">14 天内</option>
              </select>
            </div>
          </div>
          <p class="hint">使用在线店铺的登录态搜索，每 10 分钟自动扫描一次，最多 5 个关键词。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">添加监控</button></div>
        </form>

        ${watches.length ? `<div class="table-wrap" style="margin-top:16px">
          <table>
            <thead><tr><th>关键词</th><th>价格区间</th><th>发布时间</th><th>商品数</th><th>最后扫描</th><th style="text-align:right">操作</th></tr></thead>
            <tbody>
              ${watches.map(w => `<tr>
                <td><strong>${esc(w.keyword)}</strong></td>
                <td class="mono">${esc(watchPriceRange(w))}</td>
                <td>${Number(w.publish_days) || 1} 天内</td>
                <td class="mono">${Number(w.item_count) || 0}</td>
                <td class="mono" style="color:var(--muted)">${esc(watchTime(w.last_scan_at))}</td>
                <td style="text-align:right;white-space:nowrap">
                  <button class="ghost-action small" type="button" data-watch-scan="${w.id}">立即扫描</button>
                  <button class="ghost-action small" type="button" data-watch-toggle="${w.id}">${w.enabled ? '暂停' : '启用'}</button>
                  <button class="ghost-action small" type="button" data-watch-delete="${w.id}">删除</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>` : '<p class="hint" style="margin-top:16px">还没有添加监控关键词。</p>'}

        <p class="hint" style="margin:18px 0 10px">最近发现商品${watchItems.length ? `（${watchItems.length}）` : ''}</p>
        ${watchItems.length
          ? `<div class="account-grid">${watchItems.map(watchItemCard).join('')}</div>`
          : '<div class="empty"><b>还没有发现新商品</b><p>添加关键词后，系统会每 10 分钟自动扫描一次。</p></div>'}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>DeepSeek 大模型</h3><span class="hint">${llm.api_key_set ? '已保存 ' + esc(llm.api_key_mask) : '未配置 Key'}</span></div>
      <div class="panel-body">
        <form id="llmForm">
          <div class="field">
            <label for="llmApiKey">API Key</label>
            <input type="password" id="llmApiKey" autocomplete="off" placeholder="${llm.api_key_set ? '留空则不修改已保存的 Key' : 'sk-...'}">
          </div>
          <div class="field-row">
            <div class="field"><label for="llmBaseUrl">Base URL</label><input type="text" id="llmBaseUrl" value="${esc(llm.base_url)}"></div>
            <div class="field"><label for="llmModel">模型</label><input type="text" id="llmModel" value="${esc(llm.model)}"></div>
            <div class="field"><label for="llmTimeout">超时（秒）</label><input type="text" id="llmTimeout" value="${esc(llm.timeout)}"></div>
          </div>
          <p class="hint">Key 按账号隔离，只有你自己可用；留空表示沿用当前已保存的 Key，点「清除 API Key」则不再使用。未配置 Key 时按上方所选引擎回退到规则话术。</p>
          <div class="form-actions">
            <button class="primary-btn" type="submit">保存模型配置</button>
            ${llm.api_key_set ? '<button class="ghost-action small" type="button" data-clear-key>清除 API Key</button>' : ''}
          </div>
        </form>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h3>价格与议价</h3><span class="hint">默认底价 = 售价 × 比例</span></div>
      <div class="panel-body">
        <form id="priceForm">
          <div class="field">
            <label for="floorRatio">默认底价比例（%）</label>
            <input type="text" id="floorRatio" value="${esc(s.floor_ratio_percent)}">
          </div>
          <p class="hint">商品已单独设置底价时以商品底价为准；模型建议价不会低于底价，也不会高于售价。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存价格策略</button></div>
        </form>
      </div>
    </section>

    ${isAdmin() ? `
    <section class="panel">
      <div class="panel-head"><h3>账号接入与 App 下载</h3><span class="hint">仅管理员可见</span></div>
      <div class="panel-body">
        <form id="connectSettingForm">
          <label class="im-toggle"><input type="checkbox" id="webConnectEnabled" ${s.web_connect_enabled ? 'checked' : ''}> 允许网页端扫码接入账号</label>
          <div class="field"><label for="appDownloadUrl">App 客户端下载地址</label><input id="appDownloadUrl" type="text" value="${esc(s.app_download_url || '')}" placeholder="${esc(APP_DOWNLOAD_URL || 'https://your-domain.com/download/xianyu-keeper.apk')}"></div>
          <p class="hint">关闭后网页端不再提供扫码接入（含重新扫码），账号接入页会展示 App 下载入口；下载地址留空则不显示下载按钮。已接入账号的保活与网页管理不受影响。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存接入设置</button></div>
        </form>
      </div>
    </section>` : ''}

    ${isAdmin() ? `
    <section class="panel">
      <div class="panel-head"><h3>开放注册</h3><span class="hint">仅管理员可见</span></div>
      <div class="panel-body">
        <form id="registerSettingForm">
          <label class="im-toggle"><input type="checkbox" id="openRegistration" ${s.open_registration ? 'checked' : ''}> 开放注册（新用户注册即赠送 7 天试用）</label>
          <p class="hint">开启后登录页会显示注册入口，并隐藏「首次使用请先激活」「本系统不提供注册」和「首次激活」等文案；关闭后恢复原激活流程。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存注册设置</button></div>
        </form>
      </div>
    </section>` : ''}

    ${isAdmin() ? `
    <section class="panel wide">
      <div class="panel-head"><h3>微信支付与套餐</h3><span class="hint">${pc.configured ? '已配置' : '未配置'}</span></div>
      <div class="panel-body">
        <form id="payConfigForm">
          <label class="im-toggle"><input type="checkbox" id="payEnabled" ${pc.enabled ? 'checked' : ''}> 启用微信扫码支付（Native）</label>
          <div class="field-row">
            <div class="field"><label for="payAppId">AppID</label><input id="payAppId" type="text" value="${esc(pc.appId || '')}"></div>
            <div class="field"><label for="payMchId">商户号</label><input id="payMchId" type="text" value="${esc(pc.mchId || '')}"></div>
            <div class="field"><label for="paySerialNo">证书序列号</label><input id="paySerialNo" type="text" value="${esc(pc.serialNo || '')}"></div>
          </div>
          <div class="field"><label for="payNotifyUrl">支付回调地址</label><input id="payNotifyUrl" type="text" value="${esc(pc.notifyUrl || '')}" placeholder="https://你的域名/api/billing/notify"></div>
          <div class="field"><label for="payPrivateKey">商户私钥（apiclient_key.pem）</label><textarea id="payPrivateKey" rows="4" placeholder="${pc.privateKeySet ? '已保存，留空表示不修改' : '粘贴私钥内容'}"></textarea></div>
          <div class="field-row">
            <div class="field"><label for="payApiV3Key">APIv3 Key</label><input id="payApiV3Key" type="password" autocomplete="off" placeholder="${pc.apiV3KeySet ? '已保存，留空表示不修改' : '32 位 APIv3 Key'}"></div>
            <div class="field"><label for="payPlatformKey">平台公钥 / 证书</label><textarea id="payPlatformKey" rows="3" placeholder="${pc.platformPublicKeySet ? '已保存，留空表示不修改' : '粘贴平台证书或公钥'}"></textarea></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="priceMonth">月卡价格（元）</label><input id="priceMonth" type="number" step="0.01" min="0" value="${priceYuan('month')}"></div>
            <div class="field"><label for="priceQuarter">季卡价格（元）</label><input id="priceQuarter" type="number" step="0.01" min="0" value="${priceYuan('quarter')}"></div>
            <div class="field"><label for="priceYear">年卡价格（元）</label><input id="priceYear" type="number" step="0.01" min="0" value="${priceYuan('year')}"></div>
          </div>
          <div class="field"><label for="payAdminPassword">管理员密码（二次校验）</label><input id="payAdminPassword" type="password" autocomplete="current-password" placeholder="修改支付设置需要再次输入当前密码"></div>
          <p class="hint">与 shop.it100.ren 共用同一套微信商户参数；私钥和 APIv3 Key 只保存在本机数据库，不会在页面回显。回调地址需为外网可访问的 https 地址。</p>
          <div class="form-actions"><button class="primary-btn" type="submit">保存支付设置</button></div>
        </form>
      </div>
    </section>` : ''}

    <section class="panel wide">
      <div class="panel-head"><h3>规则话术</h3><span class="hint">关键词用英文逗号分隔，支持 {title} / {price}</span></div>
      <div class="panel-body">
        ${rules.length ? rules.map(ruleEditor).join('') : '<p class="hint">还没有规则话术。</p>'}
      </div>
    </section>
  </div>
  <p class="footnote">API Key 按账号隔离，仅保存在服务端数据库，接口只返回脱敏片段；模型不可用时按所选引擎自动降级到规则话术。</p>`;
}

function ruleEditor(rule) {
  return `<div class="rule-row">
    <div class="rule-line">
      <strong>${esc(rule.name || '规则 ' + rule.id)}</strong>
      <label class="im-toggle"><input type="checkbox" data-rule-enabled="${rule.id}" ${rule.enabled ? 'checked' : ''}> 启用</label>
      <span class="rule-priority">优先级 ${rule.priority}</span>
    </div>
    <div class="field"><label>关键词</label><input type="text" id="ruleKeywords-${rule.id}" value="${esc(rule.keywords)}"></div>
    <div class="field"><label>回复</label><textarea id="ruleReply-${rule.id}" rows="2">${esc(rule.reply)}</textarea></div>
    <div class="form-actions"><button class="ghost-action small" type="button" data-rule-save="${rule.id}">保存规则</button></div>
  </div>`;
}

/* ---------------- 抽屉 ---------------- */
function openDrawer(kind, id) {
  state.drawer = { kind, id };
  renderDrawer();
  $('#scrim').hidden = false;
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
}

function closeDrawer() {
  state.drawer = null;
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#scrim').hidden = true;
}

function renderDrawer() {
  if (!state.drawer) return;
  const { kind, id } = state.drawer;
  if (kind === 'item') {
    const i = itemOf(id);
    if (!i) return closeDrawer();
    const acc = accountOf(i.account);
    const history = state.actions.filter(a => a.itemId === i.id);
    $('#drawerKicker').textContent = '商品详情';
    $('#drawerTitle').textContent = i.title;
    $('#drawerBody').innerHTML = `
      <dl class="kv">
        <dt>平台 ID</dt><dd class="mono">${esc(i.pid)}</dd>
        <dt>闲鱼链接</dt><dd><a class="ext-link" href="https://www.goofish.com/item?id=${esc(i.pid)}" target="_blank" rel="noopener" data-open-item="${esc(i.pid)}" data-item-account="${esc(i.account)}">在闲鱼查看 ↗</a></dd>
        <dt>所属账号</dt><dd>${esc(acc.name)} <span class="mono" style="color:var(--faint)">${esc(acc.uid)}</span></dd>
        <dt>当前状态</dt><dd>${chip(ITEM_STATUS[i.status])}</dd>
        <dt>售价</dt><dd><span class="price">${money(i.price)}</span> <span style="color:var(--faint);font-size:11.5px">底价 ${money(i.floor)}</span></dd>
        <dt>库存</dt><dd class="mono">${i.stock}</dd>
        <dt>最后同步</dt><dd class="mono">${esc(i.synced)}</dd>
      </dl>
      <h4>动作历史</h4>
      ${history.length ? `<div class="timeline">${history.map(h => `
        <div class="tl-item ${h.status === 'success' ? 'ok' : h.status === 'failed_terminal' ? 'bad' : ''}">
          <strong>${h.type === 'downshelf' ? '下架' : '删除'} · ${ACTION_STATUS[h.status].label}</strong>
          <span>${esc(h.id)} · ${esc(h.retCode)} · ${esc(h.time)}</span>
          <span>原因：${esc(h.reason || '—')}</span>
        </div>`).join('')}</div>` : '<p style="font-size:12.5px;color:var(--muted)">还没有动作记录。</p>'}
      <div style="display:flex;gap:9px;margin-top:22px">
        <button class="primary-btn" type="button" data-offshelf="${i.id}" ${i.status !== 'on_sale' ? 'disabled' : ''}>下架该商品</button>
        <button class="ghost-action" type="button" data-close-drawer>关闭</button>
      </div>
      <p class="footnote">下架参数只有 itemId；版本固定 2.0。执行成功后会回读平台状态再落库。</p>`;
  } else {
    const a = state.actions.find(x => x.id === id);
    if (!a) return closeDrawer();
    $('#drawerKicker').textContent = '动作详情';
    $('#drawerTitle').textContent = a.id;
    $('#drawerBody').innerHTML = `
      <dl class="kv">
        <dt>商品</dt><dd>${esc(a.itemTitle)}</dd>
        <dt>类型</dt><dd>${a.type === 'downshelf' ? '下架' : '删除'}</dd>
        <dt>触发</dt><dd>${a.source === 'manual' ? '手动' : a.source === 'stock_zero' ? '库存归零' : '规则'}</dd>
        <dt>状态</dt><dd>${chip(ACTION_STATUS[a.status])}</dd>
        <dt>返回码</dt><dd class="mono">${esc(a.retCode)}</dd>
        <dt>耗时</dt><dd class="mono">${esc(a.cost || '—')}</dd>
        <dt>重试</dt><dd class="mono">${a.retry} 次</dd>
        <dt>执行者</dt><dd class="mono">${esc(a.operator)}</dd>
        <dt>原因</dt><dd>${esc(a.reason || '—')}</dd>
        <dt>时间</dt><dd class="mono">${esc(a.time)}</dd>
      </dl>
      <h4>执行链路</h4>
      <div class="timeline">
        <div class="tl-item ok"><strong>动作创建</strong><span>pending · 幂等键已生成</span></div>
        <div class="tl-item ${a.status === 'failed_terminal' ? 'bad' : 'ok'}"><strong>平台调用</strong><span>${esc(a.retCode)} · ${esc(a.cost || '—')}</span></div>
        <div class="tl-item ${a.status === 'success' ? 'ok' : ''}"><strong>${a.status === 'success' ? '回读确认成功' : '未执行回读'}</strong><span>${a.status === 'success' ? '平台状态 = 已下架' : '等待人工处理'}</span></div>
      </div>
      ${a.status === 'failed_terminal' && a.retCode !== 'PLATFORM_RISK' ? '<div style="margin-top:20px"><button class="primary-btn" type="button" data-retry="' + a.id + '">重试该动作</button></div>' : ''}`;
  }
}

/* ---------------- 弹窗 ---------------- */
let modalOnClose = null;
function feedbackModal() {
  toggleUserMenu(false);
  openModal({
    kicker: 'Feedback',
    title: '意见反馈',
    body: `
      <div class="field">
        <label for="fbContent">反馈内容</label>
        <textarea id="fbContent" rows="5" maxlength="1000" placeholder="遇到什么问题或有什么建议？"></textarea>
      </div>
      <div class="field">
        <label for="fbContact">联系方式（选填）</label>
        <input id="fbContact" type="text" maxlength="120" placeholder="微信号 / 手机号">
      </div>
      <p class="auth-msg" id="fbMsg" hidden></p>`,
    foot: `<button class="ghost-action" type="button" data-close-modal>取消</button>
           <button class="primary-btn" type="button" id="fbSubmit">提交反馈</button>`,
    onMount: () => {
      const msg = (text) => {
        const el = $('#fbMsg');
        if (!el) return;
        el.textContent = text || '';
        el.hidden = !text;
      };
      const submit = $('#fbSubmit');
      submit.addEventListener('click', async () => {
        const content = ($('#fbContent').value || '').trim();
        if (content.length < 5) return msg('请至少写 5 个字的反馈内容');
        submit.disabled = true;
        try {
          await apiFetch('/feedback', {
            method: 'POST',
            body: JSON.stringify({
              content,
              contact: ($('#fbContact').value || '').trim()
            })
          });
          closeModal();
          toast('反馈已提交，管理员会尽快查看');
        } catch (err) {
          msg(err.message || '提交失败');
        } finally {
          submit.disabled = false;
        }
      });
    }
  });
}

async function submitProfilePassword(event) {
  event.preventDefault();
  const oldPassword = $('#pfOld').value;
  const newPassword = $('#pfNew').value;
  const confirmPassword = $('#pfNew2').value;
  if (!oldPassword || !newPassword) return toast('请填写当前密码和新密码');
  if (newPassword.length < 6 || newPassword.length > 20) return toast('新密码需 6–20 位');
  if (newPassword === oldPassword) return toast('新密码不能与当前密码相同');
  if (newPassword !== confirmPassword) return toast('两次输入的新密码不一致');
  const btn = $('#profilePasswordForm button[type=submit]');
  btn.disabled = true;
  try {
    await apiFetch('/auth/password', {
      method: 'POST',
      body: JSON.stringify({ oldPassword, newPassword, confirmPassword })
    });
    await logout();
    authMsg('loginMsg', '密码已修改，请用新密码登录', 'ok');
    toast('密码已修改，请重新登录');
  } catch (err) {
    toast(err.message || '修改失败');
  } finally {
    btn.disabled = false;
  }
}

function openModal({ kicker, title, body, foot, onMount }) {
  $('#modalKicker').textContent = kicker || '';
  $('#modalTitle').textContent = title || '';
  $('#modalBody').innerHTML = body || '';
  $('#modalFoot').innerHTML = foot || '<button class="ghost-action" type="button" data-close-modal>关闭</button>';
  $('#modalWrap').hidden = false;
  if (onMount) onMount();
}
function closeModal() {
  $('#modalWrap').hidden = true;
  if (modalOnClose) { const f = modalOnClose; modalOnClose = null; f(); }
}

function confirmDownshelf(itemId) {
  const i = itemOf(itemId);
  if (!i) return;
  const acc = accountOf(i.account);
  const blocked = acc.status !== 'online' || i.status !== 'on_sale';
  openModal({
    kicker: 'Confirm · Downshelf',
    title: '下架这个商品？',
    body: `
      <div class="target">
        <div class="thumb">${esc(i.cat)}</div>
        <div><strong>${esc(i.title)}</strong><span>${esc(i.pid)} · ${esc(acc.name)}</span></div>
      </div>
      <div class="field">
        <label for="reason">下架原因（写入审计）</label>
        <input id="reason" type="text" value="线下已出" maxlength="40">
      </div>
      ${blocked ? `<div class="note-box">${acc.status !== 'online' ? '账号当前不在线，写操作会被拦截。' : '商品当前不是「在售」状态，无法下架。'}</div>` : `
      <label class="check"><input type="checkbox" id="ack"><span>我确认该商品会立即从闲鱼下架，动作将记录操作者与时间。</span></label>
      <div class="note-box">接口：<code>mtop.taobao.idle.item.downshelf</code> · v2.0 · 参数 itemId。执行后会回读平台状态。</div>`}`,
    foot: `<button class="ghost-action" type="button" data-close-modal>取消</button>
           <button class="primary-btn" type="button" id="confirmOff" disabled>确认下架</button>`,
    onMount: () => {
      const ack = $('#ack');
      const btn = $('#confirmOff');
      if (ack) ack.addEventListener('change', () => { btn.disabled = !ack.checked; });
      if (btn) btn.addEventListener('click', () => {
        const reason = ($('#reason') || {}).value || '手动下架';
        closeModal();
        startDownshelf(i.id, reason);
      });
    }
  });
}

function connectAccountModal(rescan = null) {
  const cells = [];
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on = finder
        ? ((x % 6 === 0 || y % 6 === 0) || (x > 1 && x < 5 && y > 1 && y < 5) || (x > 15 && x < 19 && y > 1 && y < 5) || (x > 1 && x < 5 && y > 15 && y < 19))
        : ((x * 7 + y * 13 + x * y) % 5 < 2);
      cells.push(`<i class="${on ? '' : 'off'}"></i>`);
    }
  }

  const localMockConnect = async () => {
    const button = $('#mockScan');
    if (apiOnline) {
      button.disabled = true;
      button.textContent = '接入中…';
      try {
        const account = await apiFetch('/accounts', {
          method: 'POST',
          body: JSON.stringify({ name: '新接入账号 ' + (state.accounts.length + 1) })
        });
        try { await apiFetch(`/accounts/${account.id}/sync`, { method: 'POST' }); } catch (e) { /* 首次同步失败不阻断接入 */ }
        closeModal();
        await refreshData();
        toast('账号接入成功，已开始首次同步');
      } catch (err) {
        toast('接入失败：' + err.message);
        button.disabled = false;
        button.textContent = '模拟扫码成功';
      }
      return;
    }
    const n = state.accounts.length + 1;
    if (rescan) {
      closeModal();
      rescan.status = 'online';
      rescan.checked = '刚刚';
      render();
      toast('演示模式：登录态已标记为恢复');
      return;
    }
    state.accounts.push({
      id: 'a' + n, name: '新接入账号 ' + n, uid: 'xy_' + (30000 + n * 137),
      status: 'online', items: 0, checked: '刚刚', color: '#0f6b3f'
    });
    closeModal();
    render();
    toast('账号接入成功，开始首次同步');
    state.audit.unshift({ time: now(), actor: 'admin', action: '接入账号', object: 'account:a' + n, detail: '扫码登录成功' });
  };

  openModal({
    kicker: rescan ? 'Relogin · QR Login' : 'Connect · QR Login',
    title: rescan ? `重新扫码登录：${rescan.name}` : '扫码接入闲鱼账号',
    body: `
      <div class="qr-wrap">
        <div class="qr" id="qrGrid" aria-label="演示二维码">${cells.join('')}</div>
        <img id="qrImg" alt="闲鱼登录二维码" style="display:none;width:264px;max-width:100%;height:auto;background:#fff;border-radius:10px">
        <div class="qr-side">
          <p>用闲鱼 App 扫描二维码，确认后系统会保存加密登录态。</p>
          <ul>
            <li>同一部手机：先点「保存二维码」，再到闲鱼「扫一扫 → 相册」选择图片</li>
            <li>登录态加密存储，不写入日志</li>
            <li>接入后只做只读同步</li>
          </ul>
          <p id="qrStatus" class="hint"></p>
        </div>
      </div>
      <div class="note-box" id="qrNote">正在向后端申请登录二维码…</div>`,
    foot: `<button class="ghost-action" type="button" id="saveQr" style="display:none">保存二维码</button>
           <button class="ghost-action" type="button" data-close-modal>取消</button>
           <button class="primary-btn" type="button" id="mockScan" style="display:none">模拟扫码成功</button>`,
    onMount: async () => {
      const mockBtn = $('#mockScan');
      const note = $('#qrNote');
      const statusEl = $('#qrStatus');
      const fallback = message => {
        note.textContent = message;
        note.style.color = '#9c2b1a';
        note.style.borderColor = 'rgba(156,43,26,.35)';
        mockBtn.style.display = '';
        mockBtn.addEventListener('click', localMockConnect, { once: true });
      };

      if (!apiOnline) {
        fallback('本地演示模式：这是演示二维码，不会发起真实登录。');
        return;
      }

      let session;
      try {
        session = await apiFetch('/accounts/qrcode', { method: 'POST' });
      } catch (err) {
        fallback('二维码生成失败：' + err.message + '。可退回模拟接入。');
        return;
      }

      if (session.mode === 'mock') {
        fallback('当前是 mock 模式：演示二维码，不会发起真实登录。');
        return;
      }

      $('#qrGrid').style.display = 'none';
      const qrImg = $('#qrImg');
      qrImg.src = session.qr_image;
      qrImg.style.display = 'block';
      const saveQr = $('#saveQr');
      if (saveQr) {
        saveQr.style.display = '';
        saveQr.onclick = () => {
          const link = document.createElement('a');
          link.href = session.qr_image;
          link.download = '闲鱼管家-登录二维码.png';
          link.click();
        };
      }
      note.innerHTML = '<strong>真实登录二维码</strong> · 用闲鱼 App「扫一扫 → 相册」选择保存的图片；扫码后在手机端点「确认登录」';
      note.style.color = '#0f6b3f';
      note.style.borderColor = 'rgba(15,107,63,.35)';
      statusEl.style.fontWeight = '600';
      statusEl.textContent = '等待扫码…';

      const labels = {
        waiting: '等待扫码…',
        scanned: '已扫码，请在手机上确认',
        expired: '二维码已过期',
        canceled: '已取消登录',
        error: '登录失败'
      };

      for (let i = 0; i < 70; i++) {
        await sleep(2000);
        if ($('#modalWrap').hidden) return;
        let result;
        try {
          result = await apiFetch('/accounts/qrcode/' + session.session_id);
        } catch (err) {
          statusEl.textContent = '轮询失败：' + err.message;
          note.textContent = '轮询失败：' + err.message;
          note.style.color = '#9c2b1a';
          return;
        }
        statusEl.textContent = result.message || labels[result.status] || result.raw_status || result.status;
        if (result.status === 'confirmed') {
          closeModal();
          await refreshData();
          const same = rescan && result.account && String(result.account.id) === String(rescan.id);
          if (rescan) {
            toast(same ? '登录态已更新，账号恢复在线' : '扫码的是其他闲鱼账号，已作为新账号接入');
          } else {
            toast('账号接入成功，开始只读同步');
          }
          if (result.account) {
            try {
              await apiFetch(`/accounts/${result.account.id}/sync`, { method: 'POST' });
              await refreshData();
              toast('首次同步完成');
            } catch (err) {
              toast('首次同步失败：' + err.message);
            }
          }
          // 后端登录后会在后台补拉平台昵称，稍后再刷新一次账号列表
          setTimeout(() => { refreshData(); }, 6000);
          return;
        }
        if (['expired', 'canceled', 'error'].includes(result.status)) {
          mockBtn.textContent = '重新生成二维码';
          mockBtn.style.display = '';
          mockBtn.addEventListener('click', () => { closeModal(); connectAccountModal(rescan); }, { once: true });
          return;
        }
      }
    }
  });
}

/* ---------------- 动作执行 ---------------- */
async function startDownshelf(itemId, reason) {
  const item = itemOf(itemId);
  if (!item) return;

  if (apiOnline) {
    try {
      const created = await apiFetch(`/items/${itemId}/actions`, {
        method: 'POST',
        body: JSON.stringify({ type: 'downshelf', reason, confirm: true, source: 'manual' })
      });
      await refreshData();
      toast('动作已创建，开始执行');
      const result = await waitAction(created.id);
      await refreshData();
      if (result && result.status === 'success') toast('下架成功，已回读平台状态');
      else toast('下架失败：' + (result ? result.retCode : '执行超时，请刷新'));
    } catch (err) {
      toast('下架失败：' + err.message);
      await refreshData();
    }
    return;
  }

  const acc = accountOf(item.account);
  const id = 'ACT-' + (1037 + state.actions.length + 1);
  const action = {
    id, itemId, itemTitle: item.title, type: 'downshelf', status: 'pending',
    source: 'manual', reason, operator: 'admin', time: now(), retry: 0, retCode: '—', cost: '—'
  };
  state.actions.unshift(action);
  state.audit.unshift({ time: now(), actor: 'admin', action: '创建下架动作', object: 'action:' + id, detail: reason });
  render();
  toast('动作已创建，开始执行');

  action.status = 'executing';
  render();
  await sleep(1000);

  if (acc.status !== 'online') {
    action.status = 'failed_terminal';
    action.retCode = 'ACCOUNT_OFFLINE';
    action.cost = '12ms';
  } else if (item.status === 'risk') {
    action.status = 'failed_terminal';
    action.retCode = 'PLATFORM_RISK';
    action.cost = '221ms';
    state.alerts.unshift({ id: 'al' + Date.now(), level: 'bad', title: '动作 ' + id + ' 被风控拦截', desc: '商品「' + item.title + '」下架失败，账号需人工处理。', time: now(), ack: false });
  } else if (item.status !== 'on_sale') {
    action.status = 'failed_terminal';
    action.retCode = 'ITEM_STATE_CONFLICT';
    action.cost = '9ms';
  } else {
    action.status = 'success';
    action.retCode = 'SUCCESS';
    action.cost = (300 + Math.floor(Math.random() * 260)) + 'ms';
    item.status = 'off_shelf';
    item.synced = now();
    state.audit.unshift({ time: now(), actor: 'system', action: '下架商品', object: 'item:' + item.id, detail: id + ' · SUCCESS · ' + action.cost });
  }
  render();
  toast(action.status === 'success' ? '下架成功，已回读平台状态' : '下架失败：' + action.retCode);
}

async function retryAction(actionId) {
  if (apiOnline) {
    try {
      await apiFetch(`/actions/${actionId}/retry`, { method: 'POST' });
      await refreshData();
      toast('已提交重试');
      const result = await waitAction(actionId);
      await refreshData();
      toast(result && result.status === 'success' ? '重试成功' : '重试失败：' + (result ? result.retCode : '执行超时'));
    } catch (err) {
      toast('重试失败：' + err.message);
    }
    return;
  }

  const a = state.actions.find(x => x.id === actionId);
  if (!a) return;
  a.status = 'executing';
  a.retry += 1;
  render();
  await sleep(900);
  const item = itemOf(a.itemId);
  a.status = 'success';
  a.retCode = 'SUCCESS';
  a.cost = (320 + Math.floor(Math.random() * 240)) + 'ms';
  if (item && item.status === 'on_sale') { item.status = 'off_shelf'; item.synced = now(); }
  state.audit.unshift({ time: now(), actor: 'admin', action: '重试动作', object: 'action:' + a.id, detail: '第 ' + a.retry + ' 次重试 · SUCCESS' });
  render();
  toast('重试成功');
}

/* ---------------- 智能客服 ---------------- */
let lastImSignature = '';

async function selectConversation(accountId, cid) {
  state.activeCid = cid;
  if (String(accountId).startsWith('m-')) {
    state.activeAccountId = null;
    state.messages = [];
    state.activeDraft = null;
    render();
    return;
  }
  state.activeAccountId = Number(accountId);
  state.activeDraft = null;
  await loadConversationMessages();
  render();
  scrollChat();
}

async function openItemInBrowser(itemId, accountId, fallbackHref) {
  const href = fallbackHref || `https://www.goofish.com/item?id=${encodeURIComponent(itemId)}`;
  const code = String(accountId || '').replace(/^a/, '');
  if (!apiOnline || !code) {
    window.open(href, '_blank', 'noopener');
    return;
  }
  try {
    await apiFetch(`/accounts/a${code}/open-item?item_id=${encodeURIComponent(itemId)}`, { method: 'POST' });
    toast('已用登录态打开闲鱼商品');
  } catch (err) {
    window.open(href, '_blank', 'noopener');
    toast('未带登录态打开：' + err.message);
  }
}

async function openMessagesForAccount(accountId) {
  const value = String(accountId).replace(/^a/, '');
  state.page = 'messages';
  state.imAccountFilter = value;
  state.activeCid = null;
  state.activeAccountId = null;
  state.messages = [];
  state.activeDraft = null;
  if (location.hash !== '#messages') location.hash = '#messages';
  if (apiOnline) {
    try {
      state.conversations = await apiFetch('/im/conversations');
    } catch (err) {
      /* 拉取失败时沿用现有会话列表 */
    }
  }
  setImAccountFilter(value);
}

function setImAccountFilter(value) {
  state.imAccountFilter = value;
  const scoped = value === 'all'
    ? state.conversations
    : state.conversations.filter(c => String(c.account_id) === value);
  if (!scoped.some(c => c.cid === state.activeCid)) {
    state.messages = [];
    state.activeDraft = null;
    if (scoped.length) {
      state.activeCid = scoped[0].cid;
      state.activeAccountId = scoped[0].account_id;
      loadConversationMessages().then(() => { render(); scrollChat(); });
    } else {
      state.activeCid = null;
      state.activeAccountId = null;
    }
  }
  render();
}

async function loadConversationMessages() {
  if (!state.activeCid) {
    state.messages = [];
    state.activeDraft = null;
    return;
  }
  const query = state.activeAccountId ? `?account_id=${state.activeAccountId}` : '';
  const cid = encodeURIComponent(state.activeCid);
  try {
    state.messages = await apiFetch(`/im/conversations/${cid}/messages${query}`);
  } catch (err) {
    state.messages = [];
  }
  try {
    state.activeDraft = await apiFetch(`/im/conversations/${cid}/draft${query}`);
  } catch (err) {
    state.activeDraft = null;
  }
}

function scrollChat() {
  const body = $('#chatBody');
  if (body) body.scrollTop = body.scrollHeight;
}

async function refreshMessages() {
  const conv = state.conversations.find(c => c.cid === state.activeCid);
  if (!conv) return toast('请先选择会话');
  if (!apiOnline) return toast('未连接后端');
  toast('正在向闲鱼同步消息…');
  const cid = encodeURIComponent(conv.cid);
  try {
    const result = await apiFetch(
      `/im/conversations/${cid}/messages/sync?account_id=${conv.account_id}`,
      { method: 'POST' }
    );
    state.messages = result.messages || [];
    try {
      state.activeDraft = await apiFetch(`/im/conversations/${cid}/draft?account_id=${conv.account_id}`);
    } catch (err) {
      state.activeDraft = null;
    }
    render();
    scrollChat();
    toast(`已同步 ${result.synced} 条消息`);
  } catch (err) {
    toast('同步失败：' + err.message);
  }
}

async function syncIm() {
  if (!apiOnline) return toast('未连接后端');
  toast('正在拉取闲鱼会话…');
  try {
    const result = await apiFetch('/im/conversations/sync', { method: 'POST' });
    await loadAll();
    if (!state.activeCid && state.conversations.length) {
      state.activeCid = state.conversations[0].cid;
      state.activeAccountId = state.conversations[0].account_id;
    }
    await loadConversationMessages();
    render();
    scrollChat();
    if (result.failures && result.failures.length) toast('部分失败：' + result.failures[0]);
    else toast(`已同步 ${result.sessions} 个会话`);
  } catch (err) {
    toast('刷新失败：' + err.message);
  }
}

async function setAutoReply(enabled) {
  const conv = state.conversations.find(c => c.cid === state.activeCid);
  if (!conv) return;
  try {
    await apiFetch('/im/settings', {
      method: 'PATCH',
      body: JSON.stringify({ account_id: conv.account_id, auto_reply_enabled: enabled })
    });
    const setting = state.imSettings.find(s => s.account_id === conv.account_id);
    if (setting) setting.auto_reply_enabled = enabled;
    else state.imSettings.push({ account_id: conv.account_id, auto_reply_enabled: enabled, connected: false });
    toast(enabled ? (state.model && state.model.enabled ? '已开启自动回复（大模型优先）' : '已开启自动回复（规则话术）') : '已关闭自动回复');
    render();
  } catch (err) {
    toast('设置失败：' + err.message);
    render();
  }
}

async function toggleTakeover(next) {
  const conv = state.conversations.find(c => c.cid === state.activeCid);
  if (!conv) return;
  try {
    await apiFetch(`/im/conversations/${encodeURIComponent(conv.cid)}/takeover`, {
      method: 'POST',
      body: JSON.stringify({ account_id: conv.account_id, takeover: next })
    });
    conv.takeover = next;
    toast(next ? '已人工接管，自动回复暂停' : '已恢复自动回复');
    render();
  } catch (err) {
    toast('操作失败：' + err.message);
  }
}

async function sendChat() {
  const input = $('#chatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const conv = state.conversations.find(c => c.cid === state.activeCid);
  if (!conv) return;
  const button = $('#composer button');
  if (button) { button.disabled = true; button.textContent = '发送中…'; }
  try {
    await apiFetch(`/im/conversations/${encodeURIComponent(conv.cid)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, account_id: conv.account_id })
    });
    input.value = '';
    await loadConversationMessages();
    render();
    scrollChat();
    toast('已发送');
  } catch (err) {
    toast('发送失败：' + err.message);
    if (button) { button.disabled = false; button.textContent = '发送'; }
  }
}

async function requestSuggestion() {
  const conv = state.conversations.find(c => c.cid === state.activeCid);
  if (!conv) return toast('请先选择会话');
  if (!apiOnline) return toast('未连接后端');
  toast('正在生成建议…');
  try {
    state.activeDraft = await apiFetch(
      `/im/conversations/${encodeURIComponent(conv.cid)}/suggest`,
      { method: 'POST', body: JSON.stringify({ account_id: conv.account_id }) }
    );
    render();
    scrollChat();
    toast('建议已生成，确认后发送');
  } catch (err) {
    toast('生成失败：' + err.message);
  }
}

async function sendDraft(id) {
  if (!id) return;
  toast('正在发送…');
  try {
    await apiFetch(`/im/drafts/${id}/send`, { method: 'POST' });
    state.activeDraft = null;
    await loadConversationMessages();
    render();
    scrollChat();
    toast('已发送');
  } catch (err) {
    toast('发送失败：' + err.message);
  }
}

async function ignoreDraft(id) {
  if (!id) return;
  try {
    await apiFetch(`/im/drafts/${id}/ignore`, { method: 'POST' });
    state.activeDraft = null;
    render();
    toast('已忽略该建议');
  } catch (err) {
    toast('操作失败：' + err.message);
  }
}

/* ---------------- 设置操作 ---------------- */
async function refreshModelInfo() {
  try {
    state.model = await apiFetch('/im/model');
  } catch (err) {
    /* 模型状态失败不影响设置保存 */
  }
}

async function saveSettings(payload, okMsg) {
  if (!apiOnline) return toast('未连接后端');
  try {
    state.settings = await apiFetch('/settings', { method: 'PATCH', body: JSON.stringify(payload) });
    if (state.settings && typeof state.settings.open_registration === 'boolean') {
      state.registerOpen = state.settings.open_registration;
      applyRegisterVisibility();
    }
    await refreshModelInfo();
    render();
    toast(okMsg);
  } catch (err) {
    toast('保存失败：' + err.message);
  }
}

async function setReplyMode(mode) {
  if (state.settings && state.settings.reply_mode === mode) return;
  await saveSettings({ reply_mode: mode }, '回复引擎已切换');
}

async function toggleRule(id, enabled) {
  try {
    const updated = await apiFetch(`/im/rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled })
    });
    const rule = state.rules.find(r => r.id === Number(id));
    if (rule) Object.assign(rule, updated);
    toast(enabled ? '规则已启用' : '规则已停用');
  } catch (err) {
    toast('操作失败：' + err.message);
  }
}

async function saveRule(id) {
  const keywords = $(`#ruleKeywords-${id}`);
  const reply = $(`#ruleReply-${id}`);
  if (!keywords || !reply) return;
  if (!reply.value.trim()) return toast('回复内容不能为空');
  try {
    const updated = await apiFetch(`/im/rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ keywords: keywords.value.trim(), reply: reply.value.trim() })
    });
    const rule = state.rules.find(r => r.id === Number(id));
    if (rule) Object.assign(rule, updated);
    toast('规则已保存');
  } catch (err) {
    toast('保存失败：' + err.message);
  }
}

function clearLlmKey() {
  if (!window.confirm('确定清除已保存的 API Key？清除后回退到 .env 配置。')) return;
  saveSettings({ clear_api_key: true }, 'API Key 已清除');
}

/* ---------------- 新品监控 ---------------- */
async function refreshWatchData() {
  const [watchData, itemData] = await Promise.all([
    apiFetch('/watch'),
    apiFetch('/watch/items?limit=60')
  ]);
  state.watches = (watchData && watchData.watches) || [];
  state.watchItems = (itemData && itemData.items) || [];
  render();
}

async function addWatch(e) {
  e.preventDefault();
  const keyword = $('#watchKeyword').value.trim();
  if (!keyword) return toast('请填写监控关键词');
  const minRaw = $('#watchMin').value.trim();
  const maxRaw = $('#watchMax').value.trim();
  if ((minRaw && !Number.isFinite(Number(minRaw))) || (maxRaw && !Number.isFinite(Number(maxRaw)))) {
    return toast('价格请填写数字');
  }
  const payload = { keyword, publish_days: Number($('#watchDays').value) || 1 };
  if (minRaw) payload.min_price = Number(minRaw);
  if (maxRaw) payload.max_price = Number(maxRaw);
  try {
    await apiFetch('/watch', { method: 'POST', body: JSON.stringify(payload) });
    await refreshWatchData();
    toast(`已添加监控：${keyword}`);
  } catch (err) {
    toast('添加失败：' + err.message);
  }
}

async function scanWatch(id) {
  try {
    await apiFetch(`/watch/${id}/scan`, { method: 'POST' });
    await refreshWatchData();
    toast('已通知 App 立即扫描，约 1 分钟后刷新查看');
  } catch (err) {
    toast('扫描失败：' + err.message);
  }
}

async function toggleWatch(id) {
  const watch = state.watches.find(w => String(w.id) === String(id));
  if (!watch) return;
  try {
    await apiFetch(`/watch/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !watch.enabled })
    });
    await refreshWatchData();
    toast(watch.enabled ? '已暂停监控' : '已启用监控');
  } catch (err) {
    toast('操作失败：' + err.message);
  }
}

async function deleteWatch(id) {
  if (!window.confirm('确定删除这个监控关键词？')) return;
  try {
    await apiFetch(`/watch/${id}`, { method: 'DELETE' });
    await refreshWatchData();
    toast('监控关键词已删除');
  } catch (err) {
    toast('删除失败：' + err.message);
  }
}

/* ---------------- 事件 ---------------- */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2400);
}

function go(page) {
  if (location.hash !== '#' + page) location.hash = '#' + page;
  else { state.page = page; render(); }
}

document.addEventListener('click', e => {
  const t = e.target.closest('button, tr, a, [data-account-card]');
  if (!t) return;

  if (t.dataset.goto) return go(t.dataset.goto);
  if (t.dataset.captchaRefresh !== undefined) {
    e.preventDefault();
    return loadCaptcha(t.dataset.captchaKind || 'login');
  }
  if (t.dataset.authGo !== undefined) return authPanel(t.dataset.authGo);
  if (t.id === 'userTrigger') return toggleUserMenu();
  if (t.dataset.changePassword !== undefined) return changePasswordModal();
  if (t.dataset.feedback !== undefined) return feedbackModal();
  if (t.dataset.logout !== undefined) return logout();
  if (t.dataset.goPage) {
    toggleUserMenu(false);
    location.hash = '#' + t.dataset.goPage;
    return;
  }
  if (t.dataset.buyPlan) return buyPlan(t.dataset.buyPlan);
  if (t.dataset.feedbackDone) return markFeedbackDone(Number(t.dataset.feedbackDone));
  if (t.dataset.refreshUsers !== undefined) return refreshUsers();
  if (t.dataset.userRole) return toggleUserRole(Number(t.dataset.userRole));
  if (t.dataset.userStatus) return toggleUserStatus(Number(t.dataset.userStatus));
  if (t.dataset.mobileSync !== undefined) {
    t.disabled = true;
    apiFetch('/mobile/request-sync', { method: 'POST' })
      .then(() => {
        toast('已通知手机端同步，约 10 秒后自动刷新');
        setTimeout(() => refreshData(), 12000);
      })
      .catch(err => toast('同步失败：' + err.message))
      .finally(() => { t.disabled = false; });
    return;
  }
  if (t.dataset.connect !== undefined) {
    const b = state.billing;
    if (b && b.accountLimit && b.accountCount >= b.accountLimit) {
      const go = window.confirm(
        `试用账号最多接入 ${b.accountLimit} 个店铺（当前 ${b.accountCount} 个），购买时长后不限店铺数量。\n\n是否前往购买？`
      );
      if (go) location.hash = '#billing';
      return;
    }
    return connectAccountModal();
  }
  if (t.dataset.relogin) {
    return connectAccountModal(state.accounts.find(a => a.id === t.dataset.relogin));
  }
  if (t.dataset.refresh !== undefined) {
    if (state.page === 'actions' || state.page === 'audit') refreshData();
    else syncAll(state.page === 'items' ? state.accountFilter : null);
    return;
  }
  if (t.dataset.ack) {
    ackAlert(t.dataset.ack);
    return;
  }
  if (t.dataset.ackAll !== undefined) {
    ackAllAlerts(); return;
  }
  if (t.dataset.check) { checkAccount(t.dataset.check); return; }
  if (t.dataset.offline) { e.stopPropagation(); setAccountOffline(t.dataset.offline, true); return; }
  if (t.dataset.online) { e.stopPropagation(); setAccountOffline(t.dataset.online, false); return; }
  if (t.dataset.polish) { polishAccount(t.dataset.polish); return; }
  if (t.dataset.openIm !== undefined) {
    e.stopPropagation();
    return openMessagesForAccount(t.dataset.openIm);
  }
  if (t.dataset.accountTab !== undefined) {
    state.accountFilter = t.dataset.accountTab;
    state.itemPage = 1;
    render();
    return;
  }
  if (t.dataset.imAccountTab !== undefined) {
    setImAccountFilter(t.dataset.imAccountTab);
    return;
  }
  const openItem = e.target.closest('[data-open-item]');
  if (openItem) {
    e.preventDefault();
    return openItemInBrowser(openItem.dataset.openItem, openItem.dataset.itemAccount, openItem.getAttribute('href'));
  }
  if (t.dataset.filter) {
    state.itemFilter = t.dataset.filter;
    state.itemPage = 1;
    render(); return;
  }
  if (t.dataset.itemPage !== undefined) {
    state.itemPage = Number(t.dataset.itemPage) || 1;
    render();
    return;
  }
  if (t.dataset.afilter) {
    state.actionFilter = t.dataset.afilter; render(); return;
  }
  if (t.dataset.offshelf) {
    e.stopPropagation();
    return confirmDownshelf(t.dataset.offshelf);
  }
  if (t.dataset.retry) {
    e.stopPropagation();
    return retryAction(t.dataset.retry);
  }
  if (t.dataset.actionDetail) {
    e.stopPropagation();
    return openDrawer('action', t.dataset.actionDetail);
  }
  if (t.dataset.closeDrawer !== undefined) return closeDrawer();
  if (t.dataset.closeModal !== undefined) return closeModal();
  if (t.dataset.imSync !== undefined) return syncIm();
  if (t.dataset.refreshMessages !== undefined) return refreshMessages();
  if (t.dataset.suggest !== undefined) return requestSuggestion();
  if (t.dataset.draftSend) return sendDraft(t.dataset.draftSend);
  if (t.dataset.draftIgnore) return ignoreDraft(t.dataset.draftIgnore);
  if (t.dataset.replyMode) return setReplyMode(t.dataset.replyMode);
  if (t.dataset.ruleSave) return saveRule(t.dataset.ruleSave);
  if (t.dataset.clearKey !== undefined) return clearLlmKey();
  if (t.dataset.watchScan !== undefined) {
    e.preventDefault();
    return scanWatch(t.dataset.watchScan);
  }
  if (t.dataset.watchToggle !== undefined) {
    e.preventDefault();
    return toggleWatch(t.dataset.watchToggle);
  }
  if (t.dataset.watchDelete !== undefined) {
    e.preventDefault();
    return deleteWatch(t.dataset.watchDelete);
  }
  if (t.dataset.discoverTab !== undefined) {
    state.discoverTab = t.dataset.discoverTab === 'watch' ? 'watch' : 'feed';
    render();
    return;
  }
  if (t.dataset.discoverWatch !== undefined) {
    e.preventDefault();
    return toggleDiscoverWatch(t.dataset.discoverWatch, true);
  }
  if (t.dataset.discoverUnwatch !== undefined) {
    e.preventDefault();
    return toggleDiscoverWatch(t.dataset.discoverUnwatch, false);
  }
  if (t.dataset.discoverOpen !== undefined) {
    e.preventDefault();
    return openDiscoverItem(t.dataset.discoverOpen);
  }
  if (t.dataset.discoverBack !== undefined) return closeDiscoverDetail();
  if (t.dataset.discoverRefresh !== undefined) {
    if (state.discoverDetail) {
      return openDiscoverItem(state.discoverDetail.item_id);
    }
    refreshDiscoverData()
      .then(() => { render(); toast('已刷新发现新品'); })
      .catch(err => toast('刷新失败：' + err.message));
    return;
  }
  if (t.dataset.takeover !== undefined) return toggleTakeover(t.dataset.takeover === '1');
  if (t.dataset.conv) return selectConversation(t.dataset.account, t.dataset.conv);

  const itemRow = t.closest('tr[data-item]');
  if (itemRow) return openDrawer('item', itemRow.dataset.item);
  const actionRow = t.closest('tr[data-action]');
  if (actionRow) return openDrawer('action', actionRow.dataset.action);

  if (t.dataset.rescan) {
    return connectAccountModal(state.accounts.find(a => a.id === t.dataset.rescan));
  }
  const accountCard = t.closest('[data-account-card]');
  if (accountCard) {
    state.accountFilter = accountCard.dataset.accountCard;
    state.page = 'items';
    location.hash = '#items';
    render();
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'itemSearch') {
    state.query = e.target.value;
    state.itemPage = 1;
    const pos = e.target.selectionStart;
    render();
    const el = $('#itemSearch');
    if (el) { el.focus(); el.setSelectionRange(pos, pos); }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'accountFilter') {
    state.accountFilter = e.target.value;
    render();
  }
  if (e.target.id === 'imAutoReply') {
    setAutoReply(e.target.checked);
  }
  if (e.target.id === 'imAccountFilter') {
    setImAccountFilter(e.target.value);
  }
  if (e.target.id === 'discoverKeywordFilter') {
    setDiscoverKeyword(e.target.value);
  }
  if (e.target.dataset && e.target.dataset.ruleEnabled) {
    toggleRule(e.target.dataset.ruleEnabled, e.target.checked);
  }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'loginForm') return doLogin(e);
  if (e.target.id === 'activateForm') return doActivate(e);
  if (e.target.id === 'registerForm') return doRegister(e);
  if (e.target.id === 'resetForm') return doReset(e);
  if (e.target.id === 'profilePasswordForm') return submitProfilePassword(e);
  if (e.target.id === 'payConfigForm') return savePayConfig(e);
  if (e.target.matches('[data-renew]')) {
    e.preventDefault();
    return renewLicense(e.target.querySelector('input[name=code]').value.trim());
  }
  if (e.target.id === 'composer') {
    e.preventDefault();
    sendChat();
  }
  if (e.target.id === 'llmForm') {
    e.preventDefault();
    const key = $('#llmApiKey').value.trim();
    const payload = {
      base_url: $('#llmBaseUrl').value.trim(),
      model: $('#llmModel').value.trim(),
      timeout: Number($('#llmTimeout').value) || 20
    };
    if (key) payload.api_key = key;
    saveSettings(payload, key ? '模型配置与 API Key 已保存' : '模型配置已保存');
  }
  if (e.target.id === 'replyPolicyForm') {
    e.preventDefault();
    const delay = Number($('#replyDelay').value);
    const maxChars = Number($('#replyMaxChars').value);
    if (!(delay >= 5 && delay <= 15)) return toast('合并等待需在 5 ~ 15 秒之间');
    if (!(maxChars >= 5 && maxChars <= 120)) return toast('回复字数上限需在 5 ~ 120 之间');
    saveSettings({
      reply_delay_seconds: delay,
      reply_max_chars: maxChars,
      reply_skip_smalltalk: $('#replySkipSmalltalk').checked,
      auto_price_change: $('#autoPriceChange').checked
    }, '回复策略已保存');
  }
  if (e.target.id === 'pickupForm') {
    e.preventDefault();
    const addresses = {};
    $$('[data-pickup-account]').forEach(el => {
      addresses[el.dataset.pickupAccount] = el.value.trim();
    });
    saveSettings({ pickup_addresses: addresses }, '自提地址已保存');
  }
  if (e.target.id === 'polishForm') {
    e.preventDefault();
    const time = $('#autoPolishTime').value.trim();
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return toast('擦亮时间格式应为 HH:MM');
    saveSettings({
      auto_polish_enabled: $('#autoPolishEnabled').checked,
      auto_polish_time: time
    }, '擦亮设置已保存');
  }
  if (e.target.id === 'watchForm') return addWatch(e);
  if (e.target.id === 'discoverChatForm') return submitDiscoverChat(e);
  if (e.target.id === 'priceForm') {
    e.preventDefault();
    const pct = Number($('#floorRatio').value);
    if (!(pct >= 50 && pct <= 100)) return toast('底价比例需在 50% ~ 100% 之间');
    saveSettings({ floor_ratio_percent: pct }, '价格策略已保存');
  }
  if (e.target.id === 'registerSettingForm') {
    e.preventDefault();
    saveSettings({ open_registration: $('#openRegistration').checked }, '注册设置已保存');
  }
  if (e.target.id === 'connectSettingForm') {
    e.preventDefault();
    saveSettings({
      web_connect_enabled: $('#webConnectEnabled').checked,
      app_download_url: $('#appDownloadUrl').value.trim()
    }, '接入设置已保存');
  }
});

document.addEventListener('click', e => {
  if (!e.target.closest('#userBox')) toggleUserMenu(false);
});

$('#scrim').addEventListener('click', closeDrawer);
$('#modalWrap').addEventListener('click', e => { if (e.target === $('#modalWrap')) closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    toggleUserMenu(false);
    if (!$('#modalWrap').hidden) return closeModal();
    if (state.drawer) return closeDrawer();
  }
  if (e.target.id === 'chatInput' && e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChat();
  }
});

window.addEventListener('hashchange', () => {
  state.page = (location.hash || '#overview').slice(1);
  if (!PAGES[state.page] || !canView(state.page)) state.page = 'overview';
  render();
});

/* 注入导航图标 */
$$('#nav [data-icon]').forEach(el => { el.innerHTML = ICONS[el.dataset.icon] || ''; });

/* 启动：先确认登录态，未登录只展示登录页 */
state.page = (location.hash || '#overview').slice(1);
if (!PAGES[state.page]) state.page = 'overview';

function applySiteConfig() {
  const shopLink = $('#shopFootLink');
  if (shopLink) {
    if (SHOP_URL) {
      shopLink.href = SHOP_URL;
      shopLink.textContent = SHOP_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');
    } else {
      shopLink.closest('span, p')?.remove();
    }
  }
  const demoFoot = $('#demoFoot');
  if (demoFoot) {
    demoFoot.hidden = !DEMO_URL;
    if (DEMO_URL) {
      const link = $('#demoFootLink');
      if (link) link.href = DEMO_URL;
    }
  }
}

(async function boot() {
  applySiteConfig();
  await loadRegisterStatus();
  try {
    const me = await apiFetch('/auth/me');
    await enterApp(me);
  } catch (err) {
    state.user = null;
    updateUserBox();
    showAuth('login');
    // 试用/激活码到期后旧会话会失效，这里把原因带给用户
    if (err && err.message && /到期|续费/.test(err.message)) {
      authMsg('loginMsg', err.message, 'warn');
    }
  }
})();

/* 消息页轮询：会话、自动回复状态、模型状态、当前会话消息与建议 */
setInterval(async () => {
  if (!apiOnline || !state.user || state.page !== 'messages') return;
  try {
    const [conversations, imSettings, model] = await Promise.all([
      apiFetch('/im/conversations'),
      apiFetch('/im/settings'),
      apiFetch('/im/model').catch(() => null)
    ]);
    let messages = state.messages;
    let draft = state.activeDraft;
    const active = state.activeCid ? conversations.find(c => c.cid === state.activeCid) : null;
    if (active) {
      const cid = encodeURIComponent(active.cid);
      const query = `?account_id=${active.account_id}`;
      [messages, draft] = await Promise.all([
        apiFetch(`/im/conversations/${cid}/messages${query}`),
        apiFetch(`/im/conversations/${cid}/draft${query}`).catch(() => null)
      ]);
    }
    const signature = JSON.stringify([conversations, imSettings, model, messages, draft]);
    if (signature === lastImSignature) return;
    lastImSignature = signature;
    state.conversations = conversations;
    state.imSettings = imSettings;
    state.model = model;
    state.messages = messages;
    state.activeDraft = draft;
    const input = $('#chatInput');
    const pending = input ? input.value : '';
    const focused = input && document.activeElement === input;
    render();
    const next = $('#chatInput');
    if (next && pending) next.value = pending;
    if (next && focused) next.focus();
    scrollChat();
  } catch (err) {
    /* 轮询失败静默处理，不打断当前输入 */
  }
}, 3000);
