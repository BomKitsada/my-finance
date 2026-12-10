let transactions = [];
let currentType = 'expense';
let currentFilter = 'all';
let currentCategoryFilter = 'all';
let attachedImageData = null;
let categoryChartInstance = null;
let flowChartInstance = null;

const el = {
  txForm: document.getElementById('txForm'),
  typeToggle: document.getElementById('typeToggle'),
  txTitle: document.getElementById('txTitle'),
  txAmount: document.getElementById('txAmount'),
  txDate: document.getElementById('txDate'),
  txCategory: document.getElementById('txCategory'),
  categoryChips: document.getElementById('categoryChips'),
  filterCategory: document.getElementById('filterCategory'),
  txNote: document.getElementById('txNote'),
  pasteZone: document.getElementById('pasteZone'),
  pastePlaceholder: document.getElementById('pastePlaceholder'),
  pastePreview: document.getElementById('pastePreview'),
  previewImg: document.getElementById('previewImg'),
  btnPasteClipboard: document.getElementById('btnPasteClipboard'),
  btnPickFile: document.getElementById('btnPickFile'),
  btnRemoveImg: document.getElementById('btnRemoveImg'),
  fileInput: document.getElementById('fileInput'),
  txList: document.getElementById('txList'),
  filterPills: document.getElementById('filterPills'),
  totalBalance: document.getElementById('totalBalance'),
  totalIncome: document.getElementById('totalIncome'),
  totalExpense: document.getElementById('totalExpense'),
  txCountBadge: document.getElementById('txCountBadge'),
  imgModal: document.getElementById('imgModal'),
  modalImg: document.getElementById('modalImg'),
  closeModal: document.getElementById('closeModal'),
  detailModal: document.getElementById('detailModal'),
  detailContent: document.getElementById('detailContent'),
  closeDetailModal: document.getElementById('closeDetailModal'),
  exportStartDate: document.getElementById('exportStartDate'),
  exportEndDate: document.getElementById('exportEndDate'),
  btnExportXlsx: document.getElementById('btnExportXlsx'),
  btnExportPng: document.getElementById('btnExportPng'),
  authModal: document.getElementById('authModal'),
  authTabToggle: document.getElementById('authTabToggle'),
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  loginUsername: document.getElementById('loginUsername'),
  loginPassword: document.getElementById('loginPassword'),
  loginError: document.getElementById('loginError'),
  regName: document.getElementById('regName'),
  regUsername: document.getElementById('regUsername'),
  regPassword: document.getElementById('regPassword'),
  regError: document.getElementById('regError'),
  userProfileArea: document.getElementById('userProfileArea'),
  userNameBadge: document.getElementById('userNameBadge'),
  btnLogout: document.getElementById('btnLogout')
};

// Default date to today
const todayStr = new Date().toISOString().slice(0, 10);
el.txDate.value = todayStr;
el.exportStartDate.value = todayStr.slice(0, 8) + '01';
el.exportEndDate.value = todayStr;

function formatTHB(num) {
  return Number(num).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Segmented Control (Income / Expense)
el.typeToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  currentType = btn.dataset.type;
  el.typeToggle.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
});

// Category Chips Selection
el.categoryChips.addEventListener('click', (e) => {
  const chip = e.target.closest('.cat-chip');
  if (!chip) return;
  el.categoryChips.querySelectorAll('.cat-chip').forEach((c) => c.classList.remove('active'));
  chip.classList.add('active');
  el.txCategory.value = chip.dataset.cat;
});

// Category Filter in Dashboard
el.filterCategory.addEventListener('change', (e) => {
  currentCategoryFilter = e.target.value;
  renderList();
});

// Filter Pills
el.filterPills.addEventListener('click', (e) => {
  const pill = e.target.closest('.filter-pill');
  if (!pill) return;
  currentFilter = pill.dataset.filter;
  el.filterPills.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
  pill.classList.add('active');
  renderList();
});

// Image Handling
function setAttachedImage(dataUrl) {
  attachedImageData = dataUrl;
  el.previewImg.src = dataUrl;
  el.pastePlaceholder.classList.add('hidden');
  el.pastePreview.classList.remove('hidden');
}

