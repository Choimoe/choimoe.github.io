+++
date = 2024-09-12
title = '课设之外的 xv6 往事'
toc = true
readTime = true
tags = ['旧文','操作系统']
summary = '在执行 `lw a3,0(zero)` 产生 page fault 后，到 `panic()` 被调用这段时间发生了什么？'
showTags = true
+++

## `lw a3, 0(zero)`

在 MIT 6.S081 *Lab: System calls* 调试练习中，将 `kernel/syscall.c` 内读取系统调用号的语句 `num = p->trapframe->a7;` 修改为 `num = *(int *)0;`，GCC 编译器会在内核代码段生成如下 RV64I 指令：

```Assembly
00002683: lw a3, 0(zero)
```

按照 RISC-V 非特权规范，该指令属于 I-type 加载指令，32 位编码字段分布如下：

| **字段** | **imm[11:0] (31:20)** | **rs1 (19:15)**       | **funct3 (14:12)** | **rd (11:7)**        | **opcode (6:0)**   |
| -------- | --------------------- | --------------------- | ------------------ | -------------------- | ------------------ |
| 二进制值 | `000000000000` (0)    | `00000` (`x0`/`zero`) | `010` (`LW`)       | `01101` (`x13`/`a3`) | `0000011` (`LOAD`) |

该指令计算有效虚拟地址 $\text{VA} = \text{Reg}[x0] + \text{sext}(0) = \text{0x0}$，尝试从该地址读取 32 位整数并符号扩展至 64 位后写入寄存器 `a3`。指令执行时处理器处于监管者模式（Supervisor Mode, S-mode），分页硬件处于开启状态，`satp` 寄存器指向内核全局页表 `kernel_pagetable`。

xv6-riscv 采用 Sv39 三级分页方案。在 64 位虚拟地址中，仅使用低 39 位，高 25 位（63:39）必须与第 38 位保持一致（规范地址检查，Canonical Address Check）；Sv39 虚拟地址与页表项（PTE）格式如下：

```
Sv39 虚拟地址 (39-bit 有效位):
 38       30 29       21 20       12 11          0
+-----------+-----------+-----------+-------------+
|  VPN[2]   |  VPN[1]   |  VPN[0]   | Page Offset |
|  (9 bit)  |  (9 bit)  |  (9 bit)  |   (12 bit)  |
+-----------+-----------+-----------+-------------+

Sv39 页表项 PTE (64-bit):
 63    54 53        28 27        19 18        10 9   8 7 6 5 4 3 2 1 0
+--------+------------+------------+------------+-----+-+-+-+-+-+-+-+-+
|Reserved|   PPN[2]   |   PPN[1]   |   PPN[0]   | RSW |D|A|G|U|X|W|R|V|
+--------+------------+------------+------------+-----+-+-+-+-+-+-+-+-+
```

系统启动阶段，`kernel/vm.c` 中的 `kvmmake()` 构建了 `kernel_pagetable`，对物理内存与外设寄存器采用恒等映射（Direct Mapping）：

```C
// kernel/vm.c (xv6-riscv)
pagetable_t
kvmmake(void)
{
  pagetable_t kpgtbl = (pagetable_t) kalloc();
  memset(kpgtbl, 0, PGSIZE);

  // 外设 MMIO 映射
  kvmmap(kpgtbl, UART0, UART0, PGSIZE, PTE_R | PTE_W);         // 0x10000000
  kvmmap(kpgtbl, VIRTIO0, VIRTIO0, PGSIZE, PTE_R | PTE_W);     // 0x10001000
  kvmmap(kpgtbl, PLIC, PLIC, 0x4000000, PTE_R | PTE_W);        // 0x0c000000

  // 内核代码段（只读可执行，KERNBASE = 0x80000000）
  kvmmap(kpgtbl, KERNBASE, KERNBASE, (uint64)etext - KERNBASE, PTE_R | PTE_X);

  // 内核数据段与物理内存池（可读可写）
  kvmmap(kpgtbl, (uint64)etext, (uint64)etext, PHYSTOP - (uint64)etext, PTE_R | PTE_W);

  // 位于虚拟地址顶端的跳板页与内核栈（包含未映射的 Guard Page）
  kvmmap(kpgtbl, TRAMPOLINE, (uint64)trampoline, PGSIZE, PTE_R | PTE_X);
  proc_mapstacks(kpgtbl);

  return kpgtbl;
}
```

在 `kernel_pagetable` 中，最低的有效虚拟地址是 `PLIC`（`0x0c000000`），内核代码起始于 `0x80000000`，`[0x0, 0x0c000000)` 区间没有任何映射，L2 根页表的第 0 项有效位 `PTE_V = 0`。访问 `0x0` 必然触发 Load Page Fault。

