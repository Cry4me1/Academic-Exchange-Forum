import { cache } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PostDetailClient from "./PostDetailClient";
import PublicPostPreview from "./PublicPostPreview";
import { getPostInteractionStatus, getCommentLikeStatus } from "./actions";
import { getPostAnnotations } from "./annotation-actions";

interface PageProps {
    params: Promise<{ id: string }>;
}

// 获取帖子详情（使用 React.cache 保证 generateMetadata 与页面主体共享同一次数据库查询）
const getPost = cache(async (id: string) => {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { data: post, error } = await supabase
        .from("posts")
        .select(`
            *,
            author:profiles!author_id (
                id,
                username,
                avatar_url,
                bio,
                vip_level,
                reputation_score,
                is_developer,
                developer_title,
                special_title,
                badges,
                is_verified,
                auth_provider
            )
        `)
        .eq("id", id)
        .maybeSingle();

    if (error || !post) {
        return null;
    }

    const isApproved = post.review_status === "approved" && post.is_published && !post.is_hidden;
    const isAuthor = user?.id && user.id === post.author_id;

    if (!isApproved && !isAuthor) {
        // 检查是否具备管理员权限
        let isAdmin = false;
        if (user) {
            const { data: adminRole } = await supabase
                .from("admin_roles")
                .select("role")
                .eq("user_id", user.id)
                .maybeSingle();
            isAdmin = !!adminRole;
        }

        if (!isAdmin) {
            return null;
        }
    }

    return post;
});

// 辅助函数：从富文本 JSON 或纯文本中安全提取描述纯文本
function extractTextFromJSONContent(content: any): string {
    if (!content) return "";
    
    // 如果是字符串类型（可能是老数据或者是普通字符串）
    if (typeof content === "string") {
        try {
            const parsed = JSON.parse(content);
            if (parsed && typeof parsed === "object") {
                return getPlainText(parsed);
            }
        } catch {
            // 解析失败，当成普通 markdown/HTML 字符串处理
        }
        return content.replace(/<[^>]*>?/gm, ''); // 过滤 HTML 标签
    }
    
    // 如果是对象类型（Novel 的 JSON 格式）
    if (typeof content === "object") {
        return getPlainText(content);
    }
    
    return String(content);
}

function getPlainText(node: any): string {
    if (!node) return "";
    let text = "";
    if (node.text) {
        text += node.text;
    }
    if (Array.isArray(node.content)) {
        text += node.content.map(getPlainText).join(" ");
    } else if (node.content && typeof node.content === "object") {
        text += getPlainText(node.content);
    }
    return text;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    const post = await getPost(id);
    if (!post) return {};

    const authorName = post.author?.username || '未知学者';
    const description = extractTextFromJSONContent(post.content).substring(0, 150);
    const ogImages = post.cover_image
        ? [{ url: post.cover_image }]
        : post.author?.avatar_url
            ? [{ url: post.author.avatar_url }]
            : [];

    return {
        title: post.title,
        description,
        authors: [{ name: authorName }],
        openGraph: {
            title: post.title,
            description,
            authors: [authorName],
            images: ogImages,
        },
        twitter: {
            card: post.cover_image ? "summary_large_image" : "summary",
            title: post.title,
            description,
            images: post.cover_image ? [post.cover_image] : [],
        },
        other: {
            "scholarly:author": authorName,
            "scholarly:likes": String(post.like_count || 0),
            "scholarly:comments": String(post.comment_count || 0),
            "scholarly:bookmarks": String(post.bookmark_count || 0),
            "scholarly:created_at": post.created_at || "",
        }
    };
}

