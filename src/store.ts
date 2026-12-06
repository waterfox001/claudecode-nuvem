import { useSyncExternalStore } from 'react'
import type { BaixaLote, Cliente, Config, Estado, Item, LinhaVenda, Lote, Nota, Pagamento, Papel, PagamentoMaquina, Venda } from './types'
import { calcular, type LinhaCalc } from './tax'

const KEY = 'clarao-v7'
const KEY_ANTIGA = 'clarao-v6'

export const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const dataBR = (iso: string) => new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR')
export const horaBR = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** Atualiza o resumo do item (estoque total e lote que vence primeiro) a partir dos lotes. */
export function comLotes(i: Item, lotes: Lote[]): Item {
  const ativos = lotes.filter((l) => l.qtd > 0).sort((a, b) => a.validade.localeCompare(b.validade))
  return { ...i, lotes, estoque: lotes.reduce((s, l) => s + l.qtd, 0), lote: ativos[0]?.codigo, validade: ativos[0]?.validade }
}

/** Retira `qtd` do item pelos lotes de vencimento mais próximo (FEFO). Sem lotes, só baixa o saldo. */
export function baixarFefo(i: Item, qtd: number): { item: Item; baixas: BaixaLote[] } {
  if (i.tipo !== 'produto') return { item: i, baixas: [] }
  if (!i.lotes?.length) return { item: { ...i, estoque: Math.max(0, i.estoque - qtd) }, baixas: [] }
  let falta = qtd
  const baixas: BaixaLote[] = []
  const lotes = [...i.lotes].sort((a, b) => a.validade.localeCompare(b.validade)).map((l) => {
    if (falta <= 0 || l.qtd <= 0) return l
    const t = Math.min(l.qtd, falta)
    falta -= t
    baixas.push({ lote: l.codigo, validade: l.validade, qtd: t })
    return { ...l, qtd: l.qtd - t }
  })
  return { item: comLotes(i, lotes), baixas }
}

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const config: Config = {
  empresa: 'Fênix Pirotecnia (demonstração)',
  cor: '#ff7a1a',
  cnpj: '12.345.678/0001-90',
  uf: 'RN',
  municipio: 2408102,
  cidade: 'Natal',
  regime: 'Regime regular (teste CBS/IBS)',
  ano: 2026,
  modo: 'demonstracao',
  urlCalculadora: '/api/calculadora',
  autoEmitir: true,
  aliqCBS: 0.9,
  aliqIBS: 0.1,
  aliqISS: 5,
  aliqICMS: 18,
  proximaNota: 1,
}