function clearAttachedImage() {
  attachedImageData = null;
  el.previewImg.src = '';
  el.fileInput.value = '';
  el.pastePreview.classList.add('hidden');
  el.pastePlaceholder.classList.remove('hidden');
}

function readBlobAsDataUrl(blob) {
  const reader = new FileReader();
  reader.onload = () => setAttachedImage(reader.result);
  reader.readAsDataURL(blob);
}

// Ctrl+V Paste anywhere on the page
document.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const blob = item.getAsFile();
      if (blob) {
        readBlobAsDataUrl(blob);
        e.preventDefault();
        break;
      }
    }
  }
});

// Dedicated "Paste from Clipboard" button
el.btnPasteClipboard.addEventListener('click', async () => {
  if (!navigator.clipboard?.read) {
    alert('เบราว์เซอร์นี้ไม่รองรับปุ่มอ่านคลิปบอร์ดโดยตรง กรุณากด Ctrl + V แทนครับ');
    return;
  }
  try {
    const clipboardItems = await navigator.clipboard.read();
    for (const item of clipboardItems) {
      const imageType = item.types.find((t) => t.startsWith('image/'));
      if (imageType) {
        const blob = await item.getType(imageType);
        readBlobAsDataUrl(blob);
        return;
      }
    }
    alert('ไม่พบรูปภาพในคลิปบอร์ด กรุณา Copy รูปภาพก่อนครับ');
  } catch {
    alert('ไม่สามารถเข้าถึงคลิปบอร์ดได้ กรุณากด Ctrl + V เพื่อวางรูปครับ');
  }
});

// File Picker & Drag-and-Drop
el.btnPickFile.addEventListener('click', () => el.fileInput.click());
el.fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) readBlobAsDataUrl(file);
});

el.pasteZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  el.pasteZone.classList.add('dragover');
});
el.pasteZone.addEventListener('dragleave', () => {
  el.pasteZone.classList.remove('dragover');
});
el.pasteZone.addEventListener('drop', (e) => {
  e.preventDefault();
  el.pasteZone.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) readBlobAsDataUrl(file);
});

el.btnRemoveImg.addEventListener('click', clearAttachedImage);

// Modal Lightbox
function openModal(src) {
  el.modalImg.src = src;
  el.imgModal.classList.remove('hidden');
}
el.closeModal.addEventListener('click', () => el.imgModal.classList.add('hidden'));
el.imgModal.addEventListener('click', (e) => {
  if (e.target === el.imgModal) el.imgModal.classList.add('hidden');
});

// Detail Preview Modal
el.closeDetailModal.addEventListener('click', () => el.detailModal.classList.add('hidden'));
el.detailModal.addEventListener('click', (e) => {
  if (e.target === el.detailModal) el.detailModal.classList.add('hidden');
});

function openDetailModal(id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;

  const sign = tx.type === 'income' ? '+' : '-';
  const typeText = tx.type === 'income' ? 'รายรับ' : 'รายจ่าย';
  const badgeClass = tx.type === 'income' ? 'income' : 'expense';

  let slipHtml = '';
  if (tx.image) {
    slipHtml = `
      <div class="detail-slip-wrap">
        <div class="detail-label" style="margin-bottom: 8px;">รูปสลิป / ใบเสร็จ (คลิกเพื่อขยาย)</div>
        <img src="${tx.image}" alt="Receipt" onclick="openModal('${tx.image}')" />
      </div>
    `;
  }

  el.detailContent.innerHTML = `
    <div class="detail-header">
      <h2 class="section-title" style="margin-bottom:0;">รายละเอียดรายการ</h2>
      <span class="detail-badge ${badgeClass}">${typeText}</span>
    </div>
    <div class="detail-amount ${badgeClass}">${sign}฿${formatTHB(tx.amount)}</div>
    <div class="detail-grid">
      <div class="detail-row">
        <span class="detail-label">ชื่อรายการ</span>
        <span class="detail-value">${escapeHtml(tx.title)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">หมวดหมู่</span>
        <span class="detail-value">${escapeHtml(tx.category)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">วันที่</span>
        <span class="detail-value">${tx.date}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">หมายเหตุ</span>
        <span class="detail-value">${tx.note ? escapeHtml(tx.note) : '-'}</span>
      </div>
    </div>
    ${slipHtml}
    <div class="detail-actions">
      <button type="button" class="btn-edit-action" onclick="el.detailModal.classList.add('hidden'); openEditModal('${tx.id}')">✏️ แก้ไขรายการ</button>
      <button type="button" class="btn-del-action" onclick="el.detailModal.classList.add('hidden'); deleteTransaction('${tx.id}')">🗑 ลบรายการ</button>
    </div>
  `;

  el.detailModal.classList.remove('hidden');
}

