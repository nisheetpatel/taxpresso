// The guide for people who have just moved to Switzerland, in any canton (guides.ts renders it with
// the others and says how they are written). It rests on federal law alone, so it holds in every
// canton; the articles are named above each French section, by manifest id and PDF page.
import type { Lang } from './content.ts';
import type { Guide } from './guides.ts';

const fr: Guide = {
  title: 'Nouveau en Suisse : vos premiers impôts',
  summary:
    'L’impôt à la source, une année qui commence le jour de votre arrivée, le délai du 31 mars et le pilier 3a : ce qui change quand vous vous installez en Suisse.',
  sections: [
    // ch-na-law-lifd art. 8 al. 1 (PDF p. 5) and art. 40 al. 3 (PDF p. 33)
    {
      h: 'Dès le jour de votre arrivée',
      p: [
        'La Suisse vous impose dès le jour où vous vous y installez, pas dès le 1er janvier. Ce que vous avez gagné à l’étranger avant ce jour n’y est pas imposé.',
        'Le taux, lui, se calcule comme si vous aviez gagné ce salaire pendant douze mois : une demi-année de salaire est imposée au taux d’une année entière. Un montant reçu une seule fois n’est pas multiplié.',
      ],
    },
    // ch-na-law-lifd art. 83 (PDF p. 49)
    {
      h: 'Impôt à la source, ou déclaration',
      p: [
        'Si vous n’êtes pas suisse et n’avez pas de permis C (permis d’établissement), votre employeur retient l’impôt directement sur votre salaire : c’est l’impôt à la source.',
        'Si vous vivez avec votre conjoint et qu’il est suisse ou titulaire d’un permis C, vous n’êtes pas imposé à la source : vous remplissez une déclaration d’impôt.',
      ],
    },
    // ch-na-law-lifd art. 89 (PDF p. 51)
    {
      h: 'Quand la déclaration est obligatoire',
      p: [
        'Même imposé à la source, vous devez remplir une déclaration après coup dans deux cas. C’est la taxation ordinaire ultérieure (TOU).',
      ],
      list: [
        'Votre salaire brut atteint le seuil fixé pour l’année.',
        'Vous avez d’autres revenus, qui ne sont pas imposés à la source. À vous alors de demander le formulaire, jusqu’au 31 mars de l’année suivante.',
      ],
    },
    // ch-na-law-lifd art. 85 al. 2 (PDF p. 50), art. 89 al. 5 and 6, art. 89a (PDF p. 51)
    {
      h: 'Quand c’est vous qui choisissez',
      p: [
        'Dans les autres cas, vous pouvez demander la TOU vous-même, jusqu’au 31 mars de l’année suivante. L’impôt déjà retenu est déduit du résultat. Sans demande, l’impôt retenu est définitif, et les déductions que le barème ne connaît pas, comme le pilier 3a, sont perdues.',
        'Ce n’est pas toujours avantageux, et la demande vaut aussi pour votre conjoint et pour les années suivantes. Comparez avant de décider.',
      ],
    },
    // ch-na-law-opp3 art. 7 (PDF p. 6) and art. 7a (PDF p. 6 and 7)
    {
      h: 'Le pilier 3a',
      p: [
        'Vous pouvez y verser dès que vous gagnez un salaire ou travaillez à votre compte en Suisse. La limite dépend de votre caisse de pension (2e pilier) : en avez-vous une, ou non ?',
        'Depuis 2026, vous pouvez aussi rattraper des années manquées, mais seulement celles où vous aviez déjà le droit de verser. Vos années de travail à l’étranger ne comptent donc en général pas.',
        'Si vous êtes imposé à la source, votre versement ne baisse l’impôt que par une TOU : comptez aussi ce qu’elle vous coûte.',
      ],
    },
    // ch-na-law-lifd art. 89a al. 3 (PDF p. 51)
    {
      h: 'Si vous quittez la Suisse',
      p: [
        'Demandez la TOU au moment où vous annoncez votre départ (déclaration de départ). Après, il est trop tard.',
      ],
    },
    {
      h: 'Avec Taxpresso',
      p: [
        'Dites à Claude quel jour vous êtes arrivé. Là où Taxpresso sait calculer une partie d’année, il ne compte que ce que vous avez gagné depuis ce jour. Là où il ne sait pas encore, il le dit, au lieu de vous montrer l’impôt d’une année entière.',
      ],
    },
  ],
  sources: [
    'Loi sur l’impôt fédéral direct (LIFD), art. 8 : début et fin, PDF p. 5',
    'LIFD, art. 40 : une partie de l’année, PDF p. 33',
    'LIFD, art. 83 : qui est imposé à la source, PDF p. 49',
    'LIFD, art. 89 et 89a : la taxation ordinaire ultérieure, PDF p. 51',
    'Ordonnance sur le pilier 3a (OPP 3), art. 7 et 7a, PDF p. 6',
  ],
};

