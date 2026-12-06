import { useState } from 'react'
import { dataBR, lookup, money, totalVenda, useEstado } from './store'
import type { Evento } from './types'

const SUGESTOES = ['Quanto vendi hoje?', 'Quanto vendi esta semana?', 'Quanto vendi no mês?', 'Qual o lucro do mês?', 'Qual o produto mais vendido?', 'Quem é meu melhor cliente?', 'O que está com estoque baixo?', 'Quantas notas foram emitidas?', 'Tem lote vencendo?', 'Quanto de imposto paguei no mês?']

export function Assistente() {
  const e = useEstado()
  const L = lookup(e)
  const [hist, setHist] = useState<{ q: string; a: string }[]>([])
  const [q, setQ] = useState('')
  const dentro = (dias: number) => e.vendas.filter((v) => Date.now() - new Date(v.data).getTime() < dias * 86400000)
  const custoDe = (v: (typeof e.vendas)[number]) => v.linhas.reduce((s, l) => s + l.qtd * (L.item(l.itemId)?.custo ?? 0), 0)
  const responder = (t: string): string => {
    const x = t.toLowerCase()
    const per = x.includes('hoje') ? 1 : x.includes('semana') ? 7 : 30
    const nomePer = per === 1 ? 'hoje' : per === 7 ? 'nos últimos 7 dias' : 'nos últimos 30 dias'
    const vs = dentro(per)
    if (x.includes('lucro') || x.includes('margem')) {
      const rec = vs.reduce((s, v) => s + totalVenda(v), 0)
      const luc = rec - vs.reduce((s, v) => s + custoDe(v), 0)
      return `${nomePer}: receita ${money(rec)}, lucro bruto estimado ${money(luc)} (${rec ? Math.round((luc / rec) * 100) : 0}%). Considera só o custo cadastrado dos itens.`
    }
    if (x.includes('imposto') || x.includes('tribut')) {
      const ns = e.notas.filter((n) => n.status === 'autorizada' && Date.now() - new Date(n.data).getTime() < per * 86400000)
      return `${nomePer}: CBS ${money(ns.reduce((s, n) => s + n.tributos.vCBS, 0))}, IBS ${money(ns.reduce((s, n) => s + n.tributos.vIBS, 0))}, ISS informativo ${money(ns.reduce((s, n) => s + n.tributos.vISS, 0))}.`
    }
    if (x.includes('mais vendido') || x.includes('produto')) {
      const m = new Map<string, number>()
      for (const v of dentro(30)) for (const l of v.linhas) m.set(l.itemId, (m.get(l.itemId) ?? 0) + l.qtd * l.preco)
      const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
      return top.map(([id, v], i) => `${i + 1}. ${L.item(id)?.nome} — ${money(v)}`).join('\n')
    }
    if (x.includes('vendi') || x.includes('faturei') || x.includes('faturamento') || x.includes('vendas')) {
      return `${nomePer}: ${vs.length} venda(s), total ${money(vs.reduce((s, v) => s + totalVenda(v), 0))}.`
    }
    if (x.includes('cliente')) {
      const m = new Map<string, number>()
      for (const v of e.vendas) m.set(v.clienteId, (m.get(v.clienteId) ?? 0) + totalVenda(v))
      const top = [...m.entries()].filter(([id]) => id !== 'c0').sort((a, b) => b[1] - a[1]).slice(0, 3)
      return top.map(([id, v], i) => `${i + 1}. ${L.cliente(id)?.nome} — ${money(v)}`).join('\n')
    }
    if (x.includes('estoque')) {
      const b = e.itens.filter((i) => i.tipo === 'produto' && i.estoque < i.minimo)
      return b.length ? b.map((i) => `${i.nome}: ${i.estoque} (mínimo ${i.minimo})`).join('\n') : 'Nenhum item abaixo do mínimo.'
    }
    if (x.includes('nota')) {
      const n = e.notas
      return `${n.filter((a) => a.status === 'autorizada').length} autorizadas e ${n.filter((a) => a.status === 'cancelada').length} canceladas. Por tipo: NF-e ${n.filter((a) => a.tipo === 'NF-e').length}, NFC-e ${n.filter((a) => a.tipo === 'NFC-e').length}, NFS-e ${n.filter((a) => a.tipo === 'NFS-e').length}.`
    }
    if (x.includes('lote') || x.includes('venc') || x.includes('validade')) {
      const v = e.itens.filter((i) => i.validade).map((i) => ({ i, d: Math.round((new Date(i.validade!).getTime() - Date.now()) / 86400000) })).sort((a, b) => a.d - b.d).slice(0, 3)
      return v.map(({ i, d }) => `${i.nome} — lote ${i.lote}, vence em ${d} dias`).join('\n')
    }
    return 'Ainda não sei responder isso. Tente uma das sugestões abaixo.'
  }
  const perguntar = (t: string) => { if (t.trim()) { setHist([{ q: t, a: responder(t) }, ...hist]); setQ('') } }
  return (
    <div className="card" style={{ maxWidth: 780 }}>
      <div className="alert info">Pergunte em português sobre o seu negócio. As respostas vêm dos dados do sistema (neste protótipo, regras simples; na versão final, uma IA que só responde com base nos dados da empresa).</div>
      <div className="row"><input placeholder="Ex.: quanto vendi esta semana?" value={q} onChange={(x) => setQ(x.target.value)} onKeyDown={(x) => x.key === 'Enter' && perguntar(q)} /><button className="btn pri" style={{ flex: 'none' }} onClick={() => perguntar(q)}>Perguntar</button></div>
      <div style={{ margin: '10px 0' }}>{SUGESTOES.map((s) => <button key={s} className="btn sm" style={{ margin: '0 6px 6px 0' }} onClick={() => perguntar(s)}>{s}</button>)}</div>
      {hist.map((h, i) => <div key={i} style={{ margin: '12px 0' }}><div className="mut">🧑 {h.q}</div><div style={{ whiteSpace: 'pre-line', marginTop: 4 }}>✨ {h.a}</div></div>)}
    </div>
  )
}

