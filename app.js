/**
 * Sổ Doanh Thu S1a-HKD - Application Logic (Tauri v2 + Offline First)
 */

const MAX_IMPORT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Application State
let appData = {
  settings: {
    name: '',
    address: '',
    tin: '',
    location: '',
    method: 'HKD đã hoạt động từ năm trước (kê khai 1 lần: 31/1)'
  },
  transactions: [],
  reminders: []
};

const nowInit = new Date();
const currentYearInit = nowInit.getFullYear();
const currentMonthInit = String(nowInit.getMonth() + 1).padStart(2, '0');
let currentPeriod = `${currentYearInit}-${currentMonthInit}`;

// DOM Elements & Runtime State
const views = {};
const navButtons = {};
let activeTab = 'list';
let editingTxnId = null;
let confirmCallback = null;
let activeBannerReminderId = null;
let reminderCheckTimer = null;
let toastTimer = null;

// --- Security & Utility Helpers ---

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function isHarmonyEnv() {
  return Boolean(window.HarmonyBridge && typeof window.HarmonyBridge === 'object');
}

function isAndroidEnv() {
  return Boolean(window.AndroidBridge && typeof window.AndroidBridge === 'object');
}

function isTauriEnv() {
  return Boolean(window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function');
}

async function tauriInvoke(cmd, args = {}) {
  if (!isTauriEnv()) return null;
  return window.__TAURI__.core.invoke(cmd, args);
}

// --- Native Bridge (HarmonyOS / Android / Tauri v2 with Browser Fallbacks) ---

const NativeBridge = {
  async loadStartupBackup() {
    if (isHarmonyEnv() && typeof window.HarmonyBridge.loadStartupBackup === 'function') {
      try {
        const res = await window.HarmonyBridge.loadStartupBackup();
        return res ? String(res) : null;
      } catch (err) {
        console.error('HarmonyBridge.loadStartupBackup error:', err);
        return null;
      }
    }
    if (isAndroidEnv() && typeof window.AndroidBridge.loadStartupBackup === 'function') {
      try {
        const res = await window.AndroidBridge.loadStartupBackup();
        return res ? String(res) : null;
      } catch (err) {
        console.error('AndroidBridge.loadStartupBackup error:', err);
        return null;
      }
    }
    if (!isTauriEnv()) return null;
    try {
      return await tauriInvoke('load_startup_backup');
    } catch (err) {
      console.error('load_startup_backup error:', err);
      return null;
    }
  },

  async saveStartupBackup(content) {
    if (isHarmonyEnv() && typeof window.HarmonyBridge.saveStartupBackup === 'function') {
      try {
        return Boolean(await window.HarmonyBridge.saveStartupBackup(String(content ?? '')));
      } catch (err) {
        console.error('HarmonyBridge.saveStartupBackup error:', err);
        return false;
      }
    }
    if (isAndroidEnv() && typeof window.AndroidBridge.saveStartupBackup === 'function') {
      try {
        return Boolean(await window.AndroidBridge.saveStartupBackup(String(content ?? '')));
      } catch (err) {
        console.error('AndroidBridge.saveStartupBackup error:', err);
        return false;
      }
    }
    if (!isTauriEnv()) return false;
    try {
      return await tauriInvoke('save_startup_backup', { content });
    } catch (err) {
      console.error('save_startup_backup error:', err);
      return false;
    }
  },

  async clearBackupFile() {
    if (isHarmonyEnv() && typeof window.HarmonyBridge.clearBackupFile === 'function') {
      try {
        return Boolean(await window.HarmonyBridge.clearBackupFile());
      } catch (err) {
        console.error('HarmonyBridge.clearBackupFile error:', err);
        return false;
      }
    }
    if (isAndroidEnv() && typeof window.AndroidBridge.clearBackupFile === 'function') {
      try {
        return Boolean(await window.AndroidBridge.clearBackupFile());
      } catch (err) {
        console.error('AndroidBridge.clearBackupFile error:', err);
        return false;
      }
    }
    if (!isTauriEnv()) return false;
    try {
      return await tauriInvoke('clear_backup_file');
    } catch (err) {
      console.error('clear_backup_file error:', err);
      return false;
    }
  },

  async getBackupPath() {
    if (!isTauriEnv()) return null;
    try {
      return await tauriInvoke('get_backup_path');
    } catch (err) {
      console.error('get_backup_path error:', err);
      return null;
    }
  },

  async openBackupFolder() {
    if (!isTauriEnv()) return false;
    try {
      return await tauriInvoke('open_backup_folder');
    } catch (err) {
      console.error('open_backup_folder error:', err);
      return false;
    }
  },

  async saveFile(defaultName, content, isBase64 = false) {
    if (isHarmonyEnv() && typeof window.HarmonyBridge.saveFile === 'function') {
      try {
        return Boolean(await window.HarmonyBridge.saveFile(defaultName, content, Boolean(isBase64)));
      } catch (err) {
        console.error('HarmonyBridge.saveFile error:', err);
        return false;
      }
    }
    if (isAndroidEnv() && typeof window.AndroidBridge.saveFile === 'function') {
      try {
        return Boolean(await window.AndroidBridge.saveFile(defaultName, content, Boolean(isBase64)));
      } catch (err) {
        console.error('AndroidBridge.saveFile error:', err);
        return false;
      }
    }
    if (isTauriEnv()) {
      try {
        return await tauriInvoke('save_file_dialog', {
          defaultName,
          content,
          isBase64
        });
      } catch (err) {
        console.error('save_file_dialog error:', err);
        return false;
      }
    }
    return null; // Caller uses browser download fallback
  },

  async sendNotification(title, body) {
    if (isTauriEnv()) {
      try {
        const sent = await tauriInvoke('send_tax_notification', { title, body });
        if (sent) return true;
      } catch (err) {
        console.error('send_tax_notification error:', err);
      }
    }
    // Fallback: Web Notification API
    if ('Notification' in window) {
      try {
        if (Notification.permission === 'granted') {
          new Notification(title, { body });
          return true;
        }
        if (Notification.permission !== 'denied') {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification(title, { body });
            return true;
          }
        }
      } catch (err) {
        console.error('Web Notification error:', err);
      }
    }
    return false;
  }
};

// --- Data Normalization ---

function defaultSettings() {
  return {
    name: '',
    address: '',
    tin: '',
    location: '',
    method: 'HKD đã hoạt động từ năm trước (kê khai 1 lần: 31/1)'
  };
}

function normalizeSettings(raw) {
  const base = defaultSettings();
  if (!raw || typeof raw !== 'object') return base;
  return {
    name: String(raw.name ?? ''),
    address: String(raw.address ?? ''),
    tin: String(raw.tin ?? ''),
    location: String(raw.location ?? ''),
    method: String(raw.method ?? base.method) || base.method
  };
}

function getTxAmounts(tx) {
  if (!tx || typeof tx !== 'object') {
    return { cash: 0, transfer: 0, total: 0 };
  }
  const hasCash = typeof tx.cashAmount === 'number' && !Number.isNaN(tx.cashAmount);
  const hasTransfer = typeof tx.transferAmount === 'number' && !Number.isNaN(tx.transferAmount);
  if (hasCash || hasTransfer) {
    const cash = Math.max(0, Number(tx.cashAmount) || 0);
    const transfer = Math.max(0, Number(tx.transferAmount) || 0);
    return { cash, transfer, total: cash + transfer };
  }
  const rawAmount = Math.max(0, Number(tx.amount) || 0);
  const descLower = String(tx.description || '').toLowerCase();
  const isTransfer = descLower.includes('chuyển khoản')
    || descLower.includes('chuyen khoan')
    || descLower.includes('(ck)');
  if (isTransfer) {
    return { cash: 0, transfer: rawAmount, total: rawAmount };
  }
  return { cash: rawAmount, transfer: 0, total: rawAmount };
}

function normalizeTransactions(rawList) {
  if (!Array.isArray(rawList)) return [];
  const valid = [];
  for (const t of rawList) {
    if (!t || typeof t !== 'object') continue;
    const date = String(t.date ?? '').trim();
    const description = String(t.description ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !description) continue;
    const rawCash = typeof t.cashAmount === 'number' ? t.cashAmount : null;
    const rawTransfer = typeof t.transferAmount === 'number' ? t.transferAmount : null;
    const rawAmount = Number(t.amount);
    if ((rawCash !== null && rawCash < 0) || (rawTransfer !== null && rawTransfer < 0) || (rawCash === null && rawTransfer === null && rawAmount < 0)) {
      continue;
    }
    const { cash, transfer, total } = getTxAmounts(t);
    valid.push({
      id: t.id ? String(t.id) : generateId(),
      date,
      description,
      cashAmount: cash,
      transferAmount: transfer,
      amount: total
    });
  }
  return valid;
}

function normalizeReminders(rawList) {
  if (!Array.isArray(rawList)) return [];
  const valid = [];
  for (const r of rawList) {
    if (!r || typeof r !== 'object') continue;
    const dueDate = String(r.dueDate ?? '').trim();
    const dueTime = String(r.dueTime ?? '09:00').trim() || '09:00';
    const title = String(r.title ?? '').trim() || 'Nhắc kê khai thuế S1a-HKD';
    const note = String(r.note ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) continue;
    const remItem = {
      id: r.id ? String(r.id) : generateId(),
      title,
      dueDate,
      dueTime: /^\d{2}:\d{2}$/.test(dueTime) ? dueTime : '09:00',
      note,
      notified: Boolean(r.notified)
    };
    if (typeof r.nativeReminderId === 'number' && Number.isFinite(r.nativeReminderId)) {
      remItem.nativeReminderId = r.nativeReminderId;
    }
    valid.push(remItem);
  }
  return valid;
}

function normalizeAppData(parsed) {
  return {
    settings: normalizeSettings(parsed && parsed.settings),
    transactions: normalizeTransactions(parsed && parsed.transactions),
    reminders: normalizeReminders(parsed && parsed.reminders)
  };
}

