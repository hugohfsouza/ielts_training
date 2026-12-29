import type { Item, Material, Skill } from '../shared/domain.ts'

type Seed = Material & { id: string; skill: Skill; part: number }
const task = (
  id: string,
  skill: 'speaking' | 'writing',
  part: number,
  title: string,
  passage: string,
): Seed => ({ id, skill, part, title, passage, questions: [] })
const gap = (kind: Item['kind'], text: string, limit: number, answer: string, explanation: string): Item => ({
  kind,
  text,
  limit,
  answers: answer.split('|'),
  explanation,
})
const pick = (
  kind: Item['kind'],
  text: string,
  options: string[],
  correct: number,
  explanation: string,
): Item => ({ kind, text, options, answers: [options[correct]], explanation })
const fact = (text: string, correct: number, explanation: string) =>
  pick('facts', text, ['True', 'False', 'Not Given'], correct, explanation)

// Original, reusable practice material. No attempts are pre-populated.
export const bank: Seed[] = [
  {
    id: 'london',
    skill: 'listening',
    part: 2,
    title: 'A walking tour of London',
    passage: `Good morning, everyone. Welcome to our walk along the Thames. I'm Lucy, and I'll be showing you a side of London that even people who live here rarely notice. Other guides tell you about kings and queens. I used to work in the city archives, and today we'll follow the stories of the people who made a living on the river.

Before we set off, can you check that you've all got a blue badge? Keep it on your jacket. At the end of the walk it will get you into the river museum for half price. We used to give out paper tickets for that, but the museum stopped accepting them last month.

Now, the first stop on the printed programme is the fish market. Unfortunately, the road to the market is closed for repairs, so we'll begin at the old warehouse instead. Look out for the large wooden doors. Behind them you'll find an exhibition of photographs taken by dock workers.

A quick word about lunch. There's a lovely café on the bridge, but it's quite expensive. We've arranged a special menu at the garden restaurant. That costs twelve pounds for adults and eight pounds for children. If you've brought sandwiches, there's a sheltered terrace just outside.

After lunch, please meet me by the fountain. From there, we'll take a boat back to the starting point. The crossing only takes fifteen minutes, although on a windy day it can feel much longer. If you'd prefer to walk back, ask me for a map before you leave the restaurant. Right, let's get going!`,
    questions: [
      pick(
        'choice',
        'What is the main theme of the walk?',
        ['Royal events', 'Working life on the river', 'Modern architecture'],
        1,
        'Lucy explica que o passeio acompanha quem ganhava a vida no rio.',
      ),
      gap(
        'notes',
        'The guide previously worked in the city ___.',
        1,
        'archives',
        'Lucy menciona seu emprego anterior nos arquivos da cidade.',
      ),
      gap(
        'notes',
        'Each walker needs to wear a blue ___.',
        1,
        'badge',
        'A guia pede que o grupo deixe o distintivo azul preso à jaqueta.',
      ),
      pick(
        'choice',
        'What benefit do walkers receive at the museum?',
        ['Free admission', 'A private tour', 'A discount on admission'],
        2,
        'A expressão “half price” significa um desconto de 50%.',
      ),
      gap(
        'short',
        'Where will the group stop first?',
        2,
        'old warehouse|warehouse',
        'A estrada está fechada e a guia substitui o mercado pelo antigo armazém.',
      ),
      gap(
        'sentence',
        'The exhibition was created from photographs taken by ___.',
        2,
        'dock workers',
        'A guia atribui as fotografias aos trabalhadores das docas.',
      ),
      gap(
        'notes',
        'Cost of the special lunch for a child, in pounds: ___.',
        1,
        '8|eight',
        'Doze libras é o preço para adultos. Cada criança paga oito.',
      ),
      gap(
        'notes',
        'People with packed lunches can eat on the sheltered ___.',
        1,
        'terrace',
        'A guia sugere o terraço para quem trouxe sanduíches.',
      ),
      gap(
        'short',
        'Where should walkers meet after lunch?',
        2,
        'fountain|the fountain',
        'O ponto de encontro é a fonte, perto do restaurante.',
      ),
      gap(
        'sentence',
        'The return trip by boat lasts ___ minutes.',
        1,
        '15|fifteen',
        'A travessia leva quinze minutos, mesmo que o vento dê a impressão de demorar mais.',
      ),
    ],
  },
  {
    id: 'courses',
    skill: 'reading',
    part: 1,
    title: 'Community evening classes',
    passage: `A   Riverside Kitchen
Spend six Thursday evenings learning to cook inexpensive meals from seasonal produce. Our chefs demonstrate each recipe before you work in pairs. All ingredients are included in the fee. Please bring two containers for food to take home. The class is suitable for absolute beginners.

B   City Lens
This four-week introduction to photography starts on Tuesday 8 May. You can use any digital camera, including the one on your phone. Once you have booked, the tutor will email a list of meeting points. Each session starts outdoors and finishes in our studio. In poor weather the entire session takes place in the studio.

C   The Repair Room
On Wednesdays, local volunteers show you how to mend household items. Bring one small broken appliance, together with its instruction booklet if you have it. Places cannot be reserved. We admit the first twelve visitors from 6 pm. Entry is free, but you will need to pay for any replacement parts.

D   Music Together
Our Friday group is for adults who have played a string instrument for at least a year. You must supply your own instrument. There is no audition. A short performance for families is held at the end of term. The fee is reduced for those who register with a friend.`,
    questions: [
      pick(
        'information',
        'Which notice offers a lower price for a joint registration?',
        ['A', 'B', 'C', 'D'],
        3,
        'A última frase de D prevê desconto para quem se inscreve com um amigo.',
      ),
      pick(
        'information',
        'Which course has no advance booking system?',
        ['A', 'B', 'C', 'D'],
        2,
        'Em C, “Places cannot be reserved” exclui reservas antecipadas.',
      ),
      fact(
        'Participants at Riverside Kitchen have to purchase the ingredients separately.',
        1,
        'Os ingredientes já estão incluídos no preço.',
      ),
      fact('City Lens students can take part using a phone.', 0, 'O texto B aceita a câmera do celular.'),
      fact(
        'The City Lens studio is close to a railway station.',
        2,
        'O texto menciona o estúdio e omite sua localização.',
      ),
      gap(
        'short',
        'How many visitors can enter the Repair Room each Wednesday?',
        1,
        '12|twelve',
        'Apenas as primeiras doze pessoas entram.',
      ),
      gap(
        'sentence',
        'Repair Room visitors may have to buy ___.',
        2,
        'replacement parts',
        'A entrada é gratuita, mas a pessoa paga pelas peças que precisar trocar.',
      ),
      fact(
        'Music Together selects players through an audition.',
        1,
        'D declara explicitamente que não há audição.',
      ),
    ],
  },
  task(
    'neighbour',
    'writing',
    1,
    'A letter to a neighbour',
    `You have recently moved into a new home. A neighbour helped you with an unexpected problem on your first day.

Write a letter to your neighbour. In your letter

• explain what happened when you arrived
• describe how your neighbour's help made a difference
• invite your neighbour to a meal and give details.

Begin your letter as follows:
Dear Alex,`,
  ),
  task(
    'journey',
    'speaking',
    2,
    'A memorable journey',
    `Describe a journey that turned out differently from what you expected.

You should say
• where you were going
• who you travelled with
• what happened along the way

and explain why you still remember this journey.`,
  ),
  {
    id: 'induction',
    skill: 'reading',
    part: 2,
    title: 'Starting a new job',
    passage: `A   Payroll and access
On your first morning, report to reception with photographic identification. A temporary pass will allow you to enter the building for up to five working days. Your department manager will issue a permanent pass once you have completed the online safety course. Before midday on Thursday, enter your bank details on the staff portal. Missing this deadline may delay your first payment by a week.

B   Training and leave
All employees, including part-time colleagues, are entitled to two paid days each year for professional development. Training must be directly relevant to your current role. Discuss your plans with your team leader and obtain written approval before making a booking. Send your receipt to the finance team within ten working days of the event. The cost of travelling to the venue is covered, but staff must pay for their own accommodation.`,
    questions: [
      gap(
        'short',
        'Where must new employees go first?',
        1,
        'reception',
        'Na primeira manhã o primeiro destino é a recepção.',
      ),
      gap(
        'sentence',
        'A permanent pass requires completion of the online ___.',
        2,
        'safety course',
        'O gerente emite o passe depois do curso de segurança.',
      ),
      gap(
        'sentence',
        'Employees must enter bank details before midday on ___.',
        1,
        'Thursday',
        'Quinta-feira ao meio-dia é o limite do cadastro.',
      ),
      fact(
        'Part-time employees receive fewer training days than full-time colleagues.',
        1,
        'Os dois dias de treinamento são para todos os funcionários.',
      ),
      {
        ...gap(
          'flow',
          'Complete the training procedure.',
          2,
          'written approval',
          'Obtenha aprovação por escrito antes de reservar.',
        ),
        visual: [['Discuss plans', '→', 'Get ___', '→', 'Book a course']],
      },
      gap(
        'short',
        'What expense must staff pay themselves?',
        1,
        'accommodation',
        'A empresa cobre o transporte, mas a hospedagem fica por conta do funcionário.',
      ),
    ],
  },
  task(
    'transport',
    'writing',
    2,
    'Public transport and cities',
    `Some people believe that governments should make public transport free for everyone. Others think that improving the quality of services is more important.

Discuss both views and give your own opinion.

Give reasons for your answer and include relevant examples from your knowledge or experience.`,
  ),
  task(
    'work',
    'speaking',
    1,
    'Work and daily routines',
    `What do you usually do on weekday mornings?

Which part of your working or study day do you enjoy most?

Do you like to plan your day in advance? Why?

How has your routine changed in the last few years?`,
  ),
  {
    id: 'garden',
    skill: 'listening',
    part: 1,
    title: 'Joining a community garden',
    passage: `Clerk: Good afternoon, West Hill Gardens. Can I help you?
Caller: Yes, I'd like to find out about becoming a member. I live quite near the station. Are the gardens next to the library?
Clerk: We were there last year, but we've moved. The entrance is now opposite the swimming pool.
Caller: That's still quite close. How much does it cost?
Clerk: The standard fee is forty pounds a year. Students pay twenty pounds, and we offer a family membership for fifty.
Caller: I'm still at university, so the second option sounds good. What do I need to bring?
Clerk: Just your student card. We supply the tools and even the seeds. The only thing you need to buy is a pair of gloves.
Caller: Fine. I'd really like to learn about growing vegetables.
Clerk: We have a workshop on Saturday mornings. This week we'll be planting carrots. Next week we're looking at tomatoes.
Caller: I'll come this Saturday. When does it start?
Clerk: We open at nine, but the workshop begins at ten. Please arrive a little early to complete a registration form.
Caller: Great. See you then.`,
    questions: [
      pick(
        'choice',
        'Which building was near the former gardens?',
        ['The station', 'The library', 'The university'],
        1,
        'A pergunta sobre a biblioteca é respondida com “We were there last year”.',
      ),
      gap(
        'form',
        'Entrance opposite the ___.',
        2,
        'swimming pool',
        'A biblioteca era a referência do endereço antigo.',
      ),
      gap(
        'form',
        'Standard annual subscription in pounds: ___.',
        1,
        '40|forty',
        'O preço integral é de quarenta libras por ano.',
      ),
      gap(
        'form',
        'Annual student membership in pounds: ___.',
        1,
        '20|twenty',
        'A pessoa que liga ainda está na faculdade e pode pagar o valor de estudante.',
      ),
      gap(
        'form',
        'Family membership in pounds: ___.',
        1,
        '50|fifty',
        'A terceira modalidade é destinada às famílias.',
      ),
      gap(
        'form',
        'Document needed: ___.',
        2,
        'student card',
        'O atendente solicita a carteira de estudante.',
      ),
      gap(
        'short',
        'What equipment must the caller buy?',
        1,
        'gloves',
        'A horta fornece ferramentas e sementes, mas não as luvas.',
      ),
      pick(
        'choice',
        'What will the group plant this Saturday?',
        ['Tomatoes', 'Carrots', 'Flowers'],
        1,
        'Os tomates ficam para a próxima semana.',
      ),
      gap(
        'sentence',
        'The workshop begins at ___ in the morning.',
        1,
        'ten|10|10:00|10.00',
        'O local abre às nove. A oficina começa às dez.',
      ),
      gap(
        'sentence',
        'New members must arrive early to fill in a ___.',
        2,
        'registration form',
        '“Fill in” é uma paráfrase de “complete” neste contexto.',
      ),
    ],
  },
  task(
    'tourism',
    'speaking',
    3,
    'Tourism and local life',
    `How can tourism change the way people live in small towns?

Who should pay for protecting popular attractions?

Do you think virtual travel will ever replace trips abroad? Why or why not?`,
  ),
  task(
    'housing',
    'writing',
    1,
    'Repairs to a rented flat',
    `A repair in your rented flat has been delayed twice. Write a letter to the manager of the agency.

• Describe the repair that is needed.
• Explain how the delay is affecting you.
• Say what action you would like the agency to take.

Begin your letter as follows:
Dear Sir or Madam,`,
  ),
  {
    id: 'clocks',
    skill: 'reading',
    part: 3,
    title: 'The town that kept two times',
    passage: `A   For much of the nineteenth century, the simplest way to set a town clock was to observe the sun. When it reached its highest point in the sky, it was noon. As a result, clocks in towns to the west showed a slightly earlier time than those in the east. Travellers on foot seldom noticed. Even by coach, a difference of a few minutes was insignificant beside the uncertainty of a journey on muddy roads.

B   Then the railway arrived. A train could pass through several local time zones in a single afternoon. A timetable compiled according to the clocks of each separate town would have been awkward to read. Worse still, passengers changing trains might miss their connections. Railway companies began to use the same reference time across their networks. The station clock was no longer simply another public clock. It had become an instrument for organising activities across considerable distances.

C   The change was surprisingly visible in towns whose civic leaders refused to give up local time. Some public clocks acquired a second minute hand. Its different colour helped local people distinguish the time used at the station from the one used at the market. Many residents found the arrangement perfectly sensible. To a visitor, however, the sight of two hands of the same length moving around one dial was hardly reassuring.

D   The telegraph eventually made it possible to distribute time signals very quickly. A message could reach dozens of stations almost at once, making it easier to check their clocks against a distant reference. Yet the technology alone did not persuade every community to change. Merchants who needed to send goods by rail had a more immediate reason to adopt railway time than farmers selling produce in the local square.

E   Today, a clock with an extra hand is often treated as an amusing historical curiosity. I think it deserves more serious attention. The extra hand was a practical response to conflicting demands, allowing people to participate in a wider economy without suddenly abandoning familiar routines. It is tempting to assume that a new technical standard will replace an old habit overnight. These clocks tell a more interesting story.`,
    questions: [
      pick(
        'headings',
        'Choose the best heading for paragraph B.',
        ['A timetable problem', 'The price of rail travel', 'An unreliable signal', 'A new type of road'],
        0,
        'O parágrafo B explica as dificuldades de coordenar os horários dos trens.',
      ),
      pick(
        'headings',
        'Choose the best heading for paragraph C.',
        [
          'The end of the market',
          'One clock, two communities',
          'A timetable problem',
          'An unreliable signal',
        ],
        1,
        'Os dois ponteiros atendiam às necessidades da estação e do mercado.',
      ),
      gap(
        'short',
        'What feature distinguished the additional minute hand?',
        1,
        'colour|color',
        'Cada ponteiro tinha uma cor diferente.',
      ),
      gap(
        'summary',
        'Time signals could be distributed rapidly using the ___.',
        1,
        'telegraph',
        'O telégrafo permitiu sincronizar estações distantes.',
      ),
      pick(
        'endings',
        'Merchants were particularly keen to adopt railway time because they …',
        ['needed to ship goods.', 'were paid by the station.', 'worked in the town hall.'],
        0,
        'O transporte de mercadorias por trem tinha impacto direto sobre os comerciantes.',
      ),
      pick(
        'opinions',
        'The writer believes that clocks with extra hands deserve closer study.',
        ['Yes', 'No', 'Not Given'],
        0,
        'O autor pede atenção mais séria a esses relógios no parágrafo E.',
      ),
      fact(
        'The first clock with two minute hands was installed in a market.',
        2,
        'Nenhuma informação identifica o primeiro relógio desse tipo.',
      ),
    ],
  },
  {
    id: 'research',
    skill: 'listening',
    part: 3,
    title: 'Planning a student survey',
    passage: `Ella: Dan, have you got a minute to go over our transport project? Our tutor liked the maps we produced, but she wants us to narrow the scope of the interviews.
Dan: Yes, I saw her email. I thought we could interview everyone who drives to campus, but that might take weeks. How about talking to people who cycle here instead?
Ella: Fine. There are far fewer of them, and we could ask what would encourage them to cycle more often, particularly in winter. The transport office has already collected information about journey times, so we can leave that out.
Dan: What about asking how safe they feel on the roads?
Ella: Definitely. And I'd like to know whether they're satisfied with the facilities for storing bikes. Let's concentrate on those two areas.
Dan: I could put a link to the questionnaire in the university newsletter.
Ella: Isn't that published monthly? The next issue won't be out in time. I suggest we put posters up at each entrance instead. We can add a code people can scan with their phones.
Dan: Good idea. Now, about the work we need to divide up. I'll take care of the poster design if you can get permission to display them.
Ella: No problem. What about checking that our questions make sense? We could ask the students on our course to try them out.
Dan: Let's do that together after Thursday's seminar. And when the responses come in, I can prepare the graphs. You did all the graphs last time.
Ella: Thanks. I'll write the introduction. Do you remember the length of the report?
Dan: Two thousand words. I thought the deadline was Monday, but that's for the draft. The final version has to be submitted on Friday, by noon.
Ella: Great, that gives us a few days to act on the comments.`,
    questions: [
      pick(
        'choice',
        'What change did the tutor request?',
        ['More detailed maps', 'A smaller research focus', 'A longer report'],
        1,
        'O pedido de restringir o escopo aparece logo no começo.',
      ),
      gap(
        'notes',
        'Season of particular interest: ___.',
        1,
        'winter',
        'Ella quer entender o uso da bicicleta durante o inverno.',
      ),
      gap(
        'notes',
        'Information already available: ___.',
        2,
        'journey times',
        'O setor de transportes já coletou esses tempos.',
      ),
      {
        kind: 'choice',
        text: 'Which TWO issues will the questionnaire cover?',
        select: 2,
        options: [
          'Road safety',
          'Bicycle prices',
          'Storage facilities',
          'Public transport fares',
          'Fitness levels',
        ],
        answers: ['Road safety', 'Storage facilities'],
        explanation: 'Dan levanta a questão de segurança e Ella acrescenta o armazenamento das bicicletas.',
      },
      pick(
        'choice',
        'Why do the students reject the newsletter?',
        ['It is too expensive.', 'It has very few readers.', 'It comes out too late.'],
        2,
        'A próxima edição só sairá depois do período útil para divulgar a pesquisa.',
      ),
      pick(
        'matching',
        'Who will design the publicity material?',
        ['Ella', 'Dan', 'Both students'],
        1,
        'Dan se oferece para criar o cartaz.',
      ),
      pick(
        'matching',
        'Who will arrange permission for the posters?',
        ['Ella', 'Dan', 'Both students'],
        0,
        'Dan pede que Ella obtenha a permissão. Ela aceita.',
      ),
      pick(
        'matching',
        'Who will test the survey with classmates?',
        ['Ella', 'Dan', 'Both students'],
        2,
        'A expressão “together after Thursday’s seminar” indica os dois.',
      ),
      gap(
        'short',
        'On what day is the final report due?',
        1,
        'Friday',
        'Segunda é a data do rascunho. A versão final deve ser entregue na sexta.',
      ),
    ],
  },
  {
    id: 'dew',
    skill: 'listening',
    part: 4,
    title: 'Collecting water from fog',
    passage: `In today's lecture we'll look at an unusual source of fresh water in some coastal regions. It's possible for a hillside to receive very little rain and yet spend much of the year surrounded by fog. The challenge for engineers is to capture the tiny droplets suspended in the moving air.

Before we look at the technology, consider what happens in a forest. The wind carries fog through the branches. When the droplets strike the leaves, they begin to join together. Eventually they become heavy enough to fall to the ground. Scientists studying the water supply of forests call this process fog drip.

Early experimental collectors copied this natural process using a vertical screen. Imagine the equipment from the front. Two wooden posts support a sheet of plastic mesh. Just beneath the mesh, a metal channel catches the falling water. A pipe leads down from this channel to a covered tank at the foot of the slope. Gravity moves the water, so the system needs no electricity.

In one field trial, the team tested two sites. The valley was easy to reach, but it yielded just three litres per day. The ridge produced eleven litres daily, despite being further from the sea. The main difference was the strength of the wind.

Increasing the density of the mesh might seem an obvious way of improving efficiency. In practice, a screen that's too dense forces air around its edges. A very open screen, on the other hand, allows too many droplets to pass straight through.

Finally, maintenance matters. In this trial the most frequent task was removing dust from the screen. After each storm, the local team also inspected the posts for damage. For the next study, the engineers plan to compare different materials for the screen itself.`,
    questions: [
      gap(
        'notes',
        'The technology is particularly useful in dry ___ regions.',
        1,
        'coastal',
        'A palestra começa com regiões costeiras que recebem pouca chuva.',
      ),
      gap(
        'notes',
        'Natural process observed in forests: ___.',
        2,
        'fog drip',
        'O nome científico é mencionado depois do exemplo das folhas.',
      ),
      {
        ...gap(
          'diagram',
          'What material fills the space between the posts?',
          2,
          'plastic mesh|mesh',
          'Uma malha plástica é sustentada por dois postes.',
        ),
        visual: [
          ['Post', '___', 'Post'],
          ['↓', 'Metal channel', '↓'],
          ['·', 'Pipe', '·'],
          ['·', 'Tank', '·'],
        ],
      },
      gap(
        'sentence',
        'The system moves water downhill using ___.',
        1,
        'gravity',
        'A gravidade dispensa eletricidade no transporte da água.',
      ),
      {
        ...gap(
          'table',
          'Complete the data from the trial.',
          1,
          '11|eleven',
          'A crista do morro produziu onze litros por dia.',
        ),
        visual: [
          ['Site', 'Litres per day'],
          ['Valley', '3'],
          ['Ridge', '___'],
        ],
      },
      gap(
        'sentence',
        'The two sites differed mainly in the strength of the ___.',
        1,
        'wind',
        'O palestrante identifica a força do vento como a maior diferença.',
      ),
      pick(
        'choice',
        'What happens when the mesh is excessively dense?',
        ['It diverts the air.', 'It becomes too heavy.', 'It traps more dust.'],
        0,
        'O ar contorna uma tela muito densa.',
      ),
      gap(
        'sentence',
        'The most regular job was clearing away ___.',
        1,
        'dust',
        'A tarefa mais frequente era tirar a poeira.',
      ),
      gap(
        'short',
        'What did the local team inspect after storms?',
        1,
        'posts',
        'A equipe examinava os postes para detectar danos.',
      ),
      gap(
        'sentence',
        'Future research will compare different screen ___.',
        1,
        'materials',
        'O próximo estudo vai comparar materiais para a tela.',
      ),
    ],
  },
]