export function Orcamento({ ev, fechar }: { ev: Evento; fechar: () => void }) {
  const e = useEstado()
  const L = lookup(e)
  const cli = L.cliente(ev.clienteId)
  const s = e.itens.find((i) => i.tipo === 'servico' && i.preco === ev.valor)
  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={fechar}>
      <div onClick={(x) => x.stopPropagation()}>
        <div className="noprint" style={{ textAlign: 'right', marginBottom: 8 }}><button className="btn" onClick={() => window.print()}>🖨 Imprimir / salvar PDF</button> <button className="btn" onClick={fechar}>Fechar</button></div>
        <div className="danfe">
          <h2 style={{ color: '#111' }}>ORÇAMENTO — {e.config.empresa}</h2>
          <div>CNPJ {e.config.cnpj} · {e.config.cidade}/{e.config.uf}</div><hr />
          <div><b>Cliente:</b> {cli?.nome} {cli?.doc && `· ${cli.doc}`}</div>
          <div><b>Evento:</b> {ev.nome} — {ev.cidade}, {dataBR(ev.data)}</div>
          <table style={{ marginTop: 10 }}><thead><tr><th>Serviço</th><th className="r">Valor</th></tr></thead><tbody><tr><td>{s?.nome ?? 'Show pirotécnico'}</td><td className="r">{money(ev.valor)}</td></tr></tbody></table>
          <p><b>Inclui:</b> projeto do espetáculo, equipe técnica, material pirotécnico, montagem, disparo e desmontagem.</p>
          <p><b>Responsabilidades:</b> a contratante providencia autorizações do local; a contratada apresenta responsável técnico e documentos de segurança conforme a legislação aplicável.</p>
          <p><b>Pagamento:</b> 50% de sinal na aprovação e 50% até o dia do evento (Pix ou cartão). Nota fiscal de serviço emitida no recebimento.</p>
          <p><b>Validade da proposta:</b> 15 dias.</p>
          <div style={{ fontSize: 11, color: '#a40' }}>Modelo de demonstração — revise com seu contador e advogado antes de usar.</div>
        </div>
      </div>
    </div>
  )
}