- 相比于现代操作系统，xv6 的用户进程 ELF 代码段直接从虚拟地址 `0x0` 加载并映射，因此在 xv6 用户态读取 `*(int *)0` 不会触发缺页异常，而是合法读出程序首条指令。现代商业操作系统普遍将零页及低地址区间保留为不可访问的“黑洞”：Linux 通过内核参数 `vm.mmap_min_addr`（通常为 64 KiB）禁止非特权进程映射低地址，除用于捕获空指针解引用外，更重要的安全目的是防范内核空指针解引用提权漏洞（如经典的 CVE-2009-2692，攻击者在用户态 `mmap` 地址 `0x0` 放置伪造函数指针，诱使内核解引用执行）；macOS/Darwin 在 64 位 Mach-O 可执行文件中强制保留 4 GiB 的未映射 `__PAGEZERO` 段，同时用于拦截 64 位指针被错误截断为 32 位后的非法访问。
- xv6 内核直接复用物理地址作为内核虚拟地址（位于 Sv39 正半区 $[0, 2^{38})$），且用户页表中完全不映射内核代码与数据（仅映射 `TRAMPOLINE` 与 `TRAPFRAME` 两页）。传统 Linux 则将内核固定映射在规范地址高半区（如 x86-64 的 `0xffff888000000000` 起），早期允许用户页表共享内核高层页表项以减少切换 `CR3` 的 TLB 冲刷；但在 2018 年 Meltdown（CVE-2017-5754）侧信道漏洞披露后，Linux 引入了 KPTI（Kernel Page-Table Isolation），在用户页表中剥离绝大部分内核映射，仅保留极小的入口跳板页。

## QEMU

QEMU 系统级模拟默认采用 TCG（Tiny Code Generator）动态二进制翻译引擎，将目标架构（Guest, RISC-V）指令以基本块为单位实时翻译为宿主机（Host, 如 x86-64/ARM64）原生机器码执行，并以软件数据结构模拟 RISC-V MMU 的地址转换行为。

QEMU 使用声明式解码生成器 Decodetree（`target/riscv/insn32.decode`）解析 32 位 RISC-V 指令流。当翻译器在 `target/riscv/translate.c` 中扫描到 `lw a3, 0(zero)` 时，分发至 `target/riscv/insn_trans/trans_rvi.c.inc` 中的 `trans_lw()`：

```
trans_lw()
	-> gen_load(ctx, a, MO_TESL)
		-> tcg_gen_qemu_ld_tl(dest, addr, ctx->mem_idx, memop)
```

`tcg_gen_qemu_ld_tl()` 的关键参数之一是 `ctx->mem_idx`（MMU 索引）。在真实 CPU 中，硬件 TLB 表项通过特权级标签或 ASID 区分不同特权模式下的地址空间；QEMU 则将当前 CPU 的特权级以及影响访存权限的关键控制位（如 `sstatus.SUM` 允许 S-mode 访问 U-mode 页面、`sstatus.MXR` 允许读取仅可执行页面、`mstatus.MPRV` 借用低特权级访存）编码为一个整数 `mem_idx`，为每种组合维护独立的软件 TLB 数组。这使得 CPU 在特权级切换时无需清空软件 TLB，只需切换 `mem_idx` 即可。

### SoftMMU

若每条 Guest 访存指令都调用 C 函数遍历三级页表，模拟性能将急剧退化。QEMU 仿照硬件 TLB 设计了 `CPUTLB` 结构，每个表项 `CPUTLBEntry` 包含用于快速匹配的虚拟页号标签与地址转换偏移：

```C
// include/exec/tlb-common.h (核心字段示意)
typedef struct CPUTLBEntry {
    uintptr_t addr_read;   // 读权限匹配标签（高 bits 为 Guest VPN，低 bits 为标志位）
    uintptr_t addr_write;  // 写权限匹配标签
    uintptr_t addr_code;   // 执行权限匹配标签
    uintptr_t addend;      // Host HVA - Guest GVA 的差值
} CPUTLBEntry;
```

`tcg_gen_qemu_ld_tl()` 在 JIT 代码块（`TranslationBlock`, TB）中直接内联了一段极短的宿主机汇编作为**快路径（Fast Path）**：

1. 将目标虚拟地址 `addr`（`0x0`）按页大小右移并掩码，索引 `env->tlb_table[mem_idx]` 中对应的 `CPUTLBEntry`。
2. 保留 `addr` 的页号部分（清除页内低位，若跨页访问则额外检查对齐），与表项的 `addr_read` 做一次整数比较。
3. `addr_read` 的低 12 位页内偏移本恒为 0，QEMU 复用这些低位存放特殊状态标志（如 `TLB_INVALID_MASK` 无效标志、`TLB_MMIO` 外设寄存器标志、`TLB_WATCHPOINT` 调试监视点标志）。只要任意特殊标志置位，低位就不为 0，比较必然失败。
4. 若命中，直接计算 `*(int32_t *)(addr + entry->addend)` 完成内存加载。由于 `addend` 预先存为 $\text{HostVA}_{\text{page}} - \text{GuestVA}_{\text{page}}$，运行时省去了提取页内偏移再与宿主机页基址相加的额外算术指令。

