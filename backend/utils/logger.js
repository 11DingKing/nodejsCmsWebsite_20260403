const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

const currentLevel = process.env.NODE_ENV === 'production' ? 'info' : 'debug';

function formatTime() {
  const now = new Date();
  const offset = 8 * 60 * 60 * 1000;
  const beijingTime = new Date(now.getTime() + offset);
  return beijingTime.toISOString().replace('T', ' ').slice(0, 19);
}

function log(level, message, ...args) {
  if (LOG_LEVELS[level] >= LOG_LEVELS[currentLevel]) {
    const prefix = `[${formatTime()}] [${level.toUpperCase()}]`;
    console[level === 'debug' ? 'log' : level](prefix, message, ...args);
  }
}

module.exports = {
  debug: (msg, ...args) => log('debug', msg, ...args),
  info: (msg, ...args) => log('info', msg, ...args),
  warn: (msg, ...args) => log('warn', msg, ...args),
  error: (msg, ...args) => log('error', msg, ...args)
};
