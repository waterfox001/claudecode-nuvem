# Ideal Fogos — protótipo de vendas e notas

Sistema de vendas e notas fiscais (produtos e serviços), com maquininha/Pix simulados,
tela da contadora e a Calculadora de Tributos da Receita Federal.

- Rodar: `npm install` e `npm run dev` (http://127.0.0.1:5199 com `--port 5199`)
- Publicado (demonstração): https://idealfogos.rg-freitas001.workers.dev
- Lista de funcionalidades (PDF): `public/Ideal-Fogos-funcionalidades.pdf` (fonte em `docs/pdf/lista-funcionalidades.html`)
- Calculadora oficial (opcional, local): clonar github.com/ReceitaFederal/calculadora-rtc-regime-regular e
  subir em Docker com Maven + Java 25 na porta 8099; o proxy do Vite já aponta para ela.
  Depois, em Configurações, trocar o modo para "Calculadora oficial".

Tudo é simulado: sem valor fiscal. NCM/NBS e alíquotas de exemplo — validar com contador.
Dados ficam só no navegador (localStorage).

## Novidades (ver docs/PROGRESSO.md)
Lotes com baixa pelo vencimento mais próximo, emissão em lote/reemissão de notas, conciliação diária da maquininha,
relatório mensal imprimível para a contadora, modelos de segmento (adega, brinquedos, cafeteria), tour guiado e tela de apresentação.
