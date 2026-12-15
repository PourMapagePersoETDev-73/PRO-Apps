export interface TempPoint {
  tempC: number;
  rp02: number;
  eGPa?: number;
}

export interface MaterialSpec {
  id: string;
  name: string;
  shortName: string;
  family: string;
  designation: string;
  sourceStandard: string;
  meltingRangeLabel: string;
  serviceRangeLabel: string;
  minServiceTempC: number;
  maxServiceTempC: number;
  notes: string;
  color: string;
  e20GPa: number;
  alphaMicroPerK?: number;
  curve: TempPoint[];
  warningAtTemp?: (tempC: number) => string | null;
}

export const KEY_PRESSURES = [800, 1000, 1200] as const;
export const KEY_TEMPERATURES = [250, 300, 320] as const;

export const MATERIALS: MaterialSpec[] = [
  {
    id: 'acier_1_2312',
    name: 'Acier 1.2312 (40CrMnMoS8-6)',
    shortName: 'Acier 1.2312',
    family: 'Acier à outils',
    designation: '1.2312 · Prétraité ~300 HB · DIN EN ISO 4957 (revenu ~580 °C)',
    sourceStandard: 'DIN EN ISO 4957',
    meltingRangeLabel: '1420–1460 °C',
    serviceRangeLabel: '-20 à +350 °C',
    minServiceTempC: -20,
    maxServiceTempC: 350,
    notes:
      'Acier à moules et blocs hydrauliques prétraité à ~1000 MPa. Addition de soufre (S) pour l’usinabilité : bonne tenue à 250–320 °C, mais résilience transversale réduite.',
    color: '#2563EB',
    e20GPa: 210,
    alphaMicroPerK: 12.0,
    curve: [
      { tempC: 20, rp02: 830, eGPa: 210 },
      { tempC: 100, rp02: 790, eGPa: 205 },
      { tempC: 200, rp02: 745, eGPa: 198 },
      { tempC: 250, rp02: 715, eGPa: 194 },
      { tempC: 300, rp02: 685, eGPa: 190 },
      { tempC: 320, rp02: 665, eGPa: 188 },
      { tempC: 350, rp02: 635, eGPa: 185 },
      { tempC: 400, rp02: 575, eGPa: 179 },
    ],
    warningAtTemp: (t) =>
      t > 350
        ? 'Au-delà de 350 °C, risque de chute de dureté et d’adoucissement progressif sur acier prétraité ~300 HB.'
        : null,
  },
  {
    id: 'acier_sp300',
    name: 'Acier SP300 (Prétraité ~300 HB · Distributeurs)',
    shortName: 'Acier SP300',
    family: 'Acier à moules',
    designation: 'SP300 (Industeel / Arcelor) · ~290–330 HB · Distributeurs & plaques',
    sourceStandard: 'SP300 / DIN 1.2738 mod.',
    meltingRangeLabel: '1420–1460 °C',
    serviceRangeLabel: '-20 à +350 °C',
    minServiceTempC: -20,
    maxServiceTempC: 350,
    notes:
      'Acier à moules et distributeurs haute homogénéité (~300 HB), sans ajout de soufre : meilleure ténacité transversale que le 1.2312 pour blocs chauds sollicités.',
    color: '#0369A1',
    e20GPa: 210,
    alphaMicroPerK: 11.8,
    curve: [
      { tempC: 20, rp02: 850, eGPa: 210 },
      { tempC: 100, rp02: 810, eGPa: 205 },
      { tempC: 200, rp02: 765, eGPa: 198 },
      { tempC: 250, rp02: 735, eGPa: 194 },
      { tempC: 300, rp02: 700, eGPa: 190 },
      { tempC: 320, rp02: 680, eGPa: 188 },
      { tempC: 350, rp02: 645, eGPa: 185 },
      { tempC: 400, rp02: 585, eGPa: 179 },
    ],
    warningAtTemp: (t) =>
      t > 350
        ? 'Au-delà de 350 °C, risque d’adoucissement progressif sur acier prétraité SP300 (~300 HB).'
        : null,
  },
  {
    id: 'acier_42crmo4',
    name: 'Acier 42CrMo4 (1.7225)',
    shortName: 'Acier 42CrMo4',
    family: 'Acier allié QT',
    designation: '42CrMo4 +QT · EN 10083-3 (ténacité supérieure au 1.2312)',
    sourceStandard: 'EN 10083-3',
    meltingRangeLabel: '1420–1460 °C',
    serviceRangeLabel: '-20 à +400 °C',
    minServiceTempC: -20,
    maxServiceTempC: 400,
    notes:
      'Acier faiblement allié trempé et revenu de référence pour distributeurs et corps haute pression. Excellente ténacité sans fragilisation au soufre.',
    color: '#0284C7',
    e20GPa: 210,
    alphaMicroPerK: 12.2,
    curve: [
      { tempC: 20, rp02: 750, eGPa: 210 },
      { tempC: 100, rp02: 715, eGPa: 205 },
      { tempC: 200, rp02: 675, eGPa: 198 },
      { tempC: 250, rp02: 650, eGPa: 194 },
      { tempC: 300, rp02: 620, eGPa: 190 },
      { tempC: 320, rp02: 600, eGPa: 188 },
      { tempC: 350, rp02: 565, eGPa: 185 },
      { tempC: 400, rp02: 500, eGPa: 179 },
    ],
  },
  {
    id: 'acier_1_2344',
    name: 'Acier 1.2344 (X40CrMoV5-1 / H13)',
    shortName: 'Acier 1.2344',
    family: 'Acier travail à chaud',
    designation: '1.2344 · Trempé-revenu 46–48 HRC · EN ISO 4957',
    sourceStandard: 'DIN EN ISO 4957',
    meltingRangeLabel: '1420–1480 °C',
    serviceRangeLabel: '-20 à +550 °C',
    minServiceTempC: -20,
    maxServiceTempC: 550,
    notes:
      'Acier travail à chaud standard des corps de buses et pointeaux HotRunner : excellente tenue mécanique et résistance à la fatigue thermique jusqu’à 550 °C.',
    color: '#4338CA',
    e20GPa: 215,
    alphaMicroPerK: 11.5,
    curve: [
      { tempC: 20, rp02: 1150, eGPa: 215 },
      { tempC: 100, rp02: 1110, eGPa: 210 },
      { tempC: 200, rp02: 1060, eGPa: 203 },
      { tempC: 250, rp02: 1030, eGPa: 199 },
      { tempC: 300, rp02: 995, eGPa: 195 },
      { tempC: 320, rp02: 975, eGPa: 193 },
      { tempC: 350, rp02: 945, eGPa: 190 },
      { tempC: 400, rp02: 890, eGPa: 185 },
    ],
  },
  {
    id: 'inox_17_4ph',
    name: 'Inox 17-4PH (1.4542 / H1025)',
    shortName: 'Inox 17-4PH',
    family: 'Inox martensitique PH',
    designation: 'X5CrNiCuNb16-4 · Vieilli H1025 · ASTM A564 / EN 10088',
    sourceStandard: 'EN 10088-3',
    meltingRangeLabel: '1400–1440 °C',
    serviceRangeLabel: '-40 à +315 °C',
    minServiceTempC: -40,
    maxServiceTempC: 315,
    notes:
      'Inox durci par précipitation combinant résistance corrosion (polymères chlorés/fluorés) et très haute limite élastique pour 1000–1200 bar.',
    color: '#7C3AED',
    e20GPa: 196,
    alphaMicroPerK: 10.8,
    curve: [
      { tempC: 20, rp02: 1000, eGPa: 196 },
      { tempC: 100, rp02: 950, eGPa: 191 },
      { tempC: 200, rp02: 890, eGPa: 185 },
      { tempC: 250, rp02: 855, eGPa: 181 },
      { tempC: 300, rp02: 820, eGPa: 177 },
      { tempC: 320, rp02: 800, eGPa: 175 },
      { tempC: 350, rp02: 760, eGPa: 172 },
      { tempC: 400, rp02: 680, eGPa: 166 },
    ],
    warningAtTemp: (t) =>
      t > 315
        ? 'Au-dessus de 315 °C, un vieillissement prolongé peut réduire la résilience du 17-4PH.'
        : null,
  },
  {
    id: 'inox_304l',
    name: 'Inox 304L (1.4307 recuit)',
    shortName: 'Inox 304L',
    family: 'Inox austénitique',
    designation: 'X2CrNi18-9 · Hypertrempé (recuit) · EN 10028-7',
    sourceStandard: 'EN 10028-7',
    meltingRangeLabel: '1400–1455 °C',
    serviceRangeLabel: '-196 à +400 °C',
    minServiceTempC: -196,
    maxServiceTempC: 400,
    notes:
      'Inox austénitique bas carbone à faible Rp0,2 à chaud (~127 MPa à 300 °C). Limité autour de ~480–550 bar en paroi épaisse standard (K = 1,6).',
    color: '#059669',
    e20GPa: 193,
    alphaMicroPerK: 16.5,
    curve: [
      { tempC: 20, rp02: 210, eGPa: 193 },
      { tempC: 100, rp02: 175, eGPa: 188 },
      { tempC: 200, rp02: 147, eGPa: 181 },
      { tempC: 250, rp02: 136, eGPa: 178 },
      { tempC: 300, rp02: 127, eGPa: 174 },
      { tempC: 320, rp02: 124, eGPa: 172 },
      { tempC: 350, rp02: 120, eGPa: 170 },
      { tempC: 400, rp02: 115, eGPa: 166 },
    ],
  },
  {
    id: 'inox_316l',
    name: 'Inox 316L (1.4404 recuit)',
    shortName: 'Inox 316L',
    family: 'Inox austénitique Mo',
    designation: 'X2CrNiMo17-12-2 · Hypertrempé (recuit) · EN 10028-7',
    sourceStandard: 'EN 10028-7',
    meltingRangeLabel: '1375–1400 °C',
    serviceRangeLabel: '-196 à +450 °C',
    minServiceTempC: -196,
    maxServiceTempC: 450,
    notes:
      'Excellente tenue chimique (PA/PVC/résines corrosives), mais limite élastique à 300 °C (~135 MPa) insuffisante pour 1000 bar sans forte épaisseur ou frettage.',
    color: '#0D9488',
    e20GPa: 193,
    alphaMicroPerK: 16.5,
    curve: [
      { tempC: 20, rp02: 220, eGPa: 193 },
      { tempC: 100, rp02: 185, eGPa: 188 },
      { tempC: 200, rp02: 157, eGPa: 181 },
      { tempC: 250, rp02: 145, eGPa: 178 },
      { tempC: 300, rp02: 135, eGPa: 174 },
      { tempC: 320, rp02: 132, eGPa: 172 },
      { tempC: 350, rp02: 128, eGPa: 170 },
      { tempC: 400, rp02: 122, eGPa: 166 },
    ],
  },
  {
    id: 'duplex_2205',
    name: 'Duplex 2205 (1.4462)',
    shortName: 'Duplex 2205',
    family: 'Austéno-ferritique',
    designation: 'X2CrNiMoN22-5-3 · Austéno-ferritique · EN 10028-7',
    sourceStandard: 'EN 10028-7',
    meltingRangeLabel: '1385–1445 °C',
    serviceRangeLabel: '-50 à +250 °C',
    minServiceTempC: -50,
    maxServiceTempC: 250,
    notes:
      'Double limite élastique vs 304L/316L, mais strictement plafonné à 250 °C en service continu (risque de fragilisation de la phase ferritique à 300–475 °C).',
    color: '#9333EA',
    e20GPa: 200,
    alphaMicroPerK: 13.0,
    curve: [
      { tempC: 20, rp02: 460, eGPa: 200 },
      { tempC: 100, rp02: 400, eGPa: 194 },
      { tempC: 200, rp02: 350, eGPa: 186 },
      { tempC: 250, rp02: 335, eGPa: 182 },
      { tempC: 300, rp02: 320, eGPa: 178 },
      { tempC: 320, rp02: 315, eGPa: 176 },
      { tempC: 350, rp02: 305, eGPa: 173 },
      { tempC: 400, rp02: 290, eGPa: 168 },
    ],
    warningAtTemp: (t) =>
      t > 250
        ? 'Hors plage Duplex 2205 (max 250 °C) : au-delà de 250–280 °C, risque de fragilisation irréversible (475 °C embrittlement).'
        : null,
  },
  {
    id: 'cube2',
    name: 'CuBe2 (Cuivre-Béryllium C17200)',
    shortName: 'CuBe2',
    family: 'Alliage cuivreux HR',
    designation: 'CuBe2 (CW101C) · Durci par précipitation · EN 12163',
    sourceStandard: 'EN 12163 / ASTM B196',
    meltingRangeLabel: '870–980 °C',
    serviceRangeLabel: '-200 à +320 °C',
    minServiceTempC: -200,
    maxServiceTempC: 320,
    notes:
      'Alliage des pointes EASYTIP haute conductivité thermique avec tenue mécanique élevée. À surveiller au-delà de 320 °C (sur-vieillissement).',
    color: '#D97706',
    e20GPa: 131,
    alphaMicroPerK: 17.8,
    curve: [
      { tempC: 20, rp02: 900, eGPa: 131 },
      { tempC: 100, rp02: 870, eGPa: 128 },
      { tempC: 200, rp02: 830, eGPa: 124 },
      { tempC: 250, rp02: 790, eGPa: 122 },
      { tempC: 300, rp02: 740, eGPa: 119 },
      { tempC: 320, rp02: 700, eGPa: 118 },
      { tempC: 350, rp02: 610, eGPa: 115 },
      { tempC: 400, rp02: 420, eGPa: 108 },
    ],
    warningAtTemp: (t) =>
      t > 320
        ? 'Au-delà de 320 °C, le CuBe2 subit un sur-vieillissement progressif réduisant sa dureté et sa limite élastique.'
        : null,
  },
  {
    id: 'cuivre_recuit',
    name: 'Cuivre recuit (Cu-DHP / Cu-ETP)',
    shortName: 'Cuivre recuit',
    family: 'Alliage cuivreux pur',
    designation: 'CW004A / CW024A · État recuit R220 · EN 12449',
    sourceStandard: 'EN 12449',
    meltingRangeLabel: '1083 °C',
    serviceRangeLabel: '-200 à +200 °C',
    minServiceTempC: -200,
    maxServiceTempC: 200,
    notes:
      'Très haute conductivité thermique, mais limite élastique très faible (~28 MPa à 300 °C) et fluage rapide dès 200 °C : inutilisable seul en pression > 100 bar.',
    color: '#EA580C',
    e20GPa: 115,
    alphaMicroPerK: 17.0,
    curve: [
      { tempC: 20, rp02: 70, eGPa: 115 },
      { tempC: 100, rp02: 62, eGPa: 111 },
      { tempC: 150, rp02: 56, eGPa: 108 },
      { tempC: 200, rp02: 48, eGPa: 105 },
      { tempC: 250, rp02: 38, eGPa: 102 },
      { tempC: 300, rp02: 28, eGPa: 99 },
      { tempC: 320, rp02: 24, eGPa: 97 },
      { tempC: 350, rp02: 19, eGPa: 94 },
      { tempC: 400, rp02: 14, eGPa: 88 },
    ],
    warningAtTemp: (t) =>
      t > 200
        ? 'Cuivre recuit hors plage (> 200 °C) : fluage important dès 200 °C — doit être fretté ou remplacé par CuBe2 / Acier.'
        : null,
  },
  {
    id: 'peek_30gf',
    name: 'PEEK 30GF (30 % fibres de verre)',
    shortName: 'PEEK 30GF',
    family: 'Polymère haute temp.',
    designation: 'PEEK chargé 30 % fibres de verre · ISO 1043',
    sourceStandard: 'Datasheet Victrex 450GL30',
    meltingRangeLabel: '343 °C (Tg 143 °C)',
    serviceRangeLabel: '-60 à +250 °C',
    minServiceTempC: -60,
    maxServiceTempC: 250,
    notes:
      'PEEK chargé 30 % fibres de verre : utilisé pour bagues d’isolation thermique, pas pour enceinte 800–1200 bar à chaud (plafond ~46 bar à 300 °C).',
    color: '#DB2777',
    e20GPa: 9.5,
    alphaMicroPerK: 25.0,
    curve: [
      { tempC: 20, rp02: 135, eGPa: 9.5 },
      { tempC: 100, rp02: 112, eGPa: 8.8 },
      { tempC: 143, rp02: 82, eGPa: 6.2 },
      { tempC: 180, rp02: 54, eGPa: 4.5 },
      { tempC: 200, rp02: 44, eGPa: 4.0 },
      { tempC: 250, rp02: 26, eGPa: 3.4 },
      { tempC: 300, rp02: 12, eGPa: 2.1 },
      { tempC: 320, rp02: 5, eGPa: 1.4 },
      { tempC: 350, rp02: 0, eGPa: 0.2 },
      { tempC: 400, rp02: 0, eGPa: 0.1 },
    ],
    warningAtTemp: (t) =>
      t >= 343
        ? `Température (${t} °C) ≥ fusion PEEK (343 °C) : perte totale de tenue mécanique.`
        : t > 250
        ? `Au-dessus de 250 °C (Tg = 143 °C, fusion = 343 °C), le PEEK 30GF perd fortement sa rigidité (hors plage continue).`
        : null,
  },
];
