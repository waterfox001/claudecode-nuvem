# Prompt para mandar em cada projeto

Cole o texto abaixo em cada conversa de projeto (principalmente as que rodam no seu computador). Uma vez por projeto basta.

---

Quero que este projeto fique sempre salvo no meu GitHub, para nunca ficar só no computador. Faça assim:

1. Se a pasta ainda não for um repositório git, crie um. Se ainda não tiver um repositório no GitHub (conta waterfox001), crie um **privado** com um nome curto e claro do projeto (ex.: `ideal-fogos`, `localway-rent`) e ligue a pasta a ele. Se já tiver, use o que existe.
2. Antes de enviar, crie ou ajuste o `.gitignore` para **nunca** subir: `.env` e arquivos parecidos, chaves, senhas, tokens, certificados, credenciais, `node_modules`, pastas de build e arquivos muito grandes. Se encontrar alguma chave ou senha escrita no código, me avise e tire ela do código antes de enviar.
3. Salve tudo (commit) e envie (push) para o GitHub.
4. Crie ou atualize um arquivo `PROJETO.md` na raiz com:
   - o nome do projeto e uma frase do que ele é;
   - uma seção **Links** com tudo o que foi publicado ou criado (sites, PDFs, formulários, páginas), cada um com um título curto;
   - o link desta conversa.
5. Crie ou atualize o arquivo `CLAUDE.md` na raiz com esta regra, para as próximas conversas seguirem sozinhas:
   > Ao terminar cada tarefa que mudou arquivos: atualizar a seção Links do PROJETO.md se algo foi publicado ou criado, fazer commit e push para o GitHub. Nunca enviar chaves, senhas ou arquivos .env.
6. No final, me diga o link do repositório e a lista de links que ficou no PROJETO.md.