// 获取评论列表（带嵌套回复）
async function getComments(postId: string) {
    const supabase = await createClient();

    // 并行拉取顶级评论与全部回复，消除串行往返
    const [{ data: topLevelComments, error }, { data: replies }] = await Promise.all([
        supabase
            .from("comments")
            .select(`
                *,
                author:profiles!author_id (
                    id,
                    username,
                    avatar_url,
                    vip_level,
                    special_title,
                    badges,
                    is_verified,
                    auth_provider
                )
            `)
            .eq("post_id", postId)
            .is("parent_id", null)
            .order("created_at", { ascending: false }),
        supabase
            .from("comments")
            .select(`
                *,
                author:profiles!author_id (
                    id,
                    username,
                    avatar_url,
                    vip_level,
                    special_title,
                    badges,
                    is_verified,
                    auth_provider
                )
            `)
            .eq("post_id", postId)
            .not("parent_id", "is", null)
            .order("created_at", { ascending: true }),
    ]);

    if (error) {
        console.error("Failed to fetch comments:", JSON.stringify(error, null, 2));
        return [];
    }

    // 构建所有评论映射，支持嵌套多层回复（如 AI 回复子评论）顺藤摸瓜追溯至顶级根评论
    const allCommentsMap = new Map();
    topLevelComments?.forEach((comment) => {
        allCommentsMap.set(comment.id, { ...comment, replies: [] });
    });
    replies?.forEach((reply) => {
        allCommentsMap.set(reply.id, { ...reply, replies: [] });
    });

    // 辅助函数：根据 parent_id 追溯顶级根评论
    const findRootCommentId = (startParentId: string): string | null => {
        let currentId: string | null = startParentId;
        const visited = new Set<string>();
        while (currentId) {
            if (visited.has(currentId)) break;
            visited.add(currentId);
            const parent = allCommentsMap.get(currentId);
            if (!parent) return currentId;
            if (!parent.parent_id) return parent.id;
            currentId = parent.parent_id;
        }
        return currentId;
    };

    replies?.forEach((reply) => {
        const rootId = findRootCommentId(reply.parent_id);
        const rootComment = rootId ? allCommentsMap.get(rootId) : null;
        if (rootComment) {
            rootComment.replies.push({
                ...reply,
                replies: [], // 扁平化归入该主楼会话下
            });
        }
    });

    return topLevelComments?.map((c) => allCommentsMap.get(c.id)) || [];
}

// 获取作者其他文章（自动过滤当前文章及同专栏篇目，避免重复渲染）
async function getAuthorOtherPosts(authorId: string, currentPostId: string, excludePostIds: string[] = []) {
    const supabase = await createClient();

    const { data: posts } = await supabase
        .from("posts")
        .select("id, title, created_at")
        .eq("author_id", authorId)
        .eq("is_published", true)
        .eq("is_hidden", false)
        .neq("id", currentPostId)
        .order("created_at", { ascending: false })
        .limit(10);

    if (!posts) return [];

    const excludeSet = new Set([currentPostId, ...excludePostIds]);
    return posts.filter((p) => !excludeSet.has(p.id)).slice(0, 5);
}

// 获取帖子共创者
async function getCoAuthors(postId: string) {
    const supabase = await createClient();

    const { data } = await supabase
        .from("post_co_authors")
        .select(`
            id,
            role,
            contribution_summary,
            lab_room_id,
            user:profiles!user_id(
                id,
                username,
                avatar_url
            )
        `)
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

    return data || [];
}

// 获取反向引用（哪些帖子引用了当前帖子）
async function getBacklinks(postId: string) {
    const supabase = await createClient();

    const { data } = await supabase
        .from("post_links")
        .select(`
            source_post_id,
            source_post:posts!source_post_id(
                id,
                title,
                created_at,
                author:profiles!author_id(
                    username,
                    avatar_url
                )
            )
        `)
        .eq("target_post_id", postId)
        .order("created_at", { ascending: false })
        .limit(20);

    return (data || []).map((item: any) => item.source_post).filter(Boolean);
}

// 增加阅读量
async function incrementViewCount(postId: string) {
    const supabase = await createClient();
    await supabase.rpc("increment_view_count", { target_post_id: postId });
}

// 获取当前用户
async function getCurrentUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
        .from("profiles")
        .select("id, username, avatar_url, vip_level, special_title, badges, is_verified, auth_provider")
        .eq("id", user.id)
        .single();

    return profile;
}

