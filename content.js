console.log("[Angel] Content Script พร้อมทำงานร่วมกับโหมดปลดล็อกเสรี");
let angelDataStore = new Map();

chrome.storage.local.get(["angelData"], function (storedData) {
  if (storedData.angelData && Array.isArray(storedData.angelData)) {
    storedData.angelData.forEach((storedItem) => {
      if (storedItem.item_id) {
        angelDataStore.set(storedItem.item_id, storedItem);
      }
    });
    console.log("[Angel] โหลดข้อมูลเก่า " + angelDataStore.size + " รายการ จาก storage");
    broadcastData();
  }
});

function getAgeDays(createdAtUnixSeconds) {
  if (!createdAtUnixSeconds || createdAtUnixSeconds <= 0) { return 999; }
  let createdAtDate = new Date(createdAtUnixSeconds * 1000);
  return Math.floor((Date.now() - createdAtDate.getTime()) / 86400000) || 1;
}

function parseSales(rawSalesValue) {
  if (typeof rawSalesValue === "number") { return rawSalesValue; }
  if (!rawSalesValue) { return 0; }
  let normalizedSalesText = String(rawSalesValue).toLowerCase().replace(/sold|ชิ้น|ขายแล้ว/g, "").replace(/\+/g, "").replace(/,/g, "").trim();
  let multiplier = 1;
  if (normalizedSalesText.includes("k") || normalizedSalesText.includes("พัน")) {
    multiplier = 1000;
    normalizedSalesText = normalizedSalesText.replace(/[kพัน]/g, "");
  }
  if (normalizedSalesText.includes("m") || normalizedSalesText.includes("ล้าน")) {
    multiplier = 1000000;
    normalizedSalesText = normalizedSalesText.replace(/[mล้าน]/g, "");
  }
  if (normalizedSalesText.includes("หมื่น")) {
    multiplier = 10000;
    normalizedSalesText = normalizedSalesText.replace("หมื่น", "");
  }
  if (normalizedSalesText.includes("แสน")) {
    multiplier = 100000;
    normalizedSalesText = normalizedSalesText.replace("แสน", "");
  }
  return Math.floor((parseFloat(normalizedSalesText) || 0) * multiplier);
}

function processRawShopeeItem(rawItem) {
  let itemId = rawItem.itemid || rawItem.item_id;
  let title = rawItem.name || rawItem.title || "";
  let shopId = rawItem.shopid || rawItem.shop_id || "";
  
  if (!itemId || !shopId || !title || title.trim().length < 5) { return; }

  let categoryRoute = "";
  if (rawItem.categories) {
    categoryRoute = rawItem.categories.map(category => category.display_name).join("/");
  } else if (rawItem.tier_variations) {
    categoryRoute = rawItem.tier_variations.map(variation => variation.name).join("/");
  } else {
    categoryRoute = "General";
  }

  let createdAtUnix = rawItem.ctime;
  let ageDays = getAgeDays(createdAtUnix);
  let price = rawItem.price || rawItem.price_min || 0;
  let originalPrice = rawItem.price_before_discount || rawItem.price_min_before_discount || 0;

  function normalizePrice(rawPrice) {
    if (!rawPrice || rawPrice <= 0) { return 0; }
    if (rawPrice >= 100000) { return rawPrice / 100000; }
    return rawPrice;
  }

  let normalizedPrice = normalizePrice(price);
  let normalizedOriginalPrice = normalizePrice(originalPrice);
  if (normalizedPrice <= 0) { return; }

  let historicalSold = parseSales(rawItem.historical_sold || rawItem.cb_option || 0);
  let monthlySoldRaw = parseSales(rawItem.sold || rawItem.monthly_sales || 0);
  let salesMonthly;

  if (monthlySoldRaw > 0 && historicalSold > 0 && monthlySoldRaw > historicalSold) {
    salesMonthly = monthlySoldRaw;
  } else if (monthlySoldRaw > 0 && historicalSold === 0) {
    salesMonthly = monthlySoldRaw;
  } else if (historicalSold > 0) {
    const ageMonths = Math.max(1, ageDays / 30);
    salesMonthly = Math.round(historicalSold / ageMonths);
  } else {
    salesMonthly = 0;
  }

  let sales = salesMonthly;
  let avgDailySales = Number((historicalSold / (ageDays || 1)).toFixed(2));
  let recentDailyVelocity = Number((salesMonthly / 30).toFixed(2));
  let revenue30d = Math.floor(normalizedPrice * salesMonthly);

  let ratingStar = 0;
  let ratingCount = 0;
  if (rawItem.item_rating) {
    ratingStar = rawItem.item_rating.rating_star || parseFloat(rawItem.item_rating) || 0;
    ratingCount = Array.isArray(rawItem.item_rating.rating_count) ? rawItem.item_rating.rating_count[0] : rawItem.item_rating.rating_count || 0;
  }

  let likedCount = rawItem.liked_count || 0;
  let shopLocation = rawItem.shop_location || "Unknown";
  let hasLocalStock = shopLocation !== "Overseas" && shopLocation !== "ต่างประเทศ";
  let shopType = rawItem.is_official_shop ? "Mall" : rawItem.is_preferred_plus_seller ? "Preferred" : "Normal";
  let totalStock = rawItem.stock || 0;
  let freeShipping = rawItem.show_free_shipping || rawItem.free_shipping ? true : false;

  let normalizedItem = {
    item_id: itemId,
    shop_id: shopId,
    title: title,
    category_route: categoryRoute,
    ctime: createdAtUnix,
    age_days: ageDays,
    price: Number(normalizedPrice.toFixed(2)),
    price_before_discount: Number(normalizedOriginalPrice.toFixed(2)),
    revenue_30d: revenue30d,
    sales: sales,
    sales_monthly: salesMonthly,
    sales_lifetime: historicalSold,
    historical_sold: historicalSold,
    avg_daily_sales: avgDailySales,
    recent_daily_vel: recentDailyVelocity,
    rating_star: Number(ratingStar.toFixed(2)),
    rating_count: ratingCount,
    liked_count: likedCount,
    has_local_stock: hasLocalStock,
    shop_type: shopType,
    total_stock: totalStock,
    free_shipping: freeShipping,
    main_image: rawItem.image || "",
    images: rawItem.images && rawItem.images.length > 0 ? rawItem.images : rawItem.image ? [rawItem.image] : []
  };

  angelDataStore.set(itemId, normalizedItem);
  updateAllClassifications();
}

