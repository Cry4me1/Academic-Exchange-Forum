"use server";

// Force dev server Action ID re-mapping & refresh manifest


import { extractAcademicMeta } from "@/lib/academic-meta";
import { deleteImages, extractImageUrls, findRemovedImages } from "@/lib/storage-cleanup";
import { syncPostLinks } from "@/lib/post-links";
import { generatePostEmbedding } from "@/lib/post-embed";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { moderatePostContent } from "@/lib/moderation/engine";
import { sendPendingReviewEmail } from "@/lib/email";
import { extractTextFromContent } from "@/lib/extract-text";
import { revalidatePath } from "next/cache";

// JSONContent 类型定义
interface JSONContentNode {
    type?: string;
    attrs?: Record<string, unknown>;
    content?: JSONContentNode[];
}

// 创建帖子
export async function createPost(data: {
    title: string;
    content: object;
    tags: string[];
    is_help_wanted?: boolean;
    cover_image?: string | null;
}) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    // 检查用户是否被封禁或禁言
    const { data: profile } = await supabase
        .from("profiles")
        .select("id, username, email, is_banned, is_muted, muted_until")
        .eq("id", user.id)
        .single();

    if (profile?.is_banned) {
        return { error: "您的账号已被封禁，无法发布内容" };
    }

    if (profile?.is_muted) {
        const muteExpiry = profile.muted_until ? new Date(profile.muted_until) : null;
        if (!muteExpiry || muteExpiry > new Date()) {
            return { error: "您已被禁言，暂时无法发布内容" };
        }
    }

    // 执行 AI + 敏感词内容初审
    const moderation = await moderatePostContent({
        authorId: user.id,
        title: data.title,
        content: data.content,
        coverImage: data.cover_image,
        tags: data.tags,
    });

    // 若触发直接拦截（违规敏感词或高危严重违规）
    if (moderation.reviewStatus === "rejected") {
        return {
            error: moderation.errorMessage || "内容未通过平台安全审核规范，请修改后重试",
            moderation,
        };
    }

    const isApproved = moderation.reviewStatus === "approved";
    const academicMeta = extractAcademicMeta(data.content);

    // 计算 PQS 帖子质量评分 (0-100)，避免纯刷量水帖
    let pqsScore = 0;
    const rawText = extractTextFromContent(data.content as any) || "";
    const textLen = rawText.trim().length;
    if (textLen >= 500) pqsScore += 30;
    else if (textLen >= 200) pqsScore += 20;
    else if (textLen >= 80) pqsScore += 10;

    const academicElementsCount = academicMeta?.totalAcademicCount ?? 0;
    if (academicElementsCount > 0) pqsScore += 25;
    else if (JSON.stringify(data.content).includes("math") || JSON.stringify(data.content).includes("codeBlock")) pqsScore += 15;

    if (JSON.stringify(data.content).includes("heading") || JSON.stringify(data.content).includes("bulletList")) pqsScore += 20;
    else pqsScore += 10;

    if (moderation.score >= 80) pqsScore += 25;
    else if (moderation.score >= 60) pqsScore += 15;

    pqsScore = Math.min(100, Math.max(0, pqsScore));
    const isQualityApproved = pqsScore >= 60;

    const { data: post, error } = await supabase
        .from("posts")
        .insert({
            author_id: user.id,
            title: data.title,
            content: data.content,
            tags: data.tags,
            cover_image: data.cover_image || null,
            is_help_wanted: data.is_help_wanted || false,
            is_published: isApproved,
            review_status: moderation.reviewStatus,
            ai_score: moderation.score,
            ai_risk_level: moderation.riskLevel,
            ai_reason: moderation.reason,
            ai_suggested_tags: moderation.suggestedTags,
            matched_sensitive_words: moderation.matchedSensitiveWords,
            academic_meta: academicMeta,
            theorem_count: academicMeta.totalAcademicCount,
            pqs_score: pqsScore,
            is_quality_approved: isQualityApproved,
        })
        .select("id, review_status, ai_score, ai_risk_level, pqs_score")
        .single();

    if (error) {
        console.error("Create post error:", error);
        return { error: "创建帖子失败" };
    }

    // 若进入人工待审队列（pending），发送邮件通知管理员
    if (post?.id && moderation.reviewStatus === "pending") {
        sendPendingReviewEmail({
            postId: post.id,
            title: data.title,
            content: data.content,
            tags: data.tags,
            author: {
                id: user.id,
                username: profile?.username,
                email: profile?.email || user.email,
            },
            moderation: {
                score: moderation.score,
                riskLevel: moderation.riskLevel,
                reason: moderation.reason,
                suggestedTags: moderation.suggestedTags,
                matchedSensitiveWords: moderation.matchedSensitiveWords,
                latencyMs: moderation.latencyMs,
            },
        }).catch((mailErr) => {
            console.error("[createPost] 发送待人工审核通知邮件失败:", mailErr);
        });
    }

    // 审核通过时，同步双向链接、Embedding 与学者等级
    if (post?.id && isApproved) {
        await syncPostLinks(supabase, post.id, data.content).catch((err) => {
            console.error("[createPost] 同步双向链接失败:", err);
        });
        await generatePostEmbedding(post.id).catch((err) => {
            console.error("[createPost] 同步生成 Embedding 向量失败:", err);
        });

        // 异步同步学者等级经验与晋升
        try {
            const adminClient = createAdminClient();
            await adminClient.rpc("sync_scholar_level", { p_user_id: user.id });
        } catch (err) {
            console.error("[createPost] 同步学者等级失败:", err);
        }
    }

    revalidatePath("/dashboard");
    return {
        data: post,
        reviewStatus: moderation.reviewStatus,
        message: moderation.errorMessage || (isApproved ? "发布成功" : "已提交审核"),
    };
}

