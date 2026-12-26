/* UI translations only. Article content, titles, excerpts and TOC headings are excluded. */
(() => {
  const pairs = [
    ['时钟眼图','Clock eye diagram'],['切换眼图（仅显示跳变）与方波','Switch between the eye diagram (transitions only) and square waves'],
    ['查看完整童年照','View full childhood photograph'],['童年照','Childhood photograph'],['关闭照片','Close photo'],
    ['上一张','Previous photograph'],['下一张','Next photograph'],['查看大图','View photograph'],
    ['取消','Cancel'],['目录','Contents'],
    ['技术','Technology'],['实践','Practice'],['影像','Photography'],
    ['完整目录','All articles'],['精选','Selected works'],['图解','Interactive'],['篇文章','articles'],
    ['画作信息','Artwork details'],['原画','Painting'],['交换','Exchange'],['画作','Artwork'],
    ['图解示意','Mechanism sketch'],['暂停图解动画','Pause diagram animation'],['播放图解动画','Play diagram animation'],
    ['RDMA WRITE：数据从本地主存经过两张网卡，写入远端主存。','RDMA WRITE: data travels from local memory through two NICs into remote memory.'],
    ['路径示意，省略请求与完成通知；远端应用是否已处理数据不由这条路径表示。动画不按时间比例绘制。','A schematic data path, omitting requests and completions. It does not indicate whether the remote application has processed the data. Timing is illustrative.'],
    ['自回归推理：预填充处理提示并产生首个输出，随后逐个解码。','Autoregressive inference: prefill processes the prompt and produces the first output, followed by successive decode steps.'],
    ['蓝色区域包含提示与首个输出 token，后续橙色 token 依次产生。这里只表示依赖关系，不比较各阶段的耗时。','Blue marks the prompt and first output token; subsequent orange tokens appear in order. This illustrates dependencies, not relative execution times.'],
    ['回到主页','Back to homepage'],
    ["摄影主页", "Photography home"],
    ["青甘", "Qinghai and Gansu"],
    ["塔尔寺", "Kumbum Monastery"],
    ["塔尔寺院落中的白塔与红衣僧人。", "A red-robed monk beside the white stupas in the courtyard of Kumbum Monastery."],
    ["下午去看了塔尔寺的香火、白塔、转经筒。", "That afternoon we went to Kumbum Monastery to see the incense, white stupas and prayer wheels."],
    ["相关文字", "Related writing"],
    ["八千里路", "Eight Thousand Li on the Road"],
    ["带着宝丽来 636 去西北看了看", "Northwest China with a Polaroid 636"],
    ["展览现场", "Exhibition views"],
    ["《云径花园》", "The Garden in the Clouds"],
    ["《万物可爱》", "All Things Delightful"],
    ["一位身穿黑裙的观众走过《云径花园》的展墙，身后的彩色影像在画面中交叠。", "A visitor in a black dress walks past overlapping color images at The Garden in the Clouds."],
    ["《万物可爱》展览现场，观众在银杏树下观看悬挂的照片。", "A visitor looks at photographs hung beneath ginkgo trees at All Things Delightful."],
    ["返回画廊", "Back to gallery"],
    ["2005 年出生于广东汕头，现就读于电子科技大学，攻读微电子。在校期间担任尘摄影工作室负责人，策划多次摄影展，担任《摄影基础》助教，我致力于为工科院校带来更多美育及人文关怀，也正因此获得电子科技大学银杏勋章。", "I was born in Shantou, Guangdong, in 2005 and am now studying microelectronics at the University of Electronic Science and Technology of China. At university, I led Ash Studio, curated several photography exhibitions, and served as a teaching assistant for Fundamentals of Photography. I am committed to bringing more arts education and humanistic care to engineering schools. It was for this work that I received the university’s Ginkgo Medal."],
    ["暮色中，Chengzhan Li 把相机放在桌上，身后是城市和晚霞。", "Chengzhan Li with his camera on a table, the city and evening sky behind him."],
    ["柏树山", "Baishu Mountain"],
    ["二郎剑", "Erlangjian"],
    ["后视镜", "Rearview mirror"],
    ["光棱塔", "Solar tower"],
    ["昆仑山下", "Below the Kunlun Mountains"],
    ["黄河滩", "Yellow River bank"],
    ["茶摊", "Riverside teahouse"],
    ["在垭口上待到了日落。", "We stayed at the pass until sunset."],
    ["青海湖边，这张相纸漏了液。", "At Qinghai Lake, the chemistry leaked on this print."],
    ["通往哈拉湖的路，拐过山腰。", "The road to Hala Lake winds around the mountainside."],
    ["德令哈。塔尖在相纸上留下一个亮点。", "In Delingha, the tip of the tower left a point of light on the print."],
    ["藏羚羊散在雪山前的草地上。", "Tibetan antelope dot the grassland below the snowy peaks."],
    ["看到在黄河边长大的孩子们，想到海边长大的自己。", "Seeing children growing up by the Yellow River reminded me of growing up by the sea."],
    ["兰州，棚子外面就是黄河。", "In Lanzhou, the Yellow River runs right past the tea stall."],
    ['教育与经历','Education & experience'],['友链','Friend links'],
    ['最早给 OpenClaw 用。一个搜索源没响应，它会换下一个接着查。','This started as a search tool for OpenClaw. If one provider fails to respond, it tries the next.'],
    ['聊天窗口有时一滚动就卡住。我参与的修复已经合进主仓库。','I helped fix a bug that froze the chat while scrolling. The patch was merged upstream.'],['合并记录','Merged PR'],
    ['我用它记录 M4 MacBook Air 跑长任务时的温度、功耗和负载。','I use it to log temperature, power and load on my M4 MacBook Air during long runs.'],
    ['从触控板边缘滑进来，音量或亮度每调一格，指尖就轻震一下。','Slide in from the edge of the trackpad to adjust volume or brightness. You can feel each notch.'],
    ['从 Apple 健康导出的 XML 里挑出想看的记录，存成 CSV。','Pick the records you want from an Apple Health XML export and save them as CSV.'],
    ["柏树山的盘山路，后视镜里映着举相机的人。", "A winding mountain road and the photographer in the rearview mirror."],
    ["夕阳越过山脊，照亮柏树山的山谷。", "The setting sun lights the valley on Baishu Mountain."],
    ["宝丽来相纸上的青海湖，画面留着显影痕迹。", "A Polaroid of Qinghai Lake with traces of developing fluid."],
    ["宝丽来画面中，光热塔矗立在荒地上。", "A solar tower on open ground, photographed on Polaroid film."],
    ["雪山前的褐色草地上，散布着几只藏羚羊。", "Tibetan antelope on brown grassland beneath snow-covered mountains."],
    ["宝丽来照片里的兰州黄河滩与游人。", "A Polaroid of visitors on the Yellow River bank in Lanzhou."],
    ["黄河边的茶棚里，几个人影面向河岸。", "Figures in a tea stall look out over the Yellow River."],
    ['查看研究图大图','View full-size research figure'],['查看大图 ↗','Enlarge ↗'],
    ['用同一个基准评估解码方式：LOCAL 先把四列一起投影，算注意力时才按 3+1 分开。最终量化了这种并行化的加速效果。','I compared the decoding methods against the same reference. LOCAL projects all four columns together and splits them 3+1 for attention. I then measured the speedup from that parallelism.'],
    ['对 Agent 的同一步骤，直接打分和附上模型写的解读再评。1,004 个步骤里，有 507 个在一种评法下涨分，在另一种评法下掉分。我们设计消融实验评估了这种趋势的原因。','We scored the same agent steps with and without a model’s written interpretation. For 507 of the 1,004 steps, one score rose and the other fell. We used ablation experiments to investigate why.'],
    ['站内解读','Research note'],['暂停头像动画','Pause portrait animation'],
    ['ASV 附录散点图：直接增益与生成视图增益','ASV appendix scatter plot: direct gain versus generated-view gain'],
    ['直接增益与生成视图增益','Direct gain vs. generated-view gain'],
    ['SIMPLE 拆成两次解码调用。LOCAL 保留一次四列投影，在注意力内部按 3+1 拆分查询。图中也展示了状态提交和后续调用。','SIMPLE splits the work into two decoder calls. LOCAL retains one four-column projection and splits queries 3+1 inside attention. The figure also shows the committed state and the next call.'],
    ['图 2 · LOCAL 跨视图执行','Fig. 2 · LOCAL across view boundaries'],
    ['独著 · 预印本','Sole author · Preprint'],
    ['LOCAL 按 KV 缓存的物理视图拆分注意力查询，同时保留符合固定数值参考的并行投影组。','LOCAL splits attention queries by their physical KV cache views while retaining parallel projection groups that match a fixed numerical reference.'],
    ['代码与实验材料 ↗','Code and experiment artifacts ↗'],
    ['Apple Health 导出数据转换工具，将 ZIP / XML 转为分类 CSV，支持来源与日期筛选、设备名隐藏及大文件分卷。','A cross-platform tool that converts Apple Health ZIP / XML exports into categorized CSV files, with source and date filters, device-name masking and large-file splitting.'],
    ['欢迎','歡迎'],['继续阅读 »','Read more »'],['数码剖面','Digital Anatomy'],['探索逻辑起点 ➔','Explore circuits ➔'],['我的帧空间 ➔','View photography ➔'],['深度解构报告 ➔','View technology reports ➔'],['暂无解构报告，实验室设备正在调试中...','No reports yet.'],['暂无影像记录，静请期待。','No photographs yet.'],['从逻辑门到硅基架构：我的硬核探索路线图 正在流片中...','Notes on logic gates and silicon architecture are in progress.'],['返回首页','Back Home'],['最新文章','Latest article'],['页面未找到','Page not found'],['页面恢复入口','Page recovery links'],['这个地址没有对应页面。可以回首页，或到文章列表继续查找。','There is no page at this address. Visit the homepage or browse the article archive.'],['浏览全部文章','Browse all articles'],['查看大图 ↗','View full size ↗'],['本文作者:','Author:'],['本文链接:','Permalink:'],['版权声明:','License:'],['本博客所有文章除特别声明外，均采用','Unless otherwise stated, articles on this blog are licensed under'],['许可协议。转载请注明出处！','Please credit the source when republishing.'],
    ['跳到正文','Skip to content'],['LEEcDiang 首页','LEEcDiang home'],['主导航','Main navigation'],['首页入口','Homepage navigation'],
    ['你好，我是',"Hi, I’m"],['在电子科技大学学习微电子，','I study microelectronics at UESTC,'],['也用照片和文字，记录生活。','and document life through photos and writing.'],['这里记录我的技术博文、摄影作品和一些项目笔记','Here I share technical articles, photography, and project notes.'],
    ['暖色餐厅里的童年照片，坐在餐桌前看向镜头','A childhood photograph at a restaurant table'],
    ['访客位置','Visitor locations'],['查看访客位置统计（在新窗口打开）','View visitor statistics (opens in a new tab)'],['访客来源的世界地图','World map of visitor locations'],
    ['关于','About'],['文章','Writing'],['文章列表','Articles'],['摄影','Photography'],['摄影画廊','Photo galleries'],['链接','Links'],['邮箱 ↗','Email ↗'],['邮箱','Email'],
    ['分类','Categories'],['标签','Tags'],['标签','tags'],['全部','All'],['技术与研究','Technology & research'],['日常与实践','Everyday & practice'],['影像与旅行','Photography & travel'],['其他','Other'],
    ['硅与电路','Silicon & Circuits'],['日常剖面','Everyday Anatomy'],['影像叙事','Visual Narrative'],['AI 基础设施','AI Infrastructure'],['AI 研究','AI Research'],['计算机体系结构','Computer architecture'],
    ['所有分类 ↗','All categories ↗'],['按分类浏览文章 ↗','Browse by category ↗'],['所有分类','All categories'],['按分类浏览文章','Browse by category'],['按主题筛选文章','Filter articles by topic'],['查找文章','Search articles'],['关闭搜索','Close search'],['清除筛选','Clear filters'],['没有匹配文章，可更换关键词或清除筛选。','No articles found. Try another keyword or clear the filters.'],
    ['← 文章','← Articles'],['文章导航','Article navigation'],['文章目录','On this page'],['回到文章开头 ↑','Back to top ↑'],['LEEcDiang 的头像','LEEcDiang’s avatar'],['复制代码','Copy code'],['代码已复制','Code copied'],['复制失败，请手动选择代码复制。','Copy failed. Select and copy the code manually.'],['外部文章','External article'],['上一页','Previous'],['下一页','Next'],
    ['宽版阅读','Wide layout'],
    ['个人资料','Profile'],['雪地里戴着墨镜的 LEEcDiang','LEEcDiang wearing sunglasses in the snow'],['电子科技大学','University of Electronic Science and Technology of China'],['微电子科学与工程','Microelectronics Science and Engineering'],['关于页目录','About page navigation'],['教育','Education'],['经历','Experience'],['研究','Research'],['项目','Projects'],['关于网站','About this site'],
    ['电子科技大学校徽','UESTC crest'],['微电子科学与工程 · 本科','B.Eng. in Microelectronics Science and Engineering'],['关注数字 IC 前端设计、CPU / GPU 体系结构，以及连接芯片与软件工具的系统。','My interests include digital IC front-end design, CPU / GPU architecture, and systems connecting chips with software tools.'],
    ['沐创 MUCSE 标志','MUCSE logo'],['无锡沐创集成电路设计有限公司','Wuxi Micro Innovation Integrated Circuit Design Co., Ltd.'],['2026.06 至今','Jun 2026 – Present'],['IC 硬件实习生','IC Hardware Intern'],['参与 400G RDMA 网卡的 RTL 开发、数据通路调试与板级验证。','Contributing to RTL development, datapath debugging and board-level validation for a 400G RDMA NIC.'],
    ['电子科技大学 Fury 方程式车队','UESTC Fury Formula Student Electric Team'],['机械与悬架开发、电气集成','Mechanical / suspension development and electrical integration'],['参与悬架设计、运动学仿真、赛车制造与测试，以及 PCB / STM32 集成。','Worked on suspension design, kinematic simulation, fabrication, vehicle testing and PCB / STM32 integration.'],['Fury 名称，待补官方标志','Fury name; official logo pending'],
    ['尘摄影工作室','Ash Studio'],['社长','President'],['组织摄影团队与校园影像项目，负责拍摄协作与团队管理。','Led the photography team and campus media projects, coordinating shoots and team activities.'],['Ash Studio 名称，待补官方标志','Ash Studio name; official logo pending'],
    ['共同第一作者 · Poster','Co-first author · Poster'],['研究同一个智能体步骤在不同评估通道下，为什么会得到方向相反的奖励判断。','Studying why the same agent step can receive reward judgments with opposite signs across evaluation channels.'],['阅读研究介绍','Research overview'],
    ['面向 Apple Silicon 的 macOS 遥测与持续负载测试工具，记录温度、功耗、频率与 CPU / GPU 负载变化。','A macOS telemetry and sustained-load testing tool for Apple Silicon, tracking temperature, power, frequency and CPU / GPU load.'],['开发记录','Development notes'],['macOS / Swift / 触控板手势','macOS / Swift / Trackpad gestures'],['用触控板边缘手势调节音量与亮度，结合触觉反馈，并通过手势状态机减少误触。','Adjust volume and brightness with trackpad edge gestures, haptic feedback and a gesture state machine that reduces accidental input.'],
    ['在数字系统里，时钟定义节奏、顺序与同步。这个网站记录时钟两侧的事：电路与计算、日常工具，以及摄影和旅行。','In digital systems, clocks define timing, order and synchronization. This site covers both sides of that clock: circuits and computing, everyday tools, photography and travel.'],
    ['一些同行的人，和一些值得反复拜访的地方。','People I follow, and places I return to.'],['朋友的网站','Friends’ websites'],['唐浩天的博客',"Tang Haotian’s blog"],['启发我搭建个人博客的人。','The person who inspired me to start a blog.'],['慕尼黑方脸的博客',"Munich Fanglian’s blog"],['全欧洲最能串的人。','An unrivalled troll, anywhere in Europe.'],['老喬的 GitHub 主頁','Lao Qiao’s GitHub profile'],['用数据看市场，也记录研究过程。','Exploring markets through data and documenting the research.'],['资料与工具','Resources & tools'],['物种保护状况与评估资料','Species conservation status and assessments'],['AI 加速器规格对照','Compare AI accelerator specifications'],['交换友链','Exchange links'],
    ['布面油画，89.9 × 94.1 厘米','Oil on canvas, 89.9 × 94.1 cm'],['芝加哥艺术博物馆藏','Collection of the Art Institute of Chicago'],
    ['Water Lilies, Claude Monet, 1906. 蓝紫色的池水映着树影，几簇粉红色睡莲浮在水面。','Water Lilies, Claude Monet, 1906. Tree reflections fill a blue-violet pond dotted with clusters of pink water lilies.'],['站点','Sites'],['只看原画','Painting only'],['实时天象仪','Live Orrery'],['打开天象仪','Open the orrery'],['太阳系 3D、二十八宿、七政与黄道相位。','The solar system in 3D, the lunar mansions, the seven luminaries, and zodiacal aspects.'],['天象仪需要启用 JavaScript。','Enable JavaScript to open the orrery.'],
    ['按分类浏览文章：硅与电路、日常剖面、影像叙事。','Browse articles grouped by category: Silicon & Circuits, Everyday Anatomy, Visual Narrative — tracing systems inside and beyond the clock.'],
    ['按标签浏览文章：芯片设计、分布式训练、RDMA、AI 基础设施、摄影等。','Explore articles by topic tag — silicon design, distributed training, RDMA, AI infrastructure, photography, and more.'],
    ['切换到浅色主题','Switch to light theme'],['切换到深色主题','Switch to dark theme'],['切换深浅色主题','Toggle color theme'],
    ['个人博客','Personal blog'],['以太网','Ethernet'],['分布式训练','Distributed training'],['动力性能','Vehicle performance'],['发动机','Engines'],['可编程网络','Programmable networks'],['可靠性','Reliability'],['国产芯片','Chinese chips'],['宝丽来','Polaroid'],['容错','Fault tolerance'],['工作流','Workflows'],['工程分析','Engineering analysis'],['工程实践','Engineering practice'],['开源','Open source'],['思考','Reflections'],['性能优化','Performance optimization'],['扩容','Capacity upgrades'],['拥塞控制','Congestion control'],['指令集','Instruction sets'],['振动与噪声','Vibration & noise'],['摩托车','Motorcycles'],['数据中心网络','Data center networks'],['数据处理','Data processing'],['旅行','Travel'],['智算网络','AI computing networks'],['智能网卡','Smart NICs'],['架构','Architecture'],['沐创','MUCSE'],['硬盘扩容','SSD upgrades'],['私有 API','Private APIs'],['网络拓扑','Network topology'],['网络流控','Network flow control'],['胶片','Film'],['胶片模拟','Film emulation'],['芯片设计','Chip design'],['苹果健康','Apple Health'],['西北','Northwest China'],['触控板','Trackpads'],['计算摄影','Computational photography'],['集合通信','Collective communication'],['青甘大环线','Qinghai–Gansu loop'],['项目复盘','Project retrospectives'],['AI集群','AI clusters']
  ];
  const dictionary = new Map();
  for (const [zh,en] of pairs) { dictionary.set(zh,{zh,en}); dictionary.set(en,{zh,en}); }
  let language = document.documentElement.dataset.language;
  const preference = window.StudioLanguagePreference;
  const records = new WeakMap();
  const attributes = new WeakMap();
  const excluded = 'script,style,noscript,[translate="no"],[data-site-dynamic],article[itemtype="http://schema.org/Article"] .post-body,article[itemtype="http://schema.org/Article"] .post-title,article[itemtype="http://schema.org/Article"] .post-description,.post-link,.archive-copy,.cat-list-link,.cat-list-desc,.toc-scroll,.post-nav,.post-eof,.photo-series-item,.home-latest-title,.posts-collapse .post-title,#btc-orrery-modal,#btc-orrery-links-entry';
  function t(text) {
    const key=text.trim();
    const pair=dictionary.get(key);
    if(pair)return text.replace(key,pair[language]);
    if(key.startsWith('Category: '))return (language==='zh'?'分类：':'Category: ')+t(key.slice(10));
    if(key.startsWith('Tag: '))return (language==='zh'?'标签：':'Tag: ')+t(key.slice(5));
    if(key.startsWith('# '))return '# '+t(key.slice(2));
    if(key.startsWith('More in '))return language==='zh'?'更多'+t(key.slice(8))+'文章':key;
    let m;
    if((m=key.match(/^(\d+) 篇文章$/)))return language==='en'?`${m[1]} ${m[1]==='1'?'article':'articles'}`:key;
    if((m=key.match(/^(\d+) 篇$/)))return language==='en'?`${m[1]} ${m[1]==='1'?'article':'articles'}`:key;
    if((m=key.match(/^找到 (\d+) 篇文章$/)))return language==='en'?`${m[1]} ${m[1]==='1'?'article':'articles'} found`:key;
    if((m=key.match(/^(\d+) 组作品$/)))return language==='en'?`${m[1]} photo series`:key;
    if((m=key.match(/^(\d+) 幅$/)))return language==='en'?`${m[1]} ${m[1]==='1'?'photograph':'photographs'}`:key;
    if((m=key.match(/^(\d+) (categories|tags) in total$/)))return language==='zh'?`共 ${m[1]} 个${m[2]==='categories'?'分类':'标签'}`:key;
    if((m=key.match(/^([\d.]+) 发布$/)))return language==='en'?`Published ${m[1]}`:key;
    if((m=key.match(/^(\d{4})年(\d{2})月(\d{2})日$/)))return language==='en'?`${m[1]}-${m[2]}-${m[3]}`:key;
    return text;
  }
  function translateNode(node) {
    const value=node.nodeValue;
    let entry=records.get(node);
    if(!entry || value!==entry.last)entry={original:value};
    const english = node.parentElement?.dataset.copyEn ?? node.parentElement?.dataset.photoEn;
    entry.last = english === undefined ? t(entry.original) : (language === 'en' && english || entry.original);
    if(value!==entry.last)node.nodeValue=entry.last;
    records.set(node,entry);
  }
  function translateAttributes(el) {
    if(el.id==='language-mode'||el.id==='color-mode')return;
    const saved=attributes.get(el)||{};
    for(const key of ['aria-label','title','placeholder','alt'])if(el.hasAttribute(key)){
      const value=el.getAttribute(key);if(!saved[key]||value!==saved[key].last)saved[key]={original:value};
      const english = key === 'alt' ? (el.dataset.copyAltEn ?? el.dataset.photoAltEn) : undefined;
      saved[key].last = english === undefined ? t(saved[key].original) : (language === 'en' && english || saved[key].original);
      if(value!==saved[key].last)el.setAttribute(key,saved[key].last);
    }
    attributes.set(el,saved);
  }
  function apply(root=document.body) {
    if(!root)return;
    // TreeWalker does not filter its root; also respect excluded ancestors of a partial root.
    if(root.nodeType!==1||!root.closest(excluded)){
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>{
        if(n.nodeType===1)return n.matches(excluded)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
        return n.nodeValue.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
      }});
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(node.nodeType===3)translateNode(node);
        else if(node.hasAttribute('aria-label')||node.hasAttribute('title')||node.hasAttribute('placeholder')||node.hasAttribute('alt'))translateAttributes(node);
      }
    }
    const button=document.getElementById('language-mode');
    if(button){
      const text=language==='zh'?'EN':'中';
      const code=button.querySelector('.language-code') || button;
      if(code.textContent!==text)code.textContent=text;
      const label=language==='zh'?'Switch to English':'切换为中文';
      for(const [key,value] of [['title',label],['aria-label',label],['lang',language==='zh'?'en':'zh-CN']])if(button.getAttribute(key)!==value)button.setAttribute(key,value);
    }
    if(!document.querySelector('main.post')){
      const heading = document.querySelector('.album-heading h1');
      const title=originalTitle.split(' | ').map((part, i) => i === 0 && heading ? heading.textContent : t(part)).join(' | ');
      if(document.title!==title)document.title=title;
    }
  }
  const originalTitle=document.title;
  function set(lang,persist=true){
    language=lang==='en'?'en':'zh';
    if(persist){try{localStorage.setItem(preference.key,language)}catch{}}
    if(document.documentElement.dataset.language!==language)document.documentElement.dataset.language=language;
    const htmlLang=language==='zh'?'zh-CN':'en';
    if(document.documentElement.lang!==htmlLang)document.documentElement.lang=htmlLang;
    apply();window.dispatchEvent(new CustomEvent('studio:language',{detail:{language}}));
  }
  window.StudioLanguage={get language(){return language},t,set,apply,searchTerms(text){let terms=text;for(const [zh,en] of pairs)if(text.includes(zh)||text.includes(en))terms+=' '+zh+' '+en;return terms}};
  function restoreLanguage() {
    set(preference.read(),false);
  }
  window.addEventListener('storage',e=>{if(e.key===preference.key || e.key===null)restoreLanguage()});
  window.addEventListener('pageshow',e=>{if(e.persisted)restoreLanguage()});
  document.addEventListener('DOMContentLoaded',()=>{document.getElementById('language-mode')?.addEventListener('click',()=>set(language==='zh'?'en':'zh'));apply();});
})();
