import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafePublicHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function stripHtmlToText(html: string): string {
  const extras: string[] = [];

  // Extract page title and meta descriptions
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch?.[1]) {
    extras.push(`Titre page : ${titleMatch[1].replace(/\s+/g, ' ').trim()}`);
  }
  const metaDescRegex =
    /<meta[^>]+(?:name|property)=["'](?:description|og:title|og:description)["'][^>]+content=["']([^"']+)["'][^>]*>/gi;
  let mMeta: RegExpExecArray | null;
  while ((mMeta = metaDescRegex.exec(html)) !== null) {
    if (mMeta[1]?.trim()) extras.push(mMeta[1].trim());
  }

  // Extract JSON-LD JobPosting blocks before stripping script tags
  const ldJsonRegex =
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let mLd: RegExpExecArray | null;
  while ((mLd = ldJsonRegex.exec(html)) !== null) {
    const rawJson = mLd[1]?.trim();
    if (
      rawJson &&
      /JobPosting|hiringOrganization|jobLocation|baseSalary|employmentType/i.test(rawJson)
    ) {
      extras.push(`Données structurées JSON-LD :\n${rawJson.slice(0, 6000)}`);
    }
  }

  const bodyText = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return [...extras, bodyText].filter(Boolean).join('\n\n').trim();
}

function looksLikeBlockedOrEmptyPage(text: string): boolean {
  if (text.length < 180) return true;
  const lower = text.toLowerCase();
  const hasAntiBot =
    /(enable javascript|cloudflare|just a moment|access denied|captcha|robot|identifiez-vous|connectez-vous pour voir|sign in to view)/i.test(
      lower
    );
  return hasAntiBot && text.length < 900;
}

const ALBERTO_CV_CONTEXT = `
PROFIL CANDIDAT : Alberto OTTAVIANI
Localisation : La Biolle (73410), Savoie — France (axe Aix-les-Bains / Chambéry / Rumilly / Annecy / Savoie-Haute-Savoie).
Poste actuel / cible : Responsable Produit et Industrialisation · Ingénieur Méthodes Industrialisation · Responsable Standardisation · Chef de Projets Industriels / Supply Chain.
Statut : Cadre F12 CCN Métallurgie · Disponible immédiatement · VAE Ingénieur Génie Industriel UTT RNCP 37743 (recevabilité validée, en cours 2026).
Formation : DUT SGM (Science et Génie des Matériaux), CAP Mécanicien avion (Rectimo Aviation / Armée de l'Air), DEUG Psychologie.
Expérience : 17 ans en Bureau d'Études, Industrialisation, Standardisation et Management opérationnel (HotRunner Europe Méry 73 : 2008–mars 2026) + 9 ans maintenance aéronautique & responsable banc essai moteur (Rectimo Aviation : 1999–2008).
Langues : Anglais courant B2+ (C1 écrit, usage quotidien international Pologne/Chine/Corée/USA), Espagnol intermédiaire, Italien notions.
Outils : SolidWorks 17 ans (référent CAO/PDM, simulation thermique/statique/flambage, équations, feature palette, configurateurs), Microsoft Access (52 tables, 7 555 entrées), ERP Cegid PMI, VBA Userform, MyCadTools, Trello.
8 Situations VAE UTT prouvées (IDs à référencer dans matchedSituationIds) :
- sit-1 : Nouvelle gamme & Salon K2025 (WBS, rétroplanning, gestion projet 4 pays Chine/Corée/France/Italie, coût cible <1800€, simulation Modulflow).
- sit-2 : Crise Supply Chain fournisseur unique 40% (matrice probabilité×impact, ABC/Pareto, contrat acier 2,1 M€/3 ans, périmètre achats/logistique 2,4 M€, 0 rupture).
- sit-3 : SAV Pologne crise buse 1000 bar ABS/PC (8D, Ishikawa, RDM flexion/frettage 304L vs 1.2312, stock tampon 12 000 pcs, 0 arrêt ligne).
- sit-4 : Pôle industriel multisite FR/IT/PT/CN (management transverse 7 personnes, ouverture atelier Italie 2025, intérim BE 6 mois, ISO 9001 via A3 & SWOT, KPI OTD).
- sit-5 : Reçu de buse en 2 parties (Analyse de la valeur, Pareto 1158 pcs, transfert SKT -> embarreur NTJ, coût ÷2 de 102€ à 51€, temps ÷3 de 150 à 50 min, +18 360€/an, 0 défaut en 3 ans).
- sit-6 : Colliers chauffants (Plan d'expériences DoE 135 essais, métrologie banc, thermocouple centré, +11 343€/an, 0 défaut depuis 2021).
- sit-7 : Flux numérique continu SolidWorks -> Access (52 tables) -> ERP Cegid PMI (0 ressaisie, codification, gammes types, OF automatiques).
- sit-8 : Goulottes chemins de câbles (Atelier 11 pers., FEA SolidWorks, -45% coût 616€->338,50€, +24 750€/an, -23% masse).
POINTS D'ATTENTION / ÉCARTS FRÉQUENTS :
- Pas d'expertise électronique pure PCB(A) / firmware embarqué.
- Pas d'expérience BTP/gros œuvre (hors équipements industriels) ni achats purement tertiaires sans technique.
- Trajet idéal <= 45 min autour de La Biolle (73410) : Aix-les-Bains ~11-15 km, Rumilly ~15-20 km, Chambéry ~25 km, Annecy ~35 km, Chavanod ~26 km.
`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/jobs/analyze', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Clé GEMINI_API_KEY absente ou non configurée côté serveur. Vérifiez Settings > Secrets ou utilisez la saisie manuelle.",
      });
      return;
    }

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';

    if (!rawUrl && !rawText) {
      res.status(400).json({
        error: "Veuillez fournir un lien internet d'annonce ou coller le texte de l'offre.",
      });
      return;
    }

    let fetchedPageText = '';
    let urlWarning = '';

    // Only fetch the URL remotely when the user has NOT already pasted ad text
    if (rawUrl && rawText.length < 20) {
      const safeUrl = isSafePublicHttpUrl(rawUrl);
      if (!safeUrl) {
        res.status(400).json({
          error: "L'URL fournie est invalide ou non autorisée (http/https public uniquement).",
        });
        return;
      }
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8500);
        const pageRes = await fetch(safeUrl.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
          },
        });
        clearTimeout(timer);
        if (pageRes.ok) {
          const html = await pageRes.text();
          fetchedPageText = stripHtmlToText(html).slice(0, 16000);
          if (looksLikeBlockedOrEmptyPage(fetchedPageText)) {
            fetchedPageText = '';
            urlWarning =
              'Page inaccessible automatiquement (protection anti-robot ou connexion requise). Copiez-collez le texte de l’annonce ci-dessous pour que l’IA l’analyse.';
          }
        } else {
          urlWarning = `Page inaccessible automatiquement (HTTP ${pageRes.status}). Copiez-collez le texte de l’annonce ci-dessous pour que l’IA l’analyse.`;
        }
      } catch {
        urlWarning =
          'Page inaccessible automatiquement (site protégé ou délai dépassé). Copiez-collez le texte de l’annonce ci-dessous pour que l’IA l’analyse.';
      }
    }

    if (!rawText && fetchedPageText.length < 180) {
      res.status(422).json({
        needsManualText: true,
        error:
          urlWarning ||
          "Page inaccessible automatiquement (site protégé). Copiez-collez le texte de l'annonce pour lancer l'analyse.",
      });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const promptContents = `Date du jour : ${todayStr}
${ALBERTO_CV_CONTEXT}

URL fournie : ${rawUrl || 'Aucune'}
Texte extrait depuis l'URL :
${fetchedPageText || '(aucun)'}

Texte collé par l'utilisateur :
${rawText || '(aucun)'}

Analyse cette offre d'emploi par rapport au profil d'Alberto OTTAVIANI, remplis toutes les colonnes du tableau de suivi Excel et évalue objectivement la compatibilité sur 10 (par pas de 0.5) et en %.
Règles strictes d'extraction :
- Extrais IMPÉRATIVEMENT le salaire exact s'il figure dans le texte (ex. "De 45 000 € à 50 000 € par an" -> "45 - 50 k€/an", ou la valeur exacte écrite). Laisse "" uniquement si aucun montant n'est mentionné.
- Extrais la date de parution de l'annonce au format YYYY-MM-DD si présente (datePosted JSON-LD, "Publiée le ...", ou calculée depuis "il y a X jours" par rapport à ${todayStr}). Laisse "" si absente.
- Extrais la ville/code postal exact (ex. "Rumilly (74)") et recalcule distanceTemps depuis La Biolle (73410).
- Dans matchingSkills, cite OBLIGATOIREMENT les termes/exigences précis lus dans CETTE annonce reliés aux preuves exactes du CV/VAE d'Alberto (ex: "Annonce : [compétence] → Atout CV : [preuve chiffrée]").`;

    const requestConfig = {
      systemInstruction:
        "Tu es un expert en recrutement industriel et accompagnement carrière en Savoie/Haute-Savoie. Analyse l'offre avec rigueur factuelle face au CV d'Alberto Ottaviani. Sois exigeant sur l'adéquation technique (mécanique/indus/méthodes/supply chain vs électronique pure/hors-sujet) et géographique depuis La Biolle (73410). Extrais fidèlement chaque information présente dans le texte (salaire, date de parution, ville, contrat, entreprise, intitulé) sans inventer de salaire absent. Réponds uniquement selon le schéma JSON demandé.",
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          entreprise: { type: Type.STRING },
          adresse: { type: Type.STRING },
          descriptionRapide: { type: Type.STRING },
          distanceTemps: {
            type: Type.STRING,
            description: 'Estimation depuis La Biolle 73410, ex: "19 km / 22 min"',
          },
          dateParution: {
            type: Type.STRING,
            description: 'Date de publication YYYY-MM-DD si présente dans l annonce ou JSON-LD, sinon ""',
          },
          poste: { type: Type.STRING },
          descriptionPoste: { type: Type.STRING },
          tailleEntreprise: { type: Type.STRING },
          profilRequis: { type: Type.STRING },
          deplacements: { type: Type.STRING },
          autreInfo: { type: Type.STRING },
          refAnnonce: { type: Type.STRING },
          contrat: { type: Type.STRING },
          salaire: {
            type: Type.STRING,
            description:
              'Salaire exact extrait du texte (ex: "45 - 50 k€/an"). Vide "" uniquement si absent.',
          },
          experienceRequise: { type: Type.STRING },
          contact: { type: Type.STRING },
          scoreSur10: {
            type: Type.NUMBER,
            description: 'Note de compatibilité entre 0 et 10 (pas de 0.5, ex: 8.5)',
          },
          compatibilitePct: {
            type: Type.INTEGER,
            description: 'Pourcentage entier 0..100 cohérent avec scoreSur10',
          },
          breakdown: {
            type: Type.OBJECT,
            properties: {
              methodesIndus: { type: Type.NUMBER },
              caoErpStd: { type: Type.NUMBER },
              managementTerrain: { type: Type.NUMBER },
              supplyChainAchats: { type: Type.NUMBER },
              proximiteProfil: { type: Type.NUMBER },
            },
            required: [
              'methodesIndus',
              'caoErpStd',
              'managementTerrain',
              'supplyChainAchats',
              'proximiteProfil',
            ],
          },
          matchingSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Liste de 3 à 5 correspondances précises : mot-clé/exigence de cette annonce -> preuve CV/VAE Alberto',
          },
          matchedSituationIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'IDs parmi sit-1 à sit-8 les plus pertinents pour l entretien',
          },
          gaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          pitchConseille: { type: Type.STRING },
        },
        required: [
          'entreprise',
          'adresse',
          'descriptionRapide',
          'distanceTemps',
          'poste',
          'descriptionPoste',
          'contrat',
          'salaire',
          'scoreSur10',
          'compatibilitePct',
          'breakdown',
          'matchingSkills',
          'matchedSituationIds',
          'gaps',
          'pitchConseille',
        ],
      },
    };

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const modelsToTry = [
      'gemini-4-hydrogen',
      'gemini-4-hydrogen',
      'gemini-3.5-flash-lite',
    ];

    let lastErr: unknown = null;
    for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
      const model = modelsToTry[attempt];
      try {
        if (attempt > 0) {
          await sleep(700 * attempt);
        }
        const response = await ai.models.generateContent({
          model,
          contents: promptContents,
          config: requestConfig,
        });

        const jsonText = (response.text ?? '').trim();
        if (!jsonText) {
          lastErr = new Error('Réponse vide du modèle Gemini.');
          continue;
        }
        const parsed = JSON.parse(jsonText);
        res.json({
          ok: true,
          urlWarning: urlWarning || undefined,
          analysis: parsed,
        });
        return;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          /503|UNAVAILABLE|429|RESOURCE_EXHAUSTED|overloaded|high demand|timeout/i.test(msg);
        if (!isTransient && attempt === 0) {
          break;
        }
      }
    }

    const finalMsg =
      lastErr instanceof Error ? lastErr.message : 'Erreur inconnue Gemini';
    res.status(502).json({
      error: `Le service d'analyse IA est temporairement saturé (503). Réessayez dans quelques secondes ou modifiez les champs directement. Détail : ${finalMsg}`,
    });
  });

  app.get('/api/calendar/sync-garden', async (_req, res) => {
    const targetBase = 'https://pourmapagepersoetdev-73.github.io/mon-jardin/';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const htmlRes = await fetch(targetBase, { signal: controller.signal });
      clearTimeout(timer);

      if (!htmlRes.ok) {
        res.status(502).json({
          ok: false,
          message: `Mon Jardin a répondu HTTP ${htmlRes.status}. Utilisez l'import .json/.ics ou les tâches saisonnières locales.`,
        });
        return;
      }

      const html = await htmlRes.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

      const discoveredEvents: Array<{
        title: string;
        date?: string;
        description?: string;
      }> = [];

      // 1. Parse live plant/pruning schedule from Mon Jardin SPA bundle
      const scriptMatch = html.match(/src="([^"]*\/assets\/index-[^"]+\.js)"/i);
      if (scriptMatch) {
        try {
          const assetUrl = new URL(scriptMatch[1], 'https://pourmapagepersoetdev-73.github.io').toString();
          const jsRes = await fetch(assetUrl);
          if (jsRes.ok) {
            const jsCode = await jsRes.text();
            const now = new Date();
            const curYear = now.getFullYear();
            const todayIso = now.toISOString().slice(0, 10);

            // Extract main annual plant entries (stop before catalog `ke=[{id:\`cat-`)
            const catSplit = jsCode.indexOf('id:`cat-');
            const coreSlice = catSplit > 0 ? jsCode.slice(Math.max(0, jsCode.indexOf('id:`figuier`') - 1200), catSplit) : jsCode;

            const plantRegex = /name:`([^`]+)`,category:`([^`]+)`[\s\S]*?tasks:\[([\s\S]*?)\]\}/g;
            let pMatch: RegExpExecArray | null;
            while ((pMatch = plantRegex.exec(coreSlice)) !== null) {
              const plantName = pMatch[1];
              const plantCat = pMatch[2];
              const tasksBlock = pMatch[3];
              const taskRegex =
                /label:`([^`]+)`[^}]*?start:\{month:(\d+),day:(\d+)\},end:\{month:(\d+),day:(\d+)\}(?:,weatherTip:`([^`]*)`)?(?:,notes:`([^`]*)`)?/g;
              let tMatch: RegExpExecArray | null;
              while ((tMatch = taskRegex.exec(tasksBlock)) !== null) {
                const label = tMatch[1];
                const sm = Number(tMatch[2]);
                const sd = Number(tMatch[3]);
                const em = Number(tMatch[4]);
                const ed = Number(tMatch[5]);
                const weather = tMatch[6] || '';
                const notes = tMatch[7] || '';

                const pad = (n: number) => String(n).padStart(2, '0');
                let targetYear = curYear;
                const endCandidate = `${curYear}-${pad(em)}-${pad(ed)}`;
                if (endCandidate < todayIso) {
                  targetYear = curYear + 1;
                }
                const startDate = `${targetYear}-${pad(sm)}-${pad(sd)}`;
                const endDate = `${targetYear}-${pad(em)}-${pad(ed)}`;

                discoveredEvents.push({
                  title: `${plantName} — ${label}`,
                  date: startDate,
                  description: `[Mon Jardin · ${plantCat}] Fenêtre du ${startDate} au ${endDate}.${
                    weather ? ` Météo : ${weather}.` : ''
                  }${notes ? ` ${notes}` : ''}`,
                });
              }
            }
          }
        } catch {
          // fallback cleanly below
        }
      }

      // 2. Also probe standard static JSON endpoints if added later
      const candidateFiles = ['data.json', 'events.json', 'calendar.json', 'arbres.json', 'tasks.json'];
      for (const file of candidateFiles) {
        try {
          const c = new AbortController();
          const t = setTimeout(() => c.abort(), 2000);
          const r = await fetch(`${targetBase}${file}`, { signal: c.signal });
          clearTimeout(t);
          if (r.ok) {
            const payload = await r.json();
            if (Array.isArray(payload)) {
              for (const item of payload.slice(0, 30)) {
                if (item && typeof item === 'object' && (item.title || item.titre || item.nom)) {
                  discoveredEvents.push({
                    title: String(item.title || item.titre || item.nom),
                    date: typeof item.date === 'string' ? item.date : undefined,
                    description:
                      typeof item.description === 'string'
                        ? item.description
                        : typeof item.notes === 'string'
                        ? item.notes
                        : undefined,
                  });
                }
              }
            }
          }
        } catch {
          // ignore missing candidate json
        }
      }

      res.json({
        ok: true,
        reachable: true,
        siteTitle: titleMatch ? titleMatch[1].trim() : 'Mon Jardin',
        discoveredEvents,
        message:
          discoveredEvents.length > 0
            ? `${discoveredEvents.length} tâche(s) synchronisée(s) directement depuis Mon Jardin (Figuier, Vigne, Rosier, Cerisier, Pommier, Olivier, Toiture).`
            : 'Site Mon Jardin accessible. Les données stockées localement dans votre navigateur peuvent aussi être importées via JSON/ICS ou gérées directement ici.',
      });
    } catch {
      res.status(502).json({
        ok: false,
        message:
          'Impossible de joindre pourmapagepersoetdev-73.github.io/mon-jardin/ depuis le serveur. Vous pouvez importer un export JSON/ICS ou utiliser le calendrier arboricole intégré.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PRO Apps server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
