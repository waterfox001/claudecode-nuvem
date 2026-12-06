import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { acoes, dataBR, money, useEstado } from './store'
import type { Item, Venda } from './types'
import { totalVenda } from './store'

const dias = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 86400000)

export function Documentos() {
  const e = useEstado()
  return (
    <>
      <div className="alert info">Controle de licenças e documentos da empresa, com aviso antes de vencer. Os nomes e órgãos são exemplos — cadastre os documentos reais da sua cidade.</div>
      <div className="card">
        <table>
          <thead><tr><th>Documento</th><th>Órgão</th><th>Validade</th><th>Situação</th></tr></thead>
          <tbody>
            {[...e.documentos].sort((a, b) => a.validade.localeCompare(b.validade)).map((d) => {
              const n = dias(d.validade)
              return (
                <tr key={d.id}>
                  <td><b>{d.nome}</b></td><td>{d.orgao}</td>
                  <td><input type="date" value={d.validade} onChange={(x) => acoes.docValidade(d.id, x.target.value)} style={{ width: 160 }} /></td>
                  <td><span className={`tag ${n < 0 ? 'bad' : n < 60 ? 'warn' : 'ok'}`}>{n < 0 ? `vencido há ${-n} dias` : `vence em ${n} dias`}</span> <span className="mut">{dataBR(d.validade)}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** QR Code de Pix SIMULADO: não é uma chave nem uma cobrança reais. */
export function PixModal({ venda, fechar }: { venda: Venda; fechar: () => void }) {
  const [img, setImg] = useState('')
  const e = useEstado()
  const ok = e.vendas.find((v) => v.id === venda.id)?.status === 'paga'
  const valor = totalVenda(venda)
  const codigo = `PIX-SIMULADO|${e.config.cnpj}|${valor.toFixed(2)}|venda${venda.numero}`
  useEffect(() => {
    QRCode.toDataURL(codigo, { margin: 1, width: 240 }).then(setImg)
  }, [codigo])
  const pagar = async () => {
    await acoes.pagamentoMaquina(valor, 'pix', 1, 'Pix', venda.id)
  }
  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={fechar}>
      <div onClick={(x) => x.stopPropagation()} style={{ maxWidth: 420, textAlign: 'center' }}>
        <h2>Pix — venda #{venda.numero}</h2>
        <div style={{ fontSize: 28, fontWeight: 800 }}>{money(valor)}</div>
        {img && <img src={img} alt="QR Code Pix simulado" style={{ background: '#fff', padding: 8, borderRadius: 10, margin: '12px 0' }} />}
        <div className="mut" style={{ fontSize: 12, wordBreak: 'break-all' }}>{codigo}</div>
        <div className="alert warn" style={{ marginTop: 10, fontSize: 12 }}>QR de demonstração. Na versão real, é gerado pelo banco/gateway e o pagamento chega por aviso automático.</div>
        {ok ? <div className="alert ok">✔ Pix recebido — venda baixada e nota emitida.</div> : <button className="btn pri" onClick={pagar}>Simular Pix recebido</button>}
        <div style={{ marginTop: 10 }}><button className="btn" onClick={fechar}>Fechar</button></div>
      </div>
    </div>
  )
}

const MODELO = 'nome;tipo;categoria;codigo;preco;custo;estoque;minimo;lote;validade\nBateria 36 tiros;produto;Baterias;36041000;129,90;68,00;40;10;L2612-A;2028-05-01\n'

export function ImportarCsv({ fechar }: { fechar: () => void }) {
  const [msg, setMsg] = useState('')
  const ler = async (f: File) => {
    const txt = (await f.text()).replace(/^﻿/, '')
    const linhas = txt.split(/\r?\n/).filter((l) => l.trim())
    const num = (s: string) => Number((s ?? '0').replace(/\./g, '').replace(',', '.')) || 0
    const novos: Item[] = linhas.slice(1).map((l, i) => {
      const c = l.split(';')
      const tipo = c[1]?.trim().toLowerCase().startsWith('s') ? 'servico' : 'produto'
      return { id: `imp${Date.now()}${i}`, nome: c[0]?.trim(), tipo, categoria: c[2]?.trim() || 'Importados', codigo: c[3]?.trim() || '36041000', cst: '000', cClassTrib: '000001', preco: num(c[4]), custo: num(c[5]), unidade: 'UN', estoque: num(c[6]), minimo: num(c[7]), lote: c[8]?.trim() || undefined, validade: /^\d{4}-\d{2}-\d{2}$/.test(c[9]?.trim() ?? '') ? c[9].trim() : undefined } as Item
    }).filter((i) => i.nome && i.preco > 0)
    acoes.importarItens(novos)
    setMsg(`${novos.length} item(ns) importado(s).`)
  }
  const baixar = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + MODELO], { type: 'text/csv' }))
    a.download = 'modelo-importacao.csv'
    a.click()
  }
  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={fechar}>
      <div onClick={(x) => x.stopPropagation()}>
        <h2>Importar produtos e serviços (planilha CSV)</h2>
        <p className="mut" style={{ fontSize: 13 }}>No Excel: salvar como “CSV (separado por ponto e vírgula)”. Colunas: nome; tipo (produto/serviço); categoria; código NCM/NBS; preço; custo; estoque; mínimo; lote; validade.</p>
        <button className="btn" onClick={baixar}>⬇ Baixar planilha-modelo</button>
        <div style={{ margin: '12px 0' }}><input type="file" accept=".csv,text/csv" onChange={(x) => x.target.files?.[0] && ler(x.target.files[0])} /></div>
        {msg && <div className="alert ok">{msg}</div>}
        <div style={{ textAlign: 'right' }}><button className="btn" onClick={fechar}>Fechar</button></div>
      </div>
    </div>
  )
}
