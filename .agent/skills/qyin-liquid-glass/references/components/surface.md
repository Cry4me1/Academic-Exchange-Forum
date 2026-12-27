# 通用玻璃容器 GlassSurface

用在面板、信息卡片、工具栏、搜索框外壳、输入栏和应用浮层。前景是宿主真实内容，尺寸随布局变化。默认静态容器不提交操作，只有轻微跟随反光。用 `glint:false` 关掉，减少动态效果也会停用。独立动作优先用[按钮](button.md)。

| 平台 | 最小接入 |
| --- | --- |
| [网页](../platforms/web.md) | `const panel=QyinGlass.surface('#card',{material:1,backdrop:scene})`。传可容纳子元素的布局节点。玻璃层追加在末尾，检查直接子级和末子选择器 |
| [View](../platforms/android-view.md) | `GlassSurface` 是 FrameLayout。设置样式和背景，把内容按原尺寸挂入。若原区域可点，沿用一个点击入口 |
| [Compose](../platforms/android-compose.md) | `GlassSurface(modifier,style,backdrop) { ... }` 保留原子控件。原本可点击的外壳可传 `interactive=true` 并保留原 clickable |

- 轮廓优先沿用原尺寸和圆角。网页从 CSS 读取，或用 `radius:20`、`radius:[28,28,8,8]`，单位为 CSS 像素。安卓用 `style.radius(20f)` 或 `style.corners(28f,28f,8f,8f)`，单位为 dp，顺序为左上、右上、右下、左下。过大的角会按比例缩小。
- 凹槽等特形可给网页 `clip:'polygon(...)'`，View 调 `setGlassPath(path)`，Compose 传 `path`。安卓路径按本地像素随尺寸重建。只裁切玻璃层，特殊外形简化光影，不改变宿主命中区。原有前景裁切规则仍由宿主定义。
- 嵌套时只取背景。默认 `blend` 让按钮静止随外层，按住向自身材质过渡，松开恢复。想静止也清澈，用 `through` 配 `material:0`。始终随外层材质用 `inherit`。子控件可复用同一坐标系的外层背景。跨窗口或旋转缩放时单独提供位置正确的取样。
- 网页 `interactive:true` 只增加外壳的按压反馈，仍需原点击或键盘事件。自定义子控件可标记 `data-qg-interactive`。静态容器上不要重复套整卡手势。长内容让内部列表或文本区域负责滚动。

选择[输入](../scenes/input.md)、[滚动](../scenes/scroll.md)或[浮层](../scenes/overlay.md)中实际遇到的问题检查。

## 单块玻璃展开与收起

已有过渡动画时优先让玻璃跟随原布局。需要联动内容显隐时，只把进度传给下面的 seek 方法。新交互才由青音驱动进度。零为收起，一为展开。展开中反向只换目标，接管时读取当前位置。拖动只绑定独立手柄，取消回到原目标。宿主管理真实尺寸、焦点、读屏状态和点击，折叠后隐藏的输入框不能留在键盘焦点链中。只插值外壳的位置、尺寸与半径。图标保持比例，文字按原字号淡入。

网页可用现有容器和展开按钮。以下示例假定折叠高度为 64 像素，内容区不含触发按钮。

```js
let expanded = false
const panel = QyinGlass.surface(shell, {
  backdrop: photo, material: 0, clarity: 1, smoothing: 1,
  onExpansion(p, alpha) {
    shell.style.height = (64 + 180 * p) + 'px'
    shell.style.borderRadius = (32 + 10 * p) + 'px'
    details.style.opacity = alpha
  }
})
function setExpanded(open) {
  expanded = open
  if (!open && details.contains(document.activeElement)) toggle.focus()
  details.inert = !open
  toggle.setAttribute('aria-expanded', String(open))
  panel.expand(open)
}
setExpanded(false)
toggle.addEventListener('click', () => setExpanded(!expanded))
```

- 网页用 `panel.expansion` 读当前位置，`panel.seekExpansion(p)` 接管，`panel.releaseExpansion(speed)` 返回松手目标并继续运动。组件卸载调 `panel.destroy()`。宿主已有的打开动作只接一次。
- View 用 `surface.setExpansionListener((p, alpha) -> { ... })` 更新布局和内容透明度。调用 `expand(open)`、`expansion()`、`seekExpansion(p)` 和 `releaseExpansion(speed)`。脱离窗口时停帧。
- Compose 在稳定位置调用 `val transition = rememberGlassExpansion(style)`，根据 `transition.progress` 设置 Modifier 的尺寸和圆角，`transition.contentAlpha` 控制内容层。使用 `expand(open)`、`seek(p)`、`release(speed)`。保留原来的 clickable、滚动和返回行为。
- 速度单位是每秒走过多少个全程，朝展开方向为正。减少动态时，点击和松手直接到位，手动 seek 仍跟随输入。展开过程不写入持久配置。
