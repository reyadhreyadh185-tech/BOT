'use strict';

const { checkServer, CHECK_INTERVAL_MS } = require('./server-check');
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
    if (typeof c.disconnect === 'function') {
      c.disconnect();
    } else if (typeof c.close === 'function') {
      c.close();
    }
  } catch (error) {
    console.error('[MAIN] خطأ أثناء فصل البوت:', error.message);
  }
}

function waitForJoinOrFail(c, timeoutMs) {
  return new Promise((resolve, reject) => {
    let done = false;

    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('انتهت مهلة دخول البوت'));
    }, timeoutMs);

    const ok = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };

    const fail = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(error instanceof Error ? error : new Error(String(error)));
    };

    c.once('join', ok);
    c.once('error', fail);
    c.once('disconnect', () => fail(new Error('البوت انقطع قبل الدخول')));
  });
}

async function tryJoinIfServerOnline() {
  if (joining || isBotInside()) return;

  joining = true;

  try {
    const status = await checkServer();

    if (!status.online) {
      console.log('[MAIN] السيرفر مطفأ، لن يتم إدخال البوت');
      return;
    }

    console.log('[MAIN] السيرفر شغال، جاري إدخال البوت');

    const newClient = joinServer();
    client = newClient;

    await waitForJoinOrFail(newClient, 30000);

    console.log('[MAIN] البوت دخل السيرفر');
  } catch (error) {
    console.error('[MAIN] فشل إدخال البوت:', error.message);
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

  await tryJoinIfServerOnline();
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
  console.log('[MAIN] بدء مراقبة البوت');

  while (!shuttingDown) {
    try {
      await tick();
    } catch (error) {
      console.error(
        '[MAIN] خطأ في الحلقة:',
        error && error.message ? error.message : error
      );
    }

    if (!shuttingDown) {
      await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL_MS));
    }
  }
})();