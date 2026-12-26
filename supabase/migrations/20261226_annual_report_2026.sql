-- ==============================================================================
-- 迁移脚本: 20261226_annual_report_2026.sql
-- 描述: Scholarly 2026 年度报告（创世元年特辑）快照表、RLS 策略、聚合与推送 RPC
-- ==============================================================================

-- 1. 年度报告个人快照表（每人每年度一条不可篡改的定格记录）
CREATE TABLE IF NOT EXISTS public.annual_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    year INT NOT NULL DEFAULT 2026,
    tier TEXT NOT NULL DEFAULT 'explorer' CHECK (tier IN ('creator', 'contributor', 'explorer')),
    archetype_key TEXT NOT NULL,
    archetype_name TEXT NOT NULL,
    ai_epitaph TEXT,
    ai_epitaph_source TEXT NOT NULL DEFAULT 'template' CHECK (ai_epitaph_source IN ('ai', 'template')),
    report_data JSONB NOT NULL,
    platform_stats JSONB NOT NULL DEFAULT '{}'::JSONB,
    share_token TEXT UNIQUE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    hide_soulmates_in_share BOOLEAN NOT NULL DEFAULT FALSE,
    first_opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    view_count INT NOT NULL DEFAULT 1,
    share_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, year)
);

CREATE INDEX IF NOT EXISTS idx_annual_reports_user_year
    ON public.annual_reports (user_id, year);

CREATE INDEX IF NOT EXISTS idx_annual_reports_public_token
    ON public.annual_reports (share_token)
    WHERE is_public = TRUE;

-- 2. 启用 RLS：仅允许本人读取自身报告，写入/隐私更新统一经由服务端鉴权接口执行，防止篡改快照
ALTER TABLE public.annual_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "annual_reports_select_own" ON public.annual_reports;
CREATE POLICY "annual_reports_select_own"
    ON public.annual_reports
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

