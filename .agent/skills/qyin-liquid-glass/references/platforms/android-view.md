# Android View 接入

沿用 Java 或 Kotlin View 主体、Activity/Fragment 生命周期和项目现有主题。核心只用 Android SDK。示例构建采用 compileSdk 36、minSdk 23、Java 17。源码引用 API 33 的 RuntimeShader，编译 SDK 至少 33。旧系统通过受保护的路径使用 Canvas。目标工程能力不同时先评估，避免擅自改全项目 SDK 或引入 WebView。

## 源码位置

复制 [core](../../assets/android/core/) 和 [view](../../assets/android/view/) 所需源码到模块的 `src/main/java/com/qyin/liquidglass/`，保留 [MIT 许可](../../LICENSE-MIT)。用[工具](../tools.md)的 `copy view` 可自动选择。

- 共用 GlassStyle、GlassMotion、GlassShader、GlassLens、GlassFrame。
- 容器加 GlassSurface。需要动态解析 JSON 时加 GlassRecipe。按钮加 GlassButton。连续栏加 GlassStrip 与 GlassTabs。
- 滑块或开关加 GlassRail 与 GlassTrack，再选 GlassSlider 或 GlassSwitch。

## 在原容器内接入

保留原 ID 的引用关系、图标和处理函数。在原布局替换对应视图或装饰内容。GlassButton 是 FrameLayout，内部放无点击、无重复读屏节点的图形。把原点击、长按和可访问名称给外层。不要在两个可点击按钮上重复注册动作。为浮起预留空间，检查父容器是否裁掉反馈。状态保存由原 ViewModel 或宿主负责。

```java
import com.qyin.liquidglass.*;
// 在现有 Activity 的创建流程中
GlassStyle style = new GlassStyle();
style.play = true;
GlassButton play = new GlassButton(this);
play.setContentDescription("播放");
play.addView(icon); // 已创建、尚未挂到父容器的装饰图形
play.setGlassStyle(style);
play.setOnClickListener(v -> togglePlayback());
GlassSurface card = new GlassSurface(this);
GlassStyle matte = new GlassStyle().radius(26f);
matte.material = 1f;
card.setGlassStyle(matte);
style.material = 0f;
play.setGlassStyle(style);
card.addView(play, sizePx, sizePx);
controls.addView(card);
```

现有 XML 可用 `com.qyin.liquidglass.GlassButton` 等全名。保持宿主原来的 dp 尺寸。约 48 dp 起的命中区便于操作。按需设 `style.accent`、`style.foreground` 与 `style.reflection = GlassStyle.Reflection.SOFT`。交互显现用 `GlassStyle.Appearance.INTERACTION`。可用 `GlassStyle.themed(getResources().getConfiguration(), day, night)` 或原主题信号。`setGlassStyle` 复制样式，修改后重新传入即可，不会重置手势。

## 宿主背景

`setBackdrop` 可选。向镜片的局部坐标画可用图片或渐变。下面假设宿主自有一份可以在软件 Canvas 上绘制的图片，显示矩形已知。背景为 cover 时使用真实裁切后的目标矩形。

```java
int[] viewPos = new int[2], imagePos = new int[2];
card.setBackdrop(local -> {
    card.getLocationInWindow(viewPos);
    background.getLocationInWindow(imagePos);
    local.translate(imagePos[0] - viewPos[0], imagePos[1] - viewPos[1]);
    local.drawBitmap(bitmap, null, imageRect, bitmapPaint);
});
```

同窗口的子控件未指定背景时可复用最近容器的取样。多个实例可给样式共用一个 `GlassStyle.Governor`，把 refreshRate 设成实际刷新率。背景变化、父容器滚动或位置改变时让受影响组件 `invalidate()`。避免在回调里解码、申请全屏位图或绘制控件自身。不支持取样就省略回调。`renderer()` 在绘制后可查 agsl、canvas 或 layered。主线程只更新可见局部。页面结束时解除宿主订阅和外部引用。

## 其他三个组件

```java
GlassTabs tabs = new GlassTabs(this);
tabs.addTab(firstLabel);
tabs.addAction(addButton, actionWidthPx);
tabs.addTab(secondLabel);
tabs.setSelectedIndex(currentSlot);
tabs.setListener(slot -> navigateTo(slot));

GlassSlider volume = new GlassSlider(this);
volume.setRange(0, 100, 1);
volume.setValue(currentVolume);
volume.setListener(new GlassSlider.Listener() {
    @Override public void onChange(float value) { setVolume(value); }
});

GlassSwitch repeat = new GlassSwitch(this);
repeat.setChecked(looping);
repeat.setListener(next -> requestLoop(next));
```

- 需要将控件放入原容器，分别设置主题、背景与可访问名称。水平栏的正宽度子项按像素保留，其他项平分剩余空间。槽位从 0 开始，含独立动作。标签已有 click 时保留原监听，由该监听在路由确认后 `setSelectedIndex`。新标签没有监听时才使用 `setListener` 的默认转发。拒绝切页时回写原槽位。
- 滑块设 `setDeferred(true)` 可延迟提交。`onPreview` 只预览，`onChange` 接收用户变化，`onCommit` 表示有效结束，`onCancel` 处理取消。原业务只能在约定入口提交一次。
- 程序回写 `setValue`、`setChecked`、`setSelectedIndex` 都不触发用户请求。异步拒绝后回写真实值。空闲时停止重绘，旋转后从宿主恢复选中、进度和开关。

视频或游戏能提供稳定的背景绘制时，可复用 GlassLens.LiveBackdrop。按[动态背景与组件适配](../live.md)检查坐标、新帧、断流、订阅释放与交互。

## 导航镜片

用 `GlassTabs.Label(context)` 包含图标和标题，再调用 `tabs.addTab(label)`。单一 ImageView 和 TextView 也可直接使用。 默认平滑放大，图标与文字可分别调整。见[连续切换栏](../components/tabs.md)。
