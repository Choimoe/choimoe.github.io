+++
date = '2020-11-02T19:53:00+08:00'
draft = true
title = '算法竞赛题解合集'
toc = true
readTime = true
tags = ['旧文', '算法竞赛']
summary = '乱七八糟的题解，已经不知道是什么年代的产物，为了不占用数量就放在一起好了（'
showTags = true
+++

## POJ2342 Anniversary party 树最大独立集

dp: `dp[u][0]+=std::max(dp[v][0],dp[v][1]),dp[u][1]+=dp[v][0];`

```c++
void df(int u,int fr){
	for(int i=h[u];i;i=e[i].n){
		int v=e[i].v;
		if(v==fr)continue;
		df(v,u);
		dp[u][0]+=std::max(dp[v][0],dp[v][1]),dp[u][1]+=dp[v][0];
	}
	dp[u][1]+=x[u];
}
```

## #3331. [BeiJing2013]压力

给你一张 $n$ 点 $m$ 条边的无向图，有 $q$ 组询问形如 $(u,v)$，表示要从 $u$ 走到 $v$
现在问你对于每个点，有多少组询问必经过这个点

圆方树+树上差分

```c++
#include<bits/stdc++.h>

#define int long long
#define jk(i,j,k) for (int i=(j);i<=(k);i++)

int rd(){int data=0,w=1;char ch=0;while(ch!='-'&&(ch>'9'||ch<'0'))ch=getchar();(ch=='-')&&(w=-1,ch=getchar());while(ch>='0'&&ch<='9'){data=data*10+ch-'0';ch=getchar();}return data*w;}
void P(int v){if(v<0){putchar('-');v=-v;}if(v>9)P(v/10);putchar(v%10+'0');}

#define N 1000010

struct Ed{
	int v,n;Ed(int a=0,int b=0):v(a),n(b){}
}e[N],E[N];

int n,m,q,u,v,h[N],H[N],dfn[N],low[N],c,C,dt,st[N],tp,sct,fa[N],dep[N],top[N],sz[N],son[N],x[N];

void ad(int u,int v){e[++c]=Ed(v,h[u]);h[u]=c;}
void Ad(int u,int v){E[++C]=Ed(v,H[u]);H[u]=C;}

void tar(int u){
	dfn[u]=low[u]=++dt;st[++tp]=u;
	for(int i=h[u];i;i=e[i].n){
		int v=e[i].v;
		if(!dfn[v]){
			tar(v);
			low[u]=std::min(low[u],low[v]);
			if(low[v]>=dfn[u]){
				sct++;int x;
				do x=st[tp--],Ad(x,sct),Ad(sct,x);
				while(x!=v);
				Ad(u,sct);Ad(sct,u);
			}
		}else low[u]=std::min(low[u],dfn[v]);
	}
}

void df(int u,int f){
	dep[u]=dep[f]+1;fa[u]=f;sz[u]=1;
	for(int i=H[u];i;i=E[i].n){
		int v=E[i].v;
		if(v==f)continue;
		df(v,u);
		sz[u]+=sz[v];
		if(sz[v]>sz[son[u]])son[u]=v;
	}
}

void dfs(int u,int T){
	top[u]=T;
	if(son[u])dfs(son[u],T);
	for(int i=H[u];i;i=E[i].n)
		if(E[i].v^fa[u]&&E[i].v^son[u])dfs(E[i].v,E[i].v);
}

void _df(int u,int f){
	for(int i=H[u];i;i=E[i].n){
		int v=E[i].v;
		if(v==f)continue;
		_df(v,u);
		x[u]+=x[v];
	}
}

int lca(int u,int v){
	while(top[u]^top[v]){
		if(dep[top[u]]<dep[top[v]])std::swap(u,v);
		u=fa[top[u]];
	}
	return dep[u]<dep[v]?u:v;
}

signed main(){
	sct=n=rd();m=rd();q=rd();
	jk(i,1,m){
		u=rd();v=rd();
		ad(u,v);ad(v,u);
	}
	jk(i,1,n)if(!dfn[i])tar(i);
	df(1,0);
	dfs(1,1);
	jk(i,1,q){
		x[u=rd()]++;x[v=rd()]++;
		u=lca(u,v);
		x[u]--;x[fa[u]]--;
	}
	_df(1,0);
	jk(i,1,n)P(x[i]),putchar('\n');
}
```


