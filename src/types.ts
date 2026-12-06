export type TipoItem = 'produto' | 'servico'
export type Pagamento = 'pix' | 'credito' | 'debito' | 'dinheiro'
export type TipoNota = 'NF-e' | 'NFC-e' | 'NFS-e'

export interface Lote {
  codigo: string
  validade: string // AAAA-MM-DD
  qtd: number
}

export interface Item {
  id: string
  nome: string
  tipo: TipoItem
  categoria: string
  codigo: string // NCM (produto) ou NBS (serviço)
  cst: string
  cClassTrib: string
  preco: number
  custo?: number
  unidade: string
  estoque: number
  minimo: number
  lote?: string // resumo: lote de vencimento mais próximo com saldo
  validade?: string
  lotes?: Lote[]
  classe?: string
}

export interface Cliente {
  id: string
  nome: string
  doc: string
  cidade: string
  uf: string
  municipio: number
}

export interface BaixaLote {
  lote: string
  validade: string
  qtd: number
}

export interface LinhaVenda {
  itemId: string
  qtd: number
  preco: number
  baixas?: BaixaLote[] // de quais lotes saiu (vencimento mais próximo primeiro)
}

export interface Venda {
  id: string
  numero: number
  data: string // ISO
  clienteId: string
  linhas: LinhaVenda[]
  pagamento: Pagamento
  status: 'aberta' | 'paga'
  origem: 'balcao' | 'maquininha' | 'evento'
  notaIds: string[]
}

export interface Tributos {
  vCBS: number
  vIBS: number
  vIS: number
  vISS: number
  vICMS: number
  base: number
  memoria: string[]
  fonte: 'demonstracao' | 'oficial'
  avisos: string[]
}

export interface Nota {
  id: string
  numero: number
  serie: number
  tipo: TipoNota
  vendaId: string
  data: string
  valor: number
  tributos: Tributos
  status: 'autorizada' | 'cancelada'
  substituiId?: string // nota cancelada que esta reemissão substitui
  chave: string
  protocolo: string
  xml: string
}

export interface PagamentoMaquina {
  id: string
  nsu: string
  hora: string
  bandeira: string
  tipo: 'credito' | 'debito' | 'pix'
  parcelas: number
  valor: number
  vendaId?: string
  conciliado: boolean
}

export interface Evento {
  id: string
  nome: string
  clienteId: string
  data: string
  cidade: string
  valor: number
  checklist: { texto: string; ok: boolean }[]
}

export type Papel = 'admin' | 'contadora' | 'operador'

export interface Config {
  empresa: string
  cor: string
  cnpj: string
  uf: string
  municipio: number
  cidade: string
  regime: string
  ano: number
  modo: 'demonstracao' | 'oficial'
  urlCalculadora: string
  autoEmitir: boolean
  aliqCBS: number
  aliqIBS: number
  aliqISS: number
  aliqICMS: number
  proximaNota: number
  segmento?: string
  proposta?: { cliente: string; validade: string; implantacao: number; mensalidade: number; obs: string }
  tourVisto?: boolean
}

export interface Documento {
  id: string
  nome: string
  orgao: string
  validade: string
}

export interface Estado {
  documentos: Documento[]
  config: Config
  itens: Item[]
  clientes: Cliente[]
  vendas: Venda[]
  notas: Nota[]
  maquina: PagamentoMaquina[]
  eventos: Evento[]
  papel: Papel
  seq: number
  tratados?: Record<string, string> // divergências da conciliação já resolvidas: chave → observação
}
