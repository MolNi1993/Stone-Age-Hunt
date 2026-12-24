<p align="center">
  <img src="docs/icon.png" width="112" alt="Stone Age Hunt 应用图标">
</p>

<h1 align="center">Stone Age Hunt</h1>

<p align="center">
  <b>直接在浏览器中运行的写实冰河时代狩猎游戏</b><br>
  弓、长矛与火把 · 六场狩猎 · 游泳与潜水 · 八种语言
</p>

<p align="center">
  <a href="LICENSE"><img alt="许可证：Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-blue"></a>
  <img alt="使用 WebGL 2 运行" src="https://img.shields.io/badge/Browser-WebGL%202-orange">
  <a href="../../releases/latest"><img alt="Version 3.0" src="https://img.shields.io/badge/Version-3.0-success"></a>
  <img alt="仅在加载游戏时使用网络" src="https://img.shields.io/badge/Internet-only%20to%20load%20the%20game-lightgrey">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a> ·
  <b>中文</b> ·
  <a href="README.hi.md">हिन्दी</a>
</p>

---

一万五千年前。一座山谷，一张弓，一个冬天。你在阿尔卑斯山谷中追踪驯鹿、大角鹿、草原野牛、狼、穴狮和猛犸象，辨认足迹和风向，把肉、毛皮和骨头带回营地。

**在浏览器中游玩：** 在线游戏的链接在 [Deployments 页面](../../deployments/github-pages)。

**下载：** 游戏就是 [Releases 页面](../../releases/latest)上的 “Source code (zip)” 文件。需要支持 WebGL 2 的新版浏览器、鼠标和键盘。

<p align="center">
  <img src="docs/screenshots/01-menu.jpg" width="49%" alt="主菜单与黄昏中的营地">
  <img src="docs/screenshots/02-hunt.jpg" width="49%" alt="在高草丛中用弓瞄准驯鹿">
  <img src="docs/screenshots/03-giant-deer.jpg" width="49%" alt="在夕阳下拉弓瞄准大角鹿">
  <img src="docs/screenshots/04-reindeer.jpg" width="49%" alt="奔逃的驯鹿群">
  <img src="docs/screenshots/05-mammoth.jpg" width="49%" alt="山脊上的猛犸象">
  <img src="docs/screenshots/06-spear-fishing.jpg" width="49%" alt="在水下用长矛捕鱼">
  <img src="docs/screenshots/07-trout.jpg" width="49%" alt="一群鳟鱼">
  <img src="docs/screenshots/08-ptarmigans.jpg" width="49%" alt="日落时湖边的雷鸟">
</p>

前两张图片展示带界面的游戏画面，其余是不带界面的场景。所有画面均由游戏引擎渲染。

## 游戏内容

- **六场狩猎和自由狩猎**，从晨雾中的驯鹿到暴风雪中的穴狮
- **写实的命中效果：** 箭和长矛会刺入并留在伤口上，动物按照身体物理倒下、滑行和翻滚
- **感官很重要：** 动物能看见、听见并闻到你，请留意风向、草丛和自己的声响
- **小动物：** 野兔、雷鸟、旅鼠、野鸭、鹤、渡鸦、一只鹰、鳟鱼、鲑鱼和狗鱼
- **游泳与潜水：** 可以在湖泊和河流深潭中潜水，用长矛捕鱼，氧气有限
- **工坊：** 用肉、毛皮和骨头换取更好的装备
- **游戏内支持八种语言：** 德语、英语、法语、意大利语、瑞典语、简体中文、印地语和日语

## 操作

| 按键 | 作用 |
|---|---|
| <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> | 移动 |
| <kbd>Shift</kbd> | 奔跑；瞄准时屏住呼吸 |
| <kbd>C</kbd> | 蹲下／站起 |
| <kbd>空格</kbd> | 跳跃 |
| 水中 <kbd>C</kbd> / <kbd>空格</kbd> | 下潜和上浮。游泳时向下看也会下潜。 |
| 按住 <kbd>Q</kbd> | 本能：看见足迹和动物 |
| 按住 <kbd>E</kbd> | 分割猎物 |
| <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> | 弓、长矛、火把，也可以用鼠标滚轮切换。 |
| 鼠标左键 | 按住拉弓或蓄力，松开射箭或投矛。手持火把时挥击。 |
| 鼠标右键 | 用长矛刺击。瞄准时取消，其他时候拉近视野。 |
| <kbd>M</kbd> | 关闭／打开声音 |
| <kbd>Esc</kbd> | 暂停 |

## 在自己的电脑上运行

- **Windows：** 从发布页下载 ZIP，解压后双击 `start-game.cmd`。系统会启动一个只有本机可以访问的小型网页服务器，并在浏览器中打开游戏。
- **任何装有 Python 的系统：** 在项目文件夹中运行 `python -m http.server 8000`，然后打开 `http://localhost:8000`。
- 直接打开 `index.html` 无法运行，因为浏览器会阻止从文件加载模块。

在配有独立显卡的电脑上使用 Chrome 或 Edge 效果最佳。如果画面卡顿，请在设置中选择较低的画质。首次启动约需加载 30 MB。

## 自行部署

项目文件夹就是完成的网站，无需构建步骤。任何静态网站托管都可以使用，例如 GitHub Pages（Settings → Pages → Deploy from a branch → `main`，文件夹 `/ (root)`）。

## 隐私

游戏只加载自己的文件，不会向任何地方发送数据。进度和设置保存在你的浏览器中。

## 素材来源与许可证

- 地面、岩石和植物扫描以及天空照片：[Poly Haven](https://polyhaven.com)，CC0
- 人物和双手的基础形体与皮肤：[MakeHuman](http://www.makehumancommunity.org)，CC0，已为本游戏改造
- 3D 库：[three.js](https://threejs.org)，MIT 许可证
- 动物、服装、武器、营地、字体、音乐和所有音效均为本游戏制作。

Stone Age Hunt 采用 [Apache 许可证 2.0](LICENSE) 发布。第三方素材的详细说明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