## #2563. 阿狸和桃子的游戏 - 贪心

有一张 n 个点 m 条边的图，点有点权，边有边权。
先手后手轮流染黑白两色，最后的得分是自己染的点权和+两端均为自己的颜色的边权和。
双方都希望自己的得分-对手的得分最大，求结果。

随便手玩一下，发现先手第一个点肯定选周围边权和最大的点（因为即使被卡了一条边 还有剩下的边可以选）

其实是经典套路，就是把每个点边权加到两边的点权上
也就是对于权为 $w$ 边 $(u,v)$，将 $w$ 分配到 $u$，$v$ 两个点，即两点点权加 $\frac w2$
然后贪心选取点

```c++
#define N 10000

int x[N],n,u,v,w,m,p,F,S;

signed main(){
	p=n=rd();m=rd();
	jk(i,1,n)x[i]=rd()*2;
	jk(i,1,m){
		u=rd();v=rd();w=rd();
		x[u]+=w;x[v]+=w;
	}
	std::sort(x+1,x+n+1);
	while(p){F+=x[p--];S+=x[p--];}
	P((F-S)/2);
}
```

## 「BZOJ4326」运输计划 - 二分做法

一棵 $n$ 个点的树，给你 $m$ 条路径。
你需要选出一条边把边权改成 $0$，让这些路径长度的最大值最小。

二分。
首先对于长度小于当前值的路径是不需要处理的
然后每次找需要处理的 *都会经过的边* 的最大值
判断最长链去掉其最长边是否比当前二分的值大

```c++
bool check(int x){
	memset(del,0,sizeof del);
	int r=-1,c=0;
	jk(i,1,g){
		if(len[i]<=x)continue; // 找长度大于当前二分值的路径
		del[q[i].u]++;del[q[i].v]++;c++;
		del[lca(q[i].u,q[i].v)]-=2; // 树上差分 判断经过次数
	}
	flu(1,0); // 树上差分
	jk(i,2,n)if(del[i]>=c)r=std::max(r,H[i]-H[fa[i]]); // 找最长边
	return ma-r<=x; // 最长链 - 最长边 <= 当前二分的值才可以
}
```

代码：

```c++
#include<bits/stdc++.h>

#define int long long
#define jk(i,j,k) for (int i=(j);i<=(k);i++)

int rd(){int data=0,w=1;char ch=0;while(ch!='-'&&(ch>'9'||ch<'0'))ch=getchar();(ch=='-')&&(w=-1,ch=getchar());while(ch>='0'&&ch<='9'){data=data*10+ch-'0';ch=getchar();}return data*w;}
void P(int v){if(v<0){putchar('-');v=-v;}if(v>9)P(v/10);putchar(v%10+'0');}

#define N 300010

struct E{int v,n,w;}e[N<<1];
struct Q{int u,v;}q[N];

int n,m,c,h[N],g,u,v,w,dep[N],top[N],fa[N],sz[N],son[N],del[N],len[N],H[N],ma;

void ad(int u,int v,int w){e[++c]=(E){v,h[u],w};h[u]=c;}

void df(int u,int f){
	fa[u]=f;dep[u]=dep[f]+1;sz[u]=1;
	for(int i=h[u];i;i=e[i].n){
		int v=e[i].v;
		if(v==f)continue;
		H[v]=H[u]+e[i].w;
		df(v,u);
		sz[u]+=sz[v];
		if(sz[v]>sz[son[u]])son[u]=v;
	}
}

void dfs(int u,int t){
	top[u]=t;
	if(son[u])dfs(son[u],t);
	for(int i=h[u];i;i=e[i].n){
		int v=e[i].v;
		if(v^fa[u]&&v^son[u])dfs(v,v);
	}
}

int lca(int u,int v){
	while(top[u]^top[v]){
		if(dep[top[u]]<dep[top[v]])std::swap(u,v);
		u=fa[top[u]];
	}
	return dep[u]<dep[v]?u:v;
}

void flu(int u,int f){
	for(int i=h[u];i;i=e[i].n){
		int v=e[i].v;
		if(v==f)continue;
		flu(v,u);
		del[u]+=del[v];
	}
}

bool check(int x){
	memset(del,0,sizeof del);
	int r=-1,c=0;
	jk(i,1,g){
		if(len[i]<=x)continue;
		del[q[i].u]++;del[q[i].v]++;c++;
		del[lca(q[i].u,q[i].v)]-=2;
	}
	flu(1,0);
	jk(i,2,n)if(del[i]>=c)r=std::max(r,H[i]-H[fa[i]]);
	return ma-r<=x;
}

signed main(){
	n=rd();g=rd();
	jk(i,2,n){u=rd();v=rd();w=rd();ad(u,v,w);ad(v,u,w);}
	df(1,1);dfs(1,1);
	jk(i,1,g){
		u=q[i].u=rd();v=q[i].v=rd();
		ma=std::max(ma,len[i]=H[u]+H[v]-2*H[lca(u,v)]);
	}
	int l=0,r=1000*N;
	while(l<r){
		int mid=(l+r)>>1;
		if(check(mid))r=mid;
		else l=mid+1;
	}
	P(l);
}
```

