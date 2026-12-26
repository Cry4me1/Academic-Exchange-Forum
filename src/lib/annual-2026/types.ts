export type AnnualReportTier = "contributor" | "creator" | "explorer";

export type AnnualArchetypeKey =
  | "answer_lighthouse"
  | "cross_domain_voyager"
  | "dawn_seeker"
  | "evergreen_watcher"
  | "formula_poet"
  | "genesis_witness"
  | "gravity_core"
  | "midnight_deriver"
  | "precision_craftsman"
  | "prolific_thinker"
  | "resonance_patron"
  | "star_gatherer";

export interface AnnualProfileSummary {
  username: string;
  avatar_url: string | null;
  created_at?: string;
  scholar_rank?: number;
  vip_level: number;
  vip_title: string;
  scholar_exp?: number;
  is_verified: boolean;
  is_developer: boolean;
  developer_title: string | null;
  special_title: string | null;
}

export interface AnnualHeatmapEntry {
  date: string;
  count: number;
}

export interface AnnualActivityStats {
  active_days: number;
  heatmap: AnnualHeatmapEntry[];
  peak_day: { date: string; count: number } | null;
  hourly: number[];
  longest_streak: number;
  longest_streak_range: string | null;
  peak_hour: number | null;
  peak_period_label: string;
  night_share_percent: number;
  dawn_share_percent: number;
  total_events: number;
}

export interface AnnualPostsStats {
  post_count: number;
  total_views: number;
  total_likes: number;
  total_comments: number;
  total_bookmarks: number;
  total_theorems: number;
  avg_pqs: number;
  total_words: number;
  formula_count: number;
  essay_equivalents: number;
}

export interface AnnualPostHighlight {
  id: string;
  title: string;
  snippet: string;
  tags: string[];
  created_at: string;
  like_count: number;
  view_count: number;
  comment_count: number;
  bookmark_count: number;
  pqs_score?: number;
  author_username?: string;
  author_avatar_url?: string | null;
  is_site_pick?: boolean;
}

export interface AnnualDomainItem {
  tag: string;
  label: string;
  posts_count: number;
  comments_count: number;
  likes_count: number;
  score: number;
}

export interface AnnualSoulmate {
  id: string;
  username: string;
  avatar_url: string | null;
  vip_level: number;
  interactions: number;
  affinity: number;
}

export interface AnnualSocialStats {
  post_likes_received: number;
  comment_likes_received: number;
  total_likes_received: number;
  comments_written: number;
  comments_received: number;
  accepted_answers: number;
  likes_given: number;
  bookmarks_given: number;
  unique_peers_interacted: number;
  soulmates: AnnualSoulmate[];
}

export interface AnnualPlatformStats {
  total_users: number;
  total_posts_2026: number;
  total_comments_2026: number;
  total_likes_2026: number;
  launch_date: string;
  top_tags: string[];
  days_since_launch: number;
}

export interface AnnualReportDataPayload {
  snapshot_at: string;
  profile: AnnualProfileSummary;
  activity: AnnualActivityStats;
  posts_stats: AnnualPostsStats;
  post_percentile: number;
  exp_percentile: number;
  top_post: AnnualPostHighlight | null;
  favorite_post: AnnualPostHighlight | null;
  domains: AnnualDomainItem[];
  social: AnnualSocialStats;
}

export interface AnnualReportRecord {
  id?: string;
  year: number;
  tier: AnnualReportTier;
  archetype_key: AnnualArchetypeKey;
  archetype_name: string;
  ai_epitaph: string;
  ai_epitaph_source?: "ai" | "template";
  report_data: AnnualReportDataPayload;
  platform_stats: AnnualPlatformStats;
  share_token: string | null;
  is_public: boolean;
  hide_soulmates_in_share: boolean;
  first_opened_at: string;
  is_owner_view: boolean;
}

export interface SceneMood {
  id: string;
  title: string;
  bgFrom: string;
  bgTo: string;
  orbA: [number, number, number];
  orbB: [number, number, number];
  particle: [number, number, number];
  accentHex: string;
  accentSoft: string;
}

export const SCENE_MOODS: SceneMood[] = [
  {
    id: "prologue",
    title: "创世序幕",
    bgFrom: "#070d1f",
    bgTo: "#111f47",
    orbA: [56, 128, 255],
    orbB: [14, 165, 233],
    particle: [186, 230, 253],
    accentHex: "#7dd3fc",
    accentSoft: "rgba(56, 189, 248, 0.22)",
  },
  {
    id: "heatmap",
    title: "时间与热力",
    bgFrom: "#061522",
    bgTo: "#0c3547",
    orbA: [14, 165, 233],
    orbB: [34, 211, 238],
    particle: [165, 243, 252],
    accentHex: "#67e8f9",
    accentSoft: "rgba(34, 211, 238, 0.2)",
  },
  {
    id: "output",
    title: "学术产出",
    bgFrom: "#181109",
    bgTo: "#3a220c",
    orbA: [245, 158, 11],
    orbB: [217, 119, 6],
    particle: [253, 230, 138],
    accentHex: "#fcd34d",
    accentSoft: "rgba(245, 158, 11, 0.22)",
  },
  {
    id: "masterpiece",
    title: "年度代表作",
    bgFrom: "#17120b",
    bgTo: "#382811",
    orbA: [251, 191, 36],
    orbB: [234, 179, 8],
    particle: [254, 243, 199],
    accentHex: "#fde68a",
    accentSoft: "rgba(251, 191, 36, 0.24)",
  },
  {
    id: "knowledge",
    title: "知识版图",
    bgFrom: "#05181a",
    bgTo: "#0b3b3a",
    orbA: [20, 184, 166],
    orbB: [56, 189, 248],
    particle: [153, 246, 228],
    accentHex: "#5eead4",
    accentSoft: "rgba(45, 212, 191, 0.22)",
  },
  {
    id: "resonance",
    title: "同行共振",
    bgFrom: "#1a0c16",
    bgTo: "#3b142c",
    orbA: [244, 114, 182],
    orbB: [251, 113, 133],
    particle: [251, 207, 232],
    accentHex: "#f9a8d4",
    accentSoft: "rgba(244, 114, 182, 0.22)",
  },
  {
    id: "archetype",
    title: "学者人格",
    bgFrom: "#120b22",
    bgTo: "#2d1654",
    orbA: [167, 139, 250],
    orbB: [139, 92, 246],
    particle: [221, 214, 254],
    accentHex: "#c4b5fd",
    accentSoft: "rgba(167, 139, 250, 0.24)",
  },
  {
    id: "summary",
    title: "年度总览",
    bgFrom: "#0c101a",
    bgTo: "#1a2338",
    orbA: [56, 189, 248],
    orbB: [245, 158, 11],
    particle: [241, 245, 249],
    accentHex: "#e0f2fe",
    accentSoft: "rgba(186, 230, 253, 0.22)",
  },
];