-- 3. 受控公开分享读取 RPC（严格校验 is_public = TRUE 并脱敏）
CREATE OR REPLACE FUNCTION public.get_public_annual_report(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_rec public.annual_reports%ROWTYPE;
    v_profile RECORD;
    v_sanitized_data JSONB;
BEGIN
    IF p_token IS NULL OR length(trim(p_token)) < 8 THEN
        RETURN NULL;
    END IF;

    SELECT * INTO v_rec
    FROM public.annual_reports
    WHERE share_token = trim(p_token)
      AND is_public = TRUE;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT username, avatar_url, vip_level, vip_title, is_verified,
           is_developer, developer_title, special_title
    INTO v_profile
    FROM public.profiles
    WHERE id = v_rec.user_id;

    v_sanitized_data := v_rec.report_data;
    IF v_rec.hide_soulmates_in_share THEN
        v_sanitized_data := jsonb_set(v_sanitized_data, '{social,soulmates}', '[]'::jsonb, TRUE);
    END IF;

    RETURN jsonb_build_object(
        'year', v_rec.year,
        'tier', v_rec.tier,
        'archetype_key', v_rec.archetype_key,
        'archetype_name', v_rec.archetype_name,
        'ai_epitaph', v_rec.ai_epitaph,
        'hide_soulmates', v_rec.hide_soulmates_in_share,
        'report_data', v_sanitized_data,
        'platform_stats', v_rec.platform_stats,
        'first_opened_at', v_rec.first_opened_at,
        'profile', jsonb_build_object(
            'username', COALESCE(v_profile.username, 'Scholarly 学者'),
            'avatar_url', v_profile.avatar_url,
            'vip_level', COALESCE(v_profile.vip_level, 1),
            'vip_title', COALESCE(v_profile.vip_title, 'Lv1'),
            'is_verified', COALESCE(v_profile.is_verified, FALSE),
            'is_developer', COALESCE(v_profile.is_developer, FALSE),
            'developer_title', v_profile.developer_title,
            'special_title', v_profile.special_title
        )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_annual_report(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_annual_report(TEXT) TO anon, authenticated;

-- 4. 用户 2026 年度原始指标聚合 RPC（窗口: 2026-01-01 00:00 Asia/Shanghai 至 NOW()）
CREATE OR REPLACE FUNCTION public.compute_annual_report_2026_raw(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_start TIMESTAMPTZ := '2026-01-01 00:00:00+08'::TIMESTAMPTZ;
    v_end TIMESTAMPTZ := NOW();
    v_ai_bot_id CONSTANT UUID := '00000000-0000-0000-0000-0000000000a1';
    v_profile RECORD;
    v_scholar_rank INT := 1;
    v_total_users INT := 1;
    v_active_days INT := 0;
    v_peak_day JSONB := NULL;
    v_hourly JSONB := '[]'::JSONB;
    v_heatmap JSONB := '[]'::JSONB;
    v_posts_stats JSONB;
    v_top_post JSONB := NULL;
    v_favorite_post JSONB := NULL;
    v_domains JSONB := '[]'::JSONB;
    v_social JSONB;
    v_platform JSONB;
    v_post_percentile INT := 0;
    v_exp_percentile INT := 0;
BEGIN
    SELECT id, username, avatar_url, created_at, vip_level, vip_title, scholar_exp,
           is_verified, is_developer, developer_title, special_title
    INTO v_profile
    FROM public.profiles
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    -- 第 N 位创世学者与总用户数
    SELECT COUNT(*)::INT INTO v_total_users FROM public.profiles;
    SELECT COUNT(*)::INT INTO v_scholar_rank
    FROM public.profiles
    WHERE created_at <= v_profile.created_at;

    -- 每日热力图与 24h 作息分布（仅公开行为：发帖 / 评论 / 点赞 / 收藏）
    WITH raw_events AS (
        SELECT (created_at AT TIME ZONE 'Asia/Shanghai')::DATE AS act_date,
               EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Asia/Shanghai'))::INT AS hr
        FROM public.posts
        WHERE author_id = p_user_id
          AND is_published = TRUE
          AND COALESCE(is_hidden, FALSE) = FALSE
          AND COALESCE(review_status, 'approved') = 'approved'
          AND created_at >= v_start AND created_at <= v_end
        UNION ALL
        SELECT (created_at AT TIME ZONE 'Asia/Shanghai')::DATE,
               EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Asia/Shanghai'))::INT
        FROM public.comments
        WHERE author_id = p_user_id
          AND COALESCE(is_hidden, FALSE) = FALSE
          AND COALESCE(review_status, 'approved') = 'approved'
          AND created_at >= v_start AND created_at <= v_end
        UNION ALL
        SELECT (created_at AT TIME ZONE 'Asia/Shanghai')::DATE,
               EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Asia/Shanghai'))::INT
        FROM public.likes
        WHERE user_id = p_user_id
          AND created_at >= v_start AND created_at <= v_end
        UNION ALL
        SELECT (created_at AT TIME ZONE 'Asia/Shanghai')::DATE,
               EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Asia/Shanghai'))::INT
        FROM public.bookmarks
        WHERE user_id = p_user_id
          AND created_at >= v_start AND created_at <= v_end
    ),
    daily AS (
        SELECT act_date, COUNT(*)::INT AS cnt
        FROM raw_events
        GROUP BY act_date
        ORDER BY act_date ASC
    ),
    hours AS (
        SELECT gs.h AS hr, COALESCE(COUNT(re.hr), 0)::INT AS cnt
        FROM generate_series(0, 23) AS gs(h)
        LEFT JOIN raw_events re ON re.hr = gs.h
        GROUP BY gs.h
        ORDER BY gs.h ASC
    )
    SELECT
        COALESCE((SELECT COUNT(*) FROM daily), 0)::INT,
        COALESCE((
            SELECT jsonb_agg(jsonb_build_object('date', to_char(act_date, 'YYYY-MM-DD'), 'count', cnt) ORDER BY act_date ASC)
            FROM daily
        ), '[]'::JSONB),
        (
            SELECT jsonb_build_object('date', to_char(act_date, 'YYYY-MM-DD'), 'count', cnt)
            FROM daily
            ORDER BY cnt DESC, act_date ASC
            LIMIT 1
        ),
        COALESCE((SELECT jsonb_agg(cnt ORDER BY hr ASC) FROM hours), '[]'::JSONB)
    INTO v_active_days, v_heatmap, v_peak_day, v_hourly;

    -- 2026 发帖聚合指标
    SELECT jsonb_build_object(
        'post_count', COUNT(*)::INT,
        'total_views', COALESCE(SUM(view_count), 0)::INT,
        'total_likes', COALESCE(SUM(like_count), 0)::INT,
        'total_comments', COALESCE(SUM(comment_count), 0)::INT,
        'total_bookmarks', COALESCE(SUM(bookmark_count), 0)::INT,
        'total_theorems', COALESCE(SUM(COALESCE(theorem_count, 0)), 0)::INT,
        'avg_pqs', COALESCE(ROUND(AVG(COALESCE(pqs_score, 60))::NUMERIC, 1), 0)
    )
    INTO v_posts_stats
    FROM public.posts
    WHERE author_id = p_user_id
      AND is_published = TRUE
      AND COALESCE(is_hidden, FALSE) = FALSE
      AND COALESCE(review_status, 'approved') = 'approved'
      AND created_at >= v_start AND created_at <= v_end;

    -- 发帖超越全站百分比
    WITH counts AS (
        SELECT p.id AS uid, COUNT(po.id)::INT AS cnt
        FROM public.profiles p
        LEFT JOIN public.posts po
          ON po.author_id = p.id
         AND po.is_published = TRUE
         AND COALESCE(po.is_hidden, FALSE) = FALSE
         AND COALESCE(po.review_status, 'approved') = 'approved'
         AND po.created_at >= v_start AND po.created_at <= v_end
        GROUP BY p.id
    ),
    me AS (SELECT cnt FROM counts WHERE uid = p_user_id)
    SELECT CASE
        WHEN v_total_users <= 1 THEN 100
        ELSE LEAST(99, ROUND((COUNT(*) FILTER (WHERE c.cnt < (SELECT cnt FROM me))::NUMERIC / v_total_users) * 100)::INT)
    END
    INTO v_post_percentile
    FROM counts c;

    -- 综合 EXP 超越全站百分比
    SELECT CASE
        WHEN v_total_users <= 1 THEN 100
        ELSE LEAST(99, ROUND((COUNT(*) FILTER (WHERE COALESCE(scholar_exp, 0) < COALESCE(v_profile.scholar_exp, 0))::NUMERIC / v_total_users) * 100)::INT)
    END
    INTO v_exp_percentile
    FROM public.profiles;

    -- 年度代表作元信息（正文摘要在服务端 TS 安全提取，避免快照膨胀）
    SELECT jsonb_build_object(
        'id', id,
        'title', title,
        'tags', COALESCE(tags, '{}'::TEXT[]),
        'created_at', created_at,
        'like_count', COALESCE(like_count, 0),
        'view_count', COALESCE(view_count, 0),
        'comment_count', COALESCE(comment_count, 0),
        'bookmark_count', COALESCE(bookmark_count, 0),
        'pqs_score', COALESCE(pqs_score, 60)
    )
    INTO v_top_post
    FROM public.posts
    WHERE author_id = p_user_id
      AND is_published = TRUE
      AND COALESCE(is_hidden, FALSE) = FALSE
      AND COALESCE(review_status, 'approved') = 'approved'
      AND created_at >= v_start AND created_at <= v_end
    ORDER BY (COALESCE(like_count, 0) * 4 + COALESCE(bookmark_count, 0) * 3 + COALESCE(comment_count, 0) * 2 + COALESCE(view_count, 0) * 0.05) DESC,
             created_at DESC
    LIMIT 1;

    -- 探索者兜底：本人收藏/点赞过的最高热度文章
    SELECT jsonb_build_object(
        'id', p.id,
        'title', p.title,
        'tags', COALESCE(p.tags, '{}'::TEXT[]),
        'created_at', p.created_at,
        'like_count', COALESCE(p.like_count, 0),
        'view_count', COALESCE(p.view_count, 0),
        'comment_count', COALESCE(p.comment_count, 0),
        'bookmark_count', COALESCE(p.bookmark_count, 0),
        'author_username', COALESCE(pr.username, 'Scholarly 学者'),
        'author_avatar_url', pr.avatar_url,
        'is_site_pick', FALSE
    )
    INTO v_favorite_post
    FROM (
        SELECT post_id, 2 AS priority, created_at
        FROM public.bookmarks
        WHERE user_id = p_user_id AND created_at >= v_start
        UNION ALL
        SELECT post_id, 1 AS priority, created_at
        FROM public.likes
        WHERE user_id = p_user_id AND post_id IS NOT NULL AND created_at >= v_start
    ) fav
    JOIN public.posts p
      ON p.id = fav.post_id
     AND p.is_published = TRUE
     AND COALESCE(p.is_hidden, FALSE) = FALSE
     AND COALESCE(p.review_status, 'approved') = 'approved'
    JOIN public.profiles pr ON pr.id = p.author_id
    ORDER BY fav.priority DESC, p.like_count DESC, fav.created_at DESC
    LIMIT 1;

    IF v_favorite_post IS NULL THEN
        SELECT jsonb_build_object(
            'id', p.id,
            'title', p.title,
            'tags', COALESCE(p.tags, '{}'::TEXT[]),
            'created_at', p.created_at,
            'like_count', COALESCE(p.like_count, 0),
            'view_count', COALESCE(p.view_count, 0),
            'comment_count', COALESCE(p.comment_count, 0),
            'bookmark_count', COALESCE(p.bookmark_count, 0),
            'author_username', COALESCE(pr.username, 'Scholarly 学者'),
            'author_avatar_url', pr.avatar_url,
            'is_site_pick', TRUE
        )
        INTO v_favorite_post
        FROM public.posts p
        JOIN public.profiles pr ON pr.id = p.author_id
        WHERE p.is_published = TRUE
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND COALESCE(p.review_status, 'approved') = 'approved'
          AND p.created_at >= v_start AND p.created_at <= v_end
        ORDER BY (COALESCE(p.like_count, 0) * 4 + COALESCE(p.bookmark_count, 0) * 3 + COALESCE(p.comment_count, 0) * 2) DESC,
                 p.created_at DESC
        LIMIT 1;
    END IF;

    -- 涉及领域标签 TOP 8
    WITH tag_events AS (
        SELECT unnest(COALESCE(tags, '{}'::TEXT[])) AS tag, 1 AS p_cnt, 0 AS c_cnt, 0 AS l_cnt, 3.0 AS w
        FROM public.posts
        WHERE author_id = p_user_id
          AND is_published = TRUE
          AND COALESCE(is_hidden, FALSE) = FALSE
          AND COALESCE(review_status, 'approved') = 'approved'
          AND created_at >= v_start AND created_at <= v_end
        UNION ALL
        SELECT unnest(COALESCE(p.tags, '{}'::TEXT[])), 0, 1, 0, 1.5
        FROM public.comments c
        JOIN public.posts p ON p.id = c.post_id
        WHERE c.author_id = p_user_id
          AND COALESCE(c.is_hidden, FALSE) = FALSE
          AND p.is_published = TRUE
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND c.created_at >= v_start AND c.created_at <= v_end
        UNION ALL
        SELECT unnest(COALESCE(p.tags, '{}'::TEXT[])), 0, 0, 1, 1.0
        FROM public.likes l
        JOIN public.posts p ON p.id = l.post_id
        WHERE l.user_id = p_user_id
          AND l.post_id IS NOT NULL
          AND p.is_published = TRUE
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND l.created_at >= v_start AND l.created_at <= v_end
    ),
    tag_agg AS (
        SELECT trim(tag) AS tag,
               SUM(p_cnt)::INT AS posts_count,
               SUM(c_cnt)::INT AS comments_count,
               SUM(l_cnt)::INT AS likes_count,
               ROUND(SUM(w)::NUMERIC, 1) AS score
        FROM tag_events
        WHERE tag IS NOT NULL AND trim(tag) <> ''
        GROUP BY trim(tag)
        ORDER BY score DESC
        LIMIT 8
    )
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'tag', tag,
        'posts_count', posts_count,
        'comments_count', comments_count,
        'likes_count', likes_count,
        'score', score
    ) ORDER BY score DESC), '[]'::JSONB)
    INTO v_domains
    FROM tag_agg;

    -- 公开学术同行共振与 Top 3 学术知己（严格排除私信与 AI 机器人账号）
    WITH pair_scores AS (
        SELECT l.user_id AS peer_id, 2 AS w
        FROM public.likes l
        JOIN public.posts p ON p.id = l.post_id
        WHERE p.author_id = p_user_id
          AND l.user_id <> p_user_id
          AND l.user_id <> v_ai_bot_id
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND l.created_at >= v_start
        UNION ALL
        SELECT l.user_id, 2
        FROM public.likes l
        JOIN public.comments c ON c.id = l.comment_id
        WHERE c.author_id = p_user_id
          AND l.user_id <> p_user_id
          AND l.user_id <> v_ai_bot_id
          AND COALESCE(c.is_hidden, FALSE) = FALSE
          AND l.created_at >= v_start
        UNION ALL
        SELECT p.author_id, 1
        FROM public.likes l
        JOIN public.posts p ON p.id = l.post_id
        WHERE l.user_id = p_user_id
          AND p.author_id <> p_user_id
          AND p.author_id <> v_ai_bot_id
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND l.created_at >= v_start
        UNION ALL
        SELECT c.author_id, 3
        FROM public.comments c
        JOIN public.posts p ON p.id = c.post_id
        WHERE p.author_id = p_user_id
          AND c.author_id <> p_user_id
          AND c.author_id <> v_ai_bot_id
          AND COALESCE(c.is_hidden, FALSE) = FALSE
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND c.created_at >= v_start
        UNION ALL
        SELECT p.author_id, 3
        FROM public.comments c
        JOIN public.posts p ON p.id = c.post_id
        WHERE c.author_id = p_user_id
          AND p.author_id <> p_user_id
          AND p.author_id <> v_ai_bot_id
          AND COALESCE(c.is_hidden, FALSE) = FALSE
          AND COALESCE(p.is_hidden, FALSE) = FALSE
          AND c.created_at >= v_start
    ),
    top_peers AS (
        SELECT ps.peer_id, SUM(ps.w)::INT AS affinity, COUNT(*)::INT AS interactions
        FROM pair_scores ps
        JOIN public.profiles pr ON pr.id = ps.peer_id
        WHERE COALESCE(pr.is_banned, FALSE) = FALSE
        GROUP BY ps.peer_id
        ORDER BY affinity DESC, interactions DESC
        LIMIT 3
    )
    SELECT jsonb_build_object(
        'post_likes_received', (
            SELECT COUNT(*)::INT FROM public.likes l
            JOIN public.posts p ON p.id = l.post_id
            WHERE p.author_id = p_user_id AND COALESCE(p.is_hidden, FALSE) = FALSE AND l.created_at >= v_start
        ),
        'comment_likes_received', (
            SELECT COUNT(*)::INT FROM public.likes l
            JOIN public.comments c ON c.id = l.comment_id
            WHERE c.author_id = p_user_id AND COALESCE(c.is_hidden, FALSE) = FALSE AND l.created_at >= v_start
        ),
        'comments_written', (
            SELECT COUNT(*)::INT FROM public.comments
            WHERE author_id = p_user_id AND COALESCE(is_hidden, FALSE) = FALSE AND created_at >= v_start
        ),
        'comments_received', (
            SELECT COUNT(*)::INT FROM public.comments c
            JOIN public.posts p ON p.id = c.post_id
            WHERE p.author_id = p_user_id AND c.author_id <> p_user_id
              AND COALESCE(c.is_hidden, FALSE) = FALSE AND COALESCE(p.is_hidden, FALSE) = FALSE
              AND c.created_at >= v_start
        ),
        'accepted_answers', (
            SELECT COUNT(*)::INT FROM public.comments
            WHERE author_id = p_user_id AND is_accepted = TRUE
              AND COALESCE(is_hidden, FALSE) = FALSE AND created_at >= v_start
        ),
        'likes_given', (
            SELECT COUNT(*)::INT FROM public.likes
            WHERE user_id = p_user_id AND created_at >= v_start
        ),
        'bookmarks_given', (
            SELECT COUNT(*)::INT FROM public.bookmarks
            WHERE user_id = p_user_id AND created_at >= v_start
        ),
        'unique_peers_interacted', (SELECT COUNT(DISTINCT peer_id)::INT FROM pair_scores),
        'soulmates', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
                'id', pr.id,
                'username', COALESCE(pr.username, 'Scholarly 同行'),
                'avatar_url', pr.avatar_url,
                'vip_level', COALESCE(pr.vip_level, 1),
                'interactions', tp.interactions,
                'affinity', tp.affinity
            ) ORDER BY tp.affinity DESC, tp.interactions DESC)
            FROM top_peers tp
            JOIN public.profiles pr ON pr.id = tp.peer_id
        ), '[]'::JSONB)
    )
    INTO v_social;

    -- 全站 2026 元年宏观里程碑
    SELECT jsonb_build_object(
        'total_users', v_total_users,
        'total_posts_2026', (
            SELECT COUNT(*)::INT FROM public.posts
            WHERE is_published = TRUE
              AND COALESCE(is_hidden, FALSE) = FALSE
              AND COALESCE(review_status, 'approved') = 'approved'
              AND created_at >= v_start
        ),
        'total_comments_2026', (
            SELECT COUNT(*)::INT FROM public.comments
            WHERE COALESCE(is_hidden, FALSE) = FALSE
              AND created_at >= v_start
        ),
        'total_likes_2026', (
            SELECT COUNT(*)::INT FROM public.likes
            WHERE created_at >= v_start
        ),
        'launch_date', '2026-01-02',
        'top_tags', COALESCE((
            SELECT jsonb_agg(t.tag ORDER BY t.cnt DESC)
            FROM (
                SELECT trim(tag) AS tag, COUNT(*) AS cnt
                FROM (
                    SELECT unnest(COALESCE(tags, '{}'::TEXT[])) AS tag
                    FROM public.posts
                    WHERE is_published = TRUE
                      AND COALESCE(is_hidden, FALSE) = FALSE
                      AND COALESCE(review_status, 'approved') = 'approved'
                      AND created_at >= v_start
                ) raw_tags
                WHERE tag IS NOT NULL AND trim(tag) <> ''
                GROUP BY 1
                ORDER BY cnt DESC
                LIMIT 6
            ) t
        ), '[]'::JSONB)
    )
    INTO v_platform;

    RETURN jsonb_build_object(
        'snapshot_at', v_end,
        'profile', jsonb_build_object(
            'id', v_profile.id,
            'username', COALESCE(v_profile.username, 'Scholarly 学者'),
            'avatar_url', v_profile.avatar_url,
            'created_at', v_profile.created_at,
            'scholar_rank', v_scholar_rank,
            'vip_level', COALESCE(v_profile.vip_level, 1),
            'vip_title', COALESCE(v_profile.vip_title, 'Lv1'),
            'scholar_exp', COALESCE(v_profile.scholar_exp, 0),
            'is_verified', COALESCE(v_profile.is_verified, FALSE),
            'is_developer', COALESCE(v_profile.is_developer, FALSE),
            'developer_title', v_profile.developer_title,
            'special_title', v_profile.special_title
        ),
        'activity', jsonb_build_object(
            'active_days', v_active_days,
            'heatmap', v_heatmap,
            'peak_day', v_peak_day,
            'hourly', v_hourly
        ),
        'posts_stats', v_posts_stats,
        'post_percentile', v_post_percentile,
        'exp_percentile', v_exp_percentile,
        'top_post', v_top_post,
        'favorite_post', v_favorite_post,
        'domains', v_domains,
        'social', v_social,
        'platform_stats', v_platform
    );