const itensBase: Item[] = [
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

const mesesDepois = (iso: string, m: number) => {
  const d = new Date(iso + 'T12:00:00')
  d.setMonth(d.getMonth() + m)
  return d.toISOString().slice(0, 10)
}
const itens: Item[] = itensBase.map((i) => {
  const base: Item = { ...i, custo: Math.round(i.preco * (i.tipo === 'produto' ? 0.52 : 0.58) * 100) / 100 }
  if (i.tipo !== 'produto' || !i.lote || !i.validade) return base
  // metade do saldo no lote mais antigo, metade num lote mais novo: mostra a baixa pelo vencimento mais próximo
  const a = Math.floor(i.estoque / 2)
  return comLotes(base, [
    { codigo: i.lote, validade: i.validade, qtd: a },
    { codigo: i.lote.replace(/-.*/, '') + '-B', validade: mesesDepois(i.validade, 6), qtd: i.estoque - a },
  ])
})

const clientes: Cliente[] = [
  { id: 'c0', nome: 'Consumidor final', doc: '', cidade: 'Natal', uf: 'RN', municipio: 2408102 },
  { id: 'c1', nome: 'Prefeitura de Extremoz', doc: '08.123.456/0001-10', cidade: 'Extremoz', uf: 'RN', municipio: 2403251 },
  { id: 'c2', nome: 'Buffet Estrela do Mar', doc: '23.456.789/0001-44', cidade: 'Natal', uf: 'RN', municipio: 2408102 },
  { id: 'c3', nome: 'Hotel Costa Dourada', doc: '34.567.890/0001-12', cidade: 'Tibau do Sul', uf: 'RN', municipio: 2412005 },
  { id: 'c4', nome: 'Marina Albuquerque', doc: '123.456.789-09', cidade: 'Parnamirim', uf: 'RN', municipio: 2403251 },
  { id: 'c5', nome: 'Clube Náutico Potengi', doc: '45.678.901/0001-77', cidade: 'Natal', uf: 'RN', municipio: 2408102 },
]

function chave(n: number, cnpj: string) {
  const base = `24${cnpj.replace(/\D/g, '')}55001${String(n).padStart(9, '0')}1${String(n * 7919).padStart(9, '0')}`
  return base.padEnd(44, '0').slice(0, 44)
}

function xmlNota(n: Nota, cfg: Config, cliente?: Cliente): string {
  const t = n.tributos
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- DOCUMENTO SIMULADO — protótipo, sem valor fiscal -->
<${n.tipo === 'NFS-e' ? 'NFSe' : 'NFe'}>
  <ide><nNF>${n.numero}</nNF><serie>${n.serie}</serie><dhEmi>${n.data}</dhEmi></ide>
  <emit><xNome>${cfg.empresa}</xNome><CNPJ>${cfg.cnpj}</CNPJ></emit>
  <dest><xNome>${cliente?.nome ?? ''}</xNome><doc>${cliente?.doc ?? ''}</doc></dest>
  <total><vNF>${n.valor.toFixed(2)}</vNF></total>
  <IBSCBS><vBC>${t.base.toFixed(2)}</vBC><vCBS>${t.vCBS.toFixed(2)}</vCBS><vIBS>${t.vIBS.toFixed(2)}</vIBS></IBSCBS>
  <infProt><chNFe>${n.chave}</chNFe><nProt>${n.protocolo}</nProt></infProt>
</${n.tipo === 'NFS-e' ? 'NFSe' : 'NFe'}>`
}

function gerarSeed(): Estado {
  const r = rng(42)
  const hoje = new Date()
  const vendas: Venda[] = []
  const notas: Nota[] = []
  const maquina: PagamentoMaquina[] = []
  const cfg = { ...config }
  let n = 1
  let nv = 1
  for (let d = 34; d >= 1; d--) {
    const qtdDia = 1 + Math.floor(r() * 3) + (d % 7 === 5 ? 2 : 0)
    for (let k = 0; k < qtdDia; k++) {
      const data = new Date(hoje)
      data.setDate(hoje.getDate() - d)
      data.setHours(9 + Math.floor(r() * 9), Math.floor(r() * 60), 0, 0)
      const cli = clientes[Math.floor(r() * clientes.length)]
      const temServ = r() < 0.18
      const linhas: LinhaVenda[] = []
      const nProd = 1 + Math.floor(r() * 3)
      for (let j = 0; j < nProd; j++) {
        const it = itens[Math.floor(r() * 7)]
        if (!linhas.find((l) => l.itemId === it.id)) linhas.push({ itemId: it.id, qtd: 1 + Math.floor(r() * 5), preco: it.preco })
      }
      if (temServ) {
        const s = itens[7 + Math.floor(r() * 3)]
        linhas.push({ itemId: s.id, qtd: 1, preco: s.preco })
      }
      const pg: Pagamento = (['pix', 'credito', 'debito', 'dinheiro'] as Pagamento[])[Math.floor(r() * 4)]
      const id = `v${nv}`
      const venda: Venda = { id, numero: nv++, data: data.toISOString(), clienteId: cli.id, linhas, pagamento: pg, status: 'paga', origem: pg === 'credito' || pg === 'debito' ? 'maquininha' : 'balcao', notaIds: [] }
      const grupos: Array<['produto' | 'servico', LinhaVenda[]]> = [
        ['produto', linhas.filter((l) => itens.find((i) => i.id === l.itemId)!.tipo === 'produto')],
        ['servico', linhas.filter((l) => itens.find((i) => i.id === l.itemId)!.tipo === 'servico')],
      ]
      for (const [tipo, ls] of grupos) {
        if (!ls.length) continue
        const calc: LinhaCalc[] = ls.map((l) => ({ item: itens.find((i) => i.id === l.itemId)!, linha: l }))
        const valor = ls.reduce((s, l) => s + l.qtd * l.preco, 0)
        const base = valor
        const nota: Nota = {
          id: `n${n}`,
          numero: n,
          serie: 1,
          tipo: tipo === 'servico' ? 'NFS-e' : cli.doc.length > 14 ? 'NF-e' : 'NFC-e',
          vendaId: id,
          data: data.toISOString(),
          valor,
          tributos: {
            base,
            vCBS: Math.round(base * cfg.aliqCBS) / 100,
            vIBS: Math.round(base * cfg.aliqIBS) / 100,
            vIS: 0,
            vISS: tipo === 'servico' ? Math.round(base * cfg.aliqISS) / 100 : 0,
            vICMS: tipo === 'produto' ? Math.round(base * cfg.aliqICMS) / 100 : 0,
            memoria: calc.map((c) => `${c.item.nome}: ${c.linha.qtd} × ${c.linha.preco.toFixed(2)}`),
            fonte: 'demonstracao',
            avisos: [],
          },
          status: 'autorizada',
          chave: chave(n, cfg.cnpj),
          protocolo: `1240${String(n).padStart(11, '0')}`,
          xml: '',
        }
        nota.xml = xmlNota(nota, cfg, cli)
        notas.push(nota)
        venda.notaIds.push(nota.id)
        n++
      }
      if (pg === 'credito' || pg === 'debito') {
        const tot = linhas.reduce((s, l) => s + l.qtd * l.preco, 0)
        maquina.push({ id: `m${maquina.length + 1}`, nsu: String(100000 + Math.floor(r() * 899999)), hora: data.toISOString(), bandeira: ['Visa', 'Mastercard', 'Elo'][Math.floor(r() * 3)], tipo: pg, parcelas: pg === 'credito' ? 1 + Math.floor(r() * 4) : 1, valor: tot, vendaId: id, conciliado: true })
      }
      vendas.push(venda)
    }
  }
  // Situações de exemplo para a demonstração (notas canceladas, venda sem nota, divergências de maquininha)
  const canceladas = [12, 31].map((k) => notas[k]).filter(Boolean)
  canceladas.forEach((x) => (x.status = 'cancelada'))
  const pagasRecentes = vendas.filter((v) => v.status === 'paga').slice(-3, -1)
  for (const v of pagasRecentes) {
    v.notaIds.forEach((id) => notas.splice(notas.findIndex((x) => x.id === id), 1))
    v.notaIds = []
  }
  const cartoes = maquina.filter((m) => m.vendaId)
  const ontem = new Date(hoje)
  ontem.setDate(ontem.getDate() - 1)
  ontem.setHours(15, 20, 0, 0)
  const alvoValor = cartoes[cartoes.length - 3]
  if (alvoValor) alvoValor.valor = Math.round((alvoValor.valor - 10) * 100) / 100 // maquininha cobrou R$ 10 a menos
  const semRegistro = cartoes[cartoes.length - 5]
  if (semRegistro) maquina.splice(maquina.indexOf(semRegistro), 1) // venda no cartão sem aviso da maquininha
  maquina.push({ id: `m${maquina.length + 1}x`, nsu: '482910', hora: ontem.toISOString(), bandeira: 'Elo', tipo: 'credito', parcelas: 2, valor: 87.4, conciliado: false }) // pagamento sem venda
  cfg.proximaNota = n
  const ev = (nome: string, cid: string, dias: number, valor: number, cliente: string, ok: number): Estado['eventos'][number] => {
    const d = new Date(hoje)
    d.setDate(d.getDate() + dias)
    const itensCheck = ['Contrato assinado e sinal recebido', 'Autorização do Corpo de Bombeiros (laudo do local)', 'Anuência da prefeitura / alvará do evento', 'ART do responsável técnico (blaster)', 'Comunicação ao órgão de controle de produtos controlados', 'Seguro de responsabilidade civil', 'Perímetro de segurança demarcado', 'Equipe e transporte confirmados']
    return { id: `e${nome}`, nome, clienteId: cliente, data: d.toISOString(), cidade: cid, valor, checklist: itensCheck.map((texto, i) => ({ texto, ok: i < ok })) }
  }
  const eventos = [
    ev('Réveillon da Orla', 'Natal', 24, 11900, 'c1', 3),
    ev('Casamento Albuquerque', 'Parnamirim', 9, 4800, 'c4', 6),
    ev('Aniversário do Hotel Costa Dourada', 'Tibau do Sul', 41, 11900, 'c3', 1),
  ]
  const dd = (d: number) => {
    const x = new Date(hoje)
    x.setDate(x.getDate() + d)
    return x.toISOString().slice(0, 10)
  }
  const documentos = [
    { id: 'd1', nome: 'Certificado de registro de produtos controlados', orgao: 'Exército (exemplo)', validade: dd(300) },
    { id: 'd2', nome: 'Auto de vistoria do depósito (AVCB)', orgao: 'Corpo de Bombeiros (exemplo)', validade: dd(38) },
    { id: 'd3', nome: 'Alvará de funcionamento', orgao: 'Prefeitura (exemplo)', validade: dd(150) },
    { id: 'd4', nome: 'Certificado digital A1 (emissão de notas)', orgao: 'Autoridade certificadora (exemplo)', validade: dd(75) },
    { id: 'd5', nome: 'Seguro de responsabilidade civil', orgao: 'Seguradora (exemplo)', validade: dd(210) },
  ]
  return { documentos, config: cfg, itens, clientes, vendas, notas, maquina, eventos, papel: 'admin', seq: 1000, tratados: {} }
}

let estado: Estado = carregar()
const ouvintes = new Set<() => void>()

function carregar(): Estado {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return JSON.parse(s)
    const antigo = localStorage.getItem(KEY_ANTIGA)
    if (antigo) return migrar(JSON.parse(antigo))
  } catch {
    /* ignora */
  }
  return gerarSeed()
}

/** Traz dados salvos pela versão anterior: cada item com lote único passa a ter a lista de lotes. */
function migrar(e: Estado): Estado {
  return {
    ...e,
    itens: e.itens.map((i) => (i.tipo === 'produto' && !i.lotes && i.lote && i.validade ? comLotes(i, [{ codigo: i.lote, validade: i.validade, qtd: i.estoque }]) : i)),
  }
}

function salvar() {
  try {
    localStorage.setItem(KEY, JSON.stringify(estado))
  } catch {
    /* ignora */
  }
  ouvintes.forEach((f) => f())
}

export function useEstado(): Estado {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => estado,
  )
}

const set = (parcial: Partial<Estado>) => {
  estado = { ...estado, ...parcial }
  salvar()
}

async function montarNota(v: Venda, tipo: 'produto' | 'servico', numero: number, substituiId?: string): Promise<Nota | null> {
  const cli = estado.clientes.find((c) => c.id === v.clienteId)
  const ls = v.linhas.filter((l) => estado.itens.find((i) => i.id === l.itemId)?.tipo === tipo)
  if (!ls.length) return null
  const calc: LinhaCalc[] = ls.map((l) => ({ item: estado.itens.find((i) => i.id === l.itemId)!, linha: l }))
  const trib = await calcular(calc, estado.config, cli)
  const nota: Nota = {
    id: `n${numero}-${estado.seq}${substituiId ? 'r' : ''}`,
    numero,
    serie: 1,
    tipo: tipo === 'servico' ? 'NFS-e' : (cli?.doc.length ?? 0) > 14 ? 'NF-e' : 'NFC-e',
    vendaId: v.id,
    data: new Date().toISOString(),
    valor: ls.reduce((s, l) => s + l.qtd * l.preco, 0),
    tributos: trib,
    status: 'autorizada',
    chave: chave(numero, estado.config.cnpj),
    protocolo: `1240${String(numero).padStart(11, '0')}`,
    substituiId,
    xml: '',
  }
  nota.xml = xmlNota(nota, estado.config, cli)
  return nota
}

export const totalVenda = (v: Venda) => v.linhas.reduce((s, l) => s + l.qtd * l.preco, 0)

export const acoes = {
  reset() {
    estado = gerarSeed()
    salvar()
  },
  papel(p: Papel) {
    set({ papel: p })
  },
  config(c: Partial<Config>) {
    set({ config: { ...estado.config, ...c } })
  },
  salvarItem(it: Item) {
    const existe = estado.itens.some((i) => i.id === it.id)
    set({ itens: existe ? estado.itens.map((i) => (i.id === it.id ? it : i)) : [...estado.itens, it] })
  },
  /** Entrada de mercadoria: soma ao lote existente (mesmo código) ou cria um novo. */
  receberLote(itemId: string, codigo: string, validade: string, qtd: number) {
    set({
      itens: estado.itens.map((i) => {
        if (i.id !== itemId) return i
        const lotes = [...(i.lotes ?? [])]
        const k = lotes.findIndex((l) => l.codigo === codigo)
        if (k >= 0) lotes[k] = { ...lotes[k], validade, qtd: lotes[k].qtd + qtd }
        else lotes.push({ codigo, validade, qtd })
        return comLotes(i, lotes)
      }),
    })
  },
  docValidade(id: string, validade: string) {
    set({ documentos: estado.documentos.map((d) => (d.id === id ? { ...d, validade } : d)) })
  },
  importarItens(novos: Item[]) {
    set({ itens: [...estado.itens, ...novos.map((i) => (i.tipo === 'produto' && i.lote && i.validade ? comLotes(i, [{ codigo: i.lote, validade: i.validade, qtd: i.estoque }]) : i))] })
  },
  salvarCliente(c: Cliente) {
    const existe = estado.clientes.some((i) => i.id === c.id)
    set({ clientes: existe ? estado.clientes.map((i) => (i.id === c.id ? c : i)) : [...estado.clientes, c] })
  },
  toggleCheck(eventoId: string, idx: number) {
    set({
      eventos: estado.eventos.map((e) =>
        e.id === eventoId ? { ...e, checklist: e.checklist.map((c, i) => (i === idx ? { ...c, ok: !c.ok } : c)) } : e,
      ),
    })
  },
  novaVenda(clienteId: string, linhas: LinhaVenda[], pagamento: Pagamento, origem: Venda['origem'] = 'balcao'): Venda {
    const numero = Math.max(0, ...estado.vendas.map((v) => v.numero)) + 1
    // baixa do estoque sempre pelo lote de vencimento mais próximo
    let itensNovos = estado.itens
    const linhasBaixa = linhas.map((l) => {
      const it = itensNovos.find((i) => i.id === l.itemId)
      if (!it || it.tipo !== 'produto') return l
      const r = baixarFefo(it, l.qtd)
      itensNovos = itensNovos.map((i) => (i.id === it.id ? r.item : i))
      return { ...l, baixas: r.baixas }
    })
    const v: Venda = { id: `v${estado.seq}`, numero, data: new Date().toISOString(), clienteId, linhas: linhasBaixa, pagamento, status: 'aberta', origem, notaIds: [] }
    set({ vendas: [...estado.vendas, v], itens: itensNovos, seq: estado.seq + 1 })
    return v
  },
  async pagarEEmitir(vendaId: string, emitir: boolean) {
    set({ vendas: estado.vendas.map((v) => (v.id === vendaId ? { ...v, status: 'paga' } : v)) })
    if (emitir) await acoes.emitirNotas(vendaId)
  },
  async emitirNotas(vendaId: string) {
    const v = estado.vendas.find((x) => x.id === vendaId)
    if (!v || v.notaIds.length) return
    const novas: Nota[] = []
    for (const tipo of ['produto', 'servico'] as const) {
      const n = await montarNota(v, tipo, estado.config.proximaNota + novas.length)
      if (n) novas.push(n)
    }
    set({
      notas: [...estado.notas, ...novas],
      vendas: estado.vendas.map((x) => (x.id === vendaId ? { ...x, notaIds: novas.map((n) => n.id) } : x)),
      config: { ...estado.config, proximaNota: estado.config.proximaNota + novas.length },
    })
  },
  /** Emissão em lote: gera as notas de todas as vendas pagas que ainda não têm nota. */
  async emitirPendentes(): Promise<number> {
    const alvo = estado.vendas.filter((v) => v.status === 'paga' && !v.notaIds.length)
    for (const v of alvo) await acoes.emitirNotas(v.id)
    return alvo.length
  },
  /** Reemissão: cria uma nota nova (novo número) no lugar de uma cancelada, com os mesmos itens. */
  async reemitirNota(notaId: string): Promise<boolean> {
    const antiga = estado.notas.find((n) => n.id === notaId)
    if (!antiga || antiga.status !== 'cancelada' || estado.notas.some((n) => n.substituiId === notaId)) return false
    const v = estado.vendas.find((x) => x.id === antiga.vendaId)
    if (!v) return false
    const nova = await montarNota(v, antiga.tipo === 'NFS-e' ? 'servico' : 'produto', estado.config.proximaNota, notaId)
    if (!nova) return false
    set({
      notas: [...estado.notas, nova],
      vendas: estado.vendas.map((x) => (x.id === v.id ? { ...x, notaIds: [...x.notaIds, nova.id] } : x)),
      config: { ...estado.config, proximaNota: estado.config.proximaNota + 1 },
    })
    return true
  },
  /** Reemite todas as notas canceladas que ainda não foram substituídas. */
  async reemitirCanceladas(): Promise<number> {
    const alvo = estado.notas.filter((n) => n.status === 'cancelada' && !estado.notas.some((x) => x.substituiId === n.id))
    let k = 0
    for (const n of alvo) if (await acoes.reemitirNota(n.id)) k++
    return k
  },
  /** Marca uma divergência da conciliação como resolvida, com uma observação. */
  tratarDivergencia(chave: string, obs: string) {
    set({ tratados: { ...(estado.tratados ?? {}), [chave]: obs || 'Conferido' } })
  },
  /** Liga um pagamento da maquininha a uma venda existente. */
  ligarPagamento(pagId: string, vendaId: string) {
    set({ maquina: estado.maquina.map((m) => (m.id === pagId ? { ...m, vendaId, conciliado: true } : m)) })
  },
  /** Cria o registro de maquininha que faltava para uma venda no cartão (com o valor da venda). */
  registrarPagamentoManual(vendaId: string) {
    const v = estado.vendas.find((x) => x.id === vendaId)
    if (!v) return
    const pg: PagamentoMaquina = { id: `m${estado.seq}`, nsu: 'MANUAL', hora: v.data, bandeira: 'não informada', tipo: v.pagamento === 'debito' ? 'debito' : 'credito', parcelas: 1, valor: totalVenda(v), vendaId, conciliado: true }
    set({ maquina: [...estado.maquina, pg], seq: estado.seq + 1 })
  },
  cancelarNota(id: string) {
    set({ notas: estado.notas.map((n) => (n.id === id ? { ...n, status: 'cancelada' } : n)) })
  },
  /** Simula o aviso (webhook) da maquininha: pagamento aprovado. */
  async pagamentoMaquina(valor: number, tipo: 'credito' | 'debito' | 'pix', parcelas: number, bandeira: string, vendaId?: string) {
    let alvo = vendaId ? estado.vendas.find((v) => v.id === vendaId) : undefined
    if (!alvo) {
      alvo = estado.vendas.find((v) => v.status === 'aberta' && Math.abs(totalVenda(v) - valor) < 0.01)
    }
    const pg: PagamentoMaquina = {
      id: `m${estado.seq}`,
      nsu: String(100000 + Math.floor(Math.random() * 899999)),
      hora: new Date().toISOString(),
      bandeira,
      tipo,
      parcelas,
      valor,
      vendaId: alvo?.id,
      conciliado: !!alvo,
    }
    set({ maquina: [...estado.maquina, pg], seq: estado.seq + 1 })
    if (alvo) await acoes.pagarEEmitir(alvo.id, estado.config.autoEmitir)
    return pg
  },
}

export function lookup(e: Estado) {
  return {
    item: (id: string) => e.itens.find((i) => i.id === id),
    cliente: (id: string) => e.clientes.find((c) => c.id === id),
    venda: (id: string) => e.vendas.find((v) => v.id === id),
  }
}

export type TipoDiv = 'sem-venda' | 'sem-registro' | 'valor' | 'duplicado'
export interface Divergencia {
  chave: string
  tipo: TipoDiv
  dia: string // AAAA-MM-DD (data local)
  texto: string
  vendaId?: string
  pagId?: string
  diferenca?: number
}

export const diaLocal = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const ehCartao = (v: Venda) => v.pagamento === 'credito' || v.pagamento === 'debito'

/** Compara o que a maquininha avisou com as vendas no cartão e lista o que não bate. */
export function divergencias(e: Estado): Divergencia[] {
  const out: Divergencia[] = []
  for (const m of e.maquina) {
    const v = m.vendaId ? e.vendas.find((x) => x.id === m.vendaId) : undefined
    const dia = diaLocal(m.hora)
    if (!v) {
      out.push({ chave: `sem-venda:${m.id}`, tipo: 'sem-venda', dia, pagId: m.id, texto: `Pagamento de ${money(m.valor)} (NSU ${m.nsu}, ${m.bandeira}) sem venda ligada.` })
    } else if (Math.abs(totalVenda(v) - m.valor) > 0.009) {
      const dif = Math.round((m.valor - totalVenda(v)) * 100) / 100
      out.push({ chave: `valor:${m.id}`, tipo: 'valor', dia, pagId: m.id, vendaId: v.id, diferenca: dif, texto: `Venda #${v.numero} é de ${money(totalVenda(v))}, mas a maquininha registrou ${money(m.valor)} (NSU ${m.nsu}).` })
    }
  }
  for (const v of e.vendas) {
    if (!ehCartao(v) || v.status !== 'paga') continue
    const ps = e.maquina.filter((m) => m.vendaId === v.id)
    if (!ps.length) out.push({ chave: `sem-registro:${v.id}`, tipo: 'sem-registro', dia: diaLocal(v.data), vendaId: v.id, texto: `Venda #${v.numero} (${money(totalVenda(v))}) paga no cartão, mas a maquininha não avisou nenhum pagamento.` })
    if (ps.length > 1) out.push({ chave: `duplicado:${v.id}`, tipo: 'duplicado', dia: diaLocal(ps[1].hora), vendaId: v.id, texto: `Venda #${v.numero} tem ${ps.length} pagamentos da maquininha (possível cobrança em duplicidade).` })
  }
  return out.sort((a, b) => b.dia.localeCompare(a.dia))
}
