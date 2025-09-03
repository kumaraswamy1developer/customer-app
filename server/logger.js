
const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR);

function logToFile(level, msg, meta = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, ...meta }) + '\n';
  fs.appendFileSync(path.join(LOG_DIR, `${new Date().toISOString().slice(0,10)}.log`), line);
}

module.exports = {
  info: (msg, meta) => logToFile('info', msg, meta),
  error: (msg, meta) => logToFile('error', msg, meta),
};
