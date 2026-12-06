import { useState } from 'react'
import { acoes, dataBR, horaBR, lookup, money, totalVenda, useEstado } from './store'
import { testarCalculadora } from './tax'
import { SEGMENTOS } from './segmentos'
import { pgNome, type Go } from './views1'
import { Orcamento } from './views3'
import { ImportarCsv } from './views4'
import type { Cliente, Item } from './types'

export function Maquininha({ go, pre }: { go: Go; pre?: string }) {
  const e = useEstado()
  const L = lookup(e)
  const abertas = e.vendas.filter((v) => v.status === 'aberta')
  const [vid, setVid] = useState(pre && abertas.find((v) => v.id === pre) ? pre : abertas[0]?.id ?? '')
  const [valorAvulso, setValorAvulso] = useState(150)
  const [tipo, setTipo] = useState<'credito' | 'debito' | 'pix'>('credito')
  const [parc, setParc] = useState(1)
  const [band, setBand] = useState('Visa')
  const [msg, setMsg] = useState('')
  const venda = e.vendas.find((v) => v.id === vid)
  const valor = venda ? totalVenda(venda) : valorAvulso
  const ultimo = [...e.maquina].reverse()[0]
  const aprovar = async () => {
    setMsg('Processando…')
    const p = await acoes.pagamentoMaquina(valor, tipo, tipo === 'credito' ? parc : 1, band, venda?.id)
    setMsg(p.conciliado ? '✔ APROVADO — venda baixada e nota emitida automaticamente' : '✔ APROVADO — sem venda ligada: concilie abaixo')
    const rest = e.vendas.filter((v) => v.status === 'aberta' && v.id !== venda?.id)
    setVid(rest[0]?.id ?? '')
  }
  return (
    <div className="grid g2">
      <div className="card">
        <h2>Maquininha (simulador)</h2>
        <div className="mut" style={{ fontSize: 12, marginBottom: 10 }}>Representa o aviso que a maquininha envia ao sistema quando o cliente paga. Na versão real, cada marca (Stone, Cielo, Mercado Pago…) envia esse aviso por webhook/API.</div>
        <div className="term">
          <div className="scr">
            {msg || (<>VALOR A COBRAR<br /><span style={{ fontSize: 26 }}>{money(valor)}</span><br />{tipo.toUpperCase()}{tipo === 'credito' && ` ${parc}x`} · {band}</>)}
          </div>
          <label>Venda aguardando pagamento</label>
          <select value={vid} onChange={(x) => { setVid(x.target.value); setMsg('') }}>
            <option value="">— cobrança avulsa —</option>
            {abertas.map((v) => <option key={v.id} value={v.id}>#{v.numero} · {L.cliente(v.clienteId)?.nome} · {money(totalVenda(v))}</option>)}
          </select>
          {!venda && <><label style={{ marginTop: 8 }}>Valor</label><input type="number" value={valorAvulso} onChange={(x) => setValorAvulso(+x.target.value)} /></>}
          <div className="row" style={{ marginTop: 8 }}>
            <div><label>Forma</label><select value={tipo} onChange={(x) => setTipo(x.target.value as typeof tipo)}><option value="credito">Crédito</option><option value="debito">Débito</option><option value="pix">Pix</option></select></div>
            <div><label>Parcelas</label><input type="number" min={1} max={12} value={parc} disabled={tipo !== 'credito'} onChange={(x) => setParc(+x.target.value)} /></div>
          </div>
          <label style={{ marginTop: 8 }}>Bandeira</label>
          <select value={band} onChange={(x) => setBand(x.target.value)}>{['Visa', 'Mastercard', 'Elo', 'Amex'].map((b) => <option key={b}>{b}</option>)}</select>
          <button className="btn pri" style={{ width: '100%', marginTop: 14 }} onClick={aprovar}>Aprovar pagamento</button>
        </div>
        {!abertas.length && <div className="alert info" style={{ marginTop: 12 }}>Nenhuma venda aguardando. Crie uma em “Nova venda” escolhendo Crédito ou Débito. <button className="btn sm" onClick={() => go('pdv')}>Nova venda</button></div>}
      </div>
      <div className="card">
        <h2>Aviso recebido (exemplo do que chega ao sistema)</h2>
        <pre>{ultimo ? JSON.stringify({ evento: 'pagamento.aprovado', nsu: ultimo.nsu, valor: ultimo.valor, forma: ultimo.tipo, parcelas: ultimo.parcelas, bandeira: ultimo.bandeira, horario: ultimo.hora }, null, 2) : 'Aguardando o primeiro pagamento…'}</pre>
        <h2 style={{ marginTop: 14 }}>Pagamentos recebidos</h2>
        <table>
          <thead><tr><th>Hora</th><th>NSU</th><th>Forma</th><th className="r">Valor</th><th>Situação</th></tr></thead>
          <tbody>
            {[...e.maquina].reverse().slice(0, 12).map((m) => (
              <tr key={m.id}>
                <td>{dataBR(m.hora)} {horaBR(m.hora)}</td><td>{m.nsu}</td><td>{m.tipo} {m.parcelas > 1 && `${m.parcelas}x`} · {m.bandeira}</td><td className="r">{money(m.valor)}</td>
                <td>{m.conciliado ? <span className="tag ok">conciliado</span> : <span className="tag warn">sem venda</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const vazioItem = (): Item => ({ id: `i${Date.now()}`, nome: '', tipo: 'produto', categoria: '', codigo: '36041000', cst: '000', cClassTrib: '000001', preco: 0, unidade: 'UN', estoque: 0, minimo: 0 })

export function Catalogo() {
  const e = useEstado()
  const [ed, setEd] = useState<Item | null>(null)
  const [imp, setImp] = useState(false)
  const [lote, setLote] = useState<{ item: Item; codigo: string; validade: string; qtd: number } | null>(null)
  const set = (k: keyof Item, v: string | number) => ed && setEd({ ...ed, [k]: v })
  return (
    <>
      <div className="alert info">Códigos NCM/NBS aqui são exemplos para o protótipo. Antes de usar de verdade, confirme cada um com o contador (o NCM define a tributação).</div>
      <div className="card">
        <div className="row" style={{ marginBottom: 10, justifyContent: 'flex-end' }}><button className="btn" style={{ flex: 'none' }} onClick={() => setImp(true)}>⬆ Importar planilha</button><button className="btn pri" style={{ flex: 'none' }} onClick={() => setEd(vazioItem())}>+ Novo item</button></div>
        <table>
          <thead><tr><th>Item</th><th>Tipo</th><th>NCM/NBS</th><th>Lote / validade</th><th>Estoque</th><th className="r">Custo</th><th className="r">Preço</th><th className="r">Margem</th><th /></tr></thead>
          <tbody>
            {e.itens.map((i) => (
              <tr key={i.id}>
                <td><b>{i.nome}</b><div className="mut" style={{ fontSize: 12 }}>{i.categoria}{i.classe && ` · ${i.classe}`}</div></td>
                <td><span className="tag">{i.tipo}</span></td><td>{/^0+$/.test(i.codigo) ? <span className="tag warn" title="Marcador: o contador define o código oficial">a definir</span> : i.codigo}</td>
                <td style={{ fontSize: 12.5 }}>{i.lotes?.filter((l) => l.qtd > 0).sort((a, b) => a.validade.localeCompare(b.validade)).map((l, k) => <div key={l.codigo}>{k === 0 && <span className="tag warn" title="Sai primeiro nas vendas">1º</span>} {l.codigo} · {dataBR(l.validade)} · {l.qtd} un.</div>) ?? '—'}{i.tipo === 'produto' && <button className="btn sm" style={{ marginTop: 4 }} onClick={() => setLote({ item: i, codigo: '', validade: '', qtd: 0 })}>+ Receber lote</button>}</td>
                <td style={{ minWidth: 120 }}>{i.tipo === 'produto' ? <><span className={i.estoque < i.minimo ? 'tag warn' : ''}>{i.estoque}</span><div className="progress"><i style={{ width: `${Math.min(100, (i.estoque / Math.max(1, i.minimo * 3)) * 100)}%` }} /></div></> : '—'}</td>
                <td className="r">{i.custo ? money(i.custo) : '—'}</td><td className="r">{money(i.preco)}</td><td className="r">{i.custo ? <span className={`tag ${(1 - i.custo / i.preco) < 0.35 ? 'warn' : 'ok'}`}>{Math.round((1 - i.custo / i.preco) * 100)}%</span> : '—'}</td>
                <td className="r"><button className="btn sm" onClick={() => setEd(i)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lote && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Receber lote" onClick={() => setLote(null)}>
          <div onClick={(x) => x.stopPropagation()}>
            <h2>Receber lote — {lote.item.nome}</h2>
            <div className="mut" style={{ fontSize: 13, marginBottom: 8 }}>Nas vendas, o sistema tira sempre do lote que vence primeiro. Se o código já existir, a quantidade é somada.</div>
            <div className="row">
              <div><label htmlFor="lc">Código do lote</label><input id="lc" value={lote.codigo} onChange={(x) => setLote({ ...lote, codigo: x.target.value })} /></div>
              <div><label htmlFor="lv">Validade</label><input id="lv" type="date" value={lote.validade} onChange={(x) => setLote({ ...lote, validade: x.target.value })} /></div>
              <div><label htmlFor="lq">Quantidade</label><input id="lq" type="number" min={1} value={lote.qtd || ''} onChange={(x) => setLote({ ...lote, qtd: +x.target.value })} /></div>
            </div>
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn" onClick={() => setLote(null)}>Cancelar</button> <button className="btn pri" disabled={!lote.codigo || !lote.validade || lote.qtd < 1} onClick={() => { acoes.receberLote(lote.item.id, lote.codigo.trim(), lote.validade, lote.qtd); setLote(null) }}>Receber</button></div>
          </div>
        </div>
      )}
      {imp && <ImportarCsv fechar={() => setImp(false)} />}
      {ed && (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setEd(null)}>
          <div onClick={(x) => x.stopPropagation()}>
            <h2>{ed.nome || 'Novo item'}</h2>
            <div className="row"><div><label>Nome</label><input value={ed.nome} onChange={(x) => set('nome', x.target.value)} /></div><div><label>Tipo</label><select value={ed.tipo} onChange={(x) => set('tipo', x.target.value)}><option value="produto">Produto</option><option value="servico">Serviço</option></select></div></div>
            <div className="row" style={{ marginTop: 8 }}><div><label>Categoria</label><input value={ed.categoria} onChange={(x) => set('categoria', x.target.value)} /></div><div><label>{ed.tipo === 'produto' ? 'NCM' : 'NBS'}</label><input value={ed.codigo} onChange={(x) => set('codigo', x.target.value)} /></div><div><label>Custo</label><input type="number" value={ed.custo ?? 0} onChange={(x) => set('custo', +x.target.value)} /></div><div><label>Preço</label><input type="number" value={ed.preco} onChange={(x) => set('preco', +x.target.value)} /></div></div>
            {ed.tipo === 'produto' && <div className="row" style={{ marginTop: 8 }}><div><label>Estoque</label><input type="number" value={ed.estoque} disabled={!!ed.lotes?.length} title={ed.lotes?.length ? 'O estoque deste item é a soma dos lotes' : ''} onChange={(x) => set('estoque', +x.target.value)} /></div><div><label>Mínimo</label><input type="number" value={ed.minimo} onChange={(x) => set('minimo', +x.target.value)} /></div><div><label>Lote</label><input value={ed.lote ?? ''} onChange={(x) => set('lote', x.target.value)} /></div><div><label>Validade</label><input type="date" value={ed.validade ?? ''} onChange={(x) => set('validade', x.target.value)} /></div></div>}
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn" onClick={() => setEd(null)}>Cancelar</button> <button className="btn pri" disabled={!ed.nome} onClick={() => { acoes.salvarItem(ed); setEd(null) }}>Salvar</button></div>
          </div>
        </div>
      )}
    </>
  )
}

export function Clientes({ go }: { go: Go }) {
  const e = useEstado()
  const [n, setN] = useState<Cliente>({ id: '', nome: '', doc: '', cidade: 'Natal', uf: 'RN', municipio: 2408102 })
  return (
    <div className="grid g2">
      <div className="card">
        <table>
          <thead><tr><th>Cliente</th><th>CPF/CNPJ</th><th>Cidade</th><th className="r">Compras</th><th /></tr></thead>
          <tbody>
            {e.clientes.map((c) => {
              const tot = e.vendas.filter((v) => v.clienteId === c.id).reduce((s, v) => s + totalVenda(v), 0)
              return <tr key={c.id}><td>{c.nome}</td><td>{c.doc || '—'}</td><td>{c.cidade}/{c.uf}</td><td className="r">{money(tot)}</td><td className="r"><button className="btn sm" onClick={() => go('pdv', c.id)}>Vender</button></td></tr>
            })}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h2>Novo cliente</h2>
        <label>Nome</label><input value={n.nome} onChange={(x) => setN({ ...n, nome: x.target.value })} />
        <label style={{ marginTop: 8 }}>CPF/CNPJ</label><input value={n.doc} onChange={(x) => setN({ ...n, doc: x.target.value })} />
        <div className="row" style={{ marginTop: 8 }}><div><label>Cidade</label><input value={n.cidade} onChange={(x) => setN({ ...n, cidade: x.target.value })} /></div><div><label>UF</label><input value={n.uf} onChange={(x) => setN({ ...n, uf: x.target.value.toUpperCase().slice(0, 2) })} /></div><div><label>Cód. IBGE</label><input type="number" value={n.municipio} onChange={(x) => setN({ ...n, municipio: +x.target.value })} /></div></div>
        <button className="btn pri" style={{ marginTop: 12 }} disabled={!n.nome} onClick={() => { acoes.salvarCliente({ ...n, id: `c${Date.now()}` }); setN({ ...n, nome: '', doc: '' }) }}>Cadastrar</button>
      </div>
    </div>
  )
}

export function Eventos({ go }: { go: Go }) {
  const e = useEstado()
  const L = lookup(e)
  const [orc, setOrc] = useState<(typeof e.eventos)[number] | null>(null)
  return (
    <>
      <div className="alert info">Diferencial para quem vende e também presta serviço: cada show tem um checklist de segurança e documentos. A lista abaixo é um exemplo — confirme as exigências da sua cidade e dos órgãos competentes.</div>
      <div className="grid g2">
        {e.eventos.map((ev) => {
          const ok = ev.checklist.filter((c) => c.ok).length
          const dias = Math.round((new Date(ev.data).getTime() - Date.now()) / 86400000)
          return (
            <div className="card" key={ev.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div><h2 style={{ marginBottom: 2 }}>🎆 {ev.nome}</h2><div className="sub">{L.cliente(ev.clienteId)?.nome} · {ev.cidade} · {dataBR(ev.data)} (em {dias} dias)</div></div>
                <span className={`tag ${ok === ev.checklist.length ? 'ok' : dias < 15 ? 'bad' : 'warn'}`}>{ok}/{ev.checklist.length}</span>
              </div>
              <div className="progress" style={{ margin: '10px 0' }}><i style={{ width: `${(ok / ev.checklist.length) * 100}%` }} /></div>
              {ev.checklist.map((c, i) => <label key={i} className="check"><input type="checkbox" checked={c.ok} onChange={() => acoes.toggleCheck(ev.id, i)} />{c.texto}</label>)}
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>{money(ev.valor)}</b><span><button className="btn sm" onClick={() => setOrc(ev)}>Orçamento</button> <button className="btn sm" onClick={() => go('pdv', ev.clienteId)}>Faturar serviço</button></span></div>
            </div>
          )
        })}
      </div>
      {orc && <Orcamento ev={orc} fechar={() => setOrc(null)} />}
    </>
  )
}

function agrupar<T>(arr: T[], chave: (x: T) => string, valor: (x: T) => number) {
  const m = new Map<string, number>()
  for (const x of arr) m.set(chave(x), (m.get(chave(x)) ?? 0) + valor(x))
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export function Contadora() {
  const e = useEstado()
  const L = lookup(e)
  const [dias, setDias] = useState(30)
  const [env, setEnv] = useState(false)
  const vs = e.vendas.filter((v) => Date.now() - new Date(v.data).getTime() < dias * 86400000)
  const ns = e.notas.filter((n) => n.status === 'autorizada' && Date.now() - new Date(n.data).getTime() < dias * 86400000)
  const linhas = vs.flatMap((v) => v.linhas.map((l) => ({ v, l })))
  const porCat = agrupar(linhas, (x) => `${L.item(x.l.itemId)?.tipo === 'servico' ? 'Serviço' : 'Produto'} · ${L.item(x.l.itemId)?.categoria}`, (x) => x.l.qtd * x.l.preco)
  const porPg = agrupar(vs, (v) => pgNome(v.pagamento), totalVenda)
  const porCid = agrupar(vs, (v) => L.cliente(v.clienteId)?.cidade ?? '', totalVenda)
  const tot = (f: (n: (typeof ns)[number]) => number) => ns.reduce((s, n) => s + f(n), 0)
  const csv = () => {
    const cab = 'tipo;numero;data;cliente;valor;cbs;ibs;iss;icms;status\n'
    const corpo = e.notas.map((n) => `${n.tipo};${n.numero};${dataBR(n.data)};${L.cliente(L.venda(n.vendaId)?.clienteId ?? '')?.nome};${n.valor.toFixed(2)};${n.tributos.vCBS.toFixed(2)};${n.tributos.vIBS.toFixed(2)};${n.tributos.vISS.toFixed(2)};${n.tributos.vICMS.toFixed(2)};${n.status}`).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + cab + corpo], { type: 'text/csv' }))
    a.download = 'notas-para-contabilidade.csv'
    a.click()
  }
  const bloco = (t: string, d: [string, number][]) => (
    <div className="card"><h2>{t}</h2><table><tbody>{d.map(([k, v]) => <tr key={k}><td>{k}</td><td className="r">{money(v)}</td></tr>)}</tbody></table></div>
  )
  return (
    <>
      <div className="row noprint" style={{ marginBottom: 14 }}>
        <div className="who" style={{ flex: 'none' }}>{[7, 30, 90].map((d) => <button key={d} className={dias === d ? 'on' : ''} onClick={() => setDias(d)}>{d} dias</button>)}</div>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          <button className="btn" onClick={csv}>⬇ Baixar CSV</button> <button className="btn" onClick={() => window.print()}>🖨 PDF / imprimir</button> <button className="btn pri" onClick={() => setEnv(true)}>✉ Enviar para a contadora</button>
        </div>
      </div>
      {env && <div className="alert ok">Simulação: o resumo seria enviado por e-mail com o CSV e o PDF anexados, todo mês no dia 5. (Na versão real, é só informar o e-mail dela.)</div>}
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <div className="card kpi"><div className="l">Total vendido</div><div className="v">{money(vs.reduce((s, v) => s + totalVenda(v), 0))}</div></div>
        <div className="card kpi"><div className="l">Notas de produto</div><div className="v">{ns.filter((n) => n.tipo !== 'NFS-e').length}</div><div className="d">{money(tot((n) => (n.tipo !== 'NFS-e' ? n.valor : 0)))}</div></div>
        <div className="card kpi"><div className="l">Notas de serviço</div><div className="v">{ns.filter((n) => n.tipo === 'NFS-e').length}</div><div className="d">{money(tot((n) => (n.tipo === 'NFS-e' ? n.valor : 0)))}</div></div>
        <div className="card kpi"><div className="l">CBS / IBS / ISS*</div><div className="v" style={{ fontSize: 17 }}>{money(tot((n) => n.tributos.vCBS))} · {money(tot((n) => n.tributos.vIBS))} · {money(tot((n) => n.tributos.vISS))}</div></div>
      </div>
      <div className="grid g2">
        {bloco('Por categoria', porCat)}
        {bloco('Por forma de pagamento', porPg)}
        {bloco('Por cidade do cliente', porCid)}
        <div className="card"><h2>Observação</h2><div className="mut" style={{ fontSize: 13 }}>* ISS e ICMS aparecem apenas como informativo no protótipo, com alíquotas configuráveis. A apuração oficial é feita pela contabilidade durante a transição da reforma tributária.</div></div>
      </div>
    </>
  )
}

export function Config() {
  const e = useEstado()
  const c = e.config
  const [ok, setOk] = useState<boolean | null>(null)
  return (
    <div className="grid g2">
      <div className="card">
        <h2>Calculadora de Tributos (Receita Federal)</h2>
        <label>Modo</label>
        <select value={c.modo} onChange={(x) => acoes.config({ modo: x.target.value as typeof c.modo })}><option value="demonstracao">Demonstração (cálculo local simples)</option><option value="oficial">Calculadora oficial (API da Receita)</option></select>
        <label style={{ marginTop: 8 }}>Endereço da API</label><input value={c.urlCalculadora} onChange={(x) => acoes.config({ urlCalculadora: x.target.value })} />
        <div style={{ marginTop: 8 }}><button className="btn" onClick={async () => setOk(await testarCalculadora(c.urlCalculadora))}>Testar conexão</button> {ok === true && <span className="tag ok">conectada</span>} {ok === false && <span className="tag bad">não encontrada</span>}</div>
        <div className="row" style={{ marginTop: 8 }}><div><label>Ano do fato gerador</label><input type="number" value={c.ano} onChange={(x) => acoes.config({ ano: +x.target.value })} /></div><div><label>CBS %</label><input type="number" step="0.1" value={c.aliqCBS} onChange={(x) => acoes.config({ aliqCBS: +x.target.value })} /></div><div><label>IBS %</label><input type="number" step="0.1" value={c.aliqIBS} onChange={(x) => acoes.config({ aliqIBS: +x.target.value })} /></div></div>
        <div className="row" style={{ marginTop: 8 }}><div><label>ISS % (informativo)</label><input type="number" value={c.aliqISS} onChange={(x) => acoes.config({ aliqISS: +x.target.value })} /></div><div><label>ICMS % (informativo)</label><input type="number" value={c.aliqICMS} onChange={(x) => acoes.config({ aliqICMS: +x.target.value })} /></div></div>
        <div className="alert info" style={{ marginTop: 12, fontSize: 12.5 }}>A calculadora oficial é um programa (Java 25) que roda no seu computador ou servidor, em <code>http://localhost:8080/api</code>. No modo oficial o sistema envia a venda para ela e usa o resultado; se ela estiver desligada, volta sozinho para a demonstração. Para anos a partir de 2027, as alíquotas acima são enviadas à API.</div>
      </div>
      <div className="card" style={{ gridColumn: '1 / -1' }}>
        <h2>Modelo de segmento</h2>
        <div className="mut" style={{ fontSize: 13, marginBottom: 10 }}>Escolha o tipo de negócio para começar com um catálogo e cores prontos. Atenção: troca os dados de demonstração (o modo da calculadora é mantido).</div>
        <div className="grid g4">
          {SEGMENTOS.map((sg) => (
            <button key={sg.id} className="btn" style={{ textAlign: 'left', padding: 14, borderColor: c.segmento === sg.id || (!c.segmento && sg.id === 'fogos') ? sg.cor : undefined, borderWidth: 2 }} aria-pressed={c.segmento === sg.id}
              onClick={() => { if (confirm(`Trocar para “${sg.nome}”? Os dados de demonstração serão refeitos.`)) acoes.aplicarSegmento(sg.id) }}>
              <div style={{ fontSize: 26 }}>{sg.emoji}</div><b>{sg.nome}</b><div className="mut" style={{ fontSize: 12, marginTop: 4 }}>{sg.descricao}</div>
              <div style={{ marginTop: 8, width: 36, height: 8, borderRadius: 4, background: sg.cor }} />
            </button>
          ))}
        </div>
        <div className="alert warn" style={{ marginTop: 10, fontSize: 12.5 }}>Nos modelos novos os códigos NCM/NBS aparecem como 00000000: são marcadores, não códigos oficiais. O contador define o código de cada produto antes de qualquer uso real.</div>
      </div>
      <div className="card">
        <h2>Empresa e automação</h2>
        <label>Empresa</label><input value={c.empresa} onChange={(x) => acoes.config({ empresa: x.target.value })} />
        <label style={{ marginTop: 8 }}>Cor da marca (cada empresa cliente pode ter a sua)</label><input type="color" value={c.cor} onChange={(x) => acoes.config({ cor: x.target.value })} style={{ height: 40, padding: 2 }} />
        <div className="row" style={{ marginTop: 8 }}><div><label>CNPJ</label><input value={c.cnpj} onChange={(x) => acoes.config({ cnpj: x.target.value })} /></div><div><label>Cidade</label><input value={c.cidade} onChange={(x) => acoes.config({ cidade: x.target.value })} /></div></div>
        <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={c.autoEmitir} onChange={(x) => acoes.config({ autoEmitir: x.target.checked })} />Emitir a nota automaticamente quando a maquininha aprovar o pagamento</label>
        <div className="alert warn" style={{ marginTop: 10, fontSize: 12.5 }}>Protótipo: as notas são simuladas. Para valer de verdade é preciso certificado digital, ambiente de homologação e um emissor autorizado (próprio ou serviço de emissão por API).</div>
        <button className="btn" style={{ marginTop: 8 }} onClick={() => { if (confirm('Voltar aos dados de demonstração?')) acoes.reset() }}>Restaurar dados de demonstração</button>
      </div>
    </div>
  )
}
