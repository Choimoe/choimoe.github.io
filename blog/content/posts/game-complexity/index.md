+++
date = 2026-11-29
title = '热门小游戏的计算复杂性'
toc = true
readTime = true
tags = ['TCS','计算复杂性']
summary = '从倒水排序、2048到华容道，为什么热门小游戏在规模扩展后为何会变得计算困难'
showTags = true

+++

> 给定一个实例，回答是或否。输入规模记作 $n$

这是一个最基础的判定问题，对于 2048，判定问题是：给定棋盘和后续方块序列，能否做出目标块 $T$；对于推箱子，判定问题是：给定地图，是否存在一串移动，使所有箱子到达目标点。最短步数、最大得分等属于优化问题，通常可以改写为带有步数或分数阈值的判定问题。本文用这些类别讨论判定问题。

##  复杂性类别

下面的讨论通常采用尺寸可随输入增长的广义模型。棋盘大小、瓶子数、颜色数和目标值都属于输入。固定关卡的状态数有限，不参与渐近复杂性分类；例如原版 4×4 2048 是有限状态问题，而论文研究的是 $m\times n$ 棋盘上的 Make-T 游戏。

<details class="collapsible-answer"><summary>P/NP/PSPACE等问题类介绍</summary><div class="collapsible-answer-content">

P 是存在多项式时间算法的判定问题类。排序、最短路、2-SAT 和二分图匹配都属于 P。NP 是存在多项式时间验证算法的判定问题类：对于答案为是的实例，验证算法可以在多项式时间内检查给定的候选解。SAT 的候选解是一组变量赋值，哈密顿回路的候选解是一条经过所有顶点一次的路径。NP 不要求存在多项式时间的求解算法。已知 $P\subseteq NP$，$P=NP$ 是否成立尚未解决。

coNP 是补集属于 NP 的判定问题类。对于答案为否的实例，存在可在多项式时间内验证的证明。UNSAT、布尔公式是否为重言式、图是否不存在哈密顿回路都属于 coNP。SAT 是 NP-complete，UNSAT 是 coNP-complete。$NP=coNP$ 是否成立同样尚未解决。

NP-hard 指所有 NP 问题都能多项式归约到该问题。NP-hard 不要求问题本身属于 NP。旅行商问题的最优化版本是 NP-hard；其判定版本询问是否存在总长度不超过 $K$ 的环游，属于 NP-complete。NP-complete 同时要求问题属于 NP 且为 NP-hard。证明 NP-complete 通常分两步：给出多项式时间的验证算法，再从 SAT、3-SAT 等已知 NP-complete 问题构造多项式归约。

PSPACE 是可由多项式空间判定的问题类，其时间开销可以超过多项式。游戏允许反复移动、撤回和重置时，搜索树可能很深，但当前局面和搜索路径只占多项式空间。PSPACE-complete 要求问题属于 PSPACE，且所有 PSPACE 问题都能多项式归约到它。QBF、广义地理和 Nondeterministic Constraint Logic（NCL）是常见的 PSPACE-complete 问题。推箱子、华容道和一般 Mahjong Solitaire 的广义版本也属于这一类。

这些类别满足

$$
P\subseteq NP\subseteq PSPACE\subseteq EXPTIME.
$$

其中 P 是 EXPTIME 的真子集。P、NP、PSPACE 之间哪些包含是严格的，目前大多未知；PSPACE 与 EXPTIME 是否相等也没有解决。$P\ne NP$ 和 $NP\ne PSPACE$ 都是广泛接受但尚未证明的猜想。因此，NP-complete 和 PSPACE-complete 描述的是广义问题在标准复杂性分类中的位置。

| 问题                 | 问的是什么                                          | 类别            |
| -------------------- | --------------------------------------------------- | --------------- |
| SAT                  | 是否存在一组变量赋值，使布尔公式为真                | NP-complete     |
| UNSAT                | 布尔公式是否对任何赋值都不成立                      | coNP-complete   |
| 哈密顿回路           | 是否存在经过每个顶点恰好一次并回到起点的路径        | NP-complete     |
| 旅行商问题（判定版） | 是否存在总长度不超过 $K$ 的环游                     | NP-complete     |
| 子集和               | 能否选出一些整数，使和恰好为 $T$                    | NP-complete     |
| 3-Partition          | 能否把 $3m$ 个整数分成 $m$ 组，每组三个且和等于 $B$ | 强 NP-complete  |
| QBF                  | 量词交替出现的布尔公式是否为真                      | PSPACE-complete |
| 广义地理             | 两名玩家在有向图上轮流走，先手是否有必胜策略        | PSPACE-complete |
| NCL 边翻转           | 翻转带权有向图的边并保持入流约束，目标边能否翻转    | PSPACE-complete |