const en: Guide = {
  title: 'New in Switzerland: your first taxes',
  summary:
    'Tax at source, a tax year that starts the day you arrive, the 31 March deadline and pillar 3a: what changes when you move to Switzerland.',
  sections: [
    {
      h: 'From the day you arrive',
      p: [
        'Switzerland taxes you from the day you settle here, not from 1 January. What you earned abroad before that day isn’t taxed here.',
        'The rate is still worked out as if you had earned that salary for twelve months: half a year of salary is taxed at the rate of a full year. A one-off payment isn’t multiplied.',
      ],
    },
    {
      h: 'Tax at source, or a tax return',
      p: [
        'If you aren’t Swiss and don’t have a C permit (permis d’établissement, Niederlassungsbewilligung), your employer takes the tax straight off your salary. This is tax at source (impôt à la source, Quellensteuer).',
        'If you live with your husband or wife and they are Swiss or have a C permit, you aren’t taxed at source: you file a tax return.',
      ],
    },
    {
      h: 'When a return is mandatory',
      p: [
        'Even if you’re taxed at source, you have to file a return afterwards in two cases. It’s called the subsequent ordinary assessment (taxation ordinaire ultérieure, TOU; nachträgliche ordentliche Veranlagung, NOV).',
      ],
      list: [
        'Your gross salary reaches the threshold set for the year.',
        'You have other income that isn’t taxed at source. Then it’s up to you to ask for the form, by 31 March of the following year.',
      ],
    },
    {
      h: 'When it’s your choice',
      p: [
        'In all other cases, you can ask for it yourself, by 31 March of the following year. The tax already withheld is subtracted from the result. If you don’t ask, the tax withheld is final, and deductions the scale doesn’t know, such as pillar 3a, are lost.',
        'It isn’t always worth it, and the request also covers your spouse and the years that follow. Compare before you decide.',
      ],
    },
    {
      h: 'Pillar 3a',
      p: [
        'You can pay in as soon as you earn a salary or work for yourself in Switzerland. The limit depends on whether you have a pension fund (2nd pillar).',
        'Since 2026, you can also make up for missed years, but only those when you already had the right to pay in. So the years you worked abroad generally don’t count.',
        'If you’re taxed at source, paying in only lowers your tax through a subsequent ordinary assessment: count what that costs you too.',
      ],
    },
    {
      h: 'If you leave Switzerland',
      p: [
        'Ask for the ordinary assessment when you register your departure (déclaration de départ, Abmeldung). After that, it’s too late.',
      ],
    },
    {
      h: 'With Taxpresso',
      p: [
        'Tell Claude which day you arrived. Where Taxpresso can work out part of a year, it counts only what you earned from that day. Where it can’t yet, it says so, instead of showing you a full year’s tax.',
      ],
    },
  ],
  sources: [
    'Federal Direct Tax Act (LIFD), art. 8: when it starts and ends, PDF p. 5',
    'LIFD, art. 40: part of a year, PDF p. 33',
    'LIFD, art. 83: who is taxed at source, PDF p. 49',
    'LIFD, art. 89 and 89a: the subsequent ordinary assessment, PDF p. 51',
    'Pillar 3a ordinance (OPP 3), art. 7 and 7a, PDF p. 6',
  ],
};

