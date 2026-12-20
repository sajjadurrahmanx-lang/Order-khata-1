const STORAGE_KEY = "order-khata-orders-v1";
const $ = (selector) => document.querySelector(selector);
const elements = {
  orderTable: $("#orderTable"), emptyState: $("#emptyState"), searchInput: $("#searchInput"),
  statusFilter: $("#statusFilter"), totalSales: $("#totalSales"), totalPaid: $("#totalPaid"),
  totalDue: $("#totalDue"), modalBackdrop: $("#modalBackdrop"), modalTitle: $("#modalTitle"),
  orderForm: $("#orderForm"), orderId: $("#orderId"), customerName: $("#customerName"),
  customerPhone: $("#customerPhone"), orderDate: $("#orderDate"), totalAmount: $("#totalAmount"),
  paidAmount: $("#paidAmount"), orderNote: $("#orderNote"), duePreview: $("#duePreview"), toast: $("#toast"),
};
let orders = loadOrders();
let activeView = "orders";

function loadOrders() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) return JSON.parse(stored);
    const samples = [
      { id: "1", name: "রহিমা বেগম", phone: "01712-345678", date: "2026-12-18", total: 2400, paid: 2400, note: "শাড়ি" },
      { id: "2", name: "সুমন আহমেদ", phone: "01819-456321", date: "2026-12-17", total: 1850, paid: 1000, note: "পাঞ্জাবি" },
      { id: "3", name: "নাহিদা আক্তার", phone: "01611-223344", date: "2026-12-16", total: 3200, paid: 3200, note: "তিন পিস" },
      { id: "4", name: "রাকিব হোসেন", phone: "01914-778899", date: "2026-12-15", total: 950, paid: 450, note: "গেঞ্জি" },
      { id: "5", name: "ফাতেমা খাতুন", phone: "01552-667788", date: "2026-12-14", total: 2800, paid: 2000, note: "বাচ্চাদের কাপড়" },
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
    return samples;
  } catch { return []; }
}
function saveOrders() { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); }
function money(value) { return "৳" + Number(value || 0).toLocaleString("bn-BD"); }
function formatDate(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date + "T00:00:00"));
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[char]));
}
function getDue(order) { return Math.max(0, Number(order.total) - Number(order.paid)); }
function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}
function render() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const visible = orders.filter((order) => {
    const matchesQuery = `${order.name} ${order.phone}`.toLowerCase().includes(query);
    const due = getDue(order);
    const matchesStatus = status === "all" || (status === "paid" && due === 0) || (status === "due" && due > 0);
    return matchesQuery && matchesStatus && (activeView !== "due" || due > 0);
  }).sort((a, b) => b.date.localeCompare(a.date));
  elements.orderTable.innerHTML = visible.map((order) => {
    const due = getDue(order);
    const initial = escapeHtml(order.name.trim().charAt(0) || "গ");
    return `<tr><td><div class="customer-cell"><span class="customer-avatar">${initial}</span><div><strong>${escapeHtml(order.name)}</strong><small>${escapeHtml(order.phone || "মোবাইল নেই")}</small></div></div></td><td>${formatDate(order.date)}</td><td><strong>${money(order.total)}</strong></td><td>${money(order.paid)}</td><td><span class="${due > 0 ? "due-value" : ""}">${money(due)}</span></td><td><span class="status ${due > 0 ? "due" : "paid"}">${due > 0 ? "বাকি আছে" : "পরিশোধিত"}</span></td><td><div class="row-actions"><button class="icon-button" type="button" title="সম্পাদনা" onclick="openEdit('${order.id}')">✎</button><button class="icon-button" type="button" title="মুছুন" onclick="deleteOrder('${order.id}')">⌫</button></div></td></tr>`;
  }).join("");
  elements.emptyState.hidden = visible.length !== 0;
  $(".table-wrap").hidden = visible.length === 0;
  const totalSales = orders.reduce((sum, order) => sum + Number(order.total), 0);
  const totalPaid = orders.reduce((sum, order) => sum + Number(order.paid), 0);
  elements.totalSales.textContent = money(totalSales);
  elements.totalPaid.textContent = money(totalPaid);
  elements.totalDue.textContent = money(Math.max(0, totalSales - totalPaid));
}
function openModal(order = null) {
  elements.modalBackdrop.hidden = false;
  elements.orderForm.reset();
  elements.orderId.value = order?.id || "";
  elements.modalTitle.textContent = order ? "অর্ডার সম্পাদনা" : "নতুন অর্ডার";
  elements.customerName.value = order?.name || "";
  elements.customerPhone.value = order?.phone || "";
  elements.orderDate.value = order?.date || todayIso();
  elements.totalAmount.value = order?.total ?? "";
  elements.paidAmount.value = order?.paid ?? "";
  elements.orderNote.value = order?.note || "";
  updateDuePreview();
  setTimeout(() => elements.customerName.focus(), 50);
}
function closeModal() { elements.modalBackdrop.hidden = true; }
function updateDuePreview() {
  elements.duePreview.textContent = money(Math.max(0, (Number(elements.totalAmount.value) || 0) - (Number(elements.paidAmount.value) || 0)));
}
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2200);
}
function openEdit(id) { openModal(orders.find((order) => order.id === id)); }
function deleteOrder(id) {
  const order = orders.find((item) => item.id === id);
  if (!order || !confirm(`${order.name}-এর অর্ডারটি মুছে ফেলবেন?`)) return;
  orders = orders.filter((item) => item.id !== id);
  saveOrders(); render(); showToast("অর্ডারটি মুছে ফেলা হয়েছে");
}
elements.orderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const total = Number(elements.totalAmount.value);
  const paid = Number(elements.paidAmount.value);
  if (!elements.customerName.value.trim() || total < 0 || paid < 0) return;
  const payload = {
    name: elements.customerName.value.trim(), phone: elements.customerPhone.value.trim(),
    date: elements.orderDate.value, total, paid: Math.min(paid, total), note: elements.orderNote.value.trim(),
  };
  if (elements.orderId.value) {
    const index = orders.findIndex((order) => order.id === elements.orderId.value);
    if (index >= 0) orders[index] = { ...orders[index], ...payload };
    showToast("অর্ডার আপডেট হয়েছে");
  } else {
    orders.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), ...payload });
    showToast("নতুন অর্ডার যোগ হয়েছে");
  }
  saveOrders(); closeModal(); render();
});
$("#addOrderButton").addEventListener("click", () => openModal());
$("#sidebarAdd").addEventListener("click", () => openModal());
$("#closeModal").addEventListener("click", closeModal);
$("#cancelModal").addEventListener("click", closeModal);
elements.modalBackdrop.addEventListener("click", (event) => { if (event.target === elements.modalBackdrop) closeModal(); });
[elements.totalAmount, elements.paidAmount].forEach((input) => input.addEventListener("input", updateDuePreview));
elements.searchInput.addEventListener("input", render);
elements.statusFilter.addEventListener("change", render);
document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeView = button.dataset.view;
    $("#pageTitle").textContent = activeView === "due" ? "বাকি হিসাব" : activeView === "customers" ? "গ্রাহক তালিকা" : "সকল অর্ডার";
    if (activeView === "customers") {
      elements.statusFilter.value = "all";
      elements.searchInput.placeholder = "গ্রাহকের নাম বা মোবাইল খুঁজুন";
    } else elements.searchInput.placeholder = "নাম বা মোবাইল দিয়ে খুঁজুন";
    $(".sidebar").classList.remove("open");
    render();
  });
});
$("#menuButton").addEventListener("click", () => $(".sidebar").classList.toggle("open"));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
$("#todayLabel").textContent = new Intl.DateTimeFormat("bn-BD", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
render();