SAT 询问由变量和与、或、非组成的布尔公式是否有满足赋值。3-SAT 将每个子句限制为三个文字。3-Partition 是强 NP-complete：即使整数用一元编码给出，问题仍然困难，因此常用于证明俄罗斯方块、倒水排序等带容量约束的游戏。QBF 在 SAT 的基础上加入全称量词和存在量词，可表示带对手选择的公式，属于 PSPACE-complete。

归约记作 $A\le_p B$：$A$ 的每个实例都能在多项式时间内变换为 $B$ 的实例，且答案不变。若 $B$ 有多项式算法，则 $A$ 也有；若 $A$ 是 NP-hard，则 $B$ 也是 NP-hard。游戏证明中的 gadget 负责完成这种变换：变量 gadget 编码选择，导线传播选择，终点检查约束是否满足。正向和反向证明共同保证变换前后的答案一致。

</div></details>


| 游戏 | 主要结论 | 规约 |
|---|---|---|
| 倒色水 / 球排序 | NP-complete；两种颜色也成立 | 3-Partition |
| 彩球彩管（2025） | 最少步数 NP-hard | Feedback Arc Set |
| 2048 | 目标块大于 2048 时 NP-hard | 3-SAT |
| 2048（预知落子） | PSPACE-complete | Nondeterministic Constraint Logic |
| Bejeweled / Candy Crush | 主判定问题 NP-hard；固定步数版本 NP-complete | 1-in-3 SAT / 3-SAT |
| Flood-It | 颜色数 $c\ge3$ 时 NP-hard；$c=2$ 可多项式求解 | Shortest Common Supersequence |
| Mahjong Solitaire | 一般版 PSPACE-complete；带看牌版 NP-complete | 3-SAT |
| Shisen-Sho | NP-complete | Mahjong Solitaire |
| 魔方 | 最优复原 NP-complete | Promise Cubical Hamiltonian Path |
| 俄罗斯方块 | 离线最大消除行数等目标 NP-complete | 3-Partition |
| 推箱子 / 华容道 | PSPACE-complete | Nondeterministic Constraint Logic |

## 倒色水与球排序

倒水排序中，每支试管装有若干层彩色液体，另有若干空管。一次操作只能取某支试管最上层、颜色连续的一段液体，倒入另一支试管。目标状态是每支非空试管只含一种颜色。球排序把液体换成球，每次只能移动一支试管顶部的球，规则本质上就是栈的后进先出。

![倒水排序：Water Sort Puzzle 官方商店截图（IEC GLOBAL PTY LTD）](images/water.jpg)

论文把两种游戏统一成容量为 $h$、满瓶数为 $n$、空瓶数为 $k$ 的模型。球排序的判定问题是：能否通过移动顶球，使每支非空瓶单色；水排序的判定问题是：能否通过移动液体段达到同样状态。两种模型在可解性上等价。

![球排序与倒水排序的规则](images/water_rules_crop.png)

**定理.** 球排序和水排序即使只有两种颜色，也是 NP-complete。进一步，给定整数 $t$，判定是否存在长度不超过 $t$ 的排序序列也是 NP-complete。

**证明.** 从 3-Partition 归约。3-Partition 的输入是 $3m$ 个正整数 $a_1,\dots,a_{3m}$，总和为 $mB$，并且每个 $a_i$ 满足

$$
\frac{B}{4}<a_i<\frac{B}{2}.
$$

问题是：能否把它们分成 $m$ 组，每组恰好三个数，且每组和都等于 $B$。这个数值范围保证任何和为 $B$ 的组不能少于三个数，也不能多于三个数，因此“恰好三个”可以自动得到。

构造如下：

1. 每支瓶子的容量设为 $B$。
2. 对每个 $a_i$，造一支满瓶：上层是 $a_i$ 单位红色，下层是 $B-a_i$ 单位蓝色。
3. 额外提供一个空瓶。

![3-Partition 到倒水排序的构造](images/water_reduction_fig.png)

正向：如果 3-Partition 有解，就有一组三个数 $a_p+a_q+a_r=B$。把这三支瓶子的红色部分依次倒进空瓶。红色总量正好是 $B$，空瓶恰好装满，成为纯红瓶；三支原瓶剩下 $3B-B=2B$ 单位蓝色，正好可以重新装成两支满蓝瓶，并空出一支瓶子。用这个空瓶继续处理下一组。重复 $m$ 次，所有瓶子都变成纯红或纯蓝。

反向：设存在一个把局面排好的序列。考虑第一次打开某支双色瓶的红色部分。设前三个被打开的双色瓶对应的数字为 $a_p,a_q,a_r$，此时红色总数为

