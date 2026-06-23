// ═══════════════════════════════════════════════
// Google Apps Script — CRM для Remont Demo
// Вставить в: script.google.com → новый проект
// Привязать к Google Sheets или открыть из таблицы: Extensions → Apps Script
// Деплой: Deploy → New deployment → Web app
// Execute as: Me. Who has access: Anyone.
// ═══════════════════════════════════════════════

var CRM_SHEET_NAME = 'Leads';
var CRM_HEADERS = [
  'Дата и время',
  'Имя',
  'Телефон',
  'Тип объекта',
  'Площадь',
  'Вид ремонта',
  'Дизайн-проект',
  'Сроки начала',
  'Комментарий',
  'Вопрос из чата',
  'Источник',
  'Страница',
  'Статус',
  'Заметка менеджера'
];

function doPost(e) {
  try {
    var data = parseRequestData_(e);
    var sheet = getOrCreateSheet_();
    prepareSheet_(sheet);

    var phone = cleanPhone_(data.phone);
    if (!phone) {
      return jsonResponse_({ ok: false, error: 'phone is required' }, 400);
    }

    sheet.appendRow([
      new Date(),
      safeText_(data.name),
      ' ' + phone,
      safeText_(data.objectType),
      safeText_(data.area),
      safeText_(data.repairType),
      safeText_(data.designProject),
      safeText_(data.startTime),
      safeText_(data.comment),
      safeText_(data.question),
      safeText_(data.source || 'site'),
      safeText_(data.page),
      'Новая заявка',
      ''
    ]);

    return jsonResponse_({ ok: true, message: 'lead saved' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) }, 500);
  }
}

function doGet() {
  return jsonResponse_({ ok: true, message: 'CRM script is working' });
}

function parseRequestData_(e) {
  if (!e) return {};

  if (e.postData && e.postData.contents) {
    var raw = e.postData.contents;
    var type = e.postData.type || '';

    if (type.indexOf('application/json') !== -1) {
      try {
        return JSON.parse(raw);
      } catch (err) {
        return {};
      }
    }
  }

  return e.parameter || {};
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CRM_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CRM_SHEET_NAME);
  return sheet;
}

function prepareSheet_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CRM_HEADERS.length).setValues([CRM_HEADERS]);
    sheet.getRange(1, 1, 1, CRM_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  sheet.getRange('C:C').setNumberFormat('@');
  sheet.autoResizeColumns(1, CRM_HEADERS.length);
}

function cleanPhone_(value) {
  return String(value || '').replace(/[^\d]/g, '').trim();
}

function safeText_(value) {
  return String(value || '').trim();
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