## ICPC2018 青岛站 F - 构造

有 $n$ 个人，要进行 $k$ 轮决斗。
每一轮比赛你需要将这 $n$ 个人两两配对，代表这两个人之间要进行一场决斗。
对于任意两个人，在所有 k 轮比赛中最多只能决斗一次。
若存在四个人 $a$, $b$, $c$, $d$，且 $a$ 和 $b$ 在第 $i$ 轮决斗，$c$ 和 $d$ 在第 $i$ 轮决斗，$a$ 和 $c$ 在第 j 轮决斗，那么 $b$ 和 $d$ 必须也在第 j 轮决斗。
构造一组方案，无解输出 `Impossible`。
$1 ≤ n, k ≤ 1000$，多测，$∑n,∑k ≤ 5000$

听完才会。。感觉好nb

首先注意到 $n$ 为奇数的时候只能进行 $0$ 轮（没法匹配）

然后能进行的轮数只与 $n$ 因子中的 $2$ 个数就好了
比如 $n=2^p*q,q=2*k+1$ 其中 $p,k\in \mathbb N^+$ 可以拆成 $q$ 个大小为 $2^p$ 的组，宏观来说，如果 $2^p$ 内都分配完无法再分配的时候，外面是奇数个组故停止

所以只需要分析 $2^k$ 就好了
手玩一下 $n=2,4,8$，发现对应最大的 $k$ 为 $1,3,7$
所以猜个当 $n=2^p$ 时，$k$ 最大为 $2^p-1$

证明可以考虑把一个划分的邻接矩阵画出来，发现只有上三角矩阵的左边部分（右下-左上对角线的左边部分）是有用的（剩下对称）
然后使用组合技巧就可以轻松求出

判断就是数二进制末尾0的个数就好了
构造的话需要一点二进制技巧

## P1896 [SCOI2005]互不侵犯

在N×N的棋盘里面放K个国王，使他们互不攻击，共有多少种摆放方案。国王能攻击到它上下左右，以及左上左下右上右下八个方向上附近的各一个格子，共8个格子。

简单状压，令 $f(i,j,\text S)$ 表示前 $i$ 行选了 $j$ 个，上一行的状态为 $\text S$（这位选了就是 $1$ 否则就是 $0$），同时预处理 $g(\text S)$ 表示二进制中 $1$ 的个数（可以使用 `__builtin_popcount`），就不难得到

$$f(i,j,\text S)=\sum\limits_{\text T\in \text S}[\text {T is legal}]f(i-1,j-g(\text T),\text T)$$

注意到 $[\text {T is legal}]$ 可以预处理，于是就可以进一步优化了

这里本文中是通过预处理出每一行合法的状态

