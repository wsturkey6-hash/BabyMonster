/**
 * 兒童預防接種時程。
 *
 * 公費：衛生福利部疾病管制署「現行兒童預防接種時程表（兒童常規疫苗）」11401 版（114 年 1 月）
 *       https://www.cdc.gov.tw/Category/Page/TxRW-x3WzvPhvEtxM628GA
 * 自費：SIMBA「新生兒疫苗接種時程表（公費＋自費）」2026.03 版
 *       https://shop.simba.com.tw/Article/Detail/104741
 * 兩份資料的公費欄位互相核對過，月齡與劑次一致。
 *
 * 公費與自費掛在「劑次」而不是「疫苗」上：水痘第一劑公費、第二劑自費，
 * 同一支疫苗的不同劑次可能分屬不同給付方式。
 *
 * 輪狀病毒與腸病毒71型有多個廠牌、劑數不同：Vaccine.doses 只放各廠牌共同的第一劑，
 * 選了廠牌（存在寶寶資料的 vaccineBrands）之後才用該廠牌的完整劑次，見 dosesFor。
 * 廠牌劑次依食藥署核准仿單：
 *   羅特律 Rotarix、輪達停 RotaTeq；恩穩健 Envacgen（衛部菌疫製字第000152號）、
 *   安拓伏 EnVAX-A71（衛部菌疫製字第000149號）。
 * B型流行性腦脊髓膜炎只有必思諾 Bexsero 一個廠牌，直接用 2+1 時程（基礎兩劑＋滿 1 歲後追加一劑）。
 * id 維持 'meningococcal'，舊的接種紀錄才對得上。
 *
 * 肺炎鏈球菌用同一套機制選價數，沒選時預設（defaultBrand）前兩劑公費 13 價、後兩劑自費 20 價的四劑計畫
 * （使用者的醫院建議）。20 價依沛兒20 仿單採 3+1 共四劑，也允許由 13 價中途轉換。
 * id 維持 'pcv13'，理由同上。
 * RSV 單株抗體排在滿 6 個月（使用者指定；依產品與季節可更早施打，寫在 note）。
 *
 * 時程會不定期調整，更新時請一併更新 SCHEDULE_SOURCES。
 */
import type { BrandedVaccineId, VaccineBrands } from 'shared/validateEntity';

export type { VaccineBrands };

export type Funding = 'public' | 'self';

export const FUNDING_NAMES: Record<Funding, string> = {
  public: '公費',
  self: '自費',
};

export interface VaccineDose {
  label: string; // 第一劑 / 一劑
  ageMonths: number; // 接種月齡；0 代表出生 24 小時內
  funding: Funding;
  /** 同一支疫苗各劑可能打不同產品時，標示這一劑打的是什麼（13價／20價）。 */
  product?: string;
}

export interface VaccineBrand {
  id: string;
  name: string;
  maker: string;
  doses: VaccineDose[];
  note?: string;
}

/** 每個有廠牌的疫苗，各廠牌的 id 都必須在 shared 的 VACCINE_BRAND_OPTIONS 裡（型別強制，tsc 會擋）。 */
type BrandList<K extends BrandedVaccineId> = (VaccineBrand & { id: NonNullable<VaccineBrands[K]> })[];

export interface Vaccine {
  id: string;
  name: string;
  en: string;
  /** 點疫苗名稱時跳出的說明，2–3 句。 */
  description: string;
  /** 有 brands 時是未選廠牌所顯示的劑次：各廠牌共同的第一劑；有 defaultBrand 時就是它的劑次。 */
  doses: VaccineDose[];
  /** 劑數依廠牌而不同的疫苗才有。 */
  brands?: VaccineBrand[];
  /** 沒選時視為選了這個；省略代表一定要使用者自己選。 */
  defaultBrand?: string;
  /** brands 選的是什麼，畫面用字；省略時是「廠牌」。 */
  brandTerm?: string;
  /** 每年接種這類無法用單一月齡表達的補充說明。 */
  recurring?: string;
  note?: string;
}

export const SCHEDULE_SOURCES = {
  public: '疾管署 11401 版（114 年 1 月）',
  self: 'SIMBA 新生兒疫苗接種時程表 2026.03 版',
};

