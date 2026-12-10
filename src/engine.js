/**
 * RealInk v1.1 Photorealistic Handwriting Engine (Pure JS + HTML5 Canvas)
 *
 * Implements:
 * - Seeded PRNG (Mulberry32 + Box-Muller Gaussian)
 * - Natural CJK / Latin layout with kinsoku punctuation rules, paragraph indentation,
 *   title/subtitle formatting, realistic mistake + 2-stroke pen strikethrough
 * - Inline ($...$) and Display ($$...$$) handwritten LaTeX math rendering
 * - Engineering diagram / circuit / waveform ink-extraction & perspective blending ([img:id])
 * - 8-DOF Homography perspective warp with bilinear interpolation
 * - Physically-inspired multiply ink compositing + camera lens softness + multi-page photo variation
 */

import { parseLatex, measureMathNode, drawMathNode, setMathHandFonts, getMathHandFonts, getMathFontScale } from './mathEngine.js?v=1.3.8';
export { setMathHandFonts };

export const CANVAS_W = 2200;
export const CANVAS_H = 2800;

const NO_LINE_START = new Set('，。、；：！？）》】”’…,.!?;:)');
const NO_LINE_END = new Set('（《【“‘([');
const NARROW_PUNCT = new Set('，。、；：！？,.!?;:');
const QUOTE_PUNCT = new Set('“”‘’"\'');
const HALF_CHARS = /^[0-9a-zA-Z\-_\/%+@#&*()\[\]]$/;

// 辰宇落雁原生字库不含这些字，由同风格字体补入；渲染时减淡墨色、不加描边，避免比原笔迹粗重
const SUP_CHARS = new Set('丌业丛东丝丢两严丧丬临为丽举乇义乌乐乔习乡书亏亚产亩亲亵亿仅仑仓仫们伛伞伟传伢伥伦伧伫伲佤佥侣侥侦侧侨侩侪侬俅俜俦俨俩俪俭倮债倾偬偻偾偿傈傥傧储傩傺僬僳儋兑兖兰关兴兹养兽冁冈册农冯冱净减凑凤凫凯击凼凿刍刘则刚删别刭刽刿剀剂剐剑剞剡剧劝办务劢动劲劳势勋匀匚匮华协单卖卟卢卣卤卧卫卺厅历厉压厌厕厢厣厮县发变叽吕吗吣启吲吴呐呒呓呕呖呗员呙呛呜咙咛咝咣咴哌哑哒哓哔哕哗哙哚哜哝哟哳唛唠唢唣唤唪唼啧啬啮啸喷喹喽喾嗍嗪嗳嗵嘤噜嚣嚯团园囵图圆圊圪圹场块坚坛坜坝坞坠坭坶坻垄垅垆垌垒垡垦垧垩垫垭垲垴垸埘埙埚埝埯堋堍堑塄塥塬墁墒墙墚壶处备够头夹夺夼奁奂奋奖妆妇妈妩妪姹娄娅娆娇娈娱娲娴婴婵婶婺嫒嫔嫜嫫嫱嬷孙孪宄实宠审宪宫宽宾对寻导尔尕尘尜尝尧尴层屉屦屺屿岁岂岖岗岘岙岚岛岜岣岽岿峁峄峤峥峦崂崃崞崦崭崮崾嵘嵛嵝嵫嵴巅巩巯币帅师帏帐帜带帧帮帱帻帼幂幞庀庆庋庐庑应庙庞废庳廑廛廪开弃弑张弪弯弹彀归录彻徂徕忄忆忧忭忾态怂怃怄怅怆怊总怼怿恝恳恶恸恹恺恻恼恽悃悒悫悬悭悯惩惫惬惮惯愤愦慊憝憷懑懔戆戋战戤戬户扃扌执扩扪扫扬抚抛抟抠抡抢护报拟拢拣拥拦拧择挚挛挝挞挠挡挢挣挤挥捞损捡换捣捭掎掭掳掷掸掺掼揎揿搀搁搂搋搌搛搠搿摅摆摇摈摊撄撷撸撺攒攮敌敛敫斋斓斩旄旰时旷昙显晓晔晕晖晗暂暧朊朐术杀杂权杨杩枘枞枣枥枧枨枪枫枭柃柠柽栀栅标栈栊栋栌栎栏树栲栳样栾桕桠桡桢档桤桥桦桨桩梦检棂椁椐椟椠椤椭楱榀榇榈榍榘榱槎槛槟槠樯樱橥橱橹橼檑檩欢欤歼殁殇殒殓殚殡殪毁毕毙毪毳毵毹氆氇氍氢氲氵氽汇汉汊汤汹沟沣沤沥沦沧沪沲泐泶泷泸泺泻泼泽泾洚洼浃浆浇浈浊测浍济浏浑浒浓浔浼涑涝涞涟涠涡涣涤润涧涨涩涫淠渌渍渎渐渔渖渗渫溃溅溆溷溻滏滗滟满滢滤滥滦滨滩滹漤漭漶潆潇潋潍潴澉澜濉濑濒瀵瀹灏灬灭灵灾灿炀炜炝炻炼炽烀烁烂烃烛烦烧烨烩烫烬热焕焖焘煳煺熘熳燹爝爱牍牦牮牵牺牾牿犊犋犏犟犭犴犷犸犹狁狃狈狍狞狨狮狯狰狱狲狴狺猃猎猕猡猬猱猸猹獍獬獭獯玑玛玮环现玺珑珲琏琐瑷璎瓒瓯甏甙电畅畈疃疖疗疟疠疡疬疮疯疰痄痈痉痖痦痨痪痫瘃瘅瘗瘘瘛瘪瘫瘭瘳瘵瘾瘿癍癔癞癣癫癯皑皱盏盐监盖盘盱眄眍眚眢眦睁睃睐睑瞀瞍瞒瞢瞩瞵矍矫矶矾矿码砑砖砘砚砜砟砩砬砹砻砼砾础硇硕硖硗硪硭硷碛碜碥碲碹磉磙礅礓礞礻祯祸禀秃秆积秽稂稃稆稣稳穑穷穸窀窆窍窑窜窝窦窬窭竖竞笃笔笕笤笮笸笺笼筇筘筚筛筝筢筹筻签简箢箦箧箨箩箫篑篓篚篥篮簖簟籁籴类粜粝粤粪糁糇糈紧絷縻纟纠纡红纣纤纥约级纨纩纪纫纬纭纯纰纱纲纳纵纶纷纸纹纺纽纾线绀绁绂练组绅细织终绉绊绋绌绍绎经绐绑绒结绔绕绗绘给绚绛络绝绞统绠绡绢绣绥绦继绨绩绪绫续绮绯绰绱绲绳维绵绶绷绸绺绻综绽绾绿缀缁缂缄缅缆缇缈缉缋缌缍缎缏缑缒缓缔缕编缗缘缙缚缛缜缝缟缠缡缢缣缤缥缦缧缨缩缪缫缬缭缮缯缰缱缲缳缴缵罂罗罘罚罢罱罴羁羝羟羼翘翥耔耠耢耥耧耩耪耱耵耸耻聋职聍联聩聪肀肃肜肟肠肤肷肼肾肿胀胁胂胙胧胨胩胪胫胬胶脉脍脎脏脐脑脒脓脔脞脶脸腙腚腭腻腼腽腾膑膪舁舄舡舣舭舯舰舱舴舸舻舾艟艨艰艳艴艹艺节芈芏芑芗芜芤苁苄苇苈苊苋苌苍苎苏苕苘苠苤茌茏茑茔茕茚茛茧茳荆荚荛荜荞荟荠荡荣荤荦荧荨荩荪荫荬荭荮药莜莰莲莳莴莶获莸莹莺莼菥菪菹萏萝萤营萦萧萨葙葜蒇蒈蒉蒌蒗蓝蓟蓠蓣蓥蓦蓰蔟蔷蔸蔹蔺蔼蕖蕲蕴蕺蕻藓蘖蘧虍虏虑虮虽虾虿蚀蚂蚍蚬蚴蛊蛏蛑蛘蛩蛰蛱蛲蛳蛴蜕蜗蜣蜮蝇蝈蝤蝥蝼蝽蝾螋螗螨螬蟊蟓蟛蟪蠼衄衤补衬衮袄袅袢袭袼裆裉裢裣裤裥裰褛褰褴见观规觅觇览觉觌觎觏觐觑觖觫觯誊謇讠计订讣认讥讦讧讨让讪讫训议讯记讲讳讴讵讶讷许讹论讼讽设访诀证诂诃评诅识诈诉诊诋诌词诎诏译诒诓诔试诖诗诘诙诚诛诜话诞诟诠诡询诣诤该详诧诩诫诬语诮误诰诱诲诳说诵诶请诸诹诺读诼诽课诿谀谁谂调谄谅谆谇谈谊谋谌谍谎谏谐谑谒谓谔谕谖谗谘谙谚谛谜谝谟谠谡谢谣谤谥谦谧谨谩谪谫谬谭谮谯谰谱谲谳谴谵谶贝贞负贡财责贤败账货质贩贪贫贬购贮贯贰贱贲贳贴贵贶贷贸费贺贻贼贽贾贿赀赁赂赃资赆赇赉赊赋赍赎赏赐赓赕赖赘赙赚赛赜赝赞赠赡赢赣赵趄趋趑趔趱趵趸趿跃跄跞跷跸跹跻跽踌踬踯踺蹑蹒蹯蹰蹿躏躐躔躜躞軎车轧轭轰轱轲轳轴轵轷轸轹轺轻轼轾轿辂辅辆辈辉辊辍辎辏辐辑输辕辖辘辩辫辶边辽达迁过迈运迕还这远连迟迮迳逊逦逻遗邓邛邝邬邮邳邹邺邻邾郄郏郐郑郓郛郦郧郫郯郴郸鄄鄣酏酝酡酤酰酱酲酴酽酾酿醑醭醵释鉴銮鋈錾鍪鏊鐾钆钇针钉钌钍钎钏钐钒钓钔钕钗钙钚钛钜钝钞钟钠钡钢钣钥钦钧钨钩钪钫钬钭钮钯钰钱钲钳钴钵钶钷钸钹钺钻钼钽钾钿铀铁铂铃铄铅铆铈铉铊铋铌铍铎铐铑铒铕铖铗铘铙铛铜铝铞铟铠铡铢铣铤铥铧铨铩铪铫铬铭铮铯铰铱铲铳铵银铷铸铹铺铼铽链铿销锁锂锃锄锅锆锇锈锉锊锋锌锍锎锏锐锑锒锓锔锕锖锗锘错锚锛锝锞锟锡锢锣锤锥锦锨锩锪锫锬锭键锯锰锱锲锴锵锶锷锸锹锺锻锾锿镀镁镂镄镅镆镇镉镊镌镍镎镏镐镑镒镓镔镖镗镘镙镛镜镝镞镟镡镢镣镤镥镦镧镨镩镪镫镬镭镯镰镱镲镳镶长门闩闪闫闭问闯闰闱闲闳间闵闶闷闸闹闺闻闼闽闾阀阁阂阃阄阅阆阈阉阊阋阌阍阎阏阐阑阒阔阕阖阗阙阚阝队阢阳阴阶阽际陆陇陉陔陕陧陨险隐隳难雏雠雳雾霁霭靓靥鞑鞒鞔鞯鞲鞴韦韧韩韪韫韬页顶顷顸项顺须顼顽顾顿颀颁颂颃预颅领颇颈颉颊颌颍颏颐频颓颔颖颗题颚颛颜额颞颟颠颡颢颤颥颦颧风飑飒飓飕飘飙飚飞飨餍饣饥饧饨饩饪饫饬饭饮饯饰饱饲饴饵饶饷饺饼饽饿馀馁馄馅馆馇馈馊馋馍馏馐馑馒馓馔馕马驭驮驯驰驱驳驴驵驶驷驸驹驻驼驾驿骀骂骅骊验骐骓骘骛骟骣骤骥骧骶骺髅髋髌鬏鬓魃魇魈魉鱼鱿鲁鲂鲅鲆鲇鲈鲋鲍鲎鲐鲑鲒鲔鲕鲚鲛鲜鲞鲟鲠鲡鲣鲤鲥鲦鲧鲨鲩鲫鲭鲮鲰鲱鲲鲳鲴鲵鲶鲷鲸鲺鲻鲼鲽鳃鳄鳅鳆鳇鳊鳋鳌鳍鳎鳏鳐鳓鳔鳕鳖鳗鳘鳙鳜鳝鳞鳟鳢鸟鸠鸡鸢鸣鸥鸦鸨鸩鸪鸬鸭鸯鸱鸲鸳鸵鸶鸷鸸鸹鸺鸽鸾鸿鹁鹂鹃鹄鹅鹆鹇鹈鹉鹊鹋鹌鹎鹏鹑鹕鹗鹘鹚鹛鹜鹞鹣鹤鹦鹧鹨鹩鹪鹫鹬鹭鹱鹳鹾麇麸黉黢黩黪黼黾鼍鼗鼷鼹鼽齄齐齑齿龀龃龅龆龇龈龉龊龋龌龙龚龛龟');

const COMMON_SLIP_CHARS = '的是一在了不有和人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经十三之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政四日那社义事平形相全表间样与关各重新线内数正心反你明看原又么利比或但质气第向道命此变条只没结解问意建月公无系军很情者最立代想已通并提直题党程展五果料象员革位入常文总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处队南给色光门即保治北造百规热领七海口东导器压志世金增争济阶油思术极交受联什认六共权收证改清己美再采转更单风切打白教速花带安场身车例真务具万每目至达走积示议声报斗完类八离华名确才科张信马节话米整空元况今集温传土许步群广石记需段研界拉林律叫且究观越织装影算低持音众书布复容儿须际商非验连断深难近矿千周委素技备半办青省列习响约支般史感劳便团往酸历市克何除消构府称太准精值号率族维划选标写存候毛亲快效斯院查江型眼王按格养易置派层片始却专状育厂京识适属圆包火住调满县局照参红细引听该铁价严';

// Shared scratch canvases for math measuring, flat mask & per-char organic stroke warping (zero GC churn!)
const _measureCtx = document.createElement('canvas').getContext('2d');
const _flatCanvas = document.createElement('canvas');
_flatCanvas.width = CANVAS_W;
_flatCanvas.height = CANVAS_H;
const _flatCtx = _flatCanvas.getContext('2d', { willReadFrequently: true });
const _glyphCanvas = document.createElement('canvas');
_glyphCanvas.width = 240;
_glyphCanvas.height = 240;
const _glyphCtx = _glyphCanvas.getContext('2d');
const _warpCanvas = document.createElement('canvas');
_warpCanvas.width = 240;
_warpCanvas.height = 240;
const _warpCtx = _warpCanvas.getContext('2d');

export function createRng(seed) {
  let a = seed >>> 0;
  function random() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function uniform(min, max) {
    return min + random() * (max - min);
  }
  function gauss(mean = 0, std = 1) {
    let u = 0, v = 0;
    while (u === 0) u = random();
    while (v === 0) v = random();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return mean + z * std;
  }
  function randint(min, max) {
    return Math.floor(uniform(min, max + 1));
  }
  function pick(str) {
    return str[Math.floor(random() * str.length)];
  }
  return { random, uniform, gauss, randint, pick };
}

export function solveHomography(srcPts, dstPts) {
  const A = [];
  const B = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = srcPts[i];
    const [x, y] = dstPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    B.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    B.push(v);
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
    }
    [A[i], A[piv]] = [A[piv], A[i]];
    [B[i], B[piv]] = [B[piv], B[i]];
    const div = A[i][i] || 1e-12;
    for (let c = 0; c < n; c++) A[i][c] /= div;
    B[i] /= div;
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const f = A[r][i];
        for (let c = 0; c < n; c++) A[r][c] -= f * A[i][c];
        B[r] -= f * B[i];
      }
    }
  }
  return B;
}

