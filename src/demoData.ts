import type {
  Category,
  Currency,
  Day,
  Expense,
  Lang,
  Member,
  SplitMode,
  Stop,
  Trip,
} from './types'
import { demoLegs } from './demoLegs'
import { uid } from './utils/format'

type L = { ja: string; zh: string; en: string }

interface LocalizedFood {
  id: string
  name: L
  price: string
  dish: L
}

interface LocalizedStop {
  id: string
  category: Category
  title: L
  start: string
  end: string
  /** English place name used to build the Google Maps link. */
  place: string
  hours: string
  fee: string
  notes: L
  food: LocalizedFood[]
}

interface LocalizedDay {
  id: string
  date: string
  title: L
  stops: LocalizedStop[]
}

interface LocalizedExpense {
  id: string
  title: L
  amount: number
  currency: Currency
  payerId: string
  date: string
  mode: SplitMode
  participants: string[]
  custom: Record<string, number>
}

const NONE: L = { ja: '', zh: '', en: '' }

const mapUrlFor = (place: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place} Kyoto`)}`

const tripTitle: L = {
  ja: '京都 2泊3日 友人旅',
  zh: '京都三天两夜好友之旅',
  en: 'Kyoto: 3 Days, 2 Nights with Friends',
}

const tripDestination: L = {
  ja: '京都',
  zh: '京都',
  en: 'Kyoto',
}

const members: Member[] = [
  { id: 'm-aoi', name: 'Aoi' },
  { id: 'm-ken', name: 'Ken' },
  { id: 'm-ren', name: 'Ren' },
]

const rates: Record<Currency, number> = { JPY: 1, CNY: 21, USD: 152 }

