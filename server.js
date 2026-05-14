import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATABASE_PATH = path.join(__dirname, 'studentdata.sqlite');
const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database(DATABASE_PATH, (err) => {
  if (err) {
    console.error('Unable to open SQLite database:', err);
    process.exit(1);
  }
});

db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS student_data (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`,
    (err) => {
      if (err) {
        console.error('Unable to initialize SQLite database:', err);
        process.exit(1);
      }
    }
  );
});

app.get('/api/data', (req, res) => {
  db.get('SELECT value FROM student_data WHERE key = ?', ['students'], (err, row) => {
    if (err) {
      console.error('GET /api/data failed:', err);
      return res.status(500).json({ error: 'Unable to load student data.' });
    }

    if (!row) {
      return res.json({ students: [] });
    }

    try {
      return res.json({ students: JSON.parse(row.value) });
    } catch (parseError) {
      console.error('Failed to parse student data:', parseError);
      return res.status(500).json({ error: 'Corrupted student data.' });
    }
  });
});

app.post('/api/data', (req, res) => {
  const students = req.body.students;
  if (!Array.isArray(students)) {
    return res.status(400).json({ error: 'Request body must include a students array.' });
  }

  const value = JSON.stringify(students);
  db.run('INSERT OR REPLACE INTO student_data (key, value) VALUES (?, ?)', ['students', value], (err) => {
    if (err) {
      console.error('POST /api/data failed:', err);
      return res.status(500).json({ error: 'Unable to save student data.' });
    }

    return res.json({ status: 'ok' });
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
