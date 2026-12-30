import { useEffect, useMemo, useState } from 'react';
import {
  loadMinis,
  saveMinis,
  isLogged,
  login,
  logout,
  fileToDataUrl,
  brl,
  createWhatsAppOrderUrl,
} from './store';

const empty = { title: '', army: '', price: '', image: '', description: '' };

export default function App() {
  const [minis, setMinis] = useState(loadMinis);
  const [admin, setAdmin] = useState(isLogged);
  const [showLogin, setShowLogin] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [query, setQuery] = useState('');
  const [selectedArmy, setSelectedArmy] = useState('Todos');

  useEffect(() => {
    saveMinis(minis);
  }, [minis]);

  const armies = useMemo(
    () => ['Todos', ...new Set(minis.map((m) => m.army).filter(Boolean))],
    [minis]
  );

  const filtered = minis.filter((m) => {
    const matchesArmy = selectedArmy === 'Todos' || m.army === selectedArmy;
    const q = query.toLowerCase();
    const matchesQuery =
      (m.title || '').toLowerCase().includes(q) ||
      (m.army || '').toLowerCase().includes(q);
    return matchesArmy && matchesQuery;
  });

  const upsert = (data) => {
    setMinis((list) =>
      data.id
        ? list.map((m) => (m.id === data.id ? data : m))
        : [{ ...data, id: crypto.randomUUID() }, ...list]
    );
    setEditing(null);
  };

  const remove = (id) => {
    if (confirm('Excluir esta miniatura?')) {
      setMinis((l) => l.filter((m) => m.id !== id));
    }
  };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="logo">◆</span> GCC <span>Minis</span>
        </div>
        <div className="actions">
          {admin ? (
            <>
              <span className="badge">Admin</span>
              <button
                id="btn-new"
                className="btn primary"
                onClick={() => setEditing(empty)}
              >
                + Nova miniatura
              </button>
              <button
                id="btn-logout"
                className="btn ghost"
                onClick={() => {
                  logout();
                  setAdmin(false);
                }}
              >
                Sair
              </button>
            </>
          ) : (
            <button
              id="btn-login"
              className="btn ghost"
              onClick={() => setShowLogin(true)}
            >
              Entrar como admin
            </button>
          )}
        </div>
      </header>

      <main>
        <section className="hero">
          <h1>
            GCC <span className="grad">Minis</span>
          </h1>
          <p>
            Catálogo de miniaturas colecionáveis. Configure pintura e montagem diretamente no card e peça pelo WhatsApp!
          </p>
          <div className="filters">
            <input
              id="search"
              placeholder="Buscar por título ou exército..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="chips">
              {armies.map((a) => (
                <button
                  key={a}
                  className={`chip ${a === selectedArmy ? 'active' : ''}`}
                  onClick={() => setSelectedArmy(a)}
                >
                  {a === 'Todos' ? '⚔️ Todos os Exércitos' : `🛡️ ${a}`}
                </button>
              ))}
            </div>
          </div>
        </section>

        {filtered.length === 0 ? (
          <p className="empty">Nenhuma miniatura encontrada para esse filtro.</p>
        ) : (
          <section className="grid">
            {filtered.map((m, i) => (
              <MiniCard
                key={m.id}
                mini={m}
                index={i}
                admin={admin}
                onEdit={setEditing}
                onDelete={remove}
                onPreview={setViewing}
              />
            ))}
          </section>
        )}
      </main>

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={() => {
            setAdmin(true);
            setShowLogin(false);
          }}
        />
      )}
      {editing && (
        <EditModal initial={editing} onClose={() => setEditing(null)} onSave={upsert} />
      )}
      {viewing && <ViewModal mini={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function MiniCard({ mini, index, admin, onEdit, onDelete, onPreview }) {
  const [painted, setPainted] = useState(false);
  const [assembled, setAssembled] = useState(true);

  const whatsAppUrl = createWhatsAppOrderUrl({
    title: mini.title,
    army: mini.army,
    price: mini.price,
    painted,
    assembled,
  });

  return (
    <article className="card" style={{ animationDelay: `${index * 40}ms` }}>
      <div className="thumb" onClick={() => onPreview(mini)} title="Clique para ampliar">
        {mini.image ? (
          <img src={mini.image} alt={mini.title} />
        ) : (
          <div className="noimg">Sem imagem</div>
        )}
        {mini.army && <span className="tag">{mini.army}</span>}
      </div>

      <div className="body">
        <div className="card-top-info">
          <small className="army-label">{mini.army || 'Geral'}</small>
          <strong className="price">{brl(mini.price)}</strong>
        </div>

        <h3 className="card-title" onClick={() => onPreview(mini)} title="Ver detalhes">
          {mini.title}
        </h3>

        {/* Opções preenchidas pelo usuário */}
        <div className="card-options">
          <div className="card-opt-row">
            <span className="opt-label">Pintura:</span>
            <div className="opt-pills">
              <button
                type="button"
                className={`opt-pill ${!painted ? 'active' : ''}`}
                onClick={() => setPainted(false)}
              >
                Sem pintura
              </button>
              <button
                type="button"
                className={`opt-pill ${painted ? 'active' : ''}`}
                onClick={() => setPainted(true)}
              >
                🎨 Pintada
              </button>
            </div>
          </div>

          <div className="card-opt-row">
            <span className="opt-label">Montagem:</span>
            <div className="opt-pills">
              <button
                type="button"
                className={`opt-pill ${!assembled ? 'active' : ''}`}
                onClick={() => setAssembled(false)}
              >
                Desmontada
              </button>
              <button
                type="button"
                className={`opt-pill ${assembled ? 'active' : ''}`}
                onClick={() => setAssembled(true)}
              >
                ⚙️ Montada
              </button>
            </div>
          </div>
        </div>

        {/* Apenas o botão de pedir pelo whatsapp no card */}
        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-whatsapp-card"
        >
          <span>💬 Pedir pelo WhatsApp</span>
        </a>
      </div>

      {admin && (
        <div className="admin-bar" onClick={(e) => e.stopPropagation()}>
          <button className="btn sm" onClick={() => onEdit(mini)}>
            Editar
          </button>
          <button className="btn sm danger" onClick={() => onDelete(mini.id)}>
            Excluir
          </button>
        </div>
      )}
    </article>
  );
}

function Modal({ children, onClose, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div
        className={`modal ${wide ? 'wide' : ''}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="close" onClick={onClose} aria-label="Fechar">
          ×
        </button>
        {children}
      </div>
    </div>
  );
}

function LoginModal({ onClose, onSuccess }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    login(u, p) ? onSuccess() : setErr('Usuário ou senha inválidos');
  };
  return (
    <Modal onClose={onClose}>
      <h2>Acesso administrador</h2>
      <form onSubmit={submit} className="form">
        <label>
          Usuário
          <input
            id="login-user"
            value={u}
            onChange={(e) => setU(e.target.value)}
            autoFocus
          />
        </label>
        <label>
          Senha
          <input
            id="login-pass"
            type="password"
            value={p}
            onChange={(e) => setP(e.target.value)}
          />
        </label>
        {err && <p className="error">{err}</p>}
        <button id="login-submit" className="btn primary full">
          Entrar
        </button>
      </form>
    </Modal>
  );
}

function EditModal({ initial, onClose, onSave }) {
  const [f, setF] = useState(initial);
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      setF((s) => ({ ...s, image: '' }));
      const url = await fileToDataUrl(file);
      setF((s) => ({ ...s, image: url }));
    } finally {
      setLoading(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return alert('Informe o título da miniatura');
    if (!f.army.trim()) return alert('Informe o exército');
    onSave({
      ...f,
      price: Number(f.price) || 0,
    });
  };

  return (
    <Modal onClose={onClose} wide>
      <h2>{initial.id ? 'Editar miniatura' : 'Nova miniatura'}</h2>
      <form onSubmit={submit} className="form two">
        <div className="upload">
          <label className="drop">
            {f.image ? (
              <img src={f.image} alt="preview" />
            ) : (
              <span>{loading ? 'Processando...' : 'Clique para enviar imagem'}</span>
            )}
            <input
              id="file-input"
              type="file"
              accept="image/*"
              onChange={onFile}
              hidden
            />
          </label>
          <input
            placeholder="...ou cole a URL de uma imagem"
            value={f.image && f.image.startsWith('data:') ? '' : f.image || ''}
            onChange={set('image')}
          />
          {f.image && (
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => setF({ ...f, image: '' })}
            >
              Remover imagem
            </button>
          )}
        </div>
        <div className="fields">
          <label>
            Título da miniatura *
            <input
              id="f-title"
              placeholder="ex: Comandante de Infantaria"
              value={f.title}
              onChange={set('title')}
              autoFocus
            />
          </label>
          <div className="pair">
            <label>
              Exército *
              <input
                id="f-army"
                placeholder="ex: Space Marines, Orks, Necrons..."
                value={f.army}
                onChange={set('army')}
              />
            </label>
            <label>
              Preço base (R$) *
              <input
                id="f-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={f.price}
                onChange={set('price')}
              />
            </label>
          </div>
          <label>
            Descrição
            <textarea
              id="f-desc"
              rows="3"
              placeholder="Detalhes sobre a peça, escala, material..."
              value={f.description || ''}
              onChange={set('description')}
            />
          </label>
          <div className="pair">
            <button type="button" className="btn ghost" onClick={onClose}>
              Cancelar
            </button>
            <button id="f-save" className="btn primary">
              Salvar miniatura
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function ViewModal({ mini, onClose }) {
  // Opções preenchidas pelo usuário
  const [painted, setPainted] = useState(false);
  const [assembled, setAssembled] = useState(true);
  const [copied, setCopied] = useState(false);

  const paintedText = painted ? 'Sim (Pintada)' : 'Não (Resina crua / Primer)';
  const assembledText = assembled ? 'Sim (Montada)' : 'Não (Kit desmontado)';

  const whatsappUrl = createWhatsAppOrderUrl({
    title: mini.title,
    army: mini.army,
    price: mini.price,
    painted,
    assembled,
  });

  const orderSummary = `*Pedido GCC Minis:*\n• Título: ${mini.title}\n• Exército: ${mini.army}\n• Preço Base: ${brl(mini.price)}\n• Pintada: ${paintedText}\n• Montada: ${assembledText}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(orderSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal onClose={onClose} wide>
      <div className="view">
        <div className="view-media">
          {mini.image ? (
            <img src={mini.image} alt={mini.title} />
          ) : (
            <div className="noimg big">Sem imagem</div>
          )}
          <div className="view-badges">
            <span className="badge-army">🛡️ {mini.army || 'Exército Geral'}</span>
            <span className={`badge-state ${painted ? 'is-active' : ''}`}>
              {painted ? '🎨 Pintada' : '🖌️ Sem Pintura'}
            </span>
            <span className={`badge-state ${assembled ? 'is-active' : ''}`}>
              {assembled ? '⚙️ Montada' : '🧩 Desmontada'}
            </span>
          </div>
        </div>

        <div className="view-info">
          <small className="army-sub">{mini.army}</small>
          <h2>{mini.title}</h2>
          <p className="price big">{brl(mini.price)}</p>

          {mini.description && <p className="muted desc">{mini.description}</p>}

          <div className="user-customization">
            <h3>Opções do Usuário</h3>
            <p className="custom-subtitle">
              Preencha como você deseja receber esta miniatura:
            </p>

            {/* Opção: Pintado ou não */}
            <div className="option-row">
              <div className="option-info">
                <strong>Pintura</strong>
                <span>Deseja a peça pintada?</span>
              </div>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-btn ${!painted ? 'selected' : ''}`}
                  onClick={() => setPainted(false)}
                >
                  Não pintada
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${painted ? 'selected' : ''}`}
                  onClick={() => setPainted(true)}
                >
                  🎨 Pintada
                </button>
              </div>
            </div>

            {/* Opção: Montado ou não */}
            <div className="option-row">
              <div className="option-info">
                <strong>Montagem</strong>
                <span>Deseja a peça montada?</span>
              </div>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-btn ${!assembled ? 'selected' : ''}`}
                  onClick={() => setAssembled(false)}
                >
                  🧩 Desmontada
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${assembled ? 'selected' : ''}`}
                  onClick={() => setAssembled(true)}
                >
                  ⚙️ Montada
                </button>
              </div>
            </div>

            {/* Resumo preenchido pelo usuário */}
            <div className="summary-card">
              <div className="summary-header">
                <span>Resumo da Configuração</span>
                <span className="summary-tag">Personalizado</span>
              </div>
              <ul className="summary-list">
                <li>
                  <span className="s-label">Exército:</span>
                  <span className="s-val">{mini.army}</span>
                </li>
                <li>
                  <span className="s-label">Pintura:</span>
                  <span className={`s-val ${painted ? 'highlight' : ''}`}>
                    {paintedText}
                  </span>
                </li>
                <li>
                  <span className="s-label">Montagem:</span>
                  <span className={`s-val ${assembled ? 'highlight' : ''}`}>
                    {assembledText}
                  </span>
                </li>
              </ul>
            </div>

            <div className="order-actions">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn primary full btn-order"
              >
                <span>💬 Fazer Pedido no WhatsApp</span>
              </a>
              <button
                type="button"
                className="btn ghost full"
                onClick={copyToClipboard}
              >
                {copied ? '✓ Especificações copiadas!' : '📋 Copiar Resumo do Pedido'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

