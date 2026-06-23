// Vercel Serverless Function: /api/save-lead
// Принимает заявку с сайта и пересылает её в Google Apps Script / Google Sheets CRM.

const DEFAULT_GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyVH3C600PvZHiUTAMEX_c-2Fw1cgWx-UJ4uJZjmbLSDCBpQfY-Z_tYZ5aE1WQzDP0N/exec';

function cleanPhone(value) {
  return String(value || '').replace(/[^\d]/g, '');
}

function normalizeBody(body) {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch (error) {
      return Object.fromEntries(new URLSearchParams(body));
    }
  }
  return body;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL || DEFAULT_GOOGLE_SCRIPT_URL;

  if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.includes('ВСТАВЬТЕ')) {
    return res.status(500).json({ ok: false, error: 'Google Apps Script URL is not configured' });
  }

  const body = normalizeBody(req.body);
  const lead = {
    createdAt: body.createdAt || new Date().toISOString(),
    name: String(body.name || '').trim(),
    phone: cleanPhone(body.phone),
    objectType: String(body.objectType || '').trim(),
    area: String(body.area || '').trim(),
    repairType: String(body.repairType || '').trim(),
    designProject: String(body.designProject || '').trim(),
    startTime: String(body.startTime || '').trim(),
    comment: String(body.comment || '').trim(),
    question: String(body.question || '').trim(),
    source: String(body.source || 'site').trim(),
    page: String(body.page || '').trim(),
    userAgent: String(body.userAgent || '').trim()
  };

  if (!lead.phone || lead.phone.length < 10) {
    return res.status(400).json({ ok: false, error: 'Phone is required' });
  }

  const form = new URLSearchParams();
  Object.entries(lead).forEach(([key, value]) => form.append(key, value || ''));

  try {
    const appsScriptResponse = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: form.toString(),
      redirect: 'follow'
    });

    const text = await appsScriptResponse.text();

    if (!appsScriptResponse.ok) {
      return res.status(502).json({ ok: false, error: 'Apps Script error', details: text });
    }

    return res.status(200).json({ ok: true, crm: text });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || 'Unknown CRM error' });
  }
}