const de: Guide = {
  title: 'Neu in der Schweiz: deine ersten Steuern',
  summary:
    'Quellensteuer, ein Steuerjahr ab dem Tag deiner Ankunft, die Frist vom 31. März und die Säule 3a: Das ändert sich, wenn du in die Schweiz ziehst.',
  sections: [
    {
      h: 'Ab dem Tag deiner Ankunft',
      p: [
        'Die Schweiz besteuert dich ab dem Tag, an dem du dich hier niederlässt, nicht ab dem 1. Januar. Was du vorher im Ausland verdient hast, wird hier nicht besteuert.',
        'Der Steuersatz wird trotzdem so berechnet, als hättest du diesen Lohn zwölf Monate lang verdient: Ein halbes Jahr Lohn wird zum Satz eines ganzen Jahres besteuert. Eine einmalige Zahlung wird nicht hochgerechnet.',
      ],
    },
    {
      h: 'Quellensteuer oder Steuererklärung',
      p: [
        'Hast du weder den Schweizer Pass noch den Ausweis C (Niederlassungsbewilligung), zieht dein Arbeitgeber die Steuer direkt vom Lohn ab. Das ist die Quellensteuer.',
        'Lebst du mit deinem Mann oder deiner Frau zusammen und hat er oder sie den Schweizer Pass oder den Ausweis C, wirst du nicht an der Quelle besteuert: Du füllst eine Steuererklärung aus.',
      ],
    },
    {
      h: 'Wann die Steuererklärung Pflicht ist',
      p: [
        'Auch mit Quellensteuer musst du in zwei Fällen nachträglich eine Steuererklärung ausfüllen. Das ist die nachträgliche ordentliche Veranlagung (NOV).',
      ],
      list: [
        'Dein Bruttolohn erreicht die Schwelle, die für das Jahr gilt.',
        'Du hast andere Einkünfte, die nicht an der Quelle besteuert werden. Dann musst du das Formular selbst verlangen, bis zum 31. März des Folgejahres.',
      ],
    },
    {
      h: 'Wann du selbst wählst',
      p: [
        'In allen anderen Fällen kannst du die NOV selbst beantragen, bis zum 31. März des Folgejahres. Die schon abgezogene Steuer wird angerechnet. Ohne Antrag ist die Quellensteuer endgültig, und Abzüge, die der Tarif nicht kennt, zum Beispiel die Säule 3a, sind verloren.',
        'Es lohnt sich nicht immer, und der Antrag gilt auch für deine Ehepartnerin oder deinen Ehepartner und für die folgenden Jahre. Vergleiche, bevor du entscheidest.',
      ],
    },
    {
      h: 'Die Säule 3a',
      p: [
        'Du kannst einzahlen, sobald du in der Schweiz einen Lohn verdienst oder selbständig arbeitest. Die Obergrenze hängt davon ab, ob du eine Pensionskasse (2. Säule) hast.',
        'Seit 2026 kannst du auch verpasste Jahre nachholen, aber nur solche, in denen du schon einzahlen durftest. Deine Arbeitsjahre im Ausland zählen darum in der Regel nicht.',
        'Wirst du an der Quelle besteuert, senkt die Einzahlung deine Steuer nur über eine NOV: Rechne auch mit, was sie dich kostet.',
      ],
    },
    {
      h: 'Wenn du die Schweiz verlässt',
      p: ['Beantrage die NOV, wenn du dich abmeldest (Abmeldung). Danach ist es zu spät.'],
    },
    {
      h: 'Mit Taxpresso',
      p: [
        'Sag Claude, an welchem Tag du angekommen bist. Wo Taxpresso einen Teil des Jahres berechnen kann, zählt nur, was du ab diesem Tag verdient hast. Wo es das noch nicht kann, sagt es das, statt dir die Steuer eines ganzen Jahres zu zeigen.',
      ],
    },
  ],
  sources: [
    'Bundesgesetz über die direkte Bundessteuer (DBG, LIFD), Art. 8: Beginn und Ende, PDF S. 5',
    'DBG, Art. 40: ein Teil des Jahres, PDF S. 33',
    'DBG, Art. 83: wer an der Quelle besteuert wird, PDF S. 49',
    'DBG, Art. 89 und 89a: die nachträgliche ordentliche Veranlagung, PDF S. 51',
    'Verordnung über die Säule 3a (BVV 3, OPP 3), Art. 7 und 7a, PDF S. 6',
  ],
};

