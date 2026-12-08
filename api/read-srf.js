// POST {image: base64, mediaType} with header x-passcode -> SRF details as JSON
const { readSrf } = require('./_ai');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.APP_PASSCODE || req.headers['x-passcode'] !== process.env.APP_PASSCODE) return res.status(401).json({ error: 'unauthorized' });
  const { image, mediaType } = req.body || {};
  if (!image) return res.status(400).json({ error: 'No image' });
  try { res.status(200).json(await readSrf(image, mediaType)); }
  catch (e) { res.status(500).json({ error: String(e.message || e) }); }
};