/** 滿 5 歲至入國小前，時程表最後一格。 */
const PRESCHOOL = 60;

const pub = (label: string, ageMonths: number): VaccineDose => ({ label, ageMonths, funding: 'public' });
const self = (label: string, ageMonths: number): VaccineDose => ({ label, ageMonths, funding: 'self' });

const ROTAVIRUS_BRANDS: BrandList<'rotavirus'> = [
  {
    id: 'rotarix',
    name: '羅特律',
    maker: 'GSK Rotarix',
    doses: [self('第一劑', 2), self('第二劑', 4)],
    note: '最遲須在出生 24 週內完成',
  },
  {
    id: 'rotateq',
    name: '輪達停',
    maker: 'MSD RotaTeq',
    doses: [self('第一劑', 2), self('第二劑', 4), self('第三劑', 6)],
    note: '第三劑不得晚於 32 週齡',
  },
];

const EV71_BRANDS: BrandList<'ev71'> = [
  {
    id: 'envacgen',
    name: '恩穩健',
    maker: '高端疫苗 Envacgen',
    doses: [self('第一劑', 2), self('第二劑', 4), self('追加劑', 14)],
    note: '兩劑間隔 56 天；第一劑未滿 2 歲接種者，於第一劑後一年追加一劑',
  },
  {
    id: 'envax',
    name: '安拓伏',
    maker: '安特羅生技 EnVAX-A71',
    doses: [self('第一劑', 2), self('第二劑', 3)],
    note: '兩劑間隔 28 天（時程表以滿 3 個月標示）；仿單載明是否需要追加尚未確立',
  },
];

const pcv13 = (label: string, ageMonths: number): VaccineDose => ({ ...pub(label, ageMonths), product: '13價' });
const pcv20 = (label: string, ageMonths: number): VaccineDose => ({ ...self(label, ageMonths), product: '20價' });

const PCV_MIXED_DOSES: VaccineDose[] = [
  pcv13('第一劑', 2), pcv13('第二劑', 4), pcv20('第三劑', 6), pcv20('第四劑', 12),
];

const PCV_BRANDS: BrandList<'pcv13'> = [
  {
    id: 'pcv13-pcv20',
    name: '13＋20價',
    maker: '前兩劑公費 13 價、後兩劑自費 20 價',
    doses: PCV_MIXED_DOSES,
  },
  {
    id: 'pcv13',
    name: '13價',
    maker: '輝瑞 Prevenar 13',
    doses: [pcv13('第一劑', 2), pcv13('第二劑', 4), pcv13('第三劑', 12)],
    note: '公費常規疫苗',
  },
  {
    id: 'pcv20',
    name: '20價',
    maker: '輝瑞 Prevenar 20',
    doses: [pcv20('第一劑', 2), pcv20('第二劑', 4), pcv20('第三劑', 6), pcv20('第四劑', 12)],
    note: '涵蓋的血清型比 13 價多 7 種，需自費',
  },
];