// API Calls
async function loadTransactions() {
  const res = await fetch('/api/transactions');
  transactions = await res.json();
  renderAll();
}

el.txForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const category = el.txCategory.value;
  const title = el.txTitle.value.trim() || category;
  const payload = {
    type: currentType,
    title,
    amount: Number(el.txAmount.value),
    date: el.txDate.value,
    category,
    note: el.txNote.value.trim(),
    imageData: attachedImageData
  };

  const res = await fetch('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    el.txTitle.value = '';
    el.txAmount.value = '';
    el.txNote.value = '';
    clearAttachedImage();
    await loadTransactions();
  } else {
    const err = await res.json();
    alert(err.error || 'เกิดข้อผิดพลาดในการบันทึก');
  }
});

async function deleteTransaction(id) {
  if (!confirm('ต้องการลบรายการนี้ใช่หรือไม่?')) return;
  const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
  if (res.ok) {
    await loadTransactions();
  } else {
    alert('เกิดข้อผิดพลาดในการลบรายการ');
  }
}

// Render Summary, List, and Charts
function renderAll() {
  renderSummary();
  renderList();
  renderCharts();
}

function renderSummary() {
  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const balance = income - expense;

  el.totalBalance.textContent = `฿${formatTHB(balance)}`;
  el.totalIncome.textContent = `+฿${formatTHB(income)}`;
  el.totalExpense.textContent = `-฿${formatTHB(expense)}`;
  el.txCountBadge.textContent = `${transactions.length} รายการ`;
}