const it: Guide = {
  title: 'Nuovo in Svizzera: le tue prime imposte',
  summary:
    'L’imposta alla fonte, un anno fiscale che comincia il giorno del tuo arrivo, il termine del 31 marzo e il pilastro 3a: cosa cambia quando ti trasferisci in Svizzera.',
  sections: [
    {
      h: 'Dal giorno del tuo arrivo',
      p: [
        'La Svizzera ti tassa dal giorno in cui ti stabilisci qui, non dal 1° gennaio. Quello che hai guadagnato all’estero prima di quel giorno non è tassato qui.',
        'L’aliquota si calcola però come se avessi guadagnato quel salario per dodici mesi: mezzo anno di salario è tassato all’aliquota di un anno intero. Un importo ricevuto una sola volta non viene moltiplicato.',
      ],
    },
    {
      h: 'Imposta alla fonte, o dichiarazione',
      p: [
        'Se non hai la cittadinanza svizzera né un permesso C (permesso di domicilio), il tuo datore di lavoro trattiene l’imposta direttamente dal salario: è l’imposta alla fonte.',
        'Se vivi con tuo marito o tua moglie, e ha la cittadinanza svizzera o un permesso C, non sei tassato alla fonte: compili una dichiarazione d’imposta.',
      ],
    },
    {
      h: 'Quando la dichiarazione è obbligatoria',
      p: [
        'Anche se sei tassato alla fonte, in due casi devi compilare una dichiarazione in seguito. È la tassazione ordinaria ulteriore (TOU).',
      ],
      list: [
        'Il tuo salario lordo raggiunge la soglia fissata per l’anno.',
        'Hai altri redditi che non sono tassati alla fonte. In questo caso tocca a te chiedere il modulo, entro il 31 marzo dell’anno successivo.',
      ],
    },
    {
      h: 'Quando scegli tu',
      p: [
        'In tutti gli altri casi puoi chiedere la TOU tu stesso, entro il 31 marzo dell’anno successivo. L’imposta già trattenuta viene dedotta dal risultato. Senza richiesta, l’imposta trattenuta è definitiva, e le deduzioni che la tariffa non conosce, come il pilastro 3a, sono perse.',
        'Non conviene sempre, e la richiesta vale anche per il tuo coniuge e per gli anni successivi. Confronta prima di decidere.',
      ],
    },
    {
      h: 'Il pilastro 3a',
      p: [
        'Puoi versare appena guadagni un salario o lavori in proprio in Svizzera. Il limite dipende dalla cassa pensione (2° pilastro): ce l’hai, o no?',
        'Dal 2026 puoi anche recuperare gli anni mancati, ma solo quelli in cui avevi già il diritto di versare. Gli anni di lavoro all’estero quindi di solito non contano.',
        'Se sei tassato alla fonte, il versamento riduce l’imposta solo con una TOU: conta anche quanto ti costa.',
      ],
    },
    {
      h: 'Se lasci la Svizzera',
      p: [
        'Chiedi la TOU quando annunci la tua partenza (notifica di partenza). Dopo è troppo tardi.',
      ],
    },
    {
      h: 'Con Taxpresso',
      p: [
        'Di’ a Claude in che giorno sei arrivato. Dove Taxpresso sa calcolare una parte dell’anno, conta solo quello che hai guadagnato da quel giorno. Dove non lo sa ancora fare, lo dice, invece di mostrarti l’imposta di un anno intero.',
      ],
    },
  ],
  sources: [
    'Legge federale sull’imposta federale diretta (LIFD), art. 8: inizio e fine, PDF p. 5',
    'LIFD, art. 40: una parte dell’anno, PDF p. 33',
    'LIFD, art. 83: chi è tassato alla fonte, PDF p. 49',
    'LIFD, art. 89 e 89a: la tassazione ordinaria ulteriore, PDF p. 51',
    'Ordinanza sul pilastro 3a (OPP 3), art. 7 e 7a, PDF p. 6',
  ],
};

