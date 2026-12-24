import vm from 'node:vm';

/** Chạy tệp worker của phòng đột biến trong một ngữ cảnh riêng có giao diện như Web Worker. */
export function openLabWorker(bundle, mutant) {
  const waiting = [];
  const inbox = [];
  const context = vm.createContext({
    URL,
    TextEncoder,
    crypto,
    performance,
    console,
    structuredClone,
    setTimeout,
    location: { href: `http://127.0.0.1/js/mutation-suite.js${mutant ? `?mutant=${mutant}` : ''}` },
    postMessage: (message) => {
      const index = waiting.findIndex(({ type }) => type === message.type);
      if (index < 0) inbox.push(message);
      else waiting.splice(index, 1)[0].resolve(message);
    },
  });
  context.self = context;
  vm.runInContext(bundle, context, { filename: 'mutation-suite.js' });
  const next = (type) => {
    const index = inbox.findIndex((message) => message.type === type);
    if (index >= 0) return Promise.resolve(inbox.splice(index, 1)[0]);
    return new Promise((resolve) => waiting.push({ type, resolve }));
  };
  return {
    next,
    ask(message, reply) {
      context.onmessage({ data: message });
      return next(reply);
    },
  };
}
