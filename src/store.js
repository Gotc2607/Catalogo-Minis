import { INITIAL_MINIS, SQUADS } from './data/esquadroes';

// Persistência local (localStorage). Troque por uma API/backend quando quiser.
const KEY = 'minis_catalog_v3';
const AUTH_KEY = 'minis_admin_session';

// Credenciais do administrador — altere aqui.
export const ADMIN = { user: 'admin', pass: 'admin123' };

// Regras padrão de precificação (em R$)
export const DEFAULT_UNIT_BASE_PRICE = 30;
export const PRICING_ADDONS = {
  assemblyPerMini: 10, // +R$ 10 por mini para envio montada
  paintingPerMini: 35, // +R$ 35 por mini para envio pintada
};

export { SQUADS };

export function getSpecAddons(mini) {
  const qty = Math.max(1, Number(mini?.quantity) || 1);
  const assembly =
    typeof mini?.assemblyExtra === 'number'
      ? mini.assemblyExtra
      : PRICING_ADDONS.assemblyPerMini * qty;
  const painting =
    typeof mini?.paintingExtra === 'number'
      ? mini.paintingExtra
      : PRICING_ADDONS.paintingPerMini * qty;
  return { assembly, painting };
}

export function calculateMiniPrice(mini, { assembled = false, painted = false } = {}) {
  const base = Number(mini?.basePrice ?? DEFAULT_UNIT_BASE_PRICE);
  const { assembly, painting } = getSpecAddons(mini);
  return base + (assembled ? assembly : 0) + (painted ? painting : 0);
}

export function formatMiniType(mini) {
  if (mini?.type === 'conjunto') {
    const qty = Number(mini?.quantity) || 2;
    return `Conjunto (${qty} minis)`;
  }
  return 'Miniatura Unitária';
}

export function loadMinis() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list.map((item) => ({
          ...item,
          title: item.title || item.nome || 'Miniatura sem título',
          squad: item.squad || item.army || 'Esquadrão 1',
          type: item.type === 'conjunto' ? 'conjunto' : 'unitaria',
          quantity: Number(item.quantity) || 1,
          size: item.size || '32mm',
          basePrice: Number(item.basePrice ?? item.price ?? DEFAULT_UNIT_BASE_PRICE),
          stock: Number(item.stock ?? 1),
        }));
      }
    }
  } catch {
    /* ignore */
  }
  return INITIAL_MINIS;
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

export function resetMinisToJson() {
  localStorage.removeItem(KEY);
  return INITIAL_MINIS;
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

export function createWhatsAppContactUrl({ mini, assembled, painted }) {
  const finalPrice = calculateMiniPrice(mini, { assembled, painted });
  const assembledText = assembled ? 'Montada' : 'Desmontada';
  const paintedText = painted ? 'Pintada' : 'Sem pintura';
  const typeText = formatMiniType(mini);

  const text =
    `Olá! Vim pelo catálogo *GCC Minis* e gostaria de mais informações sobre esta miniatura:\n\n` +
    `• *Produto:* ${mini.title}\n` +
    `• *Esquadrão:* ${mini.squad}\n` +
    `• *Tipo:* ${typeText}\n` +
    `• *Tamanho:* ${mini.size}\n` +
    `• *Montagem:* ${assembledText}\n` +
    `• *Pintura:* ${paintedText}\n` +
    `• *Preço estimado:* ${brl(finalPrice)}\n\n` +
    `Poderia me informar a disponibilidade e o prazo?`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
