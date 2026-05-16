const SUPABASE_URL = "https://ggwghjxsdgojcgzsazuj.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdnd2doanhzZGdvamNnenNhenVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNzMyNDMsImV4cCI6MjA5MTc0OTI0M30.zUVOmFgO16fjR_Ot1CeUPxqIQLo5murPiJ9jnsDwgVY";
let ANGEL_PICKS = [];
async function fetchAngelPicks(products) {
  const storedCredentials = await new Promise(resolve => chrome.storage.local.get(["licenseKey", "machineId"], resolve));
  let machineId = storedCredentials.machineId;
  if (!machineId) {
    machineId = "m_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    chrome.storage.local.set({ machineId });
  }
  const analysisResponse = await fetch(SUPABASE_URL + "/functions/v1/analyze-products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY
    },
    body: JSON.stringify({
      products,
      license_key: storedCredentials.licenseKey,
      machine_id: machineId,
      tier: "pro"
    })
  });
  if (analysisResponse.status === 429) {
    alert("⚠️ โควต้าฟรีของคุณหมดแล้ว (5 ครั้ง/วัน)\nกรุณากลับมาใช้ใหม่ในวันพรุ่งนี้ครับ");
    return [];
  }
  if (!analysisResponse.ok) {
    throw new Error("Network response was not ok");
  }
  const analysisJson = await analysisResponse.json();
  return (analysisJson.data || []).slice(0, 5);
}
function detectCategory() {
  const products = window.products || [];
  if (!products.length) {
    return "—";
  }
  const topLevelCategories = products.map(product => (product.category_route || "").split("/")[0]).filter(Boolean);
  if (!topLevelCategories.length) {
    return "—";
  }
  const categoryCounts = {};
  topLevelCategories.forEach(category => {
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });
  return Object.entries(categoryCounts).sort((left, right) => right[1] - left[1])[0][0];
}
function angelScoreExplain(angelScore, pick) {
  const reasons = [];
  if (pick.tags && pick.tags.length > 0) {
    reasons.push(pick.tags.length + " tag");
  }
  if (angelScore >= 60) {
    reasons.push("โอกาสสูง");
  } else if (angelScore >= 30) {
    reasons.push("มีโอกาส");
  } else {
    reasons.push("แข่งยาก");
  }
  return "Opportunity + Profit - Competition = " + angelScore;
}
async function renderAngelPicksView() {
  const _0x30804d = document.getElementById("product-detail-container");
  _0x30804d.style.display = "flex";
  _0x30804d.style.flexDirection = "column";
  _0x30804d.style.height = "100vh";
  _0x30804d.style.overflow = "hidden";
  const _0x3a0503 = document.getElementById("picks-fab");
  if (_0x3a0503) {
    _0x3a0503.style.display = "none";
  }
  const _0x219789 = window.products || [];
  if (_0x219789.length === 0) {
    _0x30804d.innerHTML = "\n      <div class=\"pd-header-nav\">\n        <button id=\"picks-back\" class=\"pd-back-icon\">⬅</button>\n        <div class=\"pd-header-title\">🏆 Top 5 สินค้าแนะนำ Affiliate</div>\n      </div>\n      <div style=\"flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#aaa;gap:12px;padding:30px;text-align:center;\">\n        <div style=\"font-size:40px;\">🧚‍♀️</div>\n        <div style=\"font-size:15px;font-weight:700;color:#555;\">ยังไม่มีข้อมูลสินค้า</div>\n        <div style=\"font-size:12px;line-height:1.6;\">กรุณาสแกนสินค้าก่อน<br>แล้วกลับมากด 🏆 TOP 5 อีกครั้ง</div>\n      </div>\n    ";
    document.getElementById("picks-back").onclick = () => {
      _0x30804d.style.display = "none";
      if (_0x3a0503) {
        _0x3a0503.style.display = "flex";
      }
    };
    return;
  }
  _0x30804d.innerHTML = "\n    <div class=\"pd-header-nav\" style=\"flex-shrink:0;\">\n      <button id=\"picks-back-loading\" class=\"pd-back-icon\">⬅</button>\n      <div class=\"pd-header-title\" style=\"font-size:13px;\">🏆 Top 5 สินค้าแนะนำ Affiliate</div>\n    </div>\n    <div style=\"flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center;\">\n      <div style=\"font-size:36px;animation:angel-spin 1.2s linear infinite;\">⚙️</div>\n      <div style=\"font-size:14px;font-weight:700;color:#ee4d2d;\">Angel AI กำลังวิเคราะห์...</div>\n      <div style=\"font-size:12px;color:#888;line-height:1.7;\">\n        กำลังประมวลผล <b>" + _0x219789.length + "</b> รายการ<br>\n        คัดสรร Top 10 ที่ดีที่สุดให้คุณ\n      </div>\n      <div style=\"width:180px;height:6px;background:#f0f0f0;border-radius:99px;overflow:hidden;\">\n        <div style=\"height:100%;background:linear-gradient(90deg,#ee4d2d,#ff9a4d);border-radius:99px;animation:angel-bar 1.5s ease-in-out infinite;\"></div>\n      </div>\n    </div>\n    <style>\n      @keyframes angel-spin { to { transform: rotate(360deg); } }\n      @keyframes angel-bar  { 0%{width:0%} 50%{width:80%} 100%{width:100%} }\n    </style>\n  ";
  document.getElementById("picks-back-loading").onclick = () => {
    _0x30804d.style.display = "none";
    if (_0x3a0503) {
      _0x3a0503.style.display = "flex";
    }
  };
  try {
    ANGEL_PICKS = await fetchAngelPicks(_0x219789);
  } catch (_0x2f9e50) {
    _0x30804d.innerHTML = "\n      <div class=\"pd-header-nav\">\n        <button id=\"picks-back-err\" class=\"pd-back-icon\">⬅</button>\n        <div class=\"pd-header-title\" style=\"font-size:13px;\">🏆 Top 5 สินค้าแนะนำ Affiliate</div>\n      </div>\n      <div style=\"flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;\">\n        <div style=\"font-size:36px;\">⚠️</div>\n        <div style=\"font-size:14px;font-weight:700;color:#dc3545;\">เชื่อมต่อ Angel AI ไม่ได้</div>\n        <div style=\"font-size:11px;color:#888;line-height:1.6;max-width:240px;\">" + _0x2f9e50.message + "</div>\n        <button id=\"picks-retry\"\n          style=\"background:#ee4d2d;color:#fff;border:none;border-radius:8px;padding:10px 24px;font-size:13px;font-weight:700;cursor:pointer;margin-top:6px;\">\n          🔄 ลองใหม่\n        </button>\n      </div>\n    ";
    document.getElementById("picks-back-err").onclick = () => {
      _0x30804d.style.display = "none";
      if (_0x3a0503) {
        _0x3a0503.style.display = "flex";
      }
    };
    document.getElementById("picks-retry").onclick = () => renderAngelPicksView();
    return;
  }
  if (ANGEL_PICKS.length === 0) {
    _0x30804d.innerHTML = "\n      <div class=\"pd-header-nav\">\n        <button id=\"picks-back\" class=\"pd-back-icon\">⬅</button>\n        <div class=\"pd-header-title\">🏆 Top 5 สินค้าแนะนำ Affiliate</div>\n      </div>\n      <div style=\"flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#aaa;gap:12px;padding:30px;text-align:center;\">\n        <div style=\"font-size:40px;\">🧚‍♀️</div>\n        <div style=\"font-size:15px;font-weight:700;color:#555;\">ยังไม่มีข้อมูลสินค้า</div>\n        <div style=\"font-size:12px;line-height:1.6;\">กรุณาสแกนสินค้าก่อน<br>แล้วกลับมากด 🏆 TOP 5 อีกครั้ง</div>\n      </div>\n    ";
    document.getElementById("picks-back").onclick = () => {
      _0x30804d.style.display = "none";
      if (_0x3a0503) {
        _0x3a0503.style.display = "flex";
      }
    };
    return;
  }
  const _0x402e32 = _0x219789.length;
  const _0x24f880 = document.getElementById("keyword-input")?.value?.trim() || detectCategory();
  _0x30804d.innerHTML = "\n    <div class=\"pd-header-nav\" style=\"flex-shrink:0;\">\n      <button id=\"picks-back\" class=\"pd-back-icon\">⬅</button>\n      <div style=\"flex:1;min-width:0;\">\n        <div class=\"pd-header-title\" style=\"font-size:13px;display:flex;align-items:center;gap:6px;\">\n          🏆 Top 5 สินค้าแนะนำ\n          <span style=\"font-size:9px;background:#e3f2fd;color:#0d47a1;padding:2px 6px;border-radius:4px;font-weight:700;\">☁️ Supabase AI</span>\n        </div>\n        <div style=\"font-size:10px;color:#888;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">\n          จากหมวด \"<b style=\"color:#ee4d2d;\">" + _0x24f880 + "</b>\" · สแกนได้ <b>" + _0x402e32 + "</b> รายการ · เรียงตามรายได้/เดือน\n        </div>\n      </div>\n      <button id=\"picks-download\" style=\"background:#28a745;color:#fff;border:none;border-radius:6px;padding:0 10px;height:28px;font-size:11px;font-weight:700;cursor:pointer;margin-left:6px;flex-shrink:0;\">⬇ HTML</button>\n    </div>\n\n    <!-- Angel Score Legend -->\n    <div style=\"background:#fffde7;border-bottom:1px solid #ffe082;padding:7px 12px;font-size:12px;color:#7a5800;flex-shrink:0;line-height:1.7;\">\n      <b>📊 Angel % คืออะไร?</b>\n      คะแนน 0–100 = (จำนวน tag × 20) + bonus รายได้สูงกว่าค่าเฉลี่ย<br>\n      <span style=\"color:#a0760a;\">🚀ดาวรุ่ง · 💎เพชรในตม · 📦นำเข้า · 🤑กินยาว — ได้หลาย tag = คะแนนสูง</span>\n    </div>\n\n    <!-- Comm Legend -->\n    <div style=\"background:#f0fff4;border-bottom:1px solid #b7ebc8;padding:7px 12px;font-size:12px;color:#1a5c2e;flex-shrink:0;line-height:1.7;\">\n      <b>💰 คอม/ชิ้น</b> = ราคาสินค้า × 15% (อัตรา Shopee Affiliate มาตรฐาน) &nbsp;|&nbsp;\n      <b>คอมรวม*</b> = คอม/ชิ้น × ยอดขาย/เดือนทั้งตลาด\n      <span style=\"color:#888;\">(ถ้าทำได้ 100% ของตลาด)</span>\n    </div>\n\n    <!-- Card list — scrollable -->\n    <div id=\"picks-card-list\" style=\"flex:1;min-height:0;overflow-y:scroll;padding:10px;display:flex;flex-direction:column;gap:8px;padding-bottom:20px;scrollbar-width:thin;scrollbar-color:#ee4d2d #f0f0f0;\">\n      " + ANGEL_PICKS.slice(0, 5).map((_0x1ba390, _0x289fe3) => buildPickCard(_0x1ba390, _0x289fe3)).join("") + "\n\n      <!-- Pro upsell banner -->\n      <div style=\"background:white;border:1px solid #e8e8e8;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.05);flex-shrink:0;padding:14px;\">\n        <div style=\"font-size:13px;font-weight:800;color:#ee4d2d;margin-bottom:10px;\">🔒 Lite vs Pro — ต่างกันอย่างไร?</div>\n        <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;\">\n          <div style=\"background:#f8f9fa;border:1px solid #ddd;border-radius:8px;padding:10px;\">\n            <div style=\"font-size:11px;font-weight:700;color:#888;margin-bottom:6px;\">⚡ LITE (ตอนนี้)</div>\n            <div style=\"font-size:12px;color:#555;line-height:1.9;\">\n              คัด <b>5 รายการ</b><br>\n              จากสินค้า<b>ทั่วไป</b><br>\n              <span style=\"color:#e67e22;\">ไม่มี Extra Com</span><br>\n              1 กลุ่มราคา\n            </div>\n          </div>\n          <div style=\"background:#fff4f2;border:1px solid #fbd2cb;border-radius:8px;padding:10px;\">\n            <div style=\"font-size:11px;font-weight:700;color:#ee4d2d;margin-bottom:6px;\">🚀 PRO</div>\n            <div style=\"font-size:12px;color:#555;line-height:1.9;\">\n              คัด <b>15 รายการ</b><br>\n              จากสินค้า<b>มี Extra Com</b><br>\n              <span style=\"color:#28a745;font-weight:700;\">คอมสูงกว่าปกติ</span><br>\n              แบ่ง <b>3 กลุ่มราคา</b>\n            </div>\n          </div>\n        </div>\n        <div style=\"display:flex;gap:8px;\">\n          <button id=\"picks-group-upsell\" style=\"flex:1;background:white;color:#1877f2;border:2px solid #1877f2;border-radius:8px;padding:8px 0;font-size:12px;font-weight:700;cursor:pointer;\">👥 เข้ากลุ่มฟรี</button>\n          <button id=\"picks-pro-upsell\" style=\"flex:1;background:#ee4d2d;color:white;border:none;border-radius:8px;padding:8px 0;font-size:12px;font-weight:700;cursor:pointer;\">🚀 ดู Pro →</button>\n        </div>\n      </div>\n    </div>\n  ";
  document.getElementById("picks-back").onclick = () => {
    _0x30804d.style.display = "none";
    if (_0x3a0503) {
      _0x3a0503.style.display = "flex";
    }
  };
  document.getElementById("picks-download").onclick = () => downloadPicksHTML();
  document.getElementById("picks-group-upsell")?.addEventListener("click", () => chrome.tabs.create({
    url: "https://www.facebook.com/AffiliateAngelPro"
  }));
  document.getElementById("picks-pro-upsell")?.addEventListener("click", () => chrome.tabs.create({
    url: "https://m.me/AffiliateAngelPro"
  }));
  ANGEL_PICKS.forEach((_0x139940, _0x2e742a) => {
    const _0x378c25 = () => document.getElementById("affiliate-id-input")?.value?.trim() || "";
    const _0x5539b9 = () => "https://shopee.co.th/product/" + _0x139940.shop_id + "/" + _0x139940.item_id + (_0x378c25() ? "?utm_source=an_" + _0x378c25() : "");
    document.getElementById("pick-toggle-" + _0x2e742a).onclick = () => {
      const _0x4e8043 = document.getElementById("pick-detail-" + _0x2e742a);
      const _0x2486ab = document.getElementById("pick-arrow-" + _0x2e742a);
      const _0x980ced = _0x4e8043.style.display !== "none";
      _0x4e8043.style.display = _0x980ced ? "none" : "block";
      _0x2486ab.textContent = _0x980ced ? "▼" : "▲";
      if (!_0x980ced) {
        chrome.tabs.create({
          url: _0x5539b9()
        });
      }
    };
    document.getElementById("pick-copylink-" + _0x2e742a).onclick = _0x5e5227 => {
      navigator.clipboard.writeText(_0x5539b9()).then(() => {
        const _0x3d3388 = _0x5e5227.target;
        const _0x40b84f = _0x3d3388.innerText;
        _0x3d3388.innerText = "✅ ก๊อปแล้ว";
        setTimeout(() => _0x3d3388.innerText = _0x40b84f, 1500);
      });
    };
    document.getElementById("pick-copyscript-" + _0x2e742a).onclick = _0x1970b8 => {
      navigator.clipboard.writeText(buildScript(_0x139940, _0x5539b9())).then(() => {
        const _0x3f15f0 = _0x1970b8.target;
        _0x3f15f0.innerText = "✅ ก๊อปแล้ว";
        setTimeout(() => _0x3f15f0.innerText = "📝 ก๊อปสคริปต์", 1500);
      });
    };
    document.getElementById("pick-shopee-" + _0x2e742a).onclick = () => {
      chrome.tabs.create({
        url: "https://affiliate.shopee.co.th/offer/custom_link?url=" + encodeURIComponent(_0x5539b9())
      });
    };
  });
}
function buildPickCard(_0x34f075, _0x1bc1f2) {
  const _0xca328a = _0x34f075.revenue >= 1000000 ? "฿" + (_0x34f075.revenue / 1000000).toFixed(1) + "M" : "฿" + (_0x34f075.revenue / 1000).toFixed(0) + "K";
  const _0x32630e = _0x34f075.comm_month >= 1000000 ? "฿" + (_0x34f075.comm_month / 1000000).toFixed(1) + "M" : "฿" + (_0x34f075.comm_month / 1000).toFixed(0) + "K";
  const _0x1bc3dc = _0x34f075.tags.map(_0x29a02d => "<span style=\"background:#fff4f2;color:#ee4d2d;border:1px solid #fbd2cb;border-radius:3px;padding:1px 5px;font-size:11px;font-weight:700;white-space:nowrap;\">" + _0x29a02d + "</span>").join("");
  const _0x511707 = _0x34f075.verdict_color || (_0x34f075.verdict === "DO" ? "#28a745" : _0x34f075.verdict === "MAYBE" ? "#f57c00" : "#dc3545");
  const _0x176cfb = _0x34f075.proof || {};
  const _0x2f8474 = angelScoreExplain(_0x34f075.angel_score, _0x34f075);
  const _0x2cf089 = "฿" + _0x34f075.price + " × " + (_0x34f075.comm_rate * 100).toFixed(0) + "% = ฿" + _0x34f075.comm_per + "/ชิ้น";
  const _0x8fac16 = "฿" + _0x34f075.comm_per + " × " + _0x34f075.sales.toLocaleString() + " ชิ้น = " + _0x32630e + "/เดือน";
  const _0x48c67d = _0x34f075.rank === 1 ? "#f7b731" : _0x34f075.rank === 2 ? "#a5b1c2" : _0x34f075.rank === 3 ? "#cd7f32" : "#ee4d2d";
  return "\n    <div style=\"background:white;border:1px solid #e8e8e8;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.05);flex-shrink:0;\">\n\n      <!-- ═══ HEADER — always visible ═══ -->\n      <div id=\"pick-toggle-" + _0x1bc1f2 + "\"\n           style=\"padding:10px 12px;cursor:pointer;display:flex;flex-direction:row;align-items:flex-start;gap:10px;min-height:60px;box-sizing:border-box;\">\n\n        <!-- rank badge -->\n        <div style=\"background:" + _0x48c67d + ";color:#fff;border-radius:6px;min-width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;flex-shrink:0;margin-top:2px;\">" + _0x34f075.rank + "</div>\n\n        <!-- title + meta -->\n        <div style=\"flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;\">\n          <div style=\"font-size:13px;font-weight:600;color:#212529;line-height:1.4;word-break:break-word;\">" + _0x34f075.title + "</div>\n          <div style=\"display:flex;gap:5px;align-items:center;flex-wrap:wrap;\">\n            <span style=\"font-size:14px;font-weight:700;color:#ee4d2d;\">฿" + _0x34f075.price + "</span>\n            <span style=\"font-size:12px;color:#666;\">⭐" + _0x34f075.rating.toFixed(2) + " (" + _0x34f075.rating_count.toLocaleString() + ")</span>\n            <span style=\"font-size:12px;color:#28a745;font-weight:700;\">" + _0xca328a + "/เดือน</span>\n            " + _0x1bc3dc + "\n          </div>\n        </div>\n\n        <!-- verdict + arrow -->\n        <div style=\"display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;padding-top:2px;\">\n          <div style=\"font-size:12px;font-weight:700;color:" + _0x511707 + ";white-space:nowrap;\">" + _0x34f075.verdict_th + "</div>\n          <div id=\"pick-arrow-" + _0x1bc1f2 + "\" style=\"font-size:12px;color:#aaa;\">▼</div>\n        </div>\n      </div>\n\n      <!-- ═══ DETAIL — toggle ═══ -->\n      <div id=\"pick-detail-" + _0x1bc1f2 + "\" style=\"display:none;border-top:1px solid #f0f0f0;\">\n\n        <!-- Angel Score bar -->\n        <div style=\"background:#fffde7;padding:6px 12px;border-bottom:1px solid #ffe082;font-size:12px;color:#7a5800;line-height:1.6;\">\n          🏅 <b>Angel Score: " + _0x34f075.angel_score.toFixed(0) + "%</b>\n          <span style=\"color:#a0760a;margin-left:4px;\">" + _0x2f8474 + "</span>\n        </div>\n\n        <!-- Stats grid 4 cols -->\n        <div style=\"display:grid;grid-template-columns:1fr 1fr 1fr 1fr;border-bottom:1px solid #f0f0f0;\">\n          " + [["ราคา", "฿" + _0x34f075.price], ["ขาย/เดือน", _0x34f075.sales.toLocaleString() + " ชิ้น"], ["คอม/ชิ้น", "฿" + _0x34f075.comm_per], ["คอมรวม*", _0x32630e]].map(([_0x3f948a, _0x3d889f], _0x13cef6) => "\n            <div style=\"padding:8px 4px;text-align:center;" + (_0x13cef6 < 3 ? "border-right:1px solid #f0f0f0;" : "") + "\">\n              <div style=\"font-size:11px;color:#999;margin-bottom:2px;\">" + _0x3f948a + "</div>\n              <div style=\"font-size:14px;font-weight:700;color:#212529;\">" + _0x3d889f + "</div>\n            </div>\n          ").join("") + "\n        </div>\n\n        <!-- ที่มาคอม -->\n        <div style=\"background:#f0fff4;padding:7px 12px;border-bottom:1px solid #c3e6cb;font-size:12px;color:#1a5c2e;line-height:1.8;\">\n          💰 <b>ที่มาคอม:</b> " + _0x2cf089 + " &nbsp;·&nbsp; " + _0x8fac16 + "\n          <span style=\"color:#888;font-size:11px;\">(ถ้าได้ 100% ของตลาด)</span>\n        </div>\n\n        <!-- ที่มารายได้ -->\n        <div style=\"background:#f8f9fa;padding:7px 12px;border-bottom:1px solid #e8e8e8;font-size:12px;color:#555;line-height:1.8;\">\n          📊 <b>ที่มารายได้:</b>\n          ฿" + _0x34f075.price + " × " + _0x34f075.sales.toLocaleString() + " ชิ้น/เดือน = " + _0xca328a + " &nbsp;·&nbsp;\n          อันดับ <b>#" + (_0x176cfb.market_rank || "?") + "</b> / " + (_0x176cfb.total_scanned || "?") + " รายการ &nbsp;·&nbsp;\n          สูงกว่าค่าเฉลี่ย <b>" + (_0x176cfb.rev_vs_avg || "?") + "×</b> (ยอดขาย <b>" + (_0x176cfb.sales_vs_avg || "?") + "×</b>)\n        </div>\n\n        <!-- Section: ข้อดี / ความเสี่ยง / กลยุทธ์ / ไอเดีย -->\n        <div style=\"padding:10px 12px;display:flex;flex-direction:column;gap:8px;\">\n\n          <!-- ข้อดี -->\n          <div>\n            <div style=\"font-size:12px;font-weight:700;color:#28a745;margin-bottom:4px;\">✅ ข้อดี</div>\n            " + _0x34f075.pros.map(_0x1d69b1 => "<div style=\"font-size:13px;color:#333;padding:2px 0 2px 10px;border-left:2px solid #d4edda;margin-bottom:2px;\">• " + _0x1d69b1 + "</div>").join("") + "\n          </div>\n\n          <!-- ความเสี่ยง -->\n          " + (_0x34f075.risks.length ? "\n          <div>\n            <div style=\"font-size:12px;font-weight:700;color:#dc3545;margin-bottom:4px;\">⚠️ ความเสี่ยง</div>\n            " + _0x34f075.risks.map(_0x41e713 => "<div style=\"font-size:13px;color:#333;padding:2px 0 2px 10px;border-left:2px solid #f8d7da;margin-bottom:2px;\">• " + _0x41e713 + "</div>").join("") + "\n          </div>" : "") + "\n\n          <!-- กลยุทธ์ -->\n          <div style=\"background:#fff8f7;border:1px solid #fbd2cb;border-radius:6px;padding:8px;\">\n            <div style=\"font-size:12px;font-weight:700;color:#ee4d2d;margin-bottom:3px;\">🎯 กลยุทธ์</div>\n            <div style=\"font-size:13px;color:#555;line-height:1.5;\">" + _0x34f075.strategy + "</div>\n          </div>\n\n          <!-- ไอเดีย content — PRO only; hidden for LITE -->\n          " + (_0x34f075.content_ideas && _0x34f075.content_ideas.length ? "\n          <div>\n            <div style=\"font-size:12px;font-weight:700;color:#6c757d;margin-bottom:4px;\">💡 ไอเดีย content</div>\n            " + _0x34f075.content_ideas.map(_0x3aea64 => "<div style=\"font-size:13px;color:#555;padding:2px 0 2px 10px;border-left:2px solid #e2e3e5;margin-bottom:2px;\">• " + _0x3aea64 + "</div>").join("") + "\n          </div>" : "") + "\n\n          <!-- ⚠️ DISCLAIMER -->\n          <div style=\"background:#fffbf0;border:1px solid #ffe58f;border-radius:8px;padding:10px 12px;margin-top:4px;\">\n            <div style=\"font-size:12px;font-weight:700;color:#d48806;margin-bottom:6px;\">⚠️ ก่อนสร้างลิงก์ — เช็คสิ่งนี้ก่อน</div>\n            <div style=\"font-size:11px;color:#7a5800;line-height:1.5;margin-bottom:6px;\">\n              ข้อมูลนี้มาจาก <b>Shopee เท่านั้น</b> — ยังไม่รวม เทศกาล / กระแส TikTok / Search Trend / Affiliate คู่แข่ง\n            </div>\n            <div style=\"display:flex;flex-direction:column;gap:4px;\">\n              <div style=\"font-size:11px;color:#555;\"><span style=\"color:#d48806;font-weight:700;\">☐</span> <b> Sales Velocity</b> — ยอดขายกำลังขึ้นหรือลง? เช็ค Google Trends ด้วย</div>\n              <div style=\"font-size:11px;color:#555;\"><span style=\"color:#d48806;font-weight:700;\">☐</span> <b> Review Velocity</b> — รีวิวเยอะเร็วผิดปกติไหม? อาจ saturate แล้ว</div>\n              <div style=\"font-size:11px;color:#555;\"><span style=\"color:#d48806;font-weight:700;\">☐</span> <b> Seasonal หรือ Evergreen?</b> — ของนี้ขายได้ตลอดปีหรือแค่ช่วงนี้?</div>\n              <div style=\"font-size:11px;color:#555;\"><span style=\"color:#d48806;font-weight:700;\">☐</span> <b> TikTok/IG</b> — มี creator ทำไปแล้วกี่คน? แข่งได้ไหม?</div>\n              <div style=\"font-size:11px;color:#555;\"><span style=\"color:#d48806;font-weight:700;\">☐</span> <b> Flash Sale</b> — ของนี้ติด sale บ่อยไหม? กระทบ commission โดยตรง</div>\n            </div>\n          </div>\n\n          <!-- Action buttons -->\n          <div style=\"display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:8px;\">\n            <button id=\"pick-copylink-" + _0x1bc1f2 + "\"   style=\"background:white;border:1px solid #ee4d2d;color:#ee4d2d;border-radius:6px;padding:7px 0;font-size:12px;font-weight:700;cursor:pointer;\">🔗 ก๊อปลิงก์</button>\n            <button id=\"pick-copyscript-" + _0x1bc1f2 + "\" style=\"background:white;border:1px solid #6c757d;color:#6c757d;border-radius:6px;padding:7px 0;font-size:12px;font-weight:700;cursor:pointer;\">📝 ก๊อปสคริปต์</button>\n            <button id=\"pick-shopee-" + _0x1bc1f2 + "\"     style=\"background:#ee4d2d;border:none;color:white;border-radius:6px;padding:7px 0;font-size:12px;font-weight:700;cursor:pointer;\">🛒 สร้างลิงก์</button>\n          </div>\n          <div style=\"font-size:11px;color:#bbb;text-align:center;margin-top:2px;\">*คอมรวมคือคอมตลาดทั้งหมด ถ้าทำ affiliate ได้ครบ 100%</div>\n        </div>\n      </div>\n    </div>\n  ";
}
function buildScript(_0x39addd, _0x34f2a5) {
  const _0x4cd17b = _0x39addd.rank === 1 ? "🏆" : _0x39addd.rank === 2 ? "🥈" : _0x39addd.rank === 3 ? "🥉" : "✨";
  const _0x40015a = _0x39addd.tags.length ? _0x39addd.tags.join(" | ") + "\n" : "";
  return _0x4cd17b + " " + _0x39addd.title + "\n\n" + _0x40015a + "💰 ราคา ฿" + _0x39addd.price + " เท่านั้น!\n⭐ ดาว " + _0x39addd.rating.toFixed(2) + " (" + _0x39addd.rating_count.toLocaleString() + " รีวิว)\n📦 ยอดขาย " + _0x39addd.sales.toLocaleString() + " ชิ้น/เดือน\n\n🎯 " + _0x39addd.strategy + "\n\n🔗 " + _0x34f2a5 + "\n\n#Shopee #ShopeeAffiliate";
}
function downloadPicksHTML() {
  if (ANGEL_PICKS.length === 0) {
    alert("ไม่มีข้อมูล Top 10 — กรุณาสแกนสินค้าก่อน");
    return;
  }
  const _0x393a62 = document.getElementById("affiliate-id-input")?.value?.trim() || "";
  const _0x5f525c = (window.products || []).length;
  const _0x520746 = document.getElementById("keyword-input")?.value?.trim() || detectCategory();
  const _0x2a76a0 = ANGEL_PICKS.map(_0x35e156 => {
    const _0x4d3045 = "https://shopee.co.th/product/" + _0x35e156.shop_id + "/" + _0x35e156.item_id + (_0x393a62 ? "?utm_source=an_" + _0x393a62 : "");
    const _0x19c1a2 = _0x35e156.revenue >= 1000000 ? "฿" + (_0x35e156.revenue / 1000000).toFixed(1) + "M" : "฿" + (_0x35e156.revenue / 1000).toFixed(0) + "K";
    const _0x59eeaf = _0x35e156.comm_month >= 1000000 ? "฿" + (_0x35e156.comm_month / 1000000).toFixed(1) + "M" : "฿" + (_0x35e156.comm_month / 1000).toFixed(0) + "K";
    const _0x2171dd = _0x35e156.tags.map(_0x475a20 => "<span class=\"tag\">" + _0x475a20 + "</span>").join("");
    const _0x3db554 = _0x35e156.pros.map(_0x3973a1 => "<li>" + _0x3973a1 + "</li>").join("");
    const _0x1ec617 = _0x35e156.risks.map(_0x2a7315 => "<li>" + _0x2a7315 + "</li>").join("");
    const _0x51e74b = (_0x35e156.content_ideas || []).map(_0x4b71af => "<li>" + _0x4b71af + "</li>").join("");
    const _0x315988 = _0x35e156.verdict_color || (_0x35e156.verdict === "DO" ? "#28a745" : _0x35e156.verdict === "MAYBE" ? "#f57c00" : "#dc3545");
    const _0x36b0fc = buildScript(_0x35e156, _0x4d3045).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const _0x3aa4a8 = _0x35e156.proof || {};
    const _0x1666d9 = "฿" + _0x35e156.price + " × " + (_0x35e156.comm_rate * 100).toFixed(0) + "% = ฿" + _0x35e156.comm_per + "/ชิ้น";
    const _0x5cceaa = "฿" + _0x35e156.comm_per + " × " + _0x35e156.sales.toLocaleString() + " ชิ้น = " + _0x59eeaf + "/เดือน";
    const _0x5a6174 = angelScoreExplain(_0x35e156.angel_score, _0x35e156);
    return "\n      <div class=\"card\">\n        <div class=\"card-header\">\n          <div class=\"rank\">" + _0x35e156.rank + "</div>\n          <div class=\"card-info\">\n            <h2>" + _0x35e156.title + "</h2>\n            <div class=\"meta\">\n              <span>฿" + _0x35e156.price + "</span>\n              <span>⭐ " + _0x35e156.rating.toFixed(2) + " (" + _0x35e156.rating_count.toLocaleString() + " รีวิว)</span>\n              <span style=\"color:#28a745;font-weight:700;\">" + _0x19c1a2 + "/เดือน</span>\n              " + _0x2171dd + "\n            </div>\n          </div>\n          <div class=\"verdict\" style=\"color:" + _0x315988 + ";\">" + _0x35e156.verdict_th + "</div>\n        </div>\n        <div class=\"score-bar\">🏅 Angel Score <b>" + _0x35e156.angel_score.toFixed(0) + "%</b> = " + _0x5a6174 + "</div>\n        <div class=\"stats-grid\">\n          <div class=\"stat\"><div class=\"stat-label\">ราคา</div><div class=\"stat-val\">฿" + _0x35e156.price + "</div></div>\n          <div class=\"stat\"><div class=\"stat-label\">ขาย/เดือน</div><div class=\"stat-val\">" + _0x35e156.sales.toLocaleString() + "</div></div>\n          <div class=\"stat\"><div class=\"stat-label\">คอม/ชิ้น</div><div class=\"stat-val\" style=\"color:#ee4d2d;\">฿" + _0x35e156.comm_per + "</div></div>\n          <div class=\"stat\"><div class=\"stat-label\">คอมรวม*</div><div class=\"stat-val\">" + _0x59eeaf + "</div></div>\n        </div>\n        <div class=\"comm-bar\">\n          💰 <b>ที่มาคอม:</b> " + _0x1666d9 + " &nbsp;·&nbsp; " + _0x5cceaa + "<br>\n          📊 <b>ที่มารายได้:</b> ฿" + _0x35e156.price + " × " + _0x35e156.sales.toLocaleString() + " = " + _0x19c1a2 + " &nbsp;·&nbsp;\n          อันดับ <b>#" + (_0x3aa4a8.market_rank || "?") + "</b>/" + (_0x3aa4a8.total_scanned || "?") + " รายการ &nbsp;·&nbsp;\n          สูงกว่าเฉลี่ย <b>" + (_0x3aa4a8.rev_vs_avg || "?") + "×</b>\n        </div>\n        <div class=\"section-grid\">\n          <div>\n            <h3 class=\"sec-title green\">✅ ข้อดี</h3>\n            <ul>" + _0x3db554 + "</ul>\n          </div>\n          <div>\n            <h3 class=\"sec-title red\">⚠️ ความเสี่ยง</h3>\n            <ul>" + (_0x1ec617.length ? _0x1ec617 : "<li>ไม่มีความเสี่ยงชัดเจน</li>") + "</ul>\n          </div>\n        </div>\n        <div class=\"strategy-box\">\n          <div class=\"strategy-label\">🎯 กลยุทธ์</div>\n          <div>" + _0x35e156.strategy + "</div>\n        </div>\n        <div class=\"ideas-box\">\n          <h3 class=\"sec-title gray\">💡 ไอเดีย Content</h3>\n          <ul>" + _0x51e74b + "</ul>\n        </div>\n        <div class=\"script-box\">\n          <div class=\"script-label\">📝 สคริปต์ caption พร้อมใช้</div>\n          <pre>" + _0x36b0fc + "</pre>\n        </div>\n        <div class=\"btn-group\">\n          <a class=\"btn btn-outline\" href=\"" + _0x4d3045 + "\" target=\"_blank\">🔗 ดูสินค้า</a>\n          <a class=\"btn btn-primary\" href=\"https://affiliate.shopee.co.th/offer/custom_link?url=" + encodeURIComponent("https://shopee.co.th/p-i." + _0x35e156.shop_id + "." + _0x35e156.item_id) + "\" target=\"_blank\">🛒 สร้างลิงก์ Affiliate</a>\n        </div>\n      </div>";
  }).join("");
  const _0x2a8650 = "<!DOCTYPE html>\n<html lang=\"th\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>Angel Picks — Top 5 Affiliate Shopee</title>\n<style>\n  @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap');\n  * { box-sizing: border-box; margin: 0; padding: 0; }\n  body { font-family: 'Sarabun', sans-serif; background: #f5f5f5; color: #333; padding: 20px; max-width: 800px; margin: auto; }\n  h1 { font-size: 20px; font-weight: 700; color: #ee4d2d; margin-bottom: 2px; }\n  .subtitle { font-size: 12px; color: #888; margin-bottom: 8px; }\n  .legend { background:#fffde7; border:1px solid #ffe082; border-radius:8px; padding:10px 14px; margin-bottom:14px; font-size:11px; color:#7a5800; line-height:1.8; }\n  .card { background: white; border-radius: 12px; padding: 18px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.07); }\n  .card-header { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 10px; }\n  .rank { background: #ee4d2d; color: white; border-radius: 8px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 900; flex-shrink: 0; }\n  .card-info { flex: 1; }\n  h2 { font-size: 13px; font-weight: 700; line-height: 1.4; margin-bottom: 6px; }\n  .meta { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 12px; color: #666; }\n  .tag { background: #fff4f2; color: #ee4d2d; border: 1px solid #fbd2cb; border-radius: 3px; padding: 1px 6px; font-size: 10px; font-weight: 700; }\n  .verdict { font-size: 13px; font-weight: 700; flex-shrink: 0; }\n  .score-bar { background:#fffde7; border-radius:6px; padding:6px 10px; margin-bottom:8px; font-size:11px; color:#7a5800; }\n  .comm-bar  { background:#f0fff4; border:1px solid #c3e6cb; border-radius:6px; padding:8px 10px; margin-bottom:12px; font-size:11px; color:#1a5c2e; line-height:1.8; }\n  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }\n  .stat { background: #f8f9fa; border-radius: 6px; padding: 8px; text-align: center; }\n  .stat-label { font-size: 10px; color: #999; }\n  .stat-val { font-size: 14px; font-weight: 700; margin-top: 2px; }\n  .section-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }\n  .sec-title { font-size: 11px; font-weight: 700; margin-bottom: 6px; }\n  .sec-title.green { color: #28a745; }\n  .sec-title.red   { color: #dc3545; }\n  .sec-title.gray  { color: #6c757d; }\n  ul { list-style: none; padding: 0; }\n  ul li { font-size: 12px; color: #444; padding: 2px 0 2px 10px; border-left: 2px solid #e9ecef; margin-bottom: 2px; }\n  .strategy-box { background: #fff8f7; border: 1px solid #fbd2cb; border-radius: 8px; padding: 10px; margin-bottom: 12px; }\n  .strategy-label { font-size: 11px; font-weight: 700; color: #ee4d2d; margin-bottom: 4px; }\n  .strategy-box > div { font-size: 12px; color: #555; line-height: 1.6; }\n  .ideas-box { margin-bottom: 12px; }\n  .script-box { background: #f8f9fa; border-radius: 8px; padding: 12px; margin-bottom: 14px; }\n  .script-label { font-size: 11px; font-weight: 700; color: #6c757d; margin-bottom: 6px; }\n  pre { font-family: 'Sarabun', sans-serif; font-size: 11px; line-height: 1.6; white-space: pre-wrap; color: #333; }\n  .btn-group { display: flex; gap: 8px; }\n  .btn { padding: 8px 14px; border-radius: 6px; font-size: 12px; font-weight: 700; text-decoration: none; text-align: center; display: inline-block; }\n  .btn-outline { background: white; border: 1px solid #ee4d2d; color: #ee4d2d; }\n  .btn-primary { background: #ee4d2d; color: white; border: none; flex: 1; }\n  .disclaimer-box { background:#fffbf0; border:1px solid #ffe58f; border-radius:10px; padding:14px 18px; margin-bottom:20px; }\n  .disclaimer-box h3 { font-size:13px; color:#d48806; margin-bottom:6px; }\n  .disclaimer-box p { font-size:12px; color:#7a5800; line-height:1.6; margin-bottom:10px; }\n  .checklist { display:flex; flex-direction:column; gap:5px; }\n  .checklist-item { font-size:12px; color:#555; padding-left:4px; }\n  .checklist-item b { color:#333; }\n  @media (max-width: 600px) {\n    .stats-grid { grid-template-columns: repeat(2, 1fr); }\n    .section-grid { grid-template-columns: 1fr; }\n    .btn-group { flex-direction: column; }\n  }\n</style>\n</head>\n<body>\n  <h1>🏆 Angel Picks — Top 5 Affiliate</h1>\n  <div class=\"subtitle\">\n    หมวด \"<b>" + _0x520746 + "</b>\" · วิเคราะห์จาก <b>" + _0x5f525c + "</b> รายการ ·\n    เรียงตามรายได้/เดือน · " + new Date().toLocaleDateString("th-TH") + "\n  </div>\n  <div class=\"legend\">\n    <b>📊 Angel % คืออะไร?</b> คะแนน 0–100 = (จำนวน tag Angel × 20) + bonus รายได้สูงกว่าค่าเฉลี่ย<br>\n    🚀 ดาวรุ่ง (ขายพุ่งเร็ว) · 💎 เพชรในตม (ขายดีแต่ยังไม่ดัง) · 📦 นำเข้า (รายได้สูง ไม่มีสต็อกใน TH) · 🤑 กินยาว (อายุ 1ปี+ ขายดีมาก)<br>\n    <b>💰 คอม/ชิ้น</b> = ราคา × 15% (อัตรา Shopee Affiliate มาตรฐาน) &nbsp;·&nbsp; <b>คอมรวม*</b> = ถ้าได้ 100% ของตลาด\n  </div>\n\n  <!-- DISCLAIMER -->\n  <div class=\"disclaimer-box\">\n    <h3>⚠️ ข้อจำกัดของข้อมูล — อ่านก่อนลงมือทำ</h3>\n    <p>\n      ข้อมูลทั้งหมดในรายงานนี้ <b>มาจาก Shopee เท่านั้น</b> — ไม่รวม เทศกาล / กระแส TikTok / Search Keyword Trend / จำนวน Affiliate คู่แข่ง\n      ใช้เป็น <b>ข้อมูลประกอบการตัดสินใจ</b> ไม่ใช่การรับประกันรายได้\n    </p>\n    <div class=\"checklist\">\n      <div class=\"checklist-item\">☐ <b>Sales Velocity</b> — ยอดขายกำลังขึ้นหรือลง? ข้อมูล Shopee บอกแค่ยอดรวม ไม่บอกทิศทาง → เช็ค Google Trends เพิ่ม</div>\n      <div class=\"checklist-item\">☐ <b>Review Velocity</b> — รีวิวเยอะเร็วผิดปกติไหม? ของที่ใหม่แต่มีรีวิวเป็นพันอาจใกล้ Saturation แล้ว</div>\n      <div class=\"checklist-item\">☐ <b>Seasonal หรือ Evergreen?</b> — ของนี้ขายได้ตลอดปีหรือแค่ช่วงนี้? Content ที่ทำอาจตายใน 2-3 เดือน</div>\n      <div class=\"checklist-item\">☐ <b>TikTok / IG</b> — ค้นชื่อสินค้านี้ มี creator ทำไปแล้วกี่คน? ยังมีมุมที่ยังไม่มีคนทำอยู่ไหม?</div>\n      <div class=\"checklist-item\">☐ <b>Flash Sale</b> — ของนี้ติด Flash Sale บ่อยไหม? ถ้าบ่อย ราคาจริงที่คนซื้อต่ำกว่านี้ กระทบ commission โดยตรง</div>\n    </div>\n  </div>\n\n  " + _0x2a76a0 + "\n</body>\n</html>";
  const _0x47af6f = new Blob([_0x2a8650], {
    type: "text/html;charset=utf-8"
  });
  const _0x320606 = document.createElement("a");
  _0x320606.href = URL.createObjectURL(_0x47af6f);
  _0x320606.download = "Angel_Picks_" + new Date().toISOString().slice(0, 10) + ".html";
  _0x320606.click();
}