function renderList() {
  const filtered = transactions.filter((t) => {
    const matchType = currentFilter === 'all' ? true : t.type === currentFilter;
    const matchCat = currentCategoryFilter === 'all' ? true : t.category === currentCategoryFilter;
    return matchType && matchCat;
  });

  if (filtered.length === 0) {
    el.txList.innerHTML = `<div class="empty-state">ยังไม่มีรายการในหมวดหมู่นี้</div>`;
    return;
  }

  el.txList.innerHTML = filtered
    .map((t) => {
      const sign = t.type === 'income' ? '+' : '-';
      const thumbHtml = t.image
        ? `<img src="${t.image}" class="tx-thumb" alt="slip" onclick="event.stopPropagation(); openModal('${t.image}')" title="คลิกเพื่อดูรูปขนาดเต็ม" />`
        : `<div class="tx-icon-badge">${t.type === 'income' ? '💰' : '🧾'}</div>`;

      return `
        <div class="tx-item" onclick="openDetailModal('${t.id}')" style="cursor: pointer;" title="คลิกเพื่อดูรายละเอียด">
          <div class="tx-left">
            ${thumbHtml}
            <div class="tx-info">
              <div class="tx-title">${escapeHtml(t.title)}</div>
              <div class="tx-meta">${escapeHtml(t.category)} • ${t.date}${t.note ? ` • ${escapeHtml(t.note)}` : ''}</div>
            </div>
          </div>
          <div class="tx-right">
            <span class="tx-amount ${t.type}">${sign}฿${formatTHB(t.amount)}</span>
            <button type="button" class="tx-edit-btn" onclick="event.stopPropagation(); openEditModal('${t.id}')" title="แก้ไขรายการ">✏️</button>
            <button type="button" class="tx-del-btn" onclick="event.stopPropagation(); deleteTransaction('${t.id}')" title="ลบรายการ">🗑</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderCharts() {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const catMap = {};
  expenses.forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });

  const catLabels = Object.keys(catMap);
  const catValues = Object.values(catMap);

  if (categoryChartInstance) categoryChartInstance.destroy();
  categoryChartInstance = new Chart(document.getElementById('categoryChart'), {
    type: 'doughnut',
    data: {
      labels: catLabels.length ? catLabels : ['ยังไม่มีรายจ่าย'],
      datasets: [{
        data: catValues.length ? catValues : [1],
        backgroundColor: catValues.length
          ? ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185']
          : ['rgba(255,255,255,0.15)'],
        borderColor: 'rgba(255,255,255,0.2)',
        borderWidth: 1.5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          position: window.innerWidth < 768 ? 'bottom' : 'right',
          labels: { color: '#fff', font: { family: 'IBM Plex Sans Thai', size: 11 } }
        }
      }
    }
  });

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount), 0);

  if (flowChartInstance) flowChartInstance.destroy();
  flowChartInstance = new Chart(document.getElementById('flowChart'), {
    type: 'bar',
    data: {
      labels: ['รายรับ', 'รายจ่าย'],
      datasets: [{
        label: 'จำนวนเงิน (บาท)',
        data: [totalIncome, totalExpense],
        backgroundColor: ['rgba(52, 211, 153, 0.75)', 'rgba(251, 113, 133, 0.75)'],
        borderColor: ['#34d399', '#fb7185'],
        borderWidth: 1.5,
        borderRadius: 12
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#fff' }, grid: { display: false } },
        y: { ticks: { color: 'rgba(255,255,255,0.75)' }, grid: { color: 'rgba(255,255,255,0.1)' } }
      }
    }
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Edit Transaction Modal
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
document.getElementById('closeEditModal').addEventListener('click', () => editModal.classList.add('hidden'));
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) editModal.classList.add('hidden');
});

function openEditModal(id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;
  document.getElementById('editId').value = tx.id;
  document.getElementById('editType').value = tx.type;
  document.getElementById('editDate').value = tx.date;
  document.getElementById('editTitle').value = tx.title;
  document.getElementById('editAmount').value = tx.amount;
  document.getElementById('editCategory').value = tx.category;
  document.getElementById('editNote').value = tx.note || '';
  editModal.classList.remove('hidden');
}

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editId').value;
  const category = document.getElementById('editCategory').value;
  const payload = {
    type: document.getElementById('editType').value,
    date: document.getElementById('editDate').value,
    title: document.getElementById('editTitle').value.trim() || category,
    amount: Number(document.getElementById('editAmount').value),
    category,
    note: document.getElementById('editNote').value.trim()
  };

  const res = await fetch(`/api/transactions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    editModal.classList.add('hidden');
    await loadTransactions();
  } else {
    alert('เกิดข้อผิดพลาดในการแก้ไขรายการ');
  }
});

window.openModal = openModal;
window.openEditModal = openEditModal;
window.deleteTransaction = deleteTransaction;
window.openDetailModal = openDetailModal;