function calculateGlobalStats() {
  const _0x1e61dd = Array.from(angelDataStore.values());
  if (!_0x1e61dd.length) { return { avgRev: 0, avgSales: 0, avgReviews: 0 }; }
  const _0xb4911d = _0x1e61dd.reduce((_0x11db58, _0x56ff8e) => _0x11db58 + (_0x56ff8e.revenue_30d || 0), 0);
  const _0x332395 = _0x1e61dd.reduce((_0x1e8d28, _0xd9eb4d) => _0x1e8d28 + (_0xd9eb4d.sales_monthly || _0xd9eb4d.sales || 0), 0);
  const _0x345f0b = _0x1e61dd.reduce((_0x31b689, _0x16f33e) => _0x31b689 + (_0x16f33e.rating_count || 0), 0);
  return {
    avgRev: _0xb4911d / _0x1e61dd.length,
    avgSales: _0x332395 / _0x1e61dd.length,
    avgReviews: _0x345f0b / _0x1e61dd.length,
    totalItems: _0x1e61dd.length
  };
}

function updateAllClassifications() {
  const _0x11a5f0 = calculateGlobalStats();
  const _0x4ab595 = Array.from(angelDataStore.values());
  const _0x2edd43 = [..._0x4ab595].sort((_0x13ed03, _0x4b4da2) => (_0x4b4da2.revenue_30d || 0) - (_0x13ed03.revenue_30d || 0));
  const _0x30e646 = [..._0x4ab595].sort((_0x55212b, _0x2ba0fa) => {
    let _0x5a22cb = (_0x55212b.is_High_Momentum ? 1 : 0) + (_0x55212b.is_Untapped_Gold ? 1 : 0) + (_0x55212b.is_CrossBorder_Arbitrage ? 1 : 0) + (_0x55212b.is_Evergreen_CashCow ? 1 : 0);
    let _0x54814d = (_0x2ba0fa.is_High_Momentum ? 1 : 0) + (_0x2ba0fa.is_Untapped_Gold ? 1 : 0) + (_0x2ba0fa.is_CrossBorder_Arbitrage ? 1 : 0) + (_0x2ba0fa.is_Evergreen_CashCow ? 1 : 0);
    if (_0x54814d !== _0x5a22cb) { return _0x54814d - _0x5a22cb; }
    return (_0x2ba0fa.revenue_30d || 0) - (_0x55212b.revenue_30d || 0);
  });

  _0x4ab595.forEach(_0x252853 => {
    const _0x14dcdb = _0x252853.revenue_30d || 0;
    const _0x3b162b = _0x252853.sales_monthly || _0x252853.sales || 0;
    const _0x791bda = _0x2edd43.indexOf(_0x252853) + 1;
    const _0x470062 = _0x791bda / _0x4ab595.length * 100;

    _0x252853.is_High_Momentum = _0x3b162b > _0x11a5f0.avgSales * 3 && _0x252853.age_days <= 180;
    _0x252853.is_Untapped_Gold = _0x252853.shop_type === "Normal" && _0x3b162b > _0x11a5f0.avgSales && (_0x252853.rating_count || 0) < _0x11a5f0.avgReviews * 0.3;
    _0x252853.is_CrossBorder_Arbitrage = _0x14dcdb > _0x11a5f0.avgRev * 3 && _0x252853.has_local_stock === false;
    _0x252853.is_Evergreen_CashCow = _0x252853.age_days >= 365 && _0x3b162b > _0x11a5f0.avgSales * 2.5 && (_0x252853.rating_star || 0) >= 4.8;

    let _0x331a54 = 0;
    if (_0x252853.is_High_Momentum) { _0x331a54++; }
    if (_0x252853.is_Untapped_Gold) { _0x331a54++; }
    if (_0x252853.is_CrossBorder_Arbitrage) { _0x331a54++; }
    if (_0x252853.is_Evergreen_CashCow) { _0x331a54++; }

    const _0x1d62aa = _0x30e646.indexOf(_0x252853) + 1;
    _0x252853.angel_rank = _0x1d62aa;
    _0x252853.is_Top10 = _0x1d62aa <= 10;
    _0x252853.is_Top20 = _0x1d62aa > 10 && _0x1d62aa <= 20;

    const _0x2680c4 = Math.max(1, (_0x252853.age_days || 30) / 30);
    const _0x589fe4 = (_0x252853.sales_lifetime || 0) / _0x2680c4;
    const _0x379581 = _0x589fe4 > 0 ? _0x3b162b / _0x589fe4 : 1;

    _0x252853.proof = {
      rev_vs_avg: _0x11a5f0.avgRev > 0 ? (_0x14dcdb / _0x11a5f0.avgRev).toFixed(1) : 0,
      sales_vs_avg: _0x11a5f0.avgSales > 0 ? (_0x3b162b / _0x11a5f0.avgSales).toFixed(1) : 0,
      market_rank: _0x791bda,
      total_scanned: _0x4ab595.length,
      momentum_ratio: _0x379581.toFixed(1),
      is_high_risk: (_0x252853.rating_star || 0) < 4.5
    };
    _0x252853.angel_score = Math.min(100, _0x331a54 * 20 + Math.max(0, 50 - _0x470062 / 2));
  });
  broadcastData();
}