$$
\alpha=a_p+a_q+a_r.
$$

在红色被打开之前，所有双色瓶都占满容量，空瓶只有一个。红色瓶和蓝色瓶的数量必须同时满足容量守恒。若 $\alpha<B$，红色无法填满一个红瓶，剩余双色瓶也没有足够空位完成重新分配；若 $\alpha>B$，则超过单瓶容量。因此 $\alpha=B$，这三个数构成一组合法分组。

把这三支瓶去掉后，剩下的局面与规模更小的 3-Partition 实例同构，因此可以归纳。归纳到最后，所有 $3m$ 个数字都被分成 $m$ 组，每组三个且和为 $B$，原 3-Partition 有解。

两个方向都保持答案，构造规模是多项式的，所以倒水排序是 NP-hard。通关序列的长度是输入规模的多项式，可以作为证书验证，因此问题在 NP 中，最终得到 NP-complete。

**特殊情形.** 当每瓶容量为 2、颜色数为 $n$ 时，论文给出 $O(n)$ 算法。有两个以上空瓶时，所有实例都可解；只有一个空瓶时，也能在 $O(n)$ 时间判定并求最短解。这说明硬度来自容量、瓶数和颜色数共同增长，而不是“颜色多”这一项。

2025 年 Althaus 等人研究了更接近电视节目规则的彩球彩管游戏：每支管子有固定颜色，球最终进入同色管，只允许使用一支额外的无色管。他们从 Feedback Arc Set 归约，证明最小化移动次数是 NP-hard。这个版本与上面的容量模型不同，但同样把“分组选择”编码进了移动顺序。


## 2048

2048 中，玩家按上、下、左、右移动整盘方块；相同数值的相邻方块合并成两倍数值，并在空位生成一个新方块。目标是做出 2048 方块。论文研究的是把棋盘推广为 $m\times n$ 的 Make-T 游戏：给定初始棋盘和新方块序列，问能否最终做出指定的目标块 $T$。

![2048：2048 by Gabriele Cirulli 官方商店截图（Solebon LLC）](images/2048.jpg)

**定理.** 对任何固定的 $T>2048$，Make-T 是 NP-hard。证明来自 3-SAT。论文还给出近似困难性：最大方块、最大分数和最大步数都不容易近似。

另一个常见结论是：如果玩家可以预知电脑每次落子，并且要到达一个指定配置，则 2048-GAME 是 PSPACE-complete。若把允许步数 $k$ 作为参数，固定 $k$ 的判定可以在 $O(4^k n^2)$ 时间内完成，即固定参数可解。

**证明.** 从 3-SAT 归约。棋盘先铺一层按位置周期变化的底层图案。方块值取 2 的幂，使大多数相邻方块不相等。这个图案提供可移动的“轨道”，同时防止玩家在不该合并的地方意外合并。

![2048 的底层图案](images/2048_base.png)

变量 gadget 用六枚值为 2 的方块组成。玩家先向左拉一行，使 A 与 B 进入同一列，随后可以把这一列向下或向上移动。向下代表变量取真，向上代表变量取假。这个选择会改变后续行或列的相对位置，相当于把真假值写进棋盘几何结构。

![2048 的变量 gadget](images/2048_gadget.png)

文字 gadget 把变量 gadget 的垂直位移转换成对应子句行的水平位移。每个文字占三列、四行，分别对应它在一个子句中的位置。若变量取真，正文字所在行被移动；若取假，则通过取反文字的另一条路径移动。子句检查 gadget 排列在棋盘右侧，检查这个子句的三个文字中是否至少有一个被移动。

全部子句检查通过后，最后一个子句的检查 gadget 会移动终点行的两个 $T/2$ 方块，使它们相邻。只有这时，玩家才能把两个 $T/2$ 合并成目标块 $T$。若任一子句不满足，终点行不会被移动，两个 $T/2$ 就永远不会相邻。

![2048 的完整归约实例](images/2048_overview.png)

正向：若 3-SAT 有满足赋值，按每个变量的真假值操作对应 gadget，选择会沿文字 gadget 传播到所有相关子句。每个子句至少有一个文字为真，因此它的检查 gadget 成功移动终点行；所有子句通过后，两个 $T/2$ 合并，做出目标块。

反向：若玩家做出了目标块，最后一次关键合并之前，两个 $T/2$ 必须被移动到相邻位置。这要求所有子句检查 gadget 都已成功，而每个子句成功又要求对应三个文字中至少一个被激活。从变量 gadget 的移动方向读出真假赋值，就得到一组满足所有子句的赋值，因此 3-SAT 有解。

