"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HoldConfirmButton } from "@/components/ui/hold-confirm-button";
import { LiquidLoader } from "@/components/ui/liquid-loader";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useNotifications } from "@/hooks/useNotifications";
import { prefersReducedMotionNow } from "@/lib/motion-tokens";
import { Bell, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NotificationItem } from "./NotificationItem";

interface NotificationCenterProps {
  currentUserId: string;
}

/** UI Moments 通知铃阻尼摆动图标 */
function BellSwingIcon({ swingKey }: { swingKey: number }) {
  const bodyRef = useRef<SVGGElement | null>(null);
  const clapperRef = useRef<SVGPathElement | null>(null);
  const prevKeyRef = useRef<number>(swingKey);

  useEffect(() => {
    if (swingKey === prevKeyRef.current) return;
    prevKeyRef.current = swingKey;
    if (prefersReducedMotionNow()) return;

    const swingAngles = [0, 14, -10, 6, -3, 0];
    const body = bodyRef.current;
    const clapper = clapperRef.current;

    const bodyAnim = body?.animate?.(
      swingAngles.map((deg) => ({ transform: `rotate(${deg}deg)` })),
      { duration: 580, easing: "ease-out" }
    );
    const clapperAnim = clapper?.animate?.(
      swingAngles.map((deg) => ({
        transform: `translateX(${deg * 0.08}px) rotate(${-deg * 1.3}deg)`,
      })),
      { duration: 580, delay: 40, easing: "ease-out" }
    );

    return () => {
      bodyAnim?.cancel();
      clapperAnim?.cancel();
    };
  }, [swingKey]);

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 fill-none stroke-current overflow-visible"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g
        ref={bodyRef}
        style={{ transformBox: "view-box", transformOrigin: "12px 3px" }}
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      </g>
      <path
        ref={clapperRef}
        d="M10.3 21a1.94 1.94 0 0 0 3.4 0"
        style={{ transformBox: "view-box", transformOrigin: "12px 3px" }}
      />
    </svg>
  );
}

export function NotificationCenter({ currentUserId }: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [swingKey, setSwingKey] = useState(0);
  const prevUnreadRef = useRef<number>(0);

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications(currentUserId);

  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setSwingKey((k) => k + 1);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0) {
      setSwingKey((k) => k + 1);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    await markAsRead([notificationId]);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleDelete = async (notificationId: string) => {
    await deleteNotification(notificationId);
  };

  const handleClearAll = async () => {
    await deleteAllNotifications();
  };

  // 根据通知类型跳转到相应页面
  const getNotificationLink = (notification: (typeof notifications)[0]) => {
    switch (notification.type) {
      case "like":
      case "comment": {
        return notification.related_id
          ? `/posts/${notification.related_id}`
          : null;
      }

      case "friend_request":
      case "friend_accepted": {
        return "/friends";
      }

      case "message": {
        return notification.from_user_id
          ? `/messages?user=${notification.from_user_id}`
          : "/messages";
      }

      case "mention": {
        return notification.related_id
          ? `/posts/${notification.related_id}`
          : null;
      }

      case "duel_invite":
      case "duel_accepted":
      case "duel_rejected": {
        return notification.related_id ? `/duels` : "/duels";
      }

      case "system": {
        if (notification.title.includes("2026 Scholarly 年度学术报告"))
          return "/annual-2026";

        return notification.related_id
          ? `/posts/${notification.related_id}`
          : null;
      }

      default: {
        return null;
      }
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="通知"
        >
          <BellSwingIcon swingKey={swingKey} />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 text-[10px] font-medium tabular-nums animate-in zoom-in-75 duration-180 ease-[var(--ease-out-snappy)] motion-reduce:animate-none"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[380px] sm:w-[400px] p-0 flex flex-col max-h-[520px] rounded-3xl border-0 overflow-hidden"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 select-none">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-sm text-foreground">通知</h3>
            {unreadCount > 0 && (
              <span className="text-xs bg-primary/10 text-primary font-medium tabular-nums px-2 py-0.5 rounded-full">
                {unreadCount} 未读
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllAsRead}
                className="h-7 px-2.5 text-xs gap-1 text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                title="全部标为已读"
              >
                <Check className="h-3.5 w-3.5" />
                <span>全部已读</span>
              </Button>
            )}

            {notifications.length > 0 && (
              <HoldConfirmButton
                onConfirm={handleClearAll}
                label="清空"
                doneLabel="已清空"
                hintText="长按清空全部通知"
                className="h-7 px-2.5 text-xs"
              />
            )}
          </div>
        </div>

        {/* 渐变消融内部光缝 */}
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent" />

        {/* Notifications List (原生流畅滚动，无截断) */}
        <div className="flex-1 min-h-0 max-h-[380px] overflow-y-auto overscroll-contain p-2 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <LiquidLoader variant="tide-ring" size={24} className="text-muted-foreground" label="加载通知中" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Bell className="h-10 w-10 mb-2 opacity-40" />
              <p className="text-sm font-medium">暂无通知</p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">
                有新动态时会在此提醒您
              </p>
            </div>
          ) : (
            notifications.map((notification) => {
              const link = getNotificationLink(notification);

              return link ? (
                <Link
                  key={notification.id}
                  href={link}
                  className="block focus:outline-none"
                  onClick={() => setOpen(false)}
                >
                  <NotificationItem
                    notification={notification}
                    onMarkAsRead={() => handleMarkAsRead(notification.id)}
                    onDelete={() => handleDelete(notification.id)}
                  />
                </Link>
              ) : (
                <div key={notification.id} className="block">
                  <NotificationItem
                    notification={notification}
                    onMarkAsRead={() => handleMarkAsRead(notification.id)}
                    onDelete={() => handleDelete(notification.id)}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="flex-shrink-0 p-2 pt-0">
            <div className="h-[1px] w-full mb-2 bg-gradient-to-r from-transparent via-zinc-200/80 dark:via-zinc-800/80 to-transparent" />
            <Link href="/notifications" onClick={() => setOpen(false)}>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center text-xs h-8 text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                查看全部通知
              </Button>
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