function broadcastData() {
  const _0x47d4b3 = window.location.pathname.includes("/search") || window.location.pathname.includes("/category") || window.location.search.includes("keyword=");
  if (!_0x47d4b3 && !isFetchingAuto) { return; }
  const _0x97621d = Array.from(angelDataStore.values());
  try {
    chrome.storage.local.set({ angelData: _0x97621d });
  } catch (_0x32ef85) { return; }
  try {
    chrome.runtime.sendMessage({
      type: "NEW_ANGEL_DATA",
      data: _0x97621d,
      scanning: isFetchingAuto,
      currentPage: scanCurrentPage,
      sourceTabId: "CURRENT_TAB"
    });
  } catch (_0x4b9bf7) {}
}

window.addEventListener("message", _0x50ab8b => {
  const _0x41209f = _0x50ab8b && _0x50ab8b.data;
  if (!_0x41209f || !_0x41209f.type) { return; }
  try {
    if (_0x41209f.type === "EX_SHOPEE_SEARCH_ITEMS" || _0x41209f.type === "EX_SHOPEE_SHOP_ITEMS") {
      let _0x1f17b0 = JSON.parse(_0x41209f.responseBody);
      let _0x480995 = _0x1f17b0.items || _0x1f17b0.data && _0x1f17b0.data.items || [];
      _0x480995.forEach(_0x389cc0 => {
        let _0x26b7c2 = _0x389cc0.item_basic || _0x389cc0;
        processRawShopeeItem(_0x26b7c2);
      });
    } else if (_0x41209f.type === "EX_SHOPEE_PDP_INFO") {
      let _0x139d9d = JSON.parse(_0x41209f.responseBody);
      let _0x288cbf = _0x139d9d.item || _0x139d9d.data && _0x139d9d.data.item;
      if (_0x288cbf) { processRawShopeeItem(_0x288cbf); }
    }
  } catch (_0x209a93) {
    console.error("[Angel] พาร์สข้อมูลไม่สำเร็จ:", _0x209a93);
  }
});

