import type { LegMode } from './types'

type L = { ja: string; zh: string; en: string }

export interface DemoLeg {
  mode: LegMode            // 'walk' | 'train' | 'bus' | 'taxi'
  minutes: number
  meters: number           // 0 when not meaningful
  route: L                 // line / route text; empty strings for plain walks
  fare: string             // e.g. "¥220", "≈¥2,400", or ""
}

/** Keyed by stop id. Stops without an entry have no leg. */
export const demoLegs: Record<string, DemoLeg> = {
  'd1-s2': {
    mode: 'bus',
    minutes: 20,
    meters: 0,
    route: {
      ja: '市バス206系統 京都駅 → 祇園',
      zh: '市巴士206路 京都站 → 祇园',
      en: 'City Bus 206  Kyoto Station → Gion',
    },
    fare: '¥230',
  },
  'd1-s3': {
    mode: 'train',
    minutes: 15,
    meters: 0,
    route: {
      ja: '京阪本線 祇園四条 → 伏見稲荷',
      zh: '京阪本线 祇园四条 → 伏见稻荷',
      en: 'Keihan Line  Gion-Shijo → Fushimi-Inari',
    },
    fare: '¥220',
  },
  'd1-s4': {
    mode: 'walk',
    minutes: 5,
    meters: 350,
    route: {
      ja: '',
      zh: '',
      en: '',
    },
    fare: '',
  },
  'd1-s5': {
    mode: 'train',
    minutes: 30,
    meters: 0,
    route: {
      ja: '京阪本線 伏見稲荷 → 清水五条、下車後 徒歩20分',
      zh: '京阪本线 伏见稻荷 → 清水五条，下车后步行20分钟',
      en: 'Keihan Line  Fushimi-Inari → Kiyomizu-Gojo, then walk 20 min',
    },
    fare: '¥220',
  },
  'd1-s6': {
    mode: 'walk',
    minutes: 5,
    meters: 350,
    route: {
      ja: '',
      zh: '',
      en: '',
    },
    fare: '',
  },
  'd1-s7': {
    mode: 'walk',
    minutes: 15,
    meters: 1100,
    route: {
      ja: 'ねねの道・石塀小路経由',
      zh: '经宁宁之道和石塀小路',
      en: 'Via Nene-no-Michi and Ishibe-koji',
    },
    fare: '',
  },
  'd2-s2': {
    mode: 'walk',
    minutes: 12,
    meters: 900,
    route: {
      ja: '',
      zh: '',
      en: '',
    },
    fare: '',
  },
  'd2-s3': {
    mode: 'walk',
    minutes: 3,
    meters: 200,
    route: {
      ja: '天龍寺北門を通って',
      zh: '穿过天龙寺北门',
      en: 'Through Tenryu-ji north gate',
    },
    fare: '',
  },
  'd2-s4': {
    mode: 'walk',
    minutes: 8,
    meters: 550,
    route: {
      ja: '',
      zh: '',
      en: '',
    },
    fare: '',
  },
  'd2-s5': {
    mode: 'taxi',
    minutes: 25,
    meters: 0,
    route: {
      ja: '嵐山 → 金閣寺',
      zh: '岚山 → 金阁寺',
      en: 'Arashiyama → Kinkaku-ji',
    },
    fare: '≈¥2,400',
  },
  'd2-s6': {
    mode: 'bus',
    minutes: 40,
    meters: 0,
    route: {
      ja: '市バス205系統 金閣寺道 → 四条河原町',
      zh: '市巴士205路 金阁寺道 → 四条河原町',
      en: 'City Bus 205  Kinkakuji-michi → Shijo-Kawaramachi',
    },
    fare: '¥230',
  },
  'd2-s7': {
    mode: 'walk',
    minutes: 8,
    meters: 600,
    route: {
      ja: '高瀬川沿い',
      zh: '沿高濑川',
      en: 'Along the Takase River',
    },
    fare: '',
  },
  'd3-s2': {
    mode: 'train',
    minutes: 20,
    meters: 0,
    route: {
      ja: '地下鉄東西線 三条京阪 → 蹴上、下車後 徒歩10分',
      zh: '地铁东西线 三条京阪 → 蹴上，下车后步行10分钟',
      en: 'Subway Tozai Line  Sanjo-Keihan → Keage, then walk 10 min',
    },
    fare: '¥220',
  },
  'd3-s3': {
    mode: 'walk',
    minutes: 15,
    meters: 1000,
    route: {
      ja: '哲学の道を北へ',
      zh: '沿哲学之道向北',
      en: "Philosopher's Path, heading north",
    },
    fare: '',
  },
  'd3-s4': {
    mode: 'taxi',
    minutes: 30,
    meters: 0,
    route: {
      ja: '旅館経由で荷物を回収',
      zh: '经旅馆取行李',
      en: 'Via the ryokan to collect bags',
    },
    fare: '≈¥3,000',
  },
  'd3-s5': {
    mode: 'walk',
    minutes: 5,
    meters: 300,
    route: {
      ja: '',
      zh: '',
      en: '',
    },
    fare: '',
  },
}
