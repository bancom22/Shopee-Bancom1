(() => {
    if (!window.location.hostname.includes("shopee.")) {
      return;
    }
    const postCapturedResponse = (_0x4b8274, _0xd50427, _0x4d45ad) => {
      try {
        window.postMessage({
          type: _0x4b8274,
          url: _0xd50427,
          responseBody: _0x4d45ad
        }, "*");
      } catch (_0x47dde4) {}
    };
    const getCaptureEventType = _0x1d6610 => {
      try {
        if (_0x1d6610.includes("get_ratings")) {
          return "EX_SHOPEE_RATINGS";
        }
        if (_0x1d6610.includes("pdp/get_pc") || _0x1d6610.includes("item/get?")) {
          return "EX_SHOPEE_PDP_INFO";
        }
        if (_0x1d6610.includes("search_items")) {
          return "EX_SHOPEE_SEARCH_ITEMS";
        }
        if (_0x1d6610.includes("shop/rcmd_items")) {
          return "EX_SHOPEE_SHOP_ITEMS";
        }
        if (_0x1d6610.includes("offer/get_offer_list") || _0x1d6610.includes("offer/item_list") || _0x1d6610.includes("offer/get_items") || _0x1d6610.includes("offer/product/list")) {
          try {
            const _0x2e06bb = _0x1d6610.replace(/[?&]page_offset=\d*/g, "").replace(/[?&]offset=\d*/g, "").replace(/\?&/, "?").replace(/&&/g, "&").replace(/[?&]$/, "");
            window.__lastOfferUrl = _0x2e06bb;
          } catch (_0xd5fd66) {}
          return "EX_AFFILIATE_OFFER_ITEMS";
        }
      } catch (_0x21c6fe) {}
      return null;
    };
    try {
      const xhrPrototype = window.XMLHttpRequest.prototype;
      const originalXhrOpen = xhrPrototype.open;
      const originalXhrSend = xhrPrototype.send;
      xhrPrototype.open = function (_0x45e040, _0x118a55) {
        this._url = _0x118a55;
        return originalXhrOpen.apply(this, arguments);
      };
      xhrPrototype.send = function () {
        this.addEventListener("load", function () {
          try {
            const requestUrl = String(this.responseURL || this._url || "");
            const eventType = getCaptureEventType(requestUrl);
            if (eventType) {
              postCapturedResponse(eventType, requestUrl, this.responseText);
            }
          } catch (_0xf26b48) {}
        });
        return originalXhrSend.apply(this, arguments);
      };
    } catch (_0x3c0785) {}
    try {
      const nativeFetch = window.fetch;
      window.fetch = async function (...fetchArgs) {
        const fetchResponse = await nativeFetch.apply(this, fetchArgs);
        try {
          const requestUrl = String(fetchArgs[0] || "");
          const eventType = getCaptureEventType(requestUrl);
          if (eventType) {
            const clonedResponse = fetchResponse.clone();
            clonedResponse.text().then(responseText => postCapturedResponse(eventType, requestUrl, responseText)).catch(() => {});
          }
        } catch (_0xc04c47) {}
        return fetchResponse;
      };
    } catch (_0x56be40) {}
  })();