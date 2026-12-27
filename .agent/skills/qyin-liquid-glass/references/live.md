# 动态背景与组件适配

## 先找到真正的背景

先看原项目谁在画背景、何时有新画面、坐标和裁切由谁管理。只取玻璃下方可合法读取的那一层，不能把按钮、文字或玻璃本身反复画回去。禁止用定时全屏截图、录屏、遍历整个页面重绘或轮询截图补帧。

| 已有条件 | 接法 |
| --- | --- |
| 静态插图或照片 | 复用原素材和布局。改变时更新，不启动循环 |
| 网页视频 | 把可读的 video 元素直接传给 backdrop。共用同一元素，新帧触发相关组件。旧浏览器仅在播放时检查播放进度 |
| 网页动画或游戏提供独立背景画布 | 复用原有绘制完成通知，按下面示例发布。先核对背景的可读时机、比例、滚动和位置 |
| 多个组件用相同的复杂背景 | 可用[共享绘制](platforms/web.md)缓存一份局部画面。变更时调用 invalidate。需要超时保护时优先用同一个 liveBackdrop 和可读画布 |
| 安卓应用能提供独立的背景绘制 | 用下方 LiveBackdrop 接收新帧。由原应用提供坐标、裁切和稳定的画面 |
| 只有游戏最终合成层、独立渲染窗口、其他应用、受保护内容或跨域不可读的画面 | 先确认引擎能否提供背景层。不能可靠取得时保留透明底、轮廓和触点反馈，说明没有实时折射。不要增设截屏权限或依赖 |

## 让新画面替换旧画面

网页使用 core、optics 和所需组件。让项目自身的绘制循环调用 onBackgroundReady，时间使用同一页面的 performance.now()，不可用视频播放秒数或系统日期。

```js
const q = window.QyinGlass
const live = q.liveBackdrop(backgroundCanvas, { maxAge: 200 })
const panel = q.surface('#panel', { backdrop: live })
const play = q.button('#play') // 在 panel 内继承背景
function onBackgroundReady(frameTime = performance.now()) {
  live.publish(frameTime)
}
```

- 先画完背景再通知。异步来源传原帧时间，写入可变画布**之前**就丢弃乱序和超时结果。通知不能撤销已经覆盖的像素。也可传按视口坐标绘制的回调，画面不可用返回 false。不要每个控件各开一条循环。
- 新帧会合并刷新。主动暂停时调用 `live.pause()` 保留可用画面，已知断流立即调用 `live.unavailable()`。恢复后发布新帧。无新通知超过默认 200 毫秒就撤下旧折射。低帧率背景按正常帧距调整时限。时限只用于判断断流，正常绘制不等待它。自动视频路径按媒体事件处理暂停、等待和恢复，不套用画布时限。
- 页面销毁前退出宿主通知，分别调用 `play.destroy()`、`panel.destroy()`、`live.dispose()`。换源或布局改变后验证第一帧位置和旧订阅释放。静态画布仍可沿用旧挂载方式。
- 安卓 View 调用 `setBackdrop(live)`，Compose 传 `backdrop = live`。由宿主持有一个 `GlassLens.LiveBackdrop(200)`。在主线程用 `live.publish(frameUptimeMillis, painter)` 发布，时间与 SystemClock.uptimeMillis() 同源，painter 实现 GlassLens.Backdrop，按本地坐标画出稳定背景。生产速度过高只交付最新结果。使用 pause、unavailable 和 close 管理生命周期。父子可复用来源和通知，各组件仍可能分别绘制。没有直接接管游戏纹理。

## 让按钮和内容一起动

- 默认 `contentMotion: 'auto'` 保留原规则，按钮跟随，容器内容固定。可选 `follow` 整体跟随、`subtle` 轻微跟随（35%）、`fixed` 内容固定。只动视觉层，点击区域和原业务保持原位。连续栏、滑块和开关保留自己的手势。安卓对应 GlassStyle.ContentMotion 的大写枚举。
- 网页把图标、文字和角标放在同一直接子元素，例如 `<span data-qg-glyph style="display:inline-flex">收藏 <b>3</b></span>`。框架项目改模板，保留绑定和组件标识。只有普通 DOM 的纯文字按钮才考虑 `wrapText:true`。容器仅给可移动的直接装饰子项标 `data-qg-content` 并按需开启 interactive。含输入或滚动内容的卡片默认固定，避免整块移动。安卓容器开启跟随时绘制内容作为一组移动，带交互的容器宜保留默认。
- 先区分装饰和业务状态。检查悬停、按住、拖出、回弹中的底色、边框、投影、伪元素、重复缩放和裁切。仅当原装饰确属重复且不承担定位、角标或状态提示时，才给该按钮加 `isolatePress:true`。它会隐藏原伪元素并压制悬停和按压变换。必要状态用独立内容承载，或保留 `keepHostPaint:true` 并关闭隔离。禁止全局清除样式。
- 在原控件上接入。点击、长按、禁用、键盘、焦点和表单交给宿主。父容器让开子按钮、选字和滚动。自定义网页交互区域可标 `data-qg-interactive`。祖先开始滚动、第二指介入或窗口失焦时，核对没有补点。

## 助手交付前主动检查

修改前先记下原操作结果。修改后在实际页面重放同一组操作。网页可在静止、按住和拖离时分别读取 `console.table(QyinGlass.inspect())`。只在调试时取快照，不要在正式页面逐帧读取样式。

1. 对照 source、state、revision、presented、renderer。用移动色条穿过镜片，检查位置、颜色与方向。sampleAge 是通知到绘制提交的毫秒差，不包含屏幕显示和真实触控延迟。分层时没有折射提交。暂停时年龄增加属正常。故意中断通知，再恢复，确保不留旧图。Android 可检查 available、observerCount 和实际画面。
2. background-unreadable 表示媒体不允许读取，换用可读资源后再测。出现 background 或 check-backdrop 提示时先核查信号、坐标、资源权限和画质。verify-frame-signal 表示普通画布需核实刷新来源。对比单件和多件、静止与快滚。离开页面后确认订阅释放。
3. bare-label、stationary-paint、check-pseudo-paint 和 check-double-transform 分别检查文字绑定、固定底色、伪元素和重复变换。检查裁切、嵌套控件、输入和父级滚动。提示只是线索，无法代替实际操作和画面对照。
4. 在授权范围内仅修复已确认的局部冲突，复跑失败动作和相邻控件，仍有问题就撤回该处适配并说明限制。不得为消除提示覆盖状态色、移除焦点轮廓或阻断原事件。按[验收清单](validation.md)记录测试环境、结果和未测项。
