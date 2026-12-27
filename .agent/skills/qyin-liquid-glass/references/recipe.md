# 便携视觉配置

工作台导出的 JSON 用 `schema:3`。只存用户指定的视觉属性和作用范围。原图标、文案、点击、播放、背景、选择状态、慢放、分屏和临时画质都留给宿主。运行库清单和[项目记录](maintenance.md)独立保存。只做一次微调可直接改项目已有设置。

## 从工作台交接

“应用到项目”只生成交接材料，不接触目标工程。工作台里的场景和组件名是示例，尤其是 library 下的模板。不要根据图标、位置或同名 ID 猜测对应。先定位应用中的真实实例，再核对类型和范围。按[用户原话](customization.md)判断要达到的效果。只带走一个实例时，上层已指定的属性会按主题合并到这一个实例，其他实例不应一起改变。

顶部导出保存当前应用场景配置或当前模板。“导出本次 JSON”只带交接窗口选定的范围和内容。差异只比较范围内各层显式设置，分别处理常规属性和主题例外。新增值即使与上层相同，仍代表一个局部覆盖。差异配置仅作为项目补丁，按属性合并到已有设置，不得把未列出的属性当成删除请求。删除覆盖需按指令在已经确认的层级移除，不能用空值代替。工作台的导入是载入一份配置，可能替换当前预览，可从调节记录恢复导入前的状态。

## 先核对目标

项目中为每个场景列一张稳定的名字表。使用字母开头、其后是字母、数字、下划线或连字符，最长 64 字符。例如音乐场景有卡片、播放键和新增的下载键。

```json
{"music":{"card":"surface","play":"button","download":"button"}}
```

从[音乐](../assets/presets/music.json)、[聊天](../assets/presets/messages.json)或[相册](../assets/presets/reading.json)开始。名字表对应项目真实实例。类型为 surface、button、tabs、slider 或 switch。遇到场景缺失、类型不符、陌生 ID 或不兼容版本时保留当前配置，列出没对应上的目标，先修正映射。不要按图标猜测，也不要将局部要求扩大到全页。

## 四层合并

依次读取 `defaults`、`scenes.music.defaults`、`scenes.music.groups.button`、`scenes.music.items.play.style`。每层先常规属性，再取本层当前主题的 `light` 或 `dark`。各属性单独覆盖。只恢复播放键材质就删除其 `material`，保留反光和局部主题设置。场景须有 defaults、groups、items 三个对象。单件记录有 type 和 style。列表中新增同类实例继承组设置。

## 选择一种接入路径

- 构建前用[本地工具](tools.md)的 `map` 检查完整名字表并生成本次主题对应的属性表。可只把结果中的必要属性接入现有配置，省去运行时解析器。
- 网页需要动态导入时增加 `recipe.js`。先执行 `const draft=QyinRecipe.parse(text)`，再 `QyinRecipe.verifyTargets(draft,targets)`。全部校验成功后才替换当前数据。用 `QyinRecipe.resolve(draft,'music','button','play','dark')` 取得显式属性，交给对应句柄。重新应用时先清掉上个方案独有的属性，传 undefined 即恢复继承。保留原有 `backdrop`、`play` 与回调。
- 安卓额外复制 `GlassRecipe.java`。在绘制外执行 `new GlassRecipe(text)`，对 `Map<String,Map<String,String>>` 调用 `verifyTargets`，再用 `resolve("music","button","play",true)` 获得完整样式。最后的 true 表示深色。重新接上原主题色、外形和业务角色。捕获 JSONException，失败保留旧方案。Compose 由宿主缓存解析结果。

单文件不超过 262144 个字符，每个对象最多 256 项。按[参数说明](customization.md)校验范围。已有主题例外优先保留。交接时只记录项目相对位置和稳定标识。

从 3.0.0-rc.2 起，样式支持 `clarity`、`smoothing`，数值范围 0 到 1。沿用 schema 3 和原有继承次序。rc.1 读取包含这些字段的文件会拒绝导入，请先升级运行库。文字区位置、展开状态和手势由宿主设置。详见[材质](materials.md)和[容器](components/surface.md)。

从 3.0.0-rc.4 起，schema 3 可选 contentMotion（auto、follow、subtle、fixed）。旧配置缺省沿用原手感。旧运行库不识别该字段时需先升级。背景来源、wrapText 和 isolatePress 留在宿主。见[动态背景与组件适配](live.md)。

## 连续切换栏

连续切换栏 `tabs` 支持以下配置。按属性继承，未写入的字段继续跟随上层。使用新字段前先升级运行库。旧版导出的配置仍可读。想保留旧栏视觉时指定 `tabMode` 为 `original`。

| 字段 | 范围 | 默认 |
|---|---|---|
| tabMode | smooth 平滑放大、lens 真实放大、original 原版 | smooth |
| tabIconScale | 1–1.20 | 1.18 |
| tabTextScale | 1–1.15 | 1.08 |
| tabMask | 布尔值，遮住镜片下的原始前景 | true |
| tabAccent | 布尔值，是否使用项目强调色 | true |

关闭强调色保留放大。原版忽略倍率和动态遮罩。关闭全部前景增强由宿主指定 `highlight:false`。详见[连续栏](components/tabs.md)。