与硬件辅助虚拟化（如 KVM 配合 Intel EPT、AMD NPT 或 RISC-V H-extension 的 G-stage Sv39x4 两阶段硬件页表翻译）相比，TCG SoftMMU 完全不依赖宿主机内核或硬件虚拟化扩展，牺牲了一定常数开销以换取跨架构模拟的通用性。

由于虚拟地址 `0x0` 在 `kernel_pagetable` 中从未映射，`CPUTLB` 的快路径比较必定失败（TLB Miss）。执行流跳转至位于 TB 尾部的慢路径桩代码，跳出 JIT 机器码并调用 `accel/tcg/cputlb.c` 中的 C 语言辅助函数（经由 `helper_ld*_mmu` / `probe_access_internal()` 进入 `tlb_fill()`）。

`tlb_fill()` 通过架构虚函数表指针 `cc->tcg_ops->tlb_fill` 回调至 `target/riscv/cpu_helper.c` 中的 **`riscv_cpu_tlb_fill()`**，后者调用 **`get_physical_address()`** 严格按照 RISC-V 特权规范（Sv39 地址翻译算法）执行软件页表漫游：

1. **检查分页模式与规范地址**：读取 `env->satp`，确认 `MODE == 8`（`VM_1_10_SV39`），校验虚拟地址 `0x0` 的 63:39 位全为 0（符合第 38 位符号扩展要求）。提取根页表物理页号 `base = (satp & SATP64_PPN) << 12`。
2. **三级遍历循环（`level = 2` 递减至 `0`）**：
   - 当 `level = 2` 时，提取 `VPN[2] = (0x0 >> 30) & 0x1ff = 0`。
   - 计算 L2 页表项物理地址 `pte_addr = base + 0 * 8`。
   - 在此步骤，QEMU 还会检查 `pte_addr` 是否违反物理内存保护（PMP, Physical Memory Protection）；若 PMP 拒绝访问页表本身，应触发 **Load Access Fault（编码 5）** 而非 Page Fault。
   - 调用 `address_space_ldq_le()` 从模拟物理内存中读取 64 位 `pte`。
3. **有效位与权限位校验**：
   - 读取到的 `kernel_pagetable[0]` 全为 `0`，即 `PTE_V == 0`（规范同时规定 `PTE_R == 0 && PTE_W == 1` 为非法保留组合）。
   - 校验失败，`get_physical_address()` 立即终止遍历并返回 `TRANSLATE_FAIL`。

若页表遍历成功，`get_physical_address()` 还会继续校验最终物理地址的 PMP 权限、大页对齐（Superpage Alignment）、`PTE_U` 与 `SUM` 组合权限以及 `A`（Accessed）/ `D`（Dirty）位更新，最终由 `riscv_cpu_tlb_fill()` 调用 `tlb_set_page()` 填充软件 TLB 并返回重试访存。在当前场景下，`TRANSLATE_FAIL` 使流程直接进入异常上报阶段。

## 异常

现代处理器体系结构要求同步异常满足精确异常（Precise Exception）语义：触发异常的指令（`lw a3, 0(zero)`）之前的所有指令均已完成并提交架构状态，故障指令及其后的所有指令均不产生架构可见的副作用，且异常程序计数器（`sepc`）必须准确指向故障指令本身。

在真实乱序超标量处理器中，精确异常通过重排序缓冲区（ROB, Reorder Buffer）实现：执行单元检测到缺页时仅在对应 ROB 表项打上异常标记，待该指令推进至 ROB 头部按序退休（Commit）时才统一冲刷流水线并触发异常。

而在动态二进制翻译器（QEMU TCG）中，面临的是另一维度的性能权衡：一个基本块（TB）可能包含数十条 Guest 指令，若每翻译一条 Guest 指令就附带生成一条宿主机存储指令来更新 `env->pc`，热路径的指令膨胀和内存写压力将极大拉低模拟速度。QEMU 采用**延迟状态重构**策略解决该问题：

1. **翻译期记录压缩元数据**：TCG 翻译每条 Guest 指令前插入一条虚拟伪指令 `tcg_gen_insn_start(pc, ...)`，在后端编译为宿主机机器码时，将每条 Guest 指令的 `pc` 与对应宿主机代码偏移量压缩编码（Delta Encoding）存入该 TB 的元数据区（`tb->tcg_buf`），而热路径机器码中不生成任何写 `env->pc` 的指令。
2. **异常期反查重构**：在 `target/riscv/cpu_helper.c` 中，`riscv_cpu_tlb_fill()` 检测到 `TRANSLATE_FAIL` 后调用 `raise_mmu_exception()` 记录异常类型与故障地址，随即调用 `riscv_raise_exception(env, cs->exception_index, retaddr)`：

