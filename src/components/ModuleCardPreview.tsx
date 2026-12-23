import { useState } from 'react';
import type { LauncherAppItem } from '../types/app';
import { assetUrl } from '../utils/assetUrl';
import { AppIcon } from './AppIcon';

import digitalTwinImg from '../assets/images/digital_twin_manifold_1795808512031.jpg';
import heroEngineeringImg from '../assets/images/hero_hotrunner_engineering_1795808512202.jpg';
import logisticsFlowImg from '../assets/images/logistics_flow_factory_1795808512591.jpg';
import moduleFinanceKpiImg from '../assets/images/module_finance_kpi_1796394222089.jpg';
import moduleMethodologyChartsImg from '../assets/images/module_methodology_charts_1796394221579.jpg';
import moduleNozzleBenchImg from '../assets/images/module_nozzle_bench_1796394220541.jpg';
import moduleRdmTorqueImg from '../assets/images/module_rdm_torque_1796394220917.jpg';
import moduleTubeBendingImg from '../assets/images/module_tube_bending_1796394220582.jpg';
import hotrunnerModulflowImg from '../assets/images/hotrunner_modulflow_realiste_1795809538585.jpg';
import hotrunnerOptimaxCleanImg from '../assets/images/hotrunner_optimax_clean_1797000108416.jpg';
import thermalGaugeImg from '../assets/images/thermal_precision_gauge_1795808512453.jpg';

export { getSearchKeywordsForApp } from '../utils/globalSearchIndex';

interface PreviewConfig {
  imageSrc?: string;
  caption: string;
}

function getPreviewConfig(app: LauncherAppItem): PreviewConfig {
  if (!app.isBuiltin || !app.builtinRoute) {
    return {
      caption: app.kind === 'formula' ? 'Formule paramétrique' : 'Outil web intégré',
    };
  }
  switch (app.builtinRoute) {
    case 'interactive-product':
      return {
        imageSrc: hotrunnerModulflowImg,
        caption: 'Buses A–D · EASYTIP / TECHTIP',
      };
    case 'hotrunner-ranges':
      return {
        imageSrc: hotrunnerOptimaxCleanImg,
        caption: '6 gammes · Plaques, vérins & entraxes',
      };
    case 'nozzle-heating-bench':
      return {
        imageSrc: moduleNozzleBenchImg,
        caption: 'Colliers, THC & courbe thermique',
      };
    case 'modeler-3d':
      return {
        imageSrc: heroEngineeringImg,
        caption: 'Bloc chaud · Import STL/GLB & Passerelle SW',
      };
    case 'injection-3d':
      return {
        caption: 'Presse complète & Bloc chaud 5 buses séquentielles',
      };
    case 'dilatation':
      return {
        imageSrc: thermalGaugeImg,
        caption: 'ΔL = L₀ · α · ΔT (Acier, Titane, CuBe2)',
      };
    case 'thermobar':
      return {
        caption: 'Lamé paroi épaisse · 800–1200 bar @ 320 °C',
      };
    case 'torque':
      return {
        imageSrc: moduleRdmTorqueImg,
        caption: 'VDI 2230 · Filetages M36×1.50',
      };
    case 'bending':
      return {
        imageSrc: moduleTubeBendingImg,
        caption: 'Flèche & contrainte Øe / Øi',
      };
    case 'lz-bending':
      return {
        caption: 'Ratio L/Z < 3 · Fuite & frettage 2 parties',
      };
    case 'methodology':
      return {
        imageSrc: moduleMethodologyChartsImg,
        caption: 'Kraljic, ANOVA, APS, BPM & Flux',
      };
    case 'my-scope':
      return {
        caption: 'SolidWorks → Access → Cegid PMI',
      };
    case 'operations':
      return {
        imageSrc: digitalTwinImg,
        caption: 'Jumeau CN/EU · Trello · Export PPTX',
      };
    case 'safety-stock':
      return {
        imageSrc: logisticsFlowImg,
        caption: 'Réservoir tampon & planning S20→S29',
      };
    case 'planner':
      return {
        caption: 'Jalons & échéancier études moulistes',
      };
    case 'company-finance':
      return {
        imageSrc: moduleFinanceKpiImg,
        caption: 'P&L, masse salariale & point mort',
      };
    case 'industry-40':
      return {
        imageSrc: assetUrl('/assets/hotrunner/company/machine_super_ntj.jpg'),
        caption: 'Capteurs CNC · TRS & seuils temps réel',
      };
    case 'company':
      return {
        imageSrc: assetUrl('/assets/hotrunner/company/mery_hq.jpg'),
        caption: 'Méry (73) · Parc CNC & ROI énergie',
      };
    case 'cv-profile':
      return {
        caption: 'CV Entretien · VAE UTT RNCP 37743 (8 situations)',
      };
    case 'job-tracker':
      return {
        caption: 'Classement /10 · Excel FT/VAE · Analyse IA & Relances',
      };
    case 'unified-calendar':
      return {
        caption: 'Calendrier Emploi · Mon Jardin · To-Do & Widget PC',
      };
    default:
      return { caption: app.category };
  }
}

