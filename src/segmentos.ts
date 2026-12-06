import type { Item } from './types'

/**
 * Modelos de segmento: trocam catálogo, nome e cor da empresa de demonstração.
 * Códigos NCM/NBS dos segmentos novos ficam como "00000000" de propósito: são marcadores,
 * NÃO são códigos oficiais — o contador define o código de cada produto antes do uso real.
 */
export interface Segmento {
  id: string
  nome: string
  emoji: string
  descricao: string
  empresa: string
  cor: string
  eventos: boolean // mostra a área de shows/eventos
  itens: Item[]
}

const dia = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

type Cru = [id: string, nome: string, categoria: string, preco: number, estoque: number, minimo: number, lote?: string, validadeDias?: number]
const prod = (c: Cru, un = 'UN'): Item => ({
  id: c[0], nome: c[1], tipo: 'produto', categoria: c[2], codigo: '00000000', cst: '000', cClassTrib: '000001', preco: c[3], unidade: un,
  estoque: c[4], minimo: c[5], lote: c[6], validade: c[7] !== undefined ? dia(c[7]) : undefined,
})
const serv = (id: string, nome: string, categoria: string, preco: number): Item => ({
  id, nome, tipo: 'servico', categoria, codigo: '000000000', cst: '000', cClassTrib: '000001', preco, unidade: 'UN', estoque: 0, minimo: 0,
})

const ITENS_FOGOS: Item[] = [
  { id: 'p1', nome: 'Kit Réveillon 49 tiros', tipo: 'produto', categoria: 'Baterias', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 189.9, unidade: 'UN', estoque: 64, minimo: 20, lote: 'L2611-A', validade: '2028-06-30', classe: 'Classe C' },
  { id: 'p2', nome: 'Bateria 100 tiros colorida', tipo: 'produto', categoria: 'Baterias', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 329.0, unidade: 'UN', estoque: 18, minimo: 20, lote: 'L2610-C', validade: '2028-03-15', classe: 'Classe C' },
  { id: 'p3', nome: 'Caixa Foguetes de Vara (12 un.)', tipo: 'produto', categoria: 'Foguetes', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 74.5, unidade: 'CX', estoque: 120, minimo: 40, lote: 'L2609-F', validade: '2027-12-01', classe: 'Classe B' },
  { id: 'p4', nome: 'Vulcão Fontaine 30s', tipo: 'produto', categoria: 'Fontes', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 39.9, unidade: 'UN', estoque: 210, minimo: 60, lote: 'L2611-V', validade: '2028-08-20', classe: 'Classe A' },
  { id: 'p5', nome: 'Estrelinha mágica (cx 10)', tipo: 'produto', categoria: 'Infantil', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 12.5, unidade: 'CX', estoque: 14, minimo: 30, lote: 'L2608-E', validade: '2026-12-20', classe: 'Classe A' },
  { id: 'p6', nome: 'Morteiro 3" profissional', tipo: 'produto', categoria: 'Profissional', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 58.0, unidade: 'UN', estoque: 340, minimo: 100, lote: 'L2607-M', validade: '2029-02-10', classe: 'Classe D' },
  { id: 'p7', nome: 'Cascata de faíscas frias (indoor)', tipo: 'produto', categoria: 'Fontes', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 96.0, unidade: 'UN', estoque: 47, minimo: 15, lote: 'L2611-Q', validade: '2028-11-05', classe: 'Classe A' },
  { id: 's1', nome: 'Show pirotécnico — até 5 min', tipo: 'servico', categoria: 'Shows', codigo: '125029000', cst: '000', cClassTrib: '000001', preco: 4800, unidade: 'UN', estoque: 0, minimo: 0 },
  { id: 's2', nome: 'Show pirotécnico — até 15 min', tipo: 'servico', categoria: 'Shows', codigo: '125029000', cst: '000', cClassTrib: '000001', preco: 11900, unidade: 'UN', estoque: 0, minimo: 0 },
  { id: 's3', nome: 'Consultoria e projeto de segurança do evento', tipo: 'servico', categoria: 'Consultoria', codigo: '114109000', cst: '000', cClassTrib: '000001', preco: 1500, unidade: 'UN', estoque: 0, minimo: 0 },
]