chrome.runtime.onMessage.addListener((_0x2a94f0, _0x19027f, _0x631011) => {
  if (_0x2a94f0.action === "GET_ANGEL_DATA") {
    _0x631011({ data: Array.from(angelDataStore.values()) });
  } else if (_0x2a94f0.action === "CLEAR_ANGEL_DATA") {
    angelDataStore.clear();
    chrome.storage.local.remove(["angelData"]);
    broadcastData();
  } else if (_0x2a94f0.action === "START_AUTO_FETCH") {
    isFetchingAuto = false;
    const _0x5a7d5b = _0x2a94f0.maxPages || 20;
    startAutoFetch(_0x5a7d5b);
    _0x631011({ status: "started" });
  } else if (_0x2a94f0.action === "STOP_AUTO_FETCH") {
    isFetchingAuto = false;
    isPaused = false;
    _0x631011({ status: "stopped" });
  } else if (_0x2a94f0.action === "PAUSE_AUTO_FETCH") {
    isPaused = true;
    _0x631011({ status: "paused" });
  } else if (_0x2a94f0.action === "RESUME_AUTO_FETCH") {
    isPaused = false;
    _0x631011({ status: "resumed" });
  }
  return true;
});

let isFetchingAuto = false;
let isPaused = false;
let scanCurrentPage = 0;

function randDelay(_0x32e41f, _0x22834b) {
  return new Promise(_0x3ae178 => setTimeout(_0x3ae178, _0x32e41f + Math.random() * (_0x22834b - _0x32e41f)));
}

async function waitIfPaused() {
  while (isPaused && isFetchingAuto) {
    await new Promise(_0x3943f8 => setTimeout(_0x3943f8, 300));
  }
}

async function humanScroll(_0x161f57) {
  for (let _0x2f0745 = 0; _0x2f0745 < _0x161f57; _0x2f0745++) {
    if (!isFetchingAuto) { break; }
    await waitIfPaused();
    const _0x4a0a23 = 250 + Math.random() * 600;
    window.scrollBy(0, _0x4a0a23);
    await randDelay(400, 1400);
    if (Math.random() < 0.15) {
      console.log("[Angel] 💤 พักอ่านสักครู่...");
      await randDelay(1500, 3500);
    }
  }
}

async function bigBreakIfNeeded(_0x5c77d3) {
  if (_0x5c77d3 > 1 && _0x5c77d3 % 3 === 0) {
    const _0x2dba1a = Math.round((8000 + Math.random() * 7000) / 1000);
    console.log("[Angel] ☕ พักใหญ่ " + _0x2dba1a + "s (ป้องกัน CAPTCHA)...");
    await randDelay(8000, 15000);
  }
}

async function startAutoFetch(_0x5c5810) {
  if (isFetchingAuto) { return; }
  isFetchingAuto = true;
  isPaused = false;
  scanCurrentPage = 1;
  angelDataStore.clear();
  chrome.storage.local.remove(["angelData"]);
  const _0xe3341c = _0x5c5810 || 20;
  console.log("[Angel] 🚀 เริ่มสแกนหน้าค้นหา — สูงสุด: " + _0xe3341c + " หน้า");
  
  let _0x475c57 = 0;
  let _0x108c81 = 0;

  while (isFetchingAuto && scanCurrentPage <= _0xe3341c) {
    await waitIfPaused();
    if (!isFetchingAuto) { break; }
    const _0x464204 = 8 + Math.floor(Math.random() * 3);
    await humanScroll(_0x464204);
    if (!isFetchingAuto) { break; }
    await randDelay(2000, 4000);
    
    if (angelDataStore.size === _0x475c57) {
      _0x108c81++;
    } else {
      _0x108c81 = 0;
    }
    _0x475c57 = angelDataStore.size;
    
    if (_0x108c81 >= 5) {
      console.log("[Angel] ไม่พบข้อมูลสินค้าใหม่ 5 รอบติดกัน — หยุดสแกน");
      break;
    }
    const _0x594dc2 = document.querySelector(".shopee-icon-button--right");
    if (!_0x594dc2 || _0x594dc2.hasAttribute("disabled") || _0x594dc2.classList.contains("shopee-button-outline--disabled")) {
      console.log("[Angel] สแกนครบทุกหน้าแล้ว");
      break;
    }
    await bigBreakIfNeeded(scanCurrentPage);
    if (!isFetchingAuto) { break; }
    _0x594dc2.click();
    console.log("[Angel] ➡️ หน้า " + scanCurrentPage + " → " + (scanCurrentPage + 1));
    scanCurrentPage++;
    broadcastData();
    await randDelay(5000, 10000);
  }
  isFetchingAuto = false;
  chrome.runtime.sendMessage({ type: "AUTO_FETCH_DONE" });
  broadcastData();
  
  if (scanCurrentPage >= _0xe3341c) {
    alert("✨ สแกนเสร็จสิ้นเรียบร้อย ครบ " + _0xe3341c + " หน้า!\nพบสินค้าทั้งหมด " + angelDataStore.size + " ชิ้น");
  } else {
    alert("✨ สแกนเสร็จ! พบสินค้าทั้งหมด " + angelDataStore.size + " ชิ้น (จบที่หน้า " + scanCurrentPage + ")");
  }
}