# Como o Bandly estima notas no General Training

O Bandly trabalha com treinos por parte. A prova completa tem mais contexto e condições de aplicação próprias. As projeções indicam onde estudar. Uma nota de treino não garante a mesma banda na prova.

## Formato

| Módulo | Referência da prova | Treino no Bandly |
| --- | --- | --- |
| [Listening](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening/) | Quatro partes de dez questões, cerca de 30 minutos, uma audição | Conversa social, apresentação ao público, discussão sobre estudos e palestra. O tempo inicial de 8 minutos por parte é ajustável. Reprodução livre na revisão. |
| [Reading General Training](https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-reading) | Três seções em 60 minutos, 40 questões | Textos cotidianos, ambiente de trabalho e leitura longa de interesse geral. A divisão de 15, 20 e 25 minutos é uma escolha de treino. |
| [Writing General Training](https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing) | Carta de pelo menos 150 palavras e redação de pelo menos 250, total de 60 minutos | A carta pede destinatário, objetivo, três pontos e tom apropriado. A redação pede uma resposta fundamentada. Tempos iniciais de 20 e 40 minutos. |
| [Speaking](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking) | Entrevista em três partes, 11 a 14 minutos | Perguntas pessoais, cartão com um minuto de preparação e até dois de fala, discussão abstrata. A aplicação grava uma resposta contínua por parte. |

O IELTS usa o mesmo formato de Listening e Speaking nos dois tipos de prova. A [coleção oficial de exemplos de General Training](https://ielts.org/take-a-test/preparation-resources/sample-test-questions/general-training-test) serve para comparar o nível de dificuldade e os formatos.

### Tipos de questão

Reading agrupa os itens em oito famílias na página de formato. Os exemplos oficiais também incluem variações de associação e identificação de opiniões. O gerador aceita múltipla escolha, identificação de informações ou da posição do autor, associação de informações, títulos, características ou finais de frase, lacunas em frases, resumos, notas, tabelas ou fluxos, legendas em diagramas e respostas curtas.

Listening admite múltipla escolha, associação, identificação em mapas, plantas e diagramas, preenchimento de formulários, notas, tabelas e fluxos, conclusão de frases e respostas curtas. Os recursos visuais são representações esquemáticas em grade. A fala é sintética. O número de vozes e a variedade de sotaques dependem do sintetizador.

## Conversão e desempenho

Cada acerto vale um ponto. Em seleção múltipla, cada opção correta vale um ponto até o limite indicado. A correção ignora diferenças de maiúsculas e espaços excedentes e aceita as variantes cadastradas. Palavras com hífen contam como uma. Erros de grafia e respostas acima do limite não pontuam. O gerador deve fornecer variantes numéricas pertinentes e justificar cada item. O sistema valida opções, chaves, formatos e limites. A interpretação semântica do gabarito depende da qualidade da questão.

Para Listening e Reading, a proporção de acertos do treino é multiplicada por 40, arredondada e convertida por [faixas indicativas da IDP](https://ielts.idp.com/thailand/results/how-ielts-is-marked). Os limites abaixo da banda 4 são aproximações internas. Zero acertos aparece como zero no aplicativo. Os [exemplos do IELTS](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) descrevem variação entre provas. Com 30 acertos em 40, o Bandly estima 7.0 para Listening e 6.0 para Reading General Training. Um acerto num treino curto pode alterar muito a estimativa.

Na avaliação de [Writing](https://ielts.org/cdn/Guides/ielts-writing-band-descriptors.pdf), a IA verifica cumprimento da carta ou desenvolvimento da resposta à redação, coesão e coerência, vocabulário e gramática. Em [Speaking](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf), verifica fluência e coerência, vocabulário, gramática e pronúncia. O áudio é obrigatório para avaliar pronúncia. As [rubricas de Writing](../prompts/writing-rubric.md) e [de Speaking](../prompts/speaking-rubric.md) são sínteses para a IA. Não são formulários de certificação.

Os quatro critérios têm o mesmo peso em um exercício. O servidor valida as notas individuais e arredonda a média para a meia banda mais próxima. Uma resposta sem correção fica pendente. O tempo é registrado separadamente e não gera desconto automático.

- A estimativa de cada módulo considera os cinco resultados avaliados mais recentes, incluindo repetições.
- Em Writing, o sistema considera até cinco resultados **de cada tarefa**. A média de Task 2 recebe peso dois. Enquanto faltar uma tarefa, mostra-se a média parcial da outra.
- A comparação por tipo ou critério usa os cinco últimos treinos avaliados do módulo. Em Listening e Reading, mostra acertos sobre o total por formato. Nos demais, mostra a média de cada critério observado.
- Quando os quatro módulos têm estimativas, o painel mostra a média deles arredondada para a meia banda mais próxima. A regra de combinar as sessões e a meta semanal são escolhas do aplicativo.

## Como interpretar

Compare treinos de tamanho e dificuldade semelhantes. Revise o erro à luz do texto ou áudio original. Se um modelo produzir um gabarito ambíguo, não tome aquela banda isolada como referência do seu nível. Use periodicamente os exemplos oficiais vinculados acima para calibrar o ritmo.
