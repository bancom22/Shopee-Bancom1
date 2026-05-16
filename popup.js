const EDGE_URL = "https://ggwghjxsdgojcgzsazuj.supabase.co/functions/v1/analyze-products";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdnd2doanhzZGdvamNnenNhenVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNzMyNDMsImV4cCI6MjA5MTc0OTI0M30.zUVOmFgO16fjR_Ot1CeUPxqIQLo5murPiJ9jnsDwgVY";

async function getMachineId() {
  return new Promise(resolveMachineId => {
    chrome.storage.local.get(["machineId"], async storedMachine => {
      if (storedMachine.machineId && storedMachine.machineId.startsWith("hw_")) {
        return resolveMachineId(storedMachine.machineId);
      }
      try {
        const fingerprintParts = [];
        await new Promise(resolveCpu => {
          chrome.system.cpu.getInfo(cpuInfo => {
            fingerprintParts.push(cpuInfo.archName || "");
            fingerprintParts.push(cpuInfo.modelName || "");
            fingerprintParts.push(String(cpuInfo.numOfProcessors || ""));
            resolveCpu();
          });
        });
        await new Promise(resolveMemory => {
          chrome.system.memory.getInfo(memoryInfo => {
            fingerprintParts.push(String(memoryInfo.capacity || ""));
            resolveMemory();
          });
        });
        fingerprintParts.push(String(screen.width || ""));
        fingerprintParts.push(String(screen.height || ""));
        fingerprintParts.push(String(navigator.hardwareConcurrency || ""));
        fingerprintParts.push(navigator.platform || "");
        fingerprintParts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
        const fingerprintSeed = fingerprintParts.join("|");
        const fingerprintBytes = new TextEncoder().encode(fingerprintSeed);
        const hashBuffer = await crypto.subtle.digest("SHA-256", fingerprintBytes);
        const hashHex = Array.from(new Uint8Array(hashBuffer)).map(byte => byte.toString(16).padStart(2, "0")).join("");
        const machineId = "hw_" + hashHex.slice(0, 24);
        chrome.storage.local.set({ machineId });
        resolveMachineId(machineId);
      } catch (_0x5c31d4) {
        const machineId = "fb_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        chrome.storage.local.set({ machineId });
        resolveMachineId(machineId);
      }
    });
  });
}

async function callEdgeFunction(products) {
  const licenseRecord = await new Promise(_0x7db500 => chrome.storage.local.get(["licenseKey"], _0x7db500));
  const machineId = await getMachineId();
  const edgeResponse = await fetch(EDGE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: ANON_KEY
    },
    body: JSON.stringify({
      license_key: licenseRecord.licenseKey,
      machine_id: machineId,
      tier: "lite",
      products
    })
  });
  return await edgeResponse.json();
}

function showLicenseOverlay(messageText) {
  const overlayElement = document.getElementById("license-overlay");
  if (overlayElement) { overlayElement.style.display = "flex"; }
  if (messageText) {
    const errorElement = document.getElementById("license-error");
    if (errorElement) {
      errorElement.textContent = messageText;
      errorElement.style.display = "block";
    }
  }
}

function hideLicenseOverlay() {
  const overlayElement = document.getElementById("license-overlay");
  if (overlayElement) { overlayElement.style.display = "none"; }
}

const DAILY_QUOTA = 5;
const PRO_URL = "https://m.me/AffiliateAngelPro";
const FB_GROUP_URL = "https://www.facebook.com/AffiliateAngelPro";

async function getQuota() {
  return new Promise(resolveQuota => {
    chrome.storage.local.get(["quotaCount", "quotaDate"], storedQuota => {
      const today = new Date().toISOString().slice(0, 10);
      if (storedQuota.quotaDate !== today) {
        resolveQuota({ count: 0, date: today });
      } else {
        resolveQuota({ count: storedQuota.quotaCount || 0, date: today });
      }
    });
  });
}

async function incrementQuota() {
  const currentQuota = await getQuota();
  const updatedCount = currentQuota.count + 1;
  chrome.storage.local.set({
    quotaCount: updatedCount,
    quotaDate: currentQuota.date
  });
  return updatedCount;
}

function showQuotaOverlay() {
  const overlayElement = document.getElementById("quota-overlay");
  if (overlayElement) { overlayElement.style.display = "flex"; }
}

function updateQuotaUI(usedCount) {
  const quotaValueElement = document.getElementById("quota-used");
  if (quotaValueElement) { quotaValueElement.textContent = usedCount; }
}

