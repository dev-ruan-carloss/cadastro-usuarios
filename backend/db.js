const mysql = require("mysql2/promise");

// Cria um pool de conexões (recomendado para apps modernos)
const db = mysql.createPool({
  host: "127.0.0.1",
  user: "root",
  password: "",
  database: "cadastro_db",
  multipleStatements: true,
});

db.getConnection()
  .then(() => console.log("✅ Conectado ao MySQL!"))
  .catch((err) => console.error("❌ Erro ao conectar ao MySQL:", err.message));

module.exports = db;
