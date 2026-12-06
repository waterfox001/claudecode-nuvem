import { useSyncExternalStore } from 'react'
import type { Cliente, Config, Estado, Item, LinhaVenda, Nota, Pagamento, Papel, PagamentoMaquina, Venda } from './types'
import { calcular, type LinhaCalc } from './tax'

const KEY = 'clarao-v6'

export const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const dataBR = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')
export const horaBR = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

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

const itens: Item[] = itensBase.map((i) => ({ ...i, custo: Math.round(i.preco * (i.tipo === 'produto' ? 0.52 : 0.58) * 100) / 100 }))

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
  return { documentos, config: cfg, itens, clientes, vendas, notas, maquina, eventos, papel: 'admin', seq: 1000 }
}

let estado: Estado = carregar()
const ouvintes = new Set<() => void>()

function carregar(): Estado {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return JSON.parse(s)
  } catch {
    /* ignora */
  }
  return gerarSeed()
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
  docValidade(id: string, validade: string) {
    set({ documentos: estado.documentos.map((d) => (d.id === id ? { ...d, validade } : d)) })
  },
  importarItens(novos: Item[]) {
    set({ itens: [...estado.itens, ...novos] })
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
    const v: Venda = { id: `v${estado.seq}`, numero, data: new Date().toISOString(), clienteId, linhas, pagamento, status: 'aberta', origem, notaIds: [] }
    set({ vendas: [...estado.vendas, v], seq: estado.seq + 1 })
    // baixa estoque
    set({
      itens: estado.itens.map((i) => {
        const l = linhas.find((x) => x.itemId === i.id)
        return l && i.tipo === 'produto' ? { ...i, estoque: Math.max(0, i.estoque - l.qtd) } : i
      }),
    })
    return v
  },
  async pagarEEmitir(vendaId: string, emitir: boolean) {
    set({ vendas: estado.vendas.map((v) => (v.id === vendaId ? { ...v, status: 'paga' } : v)) })
    if (emitir) await acoes.emitirNotas(vendaId)
  },
  async emitirNotas(vendaId: string) {
    const v = estado.vendas.find((x) => x.id === vendaId)
    if (!v || v.notaIds.length) return
    const cli = estado.clientes.find((c) => c.id === v.clienteId)
    const novas: Nota[] = []
    let prox = estado.config.proximaNota
    for (const tipo of ['produto', 'servico'] as const) {
      const ls = v.linhas.filter((l) => estado.itens.find((i) => i.id === l.itemId)!.tipo === tipo)
      if (!ls.length) continue
      const calc: LinhaCalc[] = ls.map((l) => ({ item: estado.itens.find((i) => i.id === l.itemId)!, linha: l }))
      const trib = await calcular(calc, estado.config, cli)
      const valor = ls.reduce((s, l) => s + l.qtd * l.preco, 0)
      const nota: Nota = {
        id: `n${prox}-${estado.seq}`,
        numero: prox,
        serie: 1,
        tipo: tipo === 'servico' ? 'NFS-e' : (cli?.doc.length ?? 0) > 14 ? 'NF-e' : 'NFC-e',
        vendaId,
        data: new Date().toISOString(),
        valor,
        tributos: trib,
        status: 'autorizada',
        chave: chave(prox, estado.config.cnpj),
        protocolo: `1240${String(prox).padStart(11, '0')}`,
        xml: '',
      }
      nota.xml = xmlNota(nota, estado.config, cli)
      novas.push(nota)
      prox++
    }
    set({
      notas: [...estado.notas, ...novas],
      vendas: estado.vendas.map((x) => (x.id === vendaId ? { ...x, notaIds: novas.map((n) => n.id) } : x)),
      config: { ...estado.config, proximaNota: prox },
    })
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