export function mapPoint(H, x, y) {
  const w = H[6] * x + H[7] * y + 1;
  return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
}

/**
 * Split a paragraph into text chars and inline $...$ LaTeX segments.
 * Any stray unpaired LaTeX delimiter `$` is stripped so it NEVER leaks onto the handwritten paper!
 * (Literal currency like `$100` or `\$` is preserved cleanly.)
 */
function parseParagraphSegments(para) {
  const segs = [];
  const regex = /\$([^$]+)\$/g;
  let lastIdx = 0;
  let m;
  const cleanStrayDollar = (txt) =>
    txt
      .replace(/\\\$/g, '\uE000')
      .replace(/\$(?!\d)/g, '')
      .replace(/\uE000/g, '$');

  while ((m = regex.exec(para)) !== null) {
    if (m.index > lastIdx) {
      const cleaned = cleanStrayDollar(para.slice(lastIdx, m.index));
      if (cleaned) segs.push({ type: 'text', value: cleaned });
    }
    const mathVal = m[1].trim();
    if (mathVal) segs.push({ type: 'math', value: mathVal });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < para.length) {
    const cleaned = cleanStrayDollar(para.slice(lastIdx));
    if (cleaned) segs.push({ type: 'text', value: cleaned });
  }
  return segs;
}