```C
// target/riscv/cpu_helper.c (核心逻辑精简)
static void raise_mmu_exception(CPURISCVState *env, target_ulong address,
                                MMUAccessType access_type, ...)
{
    CPUState *cs = env_cpu(env);
    switch (access_type) {
    case MMU_INST_FETCH:
        cs->exception_index = RISCV_EXCP_INST_PAGE_FAULT;  // 12 (0xc)
        break;
    case MMU_DATA_LOAD:
        cs->exception_index = RISCV_EXCP_LOAD_PAGE_FAULT;  // 13 (0xd)
        break;
    case MMU_DATA_STORE:
        cs->exception_index = RISCV_EXCP_STORE_AMO_PAGE_FAULT; // 15 (0xf)
        break;
    }
    env->badaddr = address; // 0x0
}
```

参数 `retaddr` 由慢路径入口通过编译器内建函数 `__builtin_return_address(0)`（包装为 `GETPC()`）捕获，即慢路径函数在宿主机 JIT 代码中的返回地址。`riscv_raise_exception()` 调用 `cpu_loop_exit_restore(cs, retaddr)`，后者进入 `cpu_restore_state()`，根据 `retaddr` 定位所属 `TranslationBlock`，解码其元数据表（或在需要时局部重译该 TB），精准反推出引发异常的 Guest 指令地址（如 `0x80001c6c`）并写回 `env->pc`。

这一“常态零开销、异常时查表还原”的工程范式并非 QEMU 独有：JVM（HotSpot）与 V8 等现代语言运行时 JIT 编译器在实现异常栈回溯、Safepoint 垃圾回收及去优化（Deoptimization）时，同样通过维护编译期生成的 PC-to-Bytecode 映射表来避免在热循环中维护解释器状态。

完成 `env->pc` 恢复后，`cpu_loop_exit_restore()` 调用 C 标准库的非局部跳转函数 `siglongjmp(cpu->jmp_env, 1)`。由于当前执行栈深嵌于“C 主循环 $\to$ JIT 动态生成机器码 $\to$ SoftMMU 慢路径 C 函数”的混合栈帧中，若按常规函数返回，控制流会继续执行同一 TB 内 `lw` 之后的指令，破坏精确异常语义。`siglongjmp` 直接回退宿主机栈指针，一步返回至 `accel/tcg/cpu-exec.c` 中 `cpu_exec()` 顶层预先设置的 `sigsetjmp()` 锚点。

下一轮 `cpu_exec()` 循环立即进入 `cpu_handle_exception()`，检测到 `cpu->exception_index == 13`（`RISCV_EXCP_LOAD_PAGE_FAULT`），随即通过架构回调 `cc->tcg_ops->do_interrupt(cpu)` 分发给 `target/riscv/cpu_helper.c` 中的 **`riscv_cpu_do_interrupt()`**。

依据 RISC-V 特权架构规范，所有中断与异常在硬件上默认一律陷入最高特权级——机器模式（M-mode），入口为 `mtvec`。然而操作系统内核运行在 S-mode，若每次系统调用（`ecall`）或常规缺页异常都先陷入 M-mode 固件（如 OpenSBI），再由固件软件模拟转发给 S-mode，将引入两次冗余的特权级上下文切换。为此，RISC-V 引入了硬件**异常/中断委托寄存器 `medeleg` 与 `mideleg`**。

xv6 在机器启动初始化阶段（`kernel/start.c`）即配置了全量委托：

```C
// kernel/start.c (xv6-riscv)
// 将所有可委托的异常与中断委托给 S-mode
w_medeleg(0xffff);
w_mideleg(0xffff);
```

`medeleg` 的每一位对应一个同步异常编码（例如第 13 位对应 Load Page Fault；规范硬连线规定第 11 位 M-mode `ecall` 不可委托，写 1 无效）。当 `riscv_cpu_do_interrupt()` 执行时，检查当前特权级 `env->priv <= PRV_S` 且 `(env->medeleg >> 13) & 1 == 1`，判定该异常直接陷入 S-mode，随即原子执行以下硬件状态转移：

1. **写入 `scause`**：最高位（bit 63）置 `0` 表示同步异常，低位写入异常码 `13`（`0x000000000000000d`）。RISC-V 访存相关异常编码分类如下：

| **scause 编码（十进制 / 十六进制）** | **异常名称**             | **触发成因**                                    |
| ------------------------------------ | ------------------------ | ----------------------------------------------- |
| `1` / `0x1`                          | Instruction Access Fault | 取指触发 PMP 拒绝或总线/物理地址非法            |
| `5` / `0x5`                          | Load Access Fault        | 数据加载触发 PMP 拒绝或物理地址非法             |
| `7` / `0x7`                          | Store/AMO Access Fault   | 数据存储或原子操作触发 PMP 拒绝或总线错误       |
| `12` / `0xc`                         | Instruction Page Fault   | 取指页表翻译失败或缺少 `PTE_X` 权限             |
| `13` / `0xd`                         | Load Page Fault          | 加载页表翻译失败或缺少 `PTE_R` 权限（本例触发） |
| `15` / `0xf`                         | Store/AMO Page Fault     | 存储页表翻译失败或缺少 `PTE_W` / `PTE_D` 权限   |

