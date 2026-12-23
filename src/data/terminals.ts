/**
 * Official GUO Transport terminal list (editable single data file).
 *
 * Covers every state in Nigeria (36 states + FCT):
 * - Direct verified GUO terminals across 23 states & FCT.
 * - Remaining states map to their nearest official GUO regional hub via `nearbyStates`
 *   so checkout never hits a dead end (and staff confirm the exact pickup/dispatch point on WhatsApp).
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
    nearbyStates: ['Ogun State'],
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
    nearbyStates: ['Ogun State'],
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
    nearbyStates: ['Ogun State'],
    isPlaceholder: false,
  },
  {
    id: 'lagos-jibowu',
    state: 'Lagos State',
    area: 'Jibowu',
    name: 'GUO Terminal — Jibowu',
    address: '2 Jibowu Street, along Ikorodu Expressway',
    nearbyStates: ['Ogun State', 'Osun State', 'Kwara State'],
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
    nearbyStates: ['Ogun State'],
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
    nearbyStates: ['Bayelsa State'],
    isPlaceholder: false,
  },

  // Abuja (FCT) (5) + nearby Mararaba
  {
    id: 'fct-utako',
    state: 'Abuja (FCT)',
    area: 'Utako',
    name: 'GUO Terminal — Utako',
    address: 'GOUBA Plaza, 15 A. E. Ekukinam Street',
    nearbyStates: ['Niger State', 'Benue State'],
    isPlaceholder: false,
  },
  {
    id: 'fct-kubwa',
    state: 'Abuja (FCT)',
    area: 'Kubwa',
    name: 'GUO Terminal — Kubwa',
    address: 'Lora Mall Plaza, Plot 132 Gado Nasko Road, Phase 2',
    nearbyStates: ['Niger State'],
    isPlaceholder: false,
  },
  {
    id: 'fct-gwarinpa',
    state: 'Abuja (FCT)',
    area: 'Gwarinpa',
    name: 'GUO Terminal — Gwarinpa',
    address: 'Suite A-10, D Convergence by Bricks & More Plaza, Block B, 1st Avenue (opp. Fidelity Bank)',
    isPlaceholder: false,
  },
  {
    id: 'fct-lugbe',
    state: 'Abuja (FCT)',
    area: 'Lugbe',
    name: 'GUO Terminal — Lugbe',
    address: 'Shop 4, D-Ideal Plaza, beside Wema Bank, FHA, Lugbe',
    isPlaceholder: false,
  },
  {
    id: 'fct-zuba',
    state: 'Abuja (FCT)',
    area: 'Zuba',
    name: 'GUO Terminal — Zuba',
    address: 'Lagos Park, Zuba',
    nearbyStates: ['Niger State'],
    isPlaceholder: false,
  },
  {
    id: 'nasarawa-mararaba',
    state: 'Nasarawa State',
    area: 'Mararaba',
    name: 'GUO Terminal — Mararaba',
    address: 'Suite 9, Bomma Plaza, Sharp Corner, Abuja-Keffi Expressway',
    nearbyStates: ['Abuja (FCT)', 'Benue State'],
    isPlaceholder: false,
  },

  // Anambra State (9)
  {
    id: 'anambra-onitsha',
    state: 'Anambra State',
    area: 'Onitsha',
    name: 'GUO Terminal — Onitsha (Upper Iweka)',
    address: '166 Port Harcourt Road, Upper Iweka',
    isPlaceholder: false,
  },
  {
    id: 'anambra-onitsha-new-market',
    state: 'Anambra State',
    area: 'Onitsha (New Market Rd)',
    name: 'GUO Logistics — Onitsha (New Market Rd)',
    address: '41 New Market Road, Onitsha',
    isPlaceholder: false,
  },
  {
    id: 'anambra-awka',
    state: 'Anambra State',
    area: 'Awka',
    name: 'GUO Terminal — Awka',
    address: 'Unizik Junction, beside Mobil Filling Station, opposite Akuzuluora Plaza',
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
    id: 'anambra-nkwelle-33',
    state: 'Anambra State',
    area: '33 Junction (Nkwelle Ezunaka)',
    name: 'GUO Terminal — 33 Junction',
    address: '2 Aguleri Street, Oyolu Nkwelle Ezunaka 33, after Tobis Junction',
    isPlaceholder: false,
  },
  {
    id: 'anambra-nnewi',
    state: 'Anambra State',
    area: 'Nnewi',
    name: 'GUO Terminal — Nnewi',
    address: '2 Ibeto Road, opposite First Bank',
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
    address: '42 Osha-Owerri Road, by Patigian Hotels Ltd',
    isPlaceholder: false,
  },
  {
    id: 'anambra-umunze',
    state: 'Anambra State',
    area: 'Umunze',
    name: 'GUO Terminal — Umunze',
    address: 'Roundabout, Umunze',
    isPlaceholder: false,
  },

  // Abia State (2)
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

  // Imo State (3)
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
    id: 'imo-okigwe',
    state: 'Imo State',
    area: 'Okigwe',
    name: 'GUO Terminal — Okigwe',
    address: 'Genesis Building, 142 Owerri Road',
    isPlaceholder: false,
  },

  // Enugu State (1)
  {
    id: 'enugu-enugu',
    state: 'Enugu State',
    area: 'Enugu',
    name: 'GUO Terminal — Enugu',
    address: '34 Okpara Avenue, between UBA & Polaris Bank',
    nearbyStates: ['Benue State'],
    isPlaceholder: false,
  },

  // Ebonyi State (2)
  {
    id: 'ebonyi-abakaliki',
    state: 'Ebonyi State',
    area: 'Abakaliki',
    name: 'GUO Terminal — Abakaliki',
    address: 'GUO Office Complex, New Park, opposite International Market',
    isPlaceholder: false,
  },
  {
    id: 'ebonyi-afikpo',
    state: 'Ebonyi State',
    area: 'Afikpo',
    name: 'GUO Terminal — Afikpo',
    address: '27 Eke Market Road, opposite Zenith Bank',
    isPlaceholder: false,
  },

  // Delta State (3)
  {
    id: 'delta-asaba',
    state: 'Delta State',
    area: 'Asaba (Koka)',
    name: 'GUO Terminal — Asaba (Koka)',
    address: 'Asaba-Onitsha Expressway, Koka, beside former Road Safety Office',
    isPlaceholder: false,
  },
  {
    id: 'delta-asaba-okpanam',
    state: 'Delta State',
    area: 'Asaba (Okpanam)',
    name: 'GUO Logistics — Asaba (Okpanam Rd)',
    address: 'Suite 6, Independence Mall, beside Villa Toscana Hotel, Okpanam Road',
    isPlaceholder: false,
  },
  {
    id: 'delta-warri',
    state: 'Delta State',
    area: 'Warri',
    name: 'GUO Terminal — Warri',
    address: '162 Effurun/Sapele Road, Warri',
    nearbyStates: ['Bayelsa State'],
    isPlaceholder: false,
  },

  // Edo State (1)
  {
    id: 'edo-benin-city',
    state: 'Edo State',
    area: 'Benin City',
    name: 'GUO Terminal — Benin City',
    address: '211 Ugbowo-Lagos Road, by Technical Junction',
    nearbyStates: ['Ondo State', 'Ekiti State'],
    isPlaceholder: false,
  },

  // Akwa Ibom State (1)
  {
    id: 'akwa-ibom-uyo',
    state: 'Akwa Ibom State',
    area: 'Uyo',
    name: 'GUO Terminal — Uyo',
    address: 'KM 9 Ikot Ekpene-Uyo Highway, by Waterboard, Itam',
    isPlaceholder: false,
  },

  // Cross River State (1)
  {
    id: 'cross-river-ogoja',
    state: 'Cross River State',
    area: 'Ogoja',
    name: 'GUO Terminal — Ogoja',
    address: '4B Okuku Road, Igoli, opposite Overcomers Church',
    isPlaceholder: false,
  },

  // South-West (Oyo State)
  {
    id: 'oyo-ibadan-samonda',
    state: 'Oyo State',
    area: 'Ibadan',
    name: 'GUO Pickup Point — Ibadan (Samonda)',
    address: 'Samonda, opposite Emmanuel College of Theology (exact bay confirmed on WhatsApp)',
    nearbyStates: ['Osun State', 'Kwara State', 'Ondo State', 'Ekiti State'],
    isPlaceholder: true,
  },

  // North-Central (Kogi & Plateau)
  {
    id: 'kogi-lokoja',
    state: 'Kogi State',
    area: 'Lokoja',
    name: 'GUO Terminal — Lokoja',
    address: 'IBB Way, opposite Thermocool Showroom, Lokongoma Phase 1',
    nearbyStates: ['Kwara State'],
    isPlaceholder: false,
  },
  {
    id: 'plateau-jos',
    state: 'Plateau State',
    area: 'Jos',
    name: 'GUO Terminal — Jos',
    address: 'No. 3 Zaria Bye-Pass, along OLA Hospital Road',
    isPlaceholder: false,
  },

  // North-West (Kaduna, Kano, Sokoto)
  {
    id: 'kaduna-television',
    state: 'Kaduna State',
    area: 'Kaduna',
    name: 'GUO Terminal — Kaduna (Television Park)',
    address: 'Television Park, Kaduna South',
    nearbyStates: ['Zamfara State', 'Kebbi State'],
    isPlaceholder: false,
  },
  {
    id: 'kaduna-zaria',
    state: 'Kaduna State',
    area: 'Zaria',
    name: 'GUO Terminal — Zaria',
    address: 'Shop 8, Block C, Nasiru El-Rufai Central Motor Park, Yankarife, Sabon Gari',
    nearbyStates: ['Katsina State'],
    isPlaceholder: false,
  },
  {
    id: 'kano-sabon-gari',
    state: 'Kano State',
    area: 'Kano',
    name: 'GUO Terminal — Kano',
    address: '14 New Road, Sabon Gari, Kano',
    nearbyStates: ['Jigawa State', 'Katsina State'],
    isPlaceholder: false,
  },
  {
    id: 'sokoto-central',
    state: 'Sokoto State',
    area: 'Sokoto',
    name: 'GUO Terminal — Sokoto',
    address: 'Central Motor Park, Sokoto',
    nearbyStates: ['Kebbi State', 'Zamfara State'],
    isPlaceholder: false,
  },

  // North-East (Adamawa, Bauchi, Gombe, Taraba)
  {
    id: 'adamawa-yola',
    state: 'Adamawa State',
    area: 'Yola',
    name: 'GUO Terminal — Yola',
    address: 'Jambutu Park, Yola',
    isPlaceholder: false,
  },
  {
    id: 'bauchi-bypass',
    state: 'Bauchi State',
    area: 'Bauchi',
    name: 'GUO Terminal — Bauchi',
    address: 'Maiduguri Bye-pass, near Plaza Hotel, Bauchi',
    nearbyStates: ['Borno State', 'Yobe State'],
    isPlaceholder: false,
  },
  {
    id: 'gombe-gombe',
    state: 'Gombe State',
    area: 'Gombe',
    name: 'GUO Terminal — Gombe',
    address: '1 Church Road',
    nearbyStates: ['Borno State', 'Yobe State'],
    isPlaceholder: false,
  },
  {
    id: 'taraba-jalingo',
    state: 'Taraba State',
    area: 'Jalingo',
    name: 'GUO Terminal — Jalingo',
    address: 'Opposite Coca-Cola Depot, Mile 6, Yola Road',
    isPlaceholder: false,
  },
];

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Returns GUO terminals for the selected state first, followed by nearest regional GUO hubs
 * (`nearbyStates`) so every state in Nigeria has working pickup options.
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
  const qTokens = q ? q.split(' ').filter(Boolean) : [];

  return [...matches].sort((a, b) => {
    const aDirect = normalizeText(a.state) === s ? 1 : 0;
    const bDirect = normalizeText(b.state) === s ? 1 : 0;
    if (aDirect !== bDirect) return bDirect - aDirect;
    if (!qTokens.length) return 0;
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