const demoDays: LocalizedDay[] = [
  {
    id: 'd1',
    date: '2026-04-08',
    title: { ja: '到着と東山', zh: '抵达与东山', en: 'Arrival and Higashiyama' },
    stops: [
      {
        id: 'd1-s1',
        category: 'transit',
        title: { ja: '京都駅に到着', zh: '抵达京都站', en: 'Arrive at Kyoto Station' },
        start: '10:00',
        end: '10:20',
        place: 'Kyoto Station',
        hours: '',
        fee: '',
        notes: {
          ja: '新幹線中央口で待ち合わせ。',
          zh: '在新干线中央口集合。',
          en: 'Meet at the Shinkansen central gate.',
        },
        food: [],
      },
      {
        id: 'd1-s2',
        category: 'stay',
        title: {
          ja: '祇園の宿に荷物を預ける',
          zh: '在祇园旅馆寄存行李',
          en: 'Drop bags at the Gion ryokan',
        },
        start: '10:45',
        end: '11:15',
        place: 'Gion',
        hours: '15:00–11:00',
        fee: '',
        notes: {
          ja: 'チェックインは15時から。荷物はフロントで預かってもらえる。',
          zh: '15点开始办理入住，行李可寄存在前台。',
          en: 'Check-in opens at 15:00; the front desk holds bags until then.',
        },
        food: [],
      },
      {
        id: 'd1-s3',
        category: 'sight',
        title: { ja: '伏見稲荷大社', zh: '伏见稻荷大社', en: 'Fushimi Inari Taisha' },
        start: '11:45',
        end: '13:15',
        place: 'Fushimi Inari Taisha',
        hours: '24h',
        fee: 'Free',
        notes: {
          ja: '四ツ辻で折り返す（往復約1時間）。\n山頂まで一周すると2〜3時間かかる。',
          zh: '走到四之辻折返（往返约1小时）。\n绕行至山顶约需2～3小时。',
          en: 'Turn back at Yotsutsuji (about 1 h round trip).\nThe full loop to the summit takes 2–3 h.',
        },
        food: [
          {
            id: 'f1',
            name: { ja: '祢ざめ家', zh: '祢ざめ家', en: 'Nezameya' },
            price: '¥1,300',
            dish: { ja: 'いなり寿司ときつねうどん', zh: '稻荷寿司与狐狸乌冬', en: 'Inari sushi and kitsune udon' },
          },
          {
            id: 'f2',
            name: { ja: 'Vermillion Cafe', zh: 'Vermillion Cafe', en: 'Vermillion Cafe' },
            price: '¥800',
            dish: { ja: 'エスプレッソと焼き菓子', zh: '意式浓缩与烘焙点心', en: 'Espresso and pastries' },
          },
        ],
      },
      {
        id: 'd1-s4',
        category: 'food',
        title: { ja: '伏見でランチ', zh: '伏见午餐', en: 'Lunch near Fushimi' },
        start: '13:30',
        end: '14:30',
        place: 'Fushimi',
        hours: '11:00–15:00',
        fee: '',
        notes: {
          ja: '参道の店は混むので、駅側へ少し歩く。',
          zh: '参道上的店很挤，可往车站方向走一段。',
          en: 'The approach is crowded; walk a little toward the station side.',
        },
        food: [],
      },
      {
        id: 'd1-s5',
        category: 'sight',
        title: { ja: '清水寺', zh: '清水寺', en: 'Kiyomizu-dera' },
        start: '15:00',
        end: '16:30',
        place: 'Kiyomizu-dera',
        hours: '06:00–18:00',
        fee: '¥500',
        notes: {
          ja: '境内は坂と石段が多い。',
          zh: '境内坡道和石阶较多。',
          en: 'The grounds are hilly, with many stone steps.',
        },
        food: [
          {
            id: 'f3',
            name: { ja: '奥丹 清水', zh: '奥丹 清水店', en: 'Okutan Kiyomizu' },
            price: '¥4,000',
            dish: { ja: '湯豆腐', zh: '汤豆腐', en: 'Yudofu' },
          },
        ],
      },
      {
        id: 'd1-s6',
        category: 'sight',
        title: {
          ja: '三年坂・二年坂を歩く',
          zh: '漫步三年坂与二年坂',
          en: 'Walk Sannenzaka and Ninenzaka',
        },
        start: '16:40',
        end: '17:30',
        place: 'Sannenzaka',
        hours: '24h',
        fee: 'Free',
        notes: {
          ja: '石畳の坂道。日が落ちると暗くなるので足元に注意。',
          zh: '石板坡道，日落后光线变暗，注意脚下。',
          en: 'Stone-paved slopes; it gets dark quickly after sunset.',
        },
        food: [],
      },
      {
        id: 'd1-s7',
        category: 'food',
        title: { ja: '祇園で夕食', zh: '祇园晚餐', en: 'Dinner in Gion' },
        start: '18:30',
        end: '20:00',
        place: 'Gion',
        hours: '17:30–22:00',
        fee: '',
        notes: {
          ja: '要予約。\n祇園の私道での写真撮影は禁止。',
          zh: '需提前预约。\n祇园的私家小巷禁止拍照。',
          en: 'Reservation required.\nPhotography in Gion private alleys is forbidden.',
        },
        food: [],
      },
    ],
  },
  {
    id: 'd2',
    date: '2026-04-09',
    title: { ja: '嵐山と洛北', zh: '岚山与洛北', en: 'Arashiyama and the North-West' },
    stops: [
      {
        id: 'd2-s1',
        category: 'transit',
        title: {
          ja: 'JR嵯峨野線で嵯峨嵐山へ',
          zh: '乘JR嵯峨野线前往嵯峨岚山',
          en: 'JR Sagano Line to Saga-Arashiyama',
        },
        start: '08:00',
        end: '08:25',
        place: 'Saga-Arashiyama Station',
        hours: '',
        fee: '¥240',
        notes: {
          ja: '快速は止まらないことがあるので普通列車で。',
          zh: '快速列车有时不停靠，请乘坐普通列车。',
          en: 'Some rapid trains skip this stop; take a local.',
        },
        food: [],
      },
      {
        id: 'd2-s2',
        category: 'sight',
        title: { ja: '天龍寺', zh: '天龙寺', en: 'Tenryu-ji' },
        start: '08:45',
        end: '09:45',
        place: 'Tenryu-ji',
        hours: '08:30–17:00',
        fee: '¥500',
        notes: NONE,
        food: [
          {
            id: 'f4',
            name: { ja: '嵐山 よしむら', zh: '岚山 吉村', en: 'Arashiyama Yoshimura' },
            price: '¥1,800',
            dish: { ja: '天ざるそば', zh: '天妇罗冷荞麦面', en: 'Tempura zaru soba' },
          },
        ],
      },
      {
        id: 'd2-s3',
        category: 'sight',
        title: { ja: '竹林の小径', zh: '竹林小径', en: 'Bamboo Grove' },
        start: '09:50',
        end: '10:30',
        place: 'Arashiyama Bamboo Grove',
        hours: '24h',
        fee: 'Free',
        notes: {
          ja: '三脚は禁止。朝でも人が多いので譲り合って歩く。',
          zh: '禁止使用三脚架。早晨人也不少，请互相礼让。',
          en: 'No tripods.\nIt is busy even in the morning, so keep walking.',
        },
        food: [],
      },
      {
        id: 'd2-s4',
        category: 'food',
        title: { ja: '湯どうふの昼食', zh: '汤豆腐午餐', en: 'Yudofu lunch' },
        start: '11:30',
        end: '12:30',
        place: 'Arashiyama',
        hours: '11:00–17:00',
        fee: '',
        notes: {
          ja: '現金のみの店が多い。',
          zh: '多数店铺只收现金。',
          en: 'Many shops are cash only.',
        },
        food: [],
      },
      {
        id: 'd2-s5',
        category: 'sight',
        title: { ja: '金閣寺', zh: '金阁寺', en: 'Kinkaku-ji' },
        start: '14:00',
        end: '15:00',
        place: 'Kinkaku-ji',
        hours: '09:00–17:00',
        fee: '¥500',
        notes: NONE,
        food: [],
      },
      {
        id: 'd2-s6',
        category: 'food',
        title: { ja: '錦市場', zh: '锦市场', en: 'Nishiki Market' },
        start: '16:00',
        end: '17:15',
        place: 'Nishiki Market',
        hours: '10:00–17:00',
        fee: '',
        notes: {
          ja: '食べ歩きはせず、店先で立って食べる。\n多くは17時ごろ閉まる。',
          zh: '不要边走边吃，请站在店前食用。\n多数店铺17点左右关门。',
          en: 'Do not eat while walking; stand by the stall.\nMost shops close around 17:00.',
        },
        food: [],
      },
      {
        id: 'd2-s7',
        category: 'food',
        title: { ja: '居酒屋で夕食', zh: '居酒屋晚餐', en: 'Dinner at an izakaya' },
        start: '18:30',
        end: '20:30',
        place: 'Kiyamachi',
        hours: '17:00–23:00',
        fee: '',
        notes: NONE,
        food: [],
      },
    ],
  },
  {
    id: 'd3',
    date: '2026-04-10',
    title: { ja: '出発', zh: '出发', en: 'Departure' },
    stops: [
      {
        id: 'd3-s1',
        category: 'stay',
        title: { ja: 'チェックアウトと荷物預かり', zh: '退房并寄存行李', en: 'Check out and leave bags' },
        start: '08:00',
        end: '08:20',
        place: 'Gion',
        hours: '07:00–11:00',
        fee: '',
        notes: {
          ja: '帰りの列車まで宿で預かってもらう。',
          zh: '行李寄存在旅馆直到返程列车出发。',
          en: 'The ryokan holds the bags until the return train.',
        },
        food: [],
      },
      {
        id: 'd3-s2',
        category: 'sight',
        title: { ja: '南禅寺と哲学の道', zh: '南禅寺与哲学之道', en: "Nanzen-ji and the Philosopher's Path" },
        start: '08:50',
        end: '10:20',
        place: 'Nanzen-ji',
        hours: '08:30–17:00',
        fee: '¥500',
        notes: {
          ja: '水路閣は10分ほどで見学できる。\n哲学の道は南から北へ歩く。',
          zh: '水路阁约10分钟即可看完。\n哲学之道由南向北步行。',
          en: "The aqueduct takes about 10 minutes.\nWalk the Philosopher's Path from south to north.",
        },
        food: [
          {
            id: 'f5',
            name: { ja: 'ブルーボトルコーヒー 京都カフェ', zh: '蓝瓶咖啡 京都店', en: 'Blue Bottle Coffee Kyoto' },
            price: '¥800',
            dish: { ja: 'ドリップコーヒー', zh: '手冲咖啡', en: 'Pour-over coffee' },
          },
        ],
      },
      {
        id: 'd3-s3',
        category: 'food',
        title: {
          ja: '哲学の道でコーヒー休憩',
          zh: '在哲学之道喝咖啡休息',
          en: "Coffee break on the Philosopher's Path",
        },
        start: '10:40',
        end: '11:20',
        place: "Philosopher's Path",
        hours: '09:00–18:00',
        fee: '',
        notes: NONE,
        food: [],
      },
      {
        id: 'd3-s4',
        category: 'sight',
        title: {
          ja: '京都駅で土産を買う',
          zh: '在京都站买土特产',
          en: 'Souvenir shopping at Kyoto Station',
        },
        start: '12:10',
        end: '13:10',
        place: 'Kyoto Station',
        hours: '10:00–20:00',
        fee: '',
        notes: {
          ja: '伊勢丹の地下と駅ビルの土産店を見て回る。',
          zh: '逛伊势丹地下与车站大楼的土特产店。',
          en: 'Browse the Isetan basement and the station building shops.',
        },
        food: [],
      },
      {
        id: 'd3-s5',
        category: 'transit',
        title: { ja: 'はるか／新幹線で出発', zh: '乘遥号／新干线离开', en: 'Depart by Haruka or Shinkansen' },
        start: '13:40',
        end: '14:10',
        place: 'Kyoto Station',
        hours: '',
        fee: '',
        notes: {
          ja: '指定席は前日までに確保しておく。',
          zh: '请提前一天订好对号座。',
          en: 'Reserve a seat by the day before.',
        },
        food: [],
      },
    ],
  },
]

