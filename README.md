# Noblecraft Atlas

一套面向 Dynmap 的中文卫星图前端。沿用服务器已有的世界、地图视角和标记图层。玩家可以搜索地点、在线玩家或坐标，收藏地点，查看周边，也可以点「随便逛逛」自动游览。

[下载安装包](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/releases/latest/download/Noblecraft-Atlas.zip) · [所有版本](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/releases) · [基础配置](atlas/config.js) · [扩展配置](docs/configuration.md)

## 先试用，保留原首页

1. 确认现有 Dynmap 网页能正常打开。下载发布页里的 **Noblecraft-Atlas.zip**，解压到本机。
2. 只把解压得到的 `atlas/` 文件夹复制到 Dynmap 网页根目录，通常是 `plugins/dynmap/web/`。保留里面已有的文件和 `tiles/`。
3. 在原地图根地址后加上 `atlas/index.html`。例如，地图挂在 `/maps/` 下时，试用地址就是 `/maps/atlas/index.html`。

网页直接读取同一站点的 Dynmap 数据，无需填写服务器地址、安装前端依赖或重新渲染地图。请通过服务器访问，双击本地 HTML 无法加载地图。

**设为首页**　先把原来的 `index.html` 备份到网页目录之外，再将安装包顶层的 `index.html` 复制到网页根目录。保留旁边的 `atlas/`，两个入口共用同一份配置。恢复旧首页时换回备份即可。

**升级**　备份现有的 `atlas/config.js`，更新网页文件后对照新版配置合并自己的修改。使用首页入口时同时更新顶层的 `index.html`。

## 默认行为

- 世界、视角和分类显示服务器提供的名称。未指定样式的图层使用通用图钉，按图层 ID 分配稳定的颜色。
- 地图支持图层开关、玩家跟随、地点分享、附近地点和自动游览。收藏与显示偏好保存在访客的浏览器中。
- 「随便逛逛」从默认可见、有名称的地点中抽取。聊天和玩家信息取决于服务器开放的功能。
- 航线、跨世界交通网络和边界效果默认关闭。安装包内没有预设的站点、票价、地点分类或世界边界。

## 按自己的服务器调整

直接编辑 [atlas/config.js](atlas/config.js)。保留默认值就能使用。要给某个图层指定图标和颜色，只需替换其中的 `groups` 字段，例如把 ID 为 `builders` 的图层放在前面。

```js
groups: {
  builders: { model: 'castle', color: '#478ec7', card: '#a9d9ff', order: 1 },
},
```

这里的 `builders` 是示例 ID。图层名称仍取自 Dynmap。如何找 ID、设置品牌、添加航线和交通线路，见[配置指南](docs/configuration.md)。所有前端配置都可被访客读取，请勿填写任何密钥或密码。

## 适用范围

需要公开的 Dynmap 高清地图（`HDMapType`），以及同源的 `up/configuration`、`up/world/` 和 `tiles/` 路径。反向代理要同时转发这些路径和前端文件。当前版本不提供登录页面，不显示受保护的世界或视角，也不支持只导出静态瓦片的部署。

如果页面能打开但没有地点，请先检查标记功能和 `tiles/_markers_/marker_<世界ID>.json`。图层的隐藏选项仅影响显示，敏感内容应由服务器控制访问。

## 开发与许可

在 Git 工作副本中使用 Node.js 22 或更新版本，无需安装 npm 依赖。

- `npm test` 运行自动化测试。
- `npm run package` 将 Git 暂存区里的网页文件和许可声明输出到新的 `dist/`。打包前先暂存需要发布的更改，并移走已有的输出目录。压缩 `dist/` 中的 `atlas/` 和 `index.html` 即可得到安装包。

本项目由 Noblecraft R&D 发布，使用 [MIT 许可证](LICENSE)。随包组件的许可与署名见 [THIRD_PARTY.md](THIRD_PARTY.md)。
