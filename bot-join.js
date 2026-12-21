'use strict';

const fs = require('fs');
const path = require('path');
const bedrock = require('bedrock-protocol');

const SERVER_INFO_FILE = path.join(__dirname, 'server-info.json');
const BOT_NAME_FILE = path.join(__dirname, 'bot-name.txt');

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

function readBotName() {
  const name = fs.readFileSync(BOT_NAME_FILE, 'utf8').trim();
  if (!name) throw new Error('bot-name.txt فارغ');
  return name;
}

function joinServer() {
  const info = readServerInfo();
  const username = readBotName();

  const options = {
    host: info.host,
    port: info.port,
    username: username,
    offline: info.offline !== false,

    // تخطي مرحلة ping التي تفشل مع Aternos
    skipPing: true,

    // تحديد الإصدار يدويًا (بروتوكول 2259 يقابل 1.26.7x)
    version: '1.26.70',

    // تجربة مكتبة RakNet المكتوبة بـ JavaScript بدل النسخة الأصلية
    raknetBackend: 'jsp-raknet',

    // زيادة مهلة الاتصال
    connectTimeout: 30000,
    pingTimeout: 10000
  };

  const client = bedrock.createClient(options);

  client.__rea1Connected = false;

  client.on('connect', () => console.log('[BOT] connect'));
  client.on('join', () => {
    client.__rea1Connected = true;
    console.log('[BOT] joined as', username);
  });
  client.on('spawn', () => console.log('[BOT] spawn'));
  client.on('disconnect', (packet) => {
    client.__rea1Connected = false;
    const reason = packet ? (packet.reason || packet.message || '') : '';
    console.log('[BOT] disconnect', reason);
  });
  client.on('close', () => {
    client.__rea1Connected = false;
    console.log('[BOT] close');
  });
  client.on('error', (err) => {
    client.__rea1Connected = false;
    console.error('[BOT] error', err && err.message ? err.message : err);
  });

  return client;
}

module.exports = { joinServer, readBotName, readServerInfo };