/**
 * Normalize text pasted directly from Doubao, ChatGPT, DeepSeek, or DaxueSouti (大学搜题酱):
 * - Converts \(...\) -> $...$ and \[...\] -> $$...$$
 * - Collapses multiline $$ ... $$ blocks cleanly (no stray empty $$ lines!)
 * - Unwraps \begin{aligned}...\end{aligned} cleanly (absorbing any outer $$ or \[ \])
 * - Auto-detects BARE LaTeX (Doubao mobile copies formulas WITHOUT $ or \[ delimiters!)
 * - Strips Markdown headings (###), bold (**), inline code (`), horizontal rules (---)
 */
export function normalizeAiAnswerText(raw) {
  let s = (raw || '').replace(/\r\n/g, '\n');

  // 1. Unwrap multiline LaTeX environments (aligned, align*, gathered, equation*, split)
  //    Also absorb optional surrounding $$...$$ or \[...\] so no stray empty $$ lines remain!
  s = s.replace(/(?:\$\$|\\\[)?\s*\\begin\{(?:aligned|align\*?|gathered|gather\*?|equation\*?|split)\}([\s\S]*?)\\end\{(?:aligned|align\*?|gathered|gather\*?|equation\*?|split)\}\s*(?:\$\$|\\\])?/g, (_, body) => {
    return body
      .split('\\\\')
      .map((line) => line.replace(/[\r\n]+/g, ' ').replace(/&/g, ' ').replace(/\\displaystyle\s*/g, '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((line) => `\n$$${line}$$\n`)
      .join('');
  });

  // Keep \begin{cases} and \begin{pmatrix/bmatrix/vmatrix/Bmatrix/matrix} intact as single-line LaTeX
  // so mathEngine.js renders true 2D handwritten matrices, determinants & curly-brace piecewise functions!
  s = s.replace(/\\begin\{(cases|[pbvB]?matrix)\}([\s\S]*?)\\end\{\1\}/g, (_, kind, body) => {
    const clean = body.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    return `\\begin{${kind}}${clean}\\end{${kind}}`;
  });

  // 2. Convert \[ ... \] to single-line $$ ... $$
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => {
    const clean = inner.replace(/\n+/g, ' ').replace(/\\displaystyle\s*/g, '').trim();
    return clean ? `\n$$${clean}$$\n` : '';
  });

  // 2b. Collapse multiline $$ ... $$ blocks into single-line $$ ... $$
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_, inner) => {
    const clean = inner.replace(/[\r\n]+/g, ' ').replace(/\\displaystyle\s*/g, '').replace(/\s+/g, ' ').trim();
    return clean ? `\n$$${clean}$$\n` : '';
  });

  // 3. Convert \( ... \) to inline $ ... $
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => {
    const clean = inner.replace(/\n+/g, ' ').replace(/\\displaystyle\s*/g, '').trim();
    return clean ? `$${clean}$` : '';
  });

  // 4. Clean common Markdown artifacts from AI answers & any stray empty $ lines
  s = s
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*_]{3,}\s*$/gm, '')
    .replace(/^\s*\$+\s*$/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '· ')
    .replace(/\\displaystyle\s*/g, '')
    .replace(/\${3,}/g, '$$');

  // 5. Auto-wrap BARE LaTeX copied from Doubao mobile (which strips $ and \[ delimiters!)
  const lines = s.split('\n').map((rawLine) => {
    const line = rawLine.trim();
    if (!line || line.startsWith('[img:')) return rawLine;
    // Already a display-math $$...$$ line -> leave untouched (do NOT split on $ and double-wrap!)
    if (/^\$\$[^$]+\$\$$/.test(line)) return rawLine;

    const hasLatexCmd = /\\[a-zA-Z]+/.test(line);
    const hasMathScript = /[a-zA-Z0-9)\]}][_^][a-zA-Z0-9{\\-]/.test(line);
    if (!hasLatexCmd && !hasMathScript) return rawLine;

    const hasCJK = /[\u4e00-\u9fff]/.test(line);

    // Case A: 整行纯公式且本来就没有定界符 -> $$...$$
    if (!hasCJK && !line.includes('$')) {
      return `$$${line}$$`;
    }

    // Case B: 行内混排（先将行内残留的 $$...$$ 降级为单 $...$，避免 split('$') 错位产生 $$$）
    const safeLine = line.replace(/\$\$([^$]+)\$\$/g, '$$$1$$');
    // 按 $ 切开，只处理「数学定界符之外」的片段，避免把已有公式包第二次
    const parts = safeLine.split('$');
    // 如果 $ 数量是奇数（未闭合），不按 $ 切分，直接清理孤立 $ 避免错位
    if (parts.length % 2 === 0) {
      return safeLine.replace(/\$(?!\d)/g, '');
    }
    const rebuilt = parts.map((seg, idx) => {
      if (idx % 2 === 1) return seg;           // 已有 $...$ 内部，原样保留
      if (!seg) return seg;
      const segHasCmd = /\\[a-zA-Z]+/.test(seg);
      const segHasScript = /[_^]/.test(seg);
      if (!segHasCmd && !segHasScript) return seg;

      // 把这段里非中文的连续串按需包成行内公式
      return seg.replace(/([^\u4e00-\u9fff，。；：！？（）【】《》“”‘’、\s][^\u4e00-\u9fff，。；：！？（）【】《》“”‘’、]*)/g, (span) => {
        const t = span.trim();
        if (!t) return span;
        if (!/\\[a-zA-Z]+/.test(t) && !/[_^]/.test(t)) return span;
        return `$${t}$`;
      });
    }).join('$');

    return rebuilt;
  });

  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * Paginate text (with LaTeX $...$ / $$...$$ and [img:id] diagrams) into pages of `numRows` rows.
 * Note: Display equations and diagrams can occupy multiple rows seamlessly.
 */
