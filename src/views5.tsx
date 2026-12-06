import { useMemo, useState } from 'react'
import { acoes, dataBR, diaLocal, divergencias, horaBR, lookup, money, totalVenda, useEstado, type Divergencia } from './store'

const ROTULO: Record<Divergencia['tipo'], string> = {
  'sem-venda': 'Pagamento sem venda',
  'sem-registro': 'Venda sem aviso da maquininha',
  valor: 'Valor diferente',
  duplicado: 'Cobrança em duplicidade',
}

/** Conciliação diária: o que a maquininha recebeu × o que o sistema vendeu no cartão. */
export function Conciliacao() {
  const e = useEstado()
  const L = lookup(e)
  const todas = useMemo(() => divergencias(e), [e])
  const tratados = e.tratados ?? {}
  const diasComDiv = [...new Set(todas.filter((d) => !tratados[d.chave]).map((d) => d.dia))]
  const ontem = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return diaLocal(d.toISOString()) })()
  const [dia, setDia] = useState(diasComDiv[0] ?? ontem)
  const [obs, setObs] = useState<Record<string, string>>({})
  const [ligar, setLigar] = useState<Record<string, string>>({})

  const pags = e.maquina.filter((m) => diaLocal(m.hora) === dia)
  const vendasCartao = e.vendas.filter((v) => (v.pagamento === 'credito' || v.pagamento === 'debito') && v.status === 'paga' && diaLocal(v.data) === dia)
  const totMaq = pags.reduce((s, m) => s + m.valor, 0)
  const totVend = vendasCartao.reduce((s, v) => s + totalVenda(v), 0)
  const doDia = todas.filter((d) => d.dia === dia)
  const abertas = doDia.filter((d) => !tratados[d.chave])
  const resolvidas = doDia.filter((d) => tratados[d.chave])
  const candidatas = e.vendas.slice(-60).reverse()

  return (
    <>
      <div className="alert info noprint">Conferência diária: o sistema compara o que a maquininha avisou que recebeu com as vendas feitas no cartão e mostra o que não bate. Dados de demonstração.</div>
      <div className="row noprint" style={{ marginBottom: 14 }}>
        <div style={{ flex: 'none' }}><label htmlFor="cdia">Dia conferido</label><input id="cdia" type="date" value={dia} onChange={(x) => x.target.value && setDia(x.target.value)} /></div>
        <div style={{ flex: 'none', alignSelf: 'end' }}><button className="btn" onClick={() => setDia(ontem)}>Ontem</button> <button className="btn" onClick={() => setDia(diaLocal(new Date().toISOString()))}>Hoje</button></div>
        <div style={{ textAlign: 'right', alignSelf: 'end', flex: 'none' }}><button className="btn pri" onClick={() => window.print()}>🖨 Imprimir relatório de divergências</button></div>
      </div>
      {diasComDiv.length > 0 && (
        <div className="noprint" style={{ marginBottom: 14 }}>
          <span className="mut" style={{ fontSize: 13 }}>Dias com pendência: </span>
          {diasComDiv.slice(0, 8).map((d) => <button key={d} className={`btn sm ${d === dia ? 'pri' : ''}`} style={{ marginRight: 6 }} onClick={() => setDia(d)}>{dataBR(d)}</button>)}
        </div>
      )}
      <div className="printonly">
        <h2>{e.config.empresa} — Conciliação da maquininha</h2>
        <div>Dia {dataBR(dia)} · CNPJ de exemplo {e.config.cnpj}</div>
        <div style={{ fontWeight: 700, color: '#a40' }}>DOCUMENTO SIMULADO — protótipo de demonstração, sem valor fiscal ou contábil.</div>
      </div>
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <div className="card kpi"><div className="l">Recebido na maquininha</div><div className="v">{money(totMaq)}</div><div className="d">{pags.length} pagamento(s)</div></div>
        <div className="card kpi"><div className="l">Vendas no cartão</div><div className="v">{money(totVend)}</div><div className="d">{vendasCartao.length} venda(s) paga(s)</div></div>
        <div className="card kpi"><div className="l">Diferença</div><div className="v">{money(totMaq - totVend)}</div><div className="d">{Math.abs(totMaq - totVend) < 0.01 ? 'valores batem' : 'confira abaixo'}</div></div>
        <div className="card kpi"><div className="l">Situação</div><div className="v" style={{ fontSize: 20 }}>{abertas.length ? <span className="tag bad">{abertas.length} divergência(s)</span> : <span className="tag ok">tudo conciliado</span>}</div><div className="d">{resolvidas.length} já tratada(s)</div></div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Divergências do dia</h2>
        {!abertas.length && <div className="alert ok">Nenhuma divergência em aberto neste dia. ✔</div>}
        {abertas.map((d) => {
          const pag = d.pagId ? e.maquina.find((m) => m.id === d.pagId) : undefined
          return (
            <div key={d.chave} className="alert warn">
              <div><span className="tag bad">{ROTULO[d.tipo]}</span> {d.texto}</div>
              <div className="row noprint" style={{ marginTop: 8 }}>
                {d.tipo === 'sem-venda' && (
                  <>
                    <div><label htmlFor={`l${d.chave}`}>Ligar à venda</label>
                      <select id={`l${d.chave}`} value={ligar[d.chave] ?? ''} onChange={(x) => setLigar({ ...ligar, [d.chave]: x.target.value })}>
                        <option value="">— escolha —</option>
                        {candidatas.map((v) => <option key={v.id} value={v.id}>#{v.numero} · {dataBR(v.data)} · {L.cliente(v.clienteId)?.nome} · {money(totalVenda(v))}</option>)}
                      </select></div>
                    <div style={{ flex: 'none' }}><button className="btn sm" disabled={!ligar[d.chave]} onClick={() => acoes.ligarPagamento(pag!.id, ligar[d.chave])}>Ligar</button></div>
                  </>
                )}
                {d.tipo === 'sem-registro' && <div style={{ flex: 'none' }}><button className="btn sm" onClick={() => acoes.registrarPagamentoManual(d.vendaId!)}>Registrar pagamento manual</button></div>}
                <div><label htmlFor={`o${d.chave}`}>Observação</label><input id={`o${d.chave}`} placeholder="Ex.: conferido com o extrato" value={obs[d.chave] ?? ''} onChange={(x) => setObs({ ...obs, [d.chave]: x.target.value })} /></div>
                <div style={{ flex: 'none' }}><button className="btn sm pri" onClick={() => acoes.tratarDivergencia(d.chave, obs[d.chave] ?? '')}>Marcar como conferida</button></div>
              </div>
            </div>
          )
        })}
        {resolvidas.length > 0 && <>
          <h2 style={{ marginTop: 14 }}>Já conferidas</h2>
          <table><tbody>{resolvidas.map((d) => <tr key={d.chave}><td><span className="tag ok">{ROTULO[d.tipo]}</span></td><td>{d.texto}</td><td className="mut">{tratados[d.chave]}</td></tr>)}</tbody></table>
        </>}
      </div>

      <div className="card">
        <h2>Movimento do dia</h2>
        <table>
          <thead><tr><th>Hora</th><th>NSU</th><th>Forma</th><th>Venda</th><th className="r">Maquininha</th><th className="r">Venda</th></tr></thead>
          <tbody>
            {pags.map((m) => {
              const v = m.vendaId ? L.venda(m.vendaId) : undefined
              return <tr key={m.id}><td>{horaBR(m.hora)}</td><td>{m.nsu}</td><td>{m.tipo}{m.parcelas > 1 && ` ${m.parcelas}x`} · {m.bandeira}</td><td>{v ? `#${v.numero} · ${L.cliente(v.clienteId)?.nome}` : <span className="tag warn">sem venda</span>}</td><td className="r">{money(m.valor)}</td><td className="r">{v ? money(totalVenda(v)) : '—'}</td></tr>
            })}
            {!pags.length && <tr><td colSpan={6} className="mut">Sem pagamentos da maquininha neste dia.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
