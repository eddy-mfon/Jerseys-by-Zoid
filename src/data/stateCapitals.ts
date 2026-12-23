/**
 * Coordinates for all 36 Nigerian state capitals + Abuja (FCT) and key regional towns.
 *
 * Used for straight-to-doorstep delivery pricing outside Lagos, Ogun & Port Harcourt:
 * - In the state capital (or within the base km radius): flat ₦5,000.
 * - Outside the state capital: ₦5,000 + distance pricing (₦200 per extra km beyond baseKm, rounded to ₦100).
 */

export interface StateTown {
  name: string;
  lat: number;
  lng: number;
}

export interface StateCapitalInfo {
  state: string;
  capital: string;
  lat: number;
  lng: number;
  towns: StateTown[];
}

export const STATE_CAPITALS: StateCapitalInfo[] = [
  {
    state: 'Abia State',
    capital: 'Umuahia',
    lat: 5.5249,
    lng: 7.4946,
    towns: [
      { name: 'Aba', lat: 5.1066, lng: 7.3667 },
      { name: 'Ohafia', lat: 5.6143, lng: 7.8359 },
      { name: 'Arochukwu', lat: 5.3894, lng: 7.9122 },
      { name: 'Isuikwuato', lat: 5.7923, lng: 7.5159 },
    ],
  },
  {
    state: 'Abuja (FCT)',
    capital: 'Abuja',
    lat: 9.0765,
    lng: 7.3986,
    towns: [
      { name: 'Wuse', lat: 9.0765, lng: 7.4694 },
      { name: 'Garki', lat: 9.0333, lng: 7.4833 },
      { name: 'Maitama', lat: 9.0882, lng: 7.4934 },
      { name: 'Gwarinpa', lat: 9.1095, lng: 7.4046 },
      { name: 'Kubwa', lat: 9.1536, lng: 7.3220 },
      { name: 'Lugbe', lat: 8.9830, lng: 7.3728 },
      { name: 'Nyanya', lat: 9.0279, lng: 7.5681 },
      { name: 'Zuba', lat: 9.1023, lng: 7.2043 },
      { name: 'Gwagwalada', lat: 8.9434, lng: 7.0767 },
      { name: 'Kuje', lat: 8.8795, lng: 7.2276 },
      { name: 'Bwari', lat: 9.2833, lng: 7.3833 },
    ],
  },
  {
    state: 'Adamawa State',
    capital: 'Yola',
    lat: 9.2035,
    lng: 12.4954,
    towns: [
      { name: 'Jimeta', lat: 9.2795, lng: 12.4581 },
      { name: 'Mubi', lat: 10.2686, lng: 13.2670 },
      { name: 'Numan', lat: 9.4667, lng: 12.0333 },
      { name: 'Ganye', lat: 8.4333, lng: 12.0500 },
    ],
  },
  {
    state: 'Akwa Ibom State',
    capital: 'Uyo',
    lat: 5.0377,
    lng: 7.9128,
    towns: [
      { name: 'Eket', lat: 4.6468, lng: 7.9430 },
      { name: 'Ikot Ekpene', lat: 5.1819, lng: 7.7148 },
      { name: 'Oron', lat: 4.8055, lng: 8.2345 },
      { name: 'Abak', lat: 4.9824, lng: 7.7892 },
      { name: 'Etinan', lat: 4.8427, lng: 7.8527 },
      { name: 'Ikot Abasi', lat: 4.5685, lng: 7.5526 },
      { name: 'Ibeno', lat: 4.5682, lng: 7.9765 },
      { name: 'Itu', lat: 5.2015, lng: 7.9841 },
    ],
  },
  {
    state: 'Anambra State',
    capital: 'Awka',
    lat: 6.2107,
    lng: 7.0741,
    towns: [
      { name: 'Ifite-Awka', lat: 6.2458, lng: 7.1190 },
      { name: 'Onitsha', lat: 6.1498, lng: 6.7857 },
      { name: 'Nnewi', lat: 6.0199, lng: 6.9173 },
      { name: 'Ekwulobia', lat: 6.0269, lng: 7.0819 },
      { name: 'Ihiala', lat: 5.8548, lng: 6.8594 },
      { name: 'Umunze', lat: 5.9667, lng: 7.2167 },
      { name: 'Nkpor', lat: 6.1516, lng: 6.8426 },
      { name: 'Obosi', lat: 6.1088, lng: 6.8141 },
    ],
  },
  {
    state: 'Bauchi State',
    capital: 'Bauchi',
    lat: 10.3158,
    lng: 9.8442,
    towns: [
      { name: 'Azare', lat: 11.6748, lng: 10.1907 },
      { name: 'Misau', lat: 11.3137, lng: 10.4666 },
      { name: 'Jamaare', lat: 11.6698, lng: 9.9280 },
      { name: 'Ningi', lat: 11.0784, lng: 9.5686 },
    ],
  },
  {
    state: 'Bayelsa State',
    capital: 'Yenagoa',
    lat: 4.9268,
    lng: 6.2676,
    towns: [
      { name: 'Ogbia', lat: 4.7000, lng: 6.3167 },
      { name: 'Sagbama', lat: 5.1522, lng: 6.1924 },
      { name: 'Brass', lat: 4.3123, lng: 6.2409 },
      { name: 'Amassoma', lat: 4.9703, lng: 6.1098 },
      { name: 'Kaiama', lat: 5.1180, lng: 6.3025 },
    ],
  },
  {
    state: 'Benue State',
    capital: 'Makurdi',
    lat: 7.7322,
    lng: 8.5391,
    towns: [
      { name: 'Gboko', lat: 7.3250, lng: 9.0051 },
      { name: 'Otukpo', lat: 7.1932, lng: 8.1331 },
      { name: 'Katsina-Ala', lat: 7.1694, lng: 9.2846 },
      { name: 'Vandeikya', lat: 6.7848, lng: 9.0680 },
    ],
  },
  {
    state: 'Borno State',
    capital: 'Maiduguri',
    lat: 11.8311,
    lng: 13.1510,
    towns: [
      { name: 'Biu', lat: 10.6129, lng: 12.1946 },
      { name: 'Bama', lat: 11.5213, lng: 13.6895 },
      { name: 'Konduga', lat: 11.6533, lng: 13.4179 },
    ],
  },
  {
    state: 'Cross River State',
    capital: 'Calabar',
    lat: 4.9517,
    lng: 8.3220,
    towns: [
      { name: 'Ogoja', lat: 6.6584, lng: 8.7992 },
      { name: 'Ikom', lat: 5.9667, lng: 8.7167 },
      { name: 'Obudu', lat: 6.6682, lng: 9.1645 },
      { name: 'Ugep', lat: 5.8086, lng: 8.0810 },
      { name: 'Akamkpa', lat: 5.3167, lng: 8.3500 },
    ],
  },
  {
    state: 'Delta State',
    capital: 'Asaba',
    lat: 6.1982,
    lng: 6.7319,
    towns: [
      { name: 'Warri', lat: 5.5160, lng: 5.7500 },
      { name: 'Effurun', lat: 5.5563, lng: 5.7846 },
      { name: 'Sapele', lat: 5.8940, lng: 5.6767 },
      { name: 'Ughelli', lat: 5.4896, lng: 5.9938 },
      { name: 'Agbor', lat: 6.2537, lng: 6.1942 },
      { name: 'Abraka', lat: 5.7876, lng: 6.1038 },
      { name: 'Ogwashi-Uku', lat: 6.1781, lng: 6.5246 },
    ],
  },
  {
    state: 'Ebonyi State',
    capital: 'Abakaliki',
    lat: 6.3249,
    lng: 8.1137,
    towns: [
      { name: 'Afikpo', lat: 5.8926, lng: 7.9353 },
      { name: 'Onueke', lat: 6.1139, lng: 8.0405 },
      { name: 'Ishiagu', lat: 5.9482, lng: 7.5673 },
    ],
  },
  {
    state: 'Edo State',
    capital: 'Benin City',
    lat: 6.3350,
    lng: 5.6037,
    towns: [
      { name: 'Ekpoma', lat: 6.7430, lng: 6.1403 },
      { name: 'Auchi', lat: 7.0676, lng: 6.2636 },
      { name: 'Uromi', lat: 6.7000, lng: 6.3333 },
      { name: 'Igarra', lat: 7.2937, lng: 6.1043 },
      { name: 'Okada', lat: 6.7333, lng: 5.3833 },
    ],
  },
  {
    state: 'Ekiti State',
    capital: 'Ado-Ekiti',
    lat: 7.6211,
    lng: 5.2215,
    towns: [
      { name: 'Ikere-Ekiti', lat: 7.4975, lng: 5.2304 },
      { name: 'Ikole-Ekiti', lat: 7.7915, lng: 5.5145 },
      { name: 'Ijero-Ekiti', lat: 7.8151, lng: 5.0672 },
      { name: 'Oye-Ekiti', lat: 7.7995, lng: 5.3324 },
      { name: 'Ido-Ekiti', lat: 7.8473, lng: 5.1823 },
    ],
  },
  {
    state: 'Enugu State',
    capital: 'Enugu',
    lat: 6.4584,
    lng: 7.5464,
    towns: [
      { name: 'Nsukka', lat: 6.8567, lng: 7.3958 },
      { name: 'Agbani', lat: 6.3084, lng: 7.5504 },
      { name: 'Oji River', lat: 6.2564, lng: 7.3095 },
      { name: 'Awgu', lat: 6.0728, lng: 7.4774 },
      { name: '9th Mile', lat: 6.4307, lng: 7.4106 },
    ],
  },
  {
    state: 'Gombe State',
    capital: 'Gombe',
    lat: 10.2897,
    lng: 11.1711,
    towns: [
      { name: 'Kumo', lat: 10.0481, lng: 11.2106 },
      { name: 'Billiri', lat: 9.8647, lng: 11.2251 },
      { name: 'Kaltungo', lat: 9.8199, lng: 11.3087 },
    ],
  },
  {
    state: 'Imo State',
    capital: 'Owerri',
    lat: 5.4836,
    lng: 7.0333,
    towns: [
      { name: 'Orlu', lat: 5.7957, lng: 7.0351 },
      { name: 'Okigwe', lat: 5.8292, lng: 7.3506 },
      { name: 'Mbaise', lat: 5.5142, lng: 7.2698 },
      { name: 'Oguta', lat: 5.7104, lng: 6.8094 },
    ],
  },
  {
    state: 'Jigawa State',
    capital: 'Dutse',
    lat: 11.7562,
    lng: 9.3390,
    towns: [
      { name: 'Hadejia', lat: 12.4535, lng: 10.0412 },
      { name: 'Gumel', lat: 12.6269, lng: 9.3881 },
      { name: 'Kazaure', lat: 12.6485, lng: 8.4118 },
    ],
  },
  {
    state: 'Kaduna State',
    capital: 'Kaduna',
    lat: 10.5105,
    lng: 7.4165,
    towns: [
      { name: 'Zaria', lat: 11.0855, lng: 7.7199 },
      { name: 'Kafanchan', lat: 9.5813, lng: 8.2926 },
      { name: 'Saminaka', lat: 10.4123, lng: 8.6875 },
    ],
  },
  {
    state: 'Kano State',
    capital: 'Kano',
    lat: 12.0022,
    lng: 8.5920,
    towns: [
      { name: 'Wudil', lat: 11.8094, lng: 8.8388 },
      { name: 'Gaya', lat: 11.8606, lng: 9.0027 },
      { name: 'Bichi', lat: 12.2339, lng: 8.2406 },
    ],
  },
  {
    state: 'Katsina State',
    capital: 'Katsina',
    lat: 12.9908,
    lng: 7.6018,
    towns: [
      { name: 'Daura', lat: 13.0330, lng: 8.3235 },
      { name: 'Funtua', lat: 11.5235, lng: 7.3117 },
      { name: 'Malumfashi', lat: 11.7894, lng: 7.6206 },
    ],
  },
  {
    state: 'Kebbi State',
    capital: 'Birnin Kebbi',
    lat: 12.4539,
    lng: 4.1975,
    towns: [
      { name: 'Argungu', lat: 12.7448, lng: 4.5251 },
      { name: 'Yauri', lat: 10.8382, lng: 4.7495 },
      { name: 'Zuru', lat: 11.4352, lng: 5.2349 },
    ],
  },
  {
    state: 'Kogi State',
    capital: 'Lokoja',
    lat: 7.7969,
    lng: 6.7405,
    towns: [
      { name: 'Okene', lat: 7.5512, lng: 6.2359 },
      { name: 'Kabba', lat: 7.8272, lng: 6.0750 },
      { name: 'Idah', lat: 7.1135, lng: 6.7387 },
      { name: 'Anyigba', lat: 7.4934, lng: 7.1736 },
      { name: 'Ankpa', lat: 7.4025, lng: 7.6320 },
    ],
  },
  {
    state: 'Kwara State',
    capital: 'Ilorin',
    lat: 8.4799,
    lng: 4.5418,
    towns: [
      { name: 'Offa', lat: 8.1491, lng: 4.7207 },
      { name: 'Omu-Aran', lat: 8.1386, lng: 5.1026 },
      { name: 'Jebba', lat: 9.1197, lng: 4.8236 },
      { name: 'Lafiagi', lat: 8.8530, lng: 5.4164 },
    ],
  },
  {
    state: 'Lagos State',
    capital: 'Ikeja',
    lat: 6.6018,
    lng: 3.3515,
    towns: [],
  },
  {
    state: 'Nasarawa State',
    capital: 'Lafia',
    lat: 8.4939,
    lng: 8.5153,
    towns: [
      { name: 'Keffi', lat: 8.8465, lng: 7.8736 },
      { name: 'Mararaba', lat: 9.0332, lng: 7.6003 },
      { name: 'Karu', lat: 9.0170, lng: 7.5890 },
      { name: 'Akwanga', lat: 8.9108, lng: 8.4066 },
    ],
  },
  {
    state: 'Niger State',
    capital: 'Minna',
    lat: 9.6139,
    lng: 6.5569,
    towns: [
      { name: 'Suleja', lat: 9.1806, lng: 7.1794 },
      { name: 'Bida', lat: 9.0804, lng: 6.0099 },
      { name: 'Kontagora', lat: 10.4032, lng: 5.4708 },
      { name: 'Lapai', lat: 9.0444, lng: 6.5709 },
    ],
  },
  {
    state: 'Ogun State',
    capital: 'Abeokuta',
    lat: 7.1475,
    lng: 3.3619,
    towns: [
      { name: 'Ota', lat: 6.6927, lng: 3.2365 },
      { name: 'Ijebu-Ode', lat: 6.8194, lng: 3.9173 },
      { name: 'Sagamu', lat: 6.8485, lng: 3.6463 },
      { name: 'Ilaro', lat: 6.8890, lng: 3.0142 },
      { name: 'Mowe', lat: 6.8108, lng: 3.4375 },
    ],
  },
  {
    state: 'Ondo State',
    capital: 'Akure',
    lat: 7.2571,
    lng: 5.2058,
    towns: [
      { name: 'Ondo Town', lat: 7.0932, lng: 4.8353 },
      { name: 'Owo', lat: 7.1962, lng: 5.5868 },
      { name: 'Ore', lat: 6.7472, lng: 4.8761 },
      { name: 'Ikare-Akoko', lat: 7.5304, lng: 5.7669 },
    ],
  },
  {
    state: 'Osun State',
    capital: 'Osogbo',
    lat: 7.7827,
    lng: 4.5418,
    towns: [
      { name: 'Ile-Ife', lat: 7.4905, lng: 4.5521 },
      { name: 'Ilesha', lat: 7.6279, lng: 4.7416 },
      { name: 'Ede', lat: 7.7367, lng: 4.4357 },
      { name: 'Iwo', lat: 7.6353, lng: 4.1816 },
      { name: 'Ikire', lat: 7.3694, lng: 4.1870 },
    ],
  },
  {
    state: 'Oyo State',
    capital: 'Ibadan',
    lat: 7.3775,
    lng: 3.9470,
    towns: [
      { name: 'Ogbomosho', lat: 8.1227, lng: 4.2436 },
      { name: 'Oyo Town', lat: 7.8526, lng: 3.9312 },
      { name: 'Iseyin', lat: 7.9765, lng: 3.5914 },
      { name: 'Saki', lat: 8.6676, lng: 3.3939 },
      { name: 'Eruwa', lat: 7.5336, lng: 3.4181 },
    ],
  },
  {
    state: 'Plateau State',
    capital: 'Jos',
    lat: 9.8965,
    lng: 8.8583,
    towns: [
      { name: 'Bukuru', lat: 9.7940, lng: 8.8640 },
      { name: 'Pankshin', lat: 9.3254, lng: 9.4352 },
      { name: 'Shendam', lat: 8.8787, lng: 9.5346 },
    ],
  },
  {
    state: 'Rivers State',
    capital: 'Port Harcourt',
    lat: 4.8156,
    lng: 7.0498,
    towns: [],
  },
  {
    state: 'Sokoto State',
    capital: 'Sokoto',
    lat: 13.0059,
    lng: 5.2476,
    towns: [
      { name: 'Tambuwal', lat: 12.4050, lng: 4.6461 },
      { name: 'Wurno', lat: 13.2905, lng: 5.4237 },
    ],
  },
  {
    state: 'Taraba State',
    capital: 'Jalingo',
    lat: 8.8929,
    lng: 11.3771,
    towns: [
      { name: 'Wukari', lat: 7.8714, lng: 9.7779 },
      { name: 'Takum', lat: 7.2667, lng: 9.9833 },
      { name: 'Bali', lat: 7.8617, lng: 10.9710 },
    ],
  },
  {
    state: 'Yobe State',
    capital: 'Damaturu',
    lat: 11.7470,
    lng: 11.9608,
    towns: [
      { name: 'Potiskum', lat: 11.7139, lng: 11.0811 },
      { name: 'Gashua', lat: 12.8740, lng: 11.0406 },
      { name: 'Nguru', lat: 12.8769, lng: 10.4554 },
    ],
  },
  {
    state: 'Zamfara State',
    capital: 'Gusau',
    lat: 12.1704,
    lng: 6.6642,
    towns: [
      { name: 'Kaura Namoda', lat: 12.5896, lng: 6.5865 },
      { name: 'Talata Mafara', lat: 12.5684, lng: 6.0623 },
    ],
  },
];

export function getStateCapitalInfo(state: string): StateCapitalInfo | undefined {
  const s = state.trim().toLowerCase();
  return STATE_CAPITALS.find((c) => c.state.toLowerCase() === s);
}

export function getTownSuggestionsForState(state: string): string[] {
  const info = getStateCapitalInfo(state);
  if (!info) return [];
  return [info.capital, ...info.towns.map((t) => t.name)];
}