export const VACCINES: Vaccine[] = [
  {
    id: 'hepb',
    name: 'B型肝炎疫苗',
    en: 'Hepatitis B',
    description:
      '預防B型肝炎病毒感染。台灣曾是B肝高盛行地區，新生兒按時接種能大幅降低變成帶原者的機會。帶原者成年後發生肝硬化、肝癌的風險明顯較高，所以第一劑安排在出生24小時內。',
    doses: [pub('第一劑', 0), pub('第二劑', 1), pub('第三劑', 6)],
  },
  {
    id: 'hbig',
    name: 'B型肝炎免疫球蛋白',
    en: 'HBIG',
    description:
      '這不是疫苗，而是現成的抗體。母親若是B型肝炎帶原者，寶寶出生24小時內施打可以立刻提供保護，再搭配B肝疫苗建立自己的長期免疫力。',
    doses: [self('第一劑', 0)],
    note: '母親為B型肝炎表面抗原陽性之新生兒可公費施打',
  },
  {
    id: 'dtap-hib-ipv',
    name: '五合一疫苗',
    en: 'DTaP-Hib-IPV',
    description:
      '一針同時預防白喉、破傷風、非細胞性百日咳、b型嗜血桿菌與小兒麻痺五種疾病。百日咳對未滿6個月的嬰兒特別危險，可能引起嚴重咳嗽甚至呼吸困難，按時接種很重要。',
    doses: [pub('第一劑', 2), pub('第二劑', 4), pub('第三劑', 6), pub('第四劑', 18)],
    note: '五合一與六合一可擇一施打',
  },
  {
    id: 'dtap-hib-ipv-hepb',
    name: '六合一疫苗',
    en: 'DTaP-Hib-IPV-HepB',
    description:
      '在五合一的基礎上再加入B型肝炎，一針預防六種疾病。可以和五合一擇一組合施打，好處是減少寶寶挨針的次數。',
    doses: [self('第一劑', 6), self('第二劑', 18)],
    note: '五合一與六合一可擇一施打',
  },
  {
    id: 'pcv13',
    name: '肺炎鏈球菌疫苗',
    en: 'Pneumococcal conjugate (PCV)',
    description:
      '預防肺炎鏈球菌引起的侵襲性感染，包括腦膜炎、菌血症與肺炎。兩歲以下幼兒免疫力尚未成熟，是重症的高危險群。13價為公費，20價需自費但涵蓋更多型別；可以前兩劑打13價、後兩劑改打20價。',
    doses: PCV_MIXED_DOSES,
    brands: PCV_BRANDS,
    defaultBrand: 'pcv13-pcv20',
    brandTerm: '價數',
  },
  {
    id: 'rotavirus',
    name: '輪狀病毒疫苗',
    en: 'Rotavirus',
    description:
      '口服疫苗，預防輪狀病毒引起的嚴重腹瀉與嘔吐。輪狀病毒是嬰幼兒因腹瀉住院最常見的原因，脫水對小寶寶相當危險。市面上有2劑型與3劑型兩種，無優劣之分。',
    doses: [self('第一劑', 2)],
    brands: ROTAVIRUS_BRANDS,
    note: '2劑型與3劑型不同廠牌不可混打；部分縣市有補助',
  },
  {
    id: 'meningococcal',
    name: 'B型流行性腦脊髓膜炎疫苗',
    en: 'Meningococcal B',
    description:
      '預防B型腦膜炎雙球菌感染。這種細菌可能引起猛爆性敗血症或腦膜炎，病程進展非常快，短時間內就可能危及生命。滿2個月起就可以接種。',
    doses: [self('第一劑', 2), self('第二劑', 4), self('追加劑', 12)],
    note: '廠牌為必思諾（GSK Bexsero）。基礎兩劑間隔至少 2 個月；追加劑於滿 1 歲後接種，與第二劑間隔至少 6 個月。較晚開始接種時程不同，請諮詢小兒科醫師',
  },
  {
    id: 'ev71',
    name: '腸病毒71型疫苗',
    en: 'Enterovirus 71',
    description:
      '預防腸病毒71型。這一型腸病毒最容易引起重症，可能侵犯腦幹造成神經系統併發症。滿2個月起就可以接種。',
    doses: [self('第一劑', 2)],
    brands: EV71_BRANDS,
    note: '兩個廠牌劑數與間隔不同，不建議混打',
  },
  {
    id: 'rsv-mab',
    name: 'RSV單株抗體',
    en: 'RSV monoclonal antibody',
    description:
      '預防呼吸道融合病毒（RSV）引起的細支氣管炎與肺炎。這不是疫苗，而是現成的抗體，施打後很快就有保護力，但會隨時間消退。RSV是嬰兒因下呼吸道感染住院的常見原因，月齡越小越容易變成重症。',
    doses: [self('一劑', 6)],
    note: '長效型單株抗體出生後即可施打，不必等到滿 6 個月，時機與劑量請諮詢小兒科醫師。部分早產兒與先天性心臟病嬰兒有健保給付',
  },
  {
    id: 'bcg',
    name: '卡介苗',
    en: 'BCG',
    description:
      '預防結核病，特別是嬰幼兒容易發生的結核性腦膜炎與粟粒性結核這類重症。接種部位會經歷紅腫、化膿再結痂的過程，最後留下小疤痕，這是正常反應。',
    doses: [pub('一劑', 5)],
    note: '建議接種時間為出生滿 5–8 個月，施打前建議提前預約',
  },
  {
    id: 'flu',
    name: '流感疫苗',
    en: 'Influenza',
    description:
      '預防季節性流感。因為每年流行的病毒株會改變，保護力也會隨時間下降，所以需要每年接種。滿6個月就可以開始打。',
    doses: [pub('第一劑', 6), pub('第二劑', 7)],
    recurring: '之後每年十月起接種一劑',
    note: '未滿9歲初次接種，需隔四週接種第二劑',
  },
  {
    id: 'mmr',
    name: '麻疹腮腺炎德國麻疹混合疫苗',
    en: 'MMR',
    description:
      '一針預防麻疹、腮腺炎與德國麻疹。麻疹傳染力極強，可能併發肺炎或腦炎；德國麻疹若由孕婦感染，還可能造成胎兒先天缺陷。',
    doses: [pub('第一劑', 12), pub('第二劑', PRESCHOOL)],
  },
  {
    id: 'varicella',
    name: '水痘疫苗',
    en: 'Varicella',
    description:
      '預防水痘。水痘傳染力很強，多數孩子症狀輕微，但可能併發皮膚細菌感染、肺炎或腦炎。接種後即使仍感染，症狀通常也會輕很多。',
    doses: [pub('第一劑', 12), self('第二劑', PRESCHOOL)],
  },
  {
    id: 'je',
    name: '活性減毒嵌合型日本腦炎疫苗',
    en: 'Japanese encephalitis',
    description:
      '預防日本腦炎，一種經由三斑家蚊叮咬傳播的病毒性腦炎。發病後可能留下長期的神經系統後遺症，而且沒有特效藥可以治療，接種疫苗是主要的預防方式。',
    doses: [pub('第一劑', 15), pub('第二劑', 27)],
    note: '兩劑間隔 12 個月',
  },
  {
    id: 'hepa',
    name: 'A型肝炎疫苗',
    en: 'Hepatitis A',
    description:
      '預防經由飲食傳染的A型肝炎。幼兒感染後常常沒有明顯症狀，卻可能把病毒傳染給家裡的大人，而成人發病的症狀通常嚴重得多。',
    doses: [pub('第一劑', 18), pub('第二劑', 27)],
    note: '兩劑需間隔六個月；公費對象為民國 106 年 1 月 1 日（含）以後出生的幼兒',
  },
  {
    id: 'dtap-ipv',
    name: '四合一疫苗',
    en: 'DTaP-IPV',
    description:
      '學齡前的加強劑，再次提升白喉、破傷風、百日咳與小兒麻痺的保護力。銜接即將進入小學的團體生活，避免保護力在學齡期下降。',
    doses: [pub('第一劑', PRESCHOOL)],
  },
];