function TechnicalBlueprintSvg({ app }: { app: LauncherAppItem }) {
  const route = app.builtinRoute;

  if (route === 'thermobar') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="lameRing" cx="50%" cy="50%" r="50%">
            <stop offset="28%" stopColor="#ef4444" stopOpacity="0.95" />
            <stop offset="56%" stopColor="#f59e0b" stopOpacity="0.7" />
            <stop offset="85%" stopColor="#0ea5e9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.2" />
          </radialGradient>
        </defs>
        <rect width="320" height="128" fill="#07111F" />
        <g stroke="#1e293b" strokeWidth="1">
          <line x1="0" y1="32" x2="320" y2="32" />
          <line x1="0" y1="64" x2="320" y2="64" />
          <line x1="0" y1="96" x2="320" y2="96" />
          <line x1="80" y1="0" x2="80" y2="128" />
          <line x1="160" y1="0" x2="160" y2="128" />
          <line x1="240" y1="0" x2="240" y2="128" />
        </g>
        <circle cx="92" cy="64" r="46" fill="url(#lameRing)" stroke="#38bdf8" strokeWidth="1.5" />
        <circle cx="92" cy="64" r="18" fill="#07111F" stroke="#f87171" strokeWidth="2" />
        <path d="M92 48 L92 56 M92 80 L92 72 M76 64 L84 64 M108 64 L100 64" stroke="#fca5a5" strokeWidth="1.8" />
        <rect x="164" y="22" width="134" height="66" rx="6" fill="#0f172a" stroke="#334155" />
        <text x="176" y="42" fill="#38bdf8" fontSize="11" fontFamily="monospace" fontWeight="700">
          P = 1 200 bar
        </text>
        <text x="176" y="59" fill="#fbbf24" fontSize="11" fontFamily="monospace" fontWeight="700">
          T = 320 °C · σ_eq
        </text>
        <rect x="176" y="69" width="108" height="7" rx="3" fill="#1e293b" />
        <rect x="176" y="69" width="76" height="7" rx="3" fill="#22c55e" />
      </svg>
    );
  }

  if (route === 'lz-bending') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#07111F" />
        <g stroke="#1e293b" strokeWidth="1">
          <line x1="0" y1="64" x2="320" y2="64" strokeDasharray="4 4" />
          <line x1="160" y1="0" x2="160" y2="128" strokeDasharray="4 4" />
        </g>
        {/* Manifold block moving deltaL */}
        <rect x="26" y="18" width="96" height="26" rx="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
        <path d="M126 31 L156 31" stroke="#f59e0b" strokeWidth="2" />
        <polygon points="156,31 149,27 149,35" fill="#f59e0b" />
        <text x="36" y="35" fill="#fde68a" fontSize="10" fontFamily="monospace" fontWeight="700">
          Bloc ΔL
        </text>
        {/* Bending nozzle 2-part + frettage sleeve */}
        <path
          d="M72 44 C78 68, 86 84, 88 106 L104 106 C102 84, 94 68, 88 44 Z"
          fill="#38bdf8"
          fillOpacity="0.28"
          stroke="#38bdf8"
          strokeWidth="1.6"
        />
        {/* Frettage collar ring */}
        <rect x="74" y="64" width="32" height="14" rx="2" fill="#0284c7" fillOpacity="0.45" stroke="#7dd3fc" strokeWidth="1.2" />
        <text x="150" y="61" fill="#e2e8f0" fontSize="10.5" fontFamily="monospace" fontWeight="700">
          L/Z &lt; 3 · Frettage
        </text>
        <text x="150" y="78" fill="#34d399" fontSize="10" fontFamily="monospace">
          Jeu −0,3 mm → Étanche
        </text>
        <text x="150" y="94" fill="#f87171" fontSize="10" fontFamily="monospace">
          Jeu +0,2 mm → Fuite
        </text>
      </svg>
    );
  }

  if (route === 'my-scope') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#07111F" />
        <g fontFamily="sans-serif" fontWeight="700" fontSize="10">
          <rect x="20" y="28" width="76" height="38" rx="6" fill="#0c4a6e" stroke="#38bdf8" />
          <text x="58" y="45" fill="#e0f2fe" textAnchor="middle">SolidWorks</text>
          <text x="58" y="58" fill="#7dd3fc" textAnchor="middle" fontSize="8.5">CAO 3D</text>

          <path d="M98 47 L118 47" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="118,47 112,43 112,51" fill="#38bdf8" />

          <rect x="122" y="28" width="76" height="38" rx="6" fill="#0f766e" stroke="#5eead4" />
          <text x="160" y="45" fill="#f0fdfa" textAnchor="middle">Passerelle</text>
          <text x="160" y="58" fill="#99f6e4" textAnchor="middle" fontSize="8.5">Access BOM</text>

          <path d="M200 47 L220 47" stroke="#5eead4" strokeWidth="2" />
          <polygon points="220,47 214,43 214,51" fill="#5eead4" />

          <rect x="224" y="28" width="76" height="38" rx="6" fill="#1e293b" stroke="#a78bfa" />
          <text x="262" y="45" fill="#f5f3ff" textAnchor="middle">Cegid PMI</text>
          <text x="262" y="58" fill="#c4b5fd" textAnchor="middle" fontSize="8.5">ERP Atelier</text>
        </g>
        <text x="160" y="88" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">
          FR · IT · PT  |  +54 k€ gains indus.
        </text>
      </svg>
    );
  }

  if (route === 'planner') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#07111F" />
        <g stroke="#1e293b" strokeWidth="1">
          <line x1="72" y1="16" x2="72" y2="96" />
          <line x1="132" y1="16" x2="132" y2="96" />
          <line x1="192" y1="16" x2="192" y2="96" />
          <line x1="252" y1="16" x2="252" y2="96" />
        </g>
        <rect x="24" y="24" width="110" height="14" rx="4" fill="#38bdf8" />
        <rect x="86" y="46" width="128" height="14" rx="4" fill="#818cf8" />
        <rect x="148" y="68" width="136" height="14" rx="4" fill="#34d399" />
        <line x1="192" y1="14" x2="192" y2="92" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="192" cy="53" r="4" fill="#f59e0b" />
      </svg>
    );
  }

  if (route === 'injection-3d') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="bumperMelt" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="35%" stopColor="#ea580c" />
            <stop offset="50%" stopColor="#fb923c" />
            <stop offset="65%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>
        <rect width="320" height="128" fill="#07111F" />
        {/* Mold cavity silhouette */}
        <path
          d="M36 74 Q64 42, 160 38 Q256 42, 284 74 L276 92 Q248 70, 160 68 Q72 70, 44 92 Z"
          fill="url(#bumperMelt)"
          fillOpacity="0.88"
          stroke="#38bdf8"
          strokeWidth="1.5"
        />
        {/* 5 sequential gates */}
        {[72, 116, 160, 204, 248].map((gx, i) => (
          <g key={gx}>
            <line x1={gx} y1="18" x2={gx} y2="41" stroke="#fbbf24" strokeWidth="2.2" />
            <circle cx={gx} cy="41" r={i === 2 ? 4 : 2.8} fill="#fb923c" />
          </g>
        ))}
        <text x="160" y="109" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" textAnchor="middle">
          Presse + Bloc Chaud 5 buses · PP+EPDM 230 °C
        </text>
      </svg>
    );
  }

  if (route === 'cv-profile') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#0B192C" />
        <circle cx="54" cy="54" r="24" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="2" />
        <text x="54" y="60" fill="#FFFFFF" fontSize="14" fontWeight="800" textAnchor="middle">
          AO
        </text>
        <text x="92" y="42" fill="#FFFFFF" fontSize="12" fontWeight="800">
          Alberto OTTAVIANI
        </text>
        <text x="92" y="57" fill="#7DD3FC" fontSize="9.5" fontWeight="600">
          Resp. Produit &amp; Industrialisation · VAE UTT
        </text>
        <g fontFamily="monospace" fontSize="9" fontWeight="700">
          <rect x="92" y="68" width="52" height="18" rx="4" fill="#0F766E" />
          <text x="118" y="80" fill="#ECFDF5" textAnchor="middle">
            40% Flux
          </text>
          <rect x="150" y="68" width="52" height="18" rx="4" fill="#1D4ED8" />
          <text x="176" y="80" fill="#EFF6FF" textAnchor="middle">
            -45% Coût
          </text>
          <rect x="208" y="68" width="60" height="18" rx="4" fill="#B45309" />
          <text x="238" y="80" fill="#FFFBEB" textAnchor="middle">
            8 Situat.
          </text>
        </g>
        <text x="160" y="110" fill="#94A3B8" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Blocs A · B · C · D · X · T — RNCP 37743
        </text>
      </svg>
    );
  }

  if (route === 'job-tracker') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#07111F" />
        <g fontFamily="monospace" fontSize="9.5" fontWeight="700">
          <rect x="18" y="18" width="284" height="22" rx="4" fill="#0F223D" stroke="#38BDF8" />
          <text x="28" y="32" fill="#34D399">1 · ALPEE Méthodes Prod</text>
          <text x="292" y="32" fill="#38BDF8" textAnchor="end">9,5 / 10</text>

          <rect x="18" y="45" width="284" height="22" rx="4" fill="#0F223D" stroke="#334155" />
          <text x="28" y="59" fill="#E2E8F0">2 · ETUD&apos;IN 3D Projets</text>
          <text x="292" y="59" fill="#7DD3FC" textAnchor="end">8,5 / 10</text>

          <rect x="18" y="72" width="284" height="22" rx="4" fill="#0F223D" stroke="#334155" />
          <text x="28" y="86" fill="#E2E8F0">3 · ALPEE Logistiques</text>
          <text x="292" y="86" fill="#7DD3FC" textAnchor="end">8,5 / 10</text>
        </g>
        <text x="160" y="112" fill="#94A3B8" fontSize="9" fontFamily="monospace" textAnchor="middle">
          Excel Suivi + Analyse IA URL/Texte + Alertes Relance
        </text>
      </svg>
    );
  }

  if (route === 'unified-calendar') {
    return (
      <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="128" fill="#07111F" />
        <rect x="18" y="18" width="166" height="84" rx="6" fill="#0F223D" stroke="#334155" />
        <text x="28" y="34" fill="#38BDF8" fontSize="9.5" fontFamily="monospace" fontWeight="700">
          CALENDRIER UNIFIÉ
        </text>
        <rect x="28" y="43" width="144" height="14" rx="3" fill="#0369A1" fillOpacity="0.45" />
        <text x="34" y="53" fill="#E0F2FE" fontSize="8.5" fontFamily="monospace">
          Relance ALPEE / ETUD&apos;IN 3D
        </text>
        <rect x="28" y="62" width="144" height="14" rx="3" fill="#059669" fillOpacity="0.45" />
        <text x="34" y="72" fill="#D1FAE5" fontSize="8.5" fontFamily="monospace">
          Mon Jardin · Taille fruitiers
        </text>
        <rect x="28" y="81" width="144" height="14" rx="3" fill="#B45309" fillOpacity="0.45" />
        <text x="34" y="91" fill="#FEF3C7" fontSize="8.5" fontFamily="monospace">
          Livret 2 VAE UTT
        </text>

        <rect x="194" y="18" width="108" height="84" rx="6" fill="#13233B" stroke="#10B981" />
        <text x="204" y="34" fill="#34D399" fontSize="9" fontFamily="monospace" fontWeight="700">
          WIDGET PC + TO-DO
        </text>
        <text x="204" y="53" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">[ ] Relancer offres</text>
        <text x="204" y="69" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">[ ] Taille pommiers</text>
        <text x="204" y="85" fill="#CBD5E1" fontSize="8.5" fontFamily="monospace">[x] Export .CMD/.HTA</text>
      </svg>
    );
  }

  // Custom module blueprint fallback
  return (
    <svg viewBox="0 0 320 128" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="128" fill="#07111F" />
      <g stroke="#1e293b" strokeWidth="1">
        <line x1="0" y1="32" x2="320" y2="32" />
        <line x1="0" y1="64" x2="320" y2="64" />
        <line x1="0" y1="96" x2="320" y2="96" />
        <line x1="80" y1="0" x2="80" y2="128" />
        <line x1="160" y1="0" x2="160" y2="128" />
        <line x1="240" y1="0" x2="240" y2="128" />
      </g>
      <rect x="24" y="24" width="272" height="62" rx="8" fill="#0f172a" stroke={app.accentColor} strokeWidth="1.5" />
      <text x="40" y="49" fill="#f8fafc" fontSize="11.5" fontFamily="monospace" fontWeight="700">
        {app.kind === 'formula'
          ? app.formulaConfig?.expression || 'f(x, y) = ...'
          : app.externalUrl?.replace(/^https?:\/\//, '').slice(0, 32) || 'Module personnalisé'}
      </text>
      <text x="40" y="69" fill="#94a3b8" fontSize="10" fontFamily="monospace">
        {app.kind === 'formula'
          ? `→ ${app.formulaConfig?.resultLabel ?? 'Résultat'} (${app.formulaConfig?.resultUnit ?? ''})`
          : 'Raccourci outil connecté'}
      </text>
    </svg>
  );
}

export function ModuleThumbnail({
  app,
  className = '',
}: {
  app: LauncherAppItem;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const cfg = getPreviewConfig(app);
  const showImage = Boolean(cfg.imageSrc && !imgError);

  return (
    <div
      className={`relative overflow-hidden bg-[#07111F] select-none ${className}`}
    >
      {showImage ? (
        <img
          src={cfg.imageSrc}
          alt={app.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200"
        />
      ) : cfg.imageSrc ? (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, #07111F 0%, ${app.accentColor}44 100%)`,
          }}
        >
          <AppIcon name={app.icon} className="w-5 h-5 text-white/85" />
        </div>
      ) : (
        <TechnicalBlueprintSvg app={app} />
      )}
    </div>
  );
}

export function ModuleCardPreview({ app }: { app: LauncherAppItem }) {
  const [imgError, setImgError] = useState(false);
  const cfg = getPreviewConfig(app);
  const showImage = Boolean(cfg.imageSrc && !imgError);

  return (
    <div className="relative h-32 w-full bg-[#07111F] border-b border-slate-200 overflow-hidden select-none">
      {showImage ? (
        <img
          src={cfg.imageSrc}
          alt={`Aperçu du module ${app.title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
      ) : cfg.imageSrc ? (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, #07111F 0%, ${app.accentColor}33 100%)`,
          }}
        >
          <AppIcon name={app.icon} className="w-10 h-10 text-white/75" />
        </div>
      ) : (
        <TechnicalBlueprintSvg app={app} />
      )}

      {/* Subtle thermal curve overlay on Nozzle Heating Bench for immediate visual recognition */}
      {app.builtinRoute === 'nozzle-heating-bench' && showImage && (
        <svg
          viewBox="0 0 320 128"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M28 84 Q 95 26, 150 58 T 288 46"
            fill="none"
            stroke="#fb7185"
            strokeWidth="2.2"
            strokeDasharray="5 3"
            opacity="0.9"
          />
          <circle cx="150" cy="58" r="3.5" fill="#fbbf24" />
        </svg>
      )}

      {/* Subtle live wave overlay on Industry 4.0 */}
      {app.builtinRoute === 'industry-40' && showImage && (
        <svg
          viewBox="0 0 320 128"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <polyline
            points="12,72 58,72 78,44 96,86 118,52 142,66 184,66 204,34 224,78 248,56 308,56"
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            opacity="0.85"
          />
        </svg>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/25 to-transparent pointer-events-none" />
      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <span className="text-[11px] font-mono font-semibold text-slate-100 truncate">
          {cfg.caption}
        </span>
      </div>
    </div>
  );
}