export function layoutDocument(rawText, opts, diagrams = {}) {
  const rng = createRng(opts.seed || 2026);
  const paras = normalizeAiAnswerText(rawText)
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (paras.length === 0) return [[]];

  const baseSize = opts.fontSize || 96;
  const numRows = opts.numRows || 20;
  const fontFamily = opts.fontFamily || 'LongCang';
  const leftMargin = 42;
  const rightMargin = CANVAS_W - 46;
  const usableW = rightMargin - leftMargin;
  const mistakeRate = (opts.mistakeRate ?? 1.2) / 100;

  // Each entry in `rows` represents 1 ruled row slot (or a multi-row span followed by 'skip' slots)
  const rows = [];
  let startIdx = 0;

  if (
    opts.hasTitle &&
    paras.length >= 1 &&
    !paras[0].startsWith('$$') &&
    !paras[0].startsWith('[img:') &&
    !paras[0].includes('$') &&
    !paras[0].endsWith('：') &&
    !paras[0].endsWith(':') &&
    paras[0].length <= 28
  ) {
    rows.push({ type: 'title', text: paras[0] });
    startIdx = 1;
    if (
      paras.length >= 2 &&
      paras[1].length <= 36 &&
      !paras[1].startsWith('$$') &&
      !paras[1].startsWith('[img:') &&
      !paras[1].includes('$') &&
      !paras[1].endsWith('：') &&
      !paras[1].endsWith(':')
    ) {
      rows.push({ type: 'subtitle', text: paras[1] });
      startIdx = 2;
    }
  }

  for (let pIdx = startIdx; pIdx < paras.length; pIdx++) {
    const para = paras[pIdx];

    // 1. Engineering diagram placeholder: [img:id] or [img:id:rows]
    const imgMatch = para.match(/^\[img:([a-zA-Z0-9_-]+)(?::(\d+))?\]$/);
    if (imgMatch && diagrams[imgMatch[1]]) {
      const span = Math.max(2, Math.min(8, parseInt(imgMatch[2] || '5', 10)));
      rows.push({ type: 'diagram', id: imgMatch[1], span });
      for (let k = 1; k < span; k++) rows.push({ type: 'skip' });
      continue;
    }

    // 2. Display math block: $$ ... $$
    const dispMatch = para.match(/^\$\$(.+)\$\$$/);
    if (dispMatch) {
      const ast = parseLatex(dispMatch[1]);
      const mSize = baseSize * 0.92;
      const box = measureMathNode(_measureCtx, ast, mSize, fontFamily);
      const rowH = CANVAS_H / numRows;
      const totalH = box.ascent + box.descent;
      const span = totalH > rowH * 1.15 ? Math.min(4, Math.max(2, Math.ceil((totalH + rowH * 0.25) / rowH))) : 1;
      rows.push({ type: 'displayMath', ast, box, fontSize: mSize, span });
      for (let k = 1; k < span; k++) rows.push({ type: 'skip' });
      continue;
    }

    // 3. Body paragraph (with inline $...$ LaTeX support)
    const segs = parseParagraphSegments(para);
    const items = [];
    for (const seg of segs) {
      if (seg.type === 'math') {
        const ast = parseLatex(seg.value);
        const mSize = baseSize * 0.86;
        const box = measureMathNode(_measureCtx, ast, mSize, fontFamily);
        items.push({ kind: 'math', ast, box, fontSize: mSize, adv: box.width + baseSize * 0.14 });
      } else {
        const txt = seg.value;
        for (let cIdx = 0; cIdx < txt.length; cIdx++) {
          const ch = txt[cIdx];
          if (
            mistakeRate > 0 &&
            cIdx > 3 &&
            cIdx < txt.length - 3 &&
            !NARROW_PUNCT.has(ch) &&
            !QUOTE_PUNCT.has(ch) &&
            ch !== ' ' &&
            rng.random() < mistakeRate
          ) {
            const wrongCh = HALF_CHARS.test(ch)
              ? String.fromCharCode(97 + rng.randint(0, 25))
              : rng.pick(COMMON_SLIP_CHARS);
            const rStyle = rng.random();
            const strikeStyle = rStyle < 0.50 ? 'slash' : rStyle < 0.75 ? 'scribble' : 'blot';
            items.push({ kind: 'strike', ch: wrongCh, strikeStyle });
          }
          items.push({ kind: 'char', ch });
        }
      }
    }

    let isFirstLine = true;
    let curItems = [];
    const indentPx = opts.indent ? rng.uniform(1.85, 2.18) * baseSize * 0.9 : 0;
    let curX = isFirstLine ? indentPx : rng.uniform(-6, 10);
    let lineLimit = usableW - rng.uniform(0, 52);

    let i = 0;
    while (i < items.length) {
      const item = items[i];
      let adv = item.adv;
      if (item.kind !== 'math') {
        const ch = item.ch;
        // Organic human kerning rhythm: occasional tight word-pair cohesion & natural breathing room
        const rhythm = 1.0 + 0.065 * Math.sin(i * 1.15 + pIdx * 2.3) + rng.gauss(0, 0.045);
        if (ch === ' ') adv = baseSize * rng.uniform(0.30, 0.42);
        else if (NARROW_PUNCT.has(ch)) adv = baseSize * rng.uniform(0.42, 0.56);
        else if (QUOTE_PUNCT.has(ch)) adv = baseSize * rng.uniform(0.40, 0.54);
        else if (HALF_CHARS.test(ch)) adv = baseSize * rng.uniform(0.50, 0.62);
        else if (ch === '—' || ch === '…') adv = baseSize * 0.85;
        else if (item.kind === 'strike') adv = baseSize * rng.uniform(0.90, 1.04);
        else adv = baseSize * rng.uniform(0.82, 0.92) * Math.max(0.90, Math.min(1.12, rhythm));

        // 字距呼吸：行内越写越紧，标点后留一口气，行尾收拢
        if (ch !== ' ') {
          const fill = Math.min(1, curX / usableW);
          let breath = 1 - 0.02 * fill;
          const prevCh = i > 0 && items[i - 1] && items[i - 1].kind !== 'math' ? items[i - 1].ch : '';
          if ('，、；：'.includes(prevCh)) breath *= 1.10;
          else if ('。！？'.includes(prevCh)) breath *= 1.16;
          if (NARROW_PUNCT.has(ch)) breath *= 0.95;
          adv *= breath;
        }
      }

      if (curX + adv > lineLimit && curItems.length > 0) {
        let carryToNext = null;
        if (item.kind !== 'math' && NO_LINE_START.has(item.ch) && curX + adv < usableW + 38) {
          curItems.push({ ...item, adv });
          i++;
        } else {
          // 避行尾规则：左引号/左括号不孤悬在行尾，顺延至下一行首
          const tail = curItems[curItems.length - 1];
          if (curItems.length > 1 && tail && tail.kind === 'char' && NO_LINE_END.has(tail.ch)) {
            carryToNext = curItems.pop();
          }
        }
        rows.push({
          type: 'body',
          items: curItems,
          indent: isFirstLine ? indentPx : rng.uniform(-5, 12),
        });
        isFirstLine = false;
        curItems = carryToNext ? [carryToNext] : [];
        curX = rng.uniform(-5, 12) + (carryToNext ? carryToNext.adv : 0);
        lineLimit = usableW - rng.uniform(0, 56);
        continue;
      }

      curItems.push({ ...item, adv });
      curX += adv;
      i++;
    }

    if (curItems.length > 0) {
      rows.push({
        type: 'body',
        items: curItems,
        indent: isFirstLine ? indentPx : rng.uniform(-5, 12),
      });
    }
  }

  // Paginate cleanly without splitting multi-row blocks across page boundaries
  const pages = [];
  let curPage = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.type === 'skip') continue;
    const span = r.span || 1;
    if (curPage.length + span > numRows && curPage.length > 0) {
      pages.push(curPage);
      curPage = [];
    }
    curPage.push(r);
    for (let k = 1; k < span; k++) curPage.push({ type: 'skip' });
  }
  if (curPage.length > 0) pages.push(curPage);
  return pages.length ? pages : [[]];
}

