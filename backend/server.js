const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS perguntas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    enunciado TEXT NOT NULL,
    alternativaA TEXT NOT NULL,
    alternativaB TEXT NOT NULL,
    alternativaC TEXT NOT NULL,
    alternativaD TEXT NOT NULL,
    correta TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS professores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL,
    senha TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS ranking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jogador TEXT NOT NULL,
    pontos INTEGER NOT NULL,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// --- Rotas /perguntas ---
app.get('/perguntas', (req, res) => {
  db.all('SELECT * FROM perguntas ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/perguntas', (req, res) => {
  const { enunciado, alternativaA, alternativaB, alternativaC, alternativaD, correta } = req.body;
  if (!enunciado || !correta) return res.status(400).json({ erro: 'Campos obrigatórios ausentes.' });
  db.run(
    `INSERT INTO perguntas (enunciado, alternativaA, alternativaB, alternativaC, alternativaD, correta)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [enunciado, alternativaA || '', alternativaB || '', alternativaC || '', alternativaD || '', correta],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.put('/perguntas/:id', (req, res) => {
  const { enunciado, alternativaA, alternativaB, alternativaC, alternativaD, correta } = req.body;
  db.run(
    `UPDATE perguntas
     SET enunciado = ?, alternativaA = ?, alternativaB = ?, alternativaC = ?, alternativaD = ?, correta = ?
     WHERE id = ?`,
    [enunciado, alternativaA || '', alternativaB || '', alternativaC || '', alternativaD || '', correta, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.json({ atualizados: this.changes });
    }
  );
});

app.delete('/perguntas/:id', (req, res) => {
  db.run('DELETE FROM perguntas WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ removidos: this.changes });
  });
});

// --- Rotas /professores ---
app.get('/professores', (req, res) => {
  db.all('SELECT id, nome, email, senha FROM professores ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/professores', (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
  db.run(
    'INSERT INTO professores (nome, email, senha) VALUES (?, ?, ?)',
    [nome, email, senha],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.status(201).json({ id: this.lastID, nome, email });
    }
  );
});

app.put('/professores/:id', (req, res) => {
  const { nome, email, senha } = req.body;
  db.run(
    'UPDATE professores SET nome = ?, email = ?, senha = ? WHERE id = ?',
    [nome, email, senha, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.json({ atualizados: this.changes });
    }
  );
});

app.delete('/professores/:id', (req, res) => {
  db.run('DELETE FROM professores WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ removidos: this.changes });
  });
});

// --- Rotas /ranking ---
app.get('/ranking', (req, res) => {
  db.all('SELECT * FROM ranking ORDER BY pontos DESC, id ASC LIMIT 20', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/ranking', (req, res) => {
  const { jogador, pontos } = req.body;
  if (!jogador || typeof pontos !== 'number') return res.status(400).json({ erro: 'Jogador e pontos são obrigatórios.' });
  db.run(
    'INSERT INTO ranking (jogador, pontos) VALUES (?, ?)',
    [jogador, pontos],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.status(201).json({ id: this.lastID, jogador, pontos });
    }
  );
});

// --- Frontend buildado (dist/) ---
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

app.use((req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor CodeRace 3D rodando em http://localhost:${PORT}`);
});