/** 寶寶為這支疫苗選的廠牌；沒選或存的 id 不認得時用 defaultBrand，沒有預設就回傳 undefined。 */
export function chosenBrand(vaccine: Vaccine, brands: VaccineBrands = {}): VaccineBrand | undefined {
  if (!vaccine.brands) return undefined;
  const id = (brands as Record<string, string | undefined>)[vaccine.id];
  return (
    vaccine.brands.find((b) => b.id === id) ?? vaccine.brands.find((b) => b.id === vaccine.defaultBrand)
  );
}

/** 這支疫苗目前要顯示的劑次：選了廠牌用廠牌的，否則用 vaccine.doses。 */
export function dosesFor(vaccine: Vaccine, brands: VaccineBrands = {}): VaccineDose[] {
  return chosenBrand(vaccine, brands)?.doses ?? vaccine.doses;
}

/** 總劑數；有廠牌但還沒選時回傳 null（劑數未定）。 */
export function doseCount(vaccine: Vaccine, brands: VaccineBrands = {}): number | null {
  if (vaccine.brands && !chosenBrand(vaccine, brands)) return null;
  return dosesFor(vaccine, brands).length;
}

/** 這支疫苗選的是「廠牌」還是「價數」。 */
export function brandTermOf(vaccine: Vaccine): string {
  return vaccine.brandTerm ?? '廠牌';
}

