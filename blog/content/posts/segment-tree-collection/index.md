+++
title = '线段树合集'
date = 2020-08-18
toc = true
readTime = true
tags = ['旧文','线段树','算法竞赛']
summary = '一些线段树例题，区间最大子段和/区间开方区间求和/区间取min/值域线段树/查询回文等'
showTags = true
+++

## 区间最大子段和 单点修改

维护从左边开始的和从右边开始的最大子段和，以及整体的，每次合并的时候：

- 比较：左右区间各自的最大子段和、左右区间各自从左/右开始的最大子段和，以及拼起来（左区间右端点和右区间左端点）的最大子段和。
- 更新：当前节点从左/右开始的最大子段和、整体最大子段和。

```c++
void upd(int rt){
	s[rt].sm=s[lc].sm+s[rc].sm;
	s[rt].ls=std::max(s[lc].ls,s[lc].sm+s[rc].ls);
	s[rt].rs=std::max(s[rc].rs,s[rc].sm+s[lc].rs); // 从左/右开始的最大子段和
	s[rt].R=std::max(std::max(s[lc].R,s[rc].R),s[lc].rs+s[rc].ls); // 整体最大子段和
}

Node que(int rt,int l,int r){
	if(s[rt].l>=l&&s[rt].r<=r)return s[rt];
	Node ls,rs,R;
	int mi=(s[rt].l+s[rt].r)>>1;
	if(l>mi)R=que(rc,l,r);
	if(r<=mi)R=que(lc,l,r);
	if(l<=mi&&r>mi){
		ls=que(lc,l,mi);rs=que(rc,mi+1,r);
		R.sm=ls.sm+rs.sm;
		R.ls=std::max(ls.ls,ls.sm+rs.ls),R.rs=std::max(rs.rs,rs.sm+ls.rs);
		R.R=std::max(std::max(ls.R,rs.R),ls.rs+rs.ls);
	}
	return R;
}
```

## 左右端点限定的最大子段和

分情况讨论
无交叉：这里令ABC表示左端点所在区间，中间的区间，右端点所在区间，答案就是A.rs+B.sm+C.ls
有交叉：再分类讨论，讨论左右端点在重合部分以及一个端点在重合部分的情况

代码没写

## 区间开方 区间求和

由于下取整，不难发现开方几次就变成0了，随便做，暴力开方，标记一下区间最大值

```c++
void sqr(int o,int l,int r){
	if(s[o].r<l||s[o].l>r)return;
	if(s[o].r==s[o].l){s[o].sm=s[o].mx=sqrt(s[o].sm);return;}
	if(s[lc].mx>1)sqr(lc,l,r);
	if(s[rc].mx>1)sqr(rc,l,r);
	psh(o);
}
```

## 区间取min 单点求值

标记一下取min，具体求的时候再下放

随口yy一下居然yy出标记永久化了。。感觉好nb

```c++
void cha(int rt,int l,int r,int M){
	if(s[rt].r<l||s[rt].l>r)return;
	if(s[rt].l>=l&&s[rt].r<=r){s[rt].mi=std::min(s[rt].mi,M);return;}
	cha(rt<<1,l,r,M);cha(rt<<1|1,l,r,M);
}

int que(int rt,int x){
	if(s[rt].r<x||s[rt].l>x)return INT_MAX;
	if(s[rt].l==s[rt].r)return s[rt].va;
	return std::min(std::min(que(rt<<1,x),que(rt<<1|1,x)),s[rt].mi);
}
```

## LOJ104 普通平衡树

