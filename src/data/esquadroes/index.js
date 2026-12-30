// Carrega automaticamente todos os arquivos JSON de esquadrões nesta pasta.
// Para adicionar um novo esquadrão, basta criar um novo arquivo .json aqui (ex: esquadrao-5.json).
const modules = import.meta.glob('./*.json', { eager: true });

export const SQUADS = Object.entries(modules)
  .map(([, mod]) => mod.default || mod)
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));

export const INITIAL_MINIS = SQUADS.flatMap((squad) =>
  (squad.produtos || []).map((produto) => ({
    id: produto.id,
    title: produto.nome,
    squadId: squad.id,
    squad: squad.nome,
    type: produto.tipo === 'conjunto' ? 'conjunto' : 'unitaria',
    quantity: Number(produto.quantidadeMinis) || 1,
    size: produto.tamanho || '32mm',
    basePrice:
      typeof produto.precoBase === 'number'
        ? produto.precoBase
        : produto.tipo === 'conjunto'
          ? 85
          : 30,
    stock: Number(produto.estoque ?? 1),
    description: produto.descricao || '',
    image: produto.imagem || '',
  }))
);

