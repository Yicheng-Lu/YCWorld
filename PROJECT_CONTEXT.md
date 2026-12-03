# YCWorld 项目交接说明

## 项目目标

情侣旅行与回忆记录网站，中文界面，适配 iPhone 和桌面，温馨、简约。GitHub 仓库：<https://github.com/Yicheng-Lu/YCWorld>；在线预览：<https://yicheng-lu.github.io/YCWorld/>。

## 技术与目录

- 原生 HTML、CSS、JavaScript；无 Node.js 构建步骤。
- `index.html` 是入口；`src/js/` 按 app、地图、回忆、网页设置、情侣资料、句子库拆分；`src/css/` 放样式。
- `assets/maps/` 是离线地图数据；`assets/presets/` 是预置素材分类目录。
- Docker 本地预览：在项目目录执行 `docker compose up -d`，打开 `http://localhost:8080`；停止用 `docker compose down`。
- 发布源为 GitHub Pages 的 `master` 分支根目录；推送后 Pages 自动部署。

## 已有功能

- 中国/世界离线矢量地图，足迹与愿望地点记录，并同步显示在回忆中。
- 回忆支持多图片、多视频、选择图片封面、详情页及动态分类。
- “网页设置”集中编辑站点标题、Logo、双方头像、称呼和在一起的日期。
- “纪念日”页展示在一起的天数，并支持增删其他纪念日。
- 首页句子库与情侣资料可在本地编辑。

## 数据边界

回忆、情侣资料、分类、纪念日以及上传媒体保存在当前浏览器的 localStorage / IndexedDB 中，不随 GitHub 仓库或 Pages 自动同步。换电脑时 Git 只能带走代码；如需迁移这些用户数据，需要另外实现导出/导入或云端存储。

## 新电脑继续开发

```powershell
git clone https://github.com/Yicheng-Lu/YCWorld.git
cd YCWorld
```

之后在 Codex 打开这个项目目录，开新对话并说明：“先阅读 `PROJECT_CONTEXT.md`，再查看当前代码，基于现有实现继续修改。”后续同步用 `git pull --rebase origin master`；改完后 `git add -A`、`git commit`、`git push origin master`。