const es: Guide = {
  title: 'Recién llegado a Suiza: tus primeros impuestos',
  summary:
    'El impuesto en la fuente, un año fiscal que empieza el día de tu llegada, el plazo del 31 de marzo y el pilar 3a: lo que cambia cuando te mudas a Suiza.',
  sections: [
    {
      h: 'Desde el día de tu llegada',
      p: [
        'Suiza te cobra impuestos desde el día en que te instalas aquí, no desde el 1 de enero. Lo que ganaste en el extranjero antes de ese día no tributa aquí.',
        'El tipo sí se calcula como si hubieras ganado ese salario durante doce meses: medio año de salario tributa al tipo de un año entero. Un importe que recibes una sola vez no se multiplica.',
      ],
    },
    {
      h: 'Impuesto en la fuente, o declaración',
      p: [
        'Si no tienes la nacionalidad suiza ni un permiso C (permis d’établissement, Niederlassungsbewilligung), tu empresa retiene el impuesto directamente de tu salario. Es el impuesto en la fuente (impôt à la source, Quellensteuer).',
        'Si vives con tu marido o tu mujer y tiene la nacionalidad suiza o un permiso C, no pagas en la fuente: presentas una declaración de impuestos.',
      ],
    },
    {
      h: 'Cuándo la declaración es obligatoria',
      p: [
        'Aunque pagues en la fuente, en dos casos tienes que presentar una declaración después. Es la tasación ordinaria posterior (taxation ordinaire ultérieure, TOU; nachträgliche ordentliche Veranlagung, NOV).',
      ],
      list: [
        'Tu salario bruto alcanza el umbral fijado para el año.',
        'Tienes otros ingresos que no tributan en la fuente. En ese caso te toca a ti pedir el formulario, hasta el 31 de marzo del año siguiente.',
      ],
    },
    {
      h: 'Cuándo eliges tú',
      p: [
        'En los demás casos puedes pedirla tú, hasta el 31 de marzo del año siguiente. El impuesto ya retenido se descuenta del resultado. Si no la pides, el impuesto retenido es definitivo, y las deducciones que el baremo no conoce, como el pilar 3a, se pierden.',
        'No siempre compensa, y la solicitud vale también para tu cónyuge y para los años siguientes. Compara antes de decidir.',
      ],
    },
    {
      h: 'El pilar 3a',
      p: [
        'Puedes aportar en cuanto ganes un salario o trabajes por tu cuenta en Suiza. El límite depende de si tienes caja de pensiones (2.º pilar).',
        'Desde 2026 también puedes recuperar años perdidos, pero solo aquellos en los que ya tenías derecho a aportar. Por eso, los años que trabajaste en el extranjero en general no cuentan.',
        'Si pagas en la fuente, la aportación solo baja tu impuesto con una TOU: cuenta también lo que te cuesta.',
      ],
    },
    {
      h: 'Si te vas de Suiza',
      p: [
        'Pide la TOU cuando comuniques tu salida (déclaration de départ, Abmeldung). Después es demasiado tarde.',
      ],
    },
    {
      h: 'Con Taxpresso',
      p: [
        'Dile a Claude qué día llegaste. Donde Taxpresso sabe calcular una parte del año, solo cuenta lo que ganaste desde ese día. Donde todavía no sabe, lo dice, en vez de mostrarte el impuesto de un año entero.',
      ],
    },
  ],
  sources: [
    'Ley del impuesto federal directo (LIFD), art. 8: inicio y fin, PDF p. 5',
    'LIFD, art. 40: una parte del año, PDF p. 33',
    'LIFD, art. 83: quién paga en la fuente, PDF p. 49',
    'LIFD, art. 89 y 89a: la tasación ordinaria posterior, PDF p. 51',
    'Ordenanza del pilar 3a (OPP 3), art. 7 y 7a, PDF p. 6',
  ],
};

