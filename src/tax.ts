import type { Cliente, Config, Item, LinhaVenda, Tributos } from './types'

const r2 = (n: number) => Math.round(n * 100) / 100

export interface LinhaCalc {
  item: Item
  linha: LinhaVenda
}

/** Cálculo local de demonstração. NÃO substitui a calculadora oficial. */
export function calcularDemo(linhas: LinhaCalc[], cfg: Config, aviso?: string): Tributos {
  let base = 0, cbs = 0, ibs = 0, iss = 0, icms = 0
  const memoria: string[] = []
  for (const { item, linha } of linhas) {
    const b = linha.qtd * linha.preco
    base += b
    const c = b * (cfg.aliqCBS / 100)
    const i = b * (cfg.aliqIBS / 100)
    cbs += c
    ibs += i
    memoria.push(
      `${item.nome}: base ${b.toFixed(2)} × CBS ${cfg.aliqCBS}% = ${c.toFixed(2)}; × IBS ${cfg.aliqIBS}% = ${i.toFixed(2)}`,
    )
    if (item.tipo === 'servico') {
      const s = b * (cfg.aliqISS / 100)
      iss += s
      memoria.push(`  ISS informativo ${cfg.aliqISS}% = ${s.toFixed(2)}`)
    } else {
      const m = b * (cfg.aliqICMS / 100)
      icms += m
      memoria.push(`  ICMS informativo ${cfg.aliqICMS}% = ${m.toFixed(2)}`)
    }
  }
  return {
    base: r2(base),
    vCBS: r2(cbs),
    vIBS: r2(ibs),
    vIS: 0,
    vISS: r2(iss),
    vICMS: r2(icms),
    memoria,
    fonte: 'demonstracao',
    avisos: [
      aviso ?? 'Cálculo de demonstração: valide com a calculadora oficial e com o contador antes de emitir de verdade.',
    ],
  }
}

/** Chama a API da Calculadora de Tributos da Receita Federal (rodando localmente ou em servidor próprio). */
export async function calcularOficial(
  linhas: LinhaCalc[],
  cfg: Config,
  cliente: Cliente | undefined,
): Promise<Tributos> {
  const agora = new Date()
  const dh = `${cfg.ano}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}T10:00:00-03:00`
  const itens = linhas.map(({ item, linha }, i) => {
    const o: Record<string, unknown> = {
      numero: i + 1,
      cst: item.cst,
      cClassTrib: item.cClassTrib,
      baseCalculo: r2(linha.qtd * linha.preco),
    }
    if (item.tipo === 'produto') {
      o.ncm = item.codigo
      o.quantidade = linha.qtd
      o.unidade = item.unidade
    } else {
      o.nbs = item.codigo
    }
    if (cfg.ano >= 2027) {
      o.aliquotasNominais = { cbs: cfg.aliqCBS, ibsEstadual: cfg.aliqIBS / 2, ibsMunicipal: cfg.aliqIBS / 2 }
    }
    return o
  })
  const body = {
    id: crypto.randomUUID().replace(/-/g, ''),
    versao: '1.0.0',
    dhFatoGerador: dh,
    municipio: cliente?.municipio ?? cfg.municipio,
    uf: cliente?.uf ?? cfg.uf,
    itens,
  }
  const resp = await fetch(`${cfg.urlCalculadora.replace(/\/$/, '')}/observabilidade/regime-geral`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!resp.ok) throw new Error(`Calculadora respondeu ${resp.status}`)
  const j = await resp.json()
  const tot = j?.total?.tribCalc
  const vCBS = Number(tot?.IBSCBSTot?.gCBS?.vCBS ?? 0)
  const vIBS = Number(tot?.IBSCBSTot?.gIBS?.vIBS ?? 0)
  const vIS = Number(tot?.ISTot?.vIS ?? 0)
  const base = Number(tot?.IBSCBSTot?.vBCIBSCBS ?? 0)
  const avisos: string[] = []
  const memoria: string[] = []
  for (const o of j?.objetos ?? []) {
    memoria.push(`Item ${o.nObj}: ${o.estadoItem}`)
    for (const e of o.erros ?? []) avisos.push(`Item ${o.nObj} — ${e.code}: ${e.detail}`)
  }
  const iss = linhas
    .filter((l) => l.item.tipo === 'servico')
    .reduce((s, l) => s + l.linha.qtd * l.linha.preco * (cfg.aliqISS / 100), 0)
  const icms = linhas
    .filter((l) => l.item.tipo === 'produto')
    .reduce((s, l) => s + l.linha.qtd * l.linha.preco * (cfg.aliqICMS / 100), 0)
  return { base: r2(base), vCBS: r2(vCBS), vIBS: r2(vIBS), vIS: r2(vIS), vISS: r2(iss), vICMS: r2(icms), memoria, fonte: 'oficial', avisos }
}

export async function calcular(
  linhas: LinhaCalc[],
  cfg: Config,
  cliente: Cliente | undefined,
): Promise<Tributos> {
  if (cfg.modo === 'oficial') {
    try {
      return await calcularOficial(linhas, cfg, cliente)
    } catch (e) {
      return calcularDemo(
        linhas,
        cfg,
        `Calculadora oficial indisponível (${(e as Error).message}). Usado o cálculo de demonstração.`,
      )
    }
  }
  return calcularDemo(linhas, cfg)
}

export async function testarCalculadora(url: string): Promise<boolean> {
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/dados-abertos/ncm?ncm=36041000&data=2026-06-01`)
    return r.ok
  } catch {
    return false
  }
}
