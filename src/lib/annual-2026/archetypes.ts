import type {
  AnnualActivityStats,
  AnnualArchetypeKey,
  AnnualDomainItem,
  AnnualPostsStats,
  AnnualReportTier,
  AnnualSocialStats,
} from "./types";

export interface ArchetypeMeta {
  key: AnnualArchetypeKey;
  name: string;
  tagline: string;
  symbol: string;
  auraColor: string;
  accentClass: string;
  fallbackEpitaph: string;
}

export const ARCHETYPE_CATALOG: Record<AnnualArchetypeKey, ArchetypeMeta> = {
  formula_poet: {
    key: "formula_poet",
    name: "公式诗人",
    tagline: "以符号为韵脚，在推导间写下秩序与诗意",
    symbol: "∑",
    auraColor: "rgba(251, 191, 36, 0.28)",
    accentClass: "text-amber-300",
    fallbackEpitaph:
      "这一年，你用严谨的符号语言描摹抽象世界的轮廓。每一次推导落笔，都是理性与美感并行的注脚。愿 2027 年，更多灵感在你笔尖凝结为优雅的定理与洞见。",
  },
  midnight_deriver: {
    key: "midnight_deriver",
    name: "深夜推导者",
    tagline: "当万籁俱寂，你的思绪正穿越最澄澈的星夜",
    symbol: "☾",
    auraColor: "rgba(129, 140, 248, 0.28)",
    accentClass: "text-indigo-300",
    fallbackEpitaph:
      "当城市熄灭喧嚣，你在午夜后的微光里独自求证。那些无人知晓的深夜时刻，正悄悄积蓄成你最坚固的思想地基。新的一年，愿星光常伴，也别忘了给自己留一段从容的梦。",
  },
  dawn_seeker: {
    key: "dawn_seeker",
    name: "破晓追光者",
    tagline: "在第一缕晨曦落下前，率先推开真理之窗",
    symbol: "☼",
    auraColor: "rgba(56, 189, 248, 0.28)",
    accentClass: "text-sky-300",
    fallbackEpitaph:
      "你偏爱在清晨最清醒的时刻开启探索，带着未经打扰的专注力走进 Scholarly。愿 2027 年的每一缕朝霞，都照亮你新近发现的命题与远方。",
  },
  answer_lighthouse: {
    key: "answer_lighthouse",
    name: "答疑灯塔",
    tagline: "在困惑的雾海里，为你与同行点亮清晰航标",
    symbol: "⌘",
    auraColor: "rgba(45, 212, 191, 0.28)",
    accentClass: "text-teal-300",
    fallbackEpitaph:
      "真正的学术从不是孤岛。你耐心拆解疑问、慷慨分享思路，成为许多同行眼中的灯塔。愿你的每一次真诚回应，都在新的一年收获更深远的回响。",
  },
  precision_craftsman: {
    key: "precision_craftsman",
    name: "精工铸造师",
    tagline: "不求喧哗高频，只以打磨到极致的品质立身",
    symbol: "◈",
    auraColor: "rgba(245, 158, 11, 0.28)",
    accentClass: "text-amber-200",
    fallbackEpitaph:
      "在匆忙的互联网洪流中，你始终坚持把每一篇论述打磨到澄明可靠。高水准的沉淀是最难得的稀缺品，愿 2027 年的你继续书写值得反复引用的经典。",
  },
  prolific_thinker: {
    key: "prolific_thinker",
    name: "高产思辨者",
    tagline: "笔耕不辍，让源源不断的思考汇成知识星河",
    symbol: "∫",
    auraColor: "rgba(251, 146, 60, 0.26)",
    accentClass: "text-orange-300",
    fallbackEpitaph:
      "这一年，你以惊人的创造力持续输出见解与笔记，在创世元年刻下清晰而丰沛的轨迹。愿这份热忱与自律，陪你走过下一个更加璀璨的求索之年。",
  },
  cross_domain_voyager: {
    key: "cross_domain_voyager",
    name: "跨界星航者",
    tagline: "不囿于单一边界，在学科交汇处捕捉新光",
    symbol: "✦",
    auraColor: "rgba(34, 211, 238, 0.28)",
    accentClass: "text-cyan-300",
    fallbackEpitaph:
      "你自由穿梭在多个领域之间，将看似遥远的概念彼此联结。最动人的突破往往诞生在学科边缘，愿 2027 年你的跨界航迹绘出更广阔的星图。",
  },
  resonance_patron: {
    key: "resonance_patron",
    name: "共振伯乐",
    tagline: "用每一次点赞与珍藏，温柔托举优质思想",
    symbol: "◎",
    auraColor: "rgba(244, 114, 182, 0.26)",
    accentClass: "text-pink-300",
    fallbackEpitaph:
      "好的社区离不开敏锐的鉴赏者与真诚的鼓励。你点亮的一颗颗星，让许多潜心创作的学者看见了自己的回音。愿 2027 年，你继续与好思想不期而遇。",
  },
  evergreen_watcher: {
    key: "evergreen_watcher",
    name: "常青守望者",
    tagline: "以长情与规律的节奏，陪伴学术家园生长",
    symbol: "∞",
    auraColor: "rgba(52, 211, 153, 0.26)",
    accentClass: "text-emerald-300",
    fallbackEpitaph:
      "相比短暂的迸发，持续的在场尤为珍贵。你用一次次规律的造访与驻足，见证了 Scholarly 从破土到成林的创世元年。愿新的一年，温暖常在，探索常新。",
  },
  gravity_core: {
    key: "gravity_core",
    name: "引力核心",
    tagline: "你的每一篇思考，都在社区中激起澄澈涟漪",
    symbol: "◉",
    auraColor: "rgba(192, 132, 252, 0.28)",
    accentClass: "text-purple-300",
    fallbackEpitaph:
      "真正有力量的观点自带引力。这一年，你的论述汇聚了来自四面八方的目光、掌声与讨论。愿 2027 年，你依旧保持独立与锋芒，引领更多精彩思辨。",
  },
  star_gatherer: {
    key: "star_gatherer",
    name: "星海拾贝者",
    tagline: "静心浏览与珍藏，在浩瀚知识间积累微光",
    symbol: "✧",
    auraColor: "rgba(125, 211, 252, 0.26)",
    accentClass: "text-sky-200",
    fallbackEpitaph:
      "每一次驻足阅读、每一次轻轻点赞，都是在为自己的思维仓库添砖加瓦。或许你的第一篇长文还在酝酿中，但思想的种子已然发芽，期待 2027 年听见你的声音。",
  },
  genesis_witness: {
    key: "genesis_witness",
    name: "元年见证者",
    tagline: "于 2026 创世元年相遇，共启无限可能的新章",
    symbol: "◇",
    auraColor: "rgba(167, 139, 250, 0.28)",
    accentClass: "text-violet-300",
    fallbackEpitaph:
      "公元 2026 是 Scholarly 启航的创世元年，能在此与你相遇本身便是值得铭记的坐标。一切伟大的学术旅程都始于一次好奇的停留，愿 2027 年与你共写第一行精彩。",
  },
};