```c++
struct St{int s,p;}G[1<<N];
int n,k,f[N+1][K+1][1<<N|1],c,R;

void ini(){
	G[++c]=(St){0,0};
	for(int S=A;S;S=(S-1)&A){
		if((S<<1)&S)continue;
		G[++c]=(St){S,__builtin_popcountll(S)};
	}
	jk(i,1,c)if(G[i].p<=k)f[1][G[i].p][i]=1;
}

signed main(){
	n=rd();k=rd();
	ini();
	jk(i,2,n)jk(p,1,c)jk(w,1,c){
		if(G[p].s&G[w].s||G[p].s&(G[w].s<<1)||(G[p].s<<1)&G[w].s)continue;
		jk(s,1,k)if(G[p].p+s<=k)f[i][G[p].p+s][p]+=f[i-1][s][w];
	}
	jk(i,1,n)jk(j,1,c)R+=f[i][k][j];
	P(R);
}
```

## CF1421D simplex板子

给定六个向量：$\vec a(1,1),\vec b(1,0),\vec c(0,-1),\vec d(-1,-1),\vec e(-1,0),\vec f(0,1)$
使其组合成向量 $(x,y)=k_1\vec a+k_2\vec b+k_3\vec c+k_4\vec d+k_5\vec e+k_6\vec f$

给定 $C_1,C_2,C_3,C_4,C_5,C_6$，最小化 $\sum_{i=1}^6 C_ik_i$

看起来就像是一个线性规划的题，稍微把 $(x,y)=k_1\vec a+k_2\vec b+k_3\vec c+k_4\vec d+k_5\vec e+k_6\vec f$ 写出来，变成了两组限制：

$$\begin{align}k_1+k_2-k_4-k_5=x\\k_1+k_6-k_3-k_4=y\end{align}$$

然后直接线性规划就好了，板子参考自UOJ

UOJ上板子是 $\geq$ 的，于是可以把 $X=A$ 型限制转化为 $X\geq A$ 且 $-X\geq -A$，不难得到系数矩阵：

```c++
1,1,0,-1,-1,0
-1,-1,0,1,1,0
1,0,-1,-1,0,1
-1,0,1,1,0,-1
```

代码略

## CF1168B 构造+暴力

题意：给定一个长度为 $n$ 的 $01$ 串 $s$，询问有多少个区间 $[l,r]$ 满足：$\exists x,y\in[l,r]$，$s_x,s_y,s_{x+y\over 2}$ 的值相同。

题解：直接暴力，利用下面这个结论可以说明复杂度是正确的。

结论：不存在长度超过 $9$ 的不合法区间。

证明：

这里只证明对于一个无限长的串，保证存在相同值的两点及其中点。

考虑反证。取两个颜色相同的点 $A,B$，不失一般性地令 $A$、$B$ 对应的值为 $1$。对于其中点 $C$，若不存在，则 $C$ 的值为 $0$。

再考虑两点 $C,D$，满足 $|CA|=|AB|=|BD|$，现在考虑 $C$ 的值：

1. 当 $C=1$ 时，由于 $A=1,B=1$，于是存在，矛盾。
2. 当 $C=0$ 时，不难发现 $D=0$，与 $CD$ 中点组成了相同值的三点，矛盾。

综上，必定存在两点及其中点值相同。

代码很普通，就不放了


## CF1391C 构造+找规律

题目大意：

给定一个长度为n的排列，求有多少种排列使得经过下列操作后图中存在环。操作的内容是一个排列中第i个位置向两边第一个比它大的位置连边。

题解：

观察性质，首先发现对于一个单调递增的序列和单调递减的序列一定不存在环（因为第i个点只连向下一个点）。

但是这样根据样例会发现会少算很多情况。手玩n=3的情况会发现1 3 2或者是2 3 1也是满足的，也就是对于单峰的序列都可以这样做。

这样的答案如何统计呢，不难发现，可以枚举最高点n所在的位置，剩下的数要考虑放在左边还是放在右边。稍微推了几个情况会发现，只要确定了剩下的数字的放置情况，就可以确定最高点的位置，注意到每个点有放在左边和放在右边两种情况，于是不存在环的情况共有2的n-1次方个。

答案就是n!-2^(n-1)。

## CF706D trie树+贪心

题意：维护一个可重集，支持插入删除，以及给定x查询最大异或值

