'use strict';

const fs = require('fs');
const path = require('path');
const bedrock = require('bedrock-protocol');
const { readServerInfo } = require('./server-check');

const BOT_NAME_FILE = path.join(__dirname, 'bot-name.txt');

function readBotName() {
  const name = fs.readFileSync(BOT_NAME_FILE, 'utf8').trim();

  if (!name) {
    throw new Error('bot-name.txt فارغ');
  }

  return name;
}

function joinServer() {
  const info = readServerInfo();
  const username = readBotName();

  const options = {
    host: info.host,
    port: info.port,
    username: username,
    offline: info.offline !== false
  };

  const client = bedrock.createClient(options);

  client.__rea1Connected = false;

  client.on('connect', () => {
    console.log('[BOT] connect');
  });

  client.on('join', () => {
    client.__rea1Connected = true;
    console.log('[BOT] joined as', username);
  });

  client.on('spawn', () => {
    console.log('[BOT] spawn');
  });

  client.on('disconnect', (packet) => {
    client.__rea1Connected = false;

    let reason = '';
    if (packet) {
      reason = packet.reason || packet.message || '';
    }

    console.log('[BOT] disconnect', reason);
  });

  client.on('close', () => {
    client.__rea1Connected = false;
    console.log('[BOT] close');
  });

  client.on('error', (error) => {
    client.__rea1Connected = false;
    console.error(
      '[BOT] error',
      error && error.message ? error.message : error
    );
  });

  return client;
}

module.exports = {
  joinServer,
  readBotName
};