构造规模是 $\Theta((n+m)^2)$ 个棋盘格和 $\Theta(n+m)$ 个新方块，关于变量数 $n$ 和子句数 $m$ 是多项式，所以归约有效。Make-T 至少和 3-SAT 一样难，得到 NP-hardness。


## Bejeweled 与 Candy Crush 一类三消

三消游戏要求交换相邻宝石，形成三个或更多同色宝石的横排或竖排。消除后，上方的宝石下落，空位由新宝石补充，可能引发连锁消除。Bejeweled、Candy Crush、Shariki 等游戏规则不同，但共同结构是“交换—匹配—消除—下落”。

![三消：Candy Crush Saga 官方商店截图（King）](images/match3.jpg)

Gualà、Leucci 和 Natale 研究的核心问题 Q1 是：给定一个初始棋盘，是否存在一串交换，使得某个指定宝石被消除？同一构造还能回答能否达到给定分数、能否在 $k$ 步内达到分数、能否消除至少 $x$ 个宝石、能否至少进行 $x$ 个回合。

**定理.** 论文的主定理写的是 NP-hard：上述 Bejeweled 类判定问题是 NP-hard。Toby Walsh 的另一篇论文研究固定交换次数内达到给定分数的 Candy Crush 版本，从 3-SAT 归约，证明该版本是 NP-complete。两篇论文对“同时消除的下落顺序”和“分数如何计算”采用了不同的形式化方式。

**证明.** Gualà 等人的构造从 1-in-3 Positive 3SAT 出发。该问题要求每个三元子句恰好有一个文字为真。棋盘由三类部件构成：第一列是 sequencer，负责按固定顺序激活各个 gadget；中间是每个变量对应的 choice wire 和若干自动导线；右侧是子句列和终点宝石。

![三消归约的整体结构](images/match3_overview_crop.png)

sequencer 通过连续的三消让控制信号从上往下移动。轮到某个 gadget 时，玩家要么执行它，要么跳过它，然后 sequencer 继续前进。变量 gadget 的关键性质是：若变量 $x_i$ 被设为真，所有包含 $x_i$ 的子句列会下落 $\ell\equiv2\pmod 6$ 个格子；未包含 $x_i$ 的子句列则下落 6 的倍数。这个模 6 差异会在终点检查时保留下来。

![三消的 choice wire](images/match3_choicewire.png)

每个子句对应若干列，列中的宝石按位置编码文字的真假。玩家依次决定每个变量的真假，sequencer 把选择送到所有相关子句。如果子句恰好有一个文字为真，该子句列的总位移满足终点导线所需的模 6 条件；若一个都不真或多于一个真，位移就不对，终点导线无法接通。

正向：给定 1-in-3 SAT 的满足赋值，玩家按顺序激活或跳过每个 choice wire，使真假值与赋值一致。导线把每个变量的选择传播到相关子句，子句列得到正确的模 6 位移，终点导线接通，最终可以消除目标宝石。

反向：假设存在一条能消除目标宝石的操作序列。由于 sequencer 强制按变量顺序处理，玩家的有效选择可以读成一组赋值。目标宝石可达要求所有子句列都满足终点导线的模 6 条件，而该条件恰好对应每个子句恰好一个文字为真。于是这组赋值满足原公式，1-in-3 SAT 有解。

论文进一步说明，构造中的所有空白格都可以用不会产生意外匹配的交替宝石图案替换，因此归约只使用固定数量的颜色，并不依赖空棋盘这种不真实条件。


## Flood-It

Flood-It 从棋盘左上角的一块连通区域开始。玩家每次选择一种颜色，把当前连通区域整体改成该颜色；相邻且同色的区域会并入，连通块逐渐扩大。目标是用尽量少的步数让整块棋盘变成同一种颜色。Free-Flood-It 允许每步从任意位置开始 flooding。

![Flood-It：官方商店截图（AdMob, Inc.）](images/flood.jpg)

**定理.** 在 $n\times n$ 网格上，颜色数 $c\ge3$ 时，Flood-It 与 Free-Flood-It 的最少步数判定都是 NP-hard，判定版本为 NP-complete。当颜色数无界且棋盘高度至少为 3 时，问题仍然 NP-hard；高度为 2 时有多项式算法。颜色数 $c=2$ 的 Free-Flood-It 也在 P 中。

**证明.** 从最短公共超序列 SCS 归约。SCS 的输入是一组字符串，要求找出一个最短字符串，使每个输入串都是它的子序列。SCS 在二元字母表上已经是 NP-complete。

对每个输入字符串，构造一个同心的菱形：最外层到最内层依次记录字符串的字符。为了让相邻层颜色不同，在原字符串的每个字符后插入一个辅助字符。这样 flooding 时，只有按正确顺序选色，颜色波前才能逐层推进。

