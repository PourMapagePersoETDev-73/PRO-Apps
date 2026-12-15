import type { JobApplicationRecord, JobScoreBreakdown } from '../types/app';

export interface AnalyzedJobPayload {
  entreprise: string;
  adresse: string;
  descriptionRapide: string;
  distanceTemps: string;
  dateParution?: string;
  poste: string;
  descriptionPoste: string;
  tailleEntreprise: string;
  profilRequis: string;
  deplacements: string;
  autreInfo: string;
  refAnnonce: string;
  contrat: string;
  salaire: string;
  experienceRequise: string;
  contact: string;
  scoreSur10: number;
  compatibilitePct: number;
  breakdown: JobScoreBreakdown;
  matchingSkills: string[];
  matchedSituationIds: string[];
  gaps: string[];
  pitchConseille: string;
}

const KNOWN_DISTANCES_FROM_LA_BIOLLE: Array<{
  pattern: RegExp;
  label: string;
  distance: string;
  scoreBonus: number;
}> = [
  { pattern: /\bla biolle\b|\b73410\b/i, label: 'La Biolle (73)', distance: '1 km / 3 min', scoreBonus: 10 },
  { pattern: /\balbens\b|\bentrelacs\b/i, label: 'Entrelacs / Albens (73)', distance: '5 km / 7 min', scoreBonus: 10 },
  { pattern: /\bgr[eé]sy-sur-aix\b|\bgresy\b/i, label: 'Grésy-sur-Aix (73)', distance: '8 km / 10 min', scoreBonus: 9.5 },
  { pattern: /\baix-les-bains\b|\b73100\b/i, label: 'Aix-les-Bains (73)', distance: '12 km / 15 min', scoreBonus: 9.5 },
  { pattern: /\bm[eé]ry\b|\b73420\b|\bviviers-du-lac\b|\bvoglans\b|\bsavoie hexapole\b/i, label: 'Méry / Savoie Hexapole (73)', distance: '16 km / 18 min', scoreBonus: 9.5 },
  { pattern: /\brumilly\b|\b74150\b/i, label: 'Rumilly (74)', distance: '18 km / 20 min', scoreBonus: 9.5 },
  { pattern: /\bbourget-du-lac\b|\btechnolac\b|\b73370\b/i, label: 'Le Bourget-du-Lac (73)', distance: '20 km / 22 min', scoreBonus: 9 },
  { pattern: /\bla motte-servolex\b|\b73290\b/i, label: 'La Motte-Servolex (73)', distance: '22 km / 24 min', scoreBonus: 9 },
  { pattern: /\bchamb[eé]ry\b|\b73000\b|\bbarberaz\b|\bchalles-les-eaux\b|\bbassens\b/i, label: 'Chambéry / Agglo (73)', distance: '26 km / 28 min', scoreBonus: 8.5 },
  { pattern: /\bchavanod\b|\bseynod\b|\bcran-gevrier\b|\b74650\b|\b74600\b/i, label: 'Annecy Ouest / Chavanod (74)', distance: '27 km / 27 min', scoreBonus: 8.5 },
  { pattern: /\bannecy\b|\bepagny\b|\bmeythet\b|\bmetz-tessy\b|\bpr[eé]vessin\b|\bargonay\b|\b74000\b|\b74330\b|\b74370\b/i, label: 'Annecy / Bassin Annécien (74)', distance: '33 km / 32 min', scoreBonus: 8 },
  { pattern: /\bfrangy\b|\bseyssel\b|\bbelley\b/i, label: 'Val des Usses / Bugey', distance: '28 km / 30 min', scoreBonus: 8 },
  { pattern: /\bmontm[eé]lian\b|\b73800\b|\bsainte-h[eé]l[eè]ne\b|\bpontcharra\b/i, label: 'Combe de Savoie / Montmélian (73)', distance: '42 km / 38 min', scoreBonus: 7.5 },
  { pattern: /\balbertville\b|\b73200\b|\bugine\b/i, label: 'Albertville / Ugine (73)', distance: '52 km / 45 min', scoreBonus: 7 },
  { pattern: /\bbonneville\b|\bla roche-sur-foron\b|\bcluses\b|\bsallanches\b|\bth[oô]nes\b/i, label: 'Vallée de l’Arve / Faucigny (74)', distance: '65 km / 55 min', scoreBonus: 6 },
  { pattern: /\bgrenoble\b|\bmeylan\b|\bvoiron\b|\b38\d{3}\b/i, label: 'Agglo Grenobloise / Voiron (38)', distance: '72 km / 58 min', scoreBonus: 5.5 },
  { pattern: /\blyon\b|\bsaint-priest\b|\b69\d{3}\b/i, label: 'Région Lyonnaise (69)', distance: '105 km / 1h15', scoreBonus: 4.5 },
  { pattern: /\bgen[eè]ve\b|\blausanne\b|\bnyon\b|\bsuisse\b/i, label: 'Arc Lémanique / Suisse', distance: '70 km / 1h00', scoreBonus: 6 },
];

