import { useEffect, useState } from 'react'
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

const MENU: { id: string; nome: string; grupo: string; papeis: Papel[] }[] = [
  { id: 'proposta', nome: 'Apresentação', grupo: 'Início', papeis: ['admin'] },
  { id: 'painel', nome: 'Painel', grupo: 'Início', papeis: ['admin', 'contadora', 'operador'] },
  { id: 'pdv', nome: 'Nova venda', grupo: 'Vendas', papeis: ['admin', 'operador'] },
  { id: 'vendas', nome: 'Vendas', grupo: 'Vendas', papeis: ['admin', 'operador'] },
  { id: 'maquininha', nome: 'Maquininha', grupo: 'Vendas', papeis: ['admin', 'operador'] },
  { id: 'conciliacao', nome: 'Conciliação', grupo: 'Financeiro', papeis: ['admin', 'contadora'] },
  { id: 'notas', nome: 'Notas fiscais', grupo: 'Fiscal', papeis: ['admin', 'contadora', 'operador'] },
  { id: 'catalogo', nome: 'Produtos e serviços', grupo: 'Cadastros', papeis: ['admin'] },
  { id: 'clientes', nome: 'Clientes', grupo: 'Cadastros', papeis: ['admin', 'operador'] },
  { id: 'eventos', nome: 'Shows e eventos', grupo: 'Cadastros', papeis: ['admin', 'operador'] },
  { id: 'documentos', nome: 'Licenças e documentos', grupo: 'Cadastros', papeis: ['admin'] },
  { id: 'assistente', nome: 'Consultas', grupo: 'Início', papeis: ['admin'] },
  { id: 'contadora', nome: 'Contabilidade', grupo: 'Fiscal', papeis: ['admin', 'contadora'] },
  { id: 'relatorio', nome: 'Relatório mensal', grupo: 'Fiscal', papeis: ['admin', 'contadora'] },
  { id: 'config', nome: 'Configurações', grupo: 'Sistema', papeis: ['admin'] },
]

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
  useEffect(() => { document.documentElement.style.setProperty('--brand', e.config.cor) }, [e.config.cor])
  const permitido = MENU.filter((m) => m.papeis.includes(e.papel) && (m.id !== 'eventos' || segmentoPorId(e.config.segmento).eventos))
  const atual = permitido.find((m) => m.id === tela) ? tela : 'painel'
  return (
    <>
    <a className="skip" href="#conteudo">Ir para o conteúdo</a>
    <div className="banner-sim" role="note">SISTEMA DE DEMONSTRAÇÃO — tudo é simulado e sem valor fiscal. Não use para emitir notas de verdade.</div>
    <div className="app">
      <aside className="side">
        <div className="logo"><i />Clarão</div>
        <nav className="nav" aria-label="Menu principal">
          {[...new Set(permitido.map((m) => m.grupo))].map((g) => (
            <div key={g} className="nav-grupo">
              <div className="nav-titulo">{g}</div>
              {permitido.filter((m) => m.grupo === g).map((m) => <button key={m.id} className={atual === m.id ? 'on' : ''} aria-current={atual === m.id ? 'page' : undefined} onClick={() => go(m.id)}>{m.nome}</button>)}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main" id="conteudo">
        <div className="top">
          <div><h1>{TITULOS[atual]}</h1><div className="sub">{e.config.empresa} · {e.config.modo === 'oficial' ? 'calculadora oficial da Receita' : 'modo demonstração'}</div></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }} className="noprint">
          {e.papel === 'admin' && <button className="btn" onClick={() => setTour(true)} aria-label="Abrir o tour guiado">Tour</button>}
          <div className="who" title="Ver o sistema como…" role="group" aria-label="Ver o sistema como">
            {(['admin', 'operador', 'contadora'] as Papel[]).map((p) => <button key={p} className={e.papel === p ? 'on' : ''} onClick={() => { acoes.papel(p); setTela('painel') }}>{p === 'admin' ? 'Dono' : p === 'operador' ? 'Balcão' : 'Contadora'}</button>)}
          </div>
          </div>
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
    {tour && <Tour go={go} fechar={() => setTour(false)} />}
    </>
  )
}
