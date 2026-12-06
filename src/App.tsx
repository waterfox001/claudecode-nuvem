import { useEffect, useState } from 'react'
import { BarChart3, BookOpenCheck, Calculator, ClipboardList, CreditCard, FolderCheck, HelpCircle, LayoutDashboard, Link2, Package, PartyPopper, Presentation, Receipt, SearchCheck, Settings, ShoppingCart, Users, type LucideIcon } from 'lucide-react'
import { acoes, useEstado } from './store'
import { segmentoPorId } from './segmentos'
import type { Papel } from './types'
import { Notas, Painel, Pdv, Vendas, type Go } from './views1'
import { Assistente } from './views3'
import { Documentos } from './views4'
import { Tour, useRotulosAutomaticos } from './views7'
import { Conciliacao } from './views5'
import { Proposta } from './views8'
import { RelatorioMensal } from './views6'
import { Catalogo, Clientes, Config, Contadora, Eventos, Maquininha } from './views2'

const MENU: { id: string; nome: string; grupo: string; icone: LucideIcon; papeis: Papel[] }[] = [
  { id: 'proposta', nome: 'Apresentação', grupo: 'Visão geral', icone: Presentation, papeis: ['admin'] },
  { id: 'painel', nome: 'Painel', grupo: 'Visão geral', icone: LayoutDashboard, papeis: ['admin', 'contadora', 'operador'] },
  { id: 'assistente', nome: 'Consultas', grupo: 'Visão geral', icone: SearchCheck, papeis: ['admin'] },
  { id: 'pdv', nome: 'Nova venda', grupo: 'Vendas', icone: ShoppingCart, papeis: ['admin', 'operador'] },
  { id: 'vendas', nome: 'Vendas', grupo: 'Vendas', icone: ClipboardList, papeis: ['admin', 'operador'] },
  { id: 'maquininha', nome: 'Maquininha', grupo: 'Vendas', icone: CreditCard, papeis: ['admin', 'operador'] },
  { id: 'conciliacao', nome: 'Conciliação', grupo: 'Financeiro', icone: Link2, papeis: ['admin', 'contadora'] },
  { id: 'notas', nome: 'Notas fiscais', grupo: 'Fiscal', icone: Receipt, papeis: ['admin', 'contadora', 'operador'] },
  { id: 'contadora', nome: 'Contabilidade', grupo: 'Fiscal', icone: Calculator, papeis: ['admin', 'contadora'] },
  { id: 'relatorio', nome: 'Relatório mensal', grupo: 'Fiscal', icone: BarChart3, papeis: ['admin', 'contadora'] },
  { id: 'catalogo', nome: 'Produtos e serviços', grupo: 'Cadastros', icone: Package, papeis: ['admin'] },
  { id: 'clientes', nome: 'Clientes', grupo: 'Cadastros', icone: Users, papeis: ['admin', 'operador'] },
  { id: 'eventos', nome: 'Shows e eventos', grupo: 'Cadastros', icone: PartyPopper, papeis: ['admin', 'operador'] },
  { id: 'documentos', nome: 'Licenças e documentos', grupo: 'Cadastros', icone: FolderCheck, papeis: ['admin'] },
  { id: 'config', nome: 'Configurações', grupo: 'Gestão', icone: Settings, papeis: ['admin'] },
]

const DESCRICOES: Record<string, string> = {
  proposta: 'Mostre o sistema ao cliente e gere a proposta.',
  painel: 'Resumo das vendas, notas e pendências.',
  pdv: 'Monte a venda e receba no Pix, cartão ou dinheiro.',
  vendas: 'Histórico de vendas e emissão de notas pendentes.',
  maquininha: 'Simulador do aviso de pagamento da maquininha.',
  conciliacao: 'Confira o que a maquininha recebeu com o que foi vendido.',
  notas: 'NF-e, NFC-e e NFS-e emitidas, canceladas e reemitidas.',
  catalogo: 'Produtos, serviços, lotes e validade.',
  clientes: 'Cadastro de clientes.',
  eventos: 'Shows com checklist de segurança e orçamento.',
  documentos: 'Licenças da empresa e aviso de vencimento.',
  assistente: 'Perguntas rápidas sobre os números do negócio.',
  contadora: 'Resumo por período para a contabilidade.',
  relatorio: 'Relatório do mês pronto para imprimir ou salvar em PDF.',
  config: 'Empresa, segmento, cores e cálculo de tributos.',
}

/** Marca do Clarão: quadrado marinho com um raio de luz em azul. */
function Marca() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="marca">
      <rect width="32" height="32" rx="8" fill="#14243A" />
      <path d="M18.5 7 11 18h6l-2.5 7L22 14h-6z" fill="var(--primary)" />
    </svg>
  )
}

