import { useState } from 'react'
import { dataBR, divergencias, lookup, money, totalVenda, useEstado } from './store'
import { pgNome } from './views1'

const NOMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** Relatório mensal para a contadora, pronto para imprimir ou salvar em PDF. */
export function RelatorioMensal() {
  const e = useEstado()
  const L = lookup(e)
  const meses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - i)
    return { ano: d.getFullYear(), mes: d.getMonth() }
  })
  const [sel, setSel] = useState(0)
  const { ano, mes } = meses[sel]
  const noMes = (iso: string) => { const d = new Date(iso); return d.getFullYear() === ano && d.getMonth() === mes }
  const vs = e.vendas.filter((v) => noMes(v.data))
  const vendasPagas = vs.filter((v) => v.status === 'paga')
  const notas = e.notas.filter((n) => noMes(n.data)).sort((a, b) => a.numero - b.numero)
  const aut = notas.filter((n) => n.status === 'autorizada')
  const canc = notas.filter((n) => n.status === 'cancelada')
  const soma = (f: (n: (typeof aut)[number]) => number) => aut.reduce((s, n) => s + f(n), 0)
  const semNota = vendasPagas.filter((v) => !v.notaIds.length)
  const tratados = e.tratados ?? {}
  const div = divergencias(e).filter((d) => noMes(d.dia + 'T12:00:00'))
  const porPg = Object.entries(vendasPagas.reduce<Record<string, number>>((m, v) => ({ ...m, [pgNome(v.pagamento)]: (m[pgNome(v.pagamento)] ?? 0) + totalVenda(v) }), {})).sort((a, b) => b[1] - a[1])
  const porCat = Object.entries(vendasPagas.flatMap((v) => v.linhas).reduce<Record<string, number>>((m, l) => { const it = L.item(l.itemId); const k = `${it?.tipo === 'servico' ? 'Serviço' : 'Produto'} · ${it?.categoria}`; return { ...m, [k]: (m[k] ?? 0) + l.qtd * l.preco } }, {})).sort((a, b) => b[1] - a[1])
  const titulo = `${NOMES[mes][0].toUpperCase()}${NOMES[mes].slice(1)} de ${ano}`
  return (
    <>
      <div className="row noprint" style={{ marginBottom: 14 }}>
        <div><label htmlFor="mrel">Mês do relatório</label>
          <select id="mrel" value={sel} onChange={(x) => setSel(+x.target.value)}>{meses.map((m, i) => <option key={i} value={i}>{NOMES[m.mes]} de {m.ano}</option>)}</select></div>
        <div style={{ textAlign: 'right', flex: 'none' }}><button className="btn pri" onClick={() => window.print()}>Imprimir / salvar em PDF</button></div>
      </div>
      <div className="alert info noprint">Dica: na janela de impressão escolha “Salvar como PDF”. O relatório sai em folha branca, pronto para enviar à contadora.</div>
      <div className="card relatorio">
        <h2 style={{ fontSize: 20 }}>Relatório mensal para a contabilidade — {titulo}</h2>
        <div className="mut">{e.config.empresa} · CNPJ (exemplo) {e.config.cnpj} · {e.config.cidade}/{e.config.uf} · {e.config.regime}</div>
        <div className="alert warn" style={{ marginTop: 10 }}>DOCUMENTO SIMULADO — gerado por um protótipo de demonstração. Notas, valores e tributos não têm valor fiscal nem contábil e devem ser conferidos pela contabilidade.</div>

        <h2 style={{ marginTop: 16 }}>Resumo</h2>
        <table><tbody>
          <tr><td>Vendas pagas no mês</td><td className="r">{vendasPagas.length}</td><td className="r">{money(vendasPagas.reduce((s, v) => s + totalVenda(v), 0))}</td></tr>
          <tr><td>Notas de produto autorizadas (NF-e / NFC-e)</td><td className="r">{aut.filter((n) => n.tipo !== 'NFS-e').length}</td><td className="r">{money(soma((n) => (n.tipo !== 'NFS-e' ? n.valor : 0)))}</td></tr>
          <tr><td>Notas de serviço autorizadas (NFS-e)</td><td className="r">{aut.filter((n) => n.tipo === 'NFS-e').length}</td><td className="r">{money(soma((n) => (n.tipo === 'NFS-e' ? n.valor : 0)))}</td></tr>
          <tr><td>Notas canceladas</td><td className="r">{canc.length}</td><td className="r">{money(canc.reduce((s, n) => s + n.valor, 0))}</td></tr>
          <tr><td>CBS estimada (informativa)</td><td /><td className="r">{money(soma((n) => n.tributos.vCBS))}</td></tr>
          <tr><td>IBS estimado (informativo)</td><td /><td className="r">{money(soma((n) => n.tributos.vIBS))}</td></tr>
          <tr><td>ISS informativo (serviços)</td><td /><td className="r">{money(soma((n) => n.tributos.vISS))}</td></tr>
          <tr><td>ICMS informativo (produtos)</td><td /><td className="r">{money(soma((n) => n.tributos.vICMS))}</td></tr>
        </tbody></table>

        <div className="grid g2" style={{ marginTop: 14 }}>
          <div><h2>Por forma de pagamento</h2><table><tbody>{porPg.map(([k, v]) => <tr key={k}><td>{k}</td><td className="r">{money(v)}</td></tr>)}</tbody></table></div>
          <div><h2>Por categoria</h2><table><tbody>{porCat.map(([k, v]) => <tr key={k}><td>{k}</td><td className="r">{money(v)}</td></tr>)}</tbody></table></div>
        </div>

        <h2 style={{ marginTop: 16 }}>Pontos de atenção</h2>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13.5 }}>
          <li>{semNota.length ? `${semNota.length} venda(s) paga(s) sem nota emitida: ${semNota.map((v) => `#${v.numero}`).join(', ')}.` : 'Todas as vendas pagas têm nota emitida.'}</li>
          <li>{canc.length ? `${canc.length} nota(s) cancelada(s) no mês; ${canc.filter((n) => !e.notas.some((x) => x.substituiId === n.id)).length} ainda sem reemissão.` : 'Nenhuma nota cancelada.'}</li>
          <li>{div.length ? `${div.length} divergência(s) de maquininha no mês, ${div.filter((d) => !tratados[d.chave]).length} ainda em aberto.` : 'Maquininha sem divergências no mês.'}</li>
        </ul>

        <h2 style={{ marginTop: 16 }}>Notas do mês</h2>
        <table>
          <thead><tr><th>Nº</th><th>Tipo</th><th>Data</th><th>Cliente</th><th>Situação</th><th className="r">Valor</th><th className="r">CBS</th><th className="r">IBS</th></tr></thead>
          <tbody>
            {notas.map((n) => <tr key={n.id}><td>{n.numero}</td><td>{n.tipo}</td><td>{dataBR(n.data)}</td><td>{L.cliente(L.venda(n.vendaId)?.clienteId ?? '')?.nome}</td><td>{n.status}{n.substituiId && ' (reemissão)'}</td><td className="r">{money(n.valor)}</td><td className="r">{money(n.tributos.vCBS)}</td><td className="r">{money(n.tributos.vIBS)}</td></tr>)}
            {!notas.length && <tr><td colSpan={8} className="mut">Sem notas neste mês.</td></tr>}
          </tbody>
        </table>

        <div style={{ display: 'flex', gap: 40, marginTop: 40, fontSize: 13 }}>
          <div style={{ flex: 1, borderTop: '1px solid #888', paddingTop: 4 }}>Responsável pela empresa</div>
          <div style={{ flex: 1, borderTop: '1px solid #888', paddingTop: 4 }}>Contadora (conferência)</div>
        </div>
        <div className="mut" style={{ fontSize: 11, marginTop: 12 }}>Emitido em {new Date().toLocaleDateString('pt-BR')} pelo sistema de gestão (protótipo de demonstração).</div>
      </div>
    </>
  )
}
