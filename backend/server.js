const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Erro ao conectar ao SQLite:', err.message);
  else console.log('Conectado ao banco de dados SQLite.');
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS perguntas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enunciado TEXT NOT NULL,
      alternativas TEXT NOT NULL,
      correta INTEGER NOT NULL,
      tema TEXT DEFAULT 'Programação'
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ranking (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT NOT NULL,
      posicao INTEGER NOT NULL,
      tempo TEXT DEFAULT '0s',
      acertos INTEGER NOT NULL,
      data DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.get('SELECT COUNT(*) AS total FROM perguntas', (err, row) => {
    if (!err && row.total === 0) {
      const stmt = db.prepare(
        'INSERT INTO perguntas (enunciado, alternativas, correta, tema) VALUES (?, ?, ?, ?)'
      );
      stmt.run('Qual palavra-chave declara uma constante em JavaScript?', JSON.stringify(['var', 'let', 'const', 'static']), 2, 'JavaScript');
      stmt.run('Qual estrutura de repetição executa enquanto uma condição for verdadeira?', JSON.stringify(['if', 'while', 'switch', 'break']), 1, 'Lógica');
      stmt.run('Qual método HTTP é usado para enviar novos dados para uma API?', JSON.stringify(['GET', 'DELETE', 'POST', 'HEAD']), 2, 'APIs & HTTP');
      stmt.finalize();
      console.log('Perguntas iniciais inseridas no banco.');
    }
  });
});

app.get('/perguntas', (req, res) => {
  db.all('SELECT * FROM perguntas', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows.map((p) => ({ ...p, alternativas: JSON.parse(p.alternativas) })));
  });
});

app.post('/perguntas', (req, res) => {
  const { enunciado, alternativas, correta, tema } = req.body;
  if (!enunciado || !Array.isArray(alternativas) || correta === undefined) {
    return res.status(400).json({ erro: 'Dados da pergunta incompletos.' });
  }
  db.run(
    'INSERT INTO perguntas (enunciado, alternativas, correta, tema) VALUES (?, ?, ?, ?)',
    [enunciado, JSON.stringify(alternativas), Number(correta), tema || 'Programação'],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.status(201).json({ id: this.lastID, mensagem: 'Pergunta cadastrada!' });
    }
  );
});

app.get('/ranking', (req, res) => {
  db.all('SELECT * FROM ranking ORDER BY posicao ASC, acertos DESC, data DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.post('/ranking', (req, res) => {
  const { aluno, posicao, tempo, acertos } = req.body;
  if (!aluno || posicao === undefined) {
    return res.status(400).json({ erro: 'Dados do ranking incompletos.' });
  }
  db.run(
    'INSERT INTO ranking (aluno, posicao, tempo, acertos) VALUES (?, ?, ?, ?)',
    [aluno, Number(posicao), tempo || '0s', Number(acertos || 0)],
    function (err) {
      if (err) return res.status(500).json({ erro: err.message });
      res.status(201).json({ id: this.lastID, mensagem: 'Resultado salvo no ranking!' });
    }
  );
});

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
