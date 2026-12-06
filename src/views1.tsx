import { useEffect, useMemo, useState } from 'react'
import { acoes, dataBR, divergencias, horaBR, lookup, money, totalVenda, useEstado } from './store'
import { calcular } from './tax'
import { PixModal } from './views4'
import type { LinhaVenda, Nota, Pagamento, Tributos } from './types'

export type Go = (v: string, arg?: string) => void

const PG: Record<Pagamento, string> = { pix: 'Pix', credito: 'Crédito', debito: 'Débito', dinheiro: 'Dinheiro' }
export const pgNome = (p: Pagamento) => PG[p]

const diasAte = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 86400000)

export function Painel({ go }: { go: Go }) {
  const e = useEstado()
  const L = lookup(e)
  const agora = Date.now()
  const m30 = e.vendas.filter((v) => agora - new Date(v.data).getTime() < 30 * 86400000)
  const fat = m30.reduce((s, v) => s + totalVenda(v), 0)
  const notas30 = e.notas.filter((n) => n.status === 'autorizada' && agora - new Date(n.data).getTime() < 30 * 86400000)
  const imp = notas30.reduce((s, n) => s + n.tributos.vCBS + n.tributos.vIBS, 0)
  const dias = Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (13 - i))
    const k = d.toDateString()
    const val = e.vendas.filter((v) => new Date(v.data).toDateString() === k).reduce((s, v) => s + totalVenda(v), 0)
    return { d, val }
  })
  const max = Math.max(1, ...dias.map((x) => x.val))
  const baixo = e.itens.filter((i) => i.tipo === 'produto' && i.estoque < i.minimo)
  const vencendo = e.itens.flatMap((i) => (i.lotes ?? []).filter((l) => l.qtd > 0 && diasAte(l.validade) < 120).map((l) => ({ i, l })))
  const semNota = e.vendas.filter((v) => v.status === 'paga' && !v.notaIds.length)
  const abertas = e.vendas.filter((v) => v.status === 'aberta')
  const semConc = divergencias(e).filter((d) => !(e.tratados ?? {})[d.chave])
  const eventosPend = e.eventos.filter((ev) => diasAte(ev.data) <= 45 && ev.checklist.some((c) => !c.ok))
  const custo = m30.reduce((s, x) => s + x.linhas.reduce((a, l) => a + l.qtd * (L.item(l.itemId)?.custo ?? 0), 0), 0)
  const docsVenc = e.documentos.filter((d) => diasAte(d.validade) < 60)
  const top = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const v of m30) for (const l of v.linhas) mapa.set(l.itemId, (mapa.get(l.itemId) ?? 0) + l.qtd * l.preco)
    return [...mapa.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [m30])
  const prod = m30.flatMap((v) => v.linhas).filter((l) => L.item(l.itemId)?.tipo === 'produto').reduce((s, l) => s + l.qtd * l.preco, 0)
  return (
    <>
      <div className="grid g4">
        <div className="card kpi"><div className="l">Faturamento (30 dias)</div><div className="v">{money(fat)}</div><div className="d">{m30.length} vendas · ticket {money(fat / Math.max(1, m30.length))}</div></div>
        <div className="card kpi"><div className="l">Notas autorizadas</div><div className="v">{notas30.length}</div><div className="d">{e.notas.filter((n) => n.status === 'cancelada').length} canceladas no total</div></div>
        <div className="card kpi"><div className="l">CBS + IBS estimados</div><div className="v">{money(imp)}</div><div className="d">calculados nas notas</div></div>
        <div className="card kpi"><div className="l">Lucro bruto estimado</div><div className="v">{money(fat - custo)}</div><div className="d">margem {fat ? Math.round(((fat - custo) / fat) * 100) : 0}%</div></div>
        <div className="card kpi"><div className="l">Mix produtos × serviços</div><div className="v">{fat ? Math.round((prod / fat) * 100) : 0}% / {fat ? 100 - Math.round((prod / fat) * 100) : 0}%</div><div className="d">receita de produtos / serviços</div></div>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <h2>Vendas nos últimos 14 dias</h2>
          <div className="bars">
            {dias.map((x, i) => <div key={i} style={{ height: `${(x.val / max) * 100}%` }} data-t={`${x.d.toLocaleDateString('pt-BR')} · ${money(x.val)}`} />)}
          </div>
          <div className="mut" style={{ fontSize: 11, marginTop: 6, display: 'flex', justifyContent: 'space-between' }}><span>{dias[0].d.toLocaleDateString('pt-BR')}</span><span>hoje</span></div>
        </div>
        <div className="card">
          <h2>Atenção hoje</h2>
          {abertas.length > 0 && <div className="alert info">💳 {abertas.length} venda(s) aguardando pagamento. <button className="btn sm" onClick={() => go('maquininha')}>Abrir maquininha</button></div>}
          {semNota.length > 0 && <div className="alert bad">🧾 {semNota.length} venda(s) paga(s) sem nota. <button className="btn sm" onClick={() => go('vendas')}>Resolver</button></div>}
          {semConc.length > 0 && <div className="alert warn">🔗 {semConc.length} divergência(s) entre maquininha e vendas. <button className="btn sm" onClick={() => go('conciliacao')}>Conciliar</button></div>}
          {baixo.map((i) => <div key={i.id} className="alert warn">📦 Estoque baixo: <b>{i.nome}</b> ({i.estoque} un., mínimo {i.minimo})</div>)}
          {vencendo.map(({ i, l }) => <div key={i.id + l.codigo} className="alert bad">⏳ Lote <b>{l.codigo}</b> de {i.nome} ({l.qtd} un.) {diasAte(l.validade) < 0 ? `venceu há ${-diasAte(l.validade)} dias` : `vence em ${diasAte(l.validade)} dias`}{i.lote === l.codigo && ' — sai primeiro nas vendas'}</div>)}
          {docsVenc.map((d) => <div key={d.id} className="alert bad">📁 <b>{d.nome}</b> vence em {diasAte(d.validade)} dias. <button className="btn sm" onClick={() => go('documentos')}>Ver</button></div>)}
          {eventosPend.map((ev) => <div key={ev.id} className="alert warn">🎆 <b>{ev.nome}</b> em {diasAte(ev.data)} dias — {ev.checklist.filter((c) => !c.ok).length} pendência(s) de segurança. <button className="btn sm" onClick={() => go('eventos')}>Ver</button></div>)}
          {!abertas.length && !semNota.length && !baixo.length && !vencendo.length && !eventosPend.length && !docsVenc.length && <div className="alert ok">Tudo em dia.</div>}
        </div>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <h2>Mais vendidos (30 dias)</h2>
          <table><tbody>{top.map(([id, v]) => <tr key={id}><td>{L.item(id)?.nome}</td><td className="r">{money(v)}</td></tr>)}</tbody></table>
        </div>
        <div className="card">
          <h2>Últimas notas</h2>
          <table><tbody>
            {[...e.notas].reverse().slice(0, 6).map((n) => <tr key={n.id}><td><span className="tag blue">{n.tipo}</span> nº {n.numero}</td><td>{dataBR(n.data)}</td><td className="r">{money(n.valor)}</td></tr>)}
          </tbody></table>
        </div>
      </div>
    </>
  )
}

