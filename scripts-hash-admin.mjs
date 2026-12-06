import crypto from 'node:crypto';

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Error: interactive terminal required. Run this script directly in a terminal.');
  process.exit(1);
}

process.stdin.setRawMode(true);
let password = '';
let done = false;

const cleanup = () => {
  if (!done) {
    try { process.stdin.setRawMode(false); } catch {}
    done = true;
  }
};

process.stdin.on('data', (chunk) => {
  if (done) return;
  const char = chunk.toString();
  if (char === '\u0003') {
    cleanup();
    process.exit(1);
  }
  if (char === '\r' || char === '\n') {
    cleanup();
    console.log();
    if (!password) {
      console.error('Error: password cannot be empty.');
      process.exit(1);
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const key = crypto.scryptSync(password, salt, 32).toString('hex');
    console.log(`scrypt$${salt}$${key}`);
    process.exit(0);
    return;
  }
  if (char === '\u007f' || char === '\b') {
    if (password.length > 0) {
      password = password.slice(0, -1);
      process.stdout.write('\b \b');
    }
    return;
  }
  password += char;
});

process.stdin.on('error', (err) => {
  cleanup();
  console.error('Error reading input:', err.message);
  process.exit(1);
});

process.on('SIGINT', () => {
  cleanup();
  process.exit(1);
});
