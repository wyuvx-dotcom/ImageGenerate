const form = document.getElementById('form');
const promptInput = document.getElementById('prompt');
const sizeInput = document.getElementById('size');
const qualityInput = document.getElementById('quality');
const generateButton = document.getElementById('generate');
const downloadLink = document.getElementById('download');
const resultImage = document.getElementById('result');
const emptyState = document.getElementById('empty');
const status = document.getElementById('status');
const errorBox = document.getElementById('error');
const meta = document.getElementById('meta');
const presetButtons = Array.from(document.querySelectorAll('[data-preset]'));

function setBusy(isBusy) {
  generateButton.disabled = isBusy;
  generateButton.textContent = isBusy ? '生成中...' : '生成';
  status.textContent = isBusy ? '生成中' : '待机';
}

function setError(text = '') {
  errorBox.textContent = text;
}

function updateMeta(payload) {
  meta.textContent = payload
    ? `${payload.model} · ${payload.size} · ${payload.quality}`
    : '';
}

function showImage(imageUrl, fileName) {
  resultImage.src = imageUrl;
  resultImage.hidden = false;
  emptyState.hidden = true;
  downloadLink.hidden = false;
  downloadLink.href = imageUrl;
  downloadLink.download = fileName || 'image.png';
}

presetButtons.forEach((button) => {
  button.addEventListener('click', () => {
    promptInput.value = button.dataset.preset || '';
    promptInput.focus();
  });
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim();

  if (!prompt) {
    setError('请输入提示词。');
    return;
  }

  setError('');
  setBusy(true);

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        size: sizeInput.value,
        quality: qualityInput.value,
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || '生成失败。');
    }

    showImage(payload.imageUrl, payload.fileName);
    updateMeta(payload);
    status.textContent = '已完成';
  } catch (error) {
    setError(error.message || '生成失败。');
    status.textContent = '出错';
  } finally {
    setBusy(false);
  }
});

promptInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    form.requestSubmit();
  }
});
