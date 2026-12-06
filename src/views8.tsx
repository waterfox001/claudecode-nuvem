import { acoes, money, useEstado } from './store'
import { segmentoPorId } from './segmentos'
import type { Go } from './views1'

const MODULOS: { icone: string; titulo: string; texto: string; tela: string }[] = [
  { icone: '🛒', titulo: 'Venda rápida (PDV)', texto: 'Balcão simples, no computador ou no celular. Produtos e serviços na mesma venda.', tela: 'pdv' },
  { icone: '🧾', titulo: 'Notas fiscais', texto: 'NF-e, NFC-e e NFS-e. Emissão em lote, reemissão e impressão.', tela: 'notas' },
  { icone: '💳', titulo: 'Maquininha e Pix', texto: 'Pagamento aprovado baixa a venda e emite a nota sozinho.', tela: 'maquininha' },
  { icone: '🔗', titulo: 'Conciliação diária', texto: 'Confere maquininha × vendas e imprime as divergências.', tela: 'conciliacao' },
  { icone: '📦', titulo: 'Lote e validade', texto: 'Baixa automática pelo vencimento mais próximo e alerta de vencimento.', tela: 'catalogo' },
  { icone: '🧮', titulo: 'Contabilidade', texto: 'Relatório mensal em PDF e CSV para a contadora.', tela: 'relatorio' },
  { icone: '📁', titulo: 'Licenças e documentos', texto: 'Aviso antes de alvarás, vistorias e certificados vencerem.', tela: 'documentos' },
  { icone: '✨', titulo: 'Pergunte ao Clarão', texto: 'Perguntas em português: “quanto vendi hoje?”, “o que está vencendo?”.', tela: 'assistente' },
]

/** Tela de proposta/apresentação para mostrar ao cliente (imprimível). */
export function Proposta({ go }: { go: Go }) {
  const e = useEstado()
  const seg = segmentoPorId(e.config.segmento)
  const pr = e.config.proposta ?? { cliente: '', validade: '', implantacao: 0, mensalidade: 0, obs: '' }
  const set = (p: Partial<typeof pr>) => acoes.config({ proposta: { ...pr, ...p } })
  const hoje = new Date().toLocaleDateString('pt-BR')
  return (
    <>
      <div className="alert info noprint">Use esta tela para apresentar o sistema ao cliente. Preencha os campos de proposta abaixo e use “Imprimir / PDF” para entregar. Os valores são de exemplo: defina os seus.</div>
      <div className="card noprint" style={{ marginBottom: 14 }}>
        <h2>Dados da proposta</h2>
        <div className="row">
          <div><label>Nome do cliente (empresa)</label><input value={pr.cliente} placeholder="Ex.: Empresa Exemplo Ltda" onChange={(x) => set({ cliente: x.target.value })} /></div>
          <div><label>Válida até</label><input type="date" value={pr.validade} onChange={(x) => set({ validade: x.target.value })} /></div>
          <div><label>Implantação (R$)</label><input type="number" min={0} value={pr.implantacao || ''} onChange={(x) => set({ implantacao: +x.target.value })} /></div>
          <div><label>Mensalidade (R$)</label><input type="number" min={0} value={pr.mensalidade || ''} onChange={(x) => set({ mensalidade: +x.target.value })} /></div>
        </div>
        <label style={{ marginTop: 8 }}>Observações</label>
        <input value={pr.obs} placeholder="Ex.: inclui treinamento da equipe" onChange={(x) => set({ obs: x.target.value })} />
        <div style={{ marginTop: 10 }}><button className="btn pri" onClick={() => window.print()}>🖨 Imprimir / salvar em PDF</button></div>
      </div>

      <div className="card" style={{ textAlign: 'center', padding: 32, background: `linear-gradient(135deg, ${e.config.cor}33, transparent)` }}>
        <div style={{ fontSize: 44 }}>{seg.emoji}</div>
        <h1 style={{ fontSize: 30, margin: '6px 0' }}>Clarão para {e.config.empresa.replace(' (demonstração)', '')}</h1>
        <div style={{ fontSize: 17 }} className="mut">Vendas, notas fiscais e controle do dia a dia em um só lugar — simples de usar, pensado para quem não é de tecnologia.</div>
        {pr.cliente && <div style={{ marginTop: 12 }}><b>Proposta para {pr.cliente}</b> · {hoje}{pr.validade && ` · válida até ${new Date(pr.validade + 'T12:00:00').toLocaleDateString('pt-BR')}`}</div>}
      </div>

      <h2 style={{ margin: '18px 0 10px' }}>O que o sistema faz por você</h2>
      <div className="grid g4">
        {MODULOS.map((m) => (
          <div key={m.titulo} className="card">
            <div style={{ fontSize: 26 }}>{m.icone}</div>
            <b>{m.titulo}</b>
            <div className="mut" style={{ fontSize: 13, margin: '6px 0 10px' }}>{m.texto}</div>
            <button className="btn sm noprint" onClick={() => go(m.tela)}>Ver na prática →</button>
          </div>
        ))}
      </div>

      <h2 style={{ margin: '18px 0 10px' }}>Como é o dia a dia</h2>
      <div className="grid g4">
        {['1. Você vende no balcão ou no celular', '2. O cliente paga no cartão ou Pix', '3. A venda é baixada e a nota sai sozinha', '4. No fim do mês, a contadora recebe tudo pronto'].map((t) => <div className="card kpi" key={t}><div className="v" style={{ fontSize: 16 }}>{t}</div></div>)}
      </div>

      <div className="grid g2" style={{ marginTop: 18 }}>
        <div className="card">
          <h2>Investimento</h2>
          {pr.implantacao || pr.mensalidade ? (
            <table><tbody>
              <tr><td>Implantação (uma vez)</td><td className="r">{money(pr.implantacao)}</td></tr>
              <tr><td>Mensalidade</td><td className="r">{money(pr.mensalidade)}</td></tr>
            </tbody></table>
          ) : <div className="mut">Valores a combinar.</div>}
          {pr.obs && <div style={{ marginTop: 8, fontSize: 13 }}>{pr.obs}</div>}
        </div>
        <div className="card">
          <h2>Transparência: o que é demonstração hoje</h2>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5 }}>
            <li>Notas, Pix e maquininha são <b>simulados</b>, sem valor fiscal.</li>
            <li>Para emitir de verdade são necessários certificado digital, homologação e um emissor autorizado.</li>
            <li>Códigos NCM/NBS e alíquotas são exemplos: validar com a contabilidade.</li>
            <li>Cada marca de maquininha exige uma integração própria.</li>
          </ul>
        </div>
      </div>
      <div className="mut" style={{ fontSize: 11, marginTop: 14 }}>Clarão — protótipo de demonstração. Nenhum dado nesta tela é real.</div>
    </>
  )
}