// 获取帖子所属的专栏及其专栏内文章列表
async function getPostCollections(postId: string) {
    try {
        const supabase = await createClient();

        // 1. 获取该帖子关联的所有专栏ID
        const { data: colPosts, error: colError } = await supabase
            .from("collection_posts")
            .select("collection_id, position")
            .eq("post_id", postId);

        if (colError || !colPosts || colPosts.length === 0) {
            return [];
        }

        const collectionIds = Array.from(new Set(colPosts.map((cp) => cp.collection_id)));

        // 2 & 3. 并行获取专栏详情与各专栏下的所有篇目关联（仅依赖 collectionIds）
        const [
            { data: collections, error: collectionsError },
            { data: allColPosts, error: allColError },
        ] = await Promise.all([
            supabase
                .from("collections")
                .select("id, name, description, cover_url, cover_style, is_public, post_count, follower_count, view_count, author_id, only_show_lead_post_in_feed, lead_post_id, created_at, updated_at")
                .in("id", collectionIds),
            supabase
                .from("collection_posts")
                .select("collection_id, post_id, position")
                .in("collection_id", collectionIds)
                .order("position", { ascending: true }),
        ]);

        if (collectionsError || !collections || collections.length === 0) {
            return [];
        }

        const postsByCollectionId = new Map<string, Array<{ id: string; title: string; position: number; created_at: string }>>();

        if (!allColError && allColPosts && allColPosts.length > 0) {
            const allPostIds = Array.from(new Set(allColPosts.map((item) => item.post_id)));
            
            // 批量查询所有相关帖子的公开信息
            const { data: postsList } = await supabase
                .from("posts")
                .select("id, title, created_at")
                .in("id", allPostIds)
                .eq("is_published", true)
                .eq("is_hidden", false);

            const postMap = new Map((postsList || []).map((p) => [p.id, p]));

            allColPosts.forEach((item) => {
                const postInfo = postMap.get(item.post_id);
                if (!postInfo) return;
                const list = postsByCollectionId.get(item.collection_id) || [];
                list.push({
                    id: postInfo.id,
                    title: postInfo.title,
                    position: item.position ?? 0,
                    created_at: postInfo.created_at,
                });
                postsByCollectionId.set(item.collection_id, list);
            });
        }

        return collections.map((col: any) => ({
            id: col.id,
            name: col.name,
            description: col.description,
            cover_url: col.cover_url,
            cover_style: col.cover_style,
            post_count: col.post_count,
            follower_count: col.follower_count,
            view_count: col.view_count,
            only_show_lead_post_in_feed: col.only_show_lead_post_in_feed,
            lead_post_id: col.lead_post_id,
            posts: postsByCollectionId.get(col.id) || [],
        }));
    } catch (error) {
        console.error("Failed to load post collections:", error);
        return [];
    }
}

// 获取关联的学术共创实验室
async function getOriginLabRoom(post: any, coAuthors: any[]) {
    const roomId = post.origin_lab_room_id || coAuthors.find((ca: any) => ca.lab_room_id)?.lab_room_id;
    if (!roomId) return null;

    try {
        const supabase = await createClient();
        const { data } = await supabase
            .from("lab_rooms")
            .select("id, name, room_type")
            .eq("id", roomId)
            .maybeSingle();
        return data || null;
    } catch {
        return null;
    }
}

export default async function PostDetailPage({ params }: PageProps) {
    const { id } = await params;

    const [post, currentUser, collections] = await Promise.all([
        getPost(id),
        getCurrentUser().catch(e => {
            console.error("Failed to fetch current user:", e);
            return null;
        }),
        getPostCollections(id).catch(e => {
            console.error("Failed to fetch collections:", e);
            return [];
        }),
    ]);

    if (!post) {
        notFound();
    }

    // 如果未登录（游客），显示只读预览，且不增加浏览量
    if (!currentUser) {
        return <PublicPostPreview post={post} collections={collections} />;
    }

    // 提取当前帖子所属专栏的所有篇目 ID，用于严格去重
    const collectionPostIds = Array.from(
        new Set(
            collections.flatMap((col: any) => (col.posts || []).map((p: any) => p.id))
        )
    );

    // 增加阅读量（非阻塞）
    incrementViewCount(id);

    // 并行拉取评论、互动状态、作者其他文章、共创者、反向引用以及行间学术批注，压平串行瀑布流
    const [
        comments,
        interactionStatus,
        authorOtherPosts,
        coAuthors,
        backlinks,
        initialAnnotations,
    ] = await Promise.all([
        getComments(id).catch(e => {
            console.error("Failed to fetch comments:", e);
            return [];
        }),
        getPostInteractionStatus(id),
        getAuthorOtherPosts(post.author_id, id, collectionPostIds),
        getCoAuthors(id),
        getBacklinks(id),
        getPostAnnotations(id).catch(e => {
            console.error("Failed to fetch annotations:", e);
            return [];
        }),
    ]);

    const commentIds = comments.flatMap((c: { id: string; replies?: { id: string }[] }) => [
        c.id,
        ...(c.replies?.map((r: { id: string }) => r.id) || []),
    ]);

    // 仅保留确实依赖上一步结果的两次轻量查询，并并行执行
    const [commentLikeStatus, originLabRoom] = await Promise.all([
        getCommentLikeStatus(commentIds),
        getOriginLabRoom(post, coAuthors),
    ]);

    return (
        <PostDetailClient
            post={post}
            comments={comments}
            authorOtherPosts={authorOtherPosts}
            currentUser={currentUser}
            initialIsLiked={interactionStatus.isLiked}
            initialIsBookmarked={interactionStatus.isBookmarked}
            commentLikeStatus={commentLikeStatus}
            coAuthors={coAuthors as any}
            originLabRoom={originLabRoom}
            backlinks={backlinks}
            collections={collections}
            initialAnnotations={initialAnnotations}
        />
    );
}