题解：垃圾trie题，不知道为什么写的很像线段树。。

```c++
#define N 200005
#define L 30

struct No{int c[2],s,v;}t[N<<5];

int n,rt,c,g;

void upd(int o){t[o].s=t[t[o].c[0]].s+t[t[o].c[1]].s;}
void ins(int&o,int x,int d,int b=L-1){
	if(!o)o=++c;
	if(b==-1){t[o].s+=d;t[o].v+=d;return;}
	ins(t[o].c[(x>>b)&1],x,d,b-1);upd(o);
}
int que(int&o,int x,int d=0,int R=0,int b=L-1){
	if(b==-1)return R;
	if(t[t[o].c[!((x>>b)&1)]].s)return std::max(R,que(t[o].c[!((x>>b)&1)],x,1,R+(1<<b),b-1));
	else return std::max(R,que(t[o].c[(x>>b)&1],x,0,R,b-1));
}

signed main(){
	n=rd();
	ins(rt,0,1);
	jk(i,1,n){
		g=getchar();
		if(g=='?')P(que(rt,rd())),putchar('\n');
		else ins(rt,rd(),g=='+'?1:-1);
	}
}
```

## CF61E 离散化+树状数组

题意：给定序列 $\{a_i\},i=1...n$，求三元组 $(i,j,k)$ 满足 $i<j<k$ 且 $a_i>a_j>a_k$ 的个数，保证 $\forall i, j\in[1,n]$ 且 $i\neq j$，有 $a_i\neq a_j$。

题解：枚举中间点，相当于询问两边有多少点比它高/低，直接离散化然后建两个树状数组维护权值就好了。

```c++
#define N 1000010
#define lo(x) x&(-x)

int n,a[N],b[N],r;

struct BIT{
	int t[N];
	void ad(int x,int d){for(;x<=n;x+=lo(x))t[x]+=d;}
	int qu(int x){int r=0;for(;x>=1;x-=lo(x))r+=t[x];return r;}
}L,R;

signed main(){
	n=rd();jk(i,1,n)a[i]=b[i]=rd();
	std::sort(b+1,b+n+1);
	jk(i,1,n)a[i]=std::lower_bound(b+1,b+n+1,a[i])-b;
	jk(i,1,n)R.ad(a[i],1);
	jk(i,1,n){R.ad(a[i],-1);r+=R.qu(a[i])*(i-1-L.qu(a[i]));L.ad(a[i],1);}
	P(r);
}
```

## CF1354D 树状数组上二分

题意：给定一个不降序列 $\{a_i\}$，需要支持插入一个数，删除第k大的数。卡空间，每个测试点28MB。

题解：直接树状数组上二分。

二分的代码，需要观察到和的一些性质

```c++
int kt(int x){
	int R=0,c=0;
	kj(i,20,0)if(R+(1<<i)<n&&c+t[R+(1<<i)]<x)R+=1<<i,c+=t[R];
	return R+1;
}
```

完整代码：

```c++
#define N 1000005
#define lo(x) x&-x

int n,t[N+5],q,p,z;
void ad(int x,int d){for(;x<=n;x+=lo(x))t[x]+=d;}
int qu(int x){int r=0;for(;x;x-=lo(x))r+=t[x];return r;}
int kt(int x){int R=0,c=0;kj(i,20,0)if(R+(1<<i)<n&&c+t[R+(1<<i)]<x)R+=1<<i,c+=t[R];return R+1;}

signed main(){
	z=n=rd();q=rd();jk(i,1,n)ad(rd(),1);
	while(q--){p=rd();ad(p>0?p:kt(-p),(p>0)-(p<0));z+=(p>0)-(p<0);}
	P(z?kt(z):0);
}
```

## LOJ6619 鸭棋 小模拟

