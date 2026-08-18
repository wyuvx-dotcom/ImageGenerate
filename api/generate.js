const { generateImage, readJsonBody } = require('../lib/openai-image');

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      sendJson(res, 400, { error: '请输入提示词。' });
      return;
    }

    const result = await generateImage({
      apiKey: process.env.OPENAI_API_KEY,
      prompt,
      size: body.size,
      quality: body.quality,
    });

    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Unexpected server error.' });
  }
};