![Flood-It 的菱形与矩形 gadget](images/flood_diamond.png)

把若干菱形放到同一块背景棋盘上，再从左上角开始 flooding。一次选色相当于给公共超序列追加一个字符；只有当某个菱形的层序是选色序列的子序列时，这个菱形才会被完全吞并。因此，整块棋盘被 flood 完，等价于选色序列是所有输入字符串的公共超序列。

颜色数 $c\ge4$ 的证明更直接：用两种颜色表示原字母表，再用两种辅助颜色隔开相邻层。选色序列去掉辅助颜色后，就是原字符串的公共超序列。

颜色数 $c=3$ 的证明需要更精细的 gadget。论文先从一个二元字母表的 SCS 实例出发，把字符串改写成在每两个字符之间插入第三种颜色的形式，再用同心矩形“拱门”控制最短步数。最终得到 $2\ell+2$ 步的判定：棋盘能在 $2\ell+2$ 步内 flood 完，当且仅当原 SCS 有长度不超过 $\ell$ 的公共超序列。

![Flood-It 的完整棋盘构造](images/flood_page8.png)

正向：若 SCS 有长度不超过 $\ell$ 的公共超序列，就按超序列的字符顺序选色。每个菱形的层序都会作为子序列被覆盖，所有菱形最终被吞并；矩形 gadget 的额外步数也能按构造完成，于是整盘在 $2\ell+2$ 步内变成同色。

反向：若整盘在 $2\ell+2$ 步内被 flood 完，考虑前 $2\ell$ 步的颜色序列。去掉辅助颜色后，得到的字符串必须覆盖每个菱形的原字符串，否则该菱形的最内层仍会保留不同颜色，棋盘不可能同色。因此这串颜色是全部输入字符串的公共超序列，长度不超过 $\ell$，SCS 有解。

两个方向建立了一一对应，归约在多项式时间内完成，因此 Flood-It 是 NP-hard。给定的颜色序列可以作为证书在多项式时间内验证，判定版本属于 NP，最终得到 NP-complete。


## Mahjong Solitaire

Mahjong Solitaire 用麻将牌堆成多层图案，只有未被压住、且左右至少一侧没有相邻牌的牌才可点击；玩家必须把同组的两张牌成对拿走，目标是清空整个牌局。

![麻将：Mahjong Solitaire 官方商店截图（MobilityWare）](images/mahjong.jpg)

**定理.** 一般 Mahjong Solitaire 是 PSPACE-complete；允许看牌时是 NP-complete。de Bondt 进一步证明，即使只允许 $aab$ 和 $abb$ 两种三层孤立牌堆，带看牌的版本仍然是 NP-complete。

**证明.** 从 3-SAT 构造三层牌堆。每个变量 $x_i$ 对应一组牌堆，玩家在某个牌堆中选择先拿走哪一对，相当于给变量赋真或假。每个子句 $C_j$ 对应另一组牌堆，只有当子句中至少一个文字为真时，子句牌堆才能被释放。所有子句牌堆释放后，SAT 关键组的第一对牌才能被拿走，随后整个棋盘可以清空。

![三层牌堆构造](images/mahjong_stacks.png)

三层牌堆只允许两种可解模式：$aab$ 表示“先拿 $a$ 还是先拿 $b$”的选择，$abb$ 表示一个必须等待的阻塞。把这两种牌堆按逻辑结构排列，就能让变量选择逐层传播到子句。

正向：给定 3-SAT 的满足赋值，玩家按变量牌堆的两种模式操作，把真假值传给对应的文字牌堆。每个子句至少有一个文字为真，因此该子句的阻塞可以被解除。所有子句解除后，SAT 关键组的第一对牌可拿，剩余牌也能依次清空。

反向：若整个牌局能清空，SAT 关键组的第一对牌必然在最后阶段才被拿走。在此之前，每个变量牌堆必须已经做出选择，否则某些文字牌堆无法释放；每个子句也必须已经至少有一个真文字，否则该子句牌堆会阻塞 SAT 牌。从玩家的选择读出变量赋值，就得到满足原公式的赋值，3-SAT 有解。


## Shisen-Sho

Shisen-Sho（连连看）把牌局换成平面棋盘：两张同组牌如果可以用至多三条水平或竖直的自由线段连接，就可以消除。玩家仍然要把所有牌成对消完。

**定理.** Shisen-Sho 是 NP-complete；即使矩形棋盘只有 5 行，判定仍然 NP-complete。