/** 「第 2 劑／共 3 劑」，有標產品時再加「・20價」；劑數未定時「第 1 劑・尚未選廠牌」。 */
export function doseProgressLabel(vaccine: Vaccine, dose: VaccineDose, brands: VaccineBrands = {}): string {
  const i = dosesFor(vaccine, brands).indexOf(dose) + 1;
  const n = doseCount(vaccine, brands);
  if (n === null) return `第 ${i} 劑・尚未選${brandTermOf(vaccine)}`;
  return `第 ${i} 劑／共 ${n} 劑${dose.product ? `・${dose.product}` : ''}`;
}

export function ageMonthsLabel(ageMonths: number): string {
  if (ageMonths === 0) return '出生 24 小時內';
  if (ageMonths >= PRESCHOOL) return '滿 5 歲至入國小前';
  if (ageMonths >= 12 && ageMonths % 12 === 0) return `滿 ${ageMonths / 12} 歲`;
  if (ageMonths > 12) return `滿 ${Math.floor(ageMonths / 12)} 歲 ${ageMonths % 12} 個月`;
  return `滿 ${ageMonths} 個月`;
}

/** 把時間戳切到當地日期的 00:00。日期比較一律先過這一層，避免時分秒影響結果。 */
export function startOfDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** 出生日往後推 N 個月的日期（月底溢位由 Date 自行進位）。 */
export function doseDate(birthDate: number, ageMonths: number): number {
  const d = new Date(birthDate);
  return new Date(d.getFullYear(), d.getMonth() + ageMonths, d.getDate()).getTime();
}

export interface ScheduledDose {
  vaccine: Vaccine;
  dose: VaccineDose;
}

export interface Milestone {
  ageMonths: number;
  doses: ScheduledDose[];
  /** 同一個月齡內、劑次之間的接種間隔提醒。 */
  note?: string;
}

/** 同一次回診要打的疫苗彼此需要間隔時，註記在該月齡上。 */
const MILESTONE_NOTES: Record<number, string> = {
  12: '水痘第一劑與肺炎鏈球菌疫苗需間隔兩週',
};

/** 所有疫苗依接種月齡分組，由小到大；組內公費排在自費前面，其餘維持疫苗定義順序。 */
export function scheduleMilestones(vaccines: Vaccine[] = VACCINES, brands: VaccineBrands = {}): Milestone[] {
  const byAge = new Map<number, ScheduledDose[]>();
  for (const vaccine of vaccines) {
    for (const dose of dosesFor(vaccine, brands)) {
      const list = byAge.get(dose.ageMonths) ?? [];
      list.push({ vaccine, dose });
      byAge.set(dose.ageMonths, list);
    }
  }
  return [...byAge.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ageMonths, doses]) => ({
      ageMonths,
      doses: doses.sort((a, b) => Number(a.dose.funding === 'self') - Number(b.dose.funding === 'self')),
      ...(MILESTONE_NOTES[ageMonths] ? { note: MILESTONE_NOTES[ageMonths] } : {}),
    }));
}

/**
 * 最接近、還沒過的接種時間；全部都過了回傳 null。
 *
 * 邊界以「今天 00:00」切：接種日就是今天時仍算即將接種（顯示還有 0 天），
 * 早於今天才歸為逾期（見 vaccineLog.overdueDoses），兩者剛好接合、不留空隙。
 * isDone 回報某一劑是否已有施打紀錄；整組都打完的月齡直接跳過。
 */
export function nextMilestone(
  birthDate: number,
  now: number,
  vaccines: Vaccine[] = VACCINES,
  isDone: (d: ScheduledDose) => boolean = () => false,
  brands: VaccineBrands = {},
): Milestone | null {
  const today = startOfDay(now);
  return (
    scheduleMilestones(vaccines, brands).find(
      (m) => startOfDay(doseDate(birthDate, m.ageMonths)) >= today && !m.doses.every(isDone),
    ) ?? null
  );
}