1. **写入 `sepc`**：将精准恢复后的 `env->pc`（`lw a3, 0(zero)` 的虚拟地址）存入 `sepc`。
2. **写入 `stval`**：将 `env->badaddr`（`0x0`）写入 `stval`（Supervisor Trap Value）。规范中 `stval` 按异常类型承载辅助诊断信息：页错误/地址未对齐时记录故障虚拟地址；非法指令异常时记录故障指令编码；环境调用（`ecall`）时置 0。
3. **更新 `sstatus`**：
   - `SPP`（Supervisor Previous Privilege）置为 `1`，记录陷入前处于 S-mode；
   - `SPIE`（Supervisor Previous Interrupt Enable）保存陷入前的 `SIE` 值；
   - `SIE` 清零，硬件自动屏蔽 S-mode 全局中断，防止异常处理入口尚未保存现场即被外部中断嵌套打断。
4. **重定向 `pc` 至 `stvec`**：xv6 在内核态将 `stvec` 设置为 Direct 模式（低 2 位 `MODE = 00`），基址指向 `kernelvec`。`env->pc` 被更新为 `env->stvec & ~3`（注：若 `stvec` 配置为 Vectored 模式 `MODE = 01`，异步中断会跳转至 `BASE + 4 * cause`，但同步异常依旧固定跳转至 `BASE`）。

最后，`cpu->exception_index` 重置为 `-1`。`cpu_exec()` 进入下一轮循环，从 `kernelvec` 开始翻译执行，控制权正式移交 xv6 内核。

不同主流指令集架构在“异常发生瞬间硬件究竟做多少工作”这一问题上存在显著路线差异：

| **对比维度**          | **RISC-V (S-mode)**                                    | **ARM64 (AArch64, EL1)**                                     | **x86-64 (Ring 0)**                                          |
| --------------------- | ------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **硬件是否访存/压栈** | 否，绝不自动访存或改动通用寄存器                       | 否，绝不自动访存或改动通用寄存器                             | 是，硬件微码自动查询内存中的 IDT 与 TSS，并将 `SS`、`RSP`、`RFLAGS`、`CS`、`RIP` 及 Error Code 压入内核栈 |
| **栈指针处理**        | 保持 `sp` 不变，由软件通过 `sscratch` 自行决定是否切换 | 硬件自动将栈指针切换为 `SP_EL1`（具备独立特权级栈寄存器）    | 跨特权级时从 TSS `RSP0` 加载；同特权级可按 IDT 配置的 IST 切换应急栈 |
| **状态诊断寄存器**    | `scause`、`sepc`、`stval`、`sstatus`                   | `ESR_EL1`、`ELR_EL1`、`FAR_EL1`、`SPSR_EL1`                  | 错误码压栈、缺页地址存入 `CR2`、返回地址压栈                 |
| **入口向量分发**      | 单入口 `stvec`（或中断向量化偏移）                     | `VBAR_EL1` 16 槽位向量表（按异常来源特权级、栈指针选择及异常大类自动硬路由至不同偏移） | 256 项中断描述符表（IDT），每类异常/中断对应独立入口描述符   |

RISC-V 与 ARM64 均遵循精简硬件契约：异常陷入过程不触发任何内存读写，从而避免了硬件层面处理“压栈时再次触发缺页（Nested Fault）”的复杂微码状态机；代之以将上下文保存策略完全交由操作系统软件按需定制。

## trap

xv6-riscv 动态切换 `stvec` 寄存器：

- **用户态运行期（`stvec = TRAMPOLINE` 即 `uservec`）**：用户栈指针不可信（可能已溢出或指向非法地址），且当前 `satp` 指向不包含内核数据映射的用户页表。`kernel/trampoline.S` 中的 `uservec` 必须先通过 `csrrw a0, sscratch, a0` 获取当前进程的 `TRAPFRAME` 虚拟地址，将全部 31 个通用寄存器存入 `p->trapframe`，再切换 `satp` 至 `kernel_pagetable` 并加载内核栈指针。由于 `TRAMPOLINE` 页在用户页表与内核页表中映射到完全相同的最高虚拟地址，切换 `satp` 的下一条指令得以平滑连续执行。
- **内核态运行期（`stvec = kernelvec`）**：在 `usertrap()` 入口处，xv6 立即执行 `w_stvec((uint64)kernelvec)`；直至 `usertrapret()` 返回用户态前才将其切回 `TRAMPOLINE`。内核态陷入时，`satp` 与 `sp` 均处于可信状态，可直接原地复用。

处理器跳转至 `kernel/kernelvec.S` 中的 `kernelvec`（4 字节对齐以满足 `stvec` 基址规范）：