// Export .xlsx
el.btnExportXlsx.addEventListener('click', () => {
  if (typeof XLSX === 'undefined') {
    alert('กำลังโหลดไลบรารี Excel กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ');
    return;
  }
  const start = el.exportStartDate.value;
  const end = el.exportEndDate.value;
  if (start && end && start > end) {
    alert('วันเริ่มต้องไม่มากกว่าวันสิ้นสุดครับ');
    return;
  }

  const filteredTransactions = transactions.filter((t) => {
    if (start && t.date < start) return false;
    if (end && t.date > end) return false;
    return true;
  });

  if (filteredTransactions.length === 0) {
    alert('ไม่พบข้อมูลในช่วงวันที่ที่เลือกครับ');
    return;
  }

  const rows = filteredTransactions.map((t) => ({
    'วันที่': t.date,
    'ประเภท': t.type === 'income' ? 'รายรับ' : 'รายจ่าย',
    'ชื่อรายการ': t.title,
    'หมวดหมู่': t.category,
    'จำนวนเงิน (บาท)': Number(t.amount),
    'หมายเหตุ': t.note || ''
  }));

  const ws = XLSX.utils.json_to_sheet(rows);

  // Set column widths to 17.75
  const colCount = Object.keys(rows[0]).length;
  ws['!cols'] = Array(colCount).fill({ wch: 17.75 });

  // Set row heights to 25
  const rowCount = rows.length + 1;
  ws['!rows'] = Array(rowCount).fill({ hpx: 25 });

  // Center align all cells
  Object.keys(ws).forEach((cellKey) => {
    if (cellKey.startsWith('!')) return;
    if (!ws[cellKey].s) ws[cellKey].s = {};
    ws[cellKey].s.alignment = { horizontal: 'center', vertical: 'center' };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'บันทึกรายรับรายจ่าย');
  const fileName = `รายงานการเงิน_${start || 'all'}_ถึง_${end || 'all'}.xlsx`;
  XLSX.writeFile(wb, fileName);
});

// Export .png (Full Page)
if (el.btnExportPng) {
  el.btnExportPng.addEventListener('click', async () => {
    if (typeof html2canvas === 'undefined') {
      alert('กำลังโหลดไลบรารีจับภาพหน้าจอ กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ');
      return;
    }
    try {
      const originalText = el.btnExportPng.textContent;
      el.btnExportPng.textContent = '⏳ กำลังจับภาพหน้าจอ...';
      el.btnExportPng.disabled = true;

      const canvas = await html2canvas(document.body, {
        scale: window.devicePixelRatio > 1 ? window.devicePixelRatio : 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#0f172a'
      });

      const image = canvas.toDataURL('image/png');
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = image;
      downloadAnchor.download = `รายงานการเงิน_fullpage_${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      document.body.removeChild(downloadAnchor);

      el.btnExportPng.textContent = originalText;
      el.btnExportPng.disabled = false;
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการสร้างรูปภาพหน้าจอครับ');
      el.btnExportPng.textContent = '📷 Export .png (Full Page)';
      el.btnExportPng.disabled = false;
    }
  });
}

// Backup & Import handlers
const btnServerBackup = document.getElementById('btnServerBackup');
const btnExportJson = document.getElementById('btnExportJson');
const btnImportJson = document.getElementById('btnImportJson');
const importFileInput = document.getElementById('importFileInput');

if (btnServerBackup) {
  btnServerBackup.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/backup', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        alert(`สำรองข้อมูลสำเร็จ! บันทึกลงในโฟลเดอร์ backup เรียบร้อยแล้ว (${data.filename})`);
      } else {
        alert(data.error || 'เกิดข้อผิดพลาดในการสำรองข้อมูล');
      }
    } catch {
      alert('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์เพื่อสำรองข้อมูลได้');
    }
  });
}

if (btnExportJson) {
  btnExportJson.addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(transactions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `finance_backup_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });
}

if (btnImportJson) {
  btnImportJson.addEventListener('click', () => importFileInput.click());
}

if (importFileInput) {
  importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('การนำเข้าข้อมูลจะแทนที่ข้อมูลปัจจุบันทั้งหมดด้วยข้อมูลในไฟล์ สำรองข้อมูลไว้ก่อนหรือไม่?')) {
      importFileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        if (!Array.isArray(importedData)) {
          alert('ไฟล์ JSON ไม่ถูกต้อง (ต้องเป็น Array ของรายการ)');
          return;
        }
        const res = await fetch('/api/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(importedData)
        });
        const result = await res.json();
        if (res.ok) {
          alert(`นำเข้าข้อมูลสำเร็จ ${result.count} รายการ!`);
          await loadTransactions();
        } else {
          alert(result.error || 'เกิดข้อผิดพลาดในการนำเข้าข้อมูล');
        }
      } catch (err) {
        alert('ไฟล์ JSON ไม่ถูกต้องหรืออ่านไฟล์ไม่ได้: ' + err.message);
      } finally {
        importFileInput.value = '';
      }
    };
    reader.readAsText(file);
  });
}