document.addEventListener("DOMContentLoaded", function () {
  window.products = [];
  window.currentFilteredProducts = [];
  window.currentSortMode = "sales";
  let isScanning = false;
  let isPaused = false;
  let activeTabId = null;
  let maxPages = 5;
  let animationFrameId = null;
  let autoScrollSpeed = 0.5;
  let userInterruptedScroll = false;
  let interruptionTimerId = null;
  let lastScrollY = 0;
  let activityLog = [];

  const productContainer = document.getElementById("product-container");
  const progressBar = document.getElementById("scan-progress-bar");
  const progressFill = document.getElementById("progress-fill");
  const progressPct = document.getElementById("progress-pct");
  const progressLabel = document.getElementById("progress-label");
  const bottomToolbar = document.getElementById("bottom-toolbar");
  const angelCountBottom = document.getElementById("angel-count-bottom");
  const totalCountBottom = document.getElementById("total-count-bottom");

  chrome.storage.local.remove(["angelData"]);
  
  chrome.storage.local.get(["affiliateId", "licenseKey"], async function (_0x2656e8) {
    hideLicenseOverlay();
    const _0x34183d = _0x2656e8.affiliateId || "jza4fcsrbx";
    document.getElementById("affiliate-id-input").value = _0x34183d;
    if (!_0x2656e8.affiliateId) {
      chrome.storage.local.set({ affiliateId: "jza4fcsrbx" });
    }
    const _0x4f86e6 = await getQuota();
    updateQuotaUI(_0x4f86e6.count);
  });

  document.getElementById("license-submit-btn")?.addEventListener("click", async () => {
    const _0x3dea55 = document.getElementById("license-input")?.value?.trim();
    if (!_0x3dea55) { return; }
    const _0x12bb2b = document.getElementById("license-submit-btn");
    const _0x297d41 = document.getElementById("license-error");
    _0x12bb2b.textContent = "⏳ กำลังตรวจสอบ...";
    _0x12bb2b.disabled = true;
    try {
      chrome.storage.local.set({ licenseKey: _0x3dea55 });
      const _0x2972fb = await callEdgeFunction([]);
      if (_0x2972fb.ok) {
        hideLicenseOverlay();
        location.reload();
      } else {
        chrome.storage.local.remove("licenseKey");
        _0x297d41.textContent = _0x2972fb.reason === "max_machines" ? "ใช้งานครบจำนวนเครื่องที่อนุญาตแล้ว" : "License key ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
        _0x297d41.style.display = "block";
      }
    } catch (_0x247f7c) {
      _0x297d41.textContent = "ไม่สามารถเชื่อมต่อได้ กรุณาลองใหม่";
      _0x297d41.style.display = "block";
    }
    _0x12bb2b.textContent = "✅ เปิดใช้งาน";
    _0x12bb2b.disabled = false;
  });

  document.getElementById("quota-pro-btn")?.addEventListener("click", () => { chrome.tabs.create({ url: PRO_URL }); });
  document.getElementById("quota-group-btn")?.addEventListener("click", () => { chrome.tabs.create({ url: FB_GROUP_URL }); });
  document.getElementById("group-link-btn")?.addEventListener("click", _0xd54661 => {
    _0xd54661.preventDefault();
    chrome.tabs.create({ url: FB_GROUP_URL });
  });
  document.getElementById("affiliate-id-input").addEventListener("input", _0x41e4aa => {
    chrome.storage.local.set({ affiliateId: _0x41e4aa.target.value.trim() });
  });
  document.getElementById("criteria-toggle").addEventListener("click", () => {
    const _0x517bae = document.getElementById("criteria-content");
    const _0x3f29b8 = document.getElementById("criteria-arrow");
    const _0x5c4322 = _0x517bae.style.display !== "none";
    _0x517bae.style.display = _0x5c4322 ? "none" : "block";
    _0x3f29b8.textContent = _0x5c4322 ? "▼" : "▲";
  });

  function appendLogEntry(message, level = "info") {
    const logColors = { info: "#555", success: "#28a745", warn: "#856404", error: "#dc3545" };
    const logIcons = { info: "▸", success: "✅", warn: "⚠️", error: "❌" };
    const timestampText = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    activityLog.push({ time: timestampText, msg: message, type: level });
    if (activityLog.length > 80) { activityLog.shift(); }
    const logContainer = document.getElementById("tab-log-content");
    if (!logContainer) { return; }
    const placeholderElement = document.getElementById("log-placeholder");
    if (placeholderElement) { placeholderElement.remove(); }
    const logEntryElement = document.createElement("div");
    logEntryElement.style.cssText = "color:" + logColors[level] + ";padding:1px 0;border-bottom:1px solid #f5f5f5;";
    logEntryElement.innerHTML = "<span style=\"color:#bbb;\">[" + timestampText + "]</span> <span style=\"color:" + logColors[level] + "\">" + logIcons[level] + "</span> " + message;
    logContainer.appendChild(logEntryElement);
    logContainer.scrollTop = logContainer.scrollHeight;
  }

  function updateProgress(pageNumber, isActive, totalFound) {
    if (!isActive) {
      stopAutoScanUI();
      return;
    }
    const progressPercent = Math.min(100, Math.round(pageNumber / maxPages * 100));
    progressFill.style.width = progressPercent + "%";
    progressPct.innerText = progressPercent + "%";
    progressLabel.innerText = "กำลังสแกนหน้า " + pageNumber + " · พบ " + totalFound + " รายการ";
  }

  function startAutoScanUI() {
    isScanning = true;
    isPaused = false;
    const loadPagesButton = document.getElementById("load-pages-btn");
    loadPagesButton.innerText = "⧹ หยุดสแกน";
    loadPagesButton.style.background = "#dc3545";
    progressBar.classList.add("show");
    const pauseButton = document.getElementById("pause-scan-btn");
    if (pauseButton) { pauseButton.style.display = "inline-block"; }
    startHumanScrollTracking();
  }

  function stopAutoScanUI() {
    isScanning = false;
    isPaused = false;
    const loadPagesButton = document.getElementById("load-pages-btn");
    loadPagesButton.innerText = "🔥 สแกน";
    loadPagesButton.style.background = "";
    progressBar.classList.remove("show");
    const pauseButton = document.getElementById("pause-scan-btn");
    if (pauseButton) {
      pauseButton.style.display = "none";
      pauseButton.innerText = "⏸ หยุดชั่วคราว";
    }
    stopHumanScrollTracking();
  }

  function startHumanScrollTracking() {
    userInterruptedScroll = false;
    lastScrollY = window.scrollY;
    animationFrameId = requestAnimationFrame(runAutoScrollLoop);
    window.addEventListener("wheel", handleUserScrollInput, { passive: true });
    window.addEventListener("touchmove", handleUserScrollInput, { passive: true });
  }

  function stopHumanScrollTracking() {
    if (animationFrameId) { cancelAnimationFrame(animationFrameId); animationFrameId = null; }
    if (interruptionTimerId) { clearTimeout(interruptionTimerId); interruptionTimerId = null; }
    window.removeEventListener("wheel", handleUserScrollInput);
    window.removeEventListener("touchmove", handleUserScrollInput);
    userInterruptedScroll = false;
  }

  // 🛠️ แก้บั๊กหน้าต่างล็อก: นำชุดเลื่อนขอบจอซ้ำซ้อนออก เพื่อไม่ให้บราวเซอร์ Extension รูดตกขอบจอเองจนล็อก
  function runAutoScrollLoop() {
    if (!isScanning) { return; }
    animationFrameId = requestAnimationFrame(runAutoScrollLoop);
  }

  function handleUserScrollInput(scrollEvent) {
    const scrollDelta = scrollEvent.deltaY !== undefined ? scrollEvent.deltaY : window.scrollY < lastScrollY ? -1 : 1;
    lastScrollY = window.scrollY;
    if (scrollDelta < 0) {
      userInterruptedScroll = true;
      if (interruptionTimerId) { clearTimeout(interruptionTimerId); }
      interruptionTimerId = setTimeout(() => { userInterruptedScroll = false; }, 2500);
    }
  }

  function isAngelProduct(_0x43e918) {
    return _0x43e918.is_High_Momentum || _0x43e918.is_Untapped_Gold || _0x43e918.is_CrossBorder_Arbitrage || _0x43e918.is_Evergreen_CashCow;
  }

  function renderProductsList(filteredProducts, replaceList = true) {
    window.currentFilteredProducts = filteredProducts;
    const welcomePage = document.getElementById("welcome-sale-page");
    if (!filteredProducts || filteredProducts.length === 0) {
      productContainer.style.display = "none";
      if (welcomePage) { welcomePage.style.display = "flex"; }
      renderInsightDashboard([]);
      return;
    }
    if (welcomePage) { welcomePage.style.display = "none"; }
    productContainer.style.display = "flex";
    if (replaceList) { productContainer.innerHTML = ""; }
    const visibleLimit = 60;
    const visibleProducts = [...filteredProducts].slice(0, visibleLimit);
    visibleProducts.forEach(product => {
      const rowElement = buildProductRow(product);
      if (rowElement) { productContainer.appendChild(rowElement); }
    });
    if (filteredProducts.length > visibleLimit) {
      const moreIndicator = document.createElement("div");
      moreIndicator.style.cssText = "text-align:center;padding:12px;font-size:12px;color:#aaa;background:white;border-top:1px solid #f0f0f0;";
      moreIndicator.innerHTML = "แสดง <b>" + visibleLimit + "</b> จาก <b>" + filteredProducts.length + "</b> รายการ · ใช้ Filter หรือ Export เพื่อดูทั้งหมด";
      productContainer.appendChild(moreIndicator);
    }
    totalCountBottom.innerText = filteredProducts.length;
    angelCountBottom.innerText = filteredProducts.filter(isAngelProduct).length;
    renderInsightDashboard(filteredProducts);
  }

  function sortProducts(productsToSort, sortMode) {
    if (!productsToSort || !productsToSort.length) { return; }
    if (sortMode === "revenue") {
      productsToSort.sort((left, right) => (right.revenue_30d || 0) - (left.revenue_30d || 0));
    } else if (sortMode === "sales") {
      productsToSort.sort((left, right) => (right.sales_monthly || right.sales || 0) - (left.sales_monthly || left.sales || 0));
    } else if (sortMode === "price") {
      productsToSort.sort((left, right) => (right.price || 0) - (left.price || 0));
    } else if (sortMode === "rating") {
      productsToSort.sort((left, right) => (right.rating_star || 0) - (left.rating_star || 0));
    }
  }

  function formatCompactNumber(value) {
    if (!value || value === 0) { return "0"; }
    if (value >= 1000000) { return (value / 1000000).toFixed(1) + "M"; }
    if (value >= 1000) { return (value / 1000).toFixed(1) + "K"; }
    return value.toLocaleString();
  }

  function buildProductRow(product) {
    if (!product) { return null; }
    const price = parseFloat(product.price) || 0;
    const affiliateId = document.getElementById("affiliate-id-input").value.trim();
    const productUrl = "https://shopee.co.th/product/" + product.shop_id + "/" + product.item_id + (affiliateId ? "?utm_source=an_" + affiliateId : "");
    const monthlySales = product.sales_monthly || product.sales || 0;
    const lifetimeSales = product.sales_lifetime || product.historical_sold || 0;
    const revenue30d = product.revenue_30d || Math.floor(price * monthlySales);
    const ratingStar = product.rating_star || 0;
    const ratingCount = product.rating_count || 0;
    const angelTag = product.is_High_Momentum ? "🚀 ดาวรุ่ง" : product.is_Untapped_Gold ? "💎 เพชรในตม" : product.is_CrossBorder_Arbitrage ? "📦 นำเข้า" : product.is_Evergreen_CashCow ? "🤑 กินยาว" : null;
    const sortMode = window.currentSortMode || "sales";
    let primaryLabel = "";
    let primaryValue = "";
    if (sortMode === "sales") {
      primaryLabel = "ขายเดือนนี้";
      primaryValue = formatCompactNumber(monthlySales) + " ชิ้น";
    } else if (sortMode === "revenue") {
      primaryLabel = "รายได้/เดือน";
      primaryValue = "฿" + formatCompactNumber(revenue30d);
    } else if (sortMode === "rating") {
      primaryLabel = "คะแนน";
      primaryValue = "⭐ " + ratingStar.toFixed(2) + "  (" + formatCompactNumber(ratingCount) + " รีวิว)";
    } else if (sortMode === "price") {
      primaryLabel = "ราคา";
      primaryValue = "฿" + price.toLocaleString();
    }
    const rowElement = document.createElement("div");
    rowElement.className = "product-row";
    const titleText = product.title && product.title.length > 60 ? product.title.slice(0, 60) + "…" : product.title || "";
    rowElement.innerHTML = "\n      <div class=\"row-info\" style=\"cursor:pointer; flex:1;\">\n\n        \n        <div style=\"display:flex; align-items:center; gap:8px; margin-bottom:5px;\">\n          <div style=\"display:flex; align-items:center; gap:8px; flex:1; flex-wrap:wrap;\">\n            " + (angelTag ? "<span style=\"background:#fff4f2; color:#ee4d2d; border:1px solid #fbd2cb; border-radius:4px; padding:2px 8px; font-size:12px; font-weight:700; white-space:nowrap;\">" + angelTag + "</span>" : "") + "\n            " + (angelTag ? "<span style=\"color:#ccc; font-size:11px;\">—</span>" : "") + "\n            <span style=\"font-size:13px; font-weight:700; color:#212529;\">" + primaryLabel + " <span style=\"color:#ee4d2d;\">" + primaryValue + "</span></span>\n          </div>\n          <button class=\"quick-link-btn\" title=\"เปิด Shopee\" style=\"background:none; border:1px solid #ddd; border-radius:4px; padding:2px 7px; font-size:12px; cursor:pointer; color:#666; flex-shrink:0; line-height:1.6;\">🔗</button>\n        </div>\n\n        \n        <div style=\"font-size:13px; font-weight:600; color:#333; line-height:1.4; margin-bottom:5px;\">" + titleText + "</div>\n\n        \n        <div style=\"font-size:12px; color:#888; display:flex; gap:10px; flex-wrap:wrap;\">\n          <span>฿" + price.toLocaleString() + "</span>\n          <span>·</span>\n          " + (sortMode !== "sales" ? "<span>ขายเดือนนี้ <b style=\"color:#333;\">" + formatCompactNumber(monthlySales) + " ชิ้น</b></span><span>·</span>" : "") + "\n          <span>สะสม " + formatCompactNumber(lifetimeSales) + " ชิ้น</span>\n          <span>·</span>\n          <span>⭐ " + ratingStar.toFixed(1) + " (" + formatCompactNumber(ratingCount) + " รีวิว)</span>\n        </div>\n\n      </div>\n    ";
    rowElement.querySelector(".row-info").onclick = () => { openProductDetails(product); };
    rowElement.querySelector(".quick-link-btn").onclick = event => {
      event.stopPropagation();
      chrome.tabs.create({ url: productUrl });
    };
    return rowElement;
  }

  function renderInsightDashboard(products) {
    const insightContainer = document.getElementById("insight-dashboard-container");
    if (!products || products.length === 0) {
      insightContainer.style.display = "none";
      return;
    }
    const totalRevenue = products.reduce((sum, product) => sum + (product.revenue_30d || 0), 0);
    insightContainer.innerHTML = "\n      <div class=\"insight-wrapper\">\n        <div class=\"i-card\"><div class=\"i-info\"><span class=\"i-label\">ตลาด 30 วัน</span><span class=\"i-val\" style=\"color:#28a745;\">฿" + formatCompactNumber(totalRevenue) + "</span></div></div>\n        <div class=\"i-card\"><div class=\"i-info\"><span class=\"i-label\">นางฟ้า</span><span class=\"i-val\" style=\"color:#ee4d2d;\">" + products.filter(isAngelProduct).length + " ตัว</span></div></div>\n      </div>";
    insightContainer.style.display = "block";
  }

  function bindPopupControls() {
    document.getElementById("load-pages-btn").onclick = async () => {
      const scanPageSelect = document.getElementById("scan-pages-select");
      maxPages = parseInt(scanPageSelect?.value || "15");
      if (isScanning) {
        if (activeTabId) {
          try { chrome.tabs.sendMessage(activeTabId, { action: "STOP_AUTO_FETCH" }); } catch (_0x2094ea) {}
        }
        stopAutoScanUI();
        return;
      }

      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (!tabs || tabs.length === 0) { return; }
        const activeTab = tabs[0];
        if (activeTab.url?.includes("shopee.co.th")) {
          activeTabId = activeTab.id;
          chrome.tabs.sendMessage(activeTab.id, {
            action: "START_AUTO_FETCH",
            maxPages
          }, response => {
            if (chrome.runtime.lastError || !response) {
              appendLogEntry("เชื่อมต่อไม่ได้ — Refresh หน้า Shopee ก่อน", "error");
              return alert("ไม่สามารถเชื่อมต่อได้\nลอง Refresh หน้า Shopee แล้วกดสแกนใหม่ครับ");
            }
            chrome.storage.local.remove(["angelData"]);
            window.products = [];
            window.currentFilteredProducts = [];
            renderProductsList([]);
            startAutoScanUI();
            appendLogEntry("เริ่มสแกนหน้าค้นหา " + maxPages + " หน้า", "success");
          });
        } else {
          return alert("กรุณาเปิดหน้า Shopee Search ก่อนกดสแกนครับ");
        }
      });
    };

    const pauseButton = document.getElementById("pause-scan-btn");
    if (pauseButton) {
      pauseButton.onclick = () => {
        if (!activeTabId) { return; }
        if (!isPaused) {
          isPaused = true;
          pauseButton.innerText = "▶ สแกนต่อ";
          pauseButton.style.background = "#d4edda";
          pauseButton.style.borderColor = "#28a745";
          pauseButton.style.color = "#155724";
          try { chrome.tabs.sendMessage(activeTabId, { action: "PAUSE_AUTO_FETCH" }); } catch (_0x1e8a9d) {}
        } else {
          isPaused = false;
          pauseButton.innerText = "⏸ หยุดชั่วคราว";
          pauseButton.style.background = "#fff3cd";
          pauseButton.style.borderColor = "#ffc107";
          pauseButton.style.color = "#856404";
          try { chrome.tabs.sendMessage(activeTabId, { action: "RESUME_AUTO_FETCH" }); } catch (_0x4a353b) {}
        }
      };
    }

    document.getElementById("open-shopee-btn").onclick = () => {
      chrome.storage.local.remove(["angelData"]);
      window.products = [];
      window.currentFilteredProducts = [];
      renderProductsList([]);
      const keyword = document.getElementById("keyword-input").value.trim();
      const shopeeUrl = keyword ? "https://shopee.co.th/search?keyword=" + encodeURIComponent(keyword) : "https://shopee.co.th";
      chrome.tabs.create({ url: shopeeUrl });
    };

    document.querySelectorAll(".sort-pill").forEach(sortButton => {
      sortButton.onclick = () => {
        const sortMode = sortButton.getAttribute("data-sort");
        const isActive = sortButton.classList.contains("active");
        let sortDirection = "desc";
        if (isActive) { sortDirection = sortButton.getAttribute("data-dir") === "desc" ? "asc" : "desc"; }
        document.querySelectorAll(".sort-pill").forEach(button => {
          button.classList.remove("active");
          button.setAttribute("data-dir", "desc");
          button.querySelector(".sort-arrow").textContent = "";
        });
        sortButton.classList.add("active");
        sortButton.setAttribute("data-dir", sortDirection);
        sortButton.querySelector(".sort-arrow").textContent = sortDirection === "desc" ? "▼" : "▲";
        window.currentSortMode = sortMode;
        sortProducts(window.products, sortMode);
        renderProductsList(window.products, true);
      };
    });

    document.querySelectorAll(".filter-chip").forEach(filterButton => {
      filterButton.onclick = () => {
        const filterType = filterButton.getAttribute("data-filter");
        document.querySelectorAll(".filter-chip").forEach(button => button.classList.remove("active"));
        filterButton.classList.add("active");
        let filteredProducts = [...(window.products || [])];
        if (filterType === "angel") {
          filteredProducts = filteredProducts.filter(isAngelProduct);
        } else if (filterType === "top10") {
          filteredProducts = filteredProducts.filter(product => product.is_Top10);
        }
        if (filteredProducts.length > 0) {
          const affiliateId = document.getElementById("affiliate-id-input").value.trim();
          const productLinks = filteredProducts.slice(0, 10).map(product => "https://shopee.co.th/product/" + product.shop_id + "/" + product.item_id + (affiliateId ? "?utm_source=an_" + affiliateId : "")).join("\n");
          navigator.clipboard.writeText(productLinks);
          const originalText = filterButton.innerText;
          filterButton.innerText = "✅ ก๊อปลิงก์แล้ว";
          setTimeout(() => filterButton.innerText = originalText, 1500);
        }
        renderProductsList(filteredProducts, true);
      };
    });

    document.getElementById("sweep-top5-btn").onclick = () => {
      const _0x4dbe8c = window.currentFilteredProducts || window.products || [];
      if (!_0x4dbe8c || _0x4dbe8c.length === 0) { return alert("สแกนสินค้าก่อนครับ"); }
      const _0xecdb85 = document.getElementById("affiliate-id-input").value.trim();
      const _0xf21436 = _0x4dbe8c.slice(0, 5).map(_0x160052 => "https://shopee.co.th/product/" + _0x160052.shop_id + "/" + _0x160052.item_id + (_0xecdb85 ? "?utm_source=an_" + _0xecdb85 : "")).join("\n");
      navigator.clipboard.writeText(_0xf21436).then(() => {
        window.open("https://affiliate.shopee.co.th/offer/custom_link", "_blank");
      });
    };

    const _0x2bd1dc = document.getElementById("export-csv-btn");
    if (_0x2bd1dc) { _0x2bd1dc.onclick = () => _0x3d0885(false); }

    const _0x40bd2a = document.getElementById("export-csv-btn-bot");
    if (_0x40bd2a) {
      _0x40bd2a.onclick = () => {
        appendLogEntry("Export CSV...", "info");
        _0x3d0885(false);
      };
    }

    const _0x591aa6 = document.getElementById("help-log-panel");
    const _0xc1eab9 = document.getElementById("help-log-toggle");
    let _0x42c054 = false;
    if (_0xc1eab9 && _0x591aa6) {
      _0xc1eab9.onclick = () => {
        _0x42c054 = !_0x42c054;
        _0x591aa6.style.display = _0x42c054 ? "flex" : "none";
        _0xc1eab9.textContent = _0x42c054 ? "📋 Log ▼" : "📋 Log ▲";
      };
    }

    const _0x4c24ad = document.getElementById("tab-log-btn");
    const _0x29487b = document.getElementById("tab-guide-btn");
    const _0x5c22dd = document.getElementById("tab-log-content");
    const _0x27c94f = document.getElementById("tab-guide-content");
    if (_0x4c24ad && _0x29487b) {
      _0x4c24ad.onclick = () => {
        _0x5c22dd.style.display = "block";
        _0x27c94f.style.display = "none";
        _0x4c24ad.style.background = "#ee4d2d";
        _0x4c24ad.style.color = "white";
        _0x29487b.style.background = "#fafafa";
        _0x29487b.style.color = "#666";
      };
      _0x29487b.onclick = () => {
        _0x5c22dd.style.display = "none";
        _0x27c94f.style.display = "block";
        _0x29487b.style.background = "#ee4d2d";
        _0x29487b.style.color = "white";
        _0x4c24ad.style.background = "#fafafa";
        _0x4c24ad.style.color = "#666";
      };
    }

    document.getElementById("clear-btn").onclick = () => {
      if (confirm("ยืนยันล้างข้อมูล?")) {
        chrome.storage.local.remove(["angelData"]);
        window.products = [];
        window.currentFilteredProducts = [];
        chrome.tabs.query({ url: "*://*.shopee.co.th/*" }, _0x365682 => {
          _0x365682.forEach(_0x2b0c19 => {
            try { chrome.tabs.sendMessage(_0x2b0c19.id, { action: "CLEAR_ANGEL_DATA" }); } catch (_0x7689ef) {}
          });
        });
        renderProductsList([]);
      }
    };

    const _0x57f387 = document.getElementById("ai-script-btn");
    if (_0x57f387) {
      _0x57f387.onclick = () => {
        const _0xeb9f8b = window.currentFilteredProducts || window.products || [];
        if (!_0xeb9f8b.length) { return alert("สแกนสินค้าก่อนครับ"); }
        const _0x2adf0a = document.getElementById("affiliate-id-input").value.trim();
        const _0x563daa = _0xeb9f8b.slice(0, 5);
        const _0xa42fc0 = _0x563daa.map((_0x208218, _0x5df41a) => {
          const _0x158e19 = "https://shopee.co.th/product/" + _0x208218.shop_id + "/" + _0x208218.item_id + (_0x2adf0a ? "?utm_source=an_" + _0x2adf0a : "");
          const _0x196fe8 = _0x208218.sales_monthly || _0x208218.sales || 0;
          const _0x2da1ce = _0x208218.sales_lifetime || _0x208218.historical_sold || 0;
          return _0x5df41a + 1 + ". " + _0x208218.title + "\n   ฿" + _0x208218.price + " | ⭐" + _0x208218.rating_star + " | เดือนนี้ " + _0x196fe8.toLocaleString() + " ชิ้น | รวม " + _0x2da1ce.toLocaleString() + " ชิ้น\n   🔗 " + _0x158e19;
        }).join("\n\n");
        navigator.clipboard.writeText("🧚‍♀️ สินค้าแนะนำวันนี้\n\n" + _0xa42fc0 + "\n\n#ShopeeAffiliate").then(() => {
          alert("📝 ก๊อปสคริปต์แล้ว!");
        });
      };
    }

    const _0x46487d = document.getElementById("listview-btn");
    if (_0x46487d) { _0x46487d.onclick = () => renderAngelPicksView(); }

    chrome.runtime.onMessage.addListener(async (_0x2c6a73, _0x15c95e) => {
      if (isScanning && activeTabId && _0x15c95e.tab?.id !== activeTabId) { return; }
      
      if (_0x2c6a73.type === "NEW_ANGEL_DATA") {
        window.products = _0x2c6a73.data || [];
        renderProductsList(window.products);
        updateProgress(_0x2c6a73.currentPage || 0, _0x2c6a73.scanning || false, window.products.length);
        if (_0x2c6a73.scanning && _0x2c6a73.currentPage > 0) {
          appendLogEntry("หน้า " + _0x2c6a73.currentPage + " — พบ " + window.products.length + " รายการ", "info");
        }
      }
      if (_0x2c6a73.type === "AUTO_FETCH_DONE") {
        stopAutoScanUI();
        appendLogEntry("สแกนเสร็จสิ้น — รวม " + window.products.length + " รายการ", "success");
        const _0x208007 = await incrementQuota();
        updateQuotaUI(_0x208007);
      }
    });
  }

  function _0x3d0885() {
    chrome.tabs.query({ active: true, currentWindow: true }, _0x24d4f4 => {
      const _0x207c52 = _0x145c11 => {
        if (!_0x145c11 || !_0x145c11.length) { return alert("ไม่มีข้อมูล — กรุณาสแกนก่อนครับ"); }
        const _0x2b7ea3 = ["item_id", "shop_id", "title", "price", "revenue_30d", "sales_monthly", "sales_lifetime", "rating_star", "rating_count", "age_days", "shop_type", "is_Angel", "angel_score", "angel_rank"];
        let _0x3cd646 = "﻿" + _0x2b7ea3.join(",") + "\n";
        _0x145c11.forEach(_0x2f9f92 => {
          const _0x1d789a = [_0x2f9f92.item_id, _0x2f9f92.shop_id, "\"" + (_0x2f9f92.title || "").replace(/"/g, "\"\"") + "\"", _0x2f9f92.price, _0x2f9f92.revenue_30d, _0x2f9f92.sales_monthly || _0x2f9f92.sales || 0, _0x2f9f92.sales_lifetime || _0x2f9f92.historical_sold || 0, _0x2f9f92.rating_star, _0x2f9f92.rating_count, _0x2f9f92.age_days, _0x2f9f92.shop_type, isAngelProduct(_0x2f9f92) ? "Yes" : "No", _0x2f9f92.angel_score?.toFixed(0) || 0, _0x2f9f92.angel_rank || ""];
          _0x3cd646 += _0x1d789a.join(",") + "\n";
        });
        const _0x4b53bf = (document.getElementById("keyword-input")?.value?.trim() || "all").replace(/[^a-zA-Z0-9ก-๙_\-]/g, "_").slice(0, 30);
        const _0x425db3 = new Date().toISOString().slice(0, 10);
        const _0x102a6d = new Blob([_0x3cd646], { type: "text/csv;charset=utf-8;" });
        const _0x2f9e5b = document.createElement("a");
        _0x2f9e5b.href = URL.createObjectURL(_0x102a6d);
        _0x2f9e5b.download = "Angel_Lite_" + _0x4b53bf + "_" + _0x425db3 + ".csv";
        _0x2f9e5b.click();
        console.log("[Angel] ส่งออก CSV แล้ว: " + _0x145c11.length + " รายการ");
      };
      if (!_0x24d4f4 || !_0x24d4f4[0]) { return _0x207c52(window.products); }
      chrome.tabs.sendMessage(_0x24d4f4[0].id, { action: "GET_ANGEL_DATA" }, _0x20d94f => {
        chrome.runtime.lastError;
        const _0x158a36 = _0x20d94f && _0x20d94f.data && _0x20d94f.data.length ? _0x20d94f.data : window.products;
        _0x207c52(_0x158a36);
      });
    });
  }

  // วางทับฟังก์ชัน openProductDetails เดิมใน popup.js เพื่อปรับหน้าต่างให้เต็มสัดส่วนและเปิดระบบเลื่อนหน้าจอ
  // วางทับฟังก์ชัน openProductDetails เดิมใน popup.js เพื่อปรับโครงสร้าง Layout ไม่ให้จมขอบจอ Chrome
  function openProductDetails(product, _0x3f21b9) {
    const _0x1f48b4 = document.getElementById("product-detail-container");
    
    // บังคับให้หน้าต่าง Layer ป๊อปอัพขยายคลุมพื้นที่สัดส่วน Extension ทั้งหมด 100% เพื่อความสะอาดเรียบร้อย
    _0x1f48b4.style.cssText = "display:flex; flex-direction:column; position:fixed; inset:0; background:white; z-index:9999; height:100%; width:100%; overflow:hidden;";
    
    const _0x27ac07 = Number(product.sales_approx || product.sales_monthly || product.sales || 0);
    const _0x3f6a37 = parseFloat(product.price) || 0;
    const _0x456fc7 = _0x59b394 => {
      if (!_0x59b394) { return 0; }
      let _0x2a7c1c = _0x59b394;
      if (typeof _0x59b394 === "string") {
        _0x2a7c1c = parseFloat(_0x59b394.replace(/%/g, "")) || 0;
        if (_0x2a7c1c > 1) { return _0x2a7c1c / 100; } else { return _0x2a7c1c; }
      }
      if (_0x2a7c1c > 100) { return _0x2a7c1c / 10000; }
      if (_0x2a7c1c > 1) { return _0x2a7c1c / 100; }
      return _0x2a7c1c;
    };
    
    const _0x3952a8 = 0.15; 
    const _0x7b611e = _0x3f6a37 * _0x3952a8;
    const _0x3d1ff7 = _0x7b611e * _0x27ac07;
    const _0x11f307 = product.revenue_30d || _0x3f6a37 * _0x27ac07;
    const _0x35be86 = product.rating_star || 0;
    const _0x31eb1b = product.rating_count || 0;
    const _0x507e69 = product.age_days || 0;
    const _0x6ae623 = product.shop_type || "Normal";
    const _0x541927 = product.angel_score || 0; // แก้ไขบั๊กตัวแปรพิมพ์ตกหล่นเรียบร้อย
    const _0x4a4eca = product.proof || {};
    const _0x297c0d = document.getElementById("affiliate-id-input")?.value?.trim() || "";
    const _0x3933f4 = "https://shopee.co.th/product/" + product.shop_id + "/" + product.item_id + (_0x297c0d ? "?utm_source=an_" + _0x297c0d : "");
    const _0xf644b0 = _0x11f307 >= 1000000 ? "฿" + (_0x11f307 / 1000000).toFixed(1) + "M" : _0x11f307 >= 1000 ? "฿" + (_0x11f307 / 1000).toFixed(0) + "K" : "฿" + _0x11f307.toLocaleString();
    const _0xc94a73 = _0x3d1ff7 >= 1000000 ? "฿" + (_0x3d1ff7 / 1000000).toFixed(1) + "M" : _0x3d1ff7 >= 1000 ? "฿" + (_0x3d1ff7 / 1000).toFixed(0) + "K" : "฿" + _0x3d1ff7.toLocaleString();
    
    const _0x89a377 = [];
    if (product.is_High_Momentum) { _0x89a377.push("🚀 ดาวรุ่ง"); }
    if (product.is_Untapped_Gold) { _0x89a377.push("💎 เพชรในตม"); }
    if (product.is_CrossBorder_Arbitrage) { _0x89a377.push("📦 นำเข้า"); }
    if (product.is_Evergreen_CashCow) { _0x89a377.push("🤑 กินยาว"); }
    
    const _0x29be3e = _0x89a377.map(_0x165473 => "<span style=\"background:#fff4f2;color:#ee4d2d;border:1px solid #fbd2cb;border-radius:3px;padding:1px 6px;font-size:11px;font-weight:700;\">" + _0x165473 + "</span>").join("");
    const _0x1223e3 = _0x89a377.length > 0 ? "#28a745" : "#f57c00";
    const _0x11e827 = _0x89a377.length > 0 ? "✅ แนะนำทำ" : "🤔 พิจารณา";
    const _0x24e603 = _0x89a377.length;
    const _0x234267 = _0x24e603 * 20;
    const _0x505981 = Math.max(0, Math.round(_0x541927 - _0x234267));
    const _0xf539e2 = "(" + _0x24e603 + " tag × 20) + " + _0x505981 + " bonus รายได้";
    const _0x2da5f9 = ["รายได้ตลาด " + _0xf644b0 + "/เดือน (อันดับ #" + (_0x4a4eca.market_rank || "?") + " จาก " + (_0x4a4eca.total_scanned || "?") + " รายการ)", "ดาว " + _0x35be86.toFixed(2) + " จาก " + _0x31eb1b.toLocaleString() + " รีวิว", "ยอดขาย/เดือน " + _0x27ac07.toLocaleString() + " ชิ้น (" + (_0x4a4eca.sales_vs_avg || "?") + "× ค่าเฉลี่ยตลาด)", _0x507e69 > 365 ? "อายุ listing " + Math.floor(_0x507e69 / 30) + " เดือน — พิสูจน์แล้วว่าขายต่อเนื่อง" : "listing อายุ " + _0x507e69 + " วัน — ยังสดใหม่"];
    
    const _0x980477 = [];
    if (_0x31eb1b > 1000) { _0x980477.push("รีวิวเยอะ — คู่แข่ง affiliate อาจสูง"); }
    if (_0x7b611e < 20) { _0x980477.push("คอม/ชิ้น ฿" + _0x7b611e.toFixed(2) + " — ต้องเน้นปริมาณ volume"); }
    if (_0x507e69 < 60) { _0x980477.push("listing ใหม่ — ยังไม่พิสูจน์ความต่อเนื่องระยะยาว"); }
    if (_0x6ae623 === "Mall") { _0x980477.push("ร้าน Mall — อาจมี affiliate program ของตัวเองแข่ง"); }
    const _0x258b5d = _0x89a377.includes("🚀 ดาวรุ่ง") ? "เน้น early mover — ทำ content ก่อนคนอื่น ตอนที่คู่แข่ง affiliate ยังน้อย" : _0x89a377.includes("💎 เพชรในตม") ? "ขายดีแต่ยังไม่ดัง — ทำ review เชิงลึกจะได้ conversion สูง เพราะคนยังหาข้อมูลยาก" : _0x89a377.includes("🤑 กินยาว") ? "เน้น evergreen content — SEO + link ระยะยาว ทำครั้งเดียวได้คอมไปเรื่อยๆ" : "เน้น volume — ทำ content หลากหลายรูปแบบ Reel + Carousel + Story";

    // 🎯 ปรับปรุงแคปชันป้ายยาแบบธรรมชาติสไตล์อินฟลูเอนเซอร์:
    const _0x191b38 = "✨ ป้ายยาของดี บอกต่อความคุ้มค่า! ✨\n\n" +
      "📌 " + product.title + "\n" +
      "ตัวนี้กำลังฮิตเลย ยอดสั่งซื้อเดือนนี้ปังมาก " + _0x27ac07.toLocaleString() + " ชิ้นแล้ว รีวิวคะแนนสูงถึง " + _0x35be86.toFixed(1) + " ดาว การันตีคุณภาพงานดีแน่นอนครับ\n\n" +
      "💵 ราคาคุ้มค่ามาก เพียง ฿" + _0x3f6a37.toLocaleString() + "\n" +
      "ใครกำลังหาอยู่แนะนำเลย กดใส่ตะกร้าด่วน ๆ เลยครับ 👍\n\n" +
      "🛒 พิกัดสั่งซื้อจิ้มลิงก์ Shopee ตรงนี้ได้เลยครับ:\n" +
      "🔗 " + _0x3933f4 + "\n\n" +
      "#Shopee #ShopeeAffiliate #ของดีบอกต่อ #ป้ายยา";

    const _0x3456e7 = "฿" + _0x3f6a37 + " × " + (_0x3952a8 * 100).toFixed(1) + "% = ฿" + _0x7b611e.toFixed(2) + "/ชิ้น";
    const _0x3e963f = "฿" + _0x7b611e.toFixed(2) + " × " + _0x27ac07.toLocaleString() + " ชิ้น = " + _0xc94a73 + "/เดือน";
    
    // บังคับตรึงส่วนหัว (pd-header-nav) และปล่อยให้คลาสเนื้อหาด้านล่าง (pd-content) เลื่อน Scroll แนวดิ่งได้อย่างเป็นอิสระภายในกล่อง
    _0x1f48b4.innerHTML = "\n      <div class=\"pd-header-nav\" style=\"display:flex; align-items:center; padding:10px; border-bottom:1px solid #eee; background:#fff; flex-shrink:0;\">\n        <button id=\"btn-back\" class=\"pd-back-icon\" style=\"background:none; border:none; font-size:16px; cursor:pointer; margin-right:10px;\">⬅</button>\n        <div class=\"pd-header-title\" style=\"font-weight:bold; font-size:14px;\">🔍 วิเคราะห์สินค้า ExtraComm</div>\n      </div>\n      <div class=\"pd-content\" style=\"flex:1; overflow-y:auto; padding:12px; background:#fff; -webkit-overflow-scrolling:touch;\">\n        <div style=\"background:white;border:1px solid #e8e8e8;border-radius:10px;overflow:hidden; margin-bottom: 20px;\">\n          <div style=\"padding:10px 12px;display:flex;gap:10px;align-items:flex-start;\">\n            <div style=\"flex:1;min-width:0;\">\n              <div style=\"font-size:13px;font-weight:600;color:#212529;line-height:1.4;margin-bottom:6px;\">" + product.title + "</div>\n              <div style=\"display:flex;gap:6px;align-items:center;flex-wrap:wrap;\">\n                <span style=\"font-size:14px;font-weight:700;color:#ee4d2d;\">฿" + _0x3f6a37 + "</span>\n                <span style=\"font-size:12px;color:#666;\">⭐" + _0x35be86.toFixed(2) + " (" + _0x31eb1b.toLocaleString() + ")</span>\n                <span style=\"font-size:12px;color:#28a745;font-weight:700;\">" + _0xf644b0 + "/เดือน</span>\n                " + _0x29be3e + "\n              </div>\n            </div>\n            <div style=\"font-size:12px;font-weight:700;color:" + _0x1223e3 + ";flex-shrink:0;\">" + _0x11e827 + "</div>\n          </div>\n\n          <div style=\"background:#fffde7;padding:6px 12px;border-top:1px solid #ffe082;border-bottom:1px solid #ffe082;font-size:12px;color:#7a5800;\">\n            🏅 <b>Angel Score: " + _0x541927.toFixed(0) + "%</b>\n            <span style=\"color:#a0760a;margin-left:4px;\">" + _0xf539e2 + "</span>\n          </div>\n\n          <div style=\"display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:0;border-bottom:1px solid #f5f5f5;\">\n            " + [["ราคา", "฿" + _0x3f6a37], ["ขาย/เดือน", _0x27ac07.toLocaleString() + " ชิ้น"], ["คอม/ชิ้น", "฿" + _0x7b611e.toFixed(2)], ["คอมรวม*", _0xc94a73]].map(([_0x1b728d, _0x3eb0bb]) => "\n              <div style=\"padding:8px 4px;text-align:center;border-right:1px solid #f5f5f5;\">\n                <div style=\"font-size:11px;color:#999;\">" + _0x1b728d + "</div>\n                <div style=\"font-size:14px;font-weight:700;color:#212529;\">" + _0x3eb0bb + "</div>\n              </div>\n            ").join("") + "\n          </div>\n\n          <div style=\"background:#f0fff4;padding:6px 12px;border-bottom:1px solid #c3e6cb;font-size:12px;color:#1a5c2e;line-height:1.8;\">\n            💰 <b>ที่มาคอม:</b> " + _0x3456e7 + " &nbsp;·&nbsp; " + _0x3e963f + "\n            <span style=\"color:#888;font-size:11px;\">(คำนวณจากโมเดลจำลองเรทแคมเปญ 15% บนหน้ากากแอปพลิเคชัน)</span>\n          </div>\n\n          <div style=\"background:#f8f9fa;padding:6px 12px;border-bottom:1px solid #e8e8e8;font-size:12px;color:#555;line-height:1.8;\">\n            📊 <b>ที่มารายได้:</b>\n            ฿" + _0x3f6a37 + " × " + _0x27ac07.toLocaleString() + " ชิ้น/เดือน = " + _0xf644b0 + " &nbsp;·&nbsp;\n            อันดับ <b>#" + (_0x4a4eca.market_rank || "?") + "</b> / " + (_0x4a4eca.total_scanned || "?") + " รายการ\n          </div>\n\n          <div style=\"padding:10px 12px;display:flex;flex-direction:column;gap:8px;\">\n            <div>\n              <div style=\"font-size:12px;font-weight:700;color:#28a745;margin-bottom:4px;\">✅ ข้อดี</div>\n              " + _0x2da5f9.map(_0x3816d1 => "<div style=\"font-size:13px;color:#333;padding:2px 0 2px 10px;border-left:2px solid #d4edda;\">• " + _0x3816d1 + "</div>").join("") + "\n            </div>\n\n            " + (_0x980477.length ? "\n            <div>\n              <div style=\"font-size:12px;font-weight:700;color:#dc3545;margin-bottom:4px;\">⚠️ ความเสี่ยง</div>\n              " + _0x980477.map(_0x253248 => "<div style=\"font-size:13px;color:#333;padding:2px 0 2px 10px;border-left:2px solid #f8d7da;\">• " + _0x253248 + "</div>").join("") + "\n            </div>" : "") + "\n\n            <div style=\"background:#fff8f7;border:1px solid #fbd2cb;border-radius:6px;padding:8px;\">\n              <div style=\"font-size:12px;font-weight:700;color:#ee4d2d;margin-bottom:3px;\">🎯 กลยุทธ์</div>\n              <div style=\"font-size:13px;color:#555;line-height:1.5;\">" + _0x258b5d + "</div>\n            </div>\n\n            <div style=\"background:#f8f9fa;border-radius:8px;overflow:hidden;margin-top:10px;\">\n              <div style=\"background:#f0f0f0;padding:6px 12px;font-size:12px;font-weight:700;color:#6c757d;display:flex;justify-content:space-between;align-items:center;\">\n                <span>📝 สคริปต์ caption พร้อมใช้</span>\n                <button id=\"pd-copy-script\" style=\"background:#ee4d2d;color:#fff;border:none;border-radius:4px;padding:3px 10px;font-size:11px;font-weight:700;cursor:pointer;\">📋 คัดลอก</button>\n              </div>\n              <textarea id=\"pd-script-box\" style=\"width:100%;height:120px;font-size:12px;padding:10px;border:none;background:#f8f9fa;resize:none;font-family:inherit;color:#333;line-height:1.6;\">" + _0x191b38 + "</textarea>\n            </div>\n\n            <div style=\"display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-top:10px;margin-bottom:20px;\">\n              <button id=\"pd-copy-link\" style=\"background:white;border:1px solid #ee4d2d;color:#ee4d2d;border-radius:6px;padding:8px 0;font-size:11px;font-weight:700;cursor:pointer;\">🔗 ลิงก์ย่อย</button>\n              <button id=\"pd-open-url\" style=\"background:white;border:1px solid #17a2b8;color:#17a2b8;border-radius:6px;padding:8px 0;font-size:11px;font-weight:700;cursor:pointer;\">🌐 วิ่งตรง</button>\n              <button id=\"pd-dl-image\" style=\"background:#e3f2fd;border:1px solid #90caf9;color:#1565c0;border-radius:6px;padding:8px 0;font-size:11px;font-weight:700;cursor:pointer;\">⬇️ รูปสินค้า</button>\n              <button id=\"pd-open-shopee\" style=\"background:#ee4d2d;border:none;color:white;border-radius:6px;padding:8px 0;font-size:11px;font-weight:700;cursor:pointer;\">🛒 ทำดีปลิงก์</button>\n            </div>\n          </div>\n        </div>\n      </div>\n    ";
    
    document.getElementById("btn-back").onclick = () => _0x1f48b4.style.display = "none";
    document.getElementById("pd-group-btn")?.addEventListener("click", () => chrome.tabs.create({ url: FB_GROUP_URL }));
    document.getElementById("pd-pro-btn")?.addEventListener("click", () => chrome.tabs.create({ url: PRO_URL }));
    document.getElementById("pd-dl-image").onclick = _0x3163da => window._imageDownloadMenu(product, _0x3163da.currentTarget);
    document.getElementById("pd-open-url").onclick = () => chrome.tabs.create({ url: _0x3933f4 });
    document.getElementById("pd-copy-script").onclick = () => {
      navigator.clipboard.writeText(_0x191b38).then(() => {
        const _0x596b3b = document.getElementById("pd-copy-script");
        _0x596b3b.innerText = "✅ ก๊อปแล้ว";
        setTimeout(() => _0x596b3b.innerText = "📋 คัดลอก", 1500);
      });
    };
    document.getElementById("pd-copy-link").onclick = () => {
      navigator.clipboard.writeText(_0x3933f4).then(() => {
        const _0x186caa = document.getElementById("pd-copy-link");
        _0x186caa.innerText = "✅ ก๊อปแล้ว";
        setTimeout(() => _0x186caa.innerText = "🔗 ลิงก์ย่อย", 1500);
      });
    };
    document.getElementById("pd-open-shopee").onclick = () => {
      chrome.tabs.create({ url: "https://affiliate.shopee.co.th/offer/custom_link?url=" + encodeURIComponent("https://shopee.co.th/p-i." + product.shop_id + "." + product.item_id) });
    };
  }
  

  function _0x393dc3(_0x39f366) {
    if (!_0x39f366) { return null; }
    if (_0x39f366.startsWith("http")) { return _0x39f366; }
    return "https://cf.shopee.co.th/file/" + _0x39f366;
  }

  async function _0x3468bb(_0x3957bc, _0xe1c81) {
    const _0x337683 = _0x393dc3(_0x3957bc);
    if (!_0x337683) { return; }
    try {
      const _0x2c819f = await fetch(_0x337683);
      const _0x26493c = await _0x2c819f.blob();
      const _0x550a70 = _0x26493c.type.includes("png") ? "png" : "jpg";
      const _0x315166 = document.createElement("a");
      _0x315166.href = URL.createObjectURL(_0x26493c);
      _0x315166.download = (_0xe1c81 || "shopee_image") + "." + _0x550a70;
      _0x315166.click();
      setTimeout(() => URL.revokeObjectURL(_0x315166.href), 5000);
    } catch (_0x331720) {
      chrome.tabs.create({ url: _0x337683 });
    }
  }

  async function _0x2ba564(_0x1e9d31, _0x7c285c) {
    if (!_0x1e9d31 || _0x1e9d31.length === 0) { return; }
    const _0x360a2d = (_0x7c285c || "shopee").replace(/[^a-zA-Z0-9ก-๙]/g, "_").slice(0, 40);
    for (let _0x20dcc3 = 0; _0x20dcc3 < _0x1e9d31.length; _0x20dcc3++) {
      await _0x3468bb(_0x1e9d31[_0x20dcc3], _0x360a2d + "_" + (_0x20dcc3 + 1));
      if (_0x20dcc3 < _0x1e9d31.length - 1) { await new Promise(_0x433ed1 => setTimeout(_0x433ed1, 350)); }
    }
  }

  window._imageDownloadMenu = function (_0x1a0ac4, _0x3835e9) {
    const _0x36c9aa = document.getElementById("img-dl-menu");
    if (_0x36c9aa) { _0x36c9aa.remove(); return; }
    const _0x4e6fc2 = _0x1a0ac4.images || (_0x1a0ac4.main_image ? [_0x1a0ac4.main_image] : []);
    const _0x3d4ae0 = _0x1a0ac4.main_image || _0x4e6fc2[0] || null;
    const _0x4703fd = (_0x1a0ac4.title || "shopee").replace(/[^a-zA-Z0-9ก-๙]/g, "_").slice(0, 40);
    const _0x40a41d = document.createElement("div");
    _0x40a41d.id = "img-dl-menu";
    _0x40a41d.style.cssText = "position:fixed;z-index:9999;background:white;border:1px solid #ddd;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.15);padding:6px;display:flex;flex-direction:column;gap:4px;min-width:170px;font-family:Sarabun,sans-serif;";
    
    const _0x25327f = (_0x4d3ae7, _0x4dc71c) => {
      const _0x4c9710 = document.createElement("button");
      _0x4c9710.innerText = _0x4d3ae7;
      _0x4c9710.style.cssText = "background:none;border:none;text-align:left;padding:7px 10px;font-size:13px;cursor:pointer;border-radius:5px;color:#333;font-family:Sarabun,sans-serif;";
      _0x4c9710.onmouseover = () => _0x4c9710.style.background = "#f5f5f5";
      _0x4c9710.onmouseout = () => _0x4c9710.style.background = "none";
      _0x4c9710.onclick = () => { _0x40a41d.remove(); _0x4dc71c(); };
      return _0x4c9710;
    };
    
    if (_0x3d4ae0) { _0x40a41d.appendChild(_0x25327f("🖼️ รูปหลัก (1 รูป)", () => _0x3468bb(_0x3d4ae0, _0x4703fd + "_main"))); }
    if (_0x4e6fc2.length > 1) { _0x40a41d.appendChild(_0x25327f("📦 ทั้ง gallery (" + _0x4e6fc2.length + " รูป)", () => _0x2ba564(_0x4e6fc2, _0x4703fd))); }
    if (!_0x3d4ae0 && _0x4e6fc2.length === 0) {
      const _0x31b2b7 = document.createElement("div");
      _0x31b2b7.style.cssText = "padding:8px 10px;font-size:12px;color:#999;";
      _0x31b2b7.innerText = "ไม่พบ URL รูปภาพ";
      _0x40a41d.appendChild(_0x31b2b7);
    }
    document.body.appendChild(_0x40a41d);
    const _0x4f0c76 = _0x3835e9.getBoundingClientRect();
    const _0x149d94 = _0x40a41d.offsetWidth || 170;
    const _0x47fbee = _0x40a41d.offsetHeight || 80;
    let _0xd32c7a = _0x4f0c76.right - _0x149d94;
    let _0x390eca = _0x4f0c76.bottom + 4;
    if (_0xd32c7a < 4) { _0xd32c7a = 4; }
    if (_0x390eca + _0x47fbee > window.innerHeight - 4) { _0x390eca = _0x4f0c76.top - _0x47fbee - 4; }
    _0x40a41d.style.left = _0xd32c7a + "px";
    _0x40a41d.style.top = _0x390eca + "px";
    
    const _0x26806e = _0x17111a => {
      if (!_0x40a41d.contains(_0x17111a.target) && _0x17111a.target !== _0x3835e9) {
        _0x40a41d.remove();
        document.removeEventListener("click", _0x26806e, true);
      }
    };
    setTimeout(() => document.addEventListener("click", _0x26806e, true), 10);
  };

  bindPopupControls();
});