**证明.** 从 Mahjong Solitaire 的带看牌三层牌堆版本归约。把 Mahjong Solitaire 的每个三层牌堆替换成一个 $5\times5$ 的超级牌块。超级牌块中的 $a$ 牌被周围的 $x,x',y,y',z,z'$ 牌保护，只有 $a$ 被移除后，其他牌才能连接；而 $a$ 要能被移除，又必须先解除它上方的 $z,z'$ 阻塞。

这样，平面连连看的连接规则就模拟了三维牌堆的上下遮挡。把超级牌块按 Mahjong 牌局的方式堆叠，Mahjong Solitaire 的每一步都能对应到 Shisen-Sho 中的一次成对消除；反过来，Shisen-Sho 中任何能清空牌局的序列，也能读出 Mahjong 牌堆的释放顺序。由于 Mahjong 的带看牌版本已经 NP-complete，Shisen-Sho 也是 NP-complete。

## 魔方

普通 $3\times3\times3$ 魔方通过旋转面或层来打乱和复原。论文研究 $n\times n\times n$ 魔方的最优解：给定一个打乱状态和整数 $k$，问能否在不超过 $k$ 次切片旋转内复原。也研究更简单的 $n\times n\times1$ Rubik's Square，它的每次操作是翻转一整行或一整列。

