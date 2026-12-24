/**
 * Mở bộ vẽ ly nước ở nơi tốt nhất trình duyệt hỗ trợ: trong worker, rồi mới tới luồng chính.
 * Cả hai trả về cùng một bộ lệnh, nên phần giao diện không cần biết ly đang được vẽ ở đâu.
 */
const COMMANDS = ['serve', 'stir', 'lean', 'setDark', 'refresh', 'pause', 'wake'];

function inWorker(canvas, { onState, ...options }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('/js/brew-worker.js', { type: 'module' });
    const fail = (message) => {
      worker.terminate();
      reject(new Error(message));
    };
    worker.onerror = (event) => {
      event.preventDefault();
      fail(event.message || 'Không mở được worker.');
    };
    worker.onmessage = ({ data }) => {
      if (data.type === 'state') onState(data.state, data.shown);
      else if (data.type === 'failed') fail(data.message);
      else
        resolve(
          Object.fromEntries(
            COMMANDS.map((name) => [name, (value) => worker.postMessage({ name, value })]),
          ),
        );
    };
    const surface = canvas.transferControlToOffscreen();
    worker.postMessage({ name: 'open', value: { canvas: surface, ...options } }, [surface]);
  });
}

async function onPage(canvas, options) {
  const [{ createGlass }] = await Promise.all([
    import('./brew-glass.js'),
    document.fonts.load('500 100px Lora', 'Mộc'),
  ]);
  return createGlass(canvas, options);
}

export async function openGlass(canvas, options) {
  if (!canvas.transferControlToOffscreen) return onPage(canvas, options);
  try {
    return await inWorker(canvas, options);
  } catch (error) {
    console.info('[Mộc] Vẽ ly trên luồng chính:', error.message);
    // Khung vẽ đã chuyển cho worker thì không lấy lại được, nên thay bằng khung mới.
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    return onPage(fresh, options);
  }
}