// 更新帖子
export async function updatePost(
    postId: string,
    data: {
        title?: string;
        content?: object;
        tags?: string[];
        is_published?: boolean;
        cover_image?: string | null;
    }
) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    // 如果内容被更新，先获取旧内容用于对比图片与标题
    let oldContent: JSONContentNode | null = null;
    const { data: oldPost } = await supabase
        .from("posts")
        .select("title, content, tags, cover_image, review_status, is_hidden, hidden_reason")
        .eq("id", postId)
        .eq("author_id", user.id)
        .single();

    if (!oldPost) {
        return { error: "帖子不存在或无权修改" };
    }

    oldContent = oldPost.content as JSONContentNode;

    const updatePayload: any = { ...data };
    let moderationResult: any = null;
    let titleToReview = "";
    let contentToReview: any = null;
    let tagsToReview: string[] = [];

    // 若修改了标题、正文或封面图，重新走审核
    if (data.title || data.content || data.cover_image !== undefined) {
        titleToReview = data.title || oldPost.title;
        contentToReview = data.content || oldPost.content;
        tagsToReview = data.tags || oldPost.tags || [];
        const coverImageToReview = data.cover_image !== undefined ? data.cover_image : oldPost.cover_image;

        const moderation = await moderatePostContent({
            postId,
            authorId: user.id,
            title: titleToReview,
            content: contentToReview,
            coverImage: coverImageToReview,
            tags: tagsToReview,
        });

        if (moderation.reviewStatus === "rejected") {
            return {
                error: moderation.errorMessage || "修改后的内容未通过安全审核规范",
                moderation,
            };
        }

        moderationResult = moderation;
        const isApproved = moderation.reviewStatus === "approved";
        const academicMeta = extractAcademicMeta(contentToReview);

        updatePayload.review_status = moderation.reviewStatus;
        updatePayload.is_published = isApproved;
        updatePayload.ai_score = moderation.score;
        updatePayload.ai_risk_level = moderation.riskLevel;
        updatePayload.ai_reason = moderation.reason;
        updatePayload.ai_suggested_tags = moderation.suggestedTags;
        updatePayload.matched_sensitive_words = moderation.matchedSensitiveWords;
        updatePayload.academic_meta = academicMeta;
        updatePayload.theorem_count = academicMeta.totalAcademicCount;

        // 如果旧状态是 rejected，重置驳回原因与审核员信息，以便重新审查
        if (oldPost.review_status === "rejected") {
            updatePayload.reviewer_note = null;
            updatePayload.reviewer_id = null;
            updatePayload.reviewed_at = null;
        }
    }

    const { error } = await supabase
        .from("posts")
        .update(updatePayload)
        .eq("id", postId)
        .eq("author_id", user.id);

    if (error) {
        console.error("Update post error:", error);
        return { error: "更新帖子失败" };
    }

    // 若原帖子已被管理员隐藏，作者修改后，自动向管理员后台和通知发送消息
    if (oldPost.is_hidden) {
        try {
            const { data: authorProfile } = await supabase
                .from("profiles")
                .select("id, username")
                .eq("id", user.id)
                .single();
            const authorName = authorProfile?.username || "学者";
            const postTitle = updatePayload.title || oldPost.title;

            // 1. 向所有管理员发送系统站内通知
            const { data: adminRoles } = await supabase
                .from("admin_roles")
                .select("user_id");

            if (adminRoles && adminRoles.length > 0) {
                const adminNotifs = adminRoles.map((a) => ({
                    user_id: a.user_id,
                    from_user_id: user.id,
                    type: "system",
                    title: "被隐藏帖子已修改",
                    content: `学者 ${authorName} 已修改此前被管理员隐藏的帖子《${postTitle}》，请前往后台复查。`,
                    related_id: postId,
                    is_read: false,
                }));
                await supabase.from("notifications").insert(adminNotifs);
            }

            // 2. 写入 reports 表作为待复审工单，让管理员在仪表盘与举报/工单中心第一时间看到
            await supabase.from("reports").insert({
                reporter_id: user.id,
                target_type: "post",
                target_id: postId,
                reason: `[被隐藏帖子已修改] 待管理员复审`,
                details: `作者已对被隐藏的帖子《${postTitle}》完成修改，请求管理员复查并决定是否解除隐藏。`,
                status: "pending",
                content_snapshot: {
                    targetType: "post",
                    targetId: postId,
                    post_title: postTitle,
                    author_id: user.id,
                    author_name: authorName,
                    action: "post_modified_after_hidden",
                },
            });

            // 3. 记录日志
            await supabase.from("admin_action_logs").insert({
                admin_id: user.id,
                action_type: "post_modified_after_hidden",
                target_type: "post",
                target_id: postId,
                details: {
                    title: postTitle,
                    author_id: user.id,
                    author_name: authorName,
                    note: "作者已修改被管理员隐藏的帖子",
                },
            });
        } catch (postEditNotifyErr) {
            console.error("Failed to notify admins of modified hidden post:", postEditNotifyErr);
        }
    }

    // 若更新后重新进入人工审核队列（pending），发送邮件通知管理员
    if (updatePayload.review_status === "pending" && moderationResult) {
        const { data: authorProfile } = await supabase
            .from("profiles")
            .select("id, username, email")
            .eq("id", user.id)
            .single();

        sendPendingReviewEmail({
            postId,
            title: titleToReview,
            content: contentToReview,
            tags: tagsToReview,
            author: {
                id: user.id,
                username: authorProfile?.username,
                email: authorProfile?.email || user.email,
            },
            moderation: {
                score: moderationResult.score,
                riskLevel: moderationResult.riskLevel,
                reason: moderationResult.reason,
                suggestedTags: moderationResult.suggestedTags,
                matchedSensitiveWords: moderationResult.matchedSensitiveWords,
                latencyMs: moderationResult.latencyMs,
            },
        }).catch((mailErr) => {
            console.error("[updatePost] 发送待人工审核通知邮件失败:", mailErr);
        });
    }

    // 清理被替换或移除的旧封面图
    if (data.cover_image !== undefined && oldPost.cover_image && oldPost.cover_image !== data.cover_image) {
        deleteImages([oldPost.cover_image]).catch((err) => {
            console.error("[updatePost] 清理旧封面图失败:", err);
        });
    }

    // 清理被移除的图片（异步执行，不阻塞响应）
    if (data.content && oldContent) {
        const removedUrls = findRemovedImages(
            oldContent,
            data.content as JSONContentNode
        );
        if (removedUrls.length > 0) {
            console.log(`[updatePost] 检测到 ${removedUrls.length} 个被移除的图片，正在清理...`);
            deleteImages(removedUrls).catch((err) => {
                console.error("[updatePost] 清理图片失败:", err);
            });
        }
    }

    // 同步双向链接与更新 AI Embedding
    if (data.content) {
        await syncPostLinks(supabase, postId, data.content).catch((err) => {
            console.error("[updatePost] 同步双向链接失败:", err);
        });
    }
    
    // 只要有任何更新动作，都重新计算向量
    await generatePostEmbedding(postId).catch((err) => {
        console.error("[updatePost] 同步生成 Embedding 向量失败:", err);
    });

    revalidatePath(`/posts/${postId}`);
    revalidatePath("/dashboard");
    return {
        success: true,
        reviewStatus: updatePayload.review_status || oldPost.review_status,
    };
}