END;
$$;

REVOKE ALL ON FUNCTION public.compute_annual_report_2026_raw(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compute_annual_report_2026_raw(UUID) TO service_role;

-- 5. 全员站内通知幂等推送 RPC（待代码部署上线后由管理员/服务角色触发）
CREATE OR REPLACE FUNCTION public.broadcast_annual_report_2026_notifications()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_inserted INT := 0;
BEGIN
    INSERT INTO public.notifications (user_id, type, title, content, is_read)
    SELECT
        p.id,
        'system',
        '你的 2026 Scholarly 年度学术报告已启封',
        '创世元年星轨已定格，快来回顾你在 2026 年的学术高光、代表作、知识版图与专属年度判词。点击开启 8 幕沉浸剧场！',
        FALSE
    FROM public.profiles p
    WHERE COALESCE(p.is_banned, FALSE) = FALSE
      AND NOT EXISTS (
          SELECT 1 FROM public.notifications n
          WHERE n.user_id = p.id
            AND n.type = 'system'
            AND n.title = '你的 2026 Scholarly 年度学术报告已启封'
      );

    GET DIAGNOSTICS v_inserted = ROW_COUNT;
    RETURN v_inserted;
END;
$$;

REVOKE ALL ON FUNCTION public.broadcast_annual_report_2026_notifications() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.broadcast_annual_report_2026_notifications() TO service_role;
