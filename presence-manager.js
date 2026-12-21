'use strict';

const { joinServer } = require('./bot-join');

let client = null;
let joining = false;
let shuttingDown = false;

function isBotInside() {
  return Boolean(client && client.__rea1Connected === true);
}

function safeDisconnect(c) {
  if (!c) return;
  try {
    if (typeof c.disconnect === 'function') c.disconnect();
    else if (typeof c.close === 'function') c.close();
  } catch (e) {
    console.error('[MAIN] خطأ أثناء فصل البوت:', e.message);
  }
}

function waitForJoinOrFail(c, timeoutMs) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('انتهت مهلة محاولة الدخول'));
    }, timeoutMs);

    const ok = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };

    const fail = (err) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    c.once('join', ok);
    c.once('error', fail);
    c.once('disconnect', () => fail(new Error('انقطع قبل الدخول')));
  });
}

async function tryJoin() {
  if (joining || isBotInside()) return;
  joining = true;

  try {
    console.log('[MAIN] محاولة الدخول إلى السيرفر...');
    const newClient = joinServer();
    client = newClient;

    await waitForJoinOrFail(newClient, 15000); // 15 ثانية مهلة

    console.log('[MAIN] البوت دخل السيرفر بنجاح');
  } catch (error) {
    console.log('[MAIN] فشل الدخول (السيرفر مطفأ أو غير جاهز):', error.message);
    safeDisconnect(client);
    client = null;
  } finally {
    joining = false;
  }
}

async function tick() {
  if (shuttingDown) return;

  if (isBotInside()) {
    console.log('[MAIN] البوت داخل السيرفر، يبقى كما هو');
    return;
  }

  if (client) {
    safeDisconnect(client);
    client = null;
  }

  await tryJoin();
}

function shutdown() {
  shuttingDown = true;
  safeDisconnect(client);
  client = null;
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

(async function main() {
  console.log('[MAIN] بدء مراقبة البوت (وضع المحاولة المباشرة)');
  while (!shuttingDown) {
    try {
      await tick();
    } catch (e) {
      console.error('[MAIN] خطأ في الحلقة:', e && e.message ? e.message : e);
    }
    if (!shuttingDown) {
      await new Promise(r => setTimeout(r, 20000));
    }
  }
})();
