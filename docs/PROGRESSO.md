# Progresso do protótipo Ideal Fogos

Tudo continua **simulado e sem valor fiscal**. Nenhum dado real, chave ou credencial foi adicionado. A publicação da demonstração foi autorizada pelo dono.

## Feito nesta rodada
1. **Lote e validade (FEFO)** — cada produto pode ter vários lotes; a venda baixa sempre do lote que vence primeiro e guarda de quais lotes saiu (aparece na nota). Botão "Receber lote" no catálogo. Dados salvos por versões anteriores do protótipo são migrados sozinhos.
2. **Emissão em lote e reemissão** — "Emitir todas de uma vez" (vendas pagas sem nota), "Reemitir" uma nota cancelada ou todas, com número novo e vínculo com a nota substituída.
3. **Conciliação diária da maquininha** — tela nova: compara o que a maquininha avisou com as vendas no cartão e lista 4 tipos de divergência (pagamento sem venda, venda sem aviso, valor diferente, duplicidade). Dá para ligar, registrar manualmente, marcar como conferida com observação, e imprimir o relatório. A demonstração já nasce com exemplos.
4. **Relatório mensal para a contadora** — por mês, com resumo, tributos informativos, pontos de atenção, lista de notas e linhas de assinatura; imprime/salva em PDF em folha branca.
5. **Modelos de segmento** — Fogos, Adega, Loja de brinquedos, Cafeteria (Configurações). Trocam catálogo, nome e cor. Nos modelos novos o NCM/NBS é o marcador `00000000` ("a definir"), nunca um código inventado como oficial.
6. **Tour guiado** — 8 passos no primeiro acesso do Dono; botão "❓ Tour" no topo para rever.
7. **Apresentação/proposta** — tela para mostrar ao cliente, com campos de proposta (cliente, validade, valores de exemplo) e quadro "o que é demonstração hoje"; imprimível.
8. **Acessibilidade e celular** — faixa fixa "sistema de demonstração", link "ir para o conteúdo", foco visível, Esc fecha janelas, janelas com `role=dialog`, rótulos ligados aos campos automaticamente, alvos de toque maiores, tabelas com rolagem lateral, `lang="pt-BR"`, respeito a "reduzir movimento".

## Pendente / ideias
- Conferir o contraste das cores de marca escolhidas pelo usuário (ex.: cor muito clara sobre texto escuro).
- Conciliação: importar o extrato real (CSV) da adquirente em vez de depender só do aviso simulado; prazo de recebimento e taxa por bandeira.
- Reemissão: correção de dados do cliente antes de reemitir; carta de correção.
- Transferência de lote entre depósitos e alerta de lote vencido bloqueando a venda.
- Mais passos interativos no tour (destacar o botão na tela).
- Dividir `views*.tsx` por assunto e adicionar testes automatizados (hoje a verificação foi `tsc`, build e testes manuais com navegador).
- Não foi possível consultar o uso semanal da conta (a sessão não expõe esse recurso); o trabalho parou por ter esgotado a lista de prioridades.

## Renomeação e guia em PDF

- O nome do sistema saiu de toda a interface: a empresa é **Ideal Fogos** (CNPJ de exemplo `00.000.000/0001-00`, fictício). Título, ícone, manifesto, cache e chave de dados foram renomeados; dados antigos do navegador migram sozinhos.
- **Lista de funcionalidades em PDF** (2 páginas, só tópicos): `public/Ideal-Fogos-funcionalidades.pdf`, publicada em `/Ideal-Fogos-funcionalidades.pdf`. Fonte em `docs/pdf/lista-funcionalidades.html`. O guia detalhado com telas continua em `docs/pdf/funcionalidades.html`.
