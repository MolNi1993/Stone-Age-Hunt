// Clan server for "Hunt of the Clans": serves the game folder and passes messages between players. No game rules, no storage, no account.
// Same behaviour as server.mjs, for Windows without any installation: start-game.ps1 compiles this file when it starts.
using System;using System.Collections.Generic;using System.IO;using System.Net;using System.Net.NetworkInformation;using System.Net.Sockets;using System.Security.Cryptography;using System.Text;using System.Threading;using System.Web.Script.Serialization;

public static class ClanServer{
 const int PLACES=8,HOST=4<<20,GUEST=64<<10,RATE=240,QUEUE=256<<10,HARD=16<<20,TRIES=8,LOCK=60000,HELLO=8000,PING=10000;
 const string ABC="BCDFGHJKLMNPQRSTVWXZ23456789";
 static readonly Dictionary<string,string> Types=new Dictionary<string,string>{{".html","text/html; charset=utf-8"},{".js","text/javascript; charset=utf-8"},{".mjs","text/javascript; charset=utf-8"},{".css","text/css; charset=utf-8"},{".json","application/json"},{".webp","image/webp"},{".avif","image/avif"},{".png","image/png"},{".jpg","image/jpeg"},{".svg","image/svg+xml"},{".mp3","audio/mpeg"},{".ogg","audio/ogg"},{".woff2","font/woff2"},{".txt","text/plain; charset=utf-8"},{".md","text/plain; charset=utf-8"}};
 static string root;static bool open;static TcpListener listener;static Client host;static readonly object Gate=new object();
 static readonly SortedDictionary<int,Client> Room=new SortedDictionary<int,Client>();static readonly Dictionary<string,int[]> Wrong=new Dictionary<string,int[]>();
 public static string Word;public static int Port;public static string[] Addresses=new string[0];

 class Client{public Socket S;public Stream St;public string From;public bool Own;public int Id;public string Name="",Version="";public bool Closing;
  public byte[] Rest=new byte[0];public int Window=Environment.TickCount,Count,Alive=Environment.TickCount;
  readonly Queue<byte[]> q=new Queue<byte[]>();int size;bool end;
  public int Waiting{get{lock(q)return size;}}
  public void Send(byte[] b){lock(q){if(end)return;if(size>HARD){end=true;Kill();Monitor.Pulse(q);return;}q.Enqueue(b);size+=b.Length;Monitor.Pulse(q);}}
  public void Finish(){lock(q){end=true;Monitor.Pulse(q);}}
  public void Kill(){try{S.Close();}catch{}}
  public void Writer(){try{for(;;){byte[] b;lock(q){while(q.Count==0&&!end)Monitor.Wait(q);if(q.Count==0)break;b=q.Dequeue();}St.Write(b,0,b.Length);lock(q)size-=b.Length;}S.Shutdown(SocketShutdown.Send);}catch{Kill();}}}

 static void Run(ThreadStart f){var t=new Thread(f);t.IsBackground=true;t.Start();}
 static bool Near(string a){return a=="127.0.0.1"||a=="::1"||a=="::ffff:127.0.0.1";}
 static bool Same(string a,string b){using(var h=SHA256.Create()){byte[] x=h.ComputeHash(Encoding.UTF8.GetBytes(a)),y=h.ComputeHash(Encoding.UTF8.GetBytes(b));int d=0;for(int i=0;i<x.Length;i++)d|=x[i]^y[i];return d==0;}}

 // hereOnly: for tests, behaves like an open room but listens on this computer only
 public static void Start(string folder,int port,bool isOpen,bool hereOnly){
  root=Path.GetFullPath(folder).TrimEnd('\\')+"\\";open=isOpen;var r=new byte[6];using(var g=new RNGCryptoServiceProvider())g.GetBytes(r);var w=new StringBuilder();foreach(var b in r)w.Append(ABC[b%ABC.Length]);Word=w.ToString();
  for(int p=port;;p++){try{listener=Listen(p,isOpen&&!hereOnly);Port=p;break;}catch(SocketException){if(p>=port+20)throw;}}
  if(isOpen&&!hereOnly){var l=new List<string>();foreach(var n in NetworkInterface.GetAllNetworkInterfaces())if(n.OperationalStatus==OperationalStatus.Up&&n.NetworkInterfaceType!=NetworkInterfaceType.Loopback)foreach(var a in n.GetIPProperties().UnicastAddresses)if(a.Address.AddressFamily==AddressFamily.InterNetwork)l.Add(a.Address.ToString());Addresses=l.ToArray();}
  Run(delegate{for(;;){Socket s;try{s=listener.AcceptSocket();}catch{return;}Run(delegate{Serve(s);});}});Run(Beat);}
 static TcpListener Listen(int p,bool all){
  if(!all){var l=new TcpListener(IPAddress.Loopback,p);l.ExclusiveAddressUse=true;l.Start(64);return l;}
  try{var l=new TcpListener(IPAddress.IPv6Any,p);l.Server.DualMode=true;l.Start(64);return l;}
  catch(SocketException e){if(e.SocketErrorCode==SocketError.AddressAlreadyInUse||e.SocketErrorCode==SocketError.AccessDenied)throw;var l=new TcpListener(IPAddress.Any,p);l.Start(64);return l;}}

