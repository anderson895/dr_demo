// GET with header x-passcode -> SRFs the Gmail script has read (from the Google Sheet)
module.exports = async (req, res) => {
  if (!process.env.APP_PASSCODE || req.headers['x-passcode'] !== process.env.APP_PASSCODE) return res.status(401).json({ error: 'unauthorized' });
  if (!process.env.SHEET_URL) return res.status(200).json([]);
  try {
    const r = await fetch(`${process.env.SHEET_URL}?key=${encodeURIComponent(process.env.SHEET_KEY || '')}`, { redirect: 'follow' });
    const j = await r.json();
    if (j && j.error) return res.status(500).json({ error: 'Sheet: ' + j.error });
    res.status(200).json(Array.isArray(j) ? j : []);
  } catch (e) { res.status(500).json({ error: 'Could not reach the Google Sheet' }); }
};
