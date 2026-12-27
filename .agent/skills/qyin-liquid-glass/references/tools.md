# 可选本地工具

已有 Node.js 18 或以上时可直接运行 [qyin.mjs](../scripts/qyin.mjs)。无需安装包管理器依赖、联网或运行后台服务。没有 Node 时按[网页](platforms/web.md)、[View](platforms/android-view.md)或[Compose](platforms/android-compose.md)指南复制源码和 [MIT 许可](../LICENSE-MIT)。工具只处理运行库和独立预览，目标项目的控件、回调和配置仍由接入者根据项目连接。

## 复制

在 Skill 根目录运行下列命令，替换示例路径。也可从项目根目录调用安装位置的脚本。目标使用项目内独立目录。若路径有空格需加引号。不要把安装目录路径写进成品。

```sh
node scripts/qyin.mjs copy web ../app/glass button,tabs --dry-run
node scripts/qyin.mjs copy web ../app/glass button,tabs
node scripts/qyin.mjs copy view ../app/src/main/java/com/qyin/liquidglass button,slider
node scripts/qyin.mjs copy compose ../other/src/main/java/com/qyin/liquidglass
node scripts/qyin.mjs inspect ../app/glass
```

- 平台为 `web`、`view`、`compose` 或含两条原生路径的 `android`。二者混用的同一个 Android 模块使用 `android`，避免复制两份核心。组件名用英文逗号连接，可选 button、tabs、slider、switch、surface、recipe，省略即全套。相同目录再次 copy 是增量添加。
- 首次网页复制带 `--light` 可省略 optics.js，仅使用 CSS。追求完整折射时保留 optics.js，给控件接入实际背景。原轻量目录明确要求升级后用 `copy web 目录 组件 --upgrade` 补齐光学文件。
- 工具写入 `qyin-runtime.json`，记录版本、模块和文件摘要。只处理内置清单中的文件。没有原清单、目录内已有同名文件、代码已手改、路径是链接、文件列表不识别等情形会停止。先查现场，手动保留自定义。项目偏好和业务接线放在另外的文件里。

## 单文件和独立预览

在模板中放一次 `<!-- qyin:runtime -->`，位于目标元素初始化代码之前。输出路径必须是新文件。inline 会替换标记，嵌入本地样式、MIT 声明和所需 JavaScript。请继续自行调用组件并检查宿主自身是否仍有远端依赖。

```sh
node scripts/qyin.mjs inline ../sample/source.html ../sample/demo.html button,tabs
node scripts/qyin.mjs preview assets/preview/templates/example.json ../sample/preview.html
node scripts/qyin.mjs check
```

preview 用[示例配置](../assets/preview/templates/example.json)和[控件模板](../assets/preview/templates/controls.html)生成本地独立页面。复制配置后可改 title、button、slider、toggle、tabs、background、foreground、accent、reflection、appearance 和 material（水晶 0 到磨砂 1）。颜色用六位十六进制。可选 image 为配置旁边的本地文件名，限 8 MB 内的 JPG、PNG 或 WebP。文件将嵌入预览，分享前核对隐私。更贴合的布局直接在业务副本中使用 inline。check 只校验随包资源、版本及工作台内嵌的源码，业务验收另做。

## 升级和移除

只在用户提出时执行。先查看清单，保护原工程和配置，检查调用处。升级使用 `--upgrade --dry-run` 查看改动，确认影响后去掉 `--dry-run`。没有 2.x 清单的项目先读[迁移与维护](maintenance.md)。

```sh
node scripts/qyin.mjs inspect ../app/glass
node scripts/qyin.mjs copy web ../app/glass button,tabs --upgrade --dry-run
node scripts/qyin.mjs remove ../app/glass button
node scripts/qyin.mjs remove ../app/glass button --apply
```

remove 默认只列计划。先从宿主解除实际引用，再按明确范围执行。只移除某个实例时调用该实例的 destroy 或去掉原生包装，其他按钮还在使用时保留公共模块。remove 的组件名是**整类资源**，未提供组件名即全部受管资源。只有带 `--apply` 才执行移除，保留其他文件和目录。检查删除清单和版本控制差异，使用原有测试验证。

## 3.0 的容器与配置

```sh
node scripts/qyin.mjs copy web ../app/glass surface,button --dry-run
node scripts/qyin.mjs copy view ../app/viewglass surface
node scripts/qyin.mjs copy compose ../app/composeglass surface,button,recipe
node scripts/qyin.mjs recipe assets/presets/music.json
node scripts/qyin.mjs recipe assets/presets/music.json music button play dark
node scripts/qyin.mjs map assets/presets/music.json ../app/targets.json light
```

`recipe` 检查[便携配置](recipe.md)格式，带场景、类型和名字时打印合并后的显式属性。新名字可用于查看继承值，不能证明真实项目存在该控件。用 `map` 核对整张项目名字表，再返回对应主题的设置。目标缺失时命令失败，不修改宿主文件。单独复制 recipe 可只带解析器和所需样式声明。

2.0 升级时略去组件名且带 `--upgrade` 会保留已装集合及原轻量模式。若要新增容器并保留 CSS 路径，明确传 `surface --upgrade --light`。工具不搜索整个工程。手工核对入口、路由和打包器中有没有重复加载或遗留旧版本。
