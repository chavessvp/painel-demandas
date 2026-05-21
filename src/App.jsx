import { useState, useEffect } from "react";

const USERS = [
  { id: 1, name: "Admin", password: "admin123", role: "admin" },
  { id: 2, name: "Ana Silva", password: "ana123", role: "member" },
  { id: 3, name: "Bruno Costa", password: "bruno123", role: "member" },
  { id: 4, name: "Carla Dias", password: "carla123", role: "member" },
];

const COLUMNS = [
  { id: "pendente", label: "Pendente", color: "#f59e0b", bg: "#fffbeb", border: "#fcd34d" },
  { id: "andamento", label: "Em andamento", color: "#3b82f6", bg: "#eff6ff", border: "#93c5fd" },
  { id: "concluido", label: "Concluído", color: "#10b981", bg: "#ecfdf5", border: "#6ee7b7" },
];

const DEFAULT_DEMANDAS = [
  { id: 1, titulo: "Revisar relatório mensal", descricao: "Verificar dados do mês de abril.", responsavel: "Ana Silva", status: "pendente", criador: "Admin", data: "2026-05-20" },
  { id: 2, titulo: "Atualizar planilha de clientes", descricao: "Incluir novos clientes da semana.", responsavel: "Bruno Costa", status: "andamento", criador: "Admin", data: "2026-05-19" },
  { id: 3, titulo: "Enviar proposta comercial", descricao: "Proposta para cliente XYZ.", responsavel: "Carla Dias", status: "concluido", criador: "Admin", data: "2026-05-18" },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [demandas, setDemandas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loginForm, setLoginForm] = useState({ name: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ titulo: "", descricao: "", responsavel: "", status: "pendente" });
  const [filterUser, setFilterUser] = useState("todos");
  const [dragId, setDragId] = useState(null);
  const [nextId, setNextId] = useState(100);

  // Load from storage on mount
  useEffect(() => {
    loadDemandas();
  }, []);

  const loadDemandas = async () => {
    setLoading(true);
    try {
      const result = await window.storage.get("kanban_demandas");
      const data = JSON.parse(result.value);
      setDemandas(data.demandas || DEFAULT_DEMANDAS);
      setNextId(data.nextId || 100);
    } catch {
      // First time: use defaults
      setDemandas(DEFAULT_DEMANDAS);
      setNextId(100);
    }
    setLoading(false);
  };

  const persist = async (newDemandas, newNextId) => {
    setSaving(true);
    try {
      await window.storage.set("kanban_demandas", JSON.stringify({ demandas: newDemandas, nextId: newNextId }), true);
    } catch (e) {
      console.error("Erro ao salvar:", e);
    }
    setSaving(false);
  };

  const updateDemandas = (fn) => {
    setDemandas(prev => {
      const updated = fn(prev);
      persist(updated, nextId);
      return updated;
    });
  };

  const login = () => {
    const u = USERS.find(u => u.name === loginForm.name && u.password === loginForm.password);
    if (u) { setCurrentUser(u); setLoginError(""); }
    else setLoginError("Usuário ou senha incorretos.");
  };

  const logout = () => setCurrentUser(null);

  const openNew = () => {
    setForm({ titulo: "", descricao: "", responsavel: currentUser.name, status: "pendente" });
    setModal("new");
  };

  const openEdit = (d) => {
    setForm({ titulo: d.titulo, descricao: d.descricao, responsavel: d.responsavel, status: d.status });
    setModal(d);
  };

  const saveModal = () => {
    if (!form.titulo.trim()) return;
    if (modal === "new") {
      const nid = nextId + 1;
      setNextId(nid);
      const nova = { id: nid, ...form, criador: currentUser.name, data: new Date().toISOString().slice(0,10) };
      setDemandas(prev => {
        const updated = [...prev, nova];
        persist(updated, nid);
        return updated;
      });
    } else {
      updateDemandas(prev => prev.map(d => d.id === modal.id ? { ...d, ...form } : d));
    }
    setModal(null);
  };

  const deleteDemanda = (id) => updateDemandas(prev => prev.filter(d => d.id !== id));
  const moveStatus = (id, status) => updateDemandas(prev => prev.map(d => d.id === id ? { ...d, status } : d));
  const onDrop = (colId) => { if (dragId) { moveStatus(dragId, colId); setDragId(null); } };

  const filtered = filterUser === "todos" ? demandas : demandas.filter(d => d.responsavel === filterUser);

  if (!currentUser) return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#1e3a8a,#3b82f6)", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"system-ui,sans-serif" }}>
      <div style={{ background:"#fff", borderRadius:16, padding:40, width:340, boxShadow:"0 20px 60px rgba(0,0,0,0.2)" }}>
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{ fontSize:36, marginBottom:8 }}>📋</div>
          <h2 style={{ margin:0, color:"#1e3a8a", fontSize:22 }}>Painel de Demandas</h2>
          <p style={{ margin:"6px 0 0", color:"#6b7280", fontSize:14 }}>Entre com sua conta</p>
        </div>
        <div style={{ marginBottom:14 }}>
          <label style={{ fontSize:13, color:"#374151", fontWeight:600 }}>Usuário</label>
          <select value={loginForm.name} onChange={e => setLoginForm(p=>({...p,name:e.target.value}))}
            style={{ width:"100%", marginTop:4, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box" }}>
            <option value="">Selecione...</option>
            {USERS.map(u => <option key={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div style={{ marginBottom:18 }}>
          <label style={{ fontSize:13, color:"#374151", fontWeight:600 }}>Senha</label>
          <input type="password" placeholder="Digite sua senha" value={loginForm.password}
            onChange={e => setLoginForm(p=>({...p,password:e.target.value}))}
            onKeyDown={e => e.key==="Enter" && login()}
            style={{ width:"100%", marginTop:4, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box" }} />
        </div>
        {loginError && <p style={{ color:"#ef4444", fontSize:13, marginBottom:14 }}>{loginError}</p>}
        <button onClick={login} style={{ width:"100%", padding:"12px", background:"#3b82f6", color:"#fff", border:"none", borderRadius:8, fontSize:15, fontWeight:700, cursor:"pointer" }}>
          Entrar
        </button>
        <div style={{ marginTop:20, padding:14, background:"#f3f4f6", borderRadius:8, fontSize:12, color:"#6b7280" }}>
          <strong>Contas:</strong><br/>
          Admin / admin123<br/>
          Ana Silva / ana123<br/>
          Bruno Costa / bruno123<br/>
          Carla Dias / carla123
        </div>
      </div>
    </div>
  );

  if (loading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"system-ui,sans-serif", color:"#6b7280" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:36, marginBottom:12 }}>⏳</div>
        <p>Carregando demandas...</p>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#f1f5f9", fontFamily:"system-ui,sans-serif" }}>
      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#1e3a8a,#3b82f6)", padding:"14px 24px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:22 }}>📋</span>
          <span style={{ color:"#fff", fontWeight:700, fontSize:18 }}>Painel de Demandas</span>
          {saving && <span style={{ background:"rgba(255,255,255,0.2)", color:"#fff", borderRadius:20, padding:"2px 10px", fontSize:12 }}>💾 Salvando...</span>}
          {!saving && <span style={{ background:"rgba(255,255,255,0.15)", color:"#bfdbfe", borderRadius:20, padding:"2px 10px", fontSize:12 }}>✅ Salvo</span>}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ color:"#bfdbfe", fontSize:14 }}>Olá, <strong style={{color:"#fff"}}>{currentUser.name}</strong></span>
          <button onClick={logout} style={{ background:"rgba(255,255,255,0.15)", color:"#fff", border:"none", borderRadius:6, padding:"6px 14px", cursor:"pointer", fontSize:13 }}>Sair</button>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ padding:"16px 24px", display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
        <button onClick={openNew} style={{ background:"#3b82f6", color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontWeight:700, fontSize:14, cursor:"pointer" }}>
          + Nova Demanda
        </button>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginLeft:"auto" }}>
          <span style={{ fontSize:13, color:"#6b7280" }}>Filtrar por:</span>
          <select value={filterUser} onChange={e=>setFilterUser(e.target.value)}
            style={{ padding:"8px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:13 }}>
            <option value="todos">Todos</option>
            {USERS.filter(u=>u.role==="member").map(u=><option key={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>

      {/* Kanban */}
      <div style={{ padding:"0 24px 32px", display:"flex", gap:16, overflowX:"auto" }}>
        {COLUMNS.map(col => {
          const cards = filtered.filter(d => d.status === col.id);
          return (
            <div key={col.id}
              onDragOver={e=>e.preventDefault()}
              onDrop={()=>onDrop(col.id)}
              style={{ flex:"1 1 280px", minWidth:260, background:col.bg, border:`2px solid ${col.border}`, borderRadius:12, padding:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                <div style={{ width:10, height:10, borderRadius:"50%", background:col.color }}/>
                <span style={{ fontWeight:700, color:col.color, fontSize:15 }}>{col.label}</span>
                <span style={{ marginLeft:"auto", background:col.color, color:"#fff", borderRadius:20, padding:"1px 9px", fontSize:12, fontWeight:700 }}>{cards.length}</span>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {cards.map(d => (
                  <div key={d.id} draggable
                    onDragStart={()=>setDragId(d.id)}
                    style={{ background:"#fff", borderRadius:10, padding:14, boxShadow:"0 2px 8px rgba(0,0,0,0.08)", cursor:"grab", borderLeft:`4px solid ${col.color}` }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <span style={{ fontWeight:700, color:"#1e293b", fontSize:14, flex:1 }}>{d.titulo}</span>
                      <div style={{ display:"flex", gap:4, marginLeft:8 }}>
                        <button onClick={()=>openEdit(d)} style={{ background:"#f1f5f9", border:"none", borderRadius:6, padding:"3px 7px", cursor:"pointer", fontSize:12 }}>✏️</button>
                        {(currentUser.role==="admin" || d.criador===currentUser.name) &&
                          <button onClick={()=>deleteDemanda(d.id)} style={{ background:"#fef2f2", border:"none", borderRadius:6, padding:"3px 7px", cursor:"pointer", fontSize:12 }}>🗑️</button>}
                      </div>
                    </div>
                    {d.descricao && <p style={{ margin:"6px 0 8px", color:"#64748b", fontSize:13, lineHeight:1.4 }}>{d.descricao}</p>}
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:8 }}>
                      <span style={{ background:"#e0f2fe", color:"#0369a1", borderRadius:20, padding:"2px 10px", fontSize:12, fontWeight:600 }}>👤 {d.responsavel}</span>
                      <span style={{ color:"#94a3b8", fontSize:11 }}>{d.data}</span>
                    </div>
                    <div style={{ display:"flex", gap:6, marginTop:10 }}>
                      {COLUMNS.filter(c=>c.id!==col.id).map(c=>(
                        <button key={c.id} onClick={()=>moveStatus(d.id,c.id)}
                          style={{ flex:1, background:c.bg, color:c.color, border:`1px solid ${c.border}`, borderRadius:6, padding:"4px 0", fontSize:11, fontWeight:600, cursor:"pointer" }}>
                          → {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {cards.length===0 && <div style={{ textAlign:"center", color:"#94a3b8", fontSize:13, padding:"20px 0" }}>Nenhuma demanda</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {modal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100 }}>
          <div style={{ background:"#fff", borderRadius:16, padding:32, width:400, maxWidth:"90vw", boxShadow:"0 20px 60px rgba(0,0,0,0.3)" }}>
            <h3 style={{ margin:"0 0 20px", color:"#1e293b" }}>{modal==="new" ? "Nova Demanda" : "Editar Demanda"}</h3>
            <label style={{ fontSize:13, fontWeight:600, color:"#374151" }}>Título *</label>
            <input value={form.titulo} onChange={e=>setForm(p=>({...p,titulo:e.target.value}))}
              placeholder="Título da demanda"
              style={{ width:"100%", marginTop:4, marginBottom:12, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box" }} />
            <label style={{ fontSize:13, fontWeight:600, color:"#374151" }}>Descrição</label>
            <textarea value={form.descricao} onChange={e=>setForm(p=>({...p,descricao:e.target.value}))}
              placeholder="Descreva a demanda..."
              rows={3}
              style={{ width:"100%", marginTop:4, marginBottom:12, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box", resize:"vertical" }} />
            <label style={{ fontSize:13, fontWeight:600, color:"#374151" }}>Responsável</label>
            <select value={form.responsavel} onChange={e=>setForm(p=>({...p,responsavel:e.target.value}))}
              style={{ width:"100%", marginTop:4, marginBottom:12, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box" }}>
              {USERS.map(u=><option key={u.id}>{u.name}</option>)}
            </select>
            <label style={{ fontSize:13, fontWeight:600, color:"#374151" }}>Status</label>
            <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}
              style={{ width:"100%", marginTop:4, marginBottom:20, padding:"10px 12px", borderRadius:8, border:"1.5px solid #d1d5db", fontSize:14, boxSizing:"border-box" }}>
              {COLUMNS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={()=>setModal(null)} style={{ flex:1, padding:"11px", background:"#f1f5f9", color:"#64748b", border:"none", borderRadius:8, fontSize:14, fontWeight:600, cursor:"pointer" }}>Cancelar</button>
              <button onClick={saveModal} style={{ flex:1, padding:"11px", background:"#3b82f6", color:"#fff", border:"none", borderRadius:8, fontSize:14, fontWeight:700, cursor:"pointer" }}>Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