// --- Confirm Modal ---

function showCustomConfirm(title, message, callback) {
  document.getElementById('confirm-title').innerText = title;
  document.getElementById('confirm-message').innerText = message;
  confirmCallback = callback;
  document.getElementById('modal-confirm').classList.add('active');
}

// --- App Initialization ---

document.addEventListener('DOMContentLoaded', async () => {
  initDOM();
  populatePeriodSelectors();
  loadData();
  setupEventListeners();
  switchTab('list');
  updateUI();
  refreshIcons();

  // Tauri startup backup restore / sync
  await syncStartupBackup();
  await refreshBackupPathDisplay();

  // Check due tax reminders immediately & every 60s
  checkDueReminders();
  reminderCheckTimer = setInterval(checkDueReminders, 60000);
});

async function syncStartupBackup() {
  if (!isHarmonyEnv() && !isAndroidEnv() && !isTauriEnv()) return;
  const backupStr = await NativeBridge.loadStartupBackup();
  const storedData = localStorage.getItem('s1a_hkd_data');

  if (backupStr && (!storedData || storedData === '{}')) {
    try {
      const parsed = JSON.parse(backupStr);
      if (parsed && (parsed.transactions || parsed.settings || parsed.reminders)) {
        appData = normalizeAppData(parsed);
        try {
          localStorage.setItem('s1a_hkd_initialized', 'true');
        } catch (_) {}
        saveToStorage();
        populateSettingsForm();
        updateUI();
        showToast('📁 Đã tự động khôi phục dữ liệu từ file backup!');
      }
    } catch (err) {
      console.error('Failed to parse startup backup:', err);
    }
  } else {
    NativeBridge.saveStartupBackup(JSON.stringify(appData, null, 2));
  }
}

async function refreshBackupPathDisplay() {
  if (!isTauriEnv()) return;
  const box = document.getElementById('backup-path-box');
  const textEl = document.getElementById('backup-path-text');
  if (!box || !textEl) return;
  const backupPath = await NativeBridge.getBackupPath();
  if (backupPath) {
    textEl.textContent = backupPath;
    box.style.display = 'block';
  }
}

function initDOM() {
  views.list = document.getElementById('view-list');
  views.calendar = document.getElementById('view-calendar');
  views.export = document.getElementById('view-export');
  views.settings = document.getElementById('view-settings');

  navButtons.list = document.getElementById('nav-list');
  navButtons.calendar = document.getElementById('nav-calendar');
  navButtons.export = document.getElementById('nav-export');
  navButtons.settings = document.getElementById('nav-settings');
}

// --- Storage ---

function loadData() {
  const storedData = localStorage.getItem('s1a_hkd_data');
  if (storedData) {
    try {
      appData = normalizeAppData(JSON.parse(storedData));
    } catch (e) {
      console.error('Failed to parse local storage data', e);
      appData = normalizeAppData({});
    }
  } else {
    // Clean ledger for first-time launch (no mock transactions)
    appData = normalizeAppData({});
    try {
      localStorage.setItem('s1a_hkd_initialized', 'true');
    } catch (_) {}
  }
  populateSettingsForm();
}

function populateSettingsForm() {
  document.getElementById('set-name').value = appData.settings.name || '';
  document.getElementById('set-address').value = appData.settings.address || '';
  document.getElementById('set-tin').value = appData.settings.tin || '';
  document.getElementById('set-location').value = appData.settings.location || '';
  if (appData.settings.method) {
    document.getElementById('set-method').value = appData.settings.method;
  }
}

function saveToStorage() {
  const dataJson = JSON.stringify(appData, null, 2);
  try {
    localStorage.setItem('s1a_hkd_data', dataJson);
  } catch (err) {
    console.error('localStorage.setItem failed:', err);
    showToast('⚠️ Bộ nhớ cục bộ đầy! Hãy xuất sao lưu JSON ngay.');
  }
  NativeBridge.saveStartupBackup(dataJson);
}

// --- Event Listeners ---