function extractSalaryFromText(text: string): string {
  // Pattern 1: "De 45 000 € à 50 000 € par an" / "Entre 45000€ et 55000€"
  const annualRange = text.match(
    /(?:de|entre)?\s*(\d{2})[\s\u00a0.]?(\d{3})\s*€?\s*(?:à|et|-|–)\s*(\d{2})[\s\u00a0.]?(\d{3})\s*€(?:\s*(?:brut)?\s*(?:par an|\/\s*an|annuel))?/i
  );
  if (annualRange) {
    return `${annualRange[1]} - ${annualRange[3]} k€/an`;
  }

  // Pattern 2: "45 - 55 k€" / "45k€ à 50k€"
  const kRange = text.match(
    /(\d{2}(?:[.,]\d)?)\s*(?:k€|ke)?\s*(?:à|-|–|\/)\s*(\d{2}(?:[.,]\d)?)\s*k€/i
  );
  if (kRange) {
    return `${kRange[1]} - ${kRange[2]} k€/an`;
  }

  // Pattern 3: single annual salary "50 000 € par an" or "50 k€"
  const singleAnnual = text.match(/(\d{2})[\s\u00a0.]?(\d{3})\s*€(?:\s*brut)?(?:\s*par an|\/\s*an|annuel)?/i);
  if (singleAnnual) {
    return `${singleAnnual[1]} k€/an`;
  }
  const singleK = text.match(/(\d{2}(?:[.,]\d)?)\s*k€(?:\s*\/\s*an)?/i);
  if (singleK) {
    return `${singleK[1]} k€/an`;
  }

  // Pattern 4: monthly salary "3 500 € à 4 200 € par mois"
  const monthlyRange = text.match(
    /(\d[\s\u00a0.]?\d{3})\s*€?\s*(?:à|-|–)\s*(\d[\s\u00a0.]?\d{3})\s*€\s*(?:brut|net)?\s*(?:par mois|\/\s*mois|mensuel)/i
  );
  if (monthlyRange) {
    return `${monthlyRange[1].replace(/\s+/g, ' ')} - ${monthlyRange[2].replace(/\s+/g, ' ')} €/mois`;
  }

  const singleMonthly = text.match(/(\d[\s\u00a0.]?\d{3})\s*€\s*(?:brut|net)?\s*(?:par mois|\/\s*mois|mensuel)/i);
  if (singleMonthly) {
    return `${singleMonthly[1].replace(/\s+/g, ' ')} €/mois`;
  }

  return '';
}

function extractContractFromText(text: string): string {
  const parts: string[] = [];
  if (/\bCDI\b/i.test(text)) parts.push('CDI');
  else if (/\bCDD\b/i.test(text)) parts.push('CDD');
  else if (/\bint[eé]rim\b/i.test(text)) parts.push('Intérim');

  if (/\btemps plein\b/i.test(text)) parts.push('Temps plein');
  if (/\bcadre\b/i.test(text) && !parts.includes('Cadre')) parts.push('Cadre');
  return parts.length > 0 ? parts.join(' - ') : 'CDI';
}

