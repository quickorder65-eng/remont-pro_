/* ═══════════════════════════════════════════
   api.js — CRM integration for Google Sheets + Vercel API
   Здесь хранится отправка заявок из квиза, формы и чат-бота.
   ═══════════════════════════════════════════ */

(function () {
  'use strict';

  const CRM_CONFIG = {
    // На Vercel запрос сначала идет сюда: /api/save-lead
    apiEndpoint: '/api/save-lead',

    // Прямой запасной вариант, если открываете сайт без Vercel API.
    googleScriptUrl: 'https://script.google.com/macros/s/AKfycbyVH3C600PvZHiUTAMEX_c-2Fw1cgWx-UJ4uJZjmbLSDCBpQfY-Z_tYZ5aE1WQzDP0N/exec'
  };

  function cleanPhone(value) {
    return String(value || '').replace(/[^\d]/g, '');
  }

  function normalizeLead(payload) {
    const lead = payload || {};
    return {
      createdAt: lead.createdAt || new Date().toISOString(),
      name: String(lead.name || '').trim(),
      phone: cleanPhone(lead.phone),
      objectType: String(lead.objectType || '').trim(),
      area: String(lead.area || '').trim(),
      repairType: String(lead.repairType || '').trim(),
      designProject: String(lead.designProject || '').trim(),
      startTime: String(lead.startTime || '').trim(),
      comment: String(lead.comment || '').trim(),
      question: String(lead.question || '').trim(),
      source: String(lead.source || 'site').trim(),
      page: window.location.href,
      userAgent: navigator.userAgent
    };
  }

  function toFormData(lead) {
    const fd = new FormData();
    Object.keys(lead).forEach((key) => fd.append(key, lead[key] || ''));
    return fd;
  }

  async function postToVercelApi(lead) {
    const response = await fetch(CRM_CONFIG.apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead)
    });

    if (!response.ok) {
      throw new Error('Vercel API returned ' + response.status);
    }

    return response;
  }

  async function postDirectToAppsScript(lead) {
    // no-cors нужен, чтобы браузер не блокировал запрос к Apps Script.
    // Ответ будет opaque, но сама запись в Google Sheets проходит.
    return fetch(CRM_CONFIG.googleScriptUrl, {
      method: 'POST',
      mode: 'no-cors',
      body: toFormData(lead)
    });
  }

  window.sendLead = async function sendLead(payload, onDone, onError) {
    const lead = normalizeLead(payload);

    if (!lead.phone) {
      const err = new Error('phone is required');
      if (typeof onError === 'function') onError(err);
      throw err;
    }

    try {
      // 1) Основной способ для Vercel: /api/save-lead → Apps Script → Google Sheets.
      await postToVercelApi(lead);
      if (typeof onDone === 'function') onDone({ ok: true, via: 'vercel-api' });
      return { ok: true, via: 'vercel-api' };
    } catch (apiError) {
      try {
        // 2) Запасной способ: напрямую в Apps Script.
        await postDirectToAppsScript(lead);
        if (typeof onDone === 'function') onDone({ ok: true, via: 'apps-script-direct' });
        return { ok: true, via: 'apps-script-direct' };
      } catch (directError) {
        if (typeof onError === 'function') onError(directError);
        throw directError;
      }
    }
  };

  window.CRM_CONFIG = CRM_CONFIG;
  window.cleanLeadPhone = cleanPhone;
})();