// 删除帖子
export async function deletePost(postId: string) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    // 先获取帖子内容，用于提取图片 URL
    const { data: post } = await supabase
        .from("posts")
        .select("author_id, content, cover_image")
        .eq("id", postId)
        .single();

    if (!post) {
        return { error: "帖子不存在" };
    }

    if (post.author_id !== user.id) {
        return { error: "无权删除此帖子" };
    }

    // 提取帖子中的所有图片 URL 以及封面图
    const imageUrls = extractImageUrls(post.content as JSONContentNode);
    if (post.cover_image && !imageUrls.includes(post.cover_image)) {
        imageUrls.push(post.cover_image);
    }

    const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId);

    if (error) {
        console.error("Delete post error:", error);
        return { error: "删除帖子失败" };
    }

    // 清理帖子中的所有图片（异步执行，不阻塞响应）
    if (imageUrls.length > 0) {
        console.log(`[deletePost] 正在清理帖子中的 ${imageUrls.length} 个图片...`);
        deleteImages(imageUrls).catch((err) => {
            console.error("[deletePost] 清理图片失败:", err);
        });
    }

    revalidatePath("/dashboard");
    return { success: true };
}

// 获取帖子列表
export async function getPosts(options: {
    filter?: "latest" | "trending" | "following" | "solved" | "help";
    page?: number;
    limit?: number;
} = {}) {
    try {
        const { filter = "latest", page = 1, limit = 10 } = options;
        const supabase = await createClient();

        const offset = (page - 1) * limit;

        // 并行获取当前用户与专栏导读排除列表，消除多余串行 RTT
        const [userResult, excludedResult] = await Promise.all([
            supabase.auth.getUser().catch(() => ({ data: { user: null } })),
            Promise.resolve(supabase.rpc("get_feed_excluded_collection_post_ids")).catch((filterErr) => {
                console.warn("[getPosts] 获取专栏排除文章列表异常，降级显示:", filterErr);
                return { data: null };
            }),
        ]);
        const user = userResult?.data?.user || null;

        let query = supabase
            .from("posts")
            .select(`
                id,
                title,
                content,
                tags,
                cover_image,
                view_count,
                like_count,
                comment_count,
                bookmark_count,
                share_count,
                is_solved,
                is_help_wanted,
                is_pinned,
                is_locked,
                review_status,
                created_at,
                author:profiles!author_id (
                    id,
                    username,
                    avatar_url,
                    vip_level,
                    special_title,
                    badges
                )
            `)
            .eq("is_published", true)
            .eq("is_hidden", false)
            .eq("review_status", "approved");

        // 若专栏作者设置了“主页仅展示导读文章”，则从主页流中排除该专栏内非导读的后续篇章
        const excludedIds = ((excludedResult as any)?.data || []).map((r: any) => r.post_id).filter(Boolean);
        if (excludedIds.length > 0) {
            query = query.not("id", "in", `(${excludedIds.join(",")})`);
        }

        query = query.range(offset, offset + limit - 1);

        // 默认情况：所有查询优先考虑 is_pinned，然后才是业务排序
        query = query.order("is_pinned", { ascending: false });

        // 根据筛选条件过滤 & 排序
        if (filter === "trending") {
            query = query.order("like_count", { ascending: false });
        } else if (filter === "solved") {
            query = query.eq("is_solved", true).order("created_at", { ascending: false });
        } else if (filter === "help") {
            query = query.eq("is_help_wanted", true).eq("is_solved", false).order("created_at", { ascending: false });
        } else {
            query = query.order("created_at", { ascending: false });
        }

        const { data: posts, error } = await query;

        if (error) {
            console.error("Get posts error:", error);
            return { error: "获取帖子列表失败", posts: [] };
        }

        // 获取用户的点赞、收藏状态及帖子的所属专栏
        let userLikes: string[] = [];
        let userBookmarks: string[] = [];
        const postCollectionsMap: Record<string, Array<{ 
            id: string; 
            name: string; 
            postCount?: number; 
            onlyShowLeadPostInFeed?: boolean; 
            leadPostId?: string | null; 
            isLeadPost?: boolean;
        }>> = {};

        if (posts && posts.length > 0) {
            const postIds = posts.map((p) => p.id);

            const [likesResult, bookmarksResult, collectionsResult] = await Promise.all([
                user
                    ? supabase
                        .from("likes")
                        .select("post_id")
                        .eq("user_id", user.id)
                        .in("post_id", postIds)
                    : Promise.resolve({ data: [] }),
                user
                    ? supabase
                        .from("bookmarks")
                        .select("post_id")
                        .eq("user_id", user.id)
                        .in("post_id", postIds)
                    : Promise.resolve({ data: [] }),
                supabase
                    .from("collection_posts")
                    .select(`
                        post_id,
                        position,
                        collection:collections!collection_id (
                            id,
                            name,
                            is_public,
                            post_count,
                            only_show_lead_post_in_feed,
                            lead_post_id
                        )
                    `)
                    .in("post_id", postIds),
            ]);

            userLikes = ((likesResult as any).data || []).map((l: any) => l.post_id!);
            userBookmarks = ((bookmarksResult as any).data || []).map((b: any) => b.post_id);

            if ((collectionsResult as any).data) {
                for (const item of (collectionsResult as any).data) {
                    const col = item.collection;
                    if (col && col.is_public) {
                        if (!postCollectionsMap[item.post_id]) {
                            postCollectionsMap[item.post_id] = [];
                        }
                        const isLeadPost = !!col.only_show_lead_post_in_feed && (
                            col.lead_post_id ? col.lead_post_id === item.post_id : item.position === 0
                        );
                        postCollectionsMap[item.post_id].push({
                            id: col.id,
                            name: col.name,
                            postCount: col.post_count || 1,
                            onlyShowLeadPostInFeed: col.only_show_lead_post_in_feed,
                            leadPostId: col.lead_post_id,
                            isLeadPost,
                        });
                    }
                }
            }
        }

        // 为每个帖子添加用户互动状态 + 作者VIP等级 + 所属专栏
        // 关键性能优化：将庞大的富文本 JSON 节点提取为极轻量（≤300字）摘要，体积直降 95%，消除冷启动网络与序列化瓶颈
        const postsWithStatus = (posts || []).map((post) => {
            let summaryContent = "";
            if (typeof post.content === "string") {
                summaryContent = post.content.slice(0, 300);
            } else if (post.content && typeof post.content === "object") {
                summaryContent = extractTextFromContent(post.content).slice(0, 300);
            }

            return {
                ...post,
                content: summaryContent,
                isLiked: userLikes.includes(post.id),
                isBookmarked: userBookmarks.includes(post.id),
                authorVipLevel: (post as any).author?.vip_level || 1,
                collections: postCollectionsMap[post.id] || [],
            };
        });

        return { posts: postsWithStatus };
    } catch (err) {
        console.error("[getPosts] Exception occurred:", err);
        return { error: "获取帖子列表异常", posts: [] };
    }
}

