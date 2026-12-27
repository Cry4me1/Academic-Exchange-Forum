---
name: qyin-liquid-glass
description: 为 HTML、React、Vue、WebView、Electron、Android View 和 Jetpack Compose 设计、接入、预览、调整或移除青音液态玻璃（Qyin Liquid Glass）。适用于玻璃卡片与面板、搜索和聊天栏、浮层、导航、按钮、滑动条、开关，以及“只让播放键更透”“按住才显现”“回弹慢一些”、离线工作台 JSON 和旧项目升级。
---

# 青音液态玻璃 3.0

先定位页面、目标实例、现有版本和真实事件。保留原技术栈、布局、图标、主题、业务状态和无障碍操作。用日常语言说明手指按下、拖动和松开的感受。普通技术选择自行处理。

## 按用户的范围行动

- 只讨论就给建议。只想试效果可打开[离线工作台](assets/preview/GlassStudio.html)。要求先看自己的页面就用隔离副本，保留正式工程原样。
- 只改一处就只改该实例的指定属性。先找既有绑定，按[自然语言微调](references/customization.md)调整。不要为一次微调加载整个工作台、重新选风格或升级全套运行库。
- 第一次泛指整页时给出局部点缀、**均衡适配（默认推荐）**、全局玻璃三档，说明具体会动哪些地方。明确指定、已有选择或委托判断时直接执行。参见[范围与预览](references/workflow.md)。
- 收到工作台指令或配置先[核对目标](references/recipe.md)，按[用户原话](references/customization.md)区分要改的效果与保留项。跨对话、升级、移除或遇到手改核心时先读[维护指南](references/maintenance.md)。只在关键目标对不上、业务可能改变或需要大幅重构时确认。

## 只读相关部分

| 要改什么 | 读哪里 |
| --- | --- |
| 容器、卡片、面板、展开与收起 | [GlassSurface](references/components/surface.md) |
| 动作与状态控件 | [按钮](references/components/button.md) · [连续切换栏](references/components/tabs.md) · [滑动条](references/components/slider.md) · [开关](references/components/switch.md) |
| 视频、游戏画布、断流、文字跟随、重复投影或按压冲突 | [动态背景与组件适配](references/live.md) |
| 搜索、密码、多行输入 | [输入与键盘](references/scenes/input.md) |
| 导航、滚动列表、悬浮工具栏 | [滚动与嵌套](references/scenes/scroll.md) |
| 弹窗、抽屉、应用菜单 | [浮层交接](references/scenes/overlay.md) |

新增接入再选[网页](references/platforms/web.md)、[View](references/platforms/android-view.md)、[Compose](references/platforms/android-compose.md)或[其他平台](references/platforms/other.md)。用[可选工具](references/tools.md)或手动复制对应源码和 [MIT 许可](LICENSE-MIT)。不把预览素材、工作台或安装路径带进应用。

只折射可靠的背景，不用定时截图模拟动态玻璃。保留原点击、长按、取消和可中断动画。细节按需查[设计](references/design.md)、[材质](references/materials.md)、[手感](references/interaction.md)、[画质](references/performance.md)。接入完成后主动按[验收清单](references/validation.md)检查目标和相邻控件，重放原操作，只修复确认的局部冲突并复测，说明修改位置、如何体验、回退方式、实测范围与限制。