function setupEventListeners() {
  Object.keys(navButtons).forEach(tab => {
    navButtons[tab].addEventListener('click', () => switchTab(tab));
  });

  // Ledger list click delegation (replaces inline onclick)
  const ledgerContainer = document.getElementById('ledger-list-container');
  ledgerContainer.addEventListener('click', (e) => {
    const itemEl = e.target.closest('.ledger-item');
    if (itemEl) {
      const id = itemEl.getAttribute('data-id');
      if (id) openEditModal(id);
    }
  });

  // FAB & Add/Edit Transaction Modal
  const fab = document.getElementById('fab-add');
  const modalOverlay = document.getElementById('modal-add-txn');
  const btnCancel = document.getElementById('btn-txn-cancel');
  const formTxn = document.getElementById('form-add-txn');
  const txnCashInput = document.getElementById('txn-cash');
  const txnTransferInput = document.getElementById('txn-transfer');
  const txnAmountPreview = document.getElementById('txn-amount-preview');

  const updateTxnAmountPreview = () => {
    if (!txnAmountPreview) return;
    const cashVal = Math.max(0, parseInt(txnCashInput ? txnCashInput.value : '', 10) || 0);
    const transferVal = Math.max(0, parseInt(txnTransferInput ? txnTransferInput.value : '', 10) || 0);
    const totalVal = cashVal + transferVal;
    txnAmountPreview.textContent = `Tổng: ${totalVal.toLocaleString('vi-VN')} đ`;
  };

  if (txnCashInput) txnCashInput.addEventListener('input', updateTxnAmountPreview);
  if (txnTransferInput) txnTransferInput.addEventListener('input', updateTxnAmountPreview);

  fab.addEventListener('click', () => {
    formTxn.reset();
    const [yearStr, monthStr] = currentPeriod.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const lastDay = new Date(year, month, 0).getDate();
    const minDate = `${yearStr}-${monthStr}-01`;
    const maxDate = `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

    const dateInput = document.getElementById('txn-date');
    const dateDisplay = document.getElementById('txn-date-display');
    dateInput.setAttribute('min', minDate);
    dateInput.setAttribute('max', maxDate);

    const today = new Date();
    const initialDate = (today.getFullYear() === year && today.getMonth() + 1 === month)
      ? `${yearStr}-${monthStr}-${String(today.getDate()).padStart(2, '0')}`
      : minDate;
    setDatePairValue(dateInput, dateDisplay, initialDate);

    editingTxnId = null;
    document.querySelector('#modal-add-txn .modal-title').innerText = '+ Thêm doanh thu';
    updateTxnAmountPreview();
    modalOverlay.classList.add('active');
  });

  const closeModal = () => {
    modalOverlay.classList.remove('active');
    editingTxnId = null;
    formTxn.reset();
    updateTxnAmountPreview();
  };
  btnCancel.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
      closeModal();
    }
  });

  setupVnDatePicker('txn-date', 'txn-date-display', 'txn-date-btn');
  setupVnDatePicker('rem-date', 'rem-date-display', 'rem-date-btn');

  formTxn.addEventListener('submit', (e) => {
    e.preventDefault();
    const dateInput = document.getElementById('txn-date');
    const dateDisplay = document.getElementById('txn-date-display');
    const parsedDate = vnToIsoDate(dateDisplay ? dateDisplay.value : '') || (isoToVnDate(dateInput.value) ? dateInput.value : null);
    const desc = document.getElementById('txn-desc').value.trim();
    const rawCashStr = txnCashInput ? txnCashInput.value.trim() : '';
    const rawTransferStr = txnTransferInput ? txnTransferInput.value.trim() : '';
    const cashAmount = rawCashStr === '' ? 0 : parseInt(rawCashStr, 10);
    const transferAmount = rawTransferStr === '' ? 0 : parseInt(rawTransferStr, 10);

    if (!parsedDate) {
      showToast('⚠️ Ngày không hợp lệ! Vui lòng nhập theo dạng DD/MM/YYYY.');
      if (dateDisplay) dateDisplay.focus();
      return;
    }

    const minDate = dateInput.getAttribute('min');
    const maxDate = dateInput.getAttribute('max');
    if ((minDate && parsedDate < minDate) || (maxDate && parsedDate > maxDate)) {
      showToast(`⚠️ Ngày phải nằm trong khoảng ${isoToVnDate(minDate)} - ${isoToVnDate(maxDate)}!`);
      if (dateDisplay) dateDisplay.focus();
      return;
    }

    setDatePairValue(dateInput, dateDisplay, parsedDate);
    const date = parsedDate;

    if (!desc || Number.isNaN(cashAmount) || Number.isNaN(transferAmount) || cashAmount < 0 || transferAmount < 0) {
      showToast('⚠️ Vui lòng điền đầy đủ và đúng thông tin!');
      return;
    }

    const amount = cashAmount + transferAmount;

    if (editingTxnId) {
      const txn = appData.transactions.find(t => t.id === editingTxnId);
      if (txn) {
        txn.date = date;
        txn.description = desc;
        txn.cashAmount = cashAmount;
        txn.transferAmount = transferAmount;
        txn.amount = amount;
        showToast('✅ Đã cập nhật giao dịch thành công!');
      }
      editingTxnId = null;
    } else {
      appData.transactions.push({
        id: generateId(),
        date,
        description: desc,
        cashAmount,
        transferAmount,
        amount
      });
      showToast('✅ Đã lưu giao dịch thành công!');
    }

    saveToStorage();
    const [tYear, tMonth] = date.split('-');
    currentPeriod = `${tYear}-${tMonth}`;
    closeModal();
    updateUI();
  });

  // Native Month/Year Pickers (Header, Export S1a-HKD, Export Excel Month)
  const headerMonthBtn = document.getElementById('header-month');
  const headerMonthNative = document.getElementById('header-month-native');
  if (headerMonthBtn && headerMonthNative) {
    headerMonthBtn.addEventListener('click', () => {
      headerMonthNative.value = currentPeriod;
      openNativePicker(headerMonthNative);
    });
    const onHeaderMonthChange = () => {
      const val = headerMonthNative.value;
      if (/^\d{4}-\d{2}$/.test(val) && val !== currentPeriod) {
        currentPeriod = val;
        switchTab('list');
        updateUI();
      }
    };
    headerMonthNative.addEventListener('change', onHeaderMonthChange);
    headerMonthNative.addEventListener('input', onHeaderMonthChange);
  }

  setupVnMonthPicker('export-month-native', 'export-month-display', 'export-month-btn', (val) => {
    if (val !== currentPeriod) {
      currentPeriod = val;
      updateUI();
    }
  });
  setupVnMonthPicker('excel-month-native', 'excel-month-display', 'excel-month-btn');

  // Unlimited Year Stepper for Export Excel Year
  const excelYearInput = document.getElementById('excel-year-input');
  const excelYearPrev = document.getElementById('excel-year-prev');
  const excelYearNext = document.getElementById('excel-year-next');
  const stepExcelYear = (delta) => {
    if (!excelYearInput) return;
    const minY = parseInt(excelYearInput.min, 10) || 2000;
    const maxY = parseInt(excelYearInput.max, 10) || 2100;
    const cur = parseInt(excelYearInput.value, 10) || new Date().getFullYear();
    excelYearInput.value = String(Math.min(maxY, Math.max(minY, cur + delta)));
  };
  if (excelYearPrev) excelYearPrev.addEventListener('click', () => stepExcelYear(-1));
  if (excelYearNext) excelYearNext.addEventListener('click', () => stepExcelYear(1));

  setupMonthTabs();

  // Settings form
  document.getElementById('form-settings').addEventListener('submit', (e) => {
    e.preventDefault();
    appData.settings.name = document.getElementById('set-name').value.trim();
    appData.settings.address = document.getElementById('set-address').value.trim();
    appData.settings.tin = document.getElementById('set-tin').value.trim();
    appData.settings.location = document.getElementById('set-location').value.trim();
    appData.settings.method = document.getElementById('set-method').value;

    saveToStorage();
    updateUI();
    showToast('💾 Đã lưu thông tin hộ kinh doanh!');
  });

  // Open backup folder button
  const btnOpenBackupFolder = document.getElementById('btn-open-backup-folder');
  if (btnOpenBackupFolder) {
    btnOpenBackupFolder.addEventListener('click', async () => {
      const ok = await NativeBridge.openBackupFolder();
      if (!ok) {
        showToast('⚠️ Không thể mở thư mục lưu.');
      }
    });
  }

  // Privacy modal
  const modalPrivacy = document.getElementById('modal-privacy');
  const btnOpenPrivacy = document.getElementById('btn-open-privacy');
  const btnClosePrivacy = document.getElementById('btn-close-privacy');
  if (btnOpenPrivacy && modalPrivacy) {
    btnOpenPrivacy.addEventListener('click', () => modalPrivacy.classList.add('active'));
  }
  if (btnClosePrivacy && modalPrivacy) {
    btnClosePrivacy.addEventListener('click', () => modalPrivacy.classList.remove('active'));
  }

  // Real Tax Reminders
  const formReminder = document.getElementById('form-reminder');
  if (formReminder) {
    formReminder.addEventListener('submit', handleCreateReminder);
  }
  const btnExportIcs = document.getElementById('btn-export-ics');
  if (btnExportIcs) {
    btnExportIcs.addEventListener('click', exportRemindersIcs);
  }
  const remindersListEl = document.getElementById('reminders-list');
  if (remindersListEl) {
    remindersListEl.addEventListener('click', (e) => {
      const delBtn = e.target.closest('.btn-delete-rem');
      if (delBtn) {
        const remId = delBtn.getAttribute('data-rem-id');
        if (remId) deleteReminder(remId);
      }
    });
  }

  const btnAckReminder = document.getElementById('btn-ack-reminder');
  if (btnAckReminder) {
    btnAckReminder.addEventListener('click', acknowledgeDueReminder);
  }

  // Copy reminder text
  document.getElementById('btn-copy-reminder').addEventListener('click', () => {
    const reminderText = document.getElementById('reminder-text').innerText;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(reminderText).then(() => {
        showToast('📋 Đã sao chép nội dung thông báo!');
      }).catch(() => showToast('⚠️ Không thể sao chép tự động.'));
    }
  });

  // Data backup operations
  document.getElementById('btn-export-json').addEventListener('click', exportBackup);
  document.getElementById('file-import').addEventListener('change', importBackup);
  document.getElementById('btn-clear-db').addEventListener('click', clearDatabase);

  // Support author: copy bank account number
  const btnCopyStk = document.getElementById('btn-copy-stk');
  if (btnCopyStk) {
    btnCopyStk.addEventListener('click', () => {
      const stk = '0968209888';
      const fallbackCopy = () => {
        const ta = document.createElement('textarea');
        ta.value = stk;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('📋 Đã sao chép STK 0968209888 (MB Bank)!');
        } catch {
          showToast('⚠️ Không thể sao chép tự động.');
        }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(stk)
          .then(() => showToast('📋 Đã sao chép STK 0968209888 (MB Bank)!'))
          .catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  }

  // Confirm Dialog
  document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
    document.getElementById('modal-confirm').classList.remove('active');
    confirmCallback = null;
  });
  document.getElementById('btn-confirm-ok').addEventListener('click', () => {
    document.getElementById('modal-confirm').classList.remove('active');
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });

  // Printing
  document.getElementById('btn-print-view').addEventListener('click', openPrintPreview);
  document.getElementById('btn-close-print').addEventListener('click', closePrintPreview);
  document.getElementById('btn-do-print').addEventListener('click', () => window.print());
  const btnTogglePrintZoom = document.getElementById('btn-toggle-print-zoom');
  if (btnTogglePrintZoom) {
    btnTogglePrintZoom.addEventListener('click', togglePrintPreviewZoom);
  }
  window.addEventListener('resize', updatePrintPreviewScale);
  window.addEventListener('orientationchange', () => setTimeout(updatePrintPreviewScale, 150));

  // Excel exports
  const btnExportExcelMonth = document.getElementById('btn-export-excel-month');
  const btnExportExcelYear = document.getElementById('btn-export-excel-year');
  if (btnExportExcelMonth) {
    btnExportExcelMonth.addEventListener('click', () => {
      const period = document.getElementById('excel-month-native')?.value || currentPeriod;
      if (/^\d{4}-\d{2}$/.test(period)) {
        exportToExcel(period, false);
      } else {
        showToast('⚠️ Vui lòng chọn tháng/năm hợp lệ!');
      }
    });
  }
  if (btnExportExcelYear) {
    btnExportExcelYear.addEventListener('click', () => {
      const yearStr = String(document.getElementById('excel-year-input')?.value || '').trim();
      if (/^\d{4}$/.test(yearStr)) {
        exportToExcel(yearStr, true);
      } else {
        showToast('⚠️ Vui lòng nhập năm hợp lệ (4 chữ số)!');
      }
    });
  }

  setupDragAndDropDelegation();
  setupContextMenus();
  setupFileDragAndDrop();
  setupGlobalSearch();
}

// --- Tabs & UI Updates ---

function switchTab(tabId) {
  activeTab = tabId;
  const appContainer = document.querySelector('.app-container');
  if (appContainer) appContainer.scrollTop = 0;

  Object.keys(views).forEach(tab => {
    views[tab].classList.toggle('active', tab === tabId);
  });
  Object.keys(navButtons).forEach(tab => {
    navButtons[tab].classList.toggle('active', tab === tabId);
  });

  const fab = document.getElementById('fab-add');
  fab.style.display = tabId === 'list' ? 'flex' : 'none';
  updateUI();
}

function updateUI() {
  updateHeaderMonth();
  const txns = getFilteredTransactions();
  let totalCash = 0;
  let totalTransfer = 0;
  txns.forEach(item => {
    const { cash, transfer } = getTxAmounts(item);
    totalCash += cash;
    totalTransfer += transfer;
  });
  const total = totalCash + totalTransfer;

  document.getElementById('summary-total').innerText = formatVND(total);
  document.getElementById('summary-count').innerText = `${txns.length} giao dịch`;
  const summaryCashEl = document.getElementById('summary-cash');
  if (summaryCashEl) summaryCashEl.innerText = formatVND(totalCash);
  const summaryTransferEl = document.getElementById('summary-transfer');
  if (summaryTransferEl) summaryTransferEl.innerText = formatVND(totalTransfer);
  const listCounter = document.getElementById('list-counter');
  if (listCounter) listCounter.innerText = String(txns.length);

  if (activeTab === 'list') {
    renderLedgerList(txns);
  } else if (activeTab === 'calendar') {
    renderCalendarSection();
  }
}

function getFilteredTransactions() {
  return appData.transactions.filter(item => String(item.date || '').startsWith(currentPeriod));
}

function updateHeaderMonth() {
  const formatted = formatPeriodVN(currentPeriod);
  document.getElementById('month-display-header').innerText = formatted;

  const headerNative = document.getElementById('header-month-native');
  if (headerNative) headerNative.value = currentPeriod;

  setMonthPairValue(
    document.getElementById('export-month-native'),
    document.getElementById('export-month-display'),
    currentPeriod
  );
  setMonthPairValue(
    document.getElementById('excel-month-native'),
    document.getElementById('excel-month-display'),
    currentPeriod
  );

  updateMonthTabsUI();
}

// --- Ledger Rendering ---

function renderLedgerList(txns) {
  const listContainer = document.getElementById('ledger-list-container');
  const emptyState = document.getElementById('ledger-empty');

  if (txns.length === 0) {
    listContainer.innerHTML = '';
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';
  const sortedTxns = [...txns].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  listContainer.innerHTML = sortedTxns.map(item => {
    const safeId = escapeHtml(item.id);
    const safeDate = escapeHtml(formatDateVN(item.date));
    const safeDesc = escapeHtml(item.description);
    const { cash, transfer, total } = getTxAmounts(item);

    let rightHtml = '';
    if (cash > 0 && transfer > 0) {
      rightHtml = `
        <div class="ledger-item-amount">${escapeHtml(formatVND(total))}</div>
        <div class="ledger-split-details">
          <span>TM: ${escapeHtml(formatVND(cash))}</span>
          <span>CK: ${escapeHtml(formatVND(transfer))}</span>
        </div>
      `;
    } else if (cash > 0) {
      rightHtml = `
        <div class="ledger-item-amount">${escapeHtml(formatVND(cash))}</div>
        <span class="payment-badge cash">Tiền mặt</span>
      `;
    } else if (transfer > 0) {
      rightHtml = `
        <div class="ledger-item-amount">${escapeHtml(formatVND(transfer))}</div>
        <span class="payment-badge transfer">Chuyển khoản</span>
      `;
    } else {
      rightHtml = `<div class="ledger-item-amount zero">-</div>`;
    }

    return `
      <div class="ledger-item" data-id="${safeId}" draggable="true">
        <div class="ledger-item-left">
          <div class="ledger-item-date">
            <i data-lucide="calendar" class="nav-icon" style="width:14px;height:14px;color:var(--text-light)"></i>
            ${safeDate}
          </div>
          <div class="ledger-item-desc">${safeDesc}</div>
        </div>
        <div class="ledger-item-right">
          ${rightHtml}
        </div>
      </div>
    `;
  }).join('');

  refreshIcons();
}

window.deleteTransaction = function(id) {
  showCustomConfirm(
    'Xác nhận xóa',
    'Bạn có chắc chắn muốn xóa giao dịch này? Hành động này không thể hoàn tác.',
    () => {
      appData.transactions = appData.transactions.filter(item => item.id !== id);
      saveToStorage();
      updateUI();
      showToast('🗑️ Đã xóa giao dịch.');
    }
  );
};

// --- Tax Calendar & Real Reminders ---

function renderCalendarSection() {
  const activeYear = parseInt(currentPeriod.split('-')[0], 10);
  const deadlineYear = activeYear + 1;
  const today = new Date();
  // Local time deadline: 31/01/{deadlineYear} 23:59:59
  const deadline = new Date(deadlineYear, 0, 31, 23, 59, 59);
  const diffTime = deadline.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Dynamic milestone card updates
  const dayEl = document.getElementById('milestone-day');
  const monthYearEl = document.getElementById('milestone-month-year');
  const titleYearEl = document.getElementById('milestone-title-year');
  const descYearEl = document.getElementById('milestone-desc-year');
  if (dayEl) dayEl.innerText = '31';
  if (monthYearEl) monthYearEl.innerText = `01/${deadlineYear}`;
  if (titleYearEl) titleYearEl.innerText = `Kê khai DT cả năm ${activeYear}`;
  if (descYearEl) {
    descYearEl.innerText = `Khai tổng doanh thu từ 01/01-31/12/${activeYear}. HKD đang hoạt động chỉ cần 1 lần kê khai mỗi năm. Hạn: 31/1/${deadlineYear}.`;
  }

  const counterBadge = document.getElementById('deadline-counter-badge');
  if (diffDays > 0) {
    counterBadge.innerText = `📅 Còn ${diffDays} ngày`;
    counterBadge.className = 'milestone-badge';
  } else {
    counterBadge.innerText = '📅 Quá hạn';
    counterBadge.className = 'milestone-badge alert';
  }

  // Default suggested reminder date: 7 days before 31/1/{deadlineYear} -> 24/01/{deadlineYear}
  const remDateInput = document.getElementById('rem-date');
  const remDateDisplay = document.getElementById('rem-date-display');
  const remTitleInput = document.getElementById('rem-title');
  if (remDateInput && !remDateInput.value && (!remDateDisplay || !remDateDisplay.value.trim())) {
    setDatePairValue(remDateInput, remDateDisplay, `${deadlineYear}-01-24`);
  } else if (remDateInput && remDateInput.value && remDateDisplay && !remDateDisplay.value.trim()) {
    remDateDisplay.value = isoToVnDate(remDateInput.value);
  }
  if (remTitleInput && !remTitleInput.value) {
    remTitleInput.placeholder = `Nhắc kê khai DT cả năm ${activeYear} (Hạn 31/1/${deadlineYear})`;
  }

  const reminderBox = document.getElementById('reminder-text');
  const remainingDaysText = diffDays > 0 ? `(còn ${diffDays} ngày)` : '(đã quá hạn)';
  reminderBox.innerText = `🔔 NHẮC KÊ KHAI DOANH THU – NHÓM 1 HKD
==============================
📅 HKD ĐÃ HOẠT ĐỘNG – 1 MỐC KÊ KHAI:
   Hạn: 31/1/${deadlineYear} – Khai DT cả năm ${activeYear} ${remainingDaysText}
==============================
✅ Nhóm 1 (DT <= 1 tỷ/năm):
   • Miễn GTGT và TNCN
   • Chỉ kê khai doanh thu
   • Không bắt buộc hóa đơn
==============================
📌 Các bước:
1. Kiểm tra sổ S1a-HKD đầy đủ
2. Lập tờ khai doanh thu HKD (01/CNKD)
3. Nộp qua eTax Mobile hoặc CQT
==============================
🏫 Căn cứ: TT 152/2025/TT-BTC (31/12/2025)`;

  renderRemindersList();
}

async function handleCreateReminder(e) {
  e.preventDefault();
  const remDateInput = document.getElementById('rem-date');
  const remDateDisplay = document.getElementById('rem-date-display');
  const dueDate = vnToIsoDate(remDateDisplay ? remDateDisplay.value : '') || (isoToVnDate(remDateInput.value) ? remDateInput.value : null);
  const dueTime = document.getElementById('rem-time').value || '09:00';
  const activeYear = parseInt(currentPeriod.split('-')[0], 10);
  const titleInput = document.getElementById('rem-title');
  const noteInput = document.getElementById('rem-note');

  if (!dueDate) {
    showToast('⚠️ Ngày nhắc không hợp lệ! Vui lòng nhập DD/MM/YYYY.');
    if (remDateDisplay) remDateDisplay.focus();
    return;
  }
  setDatePairValue(remDateInput, remDateDisplay, dueDate);

  const title = titleInput.value.trim() || `Nhắc kê khai DT cả năm ${activeYear}`;
  const note = noteInput.value.trim() || `Kiểm tra sổ S1a-HKD và nộp tờ khai 01/CNKD trước hạn 31/1/${activeYear + 1}.`;

  const reminderObj = {
    id: generateId(),
    title,
    dueDate,
    dueTime,
    note,
    notified: false
  };

  if (isHarmonyEnv() && typeof window.HarmonyBridge.scheduleTaxReminder === 'function') {
    try {
      const nativeId = await window.HarmonyBridge.scheduleTaxReminder(title, dueDate, dueTime, note);
      if (typeof nativeId === 'number' && Number.isFinite(nativeId) && nativeId >= 0) {
        reminderObj.nativeReminderId = nativeId;
      }
    } catch (err) {
      console.error('HarmonyBridge.scheduleTaxReminder error:', err);
    }
  } else if (isAndroidEnv() && typeof window.AndroidBridge.scheduleTaxReminder === 'function') {
    try {
      const nativeId = await window.AndroidBridge.scheduleTaxReminder(title, dueDate, dueTime, note);
      if (typeof nativeId === 'number' && Number.isFinite(nativeId) && nativeId >= 0) {
        reminderObj.nativeReminderId = nativeId;
      }
    } catch (err) {
      console.error('AndroidBridge.scheduleTaxReminder error:', err);
    }
  }

  appData.reminders.push(reminderObj);

  saveToStorage();
  titleInput.value = '';
  noteInput.value = '';
  renderRemindersList();
  checkDueReminders();
  showToast('🔔 Đã tạo lịch nhắc thuế thành công!');
}

function deleteReminder(id) {
  const target = appData.reminders.find(r => r.id === id);
  if (
    target &&
    typeof target.nativeReminderId === 'number' &&
    target.nativeReminderId >= 0
  ) {
    if (isHarmonyEnv() && typeof window.HarmonyBridge.cancelTaxReminder === 'function') {
      Promise.resolve(window.HarmonyBridge.cancelTaxReminder(target.nativeReminderId)).catch((err) => {
        console.error('HarmonyBridge.cancelTaxReminder error:', err);
      });
    } else if (isAndroidEnv() && typeof window.AndroidBridge.cancelTaxReminder === 'function') {
      Promise.resolve(window.AndroidBridge.cancelTaxReminder(target.nativeReminderId)).catch((err) => {
        console.error('AndroidBridge.cancelTaxReminder error:', err);
      });
    }
  }
  appData.reminders = appData.reminders.filter(r => r.id !== id);
  if (activeBannerReminderId === id) {
    activeBannerReminderId = null;
    document.getElementById('due-reminder-banner').classList.remove('active');
  }
  saveToStorage();
  renderRemindersList();
  showToast('🗑️ Đã xóa lịch nhắc.');
}

function renderRemindersList() {
  const listEl = document.getElementById('reminders-list');
  const counterEl = document.getElementById('reminders-counter');
  if (!listEl) return;

  const reminders = Array.isArray(appData.reminders) ? appData.reminders : [];
  if (counterEl) counterEl.innerText = String(reminders.length);

  if (reminders.length === 0) {
    listEl.innerHTML = '<div class="reminder-empty-note">Chưa có lịch nhắc nào. Hãy chọn ngày/giờ ở trên và bấm "Tạo lịch nhắc".</div>';
    return;
  }

  const sorted = [...reminders].sort((a, b) => `${a.dueDate}T${a.dueTime}`.localeCompare(`${b.dueDate}T${b.dueTime}`));
  listEl.innerHTML = sorted.map(r => {
    const safeId = escapeHtml(r.id);
    const safeTitle = escapeHtml(r.title);
    const safeDate = escapeHtml(formatDateVN(r.dueDate));
    const safeTime = escapeHtml(r.dueTime || '09:00');
    const safeNote = escapeHtml(r.note);
    const statusBadge = r.notified
      ? '<span class="reminder-status-pill done">Đã nhắc</span>'
      : '<span class="reminder-status-pill">Đang bật</span>';
    return `
      <div class="reminder-item-card ${r.notified ? 'notified' : ''}">
        <div>
          <div class="reminder-item-title">${safeTitle}${statusBadge}</div>
          <div class="reminder-item-meta">⏰ ${safeTime} • Ngày ${safeDate}</div>
          ${safeNote ? `<div class="reminder-item-note">${safeNote}</div>` : ''}
        </div>
        <button type="button" class="btn-delete-rem" data-rem-id="${safeId}" title="Xóa lịch nhắc">
          <i data-lucide="trash-2" style="width: 15px; height: 15px;"></i>
        </button>
      </div>
    `;
  }).join('');

  refreshIcons();
}

function parseLocalReminderDateTime(dueDate, dueTime) {
  const [y, m, d] = String(dueDate).split('-').map(n => parseInt(n, 10));
  const [hh, mm] = String(dueTime || '09:00').split(':').map(n => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
}

function checkDueReminders() {
  if (!Array.isArray(appData.reminders) || appData.reminders.length === 0) return;
  const now = new Date();
  const dueList = appData.reminders.filter(r => !r.notified && now >= parseLocalReminderDateTime(r.dueDate, r.dueTime));
  if (dueList.length === 0) return;

  const firstDue = dueList[0];
  if (activeBannerReminderId !== firstDue.id) {
    activeBannerReminderId = firstDue.id;
    const banner = document.getElementById('due-reminder-banner');
    document.getElementById('due-reminder-title').innerText = `🔔 ${firstDue.title}`;
    document.getElementById('due-reminder-note').innerText = `${firstDue.note || 'Đã đến giờ nhắc kê khai thuế.'} (${firstDue.dueTime} ${formatDateVN(firstDue.dueDate)})`;
    banner.classList.add('active');

    NativeBridge.sendNotification(
      `Sổ S1a-HKD: ${firstDue.title}`,
      firstDue.note || `Đã đến lịch nhắc thuế lúc ${firstDue.dueTime} ngày ${formatDateVN(firstDue.dueDate)}.`
    );
  }
}

function acknowledgeDueReminder() {
  if (!activeBannerReminderId) return;
  const rem = appData.reminders.find(r => r.id === activeBannerReminderId);
  if (rem) {
    rem.notified = true;
    saveToStorage();
  }
  activeBannerReminderId = null;
  document.getElementById('due-reminder-banner').classList.remove('active');
  if (activeTab === 'calendar') renderRemindersList();
  // Immediately check if another reminder is also due
  checkDueReminders();
}

function formatIcsLocalDateTime(dueDate, dueTime) {
  const [y, m, d] = String(dueDate).split('-');
  const [hh, mm] = String(dueTime || '09:00').split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function escapeIcsText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

async function exportRemindersIcs() {
  const activeYear = parseInt(currentPeriod.split('-')[0], 10);
  const deadlineYear = activeYear + 1;
  let items = appData.reminders.filter(r => !r.notified);

  // If user has no active reminders yet, export from current form inputs or default 24/01
  if (items.length === 0) {
    const remDateDisplay = document.getElementById('rem-date-display');
    const remDateInput = document.getElementById('rem-date');
    const parsedRemDate = vnToIsoDate(remDateDisplay ? remDateDisplay.value : '') || (isoToVnDate(remDateInput.value) ? remDateInput.value : null);
    const dueDate = parsedRemDate || `${deadlineYear}-01-24`;
    const dueTime = document.getElementById('rem-time').value || '09:00';
    const title = document.getElementById('rem-title').value.trim() || `Nhắc kê khai DT cả năm ${activeYear}`;
    const note = document.getElementById('rem-note').value.trim() || `Hạn nộp tờ khai S1a-HKD: 31/1/${deadlineYear}.`;
    items = [{ id: generateId(), title, dueDate, dueTime, note }];
  }

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AChauMobile//SoDoanhThu S1a-HKD//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  for (const r of items) {
    const dtStart = formatIcsLocalDateTime(r.dueDate, r.dueTime);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.id}@s1ahkd.achaumobile.vn`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dtStart}`,
      `SUMMARY:${escapeIcsText(r.title)}`,
      `DESCRIPTION:${escapeIcsText(r.note || 'Nhắc kê khai thuế S1a-HKD')}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(r.title)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');

  const icsContent = lines.join('\r\n');
  const filename = `Lich_Nhac_Thue_S1a_HKD_${activeYear}.ics`;

  const tauriRes = await NativeBridge.saveFile(filename, icsContent, false);
  if (tauriRes === true) {
    showToast('📅 Đã xuất file lịch (.ics) thành công!');
    return;
  }
  if (tauriRes === false) {
    showToast('⚠️ Đã hủy xuất file lịch (.ics).');
    return;
  }

  // Browser fallback
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('📅 Đã tải file lịch (.ics)! Mở file để nạp vào Lịch.');
}

// --- Print Preview ---

const PRINT_A4_WIDTH_PX = 794;
let printZoomMode = 'fit';

function computePrintPreviewScale(containerWidth, mode = 'fit') {
  if (mode === 'actual' || !containerWidth || containerWidth >= PRINT_A4_WIDTH_PX) {
    return 1;
  }
  return Math.min(1, Math.max(0.2, (containerWidth - 16) / PRINT_A4_WIDTH_PX));
}

function updatePrintPreviewScale() {
  const overlay = document.getElementById('print-preview-overlay');
  const container = document.getElementById('print-document-container');
  const wrapper = document.getElementById('print-scale-wrapper');
  const paper = document.getElementById('print-a4-page');
  const zoomBtn = document.getElementById('btn-toggle-print-zoom');
  if (!overlay || !overlay.classList.contains('active') || !container || !wrapper || !paper) return;

  const containerWidth = container.clientWidth || window.innerWidth;
  const scale = computePrintPreviewScale(containerWidth, printZoomMode);

  paper.style.transform = scale < 1 ? `scale(${scale})` : 'none';
  paper.style.transformOrigin = 'top left';

  const paperHeight = paper.scrollHeight || 1123;
  wrapper.style.width = `${Math.round(PRINT_A4_WIDTH_PX * scale)}px`;
  wrapper.style.height = `${Math.round(paperHeight * scale)}px`;

  if (zoomBtn && zoomBtn.dataset.mode !== printZoomMode) {
    zoomBtn.dataset.mode = printZoomMode;
    const isActual = printZoomMode === 'actual';
    zoomBtn.setAttribute('aria-pressed', isActual ? 'true' : 'false');
    zoomBtn.innerHTML = isActual
      ? '<i data-lucide="minimize-2" style="width: 16px; height: 16px;"></i><span>Vừa màn</span>'
      : '<i data-lucide="zoom-in" style="width: 16px; height: 16px;"></i><span>Phóng to</span>';
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }
}

function togglePrintPreviewZoom() {
  printZoomMode = printZoomMode === 'fit' ? 'actual' : 'fit';
  updatePrintPreviewScale();
  const container = document.getElementById('print-document-container');
  if (container) {
    container.scrollLeft = 0;
  }
}

function openPrintPreview() {
  const overlay = document.getElementById('print-preview-overlay');

  document.getElementById('print-hkd-name').textContent = appData.settings.name || '.............................................';
  document.getElementById('print-hkd-address').textContent = appData.settings.address || '.............................................';
  document.getElementById('print-hkd-tin').textContent = appData.settings.tin || '.............................................';
  document.getElementById('print-hkd-location').textContent = appData.settings.location || '.............................................';

  const [year, month] = currentPeriod.split('-');
  const periodLabel = `Tháng ${parseInt(month, 10)}/${year}`;
  document.getElementById('print-period-title').textContent = `Kỳ kê khai: ${periodLabel}`;

  const txns = getFilteredTransactions();
  const printTableBody = document.getElementById('print-table-body');

  if (txns.length === 0) {
    printTableBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; font-style: italic;">Chưa có dữ liệu trong tháng này</td>
      </tr>
      <tr class="total-row">
        <td colspan="2" class="text-left">Tổng doanh thu ${escapeHtml(periodLabel)}</td>
        <td class="text-right">0</td>
        <td class="text-right">0</td>
      </tr>
      <tr class="total-row">
        <td colspan="2" class="text-left">Tổng cộng (Tiền mặt + Chuyển khoản)</td>
        <td colspan="2" class="text-right">0</td>
      </tr>
    `;
  } else {
    const sorted = [...txns].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    let totalCash = 0;
    let totalTransfer = 0;

    let rowsHTML = sorted.map(item => {
      const { cash, transfer } = getTxAmounts(item);
      totalCash += cash;
      totalTransfer += transfer;
      const cashCell = cash > 0 ? escapeHtml(formatNumber(cash)) : '-';
      const transferCell = transfer > 0 ? escapeHtml(formatNumber(transfer)) : '-';
      return `
        <tr>
          <td>${escapeHtml(formatDateVN(item.date))}</td>
          <td class="text-left">${escapeHtml(item.description)}</td>
          <td class="text-right">${cashCell}</td>
          <td class="text-right">${transferCell}</td>
        </tr>
      `;
    }).join('');

    const totalAll = totalCash + totalTransfer;
    rowsHTML += `
      <tr class="total-row">
        <td colspan="2" class="text-left">Tổng doanh thu ${escapeHtml(periodLabel)}</td>
        <td class="text-right">${escapeHtml(formatNumber(totalCash))}</td>
        <td class="text-right">${escapeHtml(formatNumber(totalTransfer))}</td>
      </tr>
      <tr class="total-row">
        <td colspan="2" class="text-left">Tổng cộng (Tiền mặt + Chuyển khoản)</td>
        <td colspan="2" class="text-right">${escapeHtml(formatNumber(totalAll))}</td>
      </tr>
    `;
    printTableBody.innerHTML = rowsHTML;
  }

  printZoomMode = 'fit';
  overlay.classList.add('active');
  const container = document.getElementById('print-document-container');
  if (container) {
    container.scrollTop = 0;
    container.scrollLeft = 0;
  }
  updatePrintPreviewScale();
  requestAnimationFrame(updatePrintPreviewScale);
}

function closePrintPreview() {
  document.getElementById('print-preview-overlay').classList.remove('active');
}

// --- Backup & Restore ---

async function exportBackup() {
  const dataStr = JSON.stringify(appData, null, 2);
  const filename = `S1A_HKD_Backup_${currentPeriod}.json`;

  const tauriRes = await NativeBridge.saveFile(filename, dataStr, false);
  if (tauriRes === true) {
    showToast('📥 Đã lưu file backup thành công!');
    return;
  }
  if (tauriRes === false) {
    showToast('⚠️ Lưu file backup thất bại hoặc đã hủy!');
    return;
  }

  const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('📥 Đã tải file backup thành công!');
}

function processImportedJsonFile(file) {
  if (!file) return;
  if (file.size > MAX_IMPORT_SIZE_BYTES) {
    showToast('⚠️ File JSON vượt quá giới hạn 5 MB!');
    return;
  }
  const fileReader = new FileReader();
  fileReader.onload = function(event) {
    try {
      const parsedData = JSON.parse(event.target.result);
      if (parsedData && (parsedData.settings || parsedData.transactions || parsedData.reminders)) {
        appData = normalizeAppData(parsedData);
        saveToStorage();
        populateSettingsForm();
        updateUI();
        checkDueReminders();
        showToast(`📁 Đã phục hồi ${appData.transactions.length} giao dịch từ file JSON!`);
      } else {
        showToast('⚠️ Định dạng file backup không đúng!');
      }
    } catch (_) {
      showToast('⚠️ Không thể đọc file. Lỗi dữ liệu JSON!');
    }
  };
  fileReader.readAsText(file);
}

function importBackup(e) {
  const file = e.target.files && e.target.files[0];
  processImportedJsonFile(file);
  e.target.value = '';
}

function handleFileDrop(file) {
  processImportedJsonFile(file);
}

function clearDatabase() {
  showCustomConfirm(
    'CẢNH BÁO XÓA SẠCH DỮ LIỆU',
    'Cảnh báo: Hành động này sẽ xóa toàn bộ dữ liệu (giao dịch, lịch nhắc, cài đặt) trong ứng dụng và file backup. Bạn có chắc chắn muốn xóa?',
    () => {
      try {
        localStorage.setItem('s1a_hkd_initialized', 'true');
        localStorage.removeItem('s1a_hkd_data');
      } catch (_) {}

      appData = normalizeAppData({});
      activeBannerReminderId = null;
      document.getElementById('due-reminder-banner').classList.remove('active');
      populateSettingsForm();
      saveToStorage();
      updateUI();
      NativeBridge.clearBackupFile();
      showToast('🗑️ Đã xóa sạch toàn bộ dữ liệu.');
    }
  );
}

// --- Formatting & Toast ---

function formatVND(amount) {
  return (Number(amount) || 0).toLocaleString('vi-VN') + ' đ';
}

function formatNumber(amount) {
  return (Number(amount) || 0).toLocaleString('vi-VN');
}

function isoToVnDate(isoStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
  if (!m) return '';
  const year = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function vnToIsoDate(vnStr) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(vnStr || '').trim());
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function setDatePairValue(hiddenInput, displayInput, isoDate) {
  const vn = isoToVnDate(isoDate);
  if (hiddenInput) hiddenInput.value = vn ? isoDate : '';
  if (displayInput) displayInput.value = vn;
}

function openNativePicker(inputEl) {
  if (!inputEl) return;
  if (typeof inputEl.showPicker === 'function') {
    try {
      inputEl.showPicker();
      return;
    } catch (_) {}
  }
  inputEl.focus();
  inputEl.click();
}

function formatPeriodVN(periodStr) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(periodStr || '').trim());
  if (!m) return '';
  return `Tháng ${parseInt(m[2], 10)}/${m[1]}`;
}

function setMonthPairValue(nativeInput, displayInput, periodStr) {
  const formatted = formatPeriodVN(periodStr);
  if (nativeInput) nativeInput.value = formatted ? periodStr : '';
  if (displayInput) displayInput.value = formatted;
}

function setupVnMonthPicker(nativeId, displayId, btnId, onChange) {
  const nativeInput = document.getElementById(nativeId);
  const displayInput = document.getElementById(displayId);
  const pickerBtn = document.getElementById(btnId);
  if (!nativeInput || !displayInput || !pickerBtn) return;

  const triggerPicker = () => {
    if (!/^\d{4}-\d{2}$/.test(nativeInput.value)) {
      nativeInput.value = currentPeriod;
    }
    openNativePicker(nativeInput);
  };
  pickerBtn.addEventListener('click', triggerPicker);
  displayInput.addEventListener('click', triggerPicker);

  const syncFromNative = () => {
    const val = nativeInput.value;
    if (/^\d{4}-\d{2}$/.test(val)) {
      displayInput.value = formatPeriodVN(val);
      if (typeof onChange === 'function') onChange(val);
    }
  };
  nativeInput.addEventListener('change', syncFromNative);
  nativeInput.addEventListener('input', syncFromNative);
}

function setupVnDatePicker(hiddenId, displayId, btnId) {
  const hiddenInput = document.getElementById(hiddenId);
  const displayInput = document.getElementById(displayId);
  const pickerBtn = document.getElementById(btnId);
  if (!hiddenInput || !displayInput || !pickerBtn) return;

  pickerBtn.addEventListener('click', () => {
    const parsed = vnToIsoDate(displayInput.value);
    if (parsed) hiddenInput.value = parsed;
    openNativePicker(hiddenInput);
  });

  const syncFromNative = () => {
    if (hiddenInput.value) {
      displayInput.value = isoToVnDate(hiddenInput.value);
    }
  };
  hiddenInput.addEventListener('change', syncFromNative);
  hiddenInput.addEventListener('input', syncFromNative);

  displayInput.addEventListener('input', () => {
    const iso = vnToIsoDate(displayInput.value);
    hiddenInput.value = iso || '';
  });

  displayInput.addEventListener('blur', () => {
    const iso = vnToIsoDate(displayInput.value);
    if (iso) {
      setDatePairValue(hiddenInput, displayInput, iso);
    } else if (!displayInput.value.trim()) {
      hiddenInput.value = '';
    }
  });
}

function formatDateVN(dateStr) {
  const vn = isoToVnDate(dateStr);
  if (vn) return vn;
  const parts = String(dateStr || '').split('-');
  if (parts.length !== 3) return String(dateStr || '');
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

// --- Drag & Drop Reorder ---

function setupDragAndDropDelegation() {
  const listContainer = document.getElementById('ledger-list-container');
  let draggedItemId = null;

  listContainer.addEventListener('dragstart', (e) => {
    const item = e.target.closest('.ledger-item');
    if (item) {
      draggedItemId = item.getAttribute('data-id');
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedItemId);
    }
  });

  listContainer.addEventListener('dragend', (e) => {
    const item = e.target.closest('.ledger-item');
    if (item) item.classList.remove('dragging');
    document.querySelectorAll('.ledger-item.drag-over').forEach(el => el.classList.remove('drag-over'));
  });

  listContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
    const item = e.target.closest('.ledger-item');
    if (item && item.getAttribute('data-id') !== draggedItemId) {
      document.querySelectorAll('.ledger-item.drag-over').forEach(el => {
        if (el !== item) el.classList.remove('drag-over');
      });
      item.classList.add('drag-over');
    }
  });

  listContainer.addEventListener('dragleave', (e) => {
    const item = e.target.closest('.ledger-item');
    if (item) item.classList.remove('drag-over');
  });

  listContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    const targetItem = e.target.closest('.ledger-item');
    if (targetItem) {
      const targetId = targetItem.getAttribute('data-id');
      if (draggedItemId && targetId && draggedItemId !== targetId) {
        reorderTransactions(draggedItemId, targetId);
      }
    }
    document.querySelectorAll('.ledger-item.drag-over').forEach(el => el.classList.remove('drag-over'));
  });
}

function reorderTransactions(sourceId, targetId) {
  const sortedTxns = [...appData.transactions].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const sourceIndex = sortedTxns.findIndex(t => t.id === sourceId);
  const targetIndex = sortedTxns.findIndex(t => t.id === targetId);
  if (sourceIndex !== -1 && targetIndex !== -1) {
    sortedTxns[sourceIndex].date = sortedTxns[targetIndex].date;
    const [removed] = sortedTxns.splice(sourceIndex, 1);
    const newTargetIndex = sortedTxns.findIndex(t => t.id === targetId);
    sortedTxns.splice(newTargetIndex, 0, removed);
    appData.transactions = sortedTxns;
    saveToStorage();
    updateUI();
    showToast('↕️ Đã di chuyển giao dịch.');
  }
}

// --- Context Menu & Edit/Duplicate ---

function setupContextMenus() {
  const menu = document.getElementById('custom-context-menu');
  const listContainer = document.getElementById('ledger-list-container');

  window.addEventListener('click', (e) => {
    if (!e.target.closest('#custom-context-menu')) menu.style.display = 'none';
  });

  listContainer.addEventListener('contextmenu', (e) => {
    const item = e.target.closest('.ledger-item');
    if (!item) return;
    e.preventDefault();
    menu.setAttribute('data-target-id', item.getAttribute('data-id'));
    menu.style.display = 'block';

    let x = e.clientX;
    let y = e.clientY;
    if (x + 175 > window.innerWidth) x = window.innerWidth - 180;
    if (y + 135 > window.innerHeight) y = window.innerHeight - 140;
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
  });

  document.getElementById('ctx-edit').addEventListener('click', () => {
    const id = menu.getAttribute('data-target-id');
    if (id) openEditModal(id);
    menu.style.display = 'none';
  });

  document.getElementById('ctx-duplicate').addEventListener('click', () => {
    const id = menu.getAttribute('data-target-id');
    if (id) duplicateTransaction(id);
    menu.style.display = 'none';
  });

  document.getElementById('ctx-delete').addEventListener('click', () => {
    const id = menu.getAttribute('data-target-id');
    if (id) deleteTransaction(id);
    menu.style.display = 'none';
  });
}

window.openEditModal = function(id) {
  const txn = appData.transactions.find(t => t.id === id);
  if (!txn) return;
  editingTxnId = id;

  document.querySelector('#modal-add-txn .modal-title').innerText = '✏️ Sửa doanh thu';
  const dateInput = document.getElementById('txn-date');
  const dateDisplay = document.getElementById('txn-date-display');
  const [yearStr, monthStr] = txn.date.split('-');
  const lastDay = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10), 0).getDate();
  dateInput.setAttribute('min', `${yearStr}-${monthStr}-01`);
  dateInput.setAttribute('max', `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`);
  setDatePairValue(dateInput, dateDisplay, txn.date);

  document.getElementById('txn-desc').value = txn.description;
  const { cash, transfer, total } = getTxAmounts(txn);
  const txnCashInput = document.getElementById('txn-cash');
  const txnTransferInput = document.getElementById('txn-transfer');
  if (txnCashInput) txnCashInput.value = cash > 0 ? String(cash) : '';
  if (txnTransferInput) txnTransferInput.value = transfer > 0 ? String(transfer) : '';

  const txnAmountPreview = document.getElementById('txn-amount-preview');
  if (txnAmountPreview) {
    txnAmountPreview.textContent = `Tổng: ${total.toLocaleString('vi-VN')} đ`;
  }
  document.getElementById('modal-add-txn').classList.add('active');
};

function duplicateTransaction(id) {
  const txn = appData.transactions.find(t => t.id === id);
  if (!txn) return;
  const { cash, transfer, total } = getTxAmounts(txn);
  appData.transactions.push({
    id: generateId(),
    date: txn.date,
    description: `${txn.description} (Bản sao)`,
    cashAmount: cash,
    transferAmount: transfer,
    amount: total
  });
  saveToStorage();
  updateUI();
  showToast('📋 Đã nhân bản giao dịch.');
}

// --- File Drag & Drop ---

function setupFileDragAndDrop() {
  const overlay = document.getElementById('drag-drop-overlay');
  let dragCounter = 0;

  window.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('drop', (e) => e.preventDefault());
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      dragCounter++;
      overlay.classList.add('active');
    }
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) overlay.classList.remove('active');
    }
  });
  overlay.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    overlay.classList.remove('active');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.toLowerCase().endsWith('.json')) {
        handleFileDrop(file);
      } else {
        showToast('⚠️ Vui lòng thả file có định dạng .json!');
      }
    }
  });
}

// --- Month Tabs & Period Selectors ---

function setupMonthTabs() {
  const tabsScroll = document.getElementById('month-tabs-scroll');
  const tabs = document.querySelectorAll('.month-tab');
  const navPrev = document.getElementById('month-nav-prev');
  const navNext = document.getElementById('month-nav-next');

  if (tabsScroll && tabs && navPrev && navNext) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const month = tab.getAttribute('data-month');
        const year = currentPeriod.split('-')[0];
        currentPeriod = `${year}-${month}`;
        switchTab('list');
      });
    });
    navPrev.addEventListener('click', () => tabsScroll.scrollBy({ left: -150, behavior: 'smooth' }));
    navNext.addEventListener('click', () => tabsScroll.scrollBy({ left: 150, behavior: 'smooth' }));
  }
}

function updateMonthTabsUI() {
  const currentMonth = currentPeriod.split('-')[1];
  const tabs = document.querySelectorAll('.month-tab');
  const tabsScroll = document.getElementById('month-tabs-scroll');
  tabs.forEach(tab => {
    const active = tab.getAttribute('data-month') === currentMonth;
    tab.classList.toggle('active', active);
    if (active && tabsScroll) {
      tab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });
}

function populatePeriodSelectors() {
  const headerNative = document.getElementById('header-month-native');
  if (headerNative) headerNative.value = currentPeriod;

  setMonthPairValue(
    document.getElementById('export-month-native'),
    document.getElementById('export-month-display'),
    currentPeriod
  );
  setMonthPairValue(
    document.getElementById('excel-month-native'),
    document.getElementById('excel-month-display'),
    currentPeriod
  );

  const excelYearInput = document.getElementById('excel-year-input');
  if (excelYearInput) {
    excelYearInput.value = String(new Date().getFullYear());
  }
}

// --- Excel / CSV Export ---

function buildS1aExcelPayload(txns, settings, periodTitle, periodLabel) {
  const name = (settings && settings.name) || '.............................................';
  const address = (settings && settings.address) || '.............................................';
  const tin = (settings && settings.tin) || '.............................................';
  const location = (settings && settings.location) || '.............................................';

  const data = [
    ['HỘ, CÁ NHÂN KINH DOANH:', name, '', ''],
    ['Địa chỉ:', address, '', ''],
    ['Mã số thuế:', tin, '', ''],
    ['', '', '', ''],
    ['SỔ CHI TIẾT DOANH THU BÁN HÀNG HÓA, DỊCH VỤ', '', '', ''],
    [`Địa điểm kinh doanh: ${location}`, '', '', ''],
    [periodTitle, '', '', ''],
    ['Đơn vị tính: đồng', '', '', ''],
    ['', '', '', ''],
    ['Ngày', 'Giao dịch', 'Số tiền', ''],
    ['', '', 'Tiền mặt', 'Chuyển khoản']
  ];

  const dataStartRow = data.length;
  let totalCash = 0;
  let totalTransfer = 0;

  txns.forEach(t => {
    const { cash, transfer } = getTxAmounts(t);
    totalCash += cash;
    totalTransfer += transfer;
    data.push([
      formatDateVN(t.date),
      t.description,
      cash > 0 ? cash : '-',
      transfer > 0 ? transfer : '-'
    ]);
  });

  const totalRow1 = data.length;
  data.push([`Tổng doanh thu ${periodLabel}`, '', totalCash, totalTransfer]);

  const totalRow2 = data.length;
  const totalAll = totalCash + totalTransfer;
  data.push(['Tổng cộng (Tiền mặt + Chuyển khoản)', '', totalAll, '']);

  const merges = [
    { s: { r: 4, c: 0 }, e: { r: 4, c: 3 } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: 3 } },
    { s: { r: 6, c: 0 }, e: { r: 6, c: 3 } },
    { s: { r: 9, c: 0 }, e: { r: 10, c: 0 } },
    { s: { r: 9, c: 1 }, e: { r: 10, c: 1 } },
    { s: { r: 9, c: 2 }, e: { r: 9, c: 3 } },
    { s: { r: totalRow1, c: 0 }, e: { r: totalRow1, c: 1 } },
    { s: { r: totalRow2, c: 0 }, e: { r: totalRow2, c: 1 } },
    { s: { r: totalRow2, c: 2 }, e: { r: totalRow2, c: 3 } }
  ];

  const cols = [{ wch: 16 }, { wch: 46 }, { wch: 20 }, { wch: 20 }];

  return { data, merges, cols, dataStartRow, totalRow1, totalRow2, totalCash, totalTransfer, totalAll };
}

async function exportToExcel(period, isYearly = false) {
  let txns = [];
  let periodTitle = '';
  let periodLabel = '';
  let filename = '';

  if (isYearly) {
    txns = appData.transactions.filter(item => String(item.date).startsWith(period));
    txns.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    periodLabel = `Cả năm ${period}`;
    periodTitle = `Kỳ kê khai: ${periodLabel}`;
    filename = `S1A_HKD_BaoCao_Nam_${period}.xlsx`;
  } else {
    const [yearStr, monthStr] = period.split('-');
    txns = appData.transactions.filter(item => String(item.date).startsWith(period));
    txns.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    periodLabel = `Tháng ${parseInt(monthStr, 10)}/${yearStr}`;
    periodTitle = `Kỳ kê khai: ${periodLabel}`;
    filename = `S1A_HKD_BaoCao_Thang_${monthStr}_${yearStr}.xlsx`;
  }

  const { data, merges, cols, dataStartRow, totalRow1, totalRow2 } = buildS1aExcelPayload(
    txns,
    appData.settings,
    periodTitle,
    periodLabel
  );

  if (window.XLSX) {
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!merges'] = merges;
    ws['!cols'] = cols;

    for (let r = dataStartRow; r <= totalRow2; r++) {
      for (const c of [2, 3]) {
        if (r === totalRow2 && c === 3) continue;
        const cellRef = XLSX.utils.encode_cell({ r, c });
        if (ws[cellRef] && typeof ws[cellRef].v === 'number') {
          ws[cellRef].t = 'n';
          ws[cellRef].z = '#,##0';
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'S1a-HKD');

    if (isTauriEnv() || isHarmonyEnv() || isAndroidEnv()) {
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const ok = await NativeBridge.saveFile(filename, wbout, true);
      showToast(ok ? '📊 Đã xuất file Excel thành công!' : '⚠️ Xuất file Excel thất bại hoặc đã hủy!');
    } else {
      XLSX.writeFile(wb, filename);
      showToast('📊 Đã xuất file Excel thành công!');
    }
    return;
  }

  // CSV fallback
  let csvContent = '\uFEFF';
  data.forEach(row => {
    csvContent += row.map(val => {
      const str = val === undefined || val === null ? '' : String(val);
      return /[,"\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(',') + '\n';
  });

  const csvFilename = filename.replace('.xlsx', '.csv');
  const tauriRes = await NativeBridge.saveFile(csvFilename, csvContent, false);
  if (tauriRes === true) {
    showToast('📊 Đã xuất file CSV thành công!');
  } else if (tauriRes === false) {
    showToast('⚠️ Xuất file CSV thất bại hoặc đã hủy!');
  } else {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', csvFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('📊 Đã tải file CSV!');
  }
}


// --- Global Search (Across All Months & Years) ---

function normalizeSearchText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function searchAllTransactions(query, transactions = appData.transactions) {
  const normQuery = normalizeSearchText(query);
  const list = Array.isArray(transactions) ? transactions : [];
  if (!normQuery) {
    return { results: [], totalCash: 0, totalTransfer: 0, total: 0 };
  }

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  const matched = [];

  for (const tx of list) {
    if (!tx || typeof tx !== 'object') continue;
    const { cash, transfer, total } = getTxAmounts(tx);
    const dateIso = String(tx.date || '');
    const dateVN = formatDateVN(dateIso);
    const monthYear = dateVN.length >= 10 ? dateVN.slice(3) : '';
    const payTerms = [];
    if (cash > 0) payTerms.push('tien mat tm');
    if (transfer > 0) payTerms.push('chuyen khoan ck');

    const haystack = [
      normalizeSearchText(tx.description),
      dateIso.toLowerCase(),
      dateVN.toLowerCase(),
      monthYear.toLowerCase(),
      String(cash),
      String(transfer),
      String(total),
      payTerms.join(' ')
    ].join(' ');

    const isMatch = tokens.every(tok => {
      if (haystack.includes(tok)) return true;
      const digitsOnly = tok.replace(/[.,₫đ]/g, '');
      return digitsOnly.length > 0 && /^\d+$/.test(digitsOnly) && haystack.includes(digitsOnly);
    });

    if (isMatch) {
      matched.push(tx);
    }
  }

  matched.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  let totalCash = 0;
  let totalTransfer = 0;
  matched.forEach(item => {
    const { cash, transfer } = getTxAmounts(item);
    totalCash += cash;
    totalTransfer += transfer;
  });

  return {
    results: matched,
    totalCash,
    totalTransfer,
    total: totalCash + totalTransfer
  };
}

function highlightSearchMatch(text, query) {
  const raw = String(text ?? '');
  const normQuery = normalizeSearchText(query);
  if (!normQuery || !raw) return escapeHtml(raw);

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return escapeHtml(raw);

  // Build normalized string with index mapping back to original raw string
  let normStr = '';
  const idxMap = [];
  for (let i = 0; i < raw.length; i++) {
    const piece = raw[i]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase();
    for (let k = 0; k < piece.length; k++) {
      normStr += piece[k];
      idxMap.push(i);
    }
  }

  const ranges = [];
  for (const tok of tokens) {
    let startPos = 0;
    while (startPos < normStr.length) {
      const found = normStr.indexOf(tok, startPos);
      if (found === -1) break;
      const origStart = idxMap[found];
      const origEnd = idxMap[found + tok.length - 1] + 1;
      ranges.push([origStart, origEnd]);
      startPos = found + tok.length;
    }
  }

  if (ranges.length === 0) return escapeHtml(raw);

  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1];
    if (ranges[i][0] <= last[1]) {
      last[1] = Math.max(last[1], ranges[i][1]);
    } else {
      merged.push(ranges[i]);
    }
  }

  let html = '';
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor) html += escapeHtml(raw.slice(cursor, s));
    html += `<mark>${escapeHtml(raw.slice(s, e))}</mark>`;
    cursor = e;
  }
  if (cursor < raw.length) html += escapeHtml(raw.slice(cursor));
  return html;
}

function setupGlobalSearch() {
  const btnOpen = document.getElementById('btn-global-search');
  const overlay = document.getElementById('global-search-overlay');
  const input = document.getElementById('global-search-input');
  const btnClear = document.getElementById('btn-global-search-clear');
  const btnClose = document.getElementById('btn-global-search-close');
  const summaryEl = document.getElementById('global-search-summary');
  const resultsEl = document.getElementById('global-search-results');

  if (!btnOpen || !overlay || !input || !summaryEl || !resultsEl) return;

  let highlightTimer = null;

  function renderGlobalSearch(query) {
    const trimmed = String(query || '').trim();
    if (btnClear) btnClear.hidden = trimmed.length === 0;

    if (!trimmed) {
      summaryEl.innerHTML = '';
      const totalRecords = Array.isArray(appData.transactions) ? appData.transactions.length : 0;
      resultsEl.innerHTML = `
        <div class="global-search-empty">
          Nhập từ khóa để tìm xuyên suốt <strong>${totalRecords}</strong> giao dịch của mọi tháng &amp; năm.<br>
          Hỗ trợ: nội dung không dấu, ngày (<code>dd/mm/yyyy</code>, <code>mm/yyyy</code>), số tiền, <code>tiền mặt</code> / <code>chuyển khoản</code>.
        </div>
      `;
      return;
    }

    const { results, totalCash, totalTransfer, total } = searchAllTransactions(trimmed, appData.transactions);

    summaryEl.innerHTML = `
      <span>Tìm thấy <strong>${results.length}</strong> giao dịch</span>
      <span>Tổng: <strong>${escapeHtml(formatVND(total))}</strong></span>
      <span>TM: <strong>${escapeHtml(formatVND(totalCash))}</strong></span>
      <span>CK: <strong>${escapeHtml(formatVND(totalTransfer))}</strong></span>
    `;

    if (results.length === 0) {
      resultsEl.innerHTML = `
        <div class="global-search-empty">
          Không tìm thấy giao dịch nào khớp với "<strong>${escapeHtml(trimmed)}</strong>".
        </div>
      `;
      return;
    }

    resultsEl.innerHTML = results.map(tx => {
      const { cash, transfer, total: txTotal } = getTxAmounts(tx);
      const dateVN = formatDateVN(tx.date);
      const period = String(tx.date || '').slice(0, 7);
      const periodLabel = period.length === 7 ? `T${parseInt(period.slice(5, 7), 10)}/${period.slice(0, 4)}` : '';
      let subHtml = '';
      if (cash > 0 && transfer > 0) {
        subHtml = `TM: ${escapeHtml(formatVND(cash))} · CK: ${escapeHtml(formatVND(transfer))}`;
      } else if (cash > 0) {
        subHtml = 'Tiền mặt';
      } else if (transfer > 0) {
        subHtml = 'Chuyển khoản';
      } else {
        subHtml = '-';
      }

      return `
        <button type="button" class="global-search-item" data-tx-id="${escapeHtml(tx.id)}" data-tx-period="${escapeHtml(period)}">
          <div class="global-search-item-left">
            <div class="global-search-item-meta">
              <span class="global-search-period-badge">${escapeHtml(periodLabel)}</span>
              <span>${highlightSearchMatch(dateVN, trimmed)}</span>
            </div>
            <div class="global-search-item-desc">${highlightSearchMatch(tx.description, trimmed)}</div>
          </div>
          <div class="global-search-item-right">
            <div class="global-search-item-amount">${escapeHtml(formatVND(txTotal))}</div>
            <div class="global-search-item-sub">${subHtml}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  function openGlobalSearch() {
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    renderGlobalSearch(input.value);
    setTimeout(() => {
      input.focus();
      input.select();
    }, 30);
  }

  function closeGlobalSearch() {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
  }

  btnOpen.addEventListener('click', openGlobalSearch);
  if (btnClose) btnClose.addEventListener('click', closeGlobalSearch);
  if (btnClear) {
    btnClear.addEventListener('click', () => {
      input.value = '';
      renderGlobalSearch('');
      input.focus();
    });
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeGlobalSearch();
  });

  input.addEventListener('input', () => {
    renderGlobalSearch(input.value);
  });

  resultsEl.addEventListener('click', (e) => {
    const itemBtn = e.target.closest('.global-search-item');
    if (!itemBtn) return;
    const txId = itemBtn.getAttribute('data-tx-id');
    const txPeriod = itemBtn.getAttribute('data-tx-period');
    closeGlobalSearch();

    if (txPeriod && /^\d{4}-\d{2}$/.test(txPeriod)) {
      currentPeriod = txPeriod;
      const headerNative = document.getElementById('header-month-native');
      if (headerNative) headerNative.value = currentPeriod;
      updateMonthTabsUI();
    }

    switchTab('list');

    requestAnimationFrame(() => {
      const targetEl = Array.from(document.querySelectorAll('#ledger-list-container .ledger-item'))
        .find(el => el.getAttribute('data-id') === txId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.remove('tx-highlight');
        void targetEl.offsetWidth;
        targetEl.classList.add('tx-highlight');
        if (highlightTimer) clearTimeout(highlightTimer);
        highlightTimer = setTimeout(() => {
          targetEl.classList.remove('tx-highlight');
        }, 1500);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.classList.contains('active')) {
        input.focus();
        input.select();
      } else {
        openGlobalSearch();
      }
      return;
    }
    if (e.key === 'Escape' && overlay.classList.contains('active')) {
      e.preventDefault();
      closeGlobalSearch();
    }
  });
}

// Register PWA Service Worker only on real HTTPS web (never on Tauri/Android/HarmonyOS)
if (
  'serviceWorker' in navigator &&
  location.protocol === 'https:' &&
  location.hostname !== 'appassets.androidplatform.net' &&
  !window.__TAURI__ &&
  !window.HarmonyBridge &&
  !window.AndroidBridge
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
