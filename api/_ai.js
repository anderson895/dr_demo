// Shared: ask the AI to read one SRF image and return the DR plan as JSON.
const CAT = ['8 Channel DVR','6TB HDD','4TB HDD','Dome Camera','Dome w/ Audio','Vandal Proof Cam','Centralized Power Supply (CPS)','Discreet Camera','Metal Enclosure','Motion Sensor','Arming Button','Door Sensor','12V Lead Acid Battery','Panic Button','Signal Booster','SIM Slot','Antenna','Siren','Main Board','GSM Modem','LCD Screen','Power Board'];
const PROMPT = `You read a photo of a Cebuana Lhuillier (CLH) Service Request Form sent to Crown Jewel Enterprise, a security system supplier. Layouts vary by branch. Read it and plan the Delivery Receipt.
Standard item names (use these exact names when one fits): ${CAT.join('; ')}.
How the office writes DRs, from past jobs:
- Problem "CCTV counter (with built-in audio); lobby camera video loss" -> problem line "CCTV replacement"; items: 1 Dome w/ Audio (counter), 1 Dome Camera (lobby)
- Problem "alarm no power when unplug, CCTV camera vandal black and white, battery not available" -> problem line "Alarm no power"; items: 1 Vandal Proof Cam, 1 12V Lead Acid Battery
- Problem "Alarm not reporting, defective arming button" -> problem line "Alarm not reporting"; items: 1 Arming Button
Reply with only JSON: {"branch":"CLH ...","code":"","address":"","contact":"","phone":"","date":"YYYY-MM-DD","problem":"reported problem as written","probLine":"short problem line","items":[{"qty":1,"unit":"pc","article":""}]}. Use "" for anything not visible. Only suggest items the problem supports.`;

function parseJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('AI reply had no JSON');
  return JSON.parse(text.slice(a, b + 1));
}

async function readWithGemini(imageBase64, mediaType) {
  const model = process.env.AI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [ { inline_data: { mime_type: mediaType || 'image/jpeg', data: imageBase64 } }, { text: PROMPT } ] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'AI request failed');
  const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  return parseJson(parts.map(p => p.text || '').join(''));
}

async function readWithClaude(imageBase64, mediaType) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.AI_MODEL || 'claude-sonnet-5-5',
      max_tokens: 1500,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
        { type: 'text', text: PROMPT }
      ] }]
    })
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'AI request failed');
  return parseJson((j.content || []).map(c => c.text || '').join(''));
}

// Uses Gemini when GEMINI_API_KEY is set, otherwise Claude.
async function readSrf(imageBase64, mediaType) {
  return process.env.GEMINI_API_KEY ? readWithGemini(imageBase64, mediaType) : readWithClaude(imageBase64, mediaType);
}
module.exports = { readSrf, PROMPT };