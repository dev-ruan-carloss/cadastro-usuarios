const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const bcrypt = require("bcrypt");
const db = require("./db"); // importa o banco (configurado no arquivo db.js)

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());

// Rota para cadastrar usuário
app.post("/api/cadastrar", async (req, res) => {
  try {
    const { nome, email, senha, idade } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ mensagem: "Campos obrigatórios ausentes", erro: true });
    }

    const senhaCriptografada = await bcrypt.hash(senha, 10);

    const query = `
      INSERT INTO usuarios (nome, email, senha, idade, status, perfil)
      VALUES (?, ?, ?, ?, 1, 1)
    `;
    await db.query(query, [nome, email, senhaCriptografada, idade]);

    return res.status(200).json({ mensagem: "Usuário cadastrado com sucesso", erro: false });
  } catch (err) {
    console.error("Erro ao cadastrar usuário:", err.message);
    return res.status(500).json({ mensagem: "Erro ao cadastrar usuário", erro: true });
  }
});

// Rota para editar usuário
app.put("/api/editar/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, email, senha, idade, perfil } = req.body;

    if (!nome || !email || !idade || perfil === undefined) {
      return res.status(400).json({ mensagem: "Campos obrigatórios ausentes", erro: true });
    }

    // Para edição, senha não pode estar vazia
    if (!senha || senha.trim() === "") {
      return res.status(400).json({ mensagem: "Para editar, a senha não pode estar vazia.", erro: true });
    }

    const senhaCriptografada = await bcrypt.hash(senha, 10);

    const query = `
      UPDATE usuarios
      SET nome = ?, email = ?, senha = ?, idade = ?, perfil = ?
      WHERE id = ?
    `;
    const params = [nome, email, senhaCriptografada, idade, perfil, id];

    await db.query(query, params);

    return res.status(200).json({ mensagem: "Usuário atualizado com sucesso", erro: false });
  } catch (err) {
    console.error("Erro ao atualizar usuário:", err.message);
    return res.status(500).json({ mensagem: "Erro ao atualizar usuário", erro: true });
  }
});

// Rota para listar usuários
app.get("/api/listar", async (req, res) => {
  try {
    const [usuarios] = await db.query("SELECT * FROM usuarios");
    res.status(200).json(usuarios);
  } catch (err) {
    console.error("Erro ao listar usuários:", err.message);
    res.status(500).json({ mensagem: "Erro ao listar usuários", erro: true });
  }
});

// Rota para alterar status
app.put("/api/alterar-status/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (status !== 0 && status !== 1) {
      return res.status(400).json({ mensagem: "Status inválido", erro: true });
    }

    await db.query("UPDATE usuarios SET status = ? WHERE id = ?", [status, id]);
    res.status(200).json({ mensagem: "Status atualizado com sucesso", erro: false });
  } catch (err) {
    console.error("Erro ao alterar status:", err.message);
    res.status(500).json({ mensagem: "Erro ao alterar status", erro: true });
  }
});

// Rota para excluir usuário
app.delete("/api/excluir/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM usuarios WHERE id = ?", [id]);
    res.status(200).json({ mensagem: "Usuário excluído com sucesso", erro: false });
  } catch (err) {
    console.error("Erro ao excluir usuário:", err.message);
    res.status(500).json({ mensagem: "Erro ao excluir usuário", erro: true });
  }
});

// Inicia servidor
app.listen(3001, () => {
  console.log("✅ Servidor rodando na porta 3001");
});