export function Pdv({ go, pre }: { go: Go; pre?: string }) {
  const e = useEstado()
  const L = lookup(e)
  const [aba, setAba] = useState<'produto' | 'servico'>('produto')
  const [busca, setBusca] = useState('')
  const [cart, setCart] = useState<LinhaVenda[]>([])
  const [cli, setCli] = useState(pre ?? 'c0')
  const [pg, setPg] = useState<Pagamento>('pix')
  const [trib, setTrib] = useState<Tributos | null>(null)
  const [busy, setBusy] = useState(false)
  const total = cart.reduce((s, l) => s + l.qtd * l.preco, 0)
  const lista = e.itens.filter((i) => i.tipo === aba && i.nome.toLowerCase().includes(busca.toLowerCase()))
  const add = (id: string) => {
    const it = L.item(id)!
    setCart((c) => (c.find((l) => l.itemId === id) ? c.map((l) => (l.itemId === id ? { ...l, qtd: l.qtd + 1 } : l)) : [...c, { itemId: id, qtd: 1, preco: it.preco }]))
  }
  useEffect(() => {
    let vivo = true
    if (!cart.length) { setTrib(null); return }
    calcular(cart.map((l) => ({ item: L.item(l.itemId)!, linha: l })), e.config, L.cliente(cli)).then((t) => vivo && setTrib(t))
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, cli, e.config.modo, e.config.ano])
  const temProd = cart.some((l) => L.item(l.itemId)?.tipo === 'produto')
  const temServ = cart.some((l) => L.item(l.itemId)?.tipo === 'servico')
  const cartao = pg === 'credito' || pg === 'debito'
  const finalizar = async () => {
    setBusy(true)
    const v = acoes.novaVenda(cli, cart, pg, cartao ? 'maquininha' : 'balcao')
    if (cartao) { setBusy(false); setCart([]); go('maquininha', v.id); return }
    await acoes.pagarEEmitir(v.id, true)
    setBusy(false)
    setCart([])
    go('notas')
  }
  const gerarPix = () => {
    const v = acoes.novaVenda(cli, cart, 'pix', 'balcao')
    setCart([])
    go('vendas', v.id)
  }
  return (
    <div className="pos">
      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <div className="who" style={{ flex: 'none' }}>
            <button className={aba === 'produto' ? 'on' : ''} onClick={() => setAba('produto')}>🎆 Produtos</button>
            <button className={aba === 'servico' ? 'on' : ''} onClick={() => setAba('servico')}>🛠 Serviços</button>
          </div>
          <input placeholder="Buscar…" value={busca} onChange={(x) => setBusca(x.target.value)} />
        </div>
        <div className="prod">
          {lista.map((i) => (
            <button key={i.id} onClick={() => add(i.id)}>
              <b>{i.nome}</b>
              <span>{money(i.preco)} · {i.tipo === 'produto' ? `${i.estoque} em estoque` : 'serviço'}</span>
              {i.tipo === 'produto' && i.lote && <span> · sai o lote {i.lote} (val. {dataBR(i.validade!)})</span>}
              {i.tipo === 'produto' && i.estoque < i.minimo && <div><span className="tag warn">estoque baixo</span></div>}
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>Venda</h2>
        <label>Cliente</label>
        <select value={cli} onChange={(x) => setCli(x.target.value)}>{e.clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
        <table style={{ marginTop: 10 }}>
          <tbody>
            {cart.map((l) => (
              <tr key={l.itemId}>
                <td>{L.item(l.itemId)?.nome}</td>
                <td style={{ width: 70 }}><input type="number" min={1} value={l.qtd} onChange={(x) => setCart(cart.map((c) => (c.itemId === l.itemId ? { ...c, qtd: Math.max(1, +x.target.value) } : c)))} /></td>
                <td className="r">{money(l.qtd * l.preco)}</td>
                <td><button className="btn sm" onClick={() => setCart(cart.filter((c) => c.itemId !== l.itemId))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cart.length && <div className="mut" style={{ padding: 14, textAlign: 'center' }}>Toque nos produtos para adicionar.</div>}
        {trib && (
          <div style={{ marginTop: 10, fontSize: 13 }} className="mut">
            CBS {money(trib.vCBS)} · IBS {money(trib.vIBS)} · ISS* {money(trib.vISS)} · ICMS* {money(trib.vICMS)}
            <div><span className={`tag ${trib.fonte === 'oficial' ? 'ok' : 'warn'}`}>{trib.fonte === 'oficial' ? 'calculadora oficial' : 'cálculo de demonstração'}</span></div>
            {trib.avisos.filter((a) => a.startsWith('Calculadora')).map((a) => <div key={a} className="alert warn" style={{ marginTop: 6 }}>{a}</div>)}
          </div>
        )}
        <div style={{ margin: '12px 0 6px', fontSize: 22, fontWeight: 800 }}>Total {money(total)}</div>
        <div className="mut" style={{ fontSize: 12, marginBottom: 10 }}>
          Vai gerar: {temProd && <span className="tag blue">{(L.cliente(cli)?.doc.length ?? 0) > 14 ? 'NF-e' : 'NFC-e'} (produtos)</span>} {temServ && <span className="tag blue">NFS-e (serviço)</span>}
        </div>
        <label>Pagamento</label>
        <select value={pg} onChange={(x) => setPg(x.target.value as Pagamento)}>{Object.entries(PG).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn pri" style={{ width: '100%', marginTop: 12 }} disabled={!cart.length || busy} onClick={finalizar}>
          {cartao ? 'Enviar para a maquininha →' : 'Receber e emitir notas'}
        </button>
        {pg === 'pix' && <button className="btn" style={{ width: '100%', marginTop: 8 }} disabled={!cart.length} onClick={gerarPix}>Gerar QR Code Pix</button>}
      </div>
    </div>
  )
}

export function Vendas({ go, pre }: { go: Go; pre?: string }) {
  const e = useEstado()
  const L = lookup(e)
  const [pix, setPix] = useState<string | undefined>(pre)
  const vendaPix = e.vendas.find((v) => v.id === pix)
  const pend = e.vendas.filter((v) => v.status === 'paga' && !v.notaIds.length)
  const [msg, setMsg] = useState('')
  return (
    <>
    {pend.length > 0 && <div className="alert bad" role="status">🧾 {pend.length} venda(s) paga(s) sem nota fiscal. <button className="btn sm pri" onClick={async () => { const k = await acoes.emitirPendentes(); setMsg(`${k} venda(s) com notas emitidas (simuladas).`) }}>Emitir todas de uma vez</button></div>}
    {msg && <div className="alert ok" role="status">{msg}</div>}
    <div className="card">
      <table>
        <thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Pagamento</th><th>Status</th><th>Notas</th><th className="r">Total</th><th /></tr></thead>
        <tbody>
          {[...e.vendas].reverse().slice(0, 80).map((v) => (
            <tr key={v.id}>
              <td>{v.numero}</td><td>{dataBR(v.data)} {horaBR(v.data)}</td><td>{L.cliente(v.clienteId)?.nome}</td><td>{PG[v.pagamento]}</td>
              <td><span className={`tag ${v.status === 'paga' ? 'ok' : 'warn'}`}>{v.status === 'paga' ? 'paga' : 'aguardando'}</span></td>
              <td>{v.notaIds.length ? v.notaIds.map((id) => <span key={id} className="tag blue" style={{ marginRight: 4 }}>{e.notas.find((n) => n.id === id)?.tipo}</span>) : <span className="mut">—</span>}</td>
              <td className="r">{money(totalVenda(v))}</td>
              <td className="r">
                {v.status === 'aberta' && (v.pagamento === 'credito' || v.pagamento === 'debito') && <button className="btn sm" onClick={() => go('maquininha', v.id)}>Cobrar</button>}
                {v.status === 'aberta' && !(v.pagamento === 'credito' || v.pagamento === 'debito') && <><button className="btn sm" onClick={() => setPix(v.id)}>Pix QR</button> <button className="btn sm" onClick={() => acoes.pagarEEmitir(v.id, true)}>Receber e emitir</button></>}
                {v.status === 'paga' && !v.notaIds.length && <button className="btn sm pri" onClick={() => acoes.emitirNotas(v.id)}>Emitir notas</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {vendaPix && <PixModal venda={vendaPix} fechar={() => setPix(undefined)} />}
    </div>
    </>
  )
}

export function Notas() {
  const e = useEstado()
  const L = lookup(e)
  const [f, setF] = useState('todas')
  const [sel, setSel] = useState<Nota | null>(null)
  const [aba, setAba] = useState<'doc' | 'xml' | 'calc'>('doc')
  const lista = [...e.notas].reverse().filter((n) => f === 'todas' || n.tipo === f)
  const nota = sel ? e.notas.find((n) => n.id === sel.id) ?? sel : null
  const [msg, setMsg] = useState('')
  const substituta = (n: Nota) => e.notas.find((x) => x.substituiId === n.id)
  const reemitiveis = e.notas.filter((n) => n.status === 'cancelada' && !substituta(n)).length
  const venda = nota ? L.venda(nota.vendaId) : undefined
  const cli = venda ? L.cliente(venda.clienteId) : undefined
  return (
    <>
      <div className="who" style={{ marginBottom: 12, width: 'fit-content' }}>
        {['todas', 'NF-e', 'NFC-e', 'NFS-e'].map((t) => <button key={t} className={f === t ? 'on' : ''} onClick={() => setF(t)}>{t}</button>)}
      </div>
      {reemitiveis > 0 && <div className="alert warn" role="status">♻ {reemitiveis} nota(s) cancelada(s) ainda sem substituta. <button className="btn sm pri" onClick={async () => { const k = await acoes.reemitirCanceladas(); setMsg(`${k} nota(s) reemitida(s) com número novo (simuladas).`) }}>Reemitir todas</button></div>}
      {msg && <div className="alert ok" role="status">{msg}</div>}
      <div className="card">
        <table>
          <thead><tr><th>Tipo</th><th>Nº</th><th>Data</th><th>Cliente</th><th>Status</th><th className="r">Valor</th><th className="r">CBS+IBS</th><th /></tr></thead>
          <tbody>
            {lista.slice(0, 100).map((n) => {
              const c = L.cliente(L.venda(n.vendaId)?.clienteId ?? '')
              return (
                <tr key={n.id}>
                  <td><span className="tag blue">{n.tipo}</span></td><td>{n.numero}</td><td>{dataBR(n.data)}</td><td>{c?.nome}</td>
                  <td><span className={`tag ${n.status === 'autorizada' ? 'ok' : 'bad'}`}>{n.status}</span>{n.substituiId && <div className="mut" style={{ fontSize: 11 }}>reemissão da nº {e.notas.find((x) => x.id === n.substituiId)?.numero}</div>}{substituta(n) && <div className="mut" style={{ fontSize: 11 }}>substituída pela nº {substituta(n)!.numero}</div>}</td>
                  <td className="r">{money(n.valor)}</td><td className="r">{money(n.tributos.vCBS + n.tributos.vIBS)}</td>
                  <td className="r"><button className="btn sm" onClick={() => { setSel(n); setAba('doc') }}>Abrir</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {nota && (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setSel(null)}>
          <div onClick={(x) => x.stopPropagation()}>
            <div className="row noprint" style={{ marginBottom: 12 }}>
              <div className="who" style={{ flex: 'none' }}>
                <button className={aba === 'doc' ? 'on' : ''} onClick={() => setAba('doc')}>Documento</button>
                <button className={aba === 'calc' ? 'on' : ''} onClick={() => setAba('calc')}>Memória de cálculo</button>
                <button className={aba === 'xml' ? 'on' : ''} onClick={() => setAba('xml')}>XML</button>
              </div>
              <div style={{ textAlign: 'right', flex: 'none' }}>
                <button className="btn" onClick={() => window.print()}>🖨 Imprimir</button>{' '}
                {nota.status === 'autorizada' && <button className="btn" onClick={() => acoes.cancelarNota(nota.id)}>Cancelar nota</button>}{' '}
                {nota.status === 'cancelada' && !substituta(nota) && <button className="btn pri" onClick={async () => { await acoes.reemitirNota(nota.id); setSel(null); setMsg('Nota reemitida com número novo (simulada).') }}>♻ Reemitir</button>}{' '}
                <button className="btn" onClick={() => setSel(null)}>Fechar</button>
              </div>
            </div>
            {aba === 'doc' && (
              <div className="danfe">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div><b style={{ fontSize: 16 }}>{e.config.empresa}</b><br />CNPJ {e.config.cnpj} · {e.config.cidade}/{e.config.uf}</div>
                  <div style={{ textAlign: 'right' }}><b>{nota.tipo === 'NFS-e' ? 'NOTA FISCAL DE SERVIÇO' : nota.tipo === 'NF-e' ? 'DANFE — NF-e' : 'NFC-e (consumidor)'}</b><br />Nº {nota.numero} · Série {nota.serie}<br />{dataBR(nota.data)} {horaBR(nota.data)}</div>
                </div>
                {nota.status === 'cancelada' && <div style={{ color: '#b00', fontWeight: 800, fontSize: 22, margin: '8px 0' }}>CANCELADA</div>}
                <hr />
                <div><b>Destinatário:</b> {cli?.nome} {cli?.doc && `· ${cli.doc}`} · {cli?.cidade}/{cli?.uf}</div>
                <table style={{ marginTop: 10 }}>
                  <thead><tr><th>Item</th><th>Código</th><th className="r">Qtd</th><th className="r">Unit.</th><th className="r">Total</th></tr></thead>
                  <tbody>
                    {venda?.linhas.filter((l) => (L.item(l.itemId)?.tipo === 'servico') === (nota.tipo === 'NFS-e')).map((l) => {
                      const it = L.item(l.itemId)
                      return <tr key={l.itemId}><td>{it?.nome}{l.baixas?.length ? <div style={{ fontSize: 11, color: '#555' }}>{l.baixas.map((b) => `Lote ${b.lote} (val. ${dataBR(b.validade)}) × ${b.qtd}`).join(' · ')}</div> : it?.lote ? <div style={{ fontSize: 11, color: '#555' }}>Lote {it.lote} · val. {dataBR(it.validade!)}</div> : null}</td><td>{it?.codigo}</td><td className="r">{l.qtd}</td><td className="r">{money(l.preco)}</td><td className="r">{money(l.qtd * l.preco)}</td></tr>
                    })}
                  </tbody>
                </table>
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between' }}>
                  <div>CBS {money(nota.tributos.vCBS)} · IBS {money(nota.tributos.vIBS)}{nota.tributos.vISS > 0 && ` · ISS ${money(nota.tributos.vISS)}`}{nota.tributos.vICMS > 0 && ` · ICMS ${money(nota.tributos.vICMS)}`}</div>
                  <b style={{ fontSize: 18 }}>Total {money(nota.valor)}</b>
                </div>
                <hr />
                <div style={{ fontSize: 11, wordBreak: 'break-all' }}>Chave de acesso: {nota.chave}<br />Protocolo: {nota.protocolo}</div>
                <div style={{ fontSize: 11, marginTop: 6, color: '#a40' }}>DOCUMENTO SIMULADO — ambiente de demonstração, sem valor fiscal.</div>
              </div>
            )}
            {aba === 'calc' && (
              <div>
                <span className={`tag ${nota.tributos.fonte === 'oficial' ? 'ok' : 'warn'}`}>{nota.tributos.fonte === 'oficial' ? 'Calculadora oficial da Receita' : 'Cálculo de demonstração'}</span>
                <pre>{nota.tributos.memoria.join('\n')}</pre>
                {nota.tributos.avisos.map((a) => <div key={a} className="alert warn">{a}</div>)}
              </div>
            )}
            {aba === 'xml' && <pre>{nota.xml}</pre>}
          </div>
        </div>
      )}
    </>
  )
}