export const SEGMENTOS: Segmento[] = [
  {
    id: 'fogos', nome: 'Fogos de artifício', emoji: '🎆', descricao: 'Loja de fogos e shows pirotécnicos, com lote, validade e checklist de segurança.',
    empresa: 'Fênix Pirotecnia (demonstração)', cor: '#ff7a1a', eventos: true, itens: ITENS_FOGOS,
  },
  {
    id: 'adega', nome: 'Adega e bebidas', emoji: '🍷', descricao: 'Vinhos, cervejas e queijos, com validade dos lotes e serviço de degustação.',
    empresa: 'Adega Vale Verde (demonstração)', cor: '#a8324a', eventos: false,
    itens: [
      prod(['a1', 'Vinho tinto seco 750 ml', 'Vinhos', 69.9, 80, 24, 'V2601-A', 540]),
      prod(['a2', 'Vinho branco leve 750 ml', 'Vinhos', 59.9, 60, 24, 'V2602-B', 420]),
      prod(['a3', 'Espumante brut 750 ml', 'Espumantes', 89.0, 36, 12, 'E2603-A', 700]),
      prod(['a4', 'Cerveja artesanal IPA 500 ml', 'Cervejas', 24.5, 120, 48, 'C2611-I', 25]),
      prod(['a5', 'Cerveja pilsen (fardo 12)', 'Cervejas', 54.0, 40, 20, 'C2610-P', 90]),
      prod(['a6', 'Queijo curado (peça 300 g)', 'Frios', 48.0, 22, 10, 'Q2612-C', 12]),
      prod(['a7', 'Kit presente 2 taças + vinho', 'Presentes', 159.9, 15, 6]),
      serv('s1', 'Degustação guiada (até 10 pessoas)', 'Serviços', 650),
      serv('s2', 'Montagem de cesta personalizada', 'Serviços', 120),
      serv('s3', 'Consultoria de carta de vinhos', 'Serviços', 900),
    ],
  },
  {
    id: 'brinquedos', nome: 'Loja de brinquedos', emoji: '🧸', descricao: 'Brinquedos e jogos por categoria, estoque mínimo e serviço de embalagem para presente.',
    empresa: 'Toca do Coelho Brinquedos (demonstração)', cor: '#1f9d8b', eventos: false,
    itens: [
      prod(['b1', 'Quebra-cabeça 200 peças', 'Jogos', 39.9, 70, 20]),
      prod(['b2', 'Boneca de pano média', 'Bonecas', 59.0, 45, 15]),
      prod(['b3', 'Carrinho de fricção', 'Veículos', 24.9, 120, 40]),
      prod(['b4', 'Blocos de montar (100 peças)', 'Construção', 89.9, 30, 12]),
      prod(['b5', 'Jogo de tabuleiro família', 'Jogos', 129.0, 18, 8]),
      prod(['b6', 'Bola de borracha', 'Esportes', 19.9, 14, 25]),
      prod(['b7', 'Massinha de modelar (kit 6)', 'Arte', 17.5, 90, 30, 'M2609-K', 300]),
      serv('s1', 'Embalagem para presente', 'Serviços', 9),
      serv('s2', 'Festa na loja (monitor 2 h)', 'Serviços', 480),
      serv('s3', 'Montagem de brinquedo grande', 'Serviços', 60),
    ],
  },
  {
    id: 'cafe', nome: 'Cafeteria e padaria', emoji: '☕', descricao: 'Café, pães e doces com validade curta e encomenda de salgados para eventos.',
    empresa: 'Café Grão Dourado (demonstração)', cor: '#8a5a2b', eventos: false,
    itens: [
      prod(['k1', 'Café especial 250 g (torrado)', 'Cafés', 32.0, 60, 20, 'K2611-A', 60]),
      prod(['k2', 'Pão artesanal (unidade)', 'Padaria', 14.0, 30, 12, 'P1206-A', 2]),
      prod(['k3', 'Bolo caseiro (fatia)', 'Doces', 11.5, 40, 16, 'B1206-A', 3]),
      prod(['k4', 'Biscoito amanteigado (pacote)', 'Doces', 16.9, 55, 20, 'B2611-C', 45]),
      prod(['k5', 'Geleia artesanal 250 g', 'Mercearia', 22.0, 28, 10, 'G2610-M', 200]),
      prod(['k6', 'Caneca cerâmica', 'Presentes', 35.0, 20, 8]),
      prod(['k7', 'Suco natural 500 ml', 'Bebidas', 12.0, 25, 15, 'S1206-N', 2]),
      serv('s1', 'Coffee break (até 20 pessoas)', 'Encomendas', 780),
      serv('s2', 'Encomenda de salgados (cento)', 'Encomendas', 190),
      serv('s3', 'Oficina de café (2 h)', 'Encomendas', 350),
    ],
  },
]

export const segmentoPorId = (id?: string) => SEGMENTOS.find((s) => s.id === id) ?? SEGMENTOS[0]
