# 慢慢 · 我们的故事

一个面向手机和桌面的情侣旅行与回忆记录网站。前端使用原生 HTML、CSS 和 JavaScript，不需要 Node.js 构建。地图边界数据以本地 GeoJSON 打包，页面不依赖在线地图瓦片。

## 本地预览

Windows 开发预览推荐使用 Docker Desktop 和 `compose.yaml`：运行 `docker compose up -d` 后访问 `http://localhost:8080`；编辑项目文件后刷新浏览器即可看到变化，运行 `docker compose down` 停止。容器内使用 Linux 版 Nginx，和之后 Ubuntu 部署的运行方式一致。也可使用项目附带的 Windows Nginx 包：运行 `start-preview.cmd`，停止服务运行 `stop-preview.cmd`。Windows 原生版 Nginx 只用于本机预览，官方将其标为 beta。

也可以不安装 Nginx，使用 Python 临时预览：

```powershell
python -m http.server 8080
```

## GitHub Pages 在线预览

仓库推送到 `main` 或 `master` 分支后，`.github/workflows/pages.yml` 会自动发布静态网站。首次发布前，在 GitHub 仓库打开 **Settings → Pages**，将 **Build and deployment → Source** 设为 **GitHub Actions**。工作流完成后，可从 Pages 页面或 Actions 部署记录打开预览地址。

地图数据和网页文件由工作流一起发布。情侣资料、回忆和媒体目前只保存在录入数据的浏览器中，不会随网站发布，也不会自动同步到另一台设备。

需要部署到 Ubuntu 22.04 时，可以使用 Docker：

```sh
docker build -t manman-journal .
docker run -d --name manman-journal --restart unless-stopped -p 8080:80 manman-journal
```

然后打开 `http://服务器地址:8080`。在 Ubuntu 22.04 的 2 vCPU / 2 GiB 服务器上，静态页面由 Nginx 提供服务，不需要常驻应用运行时或数据库。

## 当前包含

- 首页、旅游地图、回忆列表和回忆详情，适配 iPhone 窄屏并为底部安全区留白。
- 中国与世界离线地图：按缩放级别展示中文国家、省级边界和城市名称；文字会根据当前地图层级和缩放范围自动调整大小与避让，点击城市名称创建足迹，地图空白处只用于平移。
- “去过”和“想去”使用不同颜色的图钉。鼠标悬停图钉可查看地点缩略预览，手机上可点按查看详情。
- 地点记录同时作为旅行回忆显示在回忆板块，修改和删除都会作用于同一条记录。
- 日常回忆支持标题、地点、日期、描述、图片和视频附件。
- 文字数据和媒体文件保存在当前浏览器的 IndexedDB 中；不会上传到服务器。

## 数据与地图说明

现阶段是单设备个人记录原型：浏览器清理站点数据或更换设备后，记录不会自动迁移；没有账号、云端备份或两人实时同步。服务器只托管静态网站文件。

地图来自 Natural Earth 5.1.2：世界国家和一级行政区采用 1:50m 矢量数据，中国省级边界为同一数据的省界子集，城市坐标采用 1:10m populated places，7,342 个城市名称使用其 `NAME_ZH` 中文字段。完整离线数据包含在 `maps` 目录中，不依赖在线地图瓦片。城市图层是城市/聚居地标注点，不含街道、道路、实时 POI 或地址搜索；离线矢量街道图可在后续增加 OpenStreetMap 瓦片。

## 个性化与地图操作

地图支持滚轮缩放、拖动平移、右上角按钮缩放，以及手机双指缩放；切换中国/世界地图会回到完整视野。情侣卡片的“编辑名字和纪念日”可修改双方称呼和在一起的日期，天数会根据日期自动计算。这些个人设置保存在当前浏览器。

情侣资料也支持上传头像照片或使用表情。首页左下句子卡片可进入句子库，添加、编辑、删除句子并设置首页展示项；句子内容保存在当前浏览器。拖动地图平移时不会再误触发地点新增。
