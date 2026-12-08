/**
 * SRF Inbox Reader (Google Apps Script, bound to a Google Sheet)
 * Every 5 minutes: finds new emails with SRF photos, saves each photo to Drive,
 * asks the AI to read it, and adds a row to this Sheet. The website reads the rows.
 *
 * Script Properties to set (Project Settings > Script properties):
 *   ANTHROPIC_KEY  your AI API key
 *   SHEET_KEY      any secret word, the same one you put in Vercel as SHEET_KEY
 */
const SEARCH = 'has:attachment subject:SRF -label:SRF-Done newer_than:14d'; // for testing: only emails with "SRF" in the subject
const MODEL = 'claude-sonnet-5-5';
const PROMPT = `You read a photo of a Cebuana Lhuillier (CLH) Service Request Form sent to Crown Jewel Enterprise, a security system supplier. Layouts vary by branch. Read it and plan the Delivery Receipt.
Standard item names (use these exact names when one fits): 8 Channel DVR; 6TB HDD; 4TB HDD; Dome Camera; Dome w/ Audio; Vandal Proof Cam; Centralized Power Supply (CPS); Discreet Camera; Metal Enclosure; Motion Sensor; Arming Button; Door Sensor; 12V Lead Acid Battery; Panic Button; Signal Booster; SIM Slot; Antenna; Siren; Main Board; GSM Modem; LCD Screen; Power Board.
How the office writes DRs, from past jobs:
- Problem "CCTV counter (with built-in audio); lobby camera video loss" -> problem line "CCTV replacement"; items: 1 Dome w/ Audio (counter), 1 Dome Camera (lobby)
- Problem "alarm no power when unplug, CCTV camera vandal black and white, battery not available" -> problem line "Alarm no power"; items: 1 Vandal Proof Cam, 1 12V Lead Acid Battery
- Problem "Alarm not reporting, defective arming button" -> problem line "Alarm not reporting"; items: 1 Arming Button
Reply with only JSON: {"branch":"CLH ...","code":"","address":"","contact":"","phone":"","date":"YYYY-MM-DD","problem":"reported problem as written","probLine":"short problem line","items":[{"qty":1,"unit":"pc","article":""}]}. Use "" for anything not visible. Only suggest items the problem supports.`;

/** Run once by hand: makes the header row, the label, the Drive folder and the 5-minute timer. */
function setup() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(['Received', 'From', 'Subject', 'Photo', 'Status', 'Data']);
  if (!GmailApp.getUserLabelByName('SRF-Done')) GmailApp.createLabel('SRF-Done');
  folder_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('processInbox').timeBased().everyMinutes(5).create();
  processInbox();
}

function processInbox() {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('ANTHROPIC_KEY');
  if (!key) throw new Error('Set ANTHROPIC_KEY in Script properties');
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const label = GmailApp.getUserLabelByName('SRF-Done') || GmailApp.createLabel('SRF-Done');
  const folder = folder_();
  GmailApp.search(SEARCH, 0, 10).forEach(thread => {
    thread.getMessages().forEach(m => {
      m.getAttachments().forEach(a => {
        const type = a.getContentType();
        if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) return;
        const file = folder.createFile(a.copyBlob()).setName(m.getDate().toISOString().slice(0, 10) + ' ' + a.getName());
        let status = 'OK', data = '';
        if (a.getSize() > 5 * 1024 * 1024) status = 'Photo over 5 MB, please resend smaller';
        else {
          try { data = JSON.stringify(read_(a.copyBlob(), type, key)); }
          catch (e) { status = 'Reading failed: ' + String(e.message || e).slice(0, 120); }
        }
        sh.appendRow([m.getDate(), m.getFrom(), m.getSubject(), file.getUrl(), status, data]);
      });
    });
    thread.addLabel(label);
  });
}

function read_(blob, type, key) {
  const body = { model: MODEL, max_tokens: 1500, messages: [{ role: 'user', content: [
    { type: 'image', source: { type: 'base64', media_type: type, data: Utilities.base64Encode(blob.getBytes()) } },
    { type: 'text', text: PROMPT } ] }] };
  const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, payload: JSON.stringify(body) });
  const j = JSON.parse(r.getContentText());
  if (r.getResponseCode() !== 200) throw new Error((j.error && j.error.message) || 'AI error ' + r.getResponseCode());
  const text = (j.content || []).map(c => c.text || '').join('');
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}

function folder_() {
  const it = DriveApp.getFoldersByName('SRF Photos');
  return it.hasNext() ? it.next() : DriveApp.createFolder('SRF Photos');
}

/** Web app: the website asks here for the latest 100 SRFs. */
function doGet(e) {
  const out = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  if (!e || e.parameter.key !== PropertiesService.getScriptProperties().getProperty('SHEET_KEY')) return out({ error: 'unauthorized' });
  const rows = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getDataRange().getValues().slice(1);
  return out(rows.slice(-100).reverse().map(r => {
    let data = null; try { data = r[5] ? JSON.parse(r[5]) : null; } catch (x) {}
    return { received: r[0], from: r[1], subject: r[2], photo: r[3], status: r[4], data };
  }));
}