题目有点长，这里直接扔个链接：[#6619. 「THUPC 2019」鸭棋 / duckchess](https://loj.ac/problem/6619)

鸭的移动可以这样处理：

```c++
bool ck6(ps u,ps v){
	if(!((abs(v.x-u.x)==2&&abs(v.y-u.y)==3)||(abs(v.x-u.x)==3&&abs(v.y-u.y)==2)))return 0;
	int f1=(u.x-v.x)/abs(u.x-v.x),f2=(u.y-v.y)/abs(u.y-v.y);
	jk(i,1,2){v.x+=f1,v.y+=f2;if(wh(v).id)return 0;}
	return 1;
}
```

这样就比较好些
其他似乎也没啥需要注意的了。。就是不要手滑 认真写代码就能

代码：

```c++
#include<bits/stdc++.h>

#define int long long
#define jk(i,j,k) for(int i=(j);i<=(k);i++)
#define kj(i,j,k) for(int i=(j);i>=(k);i--)

int rd(){int da=0;char ch=0,w=1;while(ch!='-'&&(ch>'9'||ch<'0'))ch=getchar();(ch=='-')&&(w=-1,ch=getchar());while(ch>='0'&&ch<='9'){da=da*10+ch-'0';ch=getchar();}return da*w;}
void P(int v){if(v<0){putchar('-');v=-v;}if(v>9)P(v/10);putchar(v%10+'0');}

const int dx[9]={0,2,1,-1,-2,-2,-1,1,2},dy[9]={0,1,2,2,1,-1,-2,-2,-1};
const int qx[9]={0,1,0,0,-1,-1,0,0,1},qy[9]={0,0,1,1,0,0,-1,-1,0};

struct ps{int x,y;};
struct No{int id,be;}MAP[15][15],lsk;
No wh(ps x){return MAP[x.x][x.y];}
bool ofr(ps p){return p.x>8||p.x<0||p.y>9||p.y<0;}

std::string st[10],cn;

void mini(){
	st[1]="captain";st[2]="guard";st[3]="elephant";st[4]="horse";st[5]="car";st[6]="duck";st[7]="soldier";
	// st[0]="　";st[1]="王";st[2]="士";st[3]="象";st[4]="马";st[5]="车";st[6]="鸭";st[7]="兵";
	jk(i,0,4)MAP[i*2][6]=(No){7,1};
	jk(i,0,4)MAP[i*2][3]=(No){7,2};
	MAP[0][0]=(No){5,2};MAP[1][0]=(No){4,2};MAP[2][0]=(No){3,2};MAP[3][0]=(No){2,2};MAP[4][0]=(No){1,2};MAP[5][0]=(No){2,2};MAP[6][0]=(No){3,2};MAP[7][0]=(No){4,2};MAP[8][0]=(No){5,2};
	MAP[0][2]=(No){6,2};MAP[8][2]=(No){6,2};
	MAP[0][9]=(No){5,1};MAP[1][9]=(No){4,1};MAP[2][9]=(No){3,1};MAP[3][9]=(No){2,1};MAP[4][9]=(No){1,1};MAP[5][9]=(No){2,1};MAP[6][9]=(No){3,1};MAP[7][9]=(No){4,1};MAP[8][9]=(No){5,1};
	MAP[0][7]=(No){6,1};MAP[8][7]=(No){6,1};
}

#define KILL 	if(!r)return 0;\
				if(MAP[v.x][v.y].id)ki=1,lsk=MAP[v.x][v.y];\
				MAP[v.x][v.y]=MAP[u.x][u.y];MAP[u.x][u.y].id=MAP[u.x][u.y].be=0;\
				return 1

bool ck1(ps u,ps v){return (abs(u.x-v.x)==1&&u.y==v.y)||(abs(u.y-v.y)==1&&u.x==v.x);}
bool ck2(ps u,ps v){return (abs(u.x-v.x)==1)&(abs(u.y-v.y)==1);}
bool ck3(ps u,ps v){return (abs(u.x-v.x)==2)&&(abs(u.y-v.y)==2)&&(MAP[(u.x+v.x)>>1][(u.y+v.y)>>1].id==0);}
bool ck7(ps u,ps v){return (abs(u.x-v.x)<=1)&&(abs(u.y-v.y)<=1);}
bool ck4(ps u,ps v){jk(i,1,8)if(!ofr((ps){u.x+dx[i],u.y+dy[i]})&&(v.x==u.x+dx[i]&&v.y==u.y+dy[i])&&(MAP[u.x+qx[i]][u.y+qy[i]].id==0))return 1;return 0;}

bool ck5(ps u,ps v){
	if(abs(u.x-v.x)&&abs(u.y-v.y))return 0;
	if(abs(u.x-v.x)+abs(u.y-v.y)==1)return 1;
	else if(u.x==v.x){
		if(u.y>v.y)jk(i,v.y+1,u.y-1)if(MAP[u.x][i].id)return 0;
		if(u.y<v.y)jk(i,u.y+1,v.y-1)if(MAP[u.x][i].id)return 0;
	}else if(u.y==v.y){
		if(u.x>v.x)jk(i,v.x+1,u.x-1)if(MAP[i][u.y].id)return 0;
		if(u.x<v.x)jk(i,u.x+1,v.x-1)if(MAP[i][u.y].id)return 0;
	}
	return 1;
}

bool ck6(ps u,ps v){
	if(!((abs(v.x-u.x)==2&&abs(v.y-u.y)==3)||(abs(v.x-u.x)==3&&abs(v.y-u.y)==2)))return 0;
	int f1=(u.x-v.x)/abs(u.x-v.x),f2=(u.y-v.y)/abs(u.y-v.y);
	jk(i,1,2){v.x+=f1,v.y+=f2;if(wh(v).id)return 0;}
	return 1;
}

bool ck(int id,ps u,ps v){
	switch(id){
		case 1:return ck1(u,v);
		case 2:return ck2(u,v);
		case 3:return ck3(u,v);
		case 4:return ck4(u,v);
		case 5:return ck5(u,v);
		case 6:return ck6(u,v);
		case 7:return ck7(u,v);
	}
	return 0;
}

bool C(int id,ps u,ps v,int&ki){int r=ck(id,u,v);KILL;}

void otp(No p,int ki,int prk,int end){
	printf(p.be==1?"blue ":"red ");
	std::cout<<st[p.id]<<";";
	if(ki){
		printf(lsk.be==1?"blue ":"red ");
		std::cout<<st[lsk.id]<<";";
	}else printf("NA;");
	printf(prk?"yes;":"no;");
	printf(end?"yes\n":"no\n");
}

bool GG(int pl){
	ps H=(ps){10,10};jk(i,0,8)jk(j,0,9)if(MAP[i][j].id==1&&MAP[i][j].be==pl){H=(ps){i,j};break;}
	// printf("found(%lld %lld),be=%lld\n",H.x,H.y,wh(H).be);
	jk(i,0,8)jk(j,0,9){
		if(MAP[i][j].be==pl)continue;
		if(ck(MAP[i][j].id,(ps){i,j},H)){
			// printf("pl=%lld id=%lld be=%lld (%lld,%lld)->(%lld,%lld)\n",pl,MAP[i][j].id,MAP[i][j].be,i,j,H.x,H.y);
			return 1;
		}
	}
	return 0;
}

void debug(){kj(j,9,0){jk(i,0,8)std::cout<<st[MAP[i][j].id];putchar('\n');}putchar('\n');}

signed main(){
	mini();
	int Q=rd();ps u,v;int be=2,ki=0,ok=0,END=0,B;//RED begin
	// debug();
	jk(QI,1,Q){
		if(END){puts("Invalid command");continue;}
		u.y=rd();u.x=rd();v.y=rd();v.x=rd();ki=0;B=be;
		// puts("=====================================");
		// printf("BE:%lld    u(%lld,%lld): be=%lld id=%lld\n",be,u.x,u.y,wh(u).be,wh(u).id);
		// printf("BE:%lld    v(%lld,%lld): be=%lld id=%lld\n",be,v.x,v.y,wh(v).be,wh(v).id);
		if(ofr(u)||ofr(v)||wh(u).be!=be||wh(v).be==be){puts("Invalid command");continue;}
		int k=wh(u).id;
		be=((ok=C(k,u,v,ki))?(be==2?1:2):be);
		// debug();
		if(lsk.id==1)END=1;
		if(ok)otp(wh(ok?v:u),ki,GG(2)|GG(1),END);
		else puts("Invalid command");
	}
}
```