![魔方：Rubik's cube, CN II 实物照片（kaʁstn，Wikimedia Commons，CC BY-SA 3.0）](images/rubik.jpg)

**定理.** 最优复原 $n\times n\times n$ 魔方是 NP-complete，在切片转 90° 和任意 90° 倍数两种移动计数下都成立。Rubik's Square 的对应最优解问题也是 NP-complete。

**证明.** 从 Promise Cubical Hamiltonian Path 归约。输入是若干长度 $m$ 的二进制字符串 $l_1,\dots,l_n$，其中 $l_n$ 为全零串，问能否重新排列它们，使相邻字符串恰好相差一位。这等价于在一个立方体图中找一条经过所有顶点的哈密顿路径。

对每个字符串 $l_i$，构造一个置换 $a_i$：当 $l_i$ 的第 $j$ 位为 1 时，旋转第 $j$ 层；为 0 时不旋转。再构造

$$
b_i=(a_i)^{-1}\circ y_i\circ a_i,
$$

其中 $y_i$ 只翻转第 $i$ 行。由于各 $b_i$ 作用的方块集合互不相交，它们彼此可交换。整体打乱变换

$$
t=a_1\circ b_1\circ\cdots\circ b_n
$$

把这些局部选择叠加起来。

![b2 对 Rubik's Square 的逐步作用](images/rubik_b_moves.png)

论文证明：在构造出的状态 $C_b$ 中，某个方块顶面为蓝色，当且仅当它位于行 $r$、列 $c$，且 $l_r$ 的第 $|c|$ 位为 0。于是每一行贴纸的颜色直接显示一个二进制字符串。复原操作必须把这些行按汉明距离为 1 的顺序重新排列，才能让所有面单色。

![贴纸颜色编码二进制字符串](images/rubik_coloring.png)

正向：若输入字符串存在哈密顿路径，按路径顺序排列 $b_i$。由于 $b_i$ 可交换，$t$ 可以重写成相邻字符串之间的差：每对汉明距离为 1 的字符串只相差一个 $x_j$ 或 $x_j^{-1}$。因此 $t$ 能用 $2n-1$ 次切片旋转逆转，魔方在 $k=2n-1$ 步内复原。

反向：假设存在不超过 $k$ 步的复原序列。论文先证明每行必须被翻转奇数次，其他行翻转偶数次；再证明若两个字符串 $l_i,l_j$ 都在“只翻转一次”的集合中，它们之间的列操作数至少等于汉明距离。最后用计数论证：总步数至少为 $3n-1-|O|$，其中 $O$ 是只翻转一次的行集合。若总步数不超过 $k$，则 $|O|=n$，且相邻字符串恰好相差一位，得到哈密顿路径。

两个方向都保持答案，归约规模是多项式的，因此最优魔方复原是 NP-hard；同时解序列长度是多项式的，问题在 NP 中，最终得到 NP-complete。


## 俄罗斯方块

俄罗斯方块中，玩家依次接收七种四格骨牌，旋转并水平移动后让它们落下；填满一整行就消除，上方方块下落。论文研究离线版本：方块序列事先给定，玩家知道全部未来方块。目标可以是最大化消除行数、最大化放置块数、最大化一次消四行，或最小化最高占用格。

![俄罗斯方块：Tetris 官方商店截图（PlayStudios）](images/tetris.jpg)

**定理.** 离线俄罗斯方块的最大消除行数、最大放置块数、最大四行消除数、最小最高高度判定都是 NP-complete。最大放置块数和最大消除行数还具有很强的不可近似性。

**证明.** 从强 NP-complete 的 3-Partition 出发。棋盘高 $6T+22+O(s)$ 行，宽 $6s+3$ 列，其中 $s$ 是 3-Partition 中三数组的个数。前 $s$ 个六列宽的“桶”对应 $s$ 个组，最后三列构成“锁”。锁在方块序列结束前阻止任何整行被消除，迫使玩家先把所有数字方块放进桶中。

![俄罗斯方块的桶与锁](images/tetris_board.png)

每个数字 $a_i$ 对应三段骨牌序列：initiator（I, LG, Sq）、filler（LG, LS, LG, LG, Sq 重复 $a_i$ 次）和 terminator（Sq, Sq）。一个 initiator 把桶从标准状态推进到“过平”状态，filler 保持过平，terminator 再恢复到标准状态。若把一个数字的骨牌拆到两个桶，就会产生无法填满的凹口或“阳台”，后续骨牌无法进入，最终不能清空。

![不可填的桶](images/tetris_unfillable.png)

正向：若 3-Partition 有解，把每组三个数对应的所有骨牌放进同一个桶。因为三数之和为 $T$，三个数字的 filler 总高度相同，桶被填到统一高度。所有数字放完后，$s$ 个连续的 I 方块各填一个桶，使桶达到锁下方的统一高度。接着一个 RG 进入锁，触发前两行消除，最后 $3T/2+5$ 个 I 方块逐个填入锁，每次消四行，最终清空整盘。

反向：棋盘空白格总数恰好等于方块序列总格数，因此任何能清空的策略都不能把方块放到第 $6T+22$ 行以上，也不能浪费格子。锁只能由 RG 首先进入，所以在 RG 之前不能消除任何行，所有前置骨牌都必须进入桶。

论文随后证明每个数字的所有骨牌必须进入同一个桶：若拆开，桶中会出现不可填的凹口、孔洞、阳台或高度差，后续无论怎么放都无法补齐。因此每个桶对应一组数字。最后 $s$ 个 I 方块各桶放一个，要求每个桶恰有四个空格；这迫使三组数字的总高度相等，即每组和为 $T$。于是从清空策略可以读出 3-Partition 的解。

构造的棋盘和方块数都是输入规模的多项式，3-Partition 又是强 NP-complete 的，所以俄罗斯方块是 NP-hard。给定完整操作序列可以在多项式时间内模拟并验证，因此问题在 NP 中，得到 NP-complete。


## 推箱子

推箱子中，仓库工人可以在网格上行走，推动箱子；箱子只能推不能拉，目标是让所有箱子落到目标点。

![推箱子：Classical Sokoban+puzzle game 官方商店截图（三枝 徐）](images/sokoban.jpg)

**定理.** Sokoban 是 PSPACE-complete。

**证明.** 从 Nondeterministic Constraint Logic（NCL）归约。NCL 是一个带权有向图：每条边有权重 1 或 2，每个顶点要求入边权重之和至少为 2。一次移动是翻转一条边的方向，同时保持所有顶点的入流约束。判定某个目标边能否被翻转，或者能否从初始方向到达目标方向，是 PSPACE-complete 的。

| NCL 顶点 | 入流规则 | 游戏中的对应 |
|---|---|---|
| AND | 两条权重 1 的入边同时指向顶点，才允许权重 2 的边输出 | 两个箱子或车辆同时到位，才能打开一个通道 |
| OR | 至少一条权重 1 的入边指向顶点，就允许权重 2 的边输出 | 任一车辆移开，就能打开出口 |
| 可逆移动 | 翻转边方向后仍保持约束 | 玩家可以反复推拉、重置局部 gadget |
| 目标边 | 问指定边能否最终被翻转 | 问目标箱能否到达目标点或红车能否驶出 |

证明的核心是设计一组局部 gadget：导线负责传递“边已翻转”的信号，AND/OR 顶点负责组合信号，交叉 gadget 让两条路径在平面上互不干扰。把任意 NCL 图嵌入网格后，玩家在游戏中的移动就等价于 NCL 的状态转移。

正向：给定 NCL 的一条合法翻转序列，按 gadget 的局部规则移动对应箱子或车辆。每翻转一条边，就移动一个代表该边状态的箱子；AND/OR 顶点的约束由箱子位置和通道阻塞自动维持。最终目标边被翻转时，目标箱到达目标点或红车驶出出口。

反向：给定一条通关操作序列，记录每个 gadget 中箱子和车辆的状态变化。由于 gadget 被设计成只有两种稳定状态，每个有效移动都能映射为一次 NCL 边翻转；无效移动要么使箱子卡死，要么无法恢复 gadget 的稳定状态。于是通关序列对应一条合法的 NCL 翻转序列，原 NCL 问题有解。

NCL 的判定是 PSPACE-complete 的，归约在多项式时间内完成，因此 Sokoban 是 PSPACE-hard。同时，游戏状态可以用多项式空间存储，搜索树深度受状态数限制，所以问题在 PSPACE 中，最终得到 PSPACE-complete。


## 华容道

华容道把人物或车辆排成占格的滑块，滑块只能沿自身方向前后移动，目标是让指定滑块移动到出口。复杂性文献常把这一机制称为 Rush Hour；这里按中文习惯称华容道，下面的定理沿用论文中的 Rush Hour 模型。

![华容道：Unblock Me 官方商店截图（Kiragames Co., Ltd.）](images/rushhour.jpg)

**定理.** Rush Hour 是 PSPACE-complete。后续研究进一步证明，$1\times1$ 方块加固定障碍的 Rush Hour 变体仍然是 PSPACE-complete。

**证明.** 同样从 NCL 归约。车辆和通道被组织成可逆 gadget：车辆的位置表示一条边的方向，移动车辆等价于翻转边；AND/OR 顶点由通道和车辆的局部阻塞实现。给定 NCL 的合法翻转序列，可以按 gadget 的局部规则移动车辆，最终让红车驶出出口。

反过来，给定一条让红车驶出出口的操作序列，记录每个 gadget 中车辆的状态变化。由于 gadget 只有两种稳定状态，每个有效移动都能映射为一次 NCL 边翻转；无效移动会使通道锁死，无法恢复稳定状态。因此通关序列对应一条合法的 NCL 翻转序列。

游戏状态可以用多项式空间存储，搜索树深度受状态数限制，所以 Rush Hour 在 PSPACE 中；NCL 归约给出 PSPACE-hardness，最终得到 PSPACE-complete。

## 总结

游戏看起来规则简单，但一旦允许尺寸增长，机制上就能编码任意逻辑公式或组合结构。

从算法角度看，这种耦合正是 NP-hard 或 PSPACE-hard 证明所利用的结构。一个看似无害的选择，会在几十步后通过下落、位移、遮挡或容量守恒影响终点。

**参考文献**

- Ito 等，[Sorting Balls and Water: Equivalence and Computational Complexity](https://arxiv.org/abs/2202.09495)，Theoretical Computer Science 971 (2023).
- Althaus 等，[Sorting Colored Balls in Colored Tubes](https://doi.org/10.1609/socs.v18i1.35971)，SoCS 2025.
- Langerman & Uno，[Threes!, Fives, 1024!, and 2048 are Hard](https://arxiv.org/abs/1505.04274)，Theoretical Computer Science 715 (2018).
- Mehta，[2048 is (PSPACE) Hard, but Sometimes Easy](https://arxiv.org/abs/1408.6315).
- Gualà, Leucci & Natale，[Bejeweled, Candy Crush and other Match-Three Games are (NP-)Hard](https://arxiv.org/abs/1403.5830)，IEEE CIG 2014.
- Walsh，[Candy Crush is NP-hard](https://arxiv.org/abs/1403.1911).
- Arthur 等，[The Complexity of Flood Filling Games](https://arxiv.org/abs/1001.4420)，Theory of Computing Systems 56 (2015).
- Meeks & Scott，[Spanning Trees and the Complexity of Flood-Filling Games](https://arxiv.org/abs/1203.2538)，Theory of Computing Systems 54 (2014).
- de Bondt，[Solving Mahjong Solitaire boards with peeking](https://arxiv.org/abs/1203.6559).
- de Bondt，[Solving Shisen-Sho boards](https://arxiv.org/abs/2010.09014).
- Demaine, Eisenstat & Rudoy，[Solving the Rubik's Cube Optimally is NP-complete](https://arxiv.org/abs/1706.06708)，STACS 2018.
- Demaine, Hohenberger & Liben-Nowell，[Tetris is Hard, Even to Approximate](https://arxiv.org/abs/cs/0210020)，COCOON 2003.
- Culberson，[Sokoban is PSPACE-complete](https://doi.org/10.7939/r3jm23k33)，1997.
- Flake & Baum，[Rush Hour is PSPACE-complete](https://doi.org/10.1016/S0304-3975(01)00173-6)，Theoretical Computer Science 270 (2002).
- Hearn & Demaine，[PSPACE-completeness of sliding-block puzzles and other problems through the nondeterministic constraint logic model of computation](https://arxiv.org/abs/cs/0205005)，Theoretical Computer Science 343 (2005).
- Brunner 等，[1×1 Rush Hour with Fixed Blocks is PSPACE-complete](https://arxiv.org/abs/2003.09914)，FUN 2021.