题目：[#104. 普通平衡树](https://loj.ac/problem/104)

1. 插入
   直接对应 $x$ 的位置 $+1$
2. 删除
   直接对应 $x$ 的位置 $-1$
   以上两种操作就是 **单点修改**
3. 排名
   查询前面($[1,x)$)有多少数，也就是 **区间查询**
4. 第k大
   核心操作 **线段树上二分**
   每次二分到一个节点就判断第k个在这个点的左边还是右边
5. 前驱
   3,4操作综合一下，`nth(rt,-M,M,que(rt,-M,M,1,x-1))`
6. 后继
   3,4操作综合一下，`nth(rt,-M,M,que(rt,-M,M,1,x)+1)`

```c++
struct No{int lc,rc,cn;}t[N<<2];

int n,rt,cn;

#define lc t[o].lc
#define rc t[o].rc

void upd(int o){t[o].cn=t[lc].cn+t[rc].cn;}

void ins(int &o,int l,int r,int x,int d){
	if(!o)o=++cn;
	if(l==r){t[o].cn+=d;return;}
	int mi=(l+r)>>1;
	if(x>mi)ins(rc,mi+1,r,x,d);
	else ins(lc,l,mi,x,d);
	upd(o);
}

int que(int o,int l,int r,int L,int R){
	if(l>R||r<L)return 0;
	if(l>=L&&r<=R)return t[o].cn;
	int mi=(l+r)>>1;
	if(L>mi)return que(rc,mi+1,r,L,R);
	else if(R<=mi)return que(lc,l,mi,L,R);
	return que(lc,l,mi,L,mi)+que(rc,mi+1,r,mi+1,R);
}

int nth(int o,int l,int r,int x){
	if(l==r)return l;
	int mi=(l+r)>>1;
	if(x>t[lc].cn)return nth(rc,mi+1,r,x-t[lc].cn);
	else return nth(lc,l,mi,x);
}

signed main(){
	int n=rd(),o,x;
	jk(T,1,n){
		o=rd();x=rd();
		if(o==1)ins(rt,-M,M,x,1);
		if(o==2)ins(rt,-M,M,x,-1);
		if(o==3)P(que(rt,-M,M,1,x-1)+1),putchar('\n');
		if(o==4)P(nth(rt,-M,M,x)),putchar('\n');
		if(o==5)P(nth(rt,-M,M,que(rt,-M,M,1,x-1))),putchar('\n');
		if(o==6)P(nth(rt,-M,M,que(rt,-M,M,1,x)+1)),putchar('\n');
	}
}
```

## Subpalindromes URAL - 线段树维护哈希

线段树维护哈希，判断回文

Subpalindromes URAL - 1989
Link：https://vjudge.net/problem/URAL-1989

```c++
int n,p[N],s[N],T[N<<2];
char st[N];

struct No{int l,r,k;}t[N<<2];

#define lc o<<1
#define rc o<<1|1

void upd(int o){
	t[o].k=(t[lc].k+t[rc].k*p[t[rc].l-t[lc].l]%M)%M;
	T[o]=(T[lc]*p[t[rc].r-t[lc].r]%M+T[rc])%M;
}

void bui(int o,int l,int r){
	t[o].l=l;t[o].r=r;
	if(l==r){t[o].k=T[o]=s[l];return;}
	int mi=(l+r)>>1;
	bui(lc,l,mi);bui(rc,mi+1,r);upd(o);
}

void cha(int o,int x,int d){
	if(x>t[o].r||x<t[o].l)return;
	if(t[o].l==t[o].r){t[o].k=T[o]=d;return;}
	cha(lc,x,d);cha(rc,x,d);upd(o);
}

int queL(int o,int l,int r){
	if(l>t[o].r||r<t[o].l)return 0;
	if(l<=t[o].l&&t[o].r<=r)return t[o].k*p[t[o].l-l]%M;
	return (queL(lc,l,r)+queL(rc,l,r))%M;
}

int queR(int o,int l,int r){
	if(l>t[o].r||r<t[o].l)return 0;
	if(l<=t[o].l&&t[o].r<=r)return T[o]*p[r-t[o].r]%M;
	return (queR(lc,l,r)+queR(rc,l,r))%M;
}

signed main(){
	p[0]=1;int T=0;
	jk(i,1,N-10)p[i]=p[i-1]*Ha%M;
	scanf("%s",st+1);
	n=strlen(st+1);
	jk(i,1,n)s[i]=st[i]-'a'+1;
	bui(1,1,n);T=rd();
	jk(i,1,T){
		scanf("%s",st+1);int l,r;l=rd();
		if(st[1]=='p'){r=rd();puts(queL(1,l,r)==queR(1,l,r)?"Yes":"No");}
		else cha(1,l,getchar()-'a'+1);
	}
}
```
## P5522 [yLOI2019] 棠梨煎雪 - 线段树

### 题目背景

> 岁岁花藻檐下共将棠梨煎雪，
>
> 自总角至你我某日辗转天边。
>
> 天淡天青，宿雨沾襟，
>
> 一年一会信笺却只见寥寥数言。

——银临《棠梨煎雪》

### 题目描述

歌词中的主人公与她的朋友一年会有一次互相写信给对方，一共通信了 *m* 年。为了简化问题，我们认为她们每封信的内容都是一条二进制码，并且所有二进制码的长度都是 *n*。即每封信的内容都是一个长度为 *n* 的字符串，这个字符串只含字符 `0` 或 `1`。

这天她拿出了朋友写给她的所有信件，其中第 *i* 年的写的信件编号为 *i*。由于信件保存时间过久，上面有一些字符已经模糊不清，我们将这样的位置记为 `?`，`?` 字符可以被解释为 `0` 或 `1`。由于她的朋友也是人，符合人类的本质，所以朋友在一段连续的时间中书写的内容可能是相同的。现在她想问问你，对于一段连续的年份区间 [*l*,*r*] 中的所有信件，假如朋友在这段时间展示了人类的本质，所写的是同一句话，那么这一句话一共有多少种可能的组成。也即一共有多少字符串 *S*，满足在这个区间内的所有信件的内容都可能是 *S*。

一个长度为 *n* 的只含 `0,1,?` 的字符串 *A* 可能是一个字符串 *B* 当且仅当 *B* 满足如下条件：

- *B* 的长度也是 *n* 。
- *B* 中只含字符 `0,1`。
- *A* 中所有为 `0` 的位置在 *B* 中也是 `0`。
- *A* 中所有为 `1` 的位置在 *B* 中也是 `1`。
- *A* 中为 `?` 的位置在 *B* 中可以为 `0` 也可以是 `1`。

同时她可能会突然发现看错了某年的信的内容，于是她可能会把某一年的信的内容修改为一个别的只含 `0`,`1`,`?` 的长度为 *n* 的字符串。

### 输入格式

每个输入文件中都有且仅有一组测试数据。

输入数据第一行为三个用空格隔开的整数，分别代表代表字符串长度 *n*，字符串个数 *m* 和操作次数 *q*。

下面 *m* 行，每行是一个长度为 *n* 的字符串，第 (*i*+1) 行的字符串 *s**i* 代表第 *i* 年信的内容。

下面 *q* 行，每行的第一个数字是操作编号 *opt*。

- 如果 *opt*=0，那么后面接两个整数 [*l*, *r*]，代表一次查询操作。
- 如果 *opt*=1，那么后面接一个整数 *pos*，在一个空格后会有一个长度为 *n* 的字符串 *t*，代表将第 *pos* 个字符串修改为新的字符串 *t*。

### 输出格式

为了避免输出过大，请你输出一行一个数代表所有查询的答案异或和对 0 取异或的结果。

注意到每一位是独立的之后就不难想到对于每一位建个线段树，复杂度 $\text O(nq\log m)$ 得到了70分的好成绩

其实发现可以将 `0` 赋成 `01`、`1` 赋成 `10`、`?` 赋成 `11`，就可以得到下面运算：

- `0` & `0` = `0`；`1` & `1` = `1`
- `?` & `0` = `0`；`?` & `1` = `1`
- `?` & `?` = `?`

于是就可以把30颗线段树压成一个 `ull` ，就可以顺利压到 $\text O(q\log m)$ 了

```c++
int fl[N*N],n,q,o,l,r,R,B[N],E,m,g[M];
char s[N];

struct No{int l,r;int s;}t[M<<2];

int Bi(int X){int r=1;jk(i,1,n)r*=B[X%4],X>>=2;return r;}
void upd(int o){t[o].s=t[lc].s&t[rc].s;}
void bui(int o,int l,int r){
	t[o].l=l;t[o].r=r;
	if(l==r){t[o].s=g[l];return;}
	int mi=(l+r)>>1;
	bui(lc,l,mi);bui(rc,mi+1,r);upd(o);
}
void cha(int o,int x,int d){
	if(x<t[o].l||x>t[o].r)return;
	if(t[o].l==t[o].r){t[o].s=d;return;}
	cha(lc,x,d);cha(rc,x,d);upd(o);
}
int que(int o,int l,int r){
	if(r<t[o].l||l>t[o].r)return (1ull<<63)-1ull;
	if(l<=t[o].l&&r>=t[o].r)return t[o].s;
	return que(lc,l,r)&que(rc,l,r);
}

signed main(){
	B[fl['0']=1]=1;B[fl['1']=2]=1;B[fl['?']=3]=2;
	n=rd();m=rd();q=rd();
	jk(i,1,m){scanf("%s",s+1);jk(j,1,n)g[i]=g[i]<<2|fl[s[j]];}
	bui(1,1,m);
	jk(Q,1,q){
		o=rd();l=rd();
		if(o){scanf("%s",s+1);jk(i,1,n)m=m<<2|fl[s[i]];cha(1,l,m);}
		else E^=Bi(que(1,l,rd()));
	}
	P(E);
}
```