const demoExpenses: LocalizedExpense[] = [
  {
    id: 'e1',
    title: { ja: '旅館 2泊（3人）', zh: '旅馆两晚（3人）', en: 'Ryokan, 2 nights (3 people)' },
    amount: 54000,
    currency: 'JPY',
    payerId: 'm-aoi',
    date: '2026-04-08',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e2',
    title: {
      ja: '拝観料（清水寺・金閣寺）',
      zh: '门票（清水寺、金阁寺）',
      en: 'Admission (Kiyomizu-dera, Kinkaku-ji)',
    },
    amount: 2000,
    currency: 'JPY',
    payerId: 'm-ken',
    date: '2026-04-09',
    mode: 'selected',
    participants: ['m-aoi', 'm-ken'],
    custom: {},
  },
  {
    id: 'e3',
    title: { ja: '祇園の夕食', zh: '祇园晚餐', en: 'Dinner in Gion' },
    amount: 18600,
    currency: 'JPY',
    payerId: 'm-ren',
    date: '2026-04-08',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e4',
    title: { ja: '伏見のランチ', zh: '伏见午餐', en: 'Lunch near Fushimi' },
    amount: 4500,
    currency: 'JPY',
    payerId: 'm-ken',
    date: '2026-04-08',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e5',
    title: { ja: 'ICOCAチャージ（3人分）', zh: 'ICOCA充值（3人）', en: 'ICOCA top-up (3 people)' },
    amount: 9000,
    currency: 'JPY',
    payerId: 'm-aoi',
    date: '2026-04-09',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e6',
    title: { ja: '金閣寺までのタクシー', zh: '前往金阁寺的出租车', en: 'Taxi to Kinkaku-ji' },
    amount: 2400,
    currency: 'JPY',
    payerId: 'm-ren',
    date: '2026-04-09',
    mode: 'custom',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: { 'm-aoi': 1000, 'm-ken': 800, 'm-ren': 600 },
  },
  {
    id: 'e7',
    title: {
      ja: '京都駅で土産（Alipay）',
      zh: '京都站土特产（支付宝）',
      en: 'Souvenirs at Kyoto Station (Alipay)',
    },
    amount: 168,
    currency: 'CNY',
    payerId: 'm-aoi',
    date: '2026-04-10',
    mode: 'selected',
    participants: ['m-aoi', 'm-ren'],
    custom: {},
  },
  {
    id: 'e8',
    title: { ja: 'eSIM（3人分）', zh: 'eSIM（3人）', en: 'eSIM (3 people)' },
    amount: 12,
    currency: 'USD',
    payerId: 'm-ken',
    date: '2026-04-08',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e9',
    title: { ja: '居酒屋の夕食', zh: '居酒屋晚餐', en: 'Dinner at the izakaya' },
    amount: 12800,
    currency: 'JPY',
    payerId: 'm-aoi',
    date: '2026-04-09',
    mode: 'equal',
    participants: ['m-aoi', 'm-ken', 'm-ren'],
    custom: {},
  },
  {
    id: 'e10',
    title: { ja: '錦市場の食べ歩き', zh: '锦市场小吃', en: 'Nishiki Market snacks' },
    amount: 2400,
    currency: 'JPY',
    payerId: 'm-ken',
    date: '2026-04-09',
    mode: 'selected',
    participants: ['m-ken', 'm-ren'],
    custom: {},
  },
]