```Assembly
# kernel/kernelvec.S (xv6-riscv)
.globl kerneltrap
.globl kernelvec
.align 4
kernelvec:
        # 直接在当前内核栈上分配 256 字节帧空间
        addi sp, sp, -256

        # 仅保存 caller-saved 寄存器及 gp
        sd ra, 0(sp)
        # sd sp, 8(sp)
        sd gp, 16(sp)
        # 不保存 tp（存放当前 CPU 的 hartid）
        sd t0, 32(sp)
        sd t1, 40(sp)
        sd t2, 48(sp)
        sd a0, 72(sp)
        sd a1, 80(sp)
        ...
        sd a7, 128(sp)
        sd t3, 216(sp)
        sd t4, 224(sp)
        sd t5, 232(sp)
        sd t6, 240(sp)

        # 调用 C 语言内核陷阱处理程序
        call kerneltrap

        # 恢复寄存器（本次崩溃不会执行到此处）
        ld ra, 0(sp)
        # ld sp, 8(sp)
        ld gp, 16(sp)
        # 不恢复 tp，防止调度迁移后核心编号错乱
        ld t0, 32(sp)
        ...
        ld t6, 240(sp)

        addi sp, sp, 256
        sret
```


1. **依据 PSABI 省略 Callee-Saved 寄存器保存**：`kernelvec` 仅负责桥接至 C 函数 `kerneltrap()`。依据 RISC-V 过程调用标准（PSABI），`s0`–`s11` 属于被调者保存寄存器（Callee-Saved），只要 `kerneltrap()` 或其调用栈上的 C 函数使用了这些寄存器，GCC 会自动在函数序言与尾声中将其压栈和恢复。汇编入口只需保存调用者保存寄存器（`ra`、`t0`–`t6`、`a0`–`a7`）及 `gp`，减少了 12 次 64 位栈内存读写。
2. **多核迁移场景下 `tp` 寄存器的特殊处理**：xv6 将当前物理核编号（`hartid`）常驻于线程指针寄存器 `tp` 中，`cpuid()` 直接通过 `r_tp()` 读取它。若某次正常内核陷入是时钟中断，且 `kerneltrap()` 调用 `yield()` 触发进程切换，当前内核线程重新获得调度时可能运行在另一个 CPU 核心上。如果在返回阶段从栈中恢复了旧核心的 `tp`，该核心后续调用 `mycpu()` 将读取到错误的核心结构体，引发严重的数据竞争。作为对比，Linux RISC-V 内核将 `tp` 用于存储当前线程描述符指针 `struct task_struct *current`，该指针随线程跨核迁移而保持不变，因此 Linux 在核心切换时无需规避 `tp` 恢复，而将每核（Per-CPU）数据偏移通过其他机制索引。
3. **隐含的内核栈溢出边界风险**：`kernelvec` 假定当前内核栈仍有至少 256 字节可用空间。若内核发生深度递归导致内核栈触及 `proc_mapstacks()` 布置的未映射 Guard Page，`kernelvec` 第一条 `sd ra, 0(sp)` 便会再次触发 Store Page Fault，导致 `sp` 持续递减并陷入无限递归异常。相比之下，x86-64 架构可通过 TSS 的 IST（Interrupt Stack Table）为双重错误（`#DF`）绑定独立应急栈，Linux 在启用 `CONFIG_VMAP_STACK` 后亦通过独立异常栈捕获内核栈溢出并输出可读的 Oops 信息。

控制流随后进入 `kernel/trap.c` 的 `kerneltrap()`：

```C
// kernel/trap.c (xv6-riscv)
void
kerneltrap()
{
  int which_dev = 0;
  uint64 sepc = r_sepc();
  uint64 sstatus = r_sstatus();
  uint64 scause = r_scause();

  if((sstatus & SSTATUS_SPP) == 0)
    panic("kerneltrap: not from supervisor mode");
  if(intr_get() != 0)
    panic("kerneltrap: interrupts enabled");

  if((which_dev = devintr()) == 0){
    // 同步异常或未识别的中断源
    printf("scause=0x%lx sepc=0x%lx stval=0x%lx\n", scause, r_sepc(), r_stval());
    panic("kerneltrap");
  }

  // 若为时钟中断且当前存在运行中进程，主动让出 CPU
  if(which_dev == 2 && myproc() != 0)
    yield();

  // yield() 可能导致其他线程覆盖硬件 CSR，此处恢复当前陷入现场
  w_sepc(sepc);
  w_sstatus(sstatus);
}
```

按照顺序执行：

