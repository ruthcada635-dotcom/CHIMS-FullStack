require('dotenv').config();
const readline = require('readline');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});
const ask = q => new Promise(resolve => rl.question(q, resolve));
(async () => {
  try {
    const full_name = (await ask('Administrator full name: ')).trim();
    const username = (await ask('Username: ')).trim();
    const password = await ask('Password (minimum 10 characters): ');
    if (!full_name || !username || password.length < 10) throw new Error('Name and username are required; password must be at least 10 characters.');
    const hash = await bcrypt.hash(password, 12);
    const r = await pool.query("INSERT INTO app_user(full_name,username,password_hash,role,is_active) VALUES($1,$2,$3,'admin',TRUE) RETURNING user_id,full_name,username,role", [full_name, username, hash]);
    console.log('Administrator created:', r.rows[0]);
  } catch (e) {
    console.error('Could not create administrator:', e.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await pool.end();
  }
})();
