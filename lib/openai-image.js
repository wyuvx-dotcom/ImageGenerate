const OPENAI_IMAGES_ENDPOINT = 'https://api.openai.com/v1/images/generations';

function readJsonBody(req) {
  if (req && req.body !== undefined) {
    if (typeof req.body === 'string') {
      return Promise.resolve(JSON.parse(req.body || '{}'));
    }
    if (Buffer.isBuffer(req.body)) {
      return Promise.resolve(JSON.parse(req.body.toString('utf8') || '{}'));
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return Promise.resolve(req.body);
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalLength = 0;

    req.on('data', (chunk) => {
      chunks.push(chunk);
      totalLength += chunk.length;
      if (totalLength > 2_000_000) {
        reject(new Error('请求体过大。'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8') || '{}';
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error('请求体不是有效 JSON。'));
      }
    });

    req.on('error', reject);
  });
}

function normalizeSize(value) {
  const allowed = new Set(['1024x1024', '1024x1536', '1536x1024']);
  return allowed.has(value) ? value : '1024x1024';
}

function normalizeQuality(value) {
  const allowed = new Set(['low', 'medium', 'high']);
  return allowed.has(value) ? value : 'medium';
}

function promptToFileName(prompt) {
  return (
    prompt
      .slice(0, 40)
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .trim()
      .replace(/\s+/g, '-') || 'image'
  ).toLowerCase();
}

function extractError(payload) {
  return String(
    payload?.error?.message ||
      payload?.message ||
      payload?.error ||
      'Image generation failed.'
  );
}

async function generateImage({ apiKey, prompt, size, quality }) {
  if (!apiKey) {
    throw new Error('未找到 OPENAI_API_KEY。');
  }

  const response = await fetch(OPENAI_IMAGES_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-image-2',
      prompt,
      size: normalizeSize(size),
      quality: normalizeQuality(quality),
      background: 'auto',
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(extractError(payload));
  }

  const item = Array.isArray(payload.data) ? payload.data[0] || {} : {};
  const imageUrl = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url || '';

  if (!imageUrl) {
    throw new Error('模型没有返回图片数据。');
  }

  return {
    imageUrl,
    revisedPrompt: item.revised_prompt || '',
    fileName: `${promptToFileName(prompt)}.png`,
    model: 'gpt-image-2',
    size: normalizeSize(size),
    quality: normalizeQuality(quality),
  };
}

module.exports = {
  generateImage,
  normalizeQuality,
  normalizeSize,
  promptToFileName,
  readJsonBody,
};