// 切换评论的“采纳”状态
export async function toggleAcceptAnswer(commentId: string) {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    const { data, error } = await supabase
        .rpc("toggle_comment_acceptance", {
            target_comment_id: commentId
        });

    if (error) {
        console.error("Toggle acceptance error:", error);
        return { error: "操作失败" };
    }

    // @ts-ignore
    if (data?.error) {
        // @ts-ignore
        return { error: data.error };
    }

    revalidatePath("/posts/[id]", "page");
    revalidatePath("/dashboard");

    // @ts-ignore
    return { success: true, status: data?.status };
}

// 保存同行评审 (需 Lv3+ 学者资格，Lv5+ 享受 1.5 倍权威系数)
export async function savePeerReview(postId: string, reasoning: string, review: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    try {
        const [{ data: profile }, { data: adminRole }] = await Promise.all([
            supabase.from("profiles").select("vip_level").eq("id", user.id).maybeSingle(),
            supabase.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle(),
        ]);

        const isAdmin = !!adminRole;
        const userLevel = profile?.vip_level ?? 1;

        if (!isAdmin && userLevel < 3) {
            return {
                error: `撰写同行评审资格需学者等级达到 Lv3 解锁（当前等级 Lv${userLevel}）`,
                code: "REQUIRES_SCHOLAR_LV3",
            };
        }

        const authorityWeight = userLevel >= 5 ? 1.5 : 1.0;

        let { error } = await supabase
            .from("peer_reviews")
            .upsert({
                post_id: postId,
                user_id: user.id,
                reviewer_id: user.id,
                authority_weight: authorityWeight,
                reasoning_content: reasoning,
                review_content: review,
                updated_at: new Date().toISOString()
            }, {
                onConflict: "post_id"
            });

        // 兼容尚未执行 authority_weight 列迁移的环境
        if (error) {
            const fallback = await supabase
                .from("peer_reviews")
                .upsert({
                    post_id: postId,
                    user_id: user.id,
                    reasoning_content: reasoning,
                    review_content: review,
                    updated_at: new Date().toISOString()
                }, {
                    onConflict: "post_id"
                });
            error = fallback.error;
        }

        if (error) throw error;

        try {
            const adminClient = createAdminClient();
            await adminClient.rpc("sync_scholar_level", { p_user_id: user.id });
        } catch (syncErr) {
            console.warn("Non-fatal: failed to sync scholar level after peer review:", syncErr);
        }

        revalidatePath(`/posts/${postId}`);
        return { success: true, authorityWeight };
    } catch (error) {
        console.error("Save peer review error:", error);
        return { error: "保存同行评审失败" };
    }
}

// 切换同行评审的公开展示状态
export async function togglePeerReviewVisibility(postId: string, isPublic: boolean) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return { error: "请先登录" };
    }

    try {
        const { error } = await supabase
            .from("peer_reviews")
            .update({ is_public: isPublic })
            .eq("post_id", postId)
            .eq("user_id", user.id);

        if (error) throw error;

        revalidatePath(`/posts/${postId}`);
        return { success: true };
    } catch (error) {
        console.error("Toggle peer review visibility error:", error);
        return { error: "修改可见性失败" };
    }
}

// 获取帖子的同行评审
export async function getPeerReview(postId: string) {
    const supabase = await createClient();
    
    try {
        const { data, error } = await supabase
            .from("peer_reviews")
            .select("*")
            .eq("post_id", postId)
            .maybeSingle();

        if (error) throw error;
        return { data };
    } catch (error) {
        console.error("Get peer review error:", error);
        return { error: "获取同行评审失败" };
    }
}

