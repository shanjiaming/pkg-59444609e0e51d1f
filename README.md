# 雾港夜邮

一道中等难度的平台跳跃网页游戏题。题面让开发者给灯塔节的等候页面做一款小品。三封信决定送达，三只夜萤决定评级。最值得核对的是高低路线、会移动的落脚面和漏信折返三者是否同时成立。

|给谁|取得的材料|
|---|---|
|作答者|[原始委托](brief/commission.md)、[关卡交接单](inputs/readme.md)、[数值表](inputs/route.json)、[视觉符号板](inputs/signals.svg)|
|评审|[逐项判定表](rubric/checks.md)、[程序测试结果](evidence/crossing.txt)、[桌面浏览器记录](evidence/chromium.txt)、[另一引擎的记录](evidence/webkit.txt)|
|参考解及复核|[本地入口](reference/index.html)、[来源与授权](SOURCES.md)、[文件指纹](SHA256SUMS)|

出题时单发 brief 与 inputs 两个目录即可。reference、rubric、evidence 留给验收方。以上材料属于同一道题，重新出题时请单独核对题面与改后的规则。浏览器记录由程序控制的试玩产生，未声称真人用户调研。

## 直接启动

下载整份交付版本并解压，双击 reference/index.html。游戏使用现代 Chromium 或 WebKit 的 Canvas 2D、Pointer Events、Web Audio 与容器查询。使用带有中文系统字体的环境。无需安装、联网、远程服务或构建。没有存储或登录。单独查看网页源码的托管预览页不会执行游戏。

点出发，方向键行走，空格长按跳高、轻按跳低。P 暂停或继续，R 重开。触屏按左右和跳跃。按住方向在边缘起跳，第二封信需要跳起拾取。旗台落脚就能存档，按重开会清空本局。横屏更方便观察。

## 重新构建与复验

在本目录运行。Python 3.10 以上只用标准库，Node 22 以上的规则验证不需要 npm 包。改关卡后重新生成 route.js 供 file 协议加载。随包已生成。指纹校验针对未改的交付版本。

```sh
python3 reference/build.py
node evidence/crossing.cjs
shasum -a 256 -c SHA256SUMS
```

浏览器验收脚本可选。请在独立临时目录安装 Playwright 并准备浏览器，将 NODE_PATH 指向该目录的 node_modules。使用已安装的 Chromium 时可将 CHROME_BIN 设为其可执行文件路径。WebKit 使用与 Playwright 配套的浏览器。示例为 macOS 或 Linux 环境，准备工具时才需要网络。

```sh
TOOLS=$(mktemp -d)
npm install --prefix "$TOOLS" playwright@1.63.0
"$TOOLS/node_modules/.bin/playwright" install chromium
NODE_PATH="$TOOLS/node_modules" node evidence/play.cjs
npm install --prefix "$TOOLS" playwright@1.66.1
"$TOOLS/node_modules/.bin/playwright" install webkit
NODE_PATH="$TOOLS/node_modules" TEST_BROWSER=webkit node evidence/play.cjs
```

脚本以浏览器键盘事件完成失误、重开、满收集送达，再测窄屏、指针、触摸、失焦与单封信。默认仅在满收集路段按每模拟秒 30 次依次推进浏览器动画回调，控制器只读观察并按键，不改游戏状态。传入 --live 可切换为全程真实墙钟。高负载下真实按键采样可能错过跳跃窗口，可对照输出中的采样间隔。不要在指纹核验前传入 --capture，该参数用于在测试副本上重拍截图。浏览器及工具版本见原始记录。

## 怎么核查结果

- [开场](evidence/opening.png)、[第一封信](evidence/harbour.png)、[触屏](evidence/touch.png)、[满分送达](evidence/delivery.png) 是参考页面实拍。试玩上下文模拟触控，桌面截图也会显示触控键。
- [规则测试](evidence/crossing.cjs) 用原始关卡，只提交方向和跳跃。5 种路线各以 1–8 步不同的控制间隔运行，另查输入缓冲、落水存档、离边、计时、平台完整周期、裂板、空中飞过塔门等。测试结束不会写入游戏进度。
- [浏览器测试](evidence/play.cjs) 用只读快照 window.readHarbour() 观测页面，用按键控制。规则在 [tide.js](reference/tide.js)，绘制在 [harbour.js](reference/harbour.js)，输入、时钟、界面在 [night.js](reference/night.js)，拟音播放见 [effects.js](reference/effects.js)，无配乐。脚本检查核心行为，视觉、听感和真实设备触控仍按判定表核对。
- 两次送达实测均为三颗心、三封信、三只夜萤。规则回放中的折返路线先在门口被拦下，回去补信后送达。没有对特定模型的通过率作推断。