export interface ArchetypeMatchInput {
  tier: AnnualReportTier;
  activity: AnnualActivityStats;
  posts: AnnualPostsStats;
  social: AnnualSocialStats;
  domains: AnnualDomainItem[];
  postPercentile: number;
}

export function determineTier(
  posts: AnnualPostsStats,
  social: AnnualSocialStats,
): AnnualReportTier {
  if (posts.post_count >= 1) {
    return "creator";
  }
  if (social.comments_written >= 1 || social.accepted_answers >= 1) {
    return "contributor";
  }
  return "explorer";
}

const ARCHETYPE_RULES: ReadonlyArray<{
  key: AnnualArchetypeKey;
  match: (input: ArchetypeMatchInput) => boolean;
}> = [
  {
    key: "formula_poet",
    match: ({ posts }) => posts.formula_count >= 25 && posts.post_count >= 2,
  },
  {
    key: "answer_lighthouse",
    match: ({ social }) =>
      social.accepted_answers >= 2 ||
      (social.comments_written >= 12 && social.comment_likes_received >= 8),
  },
  {
    key: "precision_craftsman",
    match: ({ posts }) => posts.post_count >= 4 && posts.avg_pqs >= 80,
  },
  {
    key: "prolific_thinker",
    match: ({ posts }) => posts.post_count >= 8 || posts.total_words >= 12_000,
  },
  {
    key: "gravity_core",
    match: ({ social, posts, postPercentile }) =>
      social.total_likes_received >= 40 ||
      (posts.post_count >= 2 && postPercentile >= 90),
  },
  {
    key: "midnight_deriver",
    match: ({ activity }) =>
      activity.total_events >= 8 && activity.night_share_percent >= 35,
  },
  {
    key: "dawn_seeker",
    match: ({ activity }) =>
      activity.total_events >= 8 && activity.dawn_share_percent >= 30,
  },
  {
    key: "cross_domain_voyager",
    match: ({ domains }) => domains.length >= 5,
  },
  {
    key: "evergreen_watcher",
    match: ({ activity }) =>
      activity.longest_streak >= 7 || activity.active_days >= 35,
  },
  {
    key: "resonance_patron",
    match: ({ social }) =>
      social.likes_given + social.bookmarks_given >= 20 &&
      social.unique_peers_interacted >= 4,
  },
  {
    key: "star_gatherer",
    match: ({ tier, activity }) =>
      tier !== "creator" && activity.total_events >= 1,
  },
  {
    key: "precision_craftsman",
    match: ({ tier }) => tier === "creator",
  },
];

export function matchArchetype(input: ArchetypeMatchInput): ArchetypeMeta {
  const matched = ARCHETYPE_RULES.find((rule) => rule.match(input));
  return matched
    ? ARCHETYPE_CATALOG[matched.key]
    : ARCHETYPE_CATALOG.genesis_witness;
}
