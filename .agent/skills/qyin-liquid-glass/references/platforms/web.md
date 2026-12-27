# 网页接入

确认宿主是传统 HTML、组件框架、原有 WebView 或离线单文件。保留实际 button、链接、range、checkbox 和业务监听。找到状态归属、长按、滚动区域、主题、已知背景和源文件入口。重用已有运行库，避免同页加载多套版本。

## 按需复制

复制 [网页源码](../../assets/web/) 中所需文件和 [MIT 许可](../../LICENSE-MIT) 到项目，或用[本地工具](../tools.md)。按下列顺序作为普通脚本加载，等 DOM 就绪再挂载。打包工程可在客户端入口按顺序静态导入这些有副作用的模块。访问 `window.QyinGlass`。

| 需求 | 依次载入 |
| --- | --- |
| 共用 | `glass.css`、`core.js`，有可采样背景时加 `optics.js` |
| 容器 / 动态配置 | `surface.js` / 可选 `recipe.js` |
| 按钮 | `button.js` |
| 连续栏 | `tabs.js` |
| 滑块或开关 | 共用 `track.js`，再选 `slider.js` 或 `switch.js` |

单文件项目把样式放入 style、源码和许可放入 script，保留原初始化顺序。可使用 [inline](../tools.md)。直接以 file 地址断网打开。已有内容安全策略时遵守原策略和打包方法。

## 最小示例

以下假设项目已提供 `#play` 按钮、已绑定的点击逻辑及 `#scene` 画布。添加玻璃不会创建播放器。图形用直接子级 svg、img 或包在 `data-qg-glyph` 内。真实可点击元素保留固定尺寸、可访问名称、焦点和状态。

```html
<link rel="stylesheet" href="glass/glass.css">
<script src="glass/core.js"></script>
<script src="glass/optics.js"></script>
<script src="glass/button.js"></script>
<script>
  const glass = window.QyinGlass
  const scene = document.querySelector('#scene')
  glass.configure({ reflection: 'soft', backdrop: scene })
  const playGlass = glass.button('#play', { play: true, material: 0 })
</script>
```

背景为已有 canvas、图片、视频帧或回调。画布按显示矩形取样。无边框图片和视频可用 cover 或 contain，支持两项百分比或像素位置。复杂裁切、变换、渐变或滚动图层按显示坐标复绘。例如传入 `backdrop(ctx, bounds) { ctx.drawImage(bitmap, x, y, width, height) }`，坐标使用当前视口 CSS 像素。上下文已平移到局部区域。`bounds` 给出 left、top、width、height。无法读取时返回 false。不能安全取样时省略背景，保留 CSS 分层玻璃和交互。

图片加载、内容重绘、字体或布局改变后调 `glass.refresh()`。滚动、窗口变化、观察到的尺寸变化自动刷新。视频优先订阅原生新帧和状态事件。连续画布用 liveBackdrop。详见[动态取样与诊断](../live.md)。切勿把玻璃本身画进背景。

## 容器与共享取样

在 core.js 后加载 surface.js。用 `glass.surface('#card',{material:1})` 装饰原布局，子按钮默认从最近的容器取得单独指定的背景，再回到全局背景。单件或同类明确提供的背景优先。若需要单独停用本地背景，给该句柄指定 `backdrop:null`。原 CSS 样式尽量保留，必要时只降低容器自身的不透明底色。复杂图层可用 `const layer=glass.sharedBackdrop(host,(ctx,w,h)=>drawLocalScene(ctx,w,h))`，把 layer 传给多个组件的 backdrop。绘制使用宿主本地 CSS 坐标。内容变化后调用 `layer.invalidate()`，不用时 `layer.dispose()`。它只复用明确提供的画面。

## 控件与状态

```js
const bar = glass.tabs('#pages', { keyboard: true })
const volume = glass.slider('#volume')
const loop = glass.switch('#repeat')
```

- `#pages` 内用原生按钮，加 `data-qg-tab` 或既有 `role="tab"`。保留真实 `aria-current` 或 `aria-selected`。加号用 `data-qg-action`，可另接 `button`。用 CSS 排列并给定高度与内边距。默认调用真实目标的 click。新控件可改用 `onSelect(index, node)` 加 `getSelected()`，避免原监听重复提交。索引仅计算导航项。键盘已有方向键逻辑时不传 `keyboard:true`。`reselect:true` 保留同项重选。复杂标签可用 `highlight:false` 并复用宿主裁切。
- `input[type=range]` 和 `input[type=checkbox]` 保留在表单中。组件会在原位增加一个 span 外壳，按父容器提供宽度。`--qg-width`、`--qg-height`、`--qg-rail`、`--qg-track`、`--qg-accent`、`--qg-rest` 用于匹配主题。留出焦点与浮起空间，检查直接子级 CSS 选择器。代码改值后调用句柄 `sync()`。
- `glass.slider('#seek', { defer: true, onPreview: showTime, onCancel: restoreTime })` 可延迟拖动提交，原 change 负责跳转。已有菜单接管时调用按钮句柄 `consume()`。保留快捷键与键盘激活。
- `glass.configure({theme:'dark',dark:{reflection:'subtle'},components:{tabs:{reflection:'soft'}}})` 设置项目级规则。`theme:'auto'` 读取系统偏好，项目自管主题时随实际主题更新。`playGlass.update({reflection:'crystal'})` 只改实例。`playGlass.update({reflection:undefined})` 让它重新跟随上层反光，保留其他局部设置。传入完整嵌套对象，更新为浅合并。`glass.get(el)` 查已有句柄。重复挂载同类型只更新配置。`handle.destroy()` 还原当前实例，`glass.destroy()` 清理全页。

## React、Vue、WebView 和 Electron

客户端渲染完成后传真实元素引用。React 在 `useLayoutEffect` 中挂载并返回清理函数，Vue 在 `onMounted` 挂载、`onBeforeUnmount` 清理。输入框使用稳定的专用父容器。卸载前先销毁句柄，避免虚拟 DOM 移除外壳后的重复挂载。保留受控字段的 onChange 或 v-model，宿主改值和拒绝请求后主动同步。切样式用 update，避免每次重渲染重建弹簧。服务端渲染阶段不要访问 window。

```js
useLayoutEffect(() => {
  const h = window.QyinGlass.button(playRef.current, { play: true })
  return () => h.destroy()
}, [])
```

```js
let handle
onMounted(() => { handle = window.QyinGlass.slider(volumeRef.value) })
onBeforeUnmount(() => handle?.destroy())
```

已有 WebView 复用原资源打包和安全策略。测返回、页面复用、后台恢复与渲染能力。无 WebGL 时验证高光、表单、键盘和滚动。原生 Android 工程优先读对应原生指南。

Electron 在渲染页面加载 Web 组件，保留上下文隔离、沙箱和现有内容安全策略。无需打开 Node 集成或给页面增加宿主权限。WebView 只对可控内容启用脚本。两者都应分别验证前进后退、恢复可见和销毁。页面进入返回缓存时保留实例，恢复后调用 refresh。确定页面卸载时释放句柄、视频帧回调和共享缓存。

## 导航镜片

用 `data-qg-icon` 和 `data-qg-text` 标识图文，单项保留宿主原貌可标 `data-qg-native`。 默认平滑放大，图标与文字可分别调整。见[连续切换栏](../components/tabs.md)。
