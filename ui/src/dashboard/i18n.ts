// UI strings in English, French, German and Italian (SPEC.md section 1). Second person, plain words
// (German: the informal "du"; Italian: the informal "tu"), official terms next to their gloss:
// French for Geneva, Vaud, Neuchâtel, Jura, Fribourg and Valais (two bilingual cantons: their French
// guide is the one in the library), German for Zurich, Bern, Basel-Landschaft, Basel-Stadt, Zug,
// Lucerne, St. Gallen, Aargau and Thurgau, Italian for Ticino.
// Status labels follow SPEC.md section 11b.
import { ASSISTANT, ASSISTANT_APP } from '../shared/distribution';

const NB = String.fromCharCode(0xa0);

export const messages = {
  en: {
    docTitle: 'Taxpresso · Your taxes, done over an espresso.',
    none: 'None of these',
    chooseCommune: 'Choose your commune',
    chooseFiles: 'Choose files',
    uploading: 'Adding {name}…',
    whatIsThis: 'What is this?',
    statusNeedsOk: 'Needs your OK',
    notSupportedTitle: 'Not supported yet',
    'act.claude.status': `${ASSISTANT} checked where you are`,
    'act.claude.dashboard': `${ASSISTANT} opened this dashboard`,
    'act.claude.questions': `${ASSISTANT} asked the next question`,
    'act.claude.answer': `${ASSISTANT} saved your answer: {detail}`,
    'act.you.answer': 'You answered: {detail}',
    'act.you.skip': 'You skipped a question',
    'act.you.document': 'You added {detail}',
    'act.claude.document': `${ASSISTANT} added {detail}`,
    'act.you.scan': 'You checked your folder',
    'act.claude.scan': `${ASSISTANT} checked your folder`,
    'act.you.kind': 'You said a document is: {detail}',
    'act.claude.extract': `${ASSISTANT} read {detail}`,
    'act.you.confirm': 'You checked values from {detail}',
    'act.claude.confirm': `${ASSISTANT} saved values you confirmed from {detail}`,
    'act.you.check': 'You settled something to check',
    'act.claude.check': `${ASSISTANT} saved your note on something to check`,
    'act.you.replace': 'You replaced {detail}',
    'act.you.decide': 'You recorded your choice about TOU',
    'act.claude.decide': `${ASSISTANT} recorded your choice about TOU`,
    'act.you.year': 'You opened tax year {detail}',
    'act.claude.year': `${ASSISTANT} opened tax year {detail} for you`,
    'act.you.restored': 'A damaged file ({detail}) was put back from its copy',
    folderProblem: 'Your Taxpresso folder can’t be used',
    lost: `Taxpresso is not answering. It stops when ${ASSISTANT_APP.en} closes. Ask ${ASSISTANT} to open the dashboard again.`,
    p1Short: 'You',
    p2Short: 'Partner',
    planExplain:
      'Pillar 3a (3e pilier A) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    planUpTo: 'up to {amount}',
    planGood: 'Good',
    planMind: 'Keep in mind',
    planPro1:
      'Lowers your tax for {year}: what you pay in by 31 December comes off your taxable income, up to the limit.',
    planPro2: 'You can keep it as savings or invest it.',
    planCon1: 'It’s money for retirement: you can’t use it freely before then.',
    planCon2: 'It’s taxed when you take it out.',
    planCon3: 'Only payments made in {year} count: leave a few days for the transfer.',
    planNew: 'New: from 2026 you can make up missed years since 2025, under conditions.',
    planSources: 'Sources',
    'assume.flat_deductions_only':
      'Childcare and other costs you haven’t given yet are not counted, and your health premiums are an average until you give yours, so your real saving may be a little different.',
    'assume.home_commune_rate': 'All your income is taken as earned in your commune.',
    'assume.work_commune_split':
      'Your salary earned in another commune shares the communal part with it, by gross income: no document says which income measures the share.',
    'assume.net_from_gross':
      'We assume about 88 % of your gross salary is left after social insurance and your pension fund. Your payslip has the real figure.',
    'assume.commune_default': 'Commune not answered yet: City of Geneva assumed.',
    'assume.no_income_for_some': 'No salary given for one of you: counted as zero.',
    'assume.no_pension_fund_assumed':
      'No pension fund assumed, as it isn’t compulsory at a low salary: the limit is 20 % of what you earn.',
    'assume.household_assumed':
      'Whether you’re married or have children isn’t answered yet: counted as single, without children.',
    'assume.part_year_no_tax':
      'No saving shown: only part of your year is taxed here, and Taxpresso doesn’t work that out for your canton yet. The limit is the whole year’s all the same.',
    'assume.day_unknown_no_tax':
      'No saving shown yet: the day you arrived or leave is missing. Only that part of the year is taxed here.',
    'assume.canton_unknown_no_tax':
      'No saving shown yet: each canton has its own tax. Say first which one you live in.',
    'assume.canton_not_offered_no_tax':
      'No saving shown: Taxpresso doesn’t work out the tax of your canton yet.',
    'assume.zh_commune_default': 'Commune not answered yet: City of Zurich assumed.',
    'assume.zh_preview':
      'Zurich: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainZh:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.be_commune_default': 'Commune not answered yet: City of Bern assumed.',
    'assume.be_preview':
      'Bern: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainBe:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.bl_commune_default': 'Commune not answered yet: Liestal assumed.',
    'assume.bl_preview':
      'Basel-Landschaft: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainBl:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.vd_commune_default': 'Commune not answered yet: Lausanne assumed.',
    'assume.vd_preview':
      'Vaud: the rules its documents don’t spell out are applied as in your estimate.',
    'assume.bs_commune_default': 'Commune not answered yet: City of Basel assumed.',
    'assume.bs_preview':
      'Basel-Stadt: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainBs:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.zg_commune_default': 'Commune not answered yet: Zug assumed.',
    'assume.zg_preview':
      'Zug: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainZg:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.lu_commune_default': 'Commune not answered yet: the city of Lucerne assumed.',
    'assume.lu_preview':
      'Lucerne: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainLu:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.sg_commune_default': 'Commune not answered yet: the city of St. Gallen assumed.',
    'assume.sg_preview':
      'St. Gallen: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainSg:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.fr_commune_default': 'Commune not answered yet: the city of Fribourg assumed.',
    'assume.fr_preview':
      'Fribourg: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainFr:
      'Pillar 3a (3e pilier a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.ti_commune_default': 'Commune not answered yet: Lugano assumed.',
    'assume.ag_commune_default': 'Commune not answered yet: Aarau assumed.',
    'assume.ti_preview':
      'Ticino: the rules its documents don’t spell out are applied as in your estimate.',
    'assume.ag_preview':
      'Aargau: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainTi:
      'Pillar 3a (previdenza individuale vincolata, 3° pilastro A) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    planExplainAg:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.ju_commune_default': 'Commune not answered yet: Delémont assumed.',
    'assume.ju_preview':
      'Jura: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainJu:
      'Pillar 3a (pilier 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.ne_commune_default': 'Commune not answered yet: the town of Neuchâtel assumed.',
    'assume.ne_preview':
      'Neuchâtel: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainNe:
      'Pillar 3a (3ème pilier A) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.tg_commune_default': 'Commune not answered yet: Frauenfeld assumed.',
    'assume.tg_preview':
      'Thurgau: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainTg:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
    'assume.vs_commune_default': 'Commune not answered yet: Sion assumed.',
    'assume.vs_preview':
      'Valais: the rules its documents don’t spell out are applied as in your estimate.',
    'assume.so_commune_default': 'Commune not answered yet: the town of Solothurn assumed.',
    'assume.so_preview':
      'Solothurn: the rules its documents don’t spell out are applied as in your estimate.',
    planExplainSo:
      'Pillar 3a (Säule 3a) is a retirement account at a bank or insurer. What you pay in during the year lowers your taxable income, up to a yearly limit.',
  },
  fr: {
    docTitle: 'Taxpresso · Vos impôts, le temps d’un espresso.',
    none: 'Aucun de ceux-là',
    chooseCommune: 'Choisissez votre commune',
    chooseFiles: 'Choisir des fichiers',
    uploading: 'Ajout de {name}…',
    whatIsThis: `Qu’est-ce que c’est${NB}?`,
    statusNeedsOk: 'À confirmer',
    notSupportedTitle: 'Pas encore pris en charge',
    'act.claude.status': `${ASSISTANT} a vérifié où vous en êtes`,
    'act.claude.dashboard': `${ASSISTANT} a ouvert ce tableau de bord`,
    'act.claude.questions': `${ASSISTANT} a posé la question suivante`,
    'act.claude.answer': `${ASSISTANT} a enregistré votre réponse${NB}: {detail}`,
    'act.you.answer': `Vous avez répondu${NB}: {detail}`,
    'act.you.skip': 'Vous avez passé une question',
    'act.you.document': 'Vous avez ajouté {detail}',
    'act.claude.document': `${ASSISTANT} a ajouté {detail}`,
    'act.you.scan': 'Vous avez vérifié votre dossier',
    'act.claude.scan': `${ASSISTANT} a vérifié votre dossier`,
    'act.you.kind': `Vous avez identifié un document${NB}: {detail}`,
    'act.claude.extract': `${ASSISTANT} a lu {detail}`,
    'act.you.confirm': 'Vous avez vérifié des valeurs de {detail}',
    'act.claude.confirm': `${ASSISTANT} a enregistré des valeurs confirmées de {detail}`,
    'act.you.check': 'Vous avez réglé un point à vérifier',
    'act.claude.check': `${ASSISTANT} a enregistré votre remarque sur un point à vérifier`,
    'act.you.replace': 'Vous avez remplacé {detail}',
    'act.you.decide': 'Vous avez enregistré votre choix sur la TOU',
    'act.claude.decide': `${ASSISTANT} a enregistré votre choix sur la TOU`,
    'act.you.year': 'Vous avez ouvert l’année fiscale {detail}',
    'act.claude.year': `${ASSISTANT} a ouvert l’année fiscale {detail} pour vous`,
    'act.you.restored': 'Un fichier abîmé ({detail}) a été remis en place à partir de sa copie',
    folderProblem: 'Votre dossier Taxpresso ne peut pas être utilisé',
    lost: `Taxpresso ne répond plus. Il s’arrête quand ${ASSISTANT_APP.fr} se ferme. Demandez à ${ASSISTANT} de rouvrir le tableau de bord.`,
    p1Short: 'Vous',
    p2Short: 'Conjoint',
    planExplain:
      'Le 3e pilier A est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    planUpTo: 'jusqu’à {amount}',
    planGood: 'Les plus',
    planMind: 'À savoir',
    planPro1: `Diminue votre impôt {year}${NB}: ce que vous versez d’ici au 31 décembre est déduit de votre revenu imposable, jusqu’à la limite.`,
    planPro2: 'Vous pouvez le garder en épargne ou l’investir.',
    planCon1: `C’est de l’argent pour la retraite${NB}: vous ne pouvez pas l’utiliser librement avant.`,
    planCon2: 'Il est imposé quand vous le retirez.',
    planCon3: `Seuls les versements faits en {year} comptent${NB}: prévoyez quelques jours pour le virement.`,
    planNew: `Nouveau${NB}: dès 2026, vous pouvez rattraper les années manquées depuis 2025, sous conditions.`,
    planSources: 'Sources',
    'assume.flat_deductions_only':
      'Les frais de garde et les autres frais pas encore indiqués ne sont pas comptés, et vos primes maladie sont une moyenne tant que vous n’avez pas donné les vôtres, donc l’économie réelle peut être un peu différente.',
    'assume.home_commune_rate': 'Tous vos revenus sont comptés comme gagnés dans votre commune.',
    'assume.work_commune_split': `Votre salaire gagné dans une autre commune partage avec elle la part communale, selon le revenu brut${NB}: aucun document ne dit quel revenu mesure la part.`,
    'assume.net_from_gross':
      'Nous supposons qu’environ 88 % de votre salaire brut reste après les assurances sociales et la caisse de pension. Votre fiche de salaire indique le vrai chiffre.',
    'assume.commune_default': `Commune pas encore indiquée${NB}: Ville de Genève par défaut.`,
    'assume.no_income_for_some': `Pas de salaire indiqué pour l’un de vous${NB}: compté comme zéro.`,
    'assume.no_pension_fund_assumed': `Pas de caisse de pension supposée, car elle n’est pas obligatoire pour un bas salaire${NB}: le plafond est de 20${NB}% de ce que vous gagnez.`,
    'assume.household_assumed': `Votre état civil et vos enfants ne sont pas encore indiqués${NB}: calcul pour une personne seule, sans enfant.`,
    'assume.part_year_no_tax': `Pas d’économie affichée${NB}: seule une partie de votre année est imposée ici, et Taxpresso ne sait pas encore le calculer pour votre canton. Le plafond reste celui de l’année entière.`,
    'assume.day_unknown_no_tax': `Pas encore d’économie affichée${NB}: il manque le jour de votre arrivée ou de votre départ. Seule cette partie de l’année est imposée ici.`,
    'assume.canton_unknown_no_tax': `Pas encore d’économie affichée${NB}: chaque canton a son propre impôt. Indiquez d’abord le vôtre.`,
    'assume.canton_not_offered_no_tax': `Pas d’économie affichée${NB}: Taxpresso ne calcule pas encore l’impôt de votre canton.`,
    'assume.zh_commune_default': `Commune pas encore indiquée${NB}: Ville de Zurich par défaut.`,
    'assume.zh_preview': `Zurich${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainZh:
      'Le 3e pilier A (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.be_commune_default': `Commune pas encore indiquée${NB}: Ville de Berne par défaut.`,
    'assume.be_preview': `Berne${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainBe:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.bl_commune_default': `Commune pas encore indiquée${NB}: Liestal par défaut.`,
    'assume.bl_preview': `Bâle-Campagne${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainBl:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.vd_commune_default': `Commune pas encore indiquée${NB}: Lausanne par défaut.`,
    'assume.vd_preview': `Vaud${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    'assume.bs_commune_default': `Commune pas encore indiquée${NB}: Ville de Bâle par défaut.`,
    'assume.bs_preview': `Bâle-Ville${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainBs:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.zg_commune_default': `Commune pas encore indiquée${NB}: Zoug par défaut.`,
    'assume.zg_preview': `Zoug${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainZg:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.lu_commune_default': `Commune pas encore indiquée${NB}: la ville de Lucerne par défaut.`,
    'assume.lu_preview': `Lucerne${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainLu:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.sg_commune_default': `Commune pas encore indiquée${NB}: la ville de Saint-Gall par défaut.`,
    'assume.sg_preview': `Saint-Gall${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainSg:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.fr_commune_default': `Commune pas encore indiquée${NB}: la ville de Fribourg par défaut.`,
    'assume.fr_preview': `Fribourg${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainFr:
      'Le pilier 3a (3e pilier a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.ti_commune_default': `Commune pas encore indiquée${NB}: Lugano par défaut.`,
    'assume.ag_commune_default': `Commune pas encore indiquée${NB}: Aarau par défaut.`,
    'assume.ti_preview': `Tessin${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    'assume.ag_preview': `Argovie${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainTi:
      'Le pilier 3a (previdenza individuale vincolata, 3° pilastro A) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    planExplainAg:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.ju_commune_default': `Commune pas encore indiquée${NB}: Delémont par défaut.`,
    'assume.ju_preview': `Jura${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainJu:
      'Le pilier 3a est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.ne_commune_default': `Commune pas encore indiquée${NB}: la ville de Neuchâtel par défaut.`,
    'assume.ne_preview': `Neuchâtel${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainNe:
      'Le pilier 3a (3ème pilier A) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.tg_commune_default': `Commune pas encore indiquée${NB}: Frauenfeld par défaut.`,
    'assume.tg_preview': `Thurgovie${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainTg:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
    'assume.vs_commune_default': `Commune pas encore indiquée${NB}: Sion par défaut.`,
    'assume.vs_preview': `Valais${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    'assume.so_commune_default': `Commune pas encore indiquée${NB}: la ville de Soleure par défaut.`,
    'assume.so_preview': `Soleure${NB}: les règles que ses documents ne précisent pas sont appliquées comme dans votre estimation.`,
    planExplainSo:
      'Le pilier 3a (Säule 3a) est un compte de prévoyance dans une banque ou une assurance. Ce que vous y versez dans l’année diminue votre revenu imposable, jusqu’à une limite annuelle.',
  },
  de: {
    docTitle: 'Taxpresso · Deine Steuern, erledigt bei einem Espresso.',
    none: 'Nichts davon',
    chooseCommune: 'Wähle deine Gemeinde',
    chooseFiles: 'Dateien wählen',
    uploading: '{name} wird hinzugefügt…',
    whatIsThis: 'Was ist das?',
    statusNeedsOk: 'Braucht dein OK',
    notSupportedTitle: 'Noch nicht unterstützt',
    'act.claude.status': `${ASSISTANT} hat nachgesehen, wo du stehst`,
    'act.claude.dashboard': `${ASSISTANT} hat dieses Dashboard geöffnet`,
    'act.claude.questions': `${ASSISTANT} hat die nächste Frage gestellt`,
    'act.claude.answer': `${ASSISTANT} hat deine Antwort gespeichert: {detail}`,
    'act.you.answer': 'Du hast geantwortet: {detail}',
    'act.you.skip': 'Du hast eine Frage übersprungen',
    'act.you.document': 'Du hast {detail} hinzugefügt',
    'act.claude.document': `${ASSISTANT} hat {detail} hinzugefügt`,
    'act.you.scan': 'Du hast deinen Ordner geprüft',
    'act.claude.scan': `${ASSISTANT} hat deinen Ordner geprüft`,
    'act.you.kind': 'Du hast ein Dokument bestimmt: {detail}',
    'act.claude.extract': `${ASSISTANT} hat {detail} gelesen`,
    'act.you.confirm': 'Du hast Werte aus {detail} geprüft',
    'act.claude.confirm': `${ASSISTANT} hat von dir bestätigte Werte aus {detail} gespeichert`,
    'act.you.check': 'Du hast einen Prüfpunkt erledigt',
    'act.claude.check': `${ASSISTANT} hat deine Notiz zu einem Prüfpunkt gespeichert`,
    'act.you.replace': 'Du hast {detail} ersetzt',
    'act.you.decide': 'Du hast deine Wahl zur TOU festgehalten',
    'act.claude.decide': `${ASSISTANT} hat deine Wahl zur TOU festgehalten`,
    'act.you.year': 'Du hast das Steuerjahr {detail} geöffnet',
    'act.claude.year': `${ASSISTANT} hat das Steuerjahr {detail} für dich geöffnet`,
    'act.you.restored': 'Eine beschädigte Datei ({detail}) wurde aus ihrer Kopie wiederhergestellt',
    folderProblem: 'Dein Taxpresso-Ordner kann nicht verwendet werden',
    lost: `Taxpresso antwortet nicht mehr. Es stoppt, wenn ${ASSISTANT_APP.de} geschlossen wird. Bitte ${ASSISTANT}, das Dashboard wieder zu öffnen.`,
    p1Short: 'Du',
    p2Short: 'Partner',
    planExplain:
      'Die Säule 3a (3e pilier A) ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    planUpTo: 'bis zu {amount}',
    planGood: 'Gut zu wissen',
    planMind: 'Denk daran',
    planPro1:
      'Senkt deine Steuern {year}: Was du bis zum 31. Dezember einzahlst, wird von deinem steuerbaren Einkommen abgezogen, bis zur Grenze.',
    planPro2: 'Du kannst es als Ersparnis behalten oder anlegen.',
    planCon1: 'Es ist Geld für die Pensionierung: Vorher kannst du nicht frei darüber verfügen.',
    planCon2: 'Es wird besteuert, wenn du es beziehst.',
    planCon3:
      'Nur Einzahlungen im Jahr {year} zählen: Rechne ein paar Tage für die Überweisung ein.',
    planNew: 'Neu: Ab 2026 kannst du verpasste Jahre seit 2025 nachholen, unter Bedingungen.',
    planSources: 'Quellen',
    'assume.flat_deductions_only':
      'Kinderbetreuung und andere Kosten, die du noch nicht angegeben hast, sind nicht gezählt, und deine Krankenkassenprämien sind ein Durchschnitt, bis du deine angibst. Deine tatsächliche Ersparnis kann etwas anders sein.',
    'assume.home_commune_rate': 'Dein ganzes Einkommen gilt als in deiner Gemeinde verdient.',
    'assume.work_commune_split':
      'Dein in einer anderen Gemeinde verdienter Lohn teilt den Gemeindeanteil mit ihr, nach dem Bruttoeinkommen: Kein Dokument sagt, welches Einkommen den Anteil bemisst.',
    'assume.net_from_gross':
      'Wir nehmen an, dass etwa 88 % deines Bruttolohns nach Sozialversicherungen und Pensionskasse bleiben. Deine Lohnabrechnung zeigt die genaue Zahl.',
    'assume.commune_default': 'Gemeinde noch nicht angegeben: Stadt Genf angenommen.',
    'assume.no_income_for_some': 'Für eine Person ist kein Lohn angegeben: als null gezählt.',
    'assume.no_pension_fund_assumed':
      'Keine Pensionskasse angenommen, weil sie bei einem tiefen Lohn nicht obligatorisch ist: Der Höchstbetrag ist 20 % deines Einkommens aus Arbeit.',
    'assume.household_assumed':
      'Zivilstand und Kinder sind noch nicht angegeben: gerechnet als alleinstehende Person ohne Kinder.',
    'assume.part_year_no_tax':
      'Keine Ersparnis angezeigt: Hier wird nur ein Teil deines Jahres besteuert, und das rechnet Taxpresso für deinen Kanton noch nicht aus. Der Höchstbetrag gilt trotzdem für das ganze Jahr.',
    'assume.day_unknown_no_tax':
      'Noch keine Ersparnis angezeigt: Es fehlt der Tag deines Zuzugs oder Wegzugs. Nur dieser Teil des Jahres wird hier besteuert.',
    'assume.canton_unknown_no_tax':
      'Noch keine Ersparnis angezeigt: Jeder Kanton hat seine eigene Steuer. Sag zuerst, in welchem du wohnst.',
    'assume.canton_not_offered_no_tax':
      'Keine Ersparnis angezeigt: Taxpresso berechnet die Steuer deines Kantons noch nicht.',
    'assume.zh_commune_default': 'Gemeinde noch nicht angegeben: Stadt Zürich angenommen.',
    'assume.zh_preview':
      'Zürich: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainZh:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.be_commune_default': 'Gemeinde noch nicht angegeben: Stadt Bern angenommen.',
    'assume.be_preview':
      'Bern: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainBe:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.bl_commune_default': 'Gemeinde noch nicht angegeben: Liestal angenommen.',
    'assume.bl_preview':
      'Basel-Landschaft: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainBl:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.vd_commune_default': 'Gemeinde noch nicht angegeben: Lausanne angenommen.',
    'assume.vd_preview':
      'Waadt: Regeln, die ihre Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    'assume.bs_commune_default': 'Gemeinde noch nicht angegeben: Stadt Basel angenommen.',
    'assume.bs_preview':
      'Basel-Stadt: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainBs:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.zg_commune_default': 'Gemeinde noch nicht angegeben: Zug angenommen.',
    'assume.zg_preview':
      'Zug: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainZg:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.lu_commune_default': 'Gemeinde noch nicht angegeben: Stadt Luzern angenommen.',
    'assume.lu_preview':
      'Luzern: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainLu:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.sg_commune_default': 'Gemeinde noch nicht angegeben: Stadt St. Gallen angenommen.',
    'assume.sg_preview':
      'St. Gallen: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainSg:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.fr_commune_default': 'Gemeinde noch nicht angegeben: Stadt Freiburg angenommen.',
    'assume.fr_preview':
      'Freiburg: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainFr:
      'Die Säule 3a (3e pilier a) ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.ti_commune_default': 'Gemeinde noch nicht angegeben: Lugano angenommen.',
    'assume.ag_commune_default': 'Gemeinde noch nicht angegeben: Aarau angenommen.',
    'assume.ti_preview':
      'Tessin: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    'assume.ag_preview':
      'Aargau: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainTi:
      'Die Säule 3a (previdenza individuale vincolata, 3° pilastro A) ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    planExplainAg:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.ju_commune_default': 'Gemeinde noch nicht angegeben: Delsberg (Delémont) angenommen.',
    'assume.ju_preview':
      'Jura: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainJu:
      'Die Säule 3a (pilier 3a) ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.ne_commune_default': 'Gemeinde noch nicht angegeben: Stadt Neuenburg angenommen.',
    'assume.ne_preview':
      'Neuenburg: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainNe:
      'Die Säule 3a (3ème pilier A) ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.tg_commune_default': 'Gemeinde noch nicht angegeben: Frauenfeld angenommen.',
    'assume.tg_preview':
      'Thurgau: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainTg:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
    'assume.vs_commune_default': 'Gemeinde noch nicht angegeben: Sitten angenommen.',
    'assume.vs_preview':
      'Wallis: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    'assume.so_commune_default': 'Gemeinde noch nicht angegeben: Stadt Solothurn angenommen.',
    'assume.so_preview':
      'Solothurn: Regeln, die seine Dokumente nicht genau festlegen, gelten wie in deiner Schätzung.',
    planExplainSo:
      'Die Säule 3a ist ein Vorsorgekonto bei einer Bank oder Versicherung. Was du im Jahr einzahlst, senkt dein steuerbares Einkommen, bis zu einer jährlichen Grenze.',
  },
  it: {
    docTitle: 'Taxpresso · Le tue tasse, il tempo di un espresso.',
    none: 'Nessuna di queste',
    chooseCommune: 'Scegli il tuo Comune',
    chooseFiles: 'Scegli i file',
    uploading: 'Aggiungo {name}…',
    whatIsThis: 'Che cos’è?',
    statusNeedsOk: 'Da confermare',
    notSupportedTitle: 'Non ancora supportato',
    'act.claude.status': `${ASSISTANT} ha controllato a che punto sei`,
    'act.claude.dashboard': `${ASSISTANT} ha aperto questa dashboard`,
    'act.claude.questions': `${ASSISTANT} ha fatto la domanda successiva`,
    'act.claude.answer': `${ASSISTANT} ha salvato la tua risposta: {detail}`,
    'act.you.answer': 'Hai risposto: {detail}',
    'act.you.skip': 'Hai saltato una domanda',
    'act.you.document': 'Hai aggiunto {detail}',
    'act.claude.document': `${ASSISTANT} ha aggiunto {detail}`,
    'act.you.scan': 'Hai controllato la tua cartella',
    'act.claude.scan': `${ASSISTANT} ha controllato la tua cartella`,
    'act.you.kind': 'Hai indicato che un documento è: {detail}',
    'act.claude.extract': `${ASSISTANT} ha letto {detail}`,
    'act.you.confirm': 'Hai controllato i valori di {detail}',
    'act.claude.confirm': `${ASSISTANT} ha salvato i valori di {detail} che hai confermato`,
    'act.you.check': 'Hai risolto un punto da verificare',
    'act.claude.check': `${ASSISTANT} ha salvato la tua nota su un punto da verificare`,
    'act.you.replace': 'Hai sostituito {detail}',
    'act.you.decide': 'Hai registrato la tua scelta sulla TOU',
    'act.claude.decide': `${ASSISTANT} ha registrato la tua scelta sulla TOU`,
    'act.you.year': 'Hai aperto l’anno fiscale {detail}',
    'act.claude.year': `${ASSISTANT} ha aperto per te l’anno fiscale {detail}`,
    'act.you.restored': 'Un file danneggiato ({detail}) è stato ripristinato dalla sua copia',
    folderProblem: 'Non è possibile usare la tua cartella Taxpresso',
    lost: `Taxpresso non risponde più. Si ferma quando chiudi ${ASSISTANT_APP.it}. Chiedi a ${ASSISTANT} di riaprire la dashboard.`,
    p1Short: 'Tu',
    p2Short: 'Partner',
    planExplain:
      'Il pilastro 3a (3e pilier A) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    planUpTo: 'fino a {amount}',
    planGood: 'I vantaggi',
    planMind: 'Tieni presente',
    planPro1:
      'Riduce le tue imposte del {year}: quello che versi entro il 31 dicembre viene dedotto dal tuo reddito imponibile, fino al limite.',
    planPro2: 'Puoi tenerlo come risparmio o investirlo.',
    planCon1: 'Sono soldi per la pensione: prima non puoi usarli liberamente.',
    planCon2: 'Vengono tassati quando li prelevi.',
    planCon3: 'Contano solo i versamenti fatti nel {year}: calcola qualche giorno per il bonifico.',
    planNew:
      'Novità: dal 2026 puoi recuperare i versamenti mancati dal 2025 in poi, a certe condizioni.',
    planSources: 'Fonti',
    'assume.flat_deductions_only':
      'La custodia dei figli e le altre spese che non hai ancora indicato non vengono conteggiate, e i premi dell’assicurazione malattia sono una media finché non indichi i tuoi, quindi il tuo risparmio reale può essere un po’ diverso.',
    'assume.home_commune_rate': 'Tutto il tuo reddito è considerato guadagnato nel tuo Comune.',
    'assume.work_commune_split':
      'Il tuo salario guadagnato in un altro Comune divide con esso la parte comunale, secondo il reddito lordo: nessun documento dice quale reddito misura la parte.',
    'assume.net_from_gross':
      'Supponiamo che circa l’88 % del tuo salario lordo resti dopo le assicurazioni sociali e la cassa pensione. La tua busta paga mostra la cifra esatta.',
    'assume.commune_default': 'Comune non ancora indicato: consideriamo la Città di Ginevra.',
    'assume.no_income_for_some':
      'Nessun salario indicato per una delle due persone: contato come zero.',
    'assume.no_pension_fund_assumed':
      'Nessuna cassa pensione supposta, perché con un salario basso non è obbligatoria: il limite è il 20 % di quello che guadagni.',
    'assume.household_assumed':
      'Stato civile e figli non ancora indicati: calcolo per una persona sola, senza figli.',
    'assume.part_year_no_tax':
      'Nessun risparmio indicato: qui è tassata solo una parte del tuo anno, e Taxpresso non la calcola ancora per il tuo Cantone. Il limite resta quello dell’anno intero.',
    'assume.day_unknown_no_tax':
      'Ancora nessun risparmio indicato: manca il giorno in cui sei arrivato o parti. Solo quella parte dell’anno è tassata qui.',
    'assume.canton_unknown_no_tax':
      'Ancora nessun risparmio indicato: ogni Cantone ha la sua imposta. Indica prima il tuo.',
    'assume.canton_not_offered_no_tax':
      'Nessun risparmio indicato: Taxpresso non calcola ancora l’imposta del tuo Cantone.',
    'assume.zh_commune_default': 'Comune non ancora indicato: consideriamo la Città di Zurigo.',
    'assume.zh_preview':
      'Zurigo: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainZh:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.be_commune_default': 'Comune non ancora indicato: consideriamo la Città di Berna.',
    'assume.be_preview':
      'Berna: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainBe:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.bl_commune_default': 'Comune non ancora indicato: consideriamo Liestal.',
    'assume.bl_preview':
      'Basilea Campagna: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainBl:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.vd_commune_default': 'Comune non ancora indicato: consideriamo Losanna.',
    'assume.vd_preview':
      'Vaud: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    'assume.bs_commune_default': 'Comune non ancora indicato: consideriamo la Città di Basilea.',
    'assume.bs_preview':
      'Basilea Città: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainBs:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.zg_commune_default': 'Comune non ancora indicato: consideriamo Zugo.',
    'assume.zg_preview':
      'Zugo: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainZg:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.lu_commune_default': 'Comune non ancora indicato: consideriamo la Città di Lucerna.',
    'assume.lu_preview':
      'Lucerna: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainLu:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.sg_commune_default': 'Comune non ancora indicato: consideriamo la Città di San Gallo.',
    'assume.sg_preview':
      'San Gallo: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainSg:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.fr_commune_default': 'Comune non ancora indicato: consideriamo la Città di Friburgo.',
    'assume.fr_preview':
      'Friburgo: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainFr:
      'Il pilastro 3a (3e pilier a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.ti_commune_default': 'Comune non ancora indicato: consideriamo Lugano.',
    'assume.ag_commune_default': 'Comune non ancora indicato: consideriamo Aarau.',
    'assume.ti_preview':
      'Ticino: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    'assume.ag_preview':
      'Argovia: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainTi:
      'Il pilastro 3a (previdenza individuale vincolata, 3° pilastro A) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    planExplainAg:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.ju_commune_default': 'Comune non ancora indicato: consideriamo Delémont.',
    'assume.ju_preview':
      'Giura: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainJu:
      'Il pilastro 3a (pilier 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.ne_commune_default': 'Comune non ancora indicato: consideriamo la città di Neuchâtel.',
    'assume.ne_preview':
      'Neuchâtel: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainNe:
      'Il pilastro 3a (3ème pilier A) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.tg_commune_default': 'Comune non ancora indicato: consideriamo Frauenfeld.',
    'assume.tg_preview':
      'Turgovia: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainTg:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
    'assume.vs_commune_default': 'Comune non ancora indicato: consideriamo Sion.',
    'assume.vs_preview':
      'Vallese: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    'assume.so_commune_default': 'Comune non ancora indicato: consideriamo la città di Soletta.',
    'assume.so_preview':
      'Soletta: le regole che i suoi documenti non precisano vengono applicate come nella tua stima.',
    planExplainSo:
      'Il pilastro 3a (Säule 3a) è un conto di previdenza presso una banca o un’assicurazione. Quello che versi durante l’anno riduce il tuo reddito imponibile, fino a un limite annuo.',
  },
} as const;

export type Language = keyof typeof messages;

/** The dashboard's language for a locale of the app or the browser ("fr-CH"), when it speaks it. */
export function languageOf(locale: unknown): Language | undefined {
  const code = typeof locale === 'string' ? locale.slice(0, 2).toLowerCase() : '';
  return code in messages ? (code as Language) : undefined;
}
export type MessageKey = keyof (typeof messages)['en'];

export function t(
  lang: Language,
  key: MessageKey,
  vars: Record<string, string | number> = {},
): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}

export function isMessageKey(key: string): key is MessageKey {
  return key in messages.en;
}

/**
 * The key of a canton's own text when the table has one ("leadZh" for Zurich, "leadBe" for Bern),
 * else the key itself (Geneva's, the default): a new canton adds its texts, not code.
 */
export function cantonKey<K extends string>(
  table: Readonly<Record<string, unknown>>,
  key: K,
  canton: string | undefined,
): K {
  const own = canton ? `${key}${canton.slice(0, 1)}${canton.slice(1).toLowerCase()}` : undefined;
  return (own !== undefined && own in table ? own : key) as K;
}

/** The key of a canton's own text in the main table. */
export const ck = (key: MessageKey, canton: string | undefined): MessageKey =>
  cantonKey(messages.en, key, canton);