const demoPacking: L[] = [
  { ja: 'パスポート', zh: '护照', en: 'Passport' },
  { ja: 'ICカード（ICOCA）', zh: '交通卡（ICOCA）', en: 'IC card (ICOCA)' },
  { ja: '現金と小銭入れ', zh: '现金和零钱包', en: 'Cash and a coin purse' },
  { ja: '電源プラグ変換アダプター', zh: '电源转换插头', en: 'Power plug adapter' },
  { ja: '歩きやすい靴', zh: '舒适的鞋', en: 'Comfortable shoes' },
  { ja: '折りたたみ傘', zh: '折叠伞', en: 'Folding umbrella' },
  { ja: '薄手の上着', zh: '薄外套', en: 'Light jacket' },
  { ja: '水筒', zh: '水壶', en: 'Water bottle' },
  { ja: 'モバイルバッテリー', zh: '充电宝', en: 'Portable charger' },
  { ja: 'ハンカチとタオル', zh: '手帕和毛巾', en: 'Handkerchief and towel' },
  { ja: '日焼け止め', zh: '防晒霜', en: 'Sunscreen' },
  { ja: '小さなリュック', zh: '小背包', en: 'Small backpack' },
]

/** Returns the demo trip rendered in the requested language. */
export function getDemoTrip(lang: Lang): Trip {
  const t = (value: L): string => value[lang]

  const toStop = (stop: LocalizedStop): Stop => ({
    id: stop.id,
    leg: demoLegs[stop.id] ? { ...demoLegs[stop.id], route: t(demoLegs[stop.id].route) } : undefined,
    category: stop.category,
    title: t(stop.title),
    start: stop.start,
    end: stop.end,
    mapUrl: mapUrlFor(stop.place),
    hours: stop.hours,
    fee: stop.fee,
    notes: t(stop.notes),
    food: stop.food.map((note) => ({
      id: note.id,
      name: t(note.name),
      price: note.price,
      dish: t(note.dish),
    })),
  })

  const days: Day[] = demoDays.map((day) => ({
    id: day.id,
    date: day.date,
    title: t(day.title),
    stops: day.stops.map(toStop),
  }))

  const expenses: Expense[] = demoExpenses.map((expense) => ({
    id: expense.id,
    title: t(expense.title),
    amount: expense.amount,
    currency: expense.currency,
    payerId: expense.payerId,
    date: expense.date,
    mode: expense.mode,
    participants: [...expense.participants],
    custom: { ...expense.custom },
  }))

  return {
    title: t(tripTitle),
    destination: t(tripDestination),
    days,
    members: members.map((member) => ({ id: member.id, name: member.name })),
    expenses,
    rates: { ...rates },
    packing: demoPacking.map(t),
  }
}

/** An empty trip: a single day dated today, with no stops, members, expenses or photos. */
export function getBlankTrip(): Trip {
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return {
    title: '',
    destination: '',
    days: [{ id: uid('d'), date: today, title: '', stops: [] }],
    members: [],
    expenses: [],
    rates: { ...rates },
    packing: [],
  }
}
