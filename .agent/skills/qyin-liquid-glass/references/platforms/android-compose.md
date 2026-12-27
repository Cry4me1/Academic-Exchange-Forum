# Jetpack Compose 接入

在现有 Compose 工程中复用 Kotlin、Foundation、UI、Runtime 与协程依赖。无需 XML 或 WebView。样本使用 Kotlin 2.1.21、Compose BOM 2025.05.00、compileSdk 36、minSdk 23。编译 SDK 至少 33，旧系统走受保护的 Canvas 路径。现有版本不同先在原工程编译验证。

用[工具](../tools.md)的 `copy compose`，或复制 [core](../../assets/android/core/) 中 GlassStyle、GlassMotion、GlassLens、GlassShader 到模块 `src/main/java/com/qyin/liquidglass/`。把 [Compose 文件](../../assets/android/compose/) 放在它的 `compose/` 中，保留 [MIT 许可](../../LICENSE-MIT)。共用 GlassState.kt、GlassDrag.kt。容器加 GlassSurface.kt。动态导入 JSON 时加 GlassRecipe.java。按钮加 GlassButton.kt。连续栏加 GlassTabs.kt 与核心的 GlassStrip.java。滑块或开关共用 GlassTrack.kt 与核心的 GlassRail.java。混合项目共用同一份核心。

## 受控调用

```kotlin
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.qyin.liquidglass.*
import com.qyin.liquidglass.compose.*

@Composable
fun Controls(
    selected: Int, volume: Float, looping: Boolean, dark: Boolean,
    togglePlayback: () -> Unit, choose: (Int) -> Unit,
    changeVolume: (Float) -> Unit, changeLoop: (Boolean) -> Unit
) {
    val style = remember(dark) {
        GlassStyle().apply {
            foreground = if (dark) 0xffffffff.toInt() else 0xff132233.toInt()
            accent = if (dark) 0xff91f0da.toInt() else 0xff00674d.toInt()
        }
    }
    val text = TextStyle(color = Color(style.foreground))
    val matte = remember(style) { GlassStyle(style).apply { material=1f; radius(26f) } }
    val clear = remember(style) { GlassStyle(style).apply { material=0f; play=true } }
    GlassSurface(Modifier.fillMaxWidth(), matte) {
      Column(Modifier.padding(16.dp)) {
        GlassButton(togglePlayback, Modifier.size(72.dp), style = clear) {
            BasicText("播放", style = text)
        }
        GlassTabs(3, selected, choose, Modifier.fillMaxWidth().height(60.dp), style = style) {
            BasicText(listOf("主页", "收藏", "最近")[it], style = text)
        }
        GlassSlider(volume, changeVolume, Modifier.fillMaxWidth().semantics {
            contentDescription = "音量"
        }, valueRange = 0f..100f, steps = 99, style = style)
        GlassSwitch(looping, changeLoop, Modifier.semantics {
            contentDescription = "循环播放"
        }, style = style)
      }
    }
}
```

把示例替换成宿主真实图标和业务值。用原 ViewModel 或上层状态恢复页面。重组时保留稳定键。不要额外套 clickable、切换手势或重复的按压动画。`GlassButton` 的 `onLongClick` 只给原本有该操作的按钮。图标放有意义的辅助描述或可见文字。使用 `enabled` 反映真实可用性。

- `GlassTabs` 的 `count` 和 `selected` 按槽位编号。`actions = setOf(2)` 表示第三个槽放独立按钮，该槽由 content 自行绑定。其余槽的内容只放文字或装饰图形。`enabled = { it != 1 }` 可禁用单项，`width = { if (it == 2) 56.dp else Dp.Unspecified }` 可指定宽度。交互显现时用真实选中状态保持底色或文字区别。
- 滑动条 `steps` 指不含两端的档位数。媒体进度可设 `deferred = true`，通过 `onPreview` 显示当前时间，`onCancel` 还原，`onValueChange` 接有效值。不要再从 `onCommit` 重复调用 seek。开关通过 `onCheckedChange` 请求修改，失败时保留已确认值。
- 反光等样式更新时传新样式副本，例如 `remember(style) { GlassStyle(style).apply { reflection = GlassStyle.Reflection.CRYSTAL } }`。不要直接修改已记忆对象却不触发重组。

## 用真实背景

每个组件都可选传 `backdrop = GlassLens.Backdrop { local -> … }`。使用 `Modifier.onGloballyPositioned` 记录控件与背景各自的 `positionInRoot()`。在回调里先平移到背景原点，再按实际裁切绘制可读位图或几何。坐标单位是像素。让绘制阶段读取背景版本和位置，避免每帧重组整棵 UI。背景回调不能包含玻璃自身。未传入时从同一根布局中的上层容器继承。层级间仅平移时可自动换算原点。跨弹窗或有缩放旋转时单独提供准确的背景，没有可靠图层时使用分层光影。

组件在离开组合时释放订阅和局部资源。宿主仍需处理外部背景流的启停。验证嵌套纵向滚动、系统取消、外部回写、状态恢复和读屏。

视频或游戏能提供稳定的背景绘制时，可复用 GlassLens.LiveBackdrop。按[动态背景与组件适配](../live.md)检查坐标、新帧、断流、订阅释放与交互。

## 导航镜片

已有 `GlassTabs` 可继续接收原内容。图标栏或图文栏用 `GlassTabsWithIcons`，图标放在尾随插槽，标题放在可选的 `caption`。独立动作只由尾随插槽提供。 默认平滑放大，图标与文字可分别调整。见[连续切换栏](../components/tabs.md)。
