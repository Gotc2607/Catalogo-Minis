import { useEffect, useMemo, useState } from 'react';
import {
  SQUADS,
  DEFAULT_UNIT_BASE_PRICE,
  loadMinis,
  saveMinis,
  resetMinisToJson,
  isLogged,
  login,
  logout,
  fileToDataUrl,
  brl,
  getSpecAddons,
  calculateMiniPrice,
  formatMiniType,
  createWhatsAppContactUrl,
} from './store';

const emptyMini = {
  title: '',
  squad: SQUADS[0]?.nome || 'Esquadrão 1',
  type: 'unitaria',
  quantity: 1,
  size: '32mm',
  basePrice: DEFAULT_UNIT_BASE_PRICE,
  stock: 5,
  image: '',
  description: '',
};

export default function App() {
  const [minis, setMinis] = useState(loadMinis);
  const [admin, setAdmin] = useState(isLogged);
  const [showLogin, setShowLogin] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expandedMini, setExpandedMini] = useState(null);
  const [selectedSquad, setSelectedSquad] = useState('Todos');
  const [selectedType, setSelectedType] = useState('todos');
  const [query, setQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    saveMinis(minis);
  }, [minis]);

  const squadList = useMemo(() => {
    const names = new Set(SQUADS.map((s) => s.nome));
    minis.forEach((m) => {
      if (m.squad) names.add(m.squad);
    });
    return Array.from(names).sort((a, b) =>
      a.localeCompare(b, 'pt-BR', { numeric: true })
    );
  }, [minis]);

  const squadCounts = useMemo(() => {
    const counts = { Todos: minis.length };
    for (const name of squadList) counts[name] = 0;
    for (const m of minis) {
      counts[m.squad] = (counts[m.squad] || 0) + 1;
    }
    return counts;
  }, [minis, squadList]);

  const activeSquadMeta = useMemo(
    () => SQUADS.find((s) => s.nome === selectedSquad) || null,
    [selectedSquad]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return minis.filter((m) => {
      const matchesSquad = selectedSquad === 'Todos' || m.squad === selectedSquad;
      const matchesType = selectedType === 'todos' || m.type === selectedType;
      const matchesQuery =
        !q ||
        (m.title || '').toLowerCase().includes(q) ||
        (m.squad || '').toLowerCase().includes(q) ||
        (m.size || '').toLowerCase().includes(q);
      return matchesSquad && matchesType && matchesQuery;
    });
  }, [minis, selectedSquad, selectedType, query]);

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
      if (expandedMini?.id === id) setExpandedMini(null);
    }
  };

  const handleResetJson = () => {
    if (confirm('Restaurar o catálogo a partir dos arquivos JSON dos esquadrões?')) {
      setMinis(resetMinisToJson());
    }
  };

  const handleSelectSquad = (squadName) => {
    setSelectedSquad(squadName);
    setSidebarOpen(false);
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn ghost sm mobile-menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Abrir filtro de esquadrões"
          >
            ☰ Esquadrões
          </button>
          <div className="brand">
            <span className="logo">◆</span> GCC <span>Minis</span>
          </div>
        </div>

        <div className="actions">
          {admin ? (
            <>
              <span className="badge">Admin</span>
              <button
                id="btn-new"
                className="btn primary sm"
                onClick={() => setEditing(emptyMini)}
              >
                + Nova miniatura
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={handleResetJson}
                title="Recarregar produtos dos arquivos JSON"
              >
                Restaurar JSON
              </button>
              <button
                id="btn-logout"
                className="btn ghost sm"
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
              className="btn ghost sm"
              onClick={() => setShowLogin(true)}
            >
              Entrar como admin
            </button>
          )}
        </div>
      </header>

      <div className="catalog-shell">
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-section">
            <div className="sidebar-head">
              <h2>Esquadrões</h2>
              <button
                type="button"
                className="sidebar-close"
                onClick={() => setSidebarOpen(false)}
                aria-label="Fechar sidebar"
              >
                ×
              </button>
            </div>

            <nav className="squad-nav" aria-label="Filtro por esquadrão">
              <button
                type="button"
                className={`squad-item ${selectedSquad === 'Todos' ? 'active' : ''}`}
                onClick={() => handleSelectSquad('Todos')}
              >
                <span className="squad-name">⚔️ Todos os Esquadrões</span>
                <span className="squad-count">{squadCounts.Todos || 0}</span>
              </button>

              {squadList.map((squadName) => (
                <button
                  key={squadName}
                  type="button"
                  className={`squad-item ${selectedSquad === squadName ? 'active' : ''}`}
                  onClick={() => handleSelectSquad(squadName)}
                >
                  <span className="squad-name">🛡️ {squadName}</span>
                  <span className="squad-count">{squadCounts[squadName] || 0}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="sidebar-section">
            <h3 className="sidebar-subheading">Tipo de Produto</h3>
            <div className="type-filter-list">
              {[
                { id: 'todos', label: 'Todos os tipos' },
                { id: 'unitaria', label: 'Miniatura Unitária' },
                { id: 'conjunto', label: 'Conjunto de Minis' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`type-pill ${selectedType === opt.id ? 'active' : ''}`}
                  onClick={() => setSelectedType(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-note">
            <strong>Catálogo GCC Minis</strong>
            <p>
              Clique em qualquer miniatura para expandir, escolher montagem e pintura e
              entrar em contato pelo WhatsApp.
            </p>
          </div>
        </aside>

        <main className="catalog-main">
          <section className="catalog-header">
            <div>
              <span className="eyebrow">Catálogo de Miniaturas</span>
              <h1>
                {selectedSquad === 'Todos' ? (
                  <>
                    Todos os <span className="grad">Esquadrões</span>
                  </>
                ) : (
                  <span className="grad">{selectedSquad}</span>
                )}
              </h1>
              <p className="catalog-subtitle">
                {activeSquadMeta?.descricao ||
                  'Selecione uma miniatura para ver os detalhes, escolher as especificações e solicitar pelo WhatsApp.'}
              </p>
            </div>

            <div className="search-wrap">
              <input
                id="search"
                type="search"
                placeholder="Buscar miniatura, esquadrão ou tamanho..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <span className="result-count">
                {filtered.length}{' '}
                {filtered.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
              </span>
            </div>
          </section>

          {filtered.length === 0 ? (
            <div className="empty">
              <p>Nenhuma miniatura encontrada para esse filtro.</p>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  setSelectedSquad('Todos');
                  setSelectedType('todos');
                  setQuery('');
                }}
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <section className="grid">
              {filtered.map((m, i) => (
                <MiniCard
                  key={m.id}
                  mini={m}
                  index={i}
                  admin={admin}
                  onExpand={setExpandedMini}
                  onEdit={setEditing}
                  onDelete={remove}
                />
              ))}
            </section>
          )}
        </main>
      </div>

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
        <EditModal
          initial={editing}
          squads={squadList}
          onClose={() => setEditing(null)}
          onSave={upsert}
        />
      )}

      {expandedMini && (
        <ExpandedMiniCard
          mini={expandedMini}
          onClose={() => setExpandedMini(null)}
        />
      )}
    </>
  );
}

function MiniCard({ mini, index, admin, onExpand, onEdit, onDelete }) {
  const basePrice = calculateMiniPrice(mini, { assembled: false, painted: false });

  return (
    <article
      className="card"
      style={{ animationDelay: `${index * 35}ms` }}
      onClick={() => onExpand(mini)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onExpand(mini);
        }
      }}
      aria-label={`Ver e configurar ${mini.title}`}
    >
      <div className="thumb">
        {mini.image ? (
          <img src={mini.image} alt={mini.title} loading="lazy" />
        ) : (
          <div className="noimg">Sem imagem</div>
        )}
        <span className="tag">{mini.squad}</span>
        <span className={`tag-type ${mini.type}`}>
          {mini.type === 'conjunto' ? `Conjunto (${mini.quantity})` : 'Unitária'}
        </span>
      </div>

      <div className="body">
        <div className="card-meta-row">
          <small className="size-label">Escala {mini.size}</small>
          <small className="stock-label">
            {mini.stock > 0 ? `${mini.stock} em estoque` : 'Sob encomenda'}
          </small>
        </div>

        <h3 className="card-title">{mini.title}</h3>

        <div className="card-price-footer">
          <div>
            <span className="price-prefix">A partir de</span>
            <strong className="price">{brl(basePrice)}</strong>
          </div>
          <span className="expand-hint">Configurar →</span>
        </div>
      </div>

      {admin && (
        <div className="admin-bar" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn sm"
            onClick={() => onEdit(mini)}
          >
            Editar
          </button>
          <button
            type="button"
            className="btn sm danger"
            onClick={() => onDelete(mini.id)}
          >
            Excluir
          </button>
        </div>
      )}
    </article>
  );
}

function ExpandedMiniCard({ mini, onClose }) {
  // Por padrão inicia desmontada e sem pintura (R$ 30,00 para unitária)
  const [assembled, setAssembled] = useState(false);
  const [painted, setPainted] = useState(false);
  const [copied, setCopied] = useState(false);

  const addons = getSpecAddons(mini);
  const finalPrice = calculateMiniPrice(mini, { assembled, painted });
  const typeText = formatMiniType(mini);

  const whatsappUrl = createWhatsAppContactUrl({
    mini,
    assembled,
    painted,
  });

  const messagePreview =
    `Produto: ${mini.title} (${mini.squad})\n` +
    `Tipo: ${typeText} • Tamanho: ${mini.size}\n` +
    `Montagem: ${assembled ? 'Montada' : 'Desmontada'}\n` +
    `Pintura: ${painted ? 'Pintada' : 'Sem pintura'}\n` +
    `Preço estimado: ${brl(finalPrice)}`;

  const copySummary = () => {
    navigator.clipboard?.writeText(messagePreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <Modal onClose={onClose} wide>
      <div className="expanded-card">
        <div className="view-media">
          {mini.image ? (
            <img src={mini.image} alt={mini.title} />
          ) : (
            <div className="noimg big">Sem imagem</div>
          )}

          <div className="spec-chips">
            <span className="spec-chip accent">🛡️ {mini.squad}</span>
            <span className="spec-chip">📦 {typeText}</span>
            <span className="spec-chip">📏 {mini.size}</span>
            <span className="spec-chip">
              {mini.stock > 0 ? `✓ Estoque: ${mini.stock}` : '⏳ Sob encomenda'}
            </span>
          </div>
        </div>

        <div className="view-info">
          <small className="army-sub">{mini.squad}</small>
          <h2>{mini.title}</h2>

          <div className="dynamic-price-box">
            <span className="dynamic-price-label">Preço com as especificações:</span>
            <p className="price big">{brl(finalPrice)}</p>
          </div>

          {mini.description && <p className="muted desc">{mini.description}</p>}

          <div className="user-customization">
            <h3>Escolha as especificações</h3>
            <p className="custom-subtitle">
              As combinações abaixo atualizam o valor da miniatura automaticamente.
            </p>

            <div className="option-block">
              <div className="option-header">
                <strong>Montagem</strong>
                <span className="option-sub">Como deseja receber a peça?</span>
              </div>
              <div className="spec-choice-grid">
                <button
                  type="button"
                  className={`spec-choice ${!assembled ? 'selected' : ''}`}
                  onClick={() => setAssembled(false)}
                >
                  <span className="choice-title">🧩 Desmontada</span>
                  <span className="choice-delta">Preço base</span>
                </button>
                <button
                  type="button"
                  className={`spec-choice ${assembled ? 'selected' : ''}`}
                  onClick={() => setAssembled(true)}
                >
                  <span className="choice-title">⚙️ Montada</span>
                  <span className="choice-delta">+ {brl(addons.assembly)}</span>
                </button>
              </div>
            </div>

            <div className="option-block">
              <div className="option-header">
                <strong>Pintura</strong>
                <span className="option-sub">Deseja pintura profissional?</span>
              </div>
              <div className="spec-choice-grid">
                <button
                  type="button"
                  className={`spec-choice ${!painted ? 'selected' : ''}`}
                  onClick={() => setPainted(false)}
                >
                  <span className="choice-title">🖌️ Sem pintura</span>
                  <span className="choice-delta">Preço base</span>
                </button>
                <button
                  type="button"
                  className={`spec-choice ${painted ? 'selected' : ''}`}
                  onClick={() => setPainted(true)}
                >
                  <span className="choice-title">🎨 Pintada</span>
                  <span className="choice-delta">+ {brl(addons.painting)}</span>
                </button>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-header">
                <span>Resumo da Escolha</span>
                <span className="summary-tag">Catálogo</span>
              </div>
              <ul className="summary-list">
                <li>
                  <span className="s-label">Base ({typeText}, desmontada):</span>
                  <span className="s-val">{brl(mini.basePrice)}</span>
                </li>
                <li>
                  <span className="s-label">Montagem ({assembled ? 'Montada' : 'Desmontada'}):</span>
                  <span className={`s-val ${assembled ? 'highlight' : ''}`}>
                    {assembled ? `+ ${brl(addons.assembly)}` : 'Incluso'}
                  </span>
                </li>
                <li>
                  <span className="s-label">Pintura ({painted ? 'Pintada' : 'Sem pintura'}):</span>
                  <span className={`s-val ${painted ? 'highlight' : ''}`}>
                    {painted ? `+ ${brl(addons.painting)}` : 'Incluso'}
                  </span>
                </li>
                <li className="summary-total">
                  <span>Total estimado</span>
                  <strong>{brl(finalPrice)}</strong>
                </li>
              </ul>
            </div>

            <div className="order-actions">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-whatsapp-card btn-contact-lg"
              >
                <span>💬 Entrar em contato pelo WhatsApp</span>
              </a>
              <button
                type="button"
                className="btn ghost full sm"
                onClick={copySummary}
              >
                {copied ? '✓ Especificações copiadas!' : '📋 Copiar especificações'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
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
        <button
          type="button"
          className="close"
          onClick={onClose}
          aria-label="Fechar"
        >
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
    if (login(u, p)) {
      onSuccess();
    } else {
      setErr('Usuário ou senha inválidos');
    }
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

function EditModal({ initial, squads, onClose, onSave }) {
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
    if (!f.squad.trim()) return alert('Informe o esquadrão');
    const isSet = f.type === 'conjunto';
    onSave({
      ...f,
      type: isSet ? 'conjunto' : 'unitaria',
      quantity: isSet ? Math.max(2, Number(f.quantity) || 2) : 1,
      basePrice: Number(f.basePrice) || DEFAULT_UNIT_BASE_PRICE,
      stock: Math.max(0, Number(f.stock) || 0),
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
            Nome da miniatura *
            <input
              id="f-title"
              placeholder="ex: Soldado de Vanguarda"
              value={f.title}
              onChange={set('title')}
              autoFocus
            />
          </label>

          <div className="pair">
            <label>
              Esquadrão *
              <input
                id="f-squad"
                list="squad-options"
                placeholder="ex: Esquadrão 1"
                value={f.squad}
                onChange={set('squad')}
              />
              <datalist id="squad-options">
                {squads.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>

            <label>
              Tipo *
              <select
                id="f-type"
                value={f.type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setF((prev) => ({
                    ...prev,
                    type: nextType,
                    quantity: nextType === 'conjunto' ? Math.max(2, Number(prev.quantity) || 3) : 1,
                  }));
                }}
              >
                <option value="unitaria">Miniatura Unitária</option>
                <option value="conjunto">Conjunto de Minis</option>
              </select>
            </label>
          </div>

          <div className="trio">
            <label>
              Preço base (R$) *
              <input
                id="f-price"
                type="number"
                step="0.01"
                min="0"
                value={f.basePrice}
                onChange={set('basePrice')}
              />
            </label>
            <label>
              Tamanho *
              <input
                id="f-size"
                placeholder="ex: 32mm"
                value={f.size}
                onChange={set('size')}
              />
            </label>
            <label>
              Estoque
              <input
                id="f-stock"
                type="number"
                min="0"
                value={f.stock}
                onChange={set('stock')}
              />
            </label>
          </div>

          {f.type === 'conjunto' && (
            <label>
              Quantidade de minis no conjunto
              <input
                id="f-qty"
                type="number"
                min="2"
                value={f.quantity}
                onChange={set('quantity')}
              />
            </label>
          )}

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