function drawStrikethrough(ctx, x, y, w, h, rng, style, inkAlpha) {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, inkAlpha * 0.95)})`;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (style === 'blot') {
    // Authentic dense circular scribble-out blot (like crossing out a wrong character completely)
    ctx.lineWidth = rng.uniform(4.2, 6.2);
    ctx.beginPath();
    const cx = x + w * 0.46;
    const cy = y - h * 0.42;
    const rx = w * 0.44;
    const ry = h * 0.36;
    const loops = rng.randint(6, 9);
    for (let k = 0; k <= loops * 4; k++) {
      const a = k * 1.35 + rng.uniform(-0.2, 0.2);
      const rad = 0.25 + 0.75 * ((k % 5) / 4.0);
      const px = cx + Math.cos(a) * rx * rad + rng.uniform(-3, 3);
      const py = cy + Math.sin(a) * ry * rad + rng.uniform(-3, 3);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (style === 'scribble') {
    ctx.lineWidth = rng.uniform(5.0, 7.5);
    ctx.beginPath();
    const strokes = rng.randint(3, 4);
    ctx.moveTo(x - rng.uniform(3, 8), y - h * 0.72 + rng.uniform(-5, 5));
    for (let k = 0; k < strokes; k++) {
      const tx = k % 2 === 0 ? x + w + rng.uniform(4, 10) : x - rng.uniform(2, 7);
      const ty = y - h * (0.72 - (k + 1) * (0.55 / strokes)) + rng.uniform(-6, 6);
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();
  } else {
    for (let s = 0; s < 2; s++) {
      ctx.lineWidth = rng.uniform(5.0, 8.0);
      let x1 = x - rng.uniform(4, 10);
      let y1 = y - h * rng.uniform(0.15, 0.45);
      let x2 = x + w + rng.uniform(4, 12);
      let y2 = y - h * rng.uniform(0.55, 0.85);
      if (rng.random() < 0.5) [y1, y2] = [y2, y1];
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + rng.uniform(-5, 5), (y1 + y2) / 2 + rng.uniform(-5, 5), x2, y2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Convert an uploaded diagram / circuit / waveform image into a white-on-transparent ink mask
 * by extracting dark strokes and discarding white/bright paper background.
 */
export function extractDiagramInkCanvas(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    const origA = px[i + 3] / 255;
    // Map dark strokes (lum < 215) to ink opacity, white background to transparent
    let ink = 0;
    if (lum < 220) {
      ink = Math.min(1, ((220 - lum) / 145) * 1.15) * origA;
    }
    px[i] = 255;
    px[i + 1] = 255;
    px[i + 2] = 255;
    px[i + 3] = Math.round(ink * 245);
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

function _hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 同字多变体：同一个汉字准备 3 套细微形态，同页内轮换，避免"五次‘的’长得一模一样"
const _charVariantCache = new Map();
function getCharVariants(ch, seed) {
  const key = ch + '|' + seed;
  let v = _charVariantCache.get(key);
  if (v) return v;
  const r = createRng((_hashStr(ch) ^ seed) >>> 0);
  v = [];
  for (let i = 0; i < 3; i++) {
    v.push({
      s: r.gauss(1, 0.038),
      sx: r.gauss(1, 0.058),
      sy: r.gauss(1, 0.05),
      rot: r.gauss(0, 1.5),
      dy: r.gauss(0, 0.02),
    });
  }
  _charVariantCache.set(key, v);
  return v;
}

function renderFlatPageMask(pageLines, pageNum, opts, diagrams = {}, personalGlyphs = {}) {
  const maskCanvas = _flatCanvas;
  const ctx = _flatCtx;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const rng = createRng((opts.seed || 2026) + pageNum * 997);
  const numRows = opts.numRows || 20;
  const rowH = CANVAS_H / numRows;
  const baseSize = opts.fontSize || 96;
  const leftMargin = 42;
  const jitter = opts.jitter ?? 1.0;
  const organicWarp = opts.organicWarp ?? 0.0; // Keep strokes razor-crisp by default (like 0.5mm gel pen)
  const archAmp = opts.arch ?? 0;
  const baselineShift = opts.baselineShift ?? -4;
  const inkDensity = (opts.inkDensity ?? 95) / 100;
  const dryInkProb = (opts.dryInk ?? 8) / 100;
  // 本页字频：高频字写得快而松，生僻字写得慢而稳（书写节奏）
  const charFreq = new Map();
  for (const row of pageLines) {
    if (!row || row.type !== 'body' || !row.items) continue;
    for (const it of row.items) {
      if (it.kind === 'math' || !it.ch) continue;
      charFreq.set(it.ch, (charFreq.get(it.ch) || 0) + 1);
    }
  }
  const charOcc = new Map();
  const fontFamily = opts.fontFamily || 'LongCang';
  const mixPool = opts.mixMode && Array.isArray(opts.mixFonts) && opts.mixFonts.length > 0 ? opts.mixFonts : [fontFamily];
  // Per-font optical size compensation so smaller fonts (like Bole/ChenYuluoyan) match naturally when mixed!
  const fontScaleMap = {
    BoleHandwriting: 1.18,
    JasonHandwriting1: 1.02,
    JasonHandwriting2: 1.00,
    JasonHandwriting3: 1.02,
    JasonHandwriting4: 1.00,
    JasonHandwriting5: 1.02,
    NaikaiFont: 0.96,
    KleeOne: 0.94,
    LXGWWenKai: 0.94,
    Yozai: 0.98,
    Xiaolai: 0.96,
    ChenYuluoyan: 1.16,
  };

  const rowBaseline = (rowIdx) => {
    const y = (rowIdx + 1) * rowH;
    const arch = archAmp * Math.sin((Math.PI * (rowIdx + 0.5)) / numRows);
    return y + arch + baselineShift;
  };

  function drawChar(ch, px, baselineY, charSize, inkBias, lineProgress = 0.5) {
    // Pick active font:
    // - Half-width digits & Latin letters in body text automatically use the Plotter Math Handwriting Pool
    //   so numbers like "1936" / "90" / "RC" look authentically handwritten instead of stiff CJK fallback glyphs!
    const mathPool = getMathHandFonts();
    let activeFamily = mixPool.length > 1 ? mixPool[Math.floor(rng.random() * mixPool.length)] : mixPool[0];
    const isSupplied = (activeFamily === 'ChenYuluoyanThin' || activeFamily === 'ChenYuluoyan') && ch.length === 1 && SUP_CHARS.has(ch);
    let opticalScale = fontScaleMap[activeFamily] || 1.0;
    if (HALF_CHARS.test(ch) && mathPool.length > 0 && !mathPool.includes(activeFamily)) {
      activeFamily = mathPool[Math.floor(rng.random() * mathPool.length)];
      opticalScale = getMathFontScale(activeFamily);
    }

    // 书写节奏：本页高频字写得更快更松，生僻字更谨慎
    const _freq = charFreq.get(ch) || 1;
    const rush = 1.0; // 字频不再放大字号抖动，确保同一行字视觉大小统一

    // 同字多变体：同一个字每次出现形态略有差别
    let vp = null;
    if (/[\u4e00-\u9fa5]/.test(ch)) {
      const occ = charOcc.get(ch) || 0;
      charOcc.set(ch, occ + 1);
      vp = getCharVariants(ch, opts.seed || 2026)[occ % 3];
    }

    // Exact natural human variation matching the photorealistic Python reference
    const sizeVar = Math.max(0.88, Math.min(1.12, rng.gauss(1.0, 0.042 * jitter * rush)));
    let fsize = charSize * opticalScale * sizeVar * (vp ? vp.s : 1);
    if (isSupplied) fsize *= 0.87; // 补入字字面饱满，按原笔迹视觉尺寸收敛
    const sx = Math.max(0.90, Math.min(1.11, rng.gauss(1.0, 0.048 * jitter * rush))) * (vp ? vp.sx : 1);
    const sy = Math.max(0.91, Math.min(1.10, rng.gauss(1.0, 0.045 * jitter * rush))) * (vp ? vp.sy : 1);
    const angleDeg = Math.max(-5.8, Math.min(6.0, rng.gauss(0.5 + lineProgress * 0.4, 2.1 * jitter * rush) + (vp ? vp.rot : 0)));
    const shear = rng.gauss(-0.045, 0.036 * jitter * rush);

    // Natural 0.5mm gel-pen ink density (subtle paper grain shows through; never pitch-black toner)
    let alpha = Math.max(0.72, Math.min(0.96, rng.gauss(inkDensity, 0.045) * inkBias));
    if (isSupplied) alpha *= 0.97; // 补入字笔画偏厚，降墨贴近原笔迹的轻细感
    if (dryInkProb > 0 && rng.random() < dryInkProb * 0.16) {
      alpha *= rng.uniform(0.72, 0.86);
    }

    let yPos = baselineY;
    let xPos = px;
    if (NARROW_PUNCT.has(ch)) {
      yPos = baselineY - rng.uniform(1, 6);
      xPos += rng.uniform(-3, 3);
    } else if (QUOTE_PUNCT.has(ch)) {
      yPos = baselineY - charSize * 0.44;
      xPos += rng.uniform(-3, 4);
    } else if (ch === '—') {
      yPos = baselineY - charSize * 0.26;
    } else if ('一二三'.includes(ch)) {
      yPos = baselineY - charSize * 0.16;
    } else {
      yPos = baselineY - rng.uniform(1, 5);
    }
    // 变体自带的轻微起伏，让同一个字每次落笔高度不同
    if (vp) yPos += vp.dy * charSize;

    // Priority 1: Use user's own photographed personal handwriting glyph if extracted!
    if (opts.usePersonalGlyphs && personalGlyphs && personalGlyphs[ch]) {
      const gCanvas = personalGlyphs[ch];
      const drawSize = charSize * sizeVar * 1.02;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(xPos + drawSize * 0.46, yPos - drawSize * 0.42);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.transform(sx, 0, shear * 0.5, sy, 0, 0);
      ctx.drawImage(gCanvas, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
      return { alpha, fsize: drawSize };
    }

    // Optional organic warp only when explicitly dialed up (> 0.05)
    if (organicWarp > 0.05 && ch.length === 1 && !NARROW_PUNCT.has(ch)) {
      const box = 240;
      const cx = box / 2;
      const cy = box * 0.64;

      _glyphCtx.clearRect(0, 0, box, box);
      _glyphCtx.font = `${fsize.toFixed(1)}px "${activeFamily}", "LongCang", "JasonHandwriting1", serif`;
      _glyphCtx.textAlign = 'center';
      _glyphCtx.textBaseline = 'alphabetic';
      _glyphCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      _glyphCtx.fillText(ch, cx, cy);

      const ampX = fsize * 0.018 * organicWarp;
      const ampY = fsize * 0.016 * organicWarp;
      const phX = rng.uniform(0, Math.PI * 2);
      const phY = rng.uniform(0, Math.PI * 2);

      _warpCtx.clearRect(0, 0, box, box);
      const strips = 16;
      const sh = box / strips;
      for (let s = 0; s < strips; s++) {
        const sy0 = s * sh;
        const dx = ampX * Math.sin((s / strips) * Math.PI * 1.4 + phX);
        _warpCtx.drawImage(_glyphCanvas, 0, sy0, box, sh + 1, dx, sy0, box, sh + 1);
      }

      ctx.save();
      ctx.translate(xPos + fsize * 0.45, yPos - fsize * 0.35);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.transform(sx, 0, shear, sy, 0, 0);
      const sw = box / strips;
      const offX = -cx;
      const offY = -(cy - fsize * 0.35);
      for (let s = 0; s < strips; s++) {
        const sx0 = s * sw;
        const dy = ampY * Math.sin((s / strips) * Math.PI * 1.4 + phY);
        ctx.drawImage(_warpCanvas, sx0, 0, sw + 1, box, offX + sx0, offY + dy, sw + 1, box);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.font = `${fsize.toFixed(1)}px "${activeFamily}", "LongCang", "JasonHandwriting1", serif`;
      ctx.textBaseline = 'alphabetic';
      ctx.translate(xPos + fsize * 0.45, yPos - fsize * 0.35);
      ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.transform(sx, 0, shear, sy, 0, 0);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.fillText(ch, -fsize * 0.45, fsize * 0.35);
      // Ultra-light 0.5mm gel-pen crisp edge support for thin xingkai fonts (e.g. ChenYuluoyan)
      if (isSupplied) {
        // 补入字笔画偏厚：沿边缘擦除一圈，把笔画减细到接近原笔迹
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = fsize * 0.013;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.strokeText(ch, -fsize * 0.45, fsize * 0.35);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.lineWidth = Math.max(0.55, fsize * 0.009);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.32).toFixed(3)})`;
        ctx.strokeText(ch, -fsize * 0.45, fsize * 0.35);
      }
      ctx.restore();
    }

    return { alpha, fsize };
  }

  for (let rowIdx = 0; rowIdx < pageLines.length; rowIdx++) {
    const line = pageLines[rowIdx];
    if (!line || line.type === 'skip') continue;

    const baseY = rowBaseline(rowIdx);
    const lineSlope = rng.gauss(0.0, 0.0014 * jitter);
    const waveAmp = rng.uniform(1.2, 3.4) * jitter;
    const waveFreq = rng.uniform(1.2, 2.4);
    const wavePhase = rng.uniform(0, Math.PI * 2);
    const rowInkBias = rng.gauss(1.0, 0.028);
    // Natural human wrist-reset cadence: every ~340px (4-6 chars) the writer shifts their wrist slightly
    const wristSpan = rng.uniform(310, 410);
    const wristTilt = rng.gauss(-0.009, 0.006) * jitter;

    const calcYOff = (x) => {
      const t = x / CANVAS_W;
      const wristLocal = (x % wristSpan) - wristSpan * 0.5;
      return (
        lineSlope * (x - CANVAS_W / 2) +
        waveAmp * Math.sin(waveFreq * Math.PI * t + wavePhase) +
        wristTilt * wristLocal +
        rng.gauss(0, 1.8 * jitter)
      );
    };
    const calcInkFlow = (x) => rowInkBias * (1.0 + 0.042 * Math.sin(x / 250 + wavePhase));

    if (line.type === 'diagram') {
      const diag = diagrams[line.id];
      if (diag && diag.inkCanvas) {
        const boxH = line.span * rowH - 24;
        const boxW = CANVAS_W - leftMargin * 2 - 120;
        const scale = Math.min(boxW / diag.inkCanvas.width, boxH / diag.inkCanvas.height);
        const dw = diag.inkCanvas.width * scale;
        const dh = diag.inkCanvas.height * scale;
        const topY = rowIdx * rowH + 12 + (boxH - dh) / 2;
        const dx = (CANVAS_W - dw) / 2 + rng.uniform(-24, 24);
        ctx.save();
        ctx.globalAlpha = inkDensity * 0.94;
        ctx.translate(dx + dw / 2, topY + dh / 2);
        ctx.rotate((rng.uniform(-0.8, 0.8) * Math.PI) / 180);
        ctx.drawImage(diag.inkCanvas, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
      continue;
    }

    if (line.type === 'displayMath') {
      const spanRows = line.span || 1;
      const midY = spanRows > 1
        ? rowBaseline(rowIdx) + (spanRows - 1) * rowH * 0.44 + (line.box.ascent - line.box.descent) * 0.14
        : rowBaseline(rowIdx) - baseSize * 0.24;
      const maxW = CANVAS_W - leftMargin * 2 - 120;
      const fitScale = line.box.width > maxW ? maxW / line.box.width : 1.0;
      const mSize = line.fontSize * fitScale;
      const drawnW = line.box.width * fitScale;
      // Casual student notebook indentation (left-indented 2~4 chars instead of rigid textbook centering!)
      const casualIndent = leftMargin + rng.uniform(110, 270);
      const startX = Math.max(leftMargin + 40, Math.min(casualIndent, CANVAS_W - leftMargin - drawnW - 40));
      ctx.save();
      ctx.translate(startX + drawnW * 0.5, midY);
      ctx.rotate(rng.gauss(0.15, 0.55 * jitter) * (Math.PI / 180));
      drawMathNode(ctx, line.ast, -drawnW * 0.5, 0, mSize, fontFamily, rng, jitter, inkDensity * rowInkBias);
      ctx.restore();
      continue;
    }

    if (line.type === 'title') {
      const txt = line.text;
      const titleSize = baseSize * 1.08;
      const estW = txt.length * titleSize * 0.92;
      let x = (CANVAS_W - estW) / 2 + rng.uniform(-18, 18);
      for (const ch of txt) {
        drawChar(ch, x, baseY + calcYOff(x), titleSize, rowInkBias * 1.04);
        x += HALF_CHARS.test(ch) ? titleSize * 0.6 : titleSize * rng.uniform(0.88, 0.99);
      }
    } else if (line.type === 'subtitle') {
      const txt = line.text;
      const subSize = baseSize * 0.88;
      const estW = txt.length * subSize * 0.84;
      let x = CANVAS_W - estW - rng.uniform(80, 150);
      for (const ch of txt) {
        drawChar(ch, x, baseY + calcYOff(x), subSize, rowInkBias);
        x += HALF_CHARS.test(ch)
          ? subSize * rng.uniform(0.58, 0.68)
          : ch === '—'
          ? subSize * 0.85
          : subSize * rng.uniform(0.82, 0.93);
      }
    } else {
      let x = leftMargin + (line.indent || 0);
      for (const item of line.items) {
        if (item.kind === 'math') {
          const yOff = calcYOff(x);
          drawMathNode(ctx, item.ast, x + 6, baseY - 10 + yOff, item.fontSize, fontFamily, rng, jitter, inkDensity * rowInkBias);
          x += item.adv;
        } else {
          const ch = item.ch;
          if (ch !== ' ') {
            const cSize = HALF_CHARS.test(ch) ? baseSize * 0.88 : baseSize;
            const yOff = calcYOff(x);
            const { alpha, fsize } = drawChar(ch, x, baseY + yOff, cSize, calcInkFlow(x), x / CANVAS_W);
            if (item.kind === 'strike') {
              drawStrikethrough(ctx, x, baseY + yOff - 4, fsize * 0.88, fsize * 0.82, rng, item.strikeStyle, alpha);
            }
          }
          x += item.adv;
        }
      }
    }
  }

  return maskCanvas;
}

export function renderHandwrittenPage({ bgImage, pageLines, pageNum, corners, opts, pageNumAnchor, diagrams = {}, personalGlyphs = {} }) {
  const origW = bgImage.naturalWidth || bgImage.width;
  const origH = bgImage.naturalHeight || bgImage.height;
  // 2K HD supersampling for crisp handwriting & tiny math sub/superscripts even on compressed template photos
  const upScale = origW < 1400 ? Math.min(2.0, Math.max(1.6, 1540 / origW)) : 1.0;
  const bw = Math.round(origW * upScale);
  const bh = Math.round(origH * upScale);
  const scaledCorners = corners.map(([x, y]) => [x * upScale, y * upScale]);
  const scaledAnchor = pageNumAnchor ? [pageNumAnchor[0] * upScale, pageNumAnchor[1] * upScale] : null;

  const flatMask = renderFlatPageMask(pageLines, pageNum, opts, diagrams, personalGlyphs);
  const flatCtx = flatMask.getContext('2d', { willReadFrequently: true });
  const flatData = flatCtx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;

  const warpedCanvas = document.createElement('canvas');
  warpedCanvas.width = bw;
  warpedCanvas.height = bh;
  const wCtx = warpedCanvas.getContext('2d', { willReadFrequently: true });
  const wImg = wCtx.createImageData(bw, bh);
  const wData = wImg.data;

  const srcQuad = [
    [0, 0],
    [CANVAS_W, 0],
    [CANVAS_W, CANVAS_H],
    [0, CANVAS_H],
  ];
  const H = solveHomography(srcQuad, scaledCorners);
  const [h0, h1, h2, h3, h4, h5, h6, h7] = H;

  const minX = Math.max(0, Math.floor(Math.min(scaledCorners[0][0], scaledCorners[1][0], scaledCorners[2][0], scaledCorners[3][0])) - 2);
  const maxX = Math.min(bw - 1, Math.ceil(Math.max(scaledCorners[0][0], scaledCorners[1][0], scaledCorners[2][0], scaledCorners[3][0])) + 2);
  const minY = Math.max(0, Math.floor(Math.min(scaledCorners[0][1], scaledCorners[1][1], scaledCorners[2][1], scaledCorners[3][1])) - 2);
  const maxY = Math.min(bh - 1, Math.ceil(Math.max(scaledCorners[0][1], scaledCorners[1][1], scaledCorners[2][1], scaledCorners[3][1])) + 2);

  const cw1 = CANVAS_W - 1;
  const ch1 = CANVAS_H - 1;

  for (let y = minY; y <= maxY; y++) {
    const h1y = h1 * y + h2;
    const h4y = h4 * y + h5;
    const h7y = h7 * y + 1;
    const rowOffset = y * bw;

    for (let x = minX; x <= maxX; x++) {
      const denom = h6 * x + h7y;
      const u = (h0 * x + h1y) / denom;
      if (u < 0 || u >= cw1) continue;
      const v = (h3 * x + h4y) / denom;
      if (v < 0 || v >= ch1) continue;

      const u0 = u | 0;
      const v0 = v | 0;
      const du = u - u0;
      const dv = v - v0;

      const idx00 = (v0 * CANVAS_W + u0) * 4 + 3;
      const idx10 = idx00 + 4;
      const idx01 = idx00 + CANVAS_W * 4;
      const idx11 = idx01 + 4;

      const a00 = flatData[idx00];
      const a10 = flatData[idx10];
      const a01 = flatData[idx01];
      const a11 = flatData[idx11];

      if ((a00 | a10 | a01 | a11) === 0) continue;

      const top = a00 + (a10 - a00) * du;
      const bot = a01 + (a11 - a01) * du;
      const alpha = top + (bot - top) * dv;

      if (alpha > 1) {
        const outIdx = (rowOffset + x) * 4;
        wData[outIdx] = 255;
        wData[outIdx + 1] = 255;
        wData[outIdx + 2] = 255;
        wData[outIdx + 3] = alpha > 255 ? 255 : alpha | 0;
      }
    }
  }
  wCtx.putImageData(wImg, 0, 0);

  if (opts.showPageNum && scaledAnchor) {
    const rngPn = createRng(888 + pageNum);
    wCtx.save();
    wCtx.font = `${(30 * upScale).toFixed(1)}px "${opts.fontFamily || 'LongCang'}", serif`;
    wCtx.fillStyle = `rgba(255,255,255,${(opts.inkDensity / 100).toFixed(2)})`;
    wCtx.textAlign = 'center';
    wCtx.textBaseline = 'middle';
    wCtx.translate(scaledAnchor[0] + rngPn.uniform(-2, 2) * upScale, scaledAnchor[1] + rngPn.uniform(-2, 2) * upScale);
    wCtx.rotate((rngPn.uniform(-4, 4) * Math.PI) / 180);
    wCtx.fillText(String(pageNum), 0, 0);
    wCtx.restore();
  }

  let finalMaskCanvas = warpedCanvas;
  const blurPx = Math.min(0.42, (opts.blur ?? 0.22) * (upScale > 1 ? 0.85 : 1.0));
  if (blurPx > 0.05) {
    finalMaskCanvas = document.createElement('canvas');
    finalMaskCanvas.width = bw;
    finalMaskCanvas.height = bh;
    const bCtx = finalMaskCanvas.getContext('2d', { willReadFrequently: true });
    bCtx.filter = `blur(${blurPx.toFixed(2)}px)`;
    bCtx.drawImage(warpedCanvas, 0, 0);
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = bw;
  outCanvas.height = bh;
  const oCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(bgImage, 0, 0, bw, bh);

  const bgImgData = oCtx.getImageData(0, 0, bw, bh);
  const bgPx = bgImgData.data;
  const mPx = finalMaskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, bw, bh).data;

  const [ir, ig, ib] = opts.inkRgb || [58, 58, 62];
  const trFull = ir / 255;
  const tgFull = ig / 255;
  const tbFull = ib / 255;

  // 仅在透视纸面与页码的最小包围盒内合成墨水，跳过大量桌面背景像素显著提速
  const padBlur = Math.ceil(blurPx * 3) + 4;
  let compMinX = Math.max(0, minX - padBlur);
  let compMaxX = Math.min(bw - 1, maxX + padBlur);
  let compMinY = Math.max(0, minY - padBlur);
  let compMaxY = Math.min(bh - 1, maxY + padBlur);
  if (opts.showPageNum && scaledAnchor) {
    const pnPad = Math.ceil(48 * upScale);
    compMinX = Math.max(0, Math.min(compMinX, Math.floor(scaledAnchor[0] - pnPad)));
    compMaxX = Math.min(bw - 1, Math.max(compMaxX, Math.ceil(scaledAnchor[0] + pnPad)));
    compMinY = Math.max(0, Math.min(compMinY, Math.floor(scaledAnchor[1] - pnPad)));
    compMaxY = Math.min(bh - 1, Math.max(compMaxY, Math.ceil(scaledAnchor[1] + pnPad)));
  }

  for (let y = compMinY; y <= compMaxY; y++) {
    const rowOff = y * bw;
    for (let x = compMinX; x <= compMaxX; x++) {
      const pIdx = rowOff + x;
      const i = pIdx << 2;
      const m = mPx[i + 3];
      if (m > 0) {
        // Fine 0.5mm gel-pen paper absorption matching real smartphone-photographed handwriting
        const fiber = (((pIdx * 2654435761) >>> 24) / 255.0 - 0.5) * 0.12;
        const paperLum = (bgPx[i] * 0.299 + bgPx[i + 1] * 0.587 + bgPx[i + 2] * 0.114) / 255.0;
        const lightCouple = 1.02 - paperLum * 0.08;
        let a = (m / 255) * (0.94 + fiber) * lightCouple;
        if (a > 0.90) a = 0.90;
        else if (a < 0) a = 0;
        const invA = 1 - a;
        bgPx[i] = (bgPx[i] * (invA + a * trFull)) | 0;
        bgPx[i + 1] = (bgPx[i + 1] * (invA + a * tgFull)) | 0;
        bgPx[i + 2] = (bgPx[i + 2] * (invA + a * tbFull)) | 0;
      }
    }
  }
  oCtx.putImageData(bgImgData, 0, 0);

  if (opts.pageVariation && pageNum > 1) {
    const rngV = createRng(2026 + pageNum * 71);
    let angle = rngV.uniform(-0.62, 0.62);
    if (Math.abs(angle) < 0.22) angle = pageNum % 2 === 0 ? 0.38 : -0.42;
    const bright = rngV.uniform(0.975, 1.025);

    const varCanvas = document.createElement('canvas');
    varCanvas.width = bw;
    varCanvas.height = bh;
    const vCtx = varCanvas.getContext('2d');
    vCtx.filter = `brightness(${bright.toFixed(3)})`;
    vCtx.translate(bw / 2 + rngV.uniform(-3, 3), bh / 2 + rngV.uniform(-3, 3));
    vCtx.rotate((angle * Math.PI) / 180);
    vCtx.scale(1.028, 1.028);
    vCtx.drawImage(outCanvas, -bw / 2, -bh / 2);
    return varCanvas;
  }

  return outCanvas;
}
