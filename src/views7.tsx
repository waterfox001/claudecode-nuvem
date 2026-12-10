import { useEffect, useRef, useState } from 'react'
import { acoes } from './store'
import type { Go } from './views1'

interface Passo { tela: string; titulo: string; texto: string }

const PASSOS: Passo[] = [
  { tela: 'painel', titulo: 'Bem-vindo ao Clarão ', texto: 'Este é o Painel: mostra o que vendeu, quanto de imposto foi estimado e os avisos do dia (estoque baixo, lote vencendo, documentos). Tudo aqui é simulado, sem valor fiscal.' },
  { tela: 'pdv', titulo: 'Nova venda', texto: 'Toque nos produtos para montar a venda, escolha o cliente e a forma de pagamento. O sistema mostra os tributos na hora e já avisa quais notas serão geradas.' },
  { tela: 'maquininha', titulo: 'Maquininha e Pix', texto: 'Quando o cliente paga no cartão ou no Pix, a venda é baixada sozinha e a nota sai automaticamente. Aqui você simula esse aviso.' },
  { tela: 'conciliacao', titulo: 'Conciliação diária', texto: 'Todo dia o sistema confere o que a maquininha recebeu com o que foi vendido e lista o que não bate, para você resolver e imprimir o relatório.' },
  { tela: 'notas', titulo: 'Notas fiscais', texto: 'Veja, imprima, cancele e reemita notas. Quando houver vendas sem nota ou notas canceladas, um botão resolve tudo de uma vez.' },
  { tela: 'catalogo', titulo: 'Produtos, lotes e validade', texto: 'Cada produto pode ter vários lotes. Ao vender, o sistema tira sempre do lote que vence primeiro. Use “Receber lote” quando chegar mercadoria nova.' },
  { tela: 'relatorio', titulo: 'Relatório para a contadora', texto: 'Escolha o mês e imprima ou salve em PDF o resumo com notas, tributos e pontos de atenção.' },
  { tela: 'config', titulo: 'Seu negócio, suas cores', texto: 'Em Configurações você escolhe um modelo de segmento (adega, brinquedos, cafeteria…), troca o nome e a cor da marca. Pronto para começar!' },
]

/** Tour guiado de primeiro acesso. Reaparece pelo botão “Tour” no topo. */
export function Tour({ go, fechar }: { go: Go; fechar: () => void }) {
  const [i, setI] = useState(0)
  const p = PASSOS[i]
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { go(p.tela); ref.current?.focus() }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const sair = () => { acoes.config({ tourVisto: true }); fechar() }
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') sair() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  return (
    <div className="tour" role="dialog" aria-label="Tour guiado" ref={ref} tabIndex={-1}>
      <div className="mut" style={{ fontSize: 12 }}>Passo {i + 1} de {PASSOS.length}</div>
      <h2 style={{ margin: '4px 0 6px' }}>{p.titulo}</h2>
      <div style={{ fontSize: 14 }}>{p.texto}</div>
      <div className="progress" style={{ margin: '12px 0' }}><i style={{ width: `${((i + 1) / PASSOS.length) * 100}%` }} /></div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
        <button className="btn" onClick={sair}>Pular tour</button>
        <span>
          {i > 0 && <button className="btn" onClick={() => setI(i - 1)}> Voltar</button>}{' '}
          {i < PASSOS.length - 1 ? <button className="btn pri" onClick={() => setI(i + 1)}>Próximo</button> : <button className="btn pri" onClick={sair}>Concluir </button>}
        </span>
      </div>
    </div>
  )
}

/** Liga cada <label> ao campo que vem logo depois (leitores de tela passam a anunciar o nome do campo). */
export function useRotulosAutomaticos() {
  useEffect(() => {
    let n = 0
    const ligar = () => {
      document.querySelectorAll('label:not([for])').forEach((l) => {
        const alvo = l.querySelector('input,select,textarea') ? null : (l.nextElementSibling?.matches('input,select,textarea') ? l.nextElementSibling : l.parentElement?.querySelector('input,select,textarea'))
        if (!alvo) return
        if (!alvo.id) alvo.id = `auto-${++n}`
        l.setAttribute('for', alvo.id)
      })
      // Tabelas com cabeçalho: cada célula guarda o nome da coluna, para o celular mostrar a linha como cartão
      document.querySelectorAll('table').forEach((t) => {
        const cab = [...t.querySelectorAll(':scope > thead th')].map((th) => th.textContent?.trim() ?? '')
        if (!cab.length) return
        t.classList.add('resp')
        t.querySelectorAll(':scope > tbody > tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (td.getAttribute('data-label') !== cab[i]) td.setAttribute('data-label', cab[i] ?? '') }))
      })
    }
    ligar()
    const obs = new MutationObserver(() => ligar())
    obs.observe(document.getElementById('root')!, { childList: true, subtree: true })
    return () => obs.disconnect()
  }, [])
}
