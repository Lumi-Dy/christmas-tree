# 🎄 Last Christmas · Three.js 动态圣诞树专辑封面

一点星光从画面中央的 3D 丝绒礼盒飞出，在流体涡旋中勾勒出由 **35,000+ 细腻粒子** 构成的圣诞树，在树顶化作伯利恒之星，自上而下点亮彩灯与玻璃饰球、飘落六角冰晶景深雪花，手写浮现金色 *Merry Christmas*，最终平滑变形为带黑胶唱片与实时音频频谱的**动态音乐专辑封面**。

## ✨ 核心特性

- **WebGL2 Ping-Pong FBO GPGPU 流体粒子物理**（`fboPhysics.js`）：25,600 颗 GPU 常驻松针星尘（移动端自适应 16,384 颗），支持 3D Curl-Noise 涡旋凝聚、鼠标/触屏 3D 力场拨动弹回与音乐节拍涟漪。
- **电影级材质与光学精修**（`scene.js`）：程序化影棚 HDRI 环境反射（`PMREMGenerator`）、圆角丝绒礼盒与 3D 样条曲线缎带蝴蝶结、32 颗吹制清漆玻璃球、3D 树顶星与 2,400 颗 6 瓣冰晶景深雪花。
- **纯 Web Audio API 多声部音乐引擎**（`audio.js`）：内置《Last Christmas》（D 大调 80s Dream Synth & Celesta）、《Silent Night》、《We Wish You a Merry Christmas》三首曲目及开场魔法音效，支持实时 FFT 对称频谱与进度拖拽。
- **零构建纯静态部署**：原生 ES Modules + HTML5 + CSS3，可直接通过 GitHub Pages / Cloudflare Pages / Netlify 托管，也支持局域网一键预览（`start-lan.bat`）。

## 🚀 本地与在线预览

### 本地启动
```bash
python -m http.server 8765 --bind 0.0.0.0
```
打开 `http://localhost:8765` 即可体验（Windows 也可直接双击 `start-lan.bat`）。

### 开启 GitHub Pages
推送至 GitHub 后，进入仓库 **Settings → Pages → Build and deployment → Source** 选择 **Deploy from a branch**（分支 `main`、目录 `/ (root)`），保存后约 1 分钟即可获得全球手机可访问的 HTTPS 链接。
