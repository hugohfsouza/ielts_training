# Bandly · IELTS General Training

Aplicação web local para treinar Listening, Reading, Writing e Speaking. A interface está em português e os exercícios estão em inglês. Cada perfil tem histórico, metas e preferências próprios. Os perfis compartilham o banco de exercícios.

## Começar

Use Node.js 22.18 ou mais recente com suporte a TypeScript nativo e SQLite. Testado no Windows com o Node 22.18. Na raiz do repositório, execute

```sh
npm ci
npm start
```

Abra [o painel](http://127.0.0.1:4173). Na primeira execução, o Bandly cria o banco com 13 exercícios originais. O aviso de SQLite experimental é esperado em algumas versões do Node. Use Ctrl+C no terminal para encerrar.

1. Abra **Banco de questões** para praticar com material existente. Os gabaritos de Listening e Reading funcionam sem chave de API.
2. Em **Configurações**, escolha um módulo. Ajuste o provedor, o modelo, o prompt e o tempo de cada parte. Salve as alterações. A meta inicial é 7.0, com cinco dias de treino por semana.
3. Clique em **Novo exercício**. Escolha a parte e, se quiser, indique um tema ou formato. A geração usa IA e guarda o exercício antes de iniciar o relógio.
4. Ao concluir, envie a resposta. O treino continua após o limite e registra o tempo extra. Volte ao módulo para ver a nota estimada, a evolução e os tipos de erro. Clique em uma linha de desempenho para treinar aquele ponto.
5. Para outra pessoa usar a mesma instalação, clique no nome na barra lateral e crie outro perfil.

## Configurar a IA

O adaptador de texto é independente por módulo. O modelo escolhido para Writing também corrige o texto. No Speaking, o primeiro modelo gera as perguntas e um segundo modelo recebe a gravação. Consulte o [guia de critérios e limites das estimativas](docs/ielts.md).

| Provedor | Como configurar | Uso |
| --- | --- | --- |
| [Codex CLI](https://developers.openai.com/codex/noninteractive/) | Deixe o executável no PATH ou indique o caminho em `CODEX_BIN`. Confira `codex login status`. O campo de modelo vazio usa o padrão do CLI. | Geração e correção escrita |
| [Claude](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) | `ANTHROPIC_API_KEY` | Geração e correção escrita via Messages |
| [OpenAI](https://developers.openai.com/api/docs/guides/audio-chat-completions) | `OPENAI_API_KEY` | Geração, texto e gravação com modelo de áudio como `gpt-audio-1.5` |
| [Google Gemini](https://ai.google.dev/gemini-api/docs/audio) | `GEMINI_API_KEY` | Geração, texto e gravação com modelo multimodal |
| API compatível | `AI_BASE_URL` com a raiz até `/v1`, `AI_MODEL`, chave opcional `AI_API_KEY` | Chat Completions. Para voz, indique em `AI_AUDIO_MODEL` um modelo que aceite `input_audio` em WAV |

As chaves digitadas em **Configurações → Conexões de IA** ficam só na memória do processo, disponíveis para os perfis locais. Para persistir as chaves, copie [.env.example](.env.example) para `.env`, preencha apenas os provedores escolhidos e reinicie. O nome em `STUDENT_NAME` inicializa o primeiro perfil. Altere-o na tela após a criação. Os nomes de modelo são editáveis. A disponibilidade depende do provedor e da conta.

O Codex é detectado pelo executável. A detecção não testa o login nem a cota. Ele é invocado com entrada padrão, em diretório vazio, modo efêmero, somente leitura e sem carregar a configuração do usuário. Use uma versão que aceite as opções em [providers.ts](server/ai/providers.ts). Se a configuração do CLI for incompatível, escolha outro provedor.

**Para corrigir Speaking**, abra Configurações → Speaking, escolha Gemini, OpenAI ou um serviço compatível em **Avaliador da gravação**, informe a chave correspondente e salve. Permita o microfone ao iniciar a gravação. O navegador converte o áudio para WAV mono de 16 kHz. Confira antes de enviar. O limite de captura é dez minutos por clipe. Se faltar uma chave ou a avaliação falhar, abra a tentativa pendente no Histórico e clique em **Corrigir** depois de configurar a conexão. Pendências não afetam a média.

Os provedores externos podem cobrar pelo uso e recebem o conteúdo necessário para gerar ou corrigir o treino. Só use dados que queira enviar a esses provedores. A ferramenta não é afiliada ao IELTS. O material gerado pode conter erros mesmo quando passa na validação de formato.

## Voz do Listening

No Windows, o servidor usa as vozes em inglês instaladas no System.Speech e guarda os arquivos em `data/listening/`. Com uma única voz disponível, os diálogos alternam o ritmo. Em outros sistemas ou se a síntese falhar, a aplicação usa a síntese do navegador. Instale uma voz inglesa ou use um navegador que a disponibilize. O funcionamento offline depende da voz escolhida pelo navegador.

Para outra voz, configure `TTS_URL` com o endereço completo de um endpoint de síntese compatível com o contrato de áudio em [.env.example](.env.example). Ele recebe `model`, `input`, `voice` e `response_format` igual a `mp3`. O script da questão será enviado a esse serviço. Use `TTS_VOICES` para alternar vozes. O servidor mantém os áudios já sintetizados para revisão.

## Dados e privacidade

O servidor escuta apenas em `127.0.0.1`. Os perfis são para pessoas de confiança que usam a mesma máquina. Qualquer pessoa com acesso local pode trocar de perfil e consultar as respostas. Antes de disponibilizar na internet, implemente autenticação, autorização por usuário e políticas de retenção, consentimento e cotas de IA.

O SQLite fica em `data/bandly.sqlite`, com gabaritos, tentativas, redações, gravações enviadas e feedback. Para fazer backup, encerre o servidor e copie a pasta `data` inteira para um local protegido. Ela e o arquivo `.env` são ignorados pelo Git. O navegador mantém o rascunho de texto e o início do cronômetro na sessão da aba. Áudio ainda não enviado fica na memória da página.

## Organização

| Local | Responsabilidade |
| --- | --- |
| [web/](web/) | React, Vite, componentes, páginas e estilos |
| [server/](server/) | API Express, SQLite, áudio, validação e cálculo das notas |
| [server/ai/](server/ai/) | Adaptadores e composição das solicitações |
| [prompts/](prompts/) | Foco de cada módulo, formatos de geração e rubricas de avaliação |
| [shared/](shared/) | Contratos em TypeScript, módulos, formatos e estimativas |
| [content/](content/) | Exercícios iniciais, sem dados pessoais |
| [docs/](docs/) | [Referências do IELTS](docs/ielts.md) e [origem da ilustração](docs/illustration.md) |
| [tests/](tests/) | Testes de pontuação, API, provedores e navegador |

## Desenvolvimento e verificação

```sh
npm run dev
npm run check
npm test
npx playwright install chromium
npm run test:browser
```

Use `npm run dev` em um terminal separado. Os testes usam banco temporário e respostas de IA simuladas, sem cobrança. O teste de navegador usa um microfone simulado do Chromium. É possível definir `CHROME_PATH` para usar uma instalação existente. Para produção local, `npm start` compila e inicia. `npm run serve` reaproveita a última compilação.
