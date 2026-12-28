import { query, get, run } from './server/db.js';

async function test() {
  try {
    const r = await query('SELECT 1 as test');
    console.log('Query test:', JSON.stringify(r));
  } catch(e) {
    console.log('Query error:', e.message);
  }
  try {
    const r = await get('SELECT * FROM users WHERE username = $1 OR email = $2', ['test', 'test@test.com']);
    console.log('Get test:', JSON.stringify(r));
  } catch(e) {
    console.log('Get error:', e.message);
  }
  try {
    const r = await run('INSERT INTO users (role, username, email, display_name, password_hash, approved) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', ['test', 'testuser', 'test@test.com', 'Test User', 'hash', 1]);
    console.log('Run test:', JSON.stringify(r));
  } catch(e) {
    console.log('Run error:', e.message);
  }
}
test();
