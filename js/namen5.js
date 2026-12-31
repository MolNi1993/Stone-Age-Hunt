// Rufnamen aus personen.js in den Schriften von Hindi, Japanisch und Chinesisch, nach dem Klang geschrieben; russisch nach Regeln (kyr).
// Gespeichert bleibt immer die lateinische Form; was der Spieler selbst eintippt, steht nicht in der Liste und bleibt, wie es ist
import {sprache} from './sprache.js';

const SPALTE={hi:0,ja:1,zh:2};
const LISTE=`
Nemra नेम्रा ネムラ 内姆拉|Ilvar इल्वार イルヴァル 伊尔瓦|Tuvi तूवी トゥーヴィ 图薇|Orrek ओर्रेक オレク 奥雷克|Maro मैरो マーロ 马洛|Ibba इब्बा イッバ 伊芭
Anuri अनूरी アヌリ 阿努丽|Belna बेल्ना ベルナ 贝尔娜|Cesa चेसा チェサ 切萨|Eyla एय्ला エイラ 艾依拉|Faru फ़ारू ファル 法露|Gisa गीज़ा ギーザ 吉萨|Hesa हेसा ヘーサ 赫萨|Ilani इलानी イラニ 伊拉妮|Kiru कीरू キル 琪露|Lenu लेनू レヌ 蕾努
Nira नीरा ニラ 妮蕊|Odani ओदानी オダニ 奥达妮|Palu पालू パル 帕露|Sihu सीहू シフ 西胡|Teva तेवा テヴァ 特娃|Umari ऊमारी ウマリ 乌玛丽|Vari वारी ヴァリ 瓦莉|Wila वीला ヴィラ 维拉|Zelu त्सेलू ツェル 泽露|Amri आम्री アムリ 阿姆丽
Birani बिरानी ビラニ 比拉妮|Denu देनू デヌ 德努|Eluni एलूनी エルニ 埃露妮|Haru हारू ハル 哈露|Imra इम्रा イムラ 伊姆拉|Kalu कालू カル 卡露|Lisu लीसू リス 丽苏|Melu मेलू メル 梅露|Niru नीरू ニル 妮露|Omi ओमी オミ 奥米
Rasu रासू ラス 拉苏|Sura सूरा スーラ 苏拉|Tani तानी タニ 塔妮|Veru वेरू ヴェル 薇露|Winu वीनू ヴィヌ 维努|Yumi यूमी ユミ 尤米|Alka आल्का アルカ 阿尔卡|Tesna तेस्ना テスナ 特丝娜|Rilu रीलू リル 丽露|Savi सावी サヴィ 萨维
Arko आर्को アルコ 阿尔科|Balvo बाल्वो バルヴォ 巴尔沃|Denno देन्नो デンノ 登诺|Edrik एड्रिक エドリク 埃德里克|Farok फ़ारोक ファロク 法罗克|Gerko गेर्को ゲルコ 格尔科|Harun हारून ハルン 哈伦|Irvo इर्वो イルヴォ 伊尔沃|Jalko याल्को ヤールコ 雅尔科|Kesto केस्तो ケスト 凯斯托
Ludok लूदोक ルドク 卢多克|Noro नोरो ノーロ 诺罗|Ordok ओर्दोक オルドク 奥尔多克|Parko पार्को パルコ 帕尔科|Rendo रेन्दो レンド 伦多|Sakon साकोन サコン 萨孔|Tibor तीबोर ティボル 蒂博尔|Ulmo उल्मो ウルモ 乌尔莫|Vando वान्दो ヴァンド 万多|Warko वार्को ヴァルコ 瓦尔科
Yaron यारोन ヤロン 亚龙|Zuko त्सूको ツーコ 楚科|Ansgo आन्सगो アンスゴ 安斯戈|Birko बिर्को ビルコ 比尔科|Dargo दार्गो ダルゴ 达尔戈|Eskil एस्किल エスキル 埃斯基尔|Fendo फ़ेन्दो フェンド 芬多|Gorro गोर्रो ゴッロ 戈罗|Hasko हास्को ハスコ 哈斯科|Ivark ईवार्क イヴァルク 伊瓦尔克
Jesko येस्को イェスコ 耶斯科|Korbo कोर्बो コルボー 科尔伯|Lasko लास्को ラスコー 拉斯考|Mendo मेन्दो メンド 门多|Norvo नोर्वो ノルヴォ 诺尔沃|Osmo ओस्मो オスモ 奥斯莫|Rulko रूल्को ルルコ 鲁尔科|Tamko ताम्को タムコ 塔姆科|Vesko वेस्को ヴェスコ 韦斯科
Mirka मिरका ミルカ 米尔卡|Jorunn योरुन ヨルン 约伦|Tilde टिल्डे ティルデ 蒂尔德|Torvin टोर्विन トルヴィン 托尔文|Halvard हाल्वार्ड ハルヴァルド 哈尔瓦德|Brannic ब्रानिक ブラニク 布兰尼克|Salja साल्या サリヤ 萨利娅|Emrika एम्रिका エムリカ 埃姆里卡|Runhild रुनहिल्ड ルンヒルド 伦希尔德|Ostro ओस्त्रो オストロ 奥斯特罗|Wendel वेंडेल ヴェンデル 文德尔|Perrin पेरिन ペリン 佩林
Aila ऐला アイラ 艾拉|Runi रूनी ルニ 鲁妮|Sela सेला セラ 塞拉|Taja ताइया タヤ 塔娅|Ivra इव्रा イヴラ 伊芙拉|Nuka नूका ヌーカ 努卡|Yelu येलू イェル 耶露|Edra एद्रा エドラ 埃德拉|Hanu हानू ハヌ 哈努
Lovi लोवी ロヴィ 洛薇|Rivu रीवू リヴ 莉芙|Mirin मीरिन ミーリン 米琳|Solu सोलू ソル 索露|Tamra तामरा タマラ 塔姆拉|Vela वेला ヴェラ 薇拉|Nalu नालू ナル 娜露|Olin ओलिन オリン 奥琳|Kesa केसा ケーサ 克莎
Fena फ़ेना フェナ 菲娜|Junu यूनू ユヌ 尤努|Tilu तिलू ティル 蒂露|Ruma रूमा ルマ 鲁玛|Elun एलुन エルン 埃伦|Dalin दालिन ダリン 达琳|Wena वेना ヴェナ 维娜|Asra अस्रा アズラ 阿丝拉
Bero बेरो ベーロ 贝罗|Karo कारो カロ 卡罗|Joruk योरुक ヨルク 约鲁克|Alvo आल्वो アルヴォ 阿尔沃|Mikor मिकोर ミコル 米科尔|Tarno तार्नो タルノ 塔尔诺|Urko उर्को ウルコ 乌尔科|Halvo हाल्वो ハルヴォ 哈尔沃|Enok एनोक エノク 埃诺克
Rasko रास्को ラスコ 拉斯科|Siro सीरो シーロ 西罗|Timko तिम्को ティムコ 蒂姆科|Brano ब्रानो ブラノ 布拉诺|Dorin दोरिन ドリン 多林|Falko फ़ाल्को ファルコ 法尔科|Garo गारो ガロ 加罗|Ilko इल्को イルコ 伊尔科|Jarun यारुन ヤルン 亚鲁恩
Lorno लोर्नो ロルノ 洛尔诺|Marun मारुन マルン 马伦|Nerok नेरोक ネロク 内罗克|Orvo ओर्वो オルヴォ 奥尔沃|Pello पेल्लो ペッロ 佩洛|Rokan रोकान ロカン 罗坎|Sarno सार्नो サールノ 萨尔诺|Tovin तोविन トヴィン 托文
Skara स्कारा スカラ 斯卡拉|Korva कोर्वा コルヴァ 科尔娃|Nyra नायरा ナイラ 奈拉|Zira त्सीरा ジーラ 齐拉|Ravka राव्का ラヴカ 拉芙卡|Isra इस्रा イスラ 伊丝拉|Tikra तिक्रा ティクラ 蒂克拉|Sena सेन्ना セナ 塞娜|Marka मर्का マルカ 玛尔卡
Kesra केस्रा ケスラ 凯丝拉|Vesra वेस्रा ヴェスラ 薇丝拉|Karis कारिस カリス 卡丽丝|Zorina ज़ोरीना ゾリナ 佐丽娜|Irka इर्का イールカ 伊尔卡|Nokra नोक्रा ノクラ 诺克拉|Sirka सीर्का シルカ 希尔卡|Tenka तेन्का テンカ 滕卡|Ulka उल्का ウルカ 乌尔卡
Vaska वास्का ヴァスカ 瓦丝卡|Kirra किर्रा キーラ 琪拉|Dresa द्रेसा ドレサ 德蕾莎|Eskra एस्क्रा エスクラ 埃丝克拉|Akra आक्रा アクラ 阿克拉|Jeska येस्का イェスカ 耶丝卡|Morra मोर्रा モッラ 莫拉|Orska ओर्स्का オルスカ 奥尔丝卡
Varok वारोक ヴァロク 瓦罗克|Drun द्रुन ドルン 德伦|Korun कोरुन コルン 科伦|Ralko राल्को ラルコ 拉尔科|Zerko ज़ेर्को ツェルコ 泽尔科|Rukan रुकान ルカン 鲁坎|Sarko सार्को サルコ 萨尔科|Skiro स्कीरो スキロ 斯基罗|Tasko तास्को タスコ 塔斯科
Vorik वोरिक ヴォリク 沃里克|Nakor नाकोर ナコル 纳科尔|Kerak केराक ケラク 克拉克|Dravo द्रावो ドラヴォ 德拉沃|Grivo ग्रीवो グリヴォ 格里沃|Izrak इज़राक イズラク 伊兹拉克|Jarko यार्को ヤルコ 亚尔科|Krelo क्रेलो クレロ 克雷洛|Morvan मोर्वान モルヴァン 莫尔万
Noruk नोरुक ノルク 诺鲁克|Orik ओरिक オリク 奥里克|Raskan रास्कान ラスカン 拉斯坎|Sivor सीवोर シヴォル 西沃尔|Torvik तोर्विक トルヴィク 托尔维克|Ulrak उल्राक ウルラク 乌尔拉克|Yakor याकोर ヤコル 雅科尔|Zadro ज़ाद्रो ザドロ 扎德罗
Borga बोर्गा ボルガ 博尔加|Hulda हुल्दा フルダ 胡尔达|Marga मार्गा マルガ 玛尔加|Tarra तार्रा タッラ 塔拉|Grima ग्रीमा グリマ 格丽玛|Olda ओल्दा オルダ 奥尔达|Senga सेंगा センガ 森加|Brana ब्राना ブラナ 布拉娜|Wulka वुल्का ヴルカ 武尔卡
Dorra दोर्रा ドッラ 多拉|Torga तोर्गा トルガ 托尔加|Ursa उर्सा ウルサ 乌尔莎|Barka बार्का バルカ 芭尔卡|Gorna गोर्ना ゴルナ 戈尔娜|Holma होल्मा ホルマ 霍尔玛|Jorda योर्दा ヨルダ 约尔达|Landa लान्दा ランダ 兰达|Morna मोर्ना モルナ 莫尔娜
Norga नोर्गा ノルガ 诺尔加|Rodna रोद्ना ロドナ 罗德娜|Sunda सुन्दा スンダ 松达|Tolma तोल्मा トルマ 托尔玛|Ulma उल्मा ウルマ 乌尔玛|Varga वार्गा ヴァルガ 瓦尔加|Warda वार्दा ヴァルダ 瓦尔达|Zolda ज़ोल्दा ゾルダ 佐尔达
Urs उर्स ウルス 乌尔斯|Gorm गोर्म ゴルム 戈尔姆|Brok ब्रोक ブロク 布罗克|Balor बालोर バロル 巴洛尔|Morgo मोर्गो モルゴ 莫尔戈|Rurik रूरिक ルリク 鲁里克|Odo ओदो オド 奥多|Bork बोर्क ボルク 博尔克|Dolgo दोल्गो ドルゴ 多尔戈
Gundo गुन्दो グンド 贡多|Hadro हाद्रो ハドロ 哈德罗|Holgo होल्गो ホルゴ 霍尔戈|Jorgo योर्गो ヨルゴ 约尔戈|Kolbo कोल्बो コルボ 科尔博|Lomar लोमार ロマル 洛马尔|Magno माग्नो マグノ 马格诺|Norbo नोर्बो ノルボ 诺尔博|Osko ओस्को オスコ 奥斯科
Ragor रागोर ラゴル 拉戈尔|Sturo स्तूरो ストゥロ 斯图罗|Tolgo तोल्गो トルゴ 托尔戈|Ulbo उल्बो ウルボ 乌尔博|Varn वार्न ヴァルン 瓦恩|Wolmo वोल्मो ヴォルモ 沃尔莫|Yorg योर्ग ヨルグ 约格|Dagor दागोर ダゴル 达戈尔
Liva लीवा リヴァ 莉娃|Sanni सान्नी サンニ 珊妮|Marei मारेई マレイ 玛蕾|Onda ओन्दा オンダ 昂达|Welina वेलीना ヴェリナ 薇莉娜|Finia फ़ीनिया フィニア 菲妮娅|Alva आल्वा アルヴァ 阿尔娃|Nerea नेरेआ ネレア 内蕾娅|Tuli तूली トゥリ 图莉
Suvi सूवी スヴィ 苏薇|Luma लूमा ルーマ 露玛|Nila नीला ニーラ 妮拉|Ilva इल्वा イルヴァ 伊尔娃|Malia मालिया マーリア 玛莉娅|Osia ओसिया オシア 奥西娅|Peli पैली ペリ 佩莉|Ronia रोनिया ロニア 罗妮娅|Selva सेल्वा セルヴァ 塞尔娃
Tisa तिसा ティサ 蒂莎|Ulia उलिया ウリア 乌莉娅|Vianu वियानू ヴィアヌ 维娅努|Yola योला ヨラ 约拉|Zelia ज़ेलिया ゼリア 泽莉娅|Dela देला デラ 黛拉|Halia हालीया ハリア 哈莉娅|Inea इनेआ イネア 伊内娅
Lauro लाउरो ラウロ 劳罗|Nilo नीलो ニロ 尼洛|Joki योकी ヨキ 约基|Pelio पैलियो ペーリオ 佩利奥|Arvo आर्वो アールヴォ 阿沃|Olli ओल्ली オッリ 奥利|Kalo कालो カーロ 卡洛|Sielo सिएलो シエロ 谢洛|Tarmo तार्मो タルモ 塔尔莫
Veli वेली ヴェリ 韦利|Aro आरो アロ 阿罗|Bilo बीलो ビロ 比洛|Delo देलो デロ 德洛|Elio एलियो エリオ 埃利奥|Filo फ़ीलो フィロ 菲洛|Ivo ईवो イヴォ 伊沃|Jaro जारो ヤーロ 亚罗|Luvo लूवो ルヴォ 卢沃
Milo मीलो ミロ 米洛|Novi नोवी ノヴィ 诺维|Omeo ओमेओ オメオ 奥梅奥|Runo रूनो ルノ 鲁诺|Sulo सूलो スーロ 苏洛|Toivo तोइवो トイヴォ 托伊沃|Usko ऊस्को ウスコ 乌斯科|Vilo वीलो ヴィロ 维洛|Wilmo विल्मो ヴィルモ 维尔莫`;
const N=new Map(LISTE.trim().split(/[|\n]/).map(z=>z.split(' ')).map(([name,...L])=>[name,L]));
// Russisch: Laut fuer Laut. Was dabei ein anderes Wort ergaebe (Dela: «дела», Dolgo: «долго»), steht als Ausnahme hier
const ANDERS={Wena:'Венна',Winu:'Винну',Lovi:'Ловви',Sena:'Сенна',Tesna:'Тэсна',Salja:'Салья',Cesa:'Чеса',Kalu:'Каллу',Kalo:'Калло',Dela:'Делла',Delo:'Делло',Vela:'Велла',Veli:'Велли',Sela:'Селла',Solu:'Соллу',Peli:'Пелли',Milo:'Милло',Bilo:'Билло',Dolgo:'Дольгор',Vorik:'Воррик',Zadro:'Задрон',Barka:'Баркан',Fena:'Фенна',Wila:'Вилла',Marka:'Маркка',Sura:'Сурра',Nyra:'Найра',Brannic:'Бранник',Tilde:'Тильда'};
const LAUT={a:'а',b:'б',c:'к',d:'д',e:'е',f:'ф',g:'г',h:'х',i:'и',j:'й',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',r:'р',s:'с',t:'т',u:'у',v:'в',w:'в',y:'й',z:'з'};
const kyr=n=>{if(ANDERS[n])return ANDERS[n];const s=n.toLowerCase().replace(/^e/,'э').replace(/([aou])e/g,'$1э').replace(/[jy]a/g,'я').replace(/[jy]u/g,'ю').replace(/[jy]e/g,'е').replace(/ia$/,'ия').replace(/ea$/,'ея').replace(/([aeou])i(?![aeou])/g,'$1й').replace(/l(?=[bcdfghkmnprstvwz])/g,'ль').replace(/[a-z]/g,c=>LAUT[c]);return s[0].toUpperCase()+s.slice(1)};
export const nameIn=name=>{const L=N.get(name);return!L?name:sprache()==='ru'?kyr(name):L[SPALTE[sprache()]]??name};
