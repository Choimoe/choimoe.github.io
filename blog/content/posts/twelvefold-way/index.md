+++
date = '2018-10-02T20:59:07+08:00'
title = '基础组合问题与算法竞赛中的数论'
toc = true
readTime = true
tags = ['旧文','组合数学','算法竞赛']
summary = '组合数 $C^n_m$ 是什么，系列组合问题 Twelvefold Way，以及算法竞赛中简单的数论'
showTags = true
+++

## 组合数

$C^n_m \rightarrow $ 从 $m$ 个物品中选 $n$ 个物品，共有多少种方案

### 二项式系数

$$(a + b)^1 = C^0_1a + C^1_1b$$

$$(a + b)^2 = C^0_2a^2 + C^1_2b + C^2_2b^2$$

$$(a + b)^3 = C^0_3a^3 + C^1_3a^2b + C^2_3ab^2 + C^3_3b^3$$

$$\cdots\cdots$$

$$\begin{aligned}(a + b)^n &= C^0_na^n + C^1_na^{n - 1}b + \cdots + C^{n - 1}_nab^{n - 1} + C^n_nb^n\\&=\sum_{i = 0}^nC^i_nx^{n - i}b^i\end{aligned}$$

感性理解：

![img](https://i.loli.net/2018/12/01/5c01dab7af290.png)

### 杨辉三角 & 递推求组合数

将其列成一个表:

![img](https://i.loli.net/2018/10/02/5bb370a59111b.png)

于是我们可以递推求出 $C^n_m$

$$C^n_m = C^{n - 1}_{m - 1} + C^{n}_{m-1}$$

\*这里要注意边界情况（

时间复杂度: $O(n^2)$

#### 代码

```c++
for i = 0 to n :
    C[i][0] = 1;
for i = 1 to n :
    C[i][i] = 1;

for i = 1 to n :
    for j = 1 to i :
        C[i][j] = (C[i - 1][j] + C[i - 1][j - 1]);
```

下面是一些十分有趣的性质

### 一些性质

#### $\sum_{i = 0}^nC_n^i=2^n$

这个直观来看就是杨辉三角第 $n$ 行的和

令 $f(n) = \sum_{i = 0}^nC_n^i$

$$\begin{aligned}f(n)&=\sum_{i = 0}^nC_n^i\\&=\sum_{i =0}^n(C_{n-1}^{i-1}+C_{n-1}^{i})\end{aligned}$$

注意到每个 $C_{n-1}$ 都被计算了两次

$$\begin{aligned}f(n)&=\sum_{i =0}^n(C_{n-1}^{i-1}+C_{n-1}^{i})\\&=2\times \sum_{i = 0}^nC_{n-1}^i\\&=2 \times f (n-1) \end{aligned}$$

$f(0) = 1 \Longrightarrow f(n) = 2^n$

#### $\sum_{i = 0}^kC^i_{n + i - 1} = C^{k}_{n + k}$

直接根据杨辉三角感性理解 /cy

### 快速求组合数

$$C^k_n={n\times (n - 1) \times \cdots (n - k + 1) \over k\times (k-1)\times \cdots \times 1} = \prod_{i=1}^k{n-i+1\over i}$$

可以保证每一步运算都是整数

可以单次 $O(n)$ 计算组合数模任意数

记录组合数因子出现次数 $\text{cnt}(x)$, 若知道每个数x的最小质因子 $\text{mnp}(x)$

从后往前扫 对于每个合数 将 $\text{cnt}({x\over\text{mnp}(x)})+=\text{cnt}(x),\text{  } \text{cnt}(\text{mnp}(x))+=\text{cnt}(x)$

最后可以得到质因数分解形式 由于质数个数$O({n \over \ln n})$ 最终复杂度 $O(n)$

------

$$C_n^k={n!\over k!\times (n-k)!}$$

对于质数 可以 $O(n)$ 预处理 $O(1)$ 求值

>  如果n太大了怎么办？

可以直接 `Lucas定理` (注意模数必须是质数)

>  如果模数也很大怎么办？

比如 $n,m \le 10^9  ,P = 10^9+7$

**分块打表**

为了快速获得 $x!$

设置 $B$ 打表 $B!$ , $(2B)!$ , $(3B)!$ …

每次查询一个 $x!$  只需要用表中最接近的值 $O(B)$

计算表的长度 $O({P\over B})$

>  如果模数不是定值怎么办？

不会（

-----

例题 $1$

一个正 $n$ 边形 将其所有对角线连起来 一共有多少个交点

保证 $n$ 是奇数 不存在三条对角线共点

对于任意的四个点,可以确定两条对角线,有一个交点

所有答案 $C_n^4$

例题 $2$

给定 $a$, $b$ 两个数组, 求

$$\sum_{i = 1}^n\sum_{j = i + 1}^nC_{a_i+a_j+b_i+b_j}^{a_i+a_j}$$

$a_i,b_i\le 2000;n\le 2\times 10^5$

考虑 $C_{n+m}^n$的组合意义

$C_{n+m}^n \rightarrow$ 从 $(0,0)$ 走到 $(n,m)$ 的方案数

考虑 $C_{a_i+b_i+a_j+b_j}^{a_i+b_i}$ 的组合意义

$C_{a_i+b_i+a_j+b_j}^{a_i+b_i} \rightarrow$从 $(0,0)$ 走到 $(a_i+a_j,b_i+b_j)$ 的方案数

从 $(-a_i,-b_i)$ 走到 $(a_j,b_j)$ 的方案数

考虑计算任意 $(-a_i,-b_i)$ 到任意 $(a_i,b_i)$ 的方案数

减去重复计算的就好了

用 `dp` 可以做到 $O(\max(a_i,b_i)^2)$

例题 $3$

给你一棵 $n$ 个节点的有根树。你要给每个节点分配一个 $1\to n$ 的数字，使得每个节点分配的数字不同，并且每个节点分配的数字都是它子树内最小的。求方案数

考虑树形dp

$dp(x)$ 表示 $x$ 这个子树分配 $1\to sz(x)$ 的方案数

考虑状态转移

$$dp(x)=C_{sz(x)-1}^{sz(u_1), sz(u_2),\cdots, sz(u_r)}\prod dp(u_i)$$

进一步推导:

$$\text{ans}=n!\prod{1\over sz(i)}$$

## 基础组合问题

### 加法原理

要么 $A$ 要么 $B$  (*A和B不相交*)

一个整数可以属于 $[1,3]$ 或 $[4,6]$ 那么共有 $6$ 种可能

### 乘法原理

$A\times B$  $A$ 和 $B$ 中各选一个

第一个整数属于 $[1,3]$ 第二个整数属于 $[1,2]$ 共有 $6$ 种可能

栗子:

求有 $2n$ 个点的二分图最多有多少条边?

显然一边 $n$ 个点, 另一边 $n$ 个点

左边的每一个点可以于右面的 $n$ 个点相连

故 $\text{ans}=n\times n = n^2$

栗子 2:

$n$ 个未知数，给定每个数的上限 $a_i$ ，问你有多少种方法使得这些未知数都是正整数且互不相同。输出方案数模$10^9+7$

考虑将 $a_i$ 从小到大排序 依次确定未知数的值

$$\text{ans} = a_1 \times (a_2-1) \times (a_3-2) \times \cdots \times (a_n - (n - 1))$$


一个很有用的计数原则

一个由计数对象组成的集合 $S$ ，要计算它的大小 $|S|$，考虑如果我们找到一个集合 $T$ ，使得 $S$ 的元素与 $T$ 的元素一一对应，那么 $|S|=|T|$

一个推广

如果 $S$ 的每个元素对应到 $a$ 个 $T$ 中的元素， $T$ 的每个元素对应到 $b$ 个 $S$ 中的元素，那么有

$$a|S|=b|T| ; |S|=|T|\times b/a$$

------

接下来我们就要讲讲最重要的 $\text{Twelvefold way}$

## Twelvefold way

$n$ 个有标号/无标号的球分给 $m$ 个有标号/无标号的盒子

盒子有三种限制：

- A. 无限制
- B. 每个盒子至少有一个球
- C. 每个盒子至多有一个球

共 $12$ 种问题

为了方便 将有标号记为 $\text{L(labelled)}$ 无标号记为 $\text{U(unlabelled)}$，有标号就是可以区分的，例如：

- 有标号球L和有标号箱L，那么a球-A箱/b球-B箱与a球-B箱/b球-A箱不同。
- 无标号球U和有标号箱L，只有每个箱子球的数量有区别。
- 有标号球L和无标号箱U，只有球是否落在相同箱子里的区别。
- 无标号球U和无标号箱U，每个方案相当于(球数，相应球数箱子数)的集合。

那么一个问题可以用缩写代替 如 `UUA`

(`LLA`) $n$ 个有标号的球分给 $m$ 个有标号的盒子

$$m^n.$$

(`ULA`) $n$ 个无标号的球分给 $m$ 个有标号的盒子

等同于方程的整数解个数

$$C_{n+m-1}^{m-1}$$

(`ULB`) $n$ 个无标号的球划分给 $m$ 个有标号的盒子 不能有空盒

等同于方程的整数解个数

$$C_{n-1}^{m-1}$$

(`LLC`) $n$ 个有标号的球分给 $m$ 个有标号的盒子 每个盒子至多放一个球

$$m!\over (m-n)!$$

(`ULC`) $n$ 个无标号的球分给 $m$ 个有标号的盒子 每个盒子至多放一个球

$$C_m^n$$

(`LUC`) $n$ 个有标号的球分给 $m$ 个无标号的盒子 每个盒子至多放一个球

$$[n\le m]$$

(`UUC`) $n$ 个无标号的球分给 $m$ 个无标号的盒子 每个盒子至多放一个球

$$[n\le m]$$

### 容斥

中间插播一下容斥 (

$$|A \cup B| = |A| + |B| - |A \cap B|$$

$$|A\cup B\cup C| = |A| + |B| + |C| - |A\cap B| - |A \cap C| - |B \cap C| + |A \cap B \cap C|$$

$$\left|\bigcup_{i=1}^nA_i\right|=\sum_{i=1}^n|A_i|-\sum_{1\le i \le j\le n}|A_i\cap A_j|+\cdots+\sum_{1\le i\le j\le k}|A_i \cap A_j \cap A_k|-\cdots+(-1)^{n-1}|A_1\cap \cdots \cap A_n|$$

(`LLB`) $n$ 个有标号的球划分给 $m$ 个有标号的盒子 不能有空盒

使用容斥原理：

$$\sum_{i = 0}^m(-1)^i n ^{m-i}C_m^i$$

(`LUB`) $n$ 个有标号的球划分给 $m$ 个无标号的盒子 不能有空盒

是上一个问题 `LLB` 的答案除以m!

(`LUB`) 即 $n$ 个有标号的球划分给 $m$ 个无标号的盒子 不能有空盒

### 第二类斯特林数

$$S(n,k)={1\over k!}\sum_{j=0}^k(-1)^{k-j}C_k^j j^n$$

(`LLB`) 即 $n$ 个有标号的球划分给 $m$ 个有标号的盒子 不能有空盒

$$S(n,k)\times k!$$

(`LUA`) $n$ 个有标号的球划分给 $m$ 个无标号的盒子

枚举有几个盒子被分配了

$$\text{ans} = S(n,0)+S(n,1)+\cdots+S(n,m)$$

### 划分数

插播 $\times 2$ : 划分数

$p(n,k)$ 划分数

$n=x_1+x_2+\cdots+x_k$

将 $n$ 划分为 $k$ 个正整数的方案数 方案与 $x$ 的顺序无关

```
4 = 1 + 1 + 1 + 1
  = 2 + 1 + 1
  = 2 + 2
  = 3 + 1
  = 4
```

递推式

考虑最小的数是否为 $1$

$$p(n,k)=p(n-k,k)+p(n-1,k-1)$$

那么剩下的 `UUA` 和 `UUB` 就很好解决了

(`UUB`) $n$ 个无标号的球划分给 $m$ 个无标号的盒子 每个盒子至少有一个球

$$p(n,m)$$

(`UUA`) $n$ 个无标号的球划分给 $m$ 个无标号的盒子

枚举有几个盒子被分配了

$$p(n,1)+p(n,2)+\cdots+p(n,m)$$

$$p(n+m,m)$$

ABC三种限制的意义

A）无限制 (`labelling`)

将每个元素标号 放进第i个盒子就标为i号（当盒子有标号时 无标号时和B类似）

B）每个盒子至少有一个球 (`grouping`)

将所有元素分成m组 放进同一个盒子的是同一组

C）每个盒子至多有一个球 (`selection`)

为每个球选一个盒子

## 杂项

### 错排

错排是编号为 $1$ 到 $n$ 的球放入编号为 $1$ 到 $n$ 的盒子中, 第 $i$ 个球不能放进第 $i$ 个盒子中的方案数

OEIS数列编号: [A000166](http://oeis.org/A000166/)

这里给出错排公式的通项和递推式:

$$a_n = n!\sum_{k=0}^n\frac {(-1)^k}{k!} $$

$$a_n = (n-1)\times (a_{n-1} + a_{n-2})$$

上面的递推式有点复杂, 可以写为一维递推:

$$a_n = n\times a_{n-1} + (-1)^n$$

### 卡特兰数

OEIS数列编号: [A000108](http://oeis.org/A000108)

这里只给出通项:

$$C = \frac {2n\choose n} {n+1}$$

下面是常见的答案为卡特兰数的套路:

1. 进栈序列为 $1\to n$ 的出栈序列的个数
2. $n$ 个括号的合法括号序列是个数
3. $n$ 个节点的不同形态的二叉树的个数
4. $n$ 个点的凸多边形的三角剖分方案数<br>
5. $n$ 个叶子的二叉树的个数
6. 圆上 $2n$ 个点, 成对连接起来使得所得到的 $n$ 条线段不相交的方案数
7. $n$ 个长方形填充一个高度为 $n$ 的阶梯状图形的方法个数
8. 计算连乘的方案数
9. ...

习题:

> 你有 $1\to 2n$ 个数, 你需要把它们排成 $n$ 行 $2$ 列的方阵, 满足一个数大于它左边的数, 小于它下面的数(如果有)

### exCRT

考虑没有 $m_i$ 互质的限制的同余方程

$$\left\{ \begin{array} { l } { x \equiv a _ { 1 } \quad \left( \bmod m _ { 1 } \right) } \\ { x \equiv a _ { 2 } \quad \left( \bmod m _ { 2 } \right) } \\ { \vdots } \\ { x \equiv a _ { n } \quad \left( \bmod m _ { n } \right) } \end{array} \right.$$

像 $\text{CRT}$ 那样处理是不行的，考虑一个子问题

$$\left\{ \begin{array} { l } { x \equiv a _ { 1 } \quad \left( \bmod m _ { 1 } \right) } \\ { x \equiv a _ { 2 } \quad \left( \bmod m _ { 2 } \right) }  \end{array} \right.$$

把这个式子拆开，得

$$ \begin{array} { l } { x = a_1 + m_1 \times k_1 } \\ { x = a_2 + m_2 \times k_2}  \end{array} \;\; (k_1,k_2\in \text{Z})$$

也就是

$$\begin{array} { l } { a_1 + m_1 \times k_1 = x = a_2 + m_2 \times k_2 } \\ { \Rightarrow m_2\times k_2 - m_1 \times  k_1 = a_1 - a_2 } \end{array}$$

令 $c = a_1 - a_2 , g = \gcd(m_1,m_2)$ , 考虑方程

$$k _ { 2 } \times m _ { 2 } + k _ { 1 } \times m _ { 1 } = g $$

使用 $\text{exgcd}$ 求解这个不定方程得到关于 $k_1$ 的一个解 $k'$

如果 $c$ 不是 $g$ 的倍数，那就无解

若 $c$ 是 $g$ 的倍数，那么我们将上面的方程都乘上 $c\over g$，就能得到方程 $k _ { 2 } \times m _ { 2 } - k _ { 1 } \times m _ { 1 } = c$ 的解

此时 $k'$ 就是原来求出的 $k'$ 的 $c\over g$ 倍，然后根据这个就可以推一下 $x$

这部分的代码很好写:

```c++
g = exgcd(m1, m2, k1, k2); // 求出在 k2 * m2 - k1 * m1 = g 中 k1 的解和 gcd(m1, m2)
if ((a1 - a2) % g) return -1; // 判断无解的情况 =w=
k1 = (a1 - a2) / g * k1 % m2; // 求 k2 * m2 - k1 * m1 = c 中 k1 的解 k'
```

下一步就是求出 $x$ ，也就是这个子问题的一个特解 $x_0$ ，如果知道了 $x_0$ ，就可以得到 $x$ 的通解 $x = x_0 + t\times \text {lcm} (m_1,m_2),t\in \text{Z}$

特解显然十分好求，也就是对于方程 $x = a_1 + m_1 \times k_1$ ，我们求出了 $k_1$ 的解，就可以直接回代方程

这里有一点需要注意的是，对于 $k_1$ ，我们求出来的是 $-k_0$ 也就得到了 $x_0 = -k_1\times m_1+a_1$

我们转化成不定方程 $x \equiv x_0\pmod {\text{lcm} (m_1,m_2)}$

满足这个方程的解也必定满足上面两个方程，满足上面两个方程的解也一定满足这个方程，也就是说这个同余方程等价于刚刚的方程组

这样就完成了合并操作

代码也十分好写，就是

```c++
a1 -= m1 * k1; // 求出新的余数
m1 = m1 / g * m2; // 模数 lcm(m1, m2) = m1 * m2 / gcd(m1, m2)
a1 %= m1; // 当心爆 long long
```

我们可以不断合并来求出整个方程组的通解，也就是把上面过程执行 $n-1$ 次

## 数论函数

定义在正整数域上的函数就被成为数论函数

也就是对于数论函数 $f(n)$ 有 $n\in \mathbb{Z}^+$

### 积性函数

若对于数论函数 $f$ ，$\forall x,y \in \mathbb{Z}^+$ 且 $\gcd(x,y)$ 互质，有

$$
f ( x \times y ) = f ( x ) \times f ( y )
$$

就称 $f$ 为 **积性函数**

通过上面定义，我们可以得到

$$
f ( 1 ) = f ( 1 \times 1 ) = f ( 1 ) \times f ( 1 )
$$

可以得出对于任意的积性函数，都有 $f ( 1 ) = 1$

容易证明，对于积性函数的嵌套，逆，积，卷积得到的结果都是积性函数

### 卷积

我们称 $(f * g)(n)$ 是 $f,g$ 的卷积

卷积的离散定义是
$$
( f * g ) ( n ) = \sum _ { \tau = - \infty } ^ { \infty } f ( \tau ) g ( n - \tau )
$$

我们称 $(f*g)(n)$ 是 **数论函数** $f,g$ 的 Dirichlet 卷积，有

$$
(f * g) ( n ) = \sum _ { d | n } f ( d ) * g \left( \frac { n } { d } \right)
$$

一些性质：

**交换律**

证明很显然...

$$
\begin{aligned}  f * g & = \sum _ { d | n } f ( n ) g \left( \frac { n } { d } \right) \\ &= \sum _ { d | n } g ( n ) f \left( \frac { n } { d } \right)\\& = g * f \end{aligned}
$$

**结合律**

直接用交换律乱证就行了..
$$
\begin{aligned} ( f * g ) * h &= f * g * h  \\  &= g * h * f \\&= ( g * h ) * f  \\  &= f * ( g * h )  \end{aligned}
$$
**分配律**
$$
\begin{aligned} ( f + g ) * h & = \sum _ { d | n } [ f ( d ) + g ( d ) ] \times h \left( \frac { n } { d } \right) \\ & = \sum _ { d | n } \left[ f ( d ) \times h \left( \frac { n } { d } \right) + g ( d ) \times h \left( \frac { n } { d } \right) \right] \\ & = \sum _ { d | n } f ( d ) \times h \left( \frac { n } { d } \right) + \sum _ { d | n } g ( d ) \times h \left( \frac { n } { d } \right) \\ & = f * h + g * h \end{aligned}
$$

**两个积性函数的卷积仍为积性函数**

令两积性函数 $f,g$ 的 $\text{Dirichlet}$ 卷积为 $h$ ，那么对于任意 $x,y\in \mathbb{Z}$ 且 $\gcd(x,y)=1$ 就有

$$
\begin{aligned} h ( x ) \times h ( y ) & = \left( \sum _ { d _ { 1 } | x } f \left( d _ { 1 } \right) g \left( \frac { x } { d _ { 1 } } \right) \right) \left( \sum _ { d _ { 2 } | y } f \left( d _ { 2 } \right) g \left( \frac { y } { d _ { 2 } } \right) \right) \\ & = \sum _ { d _ { 1 } \left| x , d _ { 2 } \right| y } \left( f \left( d _ { 1 } \right) \times f \left( d _ { 2 } \right) \right) \times \left( g \left( \frac { x } { d _ { 1 } } \right) \times g \left( \frac { y } { d _ { 2 } } \right) \right) \\ & = \sum _ { d _ { 1 } \left| x , d _ { 2 } \right| y } f \left( d _ { 1 } d _ { 2 } \right) g \left( \frac { x y } { d _ { 1 } d _ { 2 } } \right) \\ & = \sum _ { d | x y } f ( d ) g \left( \frac { x y } { d } \right) = h ( x y ) \end{aligned}
$$

### 常用数论函数

说完了卷积和积性函数，来看看常用数论函数

#### 常数函数

以下函数的值都是常数，用于辅助计算

**元函数**
$$
e ( n ) = [ n = 1 ]
$$
其中 $[\mathtt{expression}]$ 的含义是如果 $\mathtt{expression}$ 为真，$[\mathtt{expression}]$ 的值就是 $1$ ，否则为 $0$

**恒等函数**
$$
I ( n ) = 1
$$

**单位函数**
$$
\epsilon ( n ) = n
$$

#### 数论函数

（其实上面那两个也是数论函数）

**欧拉函数**

欧拉函数表示在 $[1,n]$ 中与 $n$ 互质的数的个数，也就是在模 $n$ 域下的简化剩余系的大小

$$
\varphi ( n ) = \sum _ {i = 1} ^ {n} [\gcd(i, n) = 1]
$$

其中 $[\mathtt{expression}]$ 的含义是如果 $\mathtt{expression}$ 为真，$[\mathtt{expression}]$ 的值就是 $1$ ，否则为 $0$

当然，它也有更常见的形式

$$
\varphi ( x ) = x \prod _ { i = 1 } ^ { n } \left( 1 - \frac { 1 } { p _ { i } } \right)
$$

**约数个数函数**

$$
\tau ( n ) = \sum _ { k | n } 1
$$

**约数和函数**

$$
{ \sigma ( n ) = \sum _ { k | n } k }
$$

**除数函数**

奇怪的名字（
$$
\sigma _ { k } ( n ) = \sum _ { d | n } d ^ { k }
$$
显然地，

$$
\sigma _ { 1 } ( n ) = \sigma ( n ) \\ \sigma _ 0 ( n ) = \tau ( n )
$$

至于为什么要用 $\sigma$ ，其实 $\sigma$ 是 $\Sigma$ 的小写形式，如果写过 `MathJax` / `LaTeX`就知道吧（（

**莫比乌斯函数**

对于 $$n = p _ { 1 } ^ { c _ { 1 } } \times p _ { 2 } ^ { c _ { 2 } } \times \cdots \times p _ { m } ^ { c _ { m } }$$ ，有
$$
\mu ( n ) = \left\{ \begin{array} { l l } { 1 } & { n = 1 } \\ { ( - 1 ) ^ { m } } & { \prod _ { i = 1 } ^ { m } c _ { i } = 1} \\ { 0 } & { \text { otherwise } \left( k _ { i } > 1 \right) } \end{array} \right.
$$

#### 性质

1. 元函数与另外数论函数的卷积仍然为那个函数

$$
\begin{aligned}  ( f * e ) ( n ) &= \sum _ { d | n } f ( d ) e \left( \frac { n } { d } \right)  \\  \quad &= \sum _ { d | n } f ( d ) \left[ \frac { n } { d }  = 1 \right]  \\  &= \sum _ { d | n } f ( d ) [ n = d ] \\ &= f ( n )  \end{aligned}
$$

通过上面的东西我们就可以得出狄利克雷卷积的单位元为 $e$

2. $$\mu * I = e$$

$$
\begin{aligned} ( \mu * I ) ( n ) & = \sum _ { d | n } \mu ( d ) I ( \frac n d ) \\ & = \sum _  { d | n } \mu ( d )\end{aligned}
$$

首先，对于 $n=1$ 的情况显然 $( \mu * I ) ( 1 ) = 1 = e ( 1 )$

我们令 $n = p _ { 1 } ^ { c _ { 1 } } \times p _ { 2 } ^ { c _ { 2 } } \times \cdots\times p _ { m } ^ { c _ { m } } $ ，考虑它的因子 $d = p _ { 1 } ^ { x _ { 1 } } \times p _ { 2 } ^ { x _ { 2 } } \times \cdots\times p _ { m } ^ { x _ { m } }$

由于 $\mu(d)$ 中只有 $\prod _ {i=1}^m x_i=1 $ 的项对它有贡献，所以我们只要统计这个的个数就好了 =w=

注意到，对于 $d$ 的唯一分解形式，$x_i$ 表示 $p_i$ 取或不取，这就变成了一个组合计数问题..

令 $r = \sum _ { i = 1 } ^ m x _ i$，也就是 $x_1\to x_m$ 中 $x_i$ 为 $1$ 的数量，就有

$$
\sum _ { d | n } \mu ( d ) = \sum _ { r = 0 } ^ { m } \left( \begin{array} { l } { m } \\ { r } \end{array} \right) ( - 1 ) ^ { r } ( n \neq 1 )
$$

有组合数基础的同学都知道，上式中右边就是当 $x=1,y=-1$ 时的二项式定理，即

$$
\begin{aligned} \sum _ { d | n } \mu ( d ) & = \sum _ { r = 0 } ^ { m } \left( \begin{array} { l } { m } \\ { r } \end{array} \right) ( - 1 ) ^ { r }  \\ & = [1 + ( - 1 ) ] ^ m \\ & = 0\end{aligned}( n \neq 1 )
$$

## 莫比乌斯反演

### 定义及证明

对于数论函数 $f,g$ 满足

$$
f(n) = \sum _ {d | n} g(d)
$$

我们就可以通过莫比乌斯反演使用 $f$ 表示出 $g$，反演式子如下

$$
g ( n ) = \sum _ { d | n } \mu \left( \frac { n } { d } \right) f ( d ) = \sum _ { d | n } \mu ( d ) f \left( \frac { n } { d } \right)
$$

证明很简单......这里附上两种证明

证明 I :（通过卷积来证明）

$$
\begin{aligned} f ( n ) &= \sum _ { d | n } g ( d ) \\ &= \sum _ { d | n } g(d) \times I ( \frac n d )\end{aligned}
$$
这显然是一个卷积的形式，也就是

$$
\begin{aligned} f & = g * I \\ f * \mu &= g * I * \mu \\ &= g * ( I * \mu) \\ & = g * e = g \end{aligned}
$$
证明 II：

从右往左推，
$$
\begin{aligned} & \sum _ { d | n } \mu ( d ) f \left( \frac { n } { d } \right) \\ = & \sum _ { d | n } \mu ( d ) \sum _ { i | \frac { n } { d } } g ( i ) \\ = & \sum _ { i | n } g ( i ) \sum _ { k | \frac { n } { i } } \mu ( k ) \\ = & g ( n ) \end{aligned}
$$
故原式成立

### 几个常见的形式

$$
F ( n ) = \sum _ { n | d } f ( d ) \Rightarrow f ( n ) = \sum _ { n | d } \mu \left( \frac { d } { n } \right) F ( d )
$$

我们考虑把这个东西转化为带 $\sum \mu$ 的形式.....

令 $k = \frac d n$
$$
\begin{aligned} f ( n ) & = \sum _ { k = 1 } ^ { + \infty } \mu ( k ) F ( n k ) \\ & = \sum _ { k = 1 } ^ { + \infty } \mu ( k ) \sum _ { n k | t } f ( t ) \\&= \sum _ { n | t } f ( t ) \sum _ { k | \frac { t } { n } } \mu ( k ) \end{aligned}
$$
注意到我们这里有一个 $\sum _ { k | \frac { t } { n } } \mu ( k )$ 所以说当且仅当 $\frac t n =1$ 时，式子的值不为零，就得到了
$$
\sum _ { n | t } f ( t ) \sum _ { k | \frac { t } { n } } \mu ( k ) = f ( n )
$$

### 应用

1. 求

$$
\sum _ { i = 1 } ^ { a } \sum _ { j = 1 } ^ { b } [ g c d ( i , j ) = k ]
$$


我们令 $S(a,b)$ 表示上面的和式

令 $f(d)$ 表示 $\gcd(i,j)=d$ 时 $(i,j)$ 的对数，$F(d)$ 表示 $d|\gcd(i,j)$ 时 $(i,j)$ 的对数，则

$$
\begin{aligned} F ( d ) &= \sum _ { i = 1 } ^ { \left\lfloor \frac { n } { k } \right\rfloor } \sum _ { j = 1 } ^ { \left\lfloor \frac { m } { k } \right\rfloor } [ d | g c d ( i , j ) ] \\& = \sum _ { i = 1 } ^ { \left\lfloor \frac { n } { k } \right\rfloor } \sum _ { j = 1 } ^ { \left\lfloor \frac { m } { k } \right\rfloor } [ d | i \wedge d | j ] \\ & = \left\lfloor \frac { n } { k d } \right\rfloor \left\lfloor \frac { m } { k d } \right] \end{aligned}
$$

我们对上面这个式子反演一下，就有

$$
\begin{aligned} f ( d ) &= \sum _ { d | i } F ( i ) \mu \left( \frac { i } { d } \right) \\ & = \sum _ { d | i } \mu \left( \frac { i } { d } \right) \left\lfloor \frac { n } { k i } \right\rfloor \left\lfloor \frac { m } { k i } \right\rfloor \end{aligned}
$$

取 $d = 1$ ，有

$$
S ( n , m ) = f ( 1 ) = \sum _ { i = 1 } ^ { \min \left( \left\lfloor \frac { n } { k } | , \left\lfloor \frac { m } { k } \right\rfloor \right) \right.} \mu ( i ) \left\lfloor \frac { n } { k i } \right\rfloor \left\lfloor \frac { m } { k i } \right\rfloor
$$

后面的数论分块就可以做了.....