loadTransactions();

// Live Thai Clock & Date
function updateLiveClock() {
  const now = new Date();
  const thaiDays = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const dayName = thaiDays[now.getDay()];
  const dateNum = now.getDate();
  const monthName = thaiMonths[now.getMonth()];
  const buddhistYear = now.getFullYear() + 543;

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'p.m.' : 'a.m.';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const strHours = String(hours).padStart(2, '0');

  const formatted = `${dayName}ที่ ${dateNum} ${monthName} ${buddhistYear} ${strHours}:${minutes} ${ampm}`;
  const clockEl = document.getElementById('liveClockBadge');
  if (clockEl) {
    clockEl.textContent = formatted;
  }
}

setInterval(updateLiveClock, 1000);
updateLiveClock();

// Auth State Management & Event Handlers
let currentUser = JSON.parse(localStorage.getItem('glass_finance_user') || 'null');

function checkAuth() {
  if (!currentUser) {
    if (el.authModal) el.authModal.classList.remove('hidden');
    if (el.userProfileArea) el.userProfileArea.classList.add('hidden');
  } else {
    if (el.authModal) el.authModal.classList.add('hidden');
    if (el.userProfileArea) el.userProfileArea.classList.remove('hidden');
    if (el.userNameBadge) el.userNameBadge.textContent = `👤 ${currentUser.name}`;
  }
}

// Auth Tab Toggle (Login / Register)
if (el.authTabToggle) {
  el.authTabToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    const tab = btn.getAttribute('data-auth');
    el.authTabToggle.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (tab === 'login') {
      if (el.loginForm) el.loginForm.classList.remove('hidden');
      if (el.registerForm) el.registerForm.classList.add('hidden');
    } else {
      if (el.registerForm) el.registerForm.classList.remove('hidden');
      if (el.loginForm) el.loginForm.classList.add('hidden');
    }
  });
}

// Login Submit
if (el.loginForm) {
  el.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (el.loginError) el.loginError.classList.add('hidden');
    const username = el.loginUsername.value.trim();
    const password = el.loginPassword.value;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        currentUser = data.user;
        localStorage.setItem('glass_finance_user', JSON.stringify(currentUser));
        el.loginUsername.value = '';
        el.loginPassword.value = '';
        checkAuth();
        loadTransactions();
      } else {
        if (el.loginError) {
          el.loginError.textContent = data.error || 'เข้าสู่ระบบไม่สำเร็จ';
          el.loginError.classList.remove('hidden');
        }
      }
    } catch (err) {
      if (el.loginError) {
        el.loginError.textContent = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
        el.loginError.classList.remove('hidden');
      }
    }
  });
}

// Register Submit
if (el.registerForm) {
  el.registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (el.regError) el.regError.classList.add('hidden');
    const name = el.regName.value.trim();
    const username = el.regUsername.value.trim();
    const password = el.regPassword.value;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, password })
      });
      const data = await res.json();
      if (res.ok) {
        currentUser = data.user;
        localStorage.setItem('glass_finance_user', JSON.stringify(currentUser));
        el.regName.value = '';
        el.regUsername.value = '';
        el.regPassword.value = '';
        checkAuth();
        loadTransactions();
      } else {
        if (el.regError) {
          el.regError.textContent = data.error || 'สมัครสมาชิกไม่สำเร็จ';
          el.regError.classList.remove('hidden');
        }
      }
    } catch (err) {
      if (el.regError) {
        el.regError.textContent = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
        el.regError.classList.remove('hidden');
      }
    }
  });
}

// Logout
if (el.btnLogout) {
  el.btnLogout.addEventListener('click', () => {
    if (confirm('คุณต้องการออกจากระบบใช่หรือไม่?')) {
      currentUser = null;
      localStorage.removeItem('glass_finance_user');
      checkAuth();
    }
  });
}

// Run auth check on load
checkAuth();