function extractLocation(text: string): {
  adresse: string;
  distanceTemps: string;
  proximiteScore: number;
} {
  for (const loc of KNOWN_DISTANCES_FROM_LA_BIOLLE) {
    if (loc.pattern.test(text)) {
      return {
        adresse: loc.label,
        distanceTemps: loc.distance,
        proximiteScore: loc.scoreBonus,
      };
    }
  }
  const deptMatch = text.match(/([A-ZÀ-ÖØ-Ý][A-Za-zÀ-ÖØ-öø-ÿ'-]+(?:\s+[A-ZÀ-ÖØ-Ýa-zà-öø-ÿ'-]+){0,2})\s*\((73|74|38|01|69)\)/);
  if (deptMatch) {
    return {
      adresse: `${deptMatch[1].trim()} (${deptMatch[2]})`,
      distanceTemps: deptMatch[2] === '73' || deptMatch[2] === '74' ? '~25-40 km' : 'À vérifier',
      proximiteScore: deptMatch[2] === '73' || deptMatch[2] === '74' ? 8 : 6,
    };
  }
  return {
    adresse: 'Savoie / Haute-Savoie (à préciser)',
    distanceTemps: 'À estimer depuis La Biolle',
    proximiteScore: 6.5,
  };
}

function extractHeaderFields(rawText: string, rawUrl: string): {
  poste: string;
  entreprise: string;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1 && !/^(retour|partager|enregistrer|postuler|signaler|indeed|hellowork|linkedin)/i.test(l));

  let poste = '';
  let entreprise = '';

  const explicitPoste = rawText.match(/(?:poste|intitul[eé]|titre)\s*:\s*(.+)/i);
  if (explicitPoste?.[1]) poste = explicitPoste[1].trim();

  const explicitEnt = rawText.match(/(?:entreprise|soci[eé]t[eé]|cabinet|employeur)\s*:\s*(.+)/i);
  if (explicitEnt?.[1]) entreprise = explicitEnt[1].trim();

  if (!poste && lines.length > 0) {
    poste = lines[0].slice(0, 90);
  }
  if (!entreprise && lines.length > 1) {
    // Look at lines 1..3 for a short company name (not a salary/contract/location)
    for (let i = 1; i < Math.min(lines.length, 5); i++) {
      const candidate = lines[i];
      if (
        candidate.length >= 2 &&
        candidate.length <= 55 &&
        !/\d+\s*€|k€|CDI|CDD|temps plein|\(\d{2}\)/i.test(candidate)
      ) {
        entreprise = candidate;
        break;
      }
    }
  }

  if (!entreprise && rawUrl) {
    try {
      const host = new URL(rawUrl).hostname.replace(/^www\./, '');
      entreprise = `Offre (${host})`;
    } catch {
      entreprise = 'Entreprise à préciser';
    }
  }

  return {
    poste: poste || 'Poste à préciser',
    entreprise: entreprise || 'Entreprise à préciser',
  };
}