 // ---------- files ----------
 static void Serve(Socket s){
  try{s.NoDelay=true;s.ReceiveTimeout=30000;s.SendTimeout=30000;var st=new NetworkStream(s,true);string from=((IPEndPoint)s.RemoteEndPoint).Address.ToString();var puf=new byte[16384];int n=0;
   for(;;){int e;while((e=End(puf,n))<0){if(n==puf.Length){Answer(st,"431 Request Header Fields Too Large",null,null,false,true);return;}int k=st.Read(puf,n,puf.Length-n);if(k<=0)return;n+=k;}
    var lines=Encoding.ASCII.GetString(puf,0,e).Split(new[]{"\r\n"},StringSplitOptions.None);var H=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);for(int i=1;i<lines.Length;i++){int c=lines[i].IndexOf(':');if(c>0)H[lines[i].Substring(0,c)]=lines[i].Substring(c+1).Trim();}
    n-=e+4;Buffer.BlockCopy(puf,e+4,puf,0,n);var a=lines[0].Split(' ');if(a.Length<3){Answer(st,"400 Bad Request",null,null,false,true);return;}
    string path=a[1].Split('?')[0],key;
    if(H.TryGetValue("Sec-WebSocket-Key",out key)){if(path!="/clan"){Answer(st,"404 Not Found",null,null,false,true);return;}var rest=new byte[n];Buffer.BlockCopy(puf,0,rest,0,n);Socketed(s,st,from,H,key,rest);return;}
    bool close=H.ContainsKey("Connection")&&H["Connection"].ToLower().Contains("close")||a[0]!="GET"&&a[0]!="HEAD";One(st,from,a[0],path,H,close);if(close){s.Shutdown(SocketShutdown.Send);return;}}
  }catch{}finally{try{s.Close();}catch{}}}
 static int End(byte[] b,int n){for(int i=0;i+3<n;i++)if(b[i]==13&&b[i+1]==10&&b[i+2]==13&&b[i+3]==10)return i;return -1;}
 static void Answer(Stream st,string code,string head,byte[] body,bool only,bool close){var h=Encoding.ASCII.GetBytes("HTTP/1.1 "+code+"\r\n"+(head??"")+(code.StartsWith("304")?"":"Content-Length: "+(body==null?0:body.Length)+"\r\n")+(close?"Connection: close\r\n":"")+"\r\n");st.Write(h,0,h.Length);if(body!=null&&!only)st.Write(body,0,body.Length);}
 static void One(Stream st,string from,string how,string raw,Dictionary<string,string> H,bool close){
  string p;try{p=Uri.UnescapeDataString(raw);}catch{p="\0";}
  if(p.IndexOf('\0')>=0||p.IndexOf(':')>=0){Answer(st,"400 Bad Request",null,null,false,close);return;}
  // The room word is only told to a page opened on this very computer
  if(p=="/clan/room"){string hn=H.ContainsKey("Host")?H["Host"]:"";hn=hn.StartsWith("[")?hn.Substring(0,hn.IndexOf(']')+1):hn.Split(':')[0];bool ok=Near(from)&&(hn=="localhost"||hn=="127.0.0.1"||hn=="[::1]");
   var o=new Dictionary<string,object>();if(ok){o["room"]=Word;o["open"]=open;o["port"]=Port;o["at"]=Addresses;}Answer(st,ok?"200 OK":"403 Forbidden","Content-Type: application/json\r\nCache-Control: no-store\r\n",Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(o)),false,close);return;}
  if(how!="GET"&&how!="HEAD"){Answer(st,"405 Method Not Allowed",null,null,false,close);return;}
  if(p.EndsWith("/"))p+="index.html";string d=null;try{d=Path.GetFullPath(Path.Combine(root,p.TrimStart('/').Replace('/','\\')));}catch{}
  if(d==null||!d.StartsWith(root,StringComparison.OrdinalIgnoreCase)||d.Substring(root.Length-1).Contains("\\.")||!File.Exists(d)){Answer(st,"404 Not Found",null,null,false,close);return;}
  string type;if(!Types.TryGetValue(Path.GetExtension(d).ToLowerInvariant(),out type))type="application/octet-stream";
  string since=File.GetLastWriteTimeUtc(d).ToString("R",System.Globalization.CultureInfo.InvariantCulture),had;string head="Content-Type: "+type+"\r\nCache-Control: no-cache\r\nLast-Modified: "+since+"\r\nX-Content-Type-Options: nosniff\r\n";if(d.EndsWith(".html"))head+="Set-Cookie: clan=1; Path=/; SameSite=Strict\r\n";// tells the page that playing together is possible
  if(H.TryGetValue("If-Modified-Since",out had)&&had==since){Answer(st,"304 Not Modified",head,null,false,close);return;}
  using(var f=new FileStream(d,FileMode.Open,FileAccess.Read,FileShare.ReadWrite,65536)){var h=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\n"+head+"Content-Length: "+f.Length+"\r\n"+(close?"Connection: close\r\n":"")+"\r\n");st.Write(h,0,h.Length);if(how!="HEAD")f.CopyTo(st,65536);}}

 // ---------- WebSocket ----------
 static byte[] Frame(int kind,byte[] b){int n=b.Length,k=n<126?2:n<65536?4:10;var r=new byte[k+n];r[0]=(byte)(0x80|kind);if(k==2)r[1]=(byte)n;else if(k==4){r[1]=126;r[2]=(byte)(n>>8);r[3]=(byte)n;}else{r[1]=127;r[6]=(byte)(n>>24);r[7]=(byte)(n>>16);r[8]=(byte)(n>>8);r[9]=(byte)n;}Buffer.BlockCopy(b,0,r,k,n);return r;}
 static void Say(Client c,object o){c.Send(Frame(1,Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(o))));}
 static Dictionary<string,object> Obj(params object[] a){var o=new Dictionary<string,object>();for(int i=0;i<a.Length;i+=2)o[(string)a[i]]=a[i+1];return o;}
 static void Shut(Client c,int code,string why){lock(c){if(c.Closing)return;c.Closing=true;}var w=Encoding.UTF8.GetBytes(why);var b=new byte[2+w.Length];b[0]=(byte)(code>>8);b[1]=(byte)code;Buffer.BlockCopy(w,0,b,2,w.Length);c.Send(Frame(8,b));c.Finish();Timer t=null;t=new Timer(delegate{c.Kill();t.Dispose();},null,500,Timeout.Infinite);}
 static bool Fill(Client c,byte[] to,int n){int i=Math.Min(n,c.Rest.Length);if(i>0){Buffer.BlockCopy(c.Rest,0,to,0,i);var r=new byte[c.Rest.Length-i];Buffer.BlockCopy(c.Rest,i,r,0,r.Length);c.Rest=r;}while(i<n){int k=c.St.Read(to,i,n-i);if(k<=0)return false;i+=k;c.Alive=Environment.TickCount;}return true;}
 static void Socketed(Socket s,Stream st,string from,Dictionary<string,string> H,string key,byte[] rest){
  s.ReceiveTimeout=0;s.SendTimeout=0;string acc;using(var h=SHA1.Create())acc=Convert.ToBase64String(h.ComputeHash(Encoding.ASCII.GetBytes(key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
  var k=Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+acc+"\r\n\r\n");st.Write(k,0,k.Length);
  var c=new Client{S=s,St=st,From=from,Rest=rest};
  // the host page must come from this server on this computer: a foreign website cannot pose as the host
  try{string o,hn;Uri u;c.Own=Near(from)&&H.TryGetValue("Origin",out o)&&H.TryGetValue("Host",out hn)&&Uri.TryCreate(o,UriKind.Absolute,out u)&&string.Equals(u.IsDefaultPort?u.Host:u.Host+":"+u.Port,hn,StringComparison.OrdinalIgnoreCase);}catch{}
  Run(c.Writer);Timer t=new Timer(delegate{if(c.Id==0)Shut(c,4000,"hello");},null,HELLO,Timeout.Infinite);
  try{Read(c);}catch{}finally{t.Dispose();Gone(c);c.Finish();if(!c.Closing)c.Kill();else Thread.Sleep(600);}}
 static void Read(Client c){
  var h=new byte[8];var part=new MemoryStream();int kind=0;
  while(!c.Closing){if(!Fill(c,h,2))return;int op=h[0]&15,n=h[1]&127;bool fin=(h[0]&128)!=0;if((h[1]&128)==0){Shut(c,1002,"mask");return;}
   if(n==126){if(!Fill(c,h,2))return;n=h[0]<<8|h[1];}else if(n==127){if(!Fill(c,h,8))return;if((h[0]|h[1]|h[2]|h[3])!=0||h[4]>127){Shut(c,1009,"size");return;}n=h[4]<<24|h[5]<<16|h[6]<<8|h[7];}
   int max=c==host?HOST:GUEST;if(n>max){Shut(c,1009,"size");return;}var m=new byte[4];if(!Fill(c,m,4))return;var d=new byte[n];if(!Fill(c,d,n))return;for(int i=0;i<n;i++)d[i]^=m[i&3];
   if(op==8){Shut(c,1000,"");return;}if(op==9){c.Send(Frame(10,d));continue;}if(op==10)continue;
   if(op!=0){kind=op;part.SetLength(0);}if(part.Length+n>max){Shut(c,1009,"size");return;}if(!fin||part.Length>0){part.Write(d,0,n);if(!fin)continue;d=part.ToArray();part.SetLength(0);}
   if(c!=host){int j=Environment.TickCount;if(j-c.Window>1000){c.Window=j;c.Count=0;}if(++c.Count>RATE){Shut(c,4008,"rate");return;}}
   if(kind==1)Hello(c,Encoding.UTF8.GetString(d));else Pass(c,d);}}
 static string Str(Dictionary<string,object> o,string k){object v;return o.TryGetValue(k,out v)&&v!=null?Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture):"";}
 // Text frames talk to the server itself, only once: hello
 static void Hello(Client c,string text){
  if(c.Id!=0)return;Dictionary<string,object> o;try{o=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(text);}catch{o=null;}if(o==null){Shut(c,4000,"hello");return;}
  lock(Gate){int now=Environment.TickCount;int[] v;Wrong.TryGetValue(c.From,out v);if(v!=null&&now-v[1]>=LOCK)v=null;if(v!=null&&v[0]>=TRIES){Shut(c,4003,"wait");return;}
   if(!Same(Str(o,"room").ToUpperInvariant(),Word)){if(v==null)v=new int[2];v[0]++;v[1]=now;Wrong[c.From]=v;Shut(c,4003,"word");return;}
   var nb=new StringBuilder();foreach(char x in Str(o,"name"))if(x>=32&&"<>&\"'`".IndexOf(x)<0)nb.Append(x);string name=nb.ToString().Trim();if(name.Length>20)name=name.Substring(0,20);if(name=="")name="?";
   string hs=Str(o,"host");bool asHost=hs!=""&&hs!="0"&&hs!="False";string version=Str(o,"version");
   if(asHost){if(!c.Own){Shut(c,4003,"host");return;}if(host!=null){Shut(c,4009,"taken");return;}}else if(host==null){Shut(c,4004,"empty");return;}
   if(Room.Count>=PLACES){Shut(c,4005,"full");return;}if(!asHost&&version!=host.Version){Shut(c,4006,host.Version.Length>20?host.Version.Substring(0,20):host.Version);return;}
   int id=asHost?1:2;while(Room.ContainsKey(id))id++;c.Name=name;c.Version=version;c.Id=id;Room[id]=c;if(asHost)host=c;
   var who=new List<object>();foreach(var x in Room.Values)who.Add(Obj("id",x.Id,"name",x.Name));Say(c,Obj("t","you","id",id,"who",who));foreach(var x in Room.Values)if(x!=c)Say(x,Obj("t","join","id",id,"name",name));}}
 // Binary frames: [to, flags, ...]. to 0 = everybody; the server puts the sender there instead. flags 1: may be dropped when the line is slow. Guests only reach the host
 static void Pass(Client c,byte[] b){
  if(c.Id==0||b.Length<2)return;int to=b[0];bool light=(b[1]&1)!=0;b[0]=(byte)c.Id;var f=Frame(2,b);
  lock(Gate){if(c!=host){if(host!=null)Give(host,f,light);}else if(to!=0){Client z;if(Room.TryGetValue(to,out z)&&z!=c)Give(z,f,light);}else foreach(var z in Room.Values)if(z!=c)Give(z,f,light);}}
 static void Give(Client z,byte[] f,bool light){if(!(light&&z.Waiting>QUEUE))z.Send(f);}
 static void Gone(Client c){lock(Gate){Client x;if(c.Id==0||!Room.TryGetValue(c.Id,out x)||x!=c)return;Room.Remove(c.Id);if(c==host){host=null;foreach(var z in new List<Client>(Room.Values))Shut(z,4004,"gone");}else foreach(var z in Room.Values)Say(z,Obj("t","leave","id",c.Id));}}
 static void Beat(){for(;;){Thread.Sleep(PING);int now=Environment.TickCount;lock(Gate){foreach(var c in Room.Values)if(now-c.Alive>PING*3)c.Kill();else c.Send(Frame(9,new byte[0]));var old=new List<string>();foreach(var w in Wrong)if(now-w.Value[1]>LOCK)old.Add(w.Key);foreach(var k in old)Wrong.Remove(k);}}}
}
