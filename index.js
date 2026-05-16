// index.js - Railway Demo Task Manager API
const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(express.json());

// PostgreSQL bağlantısı
// Railway otomatik olarak DATABASE_URL environment variable'ı sağlar
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('railway') 
    ? { rejectUnauthorized: false } 
    : false
});

// Veritabanı tablosunu oluştur (uygulama ilk başladığında)
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Veritabanı hazır');
  } catch (err) {
    console.error('❌ DB hatası:', err.message);
  }
}

// ANA SAYFA - Demo için güzel bir karşılama
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Railway Demo - Task Manager API</title>
        <style>
          body { font-family: -apple-system, sans-serif; max-width: 700px; 
                 margin: 50px auto; padding: 20px; background: #0a0a0a; color: #fff; }
          h1 { color: #9333ea; }
          code { background: #1a1a1a; padding: 4px 8px; border-radius: 4px; 
                 color: #a78bfa; }
          .endpoint { background: #1a1a1a; padding: 12px; margin: 8px 0; 
                      border-left: 3px solid #9333ea; border-radius: 4px; }
        </style>
      </head>
      <body>
        <h1>🚂 Railway Demo - Task Manager API</h1>
        <p>Bu API <strong>Railway</strong> üzerinde çalışıyor!</p>
        <h3>Endpoints:</h3>
        <div class="endpoint"><code>GET /tasks</code> - Tüm görevleri listele</div>
        <div class="endpoint"><code>POST /tasks</code> - Yeni görev ekle</div>
        <div class="endpoint"><code>PUT /tasks/:id</code> - Görevi tamamla</div>
        <div class="endpoint"><code>DELETE /tasks/:id</code> - Görevi sil</div>
        <p style="margin-top: 30px; color: #666;">
          Deployed with Railway · PostgreSQL · Node.js ${process.version}
        </p>
      </body>
    </html>
  `);
});

// Tüm görevleri listele
app.get('/tasks', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tasks ORDER BY created_at DESC');
    res.json({ count: result.rows.length, tasks: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Yeni görev ekle
app.post('/tasks', async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: 'title gerekli' });
  
  try {
    const result = await pool.query(
      'INSERT INTO tasks (title) VALUES ($1) RETURNING *',
      [title]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Görevi tamamlandı olarak işaretle
app.put('/tasks/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE tasks SET completed = NOT completed WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Görev bulunamadı' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Görevi sil
app.delete('/tasks/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Görev bulunamadı' });
    res.json({ message: 'Görev silindi', task: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sunucuyu başlat
// Railway PORT environment variable'ını otomatik atar
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`🚀 Sunucu http://localhost:${PORT} adresinde çalışıyor`);
  await initDB();
});