const TITULOS: Record<string, string> = {
  proposta: 'Apresentação do sistema',
  painel: 'Painel', pdv: 'Nova venda', vendas: 'Vendas', maquininha: 'Maquininha', conciliacao: 'Conciliação da maquininha', notas: 'Notas fiscais',
  catalogo: 'Produtos e serviços', clientes: 'Clientes', eventos: 'Shows e eventos', documentos: 'Licenças e documentos', assistente: 'Consultas rápidas', contadora: 'Contabilidade', relatorio: 'Relatório mensal para a contadora', config: 'Configurações',
}

export default function App() {
  const e = useEstado()
  const [tela, setTela] = useState('painel')
  const [arg, setArg] = useState<string | undefined>()
  const [tour, setTour] = useState(false)
  useRotulosAutomaticos()
  useEffect(() => { if (!e.config.tourVisto && e.papel === 'admin') setTour(true) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') document.querySelector<HTMLElement>('.modal')?.click() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const go: Go = (v, a) => { setTela(v); setArg(a) }
  useEffect(() => { document.documentElement.style.setProperty('--primary', e.config.cor) }, [e.config.cor])
  const permitido = MENU.filter((m) => m.papeis.includes(e.papel) && (m.id !== 'eventos' || segmentoPorId(e.config.segmento).eventos))
  const atual = permitido.find((m) => m.id === tela) ? tela : 'painel'
  return (
    <>
    <a className="skip" href="#conteudo">Ir para o conteúdo</a>
    <div className="app">
      <aside className="side">
        <div className="side-head">
          <Marca />
          <div className="org"><b>{e.config.empresa.replace(' (demonstração)', '')}</b><span>Clarão · demonstração</span></div>
        </div>
        <nav className="nav" aria-label="Menu principal">
          {[...new Set(permitido.map((m) => m.grupo))].map((g) => (
            <div key={g} className="nav-grupo">
              <div className="nav-titulo">{g}</div>
              {permitido.filter((m) => m.grupo === g).map((m) => { const I = m.icone; return <button key={m.id} className={atual === m.id ? 'on' : ''} aria-current={atual === m.id ? 'page' : undefined} onClick={() => go(m.id)}><I aria-hidden="true" />{m.nome}</button> })}
            </div>
          ))}
        </nav>
      </aside>
      <div className="col">
      <header className="topbar noprint">
        <span className="pill-demo" role="note"><BookOpenCheck aria-hidden="true" />Ambiente de demonstração · notas simuladas, sem valor fiscal</span>
        <div className="topbar-acoes">
          {e.papel === 'admin' && <button className="btn ghost" onClick={() => setTour(true)}><HelpCircle aria-hidden="true" />Tour</button>}
          <div className="who" title="Ver o sistema como…" role="group" aria-label="Ver o sistema como">
            {(['admin', 'operador', 'contadora'] as Papel[]).map((p) => <button key={p} className={e.papel === p ? 'on' : ''} onClick={() => { acoes.papel(p); setTela('painel') }}>{p === 'admin' ? 'Dono' : p === 'operador' ? 'Balcão' : 'Contadora'}</button>)}
          </div>
        </div>
      </header>
      <main className="main" id="conteudo">
        <div className="top">
          <div><h1>{TITULOS[atual]}</h1><div className="sub">{DESCRICOES[atual]}{e.config.modo === 'oficial' && ' · calculadora oficial da Receita'}</div></div>
        </div>
        {atual === 'proposta' && <Proposta go={go} />}
        {atual === 'painel' && <Painel go={go} />}
        {atual === 'pdv' && <Pdv key={arg} go={go} pre={arg} />}
        {atual === 'vendas' && <Vendas key={arg} go={go} pre={arg} />}
        {atual === 'maquininha' && <Maquininha key={arg} go={go} pre={arg} />}
        {atual === 'conciliacao' && <Conciliacao />}
        {atual === 'notas' && <Notas />}
        {atual === 'catalogo' && <Catalogo />}
        {atual === 'clientes' && <Clientes go={go} />}
        {atual === 'eventos' && <Eventos go={go} />}
        {atual === 'documentos' && <Documentos />}
        {atual === 'assistente' && <Assistente />}
        {atual === 'contadora' && <Contadora />}
        {atual === 'relatorio' && <RelatorioMensal />}
        {atual === 'config' && <Config />}
      </main>
      </div>
    </div>
    {tour && <Tour go={go} fechar={() => setTour(false)} />}
    </>
  )
}
