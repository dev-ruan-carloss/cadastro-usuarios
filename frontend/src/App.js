import React, { useState, useEffect, useCallback } from "react";
import "./index.css";

function App() {
  const [form, setForm] = useState({ nome: "", email: "", senha: "", idade: "", perfil: "1" });
  const [resposta, setResposta] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [modulo, setModulo] = useState("listar");
  const [erros, setErros] = useState({});
  const [usuarioEditar, setUsuarioEditar] = useState(null);

  const [filtros, setFiltros] = useState({
    nome: "",
    idadeMin: "",
    idadeMax: "",
    status: "todos",
  });

  // Função de listar usuários memoizada
  const listarUsuarios = useCallback(async () => {
    try {
      const response = await fetch("http://127.0.0.1:3001/api/listar");
      const data = await response.json();
      let filtrados = Array.isArray(data) ? [...data] : [];

      if (filtros.nome.trim() !== "") {
        filtrados = filtrados.filter(u =>
          String(u.nome || "").toLowerCase().includes(filtros.nome.toLowerCase())
        );
      }

      if (filtros.idadeMin.trim() !== "") {
        const min = parseInt(filtros.idadeMin, 10);
        if (!isNaN(min)) filtrados = filtrados.filter(u => Number(u.idade) >= min);
      }

      if (filtros.idadeMax.trim() !== "") {
        const max = parseInt(filtros.idadeMax, 10);
        if (!isNaN(max)) filtrados = filtrados.filter(u => Number(u.idade) <= max);
      }

      if (filtros.status !== "todos") {
        const statusFiltro = filtros.status === "ativo" ? 1 : 0;
        filtrados = filtrados.filter(u => Number(u.status) === statusFiltro);
      }

      setUsuarios(filtrados);
    } catch (error) {
      console.error("Erro ao listar usuários:", error);
    }
  }, [filtros]);

  useEffect(() => {
    if (modulo === "listar") listarUsuarios();
  }, [modulo, listarUsuarios]);

  // Limpar mensagens automaticamente
  useEffect(() => {
    if (resposta) {
      const timer = setTimeout(() => setResposta(null), 10000);
      return () => clearTimeout(timer);
    }
  }, [resposta]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros({ ...filtros, [name]: value.replace(/[+-]/g, "") });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const novosErros = {};

    if (!form.nome.trim()) novosErros.nome = true;
    if (!form.email.trim()) novosErros.email = true;
    if (!form.senha.trim()) novosErros.senha = true;
    if (!form.idade) novosErros.idade = true;

    // Validação de e-mail com @ apenas se tiver preenchido
    if (form.email.trim() && !form.email.includes("@")) {
      novosErros.email = true;
    }

    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);

      // Mensagem genérica se houver mais de um erro
      let mensagemErro = "Campos inválidos";

      // Caso apenas um erro específico de senha
      if (Object.keys(novosErros).length === 1 && novosErros.senha) {
        mensagemErro = usuarioEditar
          ? "Para editar, a senha não pode estar vazia."
          : "Senha é obrigatória.";
      }

      // Caso apenas um erro específico de e-mail
      if (Object.keys(novosErros).length === 1 && novosErros.email && (!form.email.includes("@"))) {
        mensagemErro = "O e-mail precisa conter '@'.";
      }

      setResposta({ mensagem: mensagemErro, erro: true });
      return;
    }

    setErros({});

    const url = usuarioEditar
      ? `http://127.0.0.1:3001/api/editar/${usuarioEditar.id}`
      : "http://127.0.0.1:3001/api/cadastrar";

    try {
      const response = await fetch(url, {
        method: usuarioEditar ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      // Mantém a tela atual e mostra a mensagem de sucesso
      setResposta({ mensagem: data.mensagem, erro: data.erro || false });

      // Resetar apenas o formulário e erros
      setForm({ nome: "", email: "", senha: "", idade: "", perfil: "1" });
      setErros({});
      setUsuarioEditar(null);

    } catch (error) {
      console.error("Erro ao enviar formulário:", error);
      setResposta({ mensagem: "Erro ao enviar formulário", erro: true });
    }
  };

  const alterarStatus = async (id) => {
    const usuario = usuarios.find(u => u.id === id);
    if (!usuario) return alert("Usuário não encontrado!");
    const novoStatus = usuario.status === 1 ? 0 : 1;
    if (!window.confirm(`Deseja ${usuario.status === 1 ? "desativar" : "ativar"} este usuário?`)) return;

    try {
      await fetch(`http://127.0.0.1:3001/api/alterar-status/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: novoStatus }),
      });
      setUsuarios(usuarios.map(u => u.id === id ? { ...u, status: novoStatus } : u));
    } catch (error) {
      console.error(error);
      alert("Erro ao atualizar status.");
    }
  };

  const excluirUsuario = async (id) => {
    if (!window.confirm("Deseja realmente excluir este usuário?")) return;
    try {
      await fetch(`http://127.0.0.1:3001/api/excluir/${id}`, { method: "DELETE" });
      listarUsuarios();
    } catch (error) {
      console.error(error);
      alert("Erro ao excluir usuário.");
    }
  };

  const editarUsuario = (usuario) => {
    setUsuarioEditar(usuario);
    setForm({
      nome: usuario.nome,
      email: usuario.email,
      senha: "", // obrigatória
      idade: usuario.idade,
      perfil: usuario.perfil.toString(),
    });
    setModulo("editar");
  };

  const resetForm = () => {
    setForm({ nome: "", email: "", senha: "", idade: "", perfil: "1" });
    setErros({});
    setUsuarioEditar(null);
  };

  return (
    <div className="container">
      <div className="nav-buttons">
        <button
          onClick={() => {
            setModulo("listar");
            resetForm();
          }}
        >
          Listar
        </button>
        <button
          onClick={() => {
            setModulo("cadastrar");
            resetForm();
            setTimeout(() => document.getElementById("nome")?.focus(), 100);
          }}
        >
          Cadastrar
        </button>
      </div>

      {(modulo === "cadastrar" || modulo === "editar") && (
        <>
          <h2>{modulo === "editar" ? "Editar Usuário" : "Cadastro de Usuário"}</h2>
          <form onSubmit={handleSubmit} className="w-100">
            <label>Nome<span className="obrigatorio">*</span></label>
            <input
              type="text"
              id="nome"
              name="nome"
              placeholder="Nome completo"
              autoComplete="off"
              value={form.nome}
              onChange={handleChange}
              className={erros.nome ? "erro" : ""}
            />

            <label>Email <span className="obrigatorio">*</span></label>
            <input
              type="text"
              name="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className={erros.email ? "erro" : ""}
            />

            <label>Senha <span className="obrigatorio">*</span></label>
            <input
              type="password"
              name="senha"
              placeholder="Senha"
              value={form.senha}
              onChange={handleChange}
              className={erros.senha ? "erro" : ""}
            />

            <label>Idade <span className="obrigatorio">*</span></label>
            <input
              type="number"
              name="idade"
              placeholder="Idade"
              min="0"
              value={form.idade}
              onChange={(e) => handleChange({ target: { name: "idade", value: e.target.value.replace(/[+-]/g, "") } })}
              onKeyDown={(e) => { if (e.key === "+" || e.key === "-") e.preventDefault(); }}
              className={erros.idade ? "erro" : ""}
            />

            <label>Perfil</label>
            <select name="perfil" value={form.perfil} onChange={handleChange}>
              <option value="0">Administrador</option>
              <option value="1">Usuário</option>
            </select>

            <button type="submit">{modulo === "editar" ? "Atualizar" : "Salvar"}</button>
          </form>

          {resposta && (
            <div className={resposta.erro ? "mensagem erro-text" : "mensagem sucesso-text"}>
              <p>{resposta.mensagem}</p>
            </div>
          )}
        </>
      )}

      {modulo === "listar" && (
        <>
          <h2>Usuários Cadastrados</h2>
          <div className="filtros w-100">
            <div className="flex w-100 mt-05">
              <input
                className="campo-filtros"
                type="text"
                placeholder="Filtrar por nome"
                name="nome"
                value={filtros.nome}
                onChange={handleFiltroChange}
              />
              <input
                className="campo-filtros ml-1"
                type="number"
                min="0"
                placeholder="Idade mínima"
                name="idadeMin"
                value={filtros.idadeMin}
                onChange={handleFiltroChange}
                onKeyDown={(e) => { if (e.key === "+" || e.key === "-") e.preventDefault(); }}
              />
              <input
                className="campo-filtros ml-1"
                type="number"
                min="0"
                placeholder="Idade máxima"
                name="idadeMax"
                value={filtros.idadeMax}
                onChange={handleFiltroChange}
                onKeyDown={(e) => { if (e.key === "+" || e.key === "-") e.preventDefault(); }}
              />
              <select
                className="campo-filtros ml-1"
                name="status"
                value={filtros.status}
                onChange={handleFiltroChange}
              >
                <option value="todos">Todos</option>
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>
          </div>

          {usuarios.length === 0 ? (
            <p>Nenhum usuário cadastrado.</p>
          ) : (
            <table className="tabela-usuarios">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Email</th>
                  <th>Idade</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(usuario => (
                  <tr key={usuario.id}>
                    <td>{usuario.nome}</td>
                    <td>{usuario.email}</td>
                    <td>{usuario.idade}</td>
                    <td>
                      <span className={`status-icon ${usuario.status ? "ativo" : "inativo"}`} onClick={() => alterarStatus(usuario.id)}>
                        {usuario.status ? "ATIVO" : "INATIVO"}
                      </span>
                    </td>
                    <td>
                      <span className="icone-editar" onClick={() => editarUsuario(usuario)} title="Editar">✏️</span>
                      <span className="icone-excluir ml-1" onClick={() => excluirUsuario(usuario.id)} title="Excluir">🗑️</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

export default App;
