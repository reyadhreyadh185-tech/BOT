'use strict';

const fs = require('fs');
const path = require('path');
const bedrock = require('bedrock-protocol');

const SERVER_INFO_FILE = path.join(__dirname, 'server-info.json');
const CHECK_INTERVAL_MS = 20000;
const PING_TIMEOUT_MS = 8000;

function readServerInfo() {
  const raw = fs.readFileSync(SERVER_INFO_FILE, 'utf8');
  const info = JSON.parse(raw);

  if (!info || typeof info.host !== 'string' || !info.host.trim()) {
    throw new Error('server-info.json: host غير صالح');
  }

  const port = Number(info.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('server-info.json: port غير صالح');
  }

  return {
    ...info,
    host: info.host.trim(),
    port: port
  };
}

function timeoutPromise(ms, message) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms);
  });
}

async function checkServer() {
  let info;

  try {
    info = readServerInfo();
  } catch (error) {
    return {
      online: false,
      info: null,
      error: error && error.message ? error.message : String(error)
    };
  }

  try {
    const pingFn = bedrock.ping || bedrock.pingServer;

    if (typeof pingFn !== 'function') {
      throw new Error('دالة ping غير موجودة في bedrock-protocol');
    }

    const pingPromise = Promise.resolve(
      pingFn({
        host: info.host,
        port: info.port
      })
    );

    const result = await Promise.race([
      pingPromise,
      timeoutPromise(PING_TIMEOUT_MS, 'انتهت مهلة فحص السيرفر')
    ]);

    return {
      online: true,
      info: info,
      result: result
    };
  } catch (error) {
    return {
      online: false,
      info: info,
      error: error && error.message ? error.message : String(error)
    };
  }
}

if (require.main === module) {
  let stopped = false;

  const stop = () => {
    stopped = true;
  };

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  (async function loop() {
    while (!stopped) {
      const status = await checkServer();

      console.log(JSON.stringify({
        time: new Date().toISOString(),
        online: status.online,
        host: status.info ? status.info.host : null,
        port: status.info ? status.info.port : null,
        error: status.online ? undefined : status.error,
        result: status.online ? status.result : undefined
      }));

      await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL_MS));
    }
  })();
}

module.exports = {
  checkServer,
  readServerInfo,
  CHECK_INTERVAL_MS
};