const pt: Guide = {
  title: 'Novo na Suíça: os teus primeiros impostos',
  summary:
    'O imposto na fonte, um ano fiscal que começa no dia da tua chegada, o prazo de 31 de março e o pilar 3a: o que muda quando te mudas para a Suíça.',
  sections: [
    {
      h: 'A partir do dia em que chegas',
      p: [
        'A Suíça tributa-te a partir do dia em que te instalas cá, não a partir de 1 de janeiro. O que ganhaste no estrangeiro antes desse dia não é tributado cá.',
        'A taxa, essa, calcula-se como se tivesses ganho esse salário durante doze meses: meio ano de salário é tributado à taxa de um ano inteiro. Um valor recebido uma só vez não é multiplicado.',
      ],
    },
    {
      h: 'Imposto na fonte, ou declaração',
      p: [
        'Se não tens nacionalidade suíça nem um permis C (permis d’établissement, Niederlassungsbewilligung), o teu empregador retém o imposto diretamente no salário. É o imposto na fonte (impôt à la source, Quellensteuer).',
        'Se vives com o teu marido ou a tua mulher e essa pessoa tem nacionalidade suíça ou um permis C, não és tributado na fonte: preenches uma declaração de impostos.',
      ],
    },
    {
      h: 'Quando a declaração é obrigatória',
      p: [
        'Mesmo tributado na fonte, em dois casos tens de preencher uma declaração depois. É a tributação ordinária posterior (taxation ordinaire ultérieure, TOU; nachträgliche ordentliche Veranlagung, NOV).',
      ],
      list: [
        'O teu salário bruto atinge o limiar fixado para o ano.',
        'Tens outros rendimentos que não são tributados na fonte. Nesse caso cabe-te a ti pedir o formulário, até 31 de março do ano seguinte.',
      ],
    },
    {
      h: 'Quando és tu a escolher',
      p: [
        'Nos outros casos, podes pedi-la tu, até 31 de março do ano seguinte. O imposto já retido é descontado do resultado. Sem pedido, o imposto retido é definitivo, e as deduções que a tabela não conhece, como o pilar 3a, perdem-se.',
        'Nem sempre compensa, e o pedido vale também para o teu cônjuge e para os anos seguintes. Compara antes de decidires.',
      ],
    },
    {
      h: 'O pilar 3a',
      p: [
        'Podes contribuir assim que ganhas um salário ou trabalhas por conta própria na Suíça. O limite depende de teres ou não uma caixa de pensões (2.º pilar).',
        'Desde 2026, também podes recuperar anos perdidos, mas só aqueles em que já tinhas o direito de contribuir. Por isso, os anos em que trabalhaste no estrangeiro em geral não contam.',
        'Se és tributado na fonte, a contribuição só baixa o imposto com uma TOU: conta também quanto ela te custa.',
      ],
    },
    {
      h: 'Se sais da Suíça',
      p: [
        'Pede a TOU quando comunicas a tua partida (déclaration de départ, Abmeldung). Depois, é tarde demais.',
      ],
    },
    {
      h: 'Com o Taxpresso',
      p: [
        'Diz ao Claude em que dia chegaste. Onde o Taxpresso sabe calcular uma parte do ano, só conta o que ganhaste a partir desse dia. Onde ainda não sabe, di-lo, em vez de te mostrar o imposto de um ano inteiro.',
      ],
    },
  ],
  sources: [
    'Lei do imposto federal direto (LIFD), art. 8: início e fim, PDF p. 5',
    'LIFD, art. 40: uma parte do ano, PDF p. 33',
    'LIFD, art. 83: quem é tributado na fonte, PDF p. 49',
    'LIFD, art. 89 e 89a: a tributação ordinária posterior, PDF p. 51',
    'Portaria do pilar 3a (OPP 3), art. 7 e 7a, PDF p. 6',
  ],
};

export const newcomers: Record<Lang, Guide> = { fr, en, de, it, es, pt };