1. 硬件 CSR（`sepc`、`sstatus`、`scause`）属于每个 CPU 核心的共享资源而非每线程私有。函数入口立即将其读入当前内核栈局部变量，防止正常时钟中断路径调用 `yield()` 切换至其他线程后，其他线程的陷入与返回覆盖了原线程的 `sepc` 和 `sstatus`。
2. 验证 `sstatus & SSTATUS_SPP` 为 `1`（确保确实陷入自 S-mode，排查 `stvec` 配置错误），并验证 `intr_get()` 为 `0`（确保硬件已关闭 `SIE`，避免未受控的中断嵌套）。
3. `devintr()` 进行中断源甄别，检查 `scause`：
   - 若为 `0x8000000000000009L`（Supervisor External Interrupt），读取 PLIC 获取具体外设号（UART 或 VirtIO 磁盘）并分发处理，返回 `1`；
   - 若为时钟中断（支持 Sstc 扩展的新版 xv6-riscv 直接接收 `0x8000000000000005L` Supervisor Timer Interrupt；早期版本则经由 M-mode 时钟中断向 S-mode 注入 `0x8000000000000001L` Supervisor Software Interrupt），更新系统滴答计数并唤醒休眠进程，返回 `2`；
   - 本次 `scause = 0x000000000000000d`，最高位为 `0`（同步异常），不匹配任何异步中断，`devintr()` 返回 `0`。
4. 输出诊断信息，分支 `which_dev == 0` 执行，经串口输出故障快照并调用 `panic("kerneltrap")`：

```
scause=0x000000000000000d sepc=0x0000000080001c6c stval=0x0000000000000000
panic: kerneltrap
```

xv6 采取“内核态同步异常一律 `panic`”的极简策略，但在生产级通用操作系统（如 Linux）中，内核态触发 Page Fault 存在合法的可恢复场景，其处理逻辑（`arch/riscv/mm/fault.c:do_page_fault()`）要复杂得多：

| **场景类别**                                   | **Linux 内核处理方式**                                       | **xv6-riscv 对应设计**                                       |
| ---------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **内核读写用户态指针（如 `copy_from_user`）**  | 内核直接解引用用户虚拟地址（临时置 `sstatus.SUM = 1`）。若用户传入非法指针触发缺页，内核在编译期生成的异常修复表（`__ex_table`）中查找 `sepc`，找到对应修复入口（Fixup）并修改 `sepc` 跳转过去，向系统调用返回 `-EFAULT`，不触发崩溃。 | `copyin()`/`copyout()` 在软件中调用 `walkaddr()` 手动遍历用户页表将用户 VA 转为内核恒等映射的 PA 后再拷贝，从源头上避免了在内核态直接触发用户地址缺页。 |
| **内核 `vmalloc` 区域延迟页表同步 / 需求分页** | 某些架构下非连续内核内存区的顶层页目录项按需同步，缺页处理函数补齐页表项后直接 `sret` 重试原指令。 | `kernel_pagetable` 启动时静态全量映射所有物理内存，不存在内核态按需分页。 |
| **真正的内核空指针解引用或内存越界**           | 查无 `__ex_table` 项且地址不在合法 VMA 内，调用 `no_context()` $\to$ `die()` 打印 Oops 寄存器与调用栈回溯；若处于中断上下文或开启 `panic_on_oops`，最终触发 `panic()`。 | `devintr()` 返回 `0`，打印 `scause`/`sepc`/`stval` 后直接 `panic("kerneltrap")`。 |

## panic

`panic()` 实现在 `kernel/printf.c` 中，与 `kernel/uart.c` 的底层同步发送函数协同工作：

```C
// kernel/printf.c (xv6-riscv)
volatile int panicking = 0; // 正在输出崩溃信息（新版 xv6 引入）
volatile int panicked = 0;  // 已完成崩溃输出，冻结其他核心

void
panic(char *s)
{
  pr.locking = 0;
  panicking = 1;
  printf("panic: ");
  printf("%s\n", s);
  panicked = 1; // 冻结其他核心的 UART 输出
  for(;;)
    ;
}
```

```C
// kernel/uart.c (xv6-riscv 底层同步写字符)
void
uartputc_sync(int c)
{
  push_off();

  if(panicked){
    for(;;)
      ;
  }

  // 轮询 16550A UART 线路状态寄存器（LSR），等待发送保持寄存器空闲
  while((ReadReg(LSR) & LSR_TX_IDLE) == 0)
    ;
  WriteReg(THR, c);

  pop_off();
}
```

在多核（SMP）环境中，崩溃路径面临与正常业务路径截然不同的约束条件，上述代码通过三项机制保证崩溃现场的完整性：

1. **去锁化降级（`pr.locking = 0`）**：正常运行时，`printf()` 必须获取自旋锁 `pr.lock` 以避免多核日志字符交错。但崩溃可能恰恰发生在持有 `pr.lock` 的代码路径内部，或另一个已死锁的核心正持有 `pr.lock`。`panic()` 主动关闭锁保护，退化为无锁输出，防止系统在打印错误原因前发生二次死锁。
2. **轮询同步 I/O 绕过中断驱动**：普通控制台写入使用中断驱动的环形缓冲区（`uart_tx_buf`），依赖 UART 发送完成中断唤醒后续输出。然而进入 `kerneltrap()` 时 `sstatus.SIE` 已被硬件清零，中断处于关闭状态；`printf()` 底层调用的 `consputc()` $\to$ `uartputc_sync()` 直接轮询 16550A 控制器的 `LSR` 寄存器并写入 `THR`，完全不依赖中断子系统即可完成字符输出。
3. **多核输出冻结**：将全局标志 `panicked` 声明为 `volatile int`，防止编译器在优化其他核心的检查循环时将该变量缓存在寄存器中。一旦崩溃核心置 `panicked = 1`，其余仍在运行的核心只要尝试打印任何字符，就会在 `uartputc_sync()` 中进入无限循环原地冻结，确保串口终端最后定格在事故现场。

