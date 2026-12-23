/**
 * Official GUO Transport terminal list (editable single data file).
 *
 * All entries below were supplied directly by zoid.
 * States not yet listed fall back to free-text GUO terminal entry confirmed on WhatsApp.
 */

export interface GuoTerminal {
  id: string;
  state: string;
  area: string;
  name: string;
  address: string;
  nearbyStates?: string[];
  isPlaceholder: boolean;
}

export const GUO_TERMINALS: GuoTerminal[] = [
  // Lagos State (15)
  {
    id: 'lagos-agege',
    state: 'Lagos State',
    area: 'Agege',
    name: 'GUO Terminal — Agege',
    address: '3 Agunbiade Oke-koto Street',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ajah',
    state: 'Lagos State',
    area: 'Ajah',
    name: 'GUO Terminal — Ajah',
    address: 'KM 22 Epe Expressway, Abraham Adesanya Junction',
    isPlaceholder: false,
  },
  {
    id: 'lagos-alaba',
    state: 'Lagos State',
    area: 'Alaba',
    name: 'GUO Terminal — Alaba',
    address: '29 Ojo Ebegbede Road, Alaba International Market',
    isPlaceholder: false,
  },
  {
    id: 'lagos-coker',
    state: 'Lagos State',
    area: 'Coker',
    name: 'GUO Terminal — Coker',
    address: '36 Alhaji Orire Street, Wema Bank bus stop (also listed as 36 Opere Street)',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ejigbo',
    state: 'Lagos State',
    area: 'Ejigbo',
    name: 'GUO Terminal — Ejigbo',
    address: '67A Ikotun-Egbe Road',
    isPlaceholder: false,
  },
  {
    id: 'lagos-iba',
    state: 'Lagos State',
    area: 'Iba',
    name: 'GUO Terminal — Iba',
    address: 'Iyana School bus stop, beside El-Shaddai Hospital',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ikorodu',
    state: 'Lagos State',
    area: 'Ikorodu',
    name: 'GUO Terminal — Ikorodu',
    address: '37 Sagamu Road, beside the police station',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ikosi-ketu',
    state: 'Lagos State',
    area: 'Ikosi-Ketu',
    name: 'GUO Terminal — Ikosi-Ketu',
    address: 'Sanwo-Olu International Market',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ikotun',
    state: 'Lagos State',
    area: 'Ikotun',
    name: 'GUO Terminal — Ikotun',
    address: '10 Ijegun Road',
    isPlaceholder: false,
  },
  {
    id: 'lagos-iyana-ipaja',
    state: 'Lagos State',
    area: 'Iyana Ipaja',
    name: 'GUO Terminal — Iyana Ipaja',
    address: 'KM 168 Abeokuta Expressway',
    isPlaceholder: false,
  },
  {
    id: 'lagos-jibowu',
    state: 'Lagos State',
    area: 'Jibowu',
    name: 'GUO Terminal — Jibowu',
    address: '2 Jibowu Street, along Ikorodu Expressway',
    isPlaceholder: false,
  },
  {
    id: 'lagos-maza-maza',
    state: 'Lagos State',
    area: 'Maza Maza',
    name: 'GUO Terminal — Maza Maza',
    address: '1st Gate bus stop, Badagry Expressway',
    isPlaceholder: false,
  },
  {
    id: 'lagos-ojota-annex',
    state: 'Lagos State',
    area: 'Ojota Annex',
    name: 'GUO Terminal — Ojota Annex',
    address: 'Ikorodu Road',
    isPlaceholder: false,
  },
  {
    id: 'lagos-okota-cele',
    state: 'Lagos State',
    area: 'Okota (Cele)',
    name: 'GUO Terminal — Okota (Cele)',
    address: '164 Okota Road',
    isPlaceholder: false,
  },
  {
    id: 'lagos-otto',
    state: 'Lagos State',
    area: 'Otto',
    name: 'GUO Terminal — Otto',
    address: '7 Railway Compound, Otto bus stop',
    isPlaceholder: false,
  },

  // Rivers State (1)
  {
    id: 'rivers-port-harcourt',
    state: 'Rivers State',
    area: 'Port Harcourt',
    name: 'GUO Terminal — Port Harcourt',
    address: 'Aba Road at Lord Emmanuel Drive, opposite Air Force Base',
    isPlaceholder: false,
  },

  // Abuja (FCT) and nearby (4)
  {
    id: 'fct-utako',
    state: 'Abuja (FCT)',
    area: 'Utako',
    name: 'GUO Terminal — Utako',
    address: 'GOUBA Plaza, 15 A. E. Ekukinam Street',
    isPlaceholder: false,
  },
  {
    id: 'fct-kubwa',
    state: 'Abuja (FCT)',
    area: 'Kubwa',
    name: 'GUO Terminal — Kubwa',
    address: 'Lora Mall Plaza, Gado Nasko Road',
    isPlaceholder: false,
  },
  {
    id: 'fct-zuba',
    state: 'Abuja (FCT)',
    area: 'Zuba',
    name: 'GUO Terminal — Zuba',
    address: 'Lagos Park',
    isPlaceholder: false,
  },
  {
    id: 'nasarawa-mararaba',
    state: 'Nasarawa State',
    area: 'Mararaba',
    name: 'GUO Terminal — Mararaba',
    address: 'Bomma Plaza, Abuja-Keffi Expressway',
    nearbyStates: ['Abuja (FCT)'],
    isPlaceholder: false,
  },

  // Anambra State (7)
  {
    id: 'anambra-onitsha',
    state: 'Anambra State',
    area: 'Onitsha',
    name: 'GUO Terminal — Onitsha',
    address: '166 Port Harcourt Road, Upper Iweka',
    isPlaceholder: false,
  },
  {
    id: 'anambra-awka',
    state: 'Anambra State',
    area: 'Awka',
    name: 'GUO Terminal — Awka',
    address: 'Unizik Junction, beside Mobil',
    isPlaceholder: false,
  },
  {
    id: 'anambra-ifite-awka',
    state: 'Anambra State',
    area: 'Ifite-Awka',
    name: 'GUO Terminal — Ifite-Awka',
    address: 'Don-Greg Park, before Unizik school gate',
    isPlaceholder: false,
  },
  {
    id: 'anambra-nnewi',
    state: 'Anambra State',
    area: 'Nnewi',
    name: 'GUO Terminal — Nnewi',
    address: '2 Ibeto Road',
    isPlaceholder: false,
  },
  {
    id: 'anambra-ekwulobia',
    state: 'Anambra State',
    area: 'Ekwulobia',
    name: 'GUO Terminal — Ekwulobia',
    address: '7 Awka Road',
    isPlaceholder: false,
  },
  {
    id: 'anambra-ihiala',
    state: 'Anambra State',
    area: 'Ihiala',
    name: 'GUO Terminal — Ihiala',
    address: '42 Osha-Owerri Road',
    isPlaceholder: false,
  },
  {
    id: 'anambra-umunze',
    state: 'Anambra State',
    area: 'Umunze',
    name: 'GUO Terminal — Umunze',
    address: 'Roundabout',
    isPlaceholder: false,
  },

  // South-East and South-South (11)
  {
    id: 'abia-aba',
    state: 'Abia State',
    area: 'Aba',
    name: 'GUO Terminal — Aba',
    address: '23 Milverton Avenue',
    isPlaceholder: false,
  },
  {
    id: 'abia-umuahia',
    state: 'Abia State',
    area: 'Umuahia',
    name: 'GUO Terminal — Umuahia',
    address: '50 Mission Hill, opposite Gado Hotels',
    isPlaceholder: false,
  },
  {
    id: 'imo-owerri',
    state: 'Imo State',
    area: 'Owerri',
    name: 'GUO Terminal — Owerri',
    address: '15 Egbu Road',
    isPlaceholder: false,
  },
  {
    id: 'imo-orlu',
    state: 'Imo State',
    area: 'Orlu',
    name: 'GUO Terminal — Orlu',
    address: '7 Asika Ilobi Avenue',
    isPlaceholder: false,
  },
  {
    id: 'enugu-enugu',
    state: 'Enugu State',
    area: 'Enugu',
    name: 'GUO Terminal — Enugu',
    address: '34 Okpara Avenue',
    isPlaceholder: false,
  },
  {
    id: 'ebonyi-abakaliki',
    state: 'Ebonyi State',
    area: 'Abakaliki',
    name: 'GUO Terminal — Abakaliki',
    address: 'New Park, opposite International Market',
    isPlaceholder: false,
  },
  {
    id: 'ebonyi-afikpo',
    state: 'Ebonyi State',
    area: 'Afikpo',
    name: 'GUO Terminal — Afikpo',
    address: '27 Eke Market Road',
    isPlaceholder: false,
  },
  {
    id: 'delta-asaba',
    state: 'Delta State',
    area: 'Asaba',
    name: 'GUO Terminal — Asaba',
    address: 'Asaba-Onitsha Expressway, Koka',
    isPlaceholder: false,
  },
  {
    id: 'edo-benin-city',
    state: 'Edo State',
    area: 'Benin City',
    name: 'GUO Terminal — Benin City',
    address: '211 Ugbowo-Lagos Road',
    isPlaceholder: false,
  },
  {
    id: 'akwa-ibom-uyo',
    state: 'Akwa Ibom State',
    area: 'Uyo',
    name: 'GUO Terminal — Uyo',
    address: 'KM 9 Ikot Ekpene-Uyo Highway, Itam',
    isPlaceholder: false,
  },
  {
    id: 'cross-river-ogoja',
    state: 'Cross River State',
    area: 'Ogoja',
    name: 'GUO Terminal — Ogoja',
    address: '4B Okuku Road, Igoli',
    isPlaceholder: false,
  },

  // North (2)
  {
    id: 'gombe-gombe',
    state: 'Gombe State',
    area: 'Gombe',
    name: 'GUO Terminal — Gombe',
    address: '1 Church Road',
    isPlaceholder: false,
  },
  {
    id: 'taraba-jalingo',
    state: 'Taraba State',
    area: 'Jalingo',
    name: 'GUO Terminal — Jalingo',
    address: 'Mile 6, Yola Road',
    isPlaceholder: false,
  },
];

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Returns GUO terminals for the selected state (plus nearby terminals such as Mararaba for Abuja),
 * ranked so terminals matching the customer's typed area appear first.
 */
export function findGuoTerminals(state: string, areaQuery = ''): GuoTerminal[] {
  const s = normalizeText(state);
  if (!s) return [];
  const matches = GUO_TERMINALS.filter(
    (t) =>
      normalizeText(t.state) === s ||
      (t.nearbyStates || []).some((ns) => normalizeText(ns) === s)
  );
  const q = normalizeText(areaQuery);
  if (!q) return matches;

  const qTokens = q.split(' ').filter(Boolean);
  return [...matches].sort((a, b) => {
    const score = (t: GuoTerminal) => {
      const hay = normalizeText(`${t.area} ${t.name} ${t.address}`);
      return qTokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
    };
    return score(b) - score(a);
  });
}

export function formatTerminalLabel(terminal: Pick<GuoTerminal, 'name' | 'address'>): string {
  return `${terminal.name} — ${terminal.address}`;
}
