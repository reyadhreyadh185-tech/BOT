'use strict';

const fs = require('fs');
const path = require('path');
const bedrock = require('bedrock-protocol');
const { readServerInfo } = require('./server-check');

const BOT_NAME_FILE = path.join(__dirname, 'bot-name.txt');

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

    // تخطي مرحلة الاكتشاف (ping) التي تفشل مع Aternos
    skipPing: true,

    // تحديد الإصدار يدويًا بدلًا من الاكتشاف التلقائي
    // إصدار البروتوكول 2259 يقابل 1.26.70 (قريب جدًا من 26.71.1)
    version: '1.26.70',

    // استخدام مكتبة RakNet المكتوبة بـ JavaScript بدل مكتبة C++ الأصلية
    // لتجنب مشاكل التوافق مع الحاوية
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

module.exports = { joinServer, readBotName };