在 Linux 内核（`kernel/panic.c`）中可以看到同一思想的工业级演进：Linux 触发 `panic()` 时会先通过核间中断（IPI）调用 `smp_send_stop()` 强制其余 CPU 停机，置位 `oops_in_progress` / `bust_spinlocks(1)` 绕过控制台锁并切换至原子的同步输出模式（`nbcon`），若配置了 `kdump` 则进一步通过 `kexec` 引导独立的捕获内核将崩溃内存转储至磁盘。

`panic()` 末尾的 `for(;;);` 被编译为单条无条件自跳转指令 `j .`（即 `jal zero, 0`，机器码 `0x0000006f`）。由于内核未向 QEMU `virt` 机器的电源管理外设（SiFive Test Finisher，物理地址 `0x100000`，写入 `0x5555` 触发正常关机）发起关机请求，也未执行处理器休眠指令，QEMU 并不会停止仿真。

在 `accel/tcg/cpu-exec.c` 的主循环中，TCG 将这条 `j .` 翻译为一个独立的基本块（TB），并应用 **TB Chaining（翻译块链接）** 优化：常规执行时，每结束一个 TB 都需要退出至 C 函数 `cpu_exec()` 查询跳转表以定位下一个 TB；为了消除该上下文开销，QEMU 在首次定位后继 TB 后，通过 `tb_add_jump()` 直接动态修补前驱 TB 尾部的宿主机机器码，将其改为直达后继 TB 入口的原生跳转指令。对于 `for(;;);`，其后继 TB 正是自身，宿主机机器码形成一个紧凑的**自链接死循环**。

结果是：执行该 vCPU 的宿主机线程将以接近原生硬件的速度高速空转，占满宿主机一个物理核的 100% CPU 利用率。该线程之所以仍能响应外部事件（如用户在终端按下 `Ctrl-A X` 终止 QEMU、宿主机定时器到期或 GDB 调试器发出中断），是因为每个 TB 的序言（Prologue）中都插入了一条轻量级检查指令，用于检测 `cpu->neg.icount_decr.u16.high` 标志位；当外部 I/O 线程异步调用 `cpu_exit()` 将该标志置为负数时，TB 序言条件跳转生效，控制流退出自链接环返回 `cpu_exec()` 处理异步事件队列。

对比标准操作系统的空闲或停机循环写法：

```C
for (;;) {
    asm volatile("wfi"); // Wait For Interrupt
}
```

当 QEMU 翻译执行 RISC-V 的 `wfi` 指令时，会调用 `helper_wfi()`（位于 `target/riscv/op_helper.c`）将 `cs->halted = 1` 并退出当前执行循环。随后 vCPU 线程在条件变量上调用 `qemu_cond_wait()` 主动挂起，交出宿主机 CPU 时间片，使宿主机 CPU 占用率降至接近 0%。

------

贯穿一条空指针加载指令的完整生命周期，RISC-V、QEMU 与 xv6 在软硬件分层协作中体现了四项具有普适价值的系统架构原则：

1. **以冷路径复杂度换取热路径吞吐量**：QEMU 在 SoftMMU 中采用快慢路径分离架构，利用 `addend` 偏移和低位标志复用将 99% 以上的 TLB 命中访存压缩为数条内联宿主机指令；同时在动态二进制翻译中引入 TB Chaining 消除基本块间调度开销，并通过压缩元数据表配合延迟 PC 恢复（Lazy PC Restoration）与 `siglongjmp` 逃逸，在不向热路径注入任何 PC 更新指令的前提下严格满足了体系结构的精确异常语义。
2. **安全**：xv6 将内核态与用户态陷阱严格分轨，在用户页表中隔离绝大部分内核映射以缩减攻击面；在跨空间数据拷贝中采用 `walkaddr()` 软件查表替代内核态直接解引用用户指针，以轻微的拷贝开销换取了内核态异常处理器的极度简洁（免除了 Linux `__ex_table` 机制的复杂度）。以及用户态缺页仅限于独立地址空间沙箱，终止进程即可隔离影响；内核态未预期同步异常意味着内核全局不变量已被破坏，必须立即 `panic()` 停机以防止损坏状态持久化至磁盘文件系统。同时，崩溃路径必须放弃对正常运行时基础设施（自旋锁、中断驱动 I/O）的依赖，主动降级为无锁轮询同步输出并冻结并发核心，从而在极端故障条件下最大限度保全可观测的诊断现场。
