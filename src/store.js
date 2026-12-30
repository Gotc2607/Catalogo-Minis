// Persistência local (localStorage). Troque por uma API/backend quando quiser.
const KEY = 'minis_catalog_v2';
const LEGACY_KEY = 'minis_catalog_v1';
const AUTH_KEY = 'minis_admin_session';

// Credenciais do administrador — altere aqui.
export const ADMIN = { user: 'admin', pass: 'admin123' };

const seed = [
  {
    id: 'mini-1',
    title: 'Comandante de Vanguarda Primaris',
    army: 'Space Marines',
    price: 139.9,
    description: 'Miniatura detalhada em resina de alta resolução, ideal para wargames e RPG.',
    image: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=800',
  },
  {
    id: 'mini-2',
    title: 'Chefe de Guerra Brutal',
    army: 'Orks',
    price: 119.5,
    description: 'Imponente líder de infantaria com armas pesadas e armadura improvisada.',
    image: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=800',
  },
  {
    id: 'mini-3',
    title: 'Lorde Necron Dinástico',
    army: 'Necrons',
    price: 129.0,
    description: 'Guerreiro imortal com foice energética e orbe da ressurreição.',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800',
  },
  {
    id: 'mini-4',
    title: 'Guardião Dracônico de Athel',
    army: 'Elfos Silvestres',
    price: 94.9,
    description: 'Batedor ágil com capa vegetal e arco recurvo de longo alcance.',
    image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800',
  },
];

export function loadMinis() {
  try {
    const raw = localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list.map((item) => ({
          ...item,
          title: item.title || item.name || 'Miniatura sem título',
          army: item.army || item.category || 'Geral',
        }));
      }
    }
  } catch { /* ignore */ }
  return seed;
}

export function saveMinis(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    alert('Armazenamento cheio. Use imagens menores.');
    return false;
  }
}

export const isLogged = () => sessionStorage.getItem(AUTH_KEY) === '1';
export const login = (u, p) => {
  const ok = u === ADMIN.user && p === ADMIN.pass;
  if (ok) sessionStorage.setItem(AUTH_KEY, '1');
  return ok;
};
export const logout = () => sessionStorage.removeItem(AUTH_KEY);

// Redimensiona e comprime a imagem para caber no localStorage.
export function fileToDataUrl(file, max = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * s;
        c.height = img.height * s;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const brl = (n) =>
  Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const WHATSAPP_NUMBER = '5561999160570';

export function createWhatsAppOrderUrl({ title, army, price, painted, assembled }) {
  const paintedText = painted ? 'Sim (Pintada)' : 'Não (Resina crua / Primer)';
  const assembledText = assembled ? 'Sim (Montada)' : 'Não (Kit desmontado)';

  const text =
    `Olá! Gostaria de fazer um pedido na *GCC Minis*:\n\n` +
    `• *Miniatura:* ${title}\n` +
    `• *Exército:* ${army || 'Geral'}\n` +
    `• *Preço:* ${brl(price)}\n` +
    `• *Pintura:* ${paintedText}\n` +
    `• *Montagem:* ${assembledText}\n\n` +
    `Poderia confirmar a disponibilidade e o prazo de entrega?`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