export function analyzeJobAdTextLocally(rawText: string, rawUrl = ''): AnalyzedJobPayload {
  const cleanText = rawText.trim();
  const lower = cleanText.toLowerCase();
  const { poste, entreprise } = extractHeaderFields(cleanText, rawUrl);
  const location = extractLocation(cleanText);
  const salaire = extractSalaryFromText(cleanText);
  const contrat = extractContractFromText(cleanText);

  const refMatch =
    rawText.match(/(?:r[eé]f(?:[eé]rence)?)\s*[:#]?\s*([A-Z0-9-]{4,20})/i) ||
    rawUrl.match(/[?&](?:jk|id|offer)=([a-zA-Z0-9_-]{4,24})/);
  const expMatch = rawText.match(/(\d+\s*(?:à|-)\s*\d+\s*ans|\d+\s*ans?\s*(?:minimum|d'exp[eé]rience))/i);
  const deplMatch = rawText.match(/(d[eé]placements?[^\n.]{0,60})/i);

  // Evaluate 5 CV/VAE axes objectively
  let methodesIndus = 6;
  if (/(industrialisation|m[eé]thodes|gamme|nomenclature|am[eé]lioration continue|lean|5s|kaizen|lean|prototypage|projet industriel|process)/i.test(lower)) {
    methodesIndus += 2.5;
  }
  if (/(plasturgie|injection|m[eé]canique|usinage|t[oô]lerie|assemblage|machine sp[eé]ciale|bureau d'[eé]tudes)/i.test(lower)) {
    methodesIndus += 1;
  }

  let caoErpStd = 6;
  if (/(solidworks|cao|catia|creo|inventor|autocad|pdm|plm|conception|plan 3d|mise en plan)/i.test(lower)) {
    caoErpStd += 2.5;
  }
  if (/(erp|cegid|sap|sage|access|base de donn[eé]es|standardisation|codification|nomenclature)/i.test(lower)) {
    caoErpStd += 1;
  }

  let managementTerrain = 6;
  if (/(responsable|chef de projet|management|piloter|[eé]quipe|atelier|transverse|multisite|coordination|client)/i.test(lower)) {
    managementTerrain += 2.5;
  }
  if (/(8d|ishikawa|qualit[eé]|iso\s*9001|sav|chantier|terrain)/i.test(lower)) {
    managementTerrain += 0.5;
  }

  let supplyChainAchats = 5.5;
  if (/(supply chain|achats|fournisseur|approvisionnement|sous-traitan|logistique|stock|pareto|abc)/i.test(lower)) {
    supplyChainAchats += 3;
  }
  if (/(co[uû]t|devis|chiffrage|rentabilit[eé]|budget|n[eé]gociation)/i.test(lower)) {
    supplyChainAchats += 1;
  }

  let proximiteProfil = location.proximiteScore;
  const gaps: string[] = [];
  if (/(\bpcb\b|firmware|carte [eé]lectronique|vhdl|fpga|embedded|c\+\+)/i.test(lower)) {
    methodesIndus = Math.max(3, methodesIndus - 2.5);
    proximiteProfil = Math.max(3, proximiteProfil - 2.5);
    gaps.push('Forte dominante électronique / embarqué (hors cœur mécanique & industrialisation)');
  }
  if (/(\bbtp\b|gros [oœ]uvre|ma[cç]onnerie|v[eé]randa|b[aâ]timent)/i.test(lower)) {
    proximiteProfil = Math.max(3.5, proximiteProfil - 2);
    gaps.push('Secteur BTP / bâtiment différent de votre cœur industrie mécanique / plasturgie');
  }
  if (/(anglais|english|international|b2|c1)/i.test(lower)) {
    proximiteProfil = Math.min(10, proximiteProfil + 0.5);
  }

  const clamp10 = (v: number) => Math.round(Math.max(1, Math.min(10, v)) * 2) / 2;
  const breakdown: JobScoreBreakdown = {
    methodesIndus: clamp10(methodesIndus),
    caoErpStd: clamp10(caoErpStd),
    managementTerrain: clamp10(managementTerrain),
    supplyChainAchats: clamp10(supplyChainAchats),
    proximiteProfil: clamp10(proximiteProfil),
  };

  const rawScore =
    breakdown.methodesIndus * 0.28 +
    breakdown.caoErpStd * 0.2 +
    breakdown.managementTerrain * 0.22 +
    breakdown.supplyChainAchats * 0.12 +
    breakdown.proximiteProfil * 0.18;
  const scoreSur10 = clamp10(rawScore);
  const compatibilitePct = Math.round(scoreSur10 * 10);

  // Extract concrete keywords detected in THIS specific ad and pair each with CV/VAE proofs
  const skillMatchers: Array<{ regex: RegExp; proof: string }> = [
    {
      regex: /\b(assemblage|finitions?|montage|atelier|production)\b/gi,
      proof: 'Pilotage atelier 11 pers. & optimisation montage/goulottes (-45 % coût)',
    },
    {
      regex: /\b(industrialisation|m[eé]thodes|gammes?|temps|lean|am[eé]lioration continue|5s|kaizen)\b/gi,
      proof: '17 ans Méthodes/Industrialisation (reçu buse 2P : temps ÷3, coût ÷2)',
    },
    {
      regex: /\b(solidworks|cao|catia|creo|pdm|plm|conception|3d|t[oô]lerie|chaudronnerie|m[eé]canique)\b/gi,
      proof: 'Référent SolidWorks/PDM 17 ans & conception mécanique/tôlerie (FEA Von Mises)',
    },
    {
      regex: /\b(chiffrage|data|erp|cegid|sap|access|nomenclature|codification|standardisation)\b/gi,
      proof: 'Flux numérique continu SolidWorks → Access (52 tables) → ERP Cegid PMI',
    },
    {
      regex: /\b(supply chain|achats|fournisseurs?|approvisionnement|sous-traitance|logistique|stock)\b/gi,
      proof: 'Gestion Achats & Supply Chain (2,4 M€/an, contrat acier 2,1 M€, 0 rupture)',
    },
    {
      regex: /\b(management|responsable|chef de projet|piloter|multisite|transverse|[eé]quipes?)\b/gi,
      proof: 'Management transverse 7 à 11 pers. FR/IT/CN & ouverture atelier Italie 2025',
    },
    {
      regex: /\b(qualit[eé]|8d|ishikawa|iso\s*9001|sav|contr[oô]le|m[eé]trologie|essais?)\b/gi,
      proof: 'Résolution crise 8D/Ishikawa Pologne, audit ISO 9001 & DoE 135 essais (0 défaut)',
    },
    {
      regex: /\b(plasturgie|injection|thermoformage|moules?|outillage)\b/gi,
      proof: 'Expertise cœur systèmes chauds injection plastique (HotRunner Europe Méry)',
    },
    {
      regex: /\b(anglais|english|international|clients?)\b/gi,
      proof: 'Anglais courant B2+/C1 quotidien avec filiales & fournisseurs internationaux',
    },
  ];

  const matchingSkills: string[] = [];
  for (const matcher of skillMatchers) {
    const matches = Array.from(
      new Set(
        (cleanText.match(matcher.regex) || []).map((m) => m.trim().toLowerCase())
      )
    );
    if (matches.length > 0) {
      const sample = matches.slice(0, 3).map((m) => `« ${m} »`).join(', ');
      matchingSkills.push(`Annonce (${sample}) → CV : ${matcher.proof}`);
    }
  }
  if (location.proximiteScore >= 8) {
    matchingSkills.push(
      `Zone (${location.adresse}) → Trajet court depuis La Biolle : ${location.distanceTemps}`
    );
  }
  if (matchingSkills.length === 0) {
    matchingSkills.push(
      `Intitulé « ${poste} » → Profil cadre F12 Métallurgie polyvalent (BE, Indus, Qualité)`
    );
  }

  // Extract publication date if mentioned ("Publiée le 04/12/2026" or "il y a 3 jours")
  let dateParution = '';
  const frPubMatch = rawText.match(
    /(?:publi[eé]e?|parue?|mise en ligne|post[eé]e?)\s*(?:le)?\s*(\d{2})\/(\d{2})\/(\d{4})/i
  );
  if (frPubMatch) {
    dateParution = `${frPubMatch[3]}-${frPubMatch[2]}-${frPubMatch[1]}`;
  } else {
    const daysAgoMatch = rawText.match(/il y a\s*(\d{1,2})\s*jours?/i);
    if (daysAgoMatch) {
      const d = new Date();
      d.setDate(d.getDate() - Number(daysAgoMatch[1]));
      dateParution = d.toISOString().slice(0, 10);
    } else if (/(aujourd'hui|post[eé]e?\s*à l'instant)/i.test(rawText)) {
      dateParution = new Date().toISOString().slice(0, 10);
    }
  }

  const matchedSituationIds: string[] = [];
  if (/(projet|planning|wbs|international|gamme|salon)/i.test(lower)) matchedSituationIds.push('sit-1');
  if (/(achats|fournisseur|supply|stock|logistique)/i.test(lower)) matchedSituationIds.push('sit-2');
  if (/(qualit[eé]|8d|sav|r[eé]clamation|probl[eè]me|client)/i.test(lower)) matchedSituationIds.push('sit-3');
  if (/(management|atelier|multisite|iso|kpi|responsable|assemblage|finitions?)/i.test(lower)) matchedSituationIds.push('sit-4');
  if (/(industrialisation|co[uû]t|usinage|gamme|valeur|m[eé]thodes)/i.test(lower)) matchedSituationIds.push('sit-5');
  if (/(chiffrage|essai|therm|m[eé]trologie|banc|doE)/i.test(lower)) matchedSituationIds.push('sit-6');
  if (/(erp|solidworks|access|codification|nomenclature|donn[eé]es|data)/i.test(lower)) matchedSituationIds.push('sit-7');
  if (/(t[oô]lerie|goulotte|fea|r[eé]duction|masse)/i.test(lower)) matchedSituationIds.push('sit-8');
  if (matchedSituationIds.length === 0) matchedSituationIds.push('sit-1', 'sit-4', 'sit-5');

  if (gaps.length === 0) {
    gaps.push('Vérifier les outils métier spécifiques à l’entreprise lors de l’entretien.');
  }

  const firstSentences = cleanText
    .replace(/\s+/g, ' ')
    .slice(0, 220)
    .trim();

  return {
    entreprise,
    adresse: location.adresse,
    descriptionRapide: `${poste} chez ${entreprise} (${location.adresse}).`,
    distanceTemps: location.distanceTemps,
    dateParution,
    poste,
    descriptionPoste: firstSentences,
    tailleEntreprise: '',
    profilRequis: expMatch ? `Expérience : ${expMatch[1]}` : 'Profil technique / ingénierie industrielle',
    deplacements: deplMatch ? deplMatch[1].trim() : 'À préciser',
    autreInfo: 'Analyse locale CV/VAE effectuée depuis le texte de l’annonce.',
    refAnnonce: refMatch?.[1] ?? '',
    contrat,
    salaire,
    experienceRequise: expMatch?.[1] ?? '',
    contact: '',
    scoreSur10,
    compatibilitePct,
    breakdown,
    matchingSkills: matchingSkills.slice(0, 5),
    matchedSituationIds: matchedSituationIds.slice(0, 4),
    gaps,
    pitchConseille: `Mettre en avant votre expérience ciblée (${matchingSkills[0] ? matchingSkills[0].split('→ CV : ')[1] || matchingSkills[0] : '17 ans BE/Industrialisation'}) et votre proximité directe (${location.distanceTemps} depuis La Biolle).`,
  };
}

export function reanalyzeJobFromStoredFields(job: JobApplicationRecord): {
  scoreSur10: number;
  compatibilitePct: number;
  breakdown: JobScoreBreakdown;
  matchingSkills: string[];
  matchedSituationIds: string[];
  gaps: string[];
  pitchConseille: string;
} {
  const compositeText = [
    job.poste,
    job.entreprise,
    job.adresse,
    job.salaire,
    job.contrat,
    job.descriptionRapide,
    job.descriptionPoste,
    job.profilRequis,
    job.notes,
  ]
    .filter(Boolean)
    .join('\n');
  const analyzed = analyzeJobAdTextLocally(compositeText, job.lienAnnonce);
  return {
    scoreSur10: analyzed.scoreSur10,
    compatibilitePct: analyzed.compatibilitePct,
    breakdown: analyzed.breakdown,
    matchingSkills: analyzed.matchingSkills,
    matchedSituationIds: analyzed.matchedSituationIds,
    gaps: analyzed.gaps,
    pitchConseille: analyzed.pitchConseille,
  };
}
