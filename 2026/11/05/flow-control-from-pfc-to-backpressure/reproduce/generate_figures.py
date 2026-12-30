#!/usr/bin/env python3
"""Regenerate all original diagrams and theoretical CSVs. Python 3.10+, stdlib only.

Run from anywhere; paths resolve relative to this script. SVGs inherit the blog's
existing theme variables. No external images, fonts, or measured results are used.
"""
from __future__ import annotations
import csv
import html
import json
from pathlib import Path
from typing import Iterable

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
OUT = ROOT / 'source' / '_visuals' / 'flow-control'
OUT.mkdir(parents=True, exist_ok=True)
BLUE, TEAL, AMBER, RED = ('--chart-blue', '--chart-teal', '--chart-amber', '--chart-red')
INK, SUB, MUTED, DIV = '--text-primary', '--text-secondary', '--text-muted', '--divider'
metadata: list[dict] = []

def esc(s: object) -> str:
    return html.escape(str(s), quote=True)

def var(c: str) -> str:
    return f'var({c})' if c.startswith('--') else c

class Diagram:
    def __init__(self, name: str, title: str, subtitle: str, h: int = 480):
        self.name, self.title, self.h = name, title, h
        self.p: list[str] = []
        defs = ''.join(f'<marker id="fc-{name}-{k}" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8Z" fill="{var(c)}"/></marker>' for k,c in [('b',BLUE),('t',TEAL),('a',AMBER),('r',RED),('s',SUB)])
        self.p.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" role="img" aria-label="{esc(title+"。"+subtitle)}" font-family="system-ui, -apple-system, Segoe UI, Noto Sans CJK SC, sans-serif"><title>{esc(title)}</title><desc>{esc(subtitle)}</desc><defs>{defs}</defs>')
        self.text(30, 40, title, 26, weight=650)
        self.text(30, 73, subtitle, 17, SUB)
    def text(self, x: float, y: float, s: str, size: float=20, color: str=INK, anchor: str='start', weight: int=400):
        self.p.append(f'<text x="{x:g}" y="{y:g}" font-size="{size:g}" fill="{var(color)}" text-anchor="{anchor}" font-weight="{weight}">{esc(s)}</text>')
    def lines(self, x: float, y: float, lines: Iterable[str], size: float=20, color: str=INK, anchor: str='start', gap: float=29, weight:int=400):
        for i,s in enumerate(lines): self.text(x,y+i*gap,s,size,color,anchor,weight)
    def rect(self,x,y,w,h,fill='--surface-soft',stroke=DIV,rx=3,sw=1.5,opacity=None):
        op = f' fill-opacity="{opacity}"' if opacity is not None else ''
        self.p.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx:g}" fill="{var(fill)}" stroke="{var(stroke)}" stroke-width="{sw}"{op}/>')
    def line(self,x1,y1,x2,y2,color=SUB,sw=2,dash=''):
        ds=f' stroke-dasharray="{dash}"' if dash else ''
        self.p.append(f'<path d="M{x1:g} {y1:g}L{x2:g} {y2:g}" fill="none" stroke="{var(color)}" stroke-width="{sw}"{ds}/>')
    def path(self, d, color=SUB, sw=2, dash='', arrow=False):
        k={BLUE:'b',TEAL:'t',AMBER:'a',RED:'r',SUB:'s'}.get(color,'s')
        ar=f' marker-end="url(#fc-{self.name}-{k})"' if arrow else ''
        ds=f' stroke-dasharray="{dash}"' if dash else ''
        self.p.append(f'<path d="{d}" fill="none" stroke="{var(color)}" stroke-width="{sw}" stroke-linejoin="round"{ds}{ar}/>')
    def arrow(self,x1,y1,x2,y2,color=BLUE,dash=''):
        self.path(f'M{x1:g} {y1:g}L{x2:g} {y2:g}',color,2.4,dash,True)
    def circle(self,x,y,r=5,color=BLUE):
        self.p.append(f'<circle cx="{x:g}" cy="{y:g}" r="{r}" fill="{var(color)}"/>')
    def box(self,x,y,w,h,title,body=(),color=BLUE):
        self.rect(x,y,w,h,stroke=color)
        self.text(x+w/2,y+34,title,21,color,'middle',600)
        self.lines(x+w/2,y+65,body,18,SUB,'middle',26)
    def save(self):
        self.p.append('</svg>')
        s=''.join(self.p)
        assert len(s.encode()) < 200000, self.name
        (OUT/f'{self.name}.svg').write_text(s, encoding='utf-8')
        metadata.append({'file':f'{self.name}.svg','title':self.title,'viewBox':f'0 0 900 {self.h}','type':'theoretical' if self.name in ['fig04_headroom_theory','fig09_credit_window'] else 'schematic'})

# 1. Scope of control: local interfaces, adjacent links, end-to-end feedback.
d=Diagram('fig01_scope','流控沿整条路径分布','控制范围不同：片内接口、相邻链路、端到端。',480)
for x,w,t,b in [(30,125,'主机 A',['内存 / 软件']),(200,135,'NIC A',['DMA / 队列','ready / valid']),(380,140,'交换机',['共享缓冲','调度 / 标记']),(565,135,'NIC B',['DMA / 队列','ready / valid']),(745,125,'主机 B',['内存 / 软件'])]:
    d.box(x,110,w,140,t,b)
for a,b in [(155,200),(335,380),(520,565),(700,745)]: d.arrow(a+4,172,b-6,172)
d.lines(177,277,['PCIe','credit'],18,BLUE,'middle',24); d.lines(723,277,['PCIe','credit'],18,BLUE,'middle',24)
d.path('M450 254V308H267V257',AMBER,2.4,'7 5',arrow=True)
d.text(360,295,'PFC / PAUSE',17,AMBER,'middle')
d.path('M632 254V355H480V254',AMBER,2.4,'7 5',arrow=True)
d.text(545,342,'PFC / PAUSE',17,AMBER,'middle')
d.text(450,391,'链路级暂停：相邻设备之间，每一跳分别处理',19,SUB,'middle')
d.arrow(808,439,92,439,BLUE,'7 5'); d.text(450,427,'端到端：TCP 窗口 / RDMA 资源反馈 / 拥塞控制',19,BLUE,'middle')
d.save()

# 2. Pause all priorities vs a single PFC priority.
d=Diagram('fig02_pause_pfc','PAUSE 与 PFC：暂停粒度的差别','请求从 B 返回 A；影响的是 A → B 的相应数据发送。',480)
for row,label,y in [(0,'PAUSE',160),(1,'PFC',290)]:
    d.text(30,y+35,label,24,INK,weight=650)
    for i in range(8):
        x=170+i*86
        stop=(row==0 or i==3)
        c=RED if stop else TEAL
        d.rect(x,y,72,78,stroke=c,fill=c,opacity=.09)
        d.text(x+36,y+29,f'P{i}',20,c,'middle',600)
        d.text(x+36,y+59,'停' if stop else '可发',19,c,'middle')
d.text(170,139,'同一条输出链路上的 8 个优先级',19,SUB)
d.text(170,264,'示例仅暂停 P3；其他优先级仍可发送',19,SUB)
d.rect(170,393,674,50,stroke=AMBER)
d.text(507,425,'P3 可以包含多个 QP：它们会一起受暂停影响',20,AMBER,'middle')
d.save()

# 3. Stop delay timeline and buffer thresholds.
d=Diagram('fig03_stop_delay','暂停请求发出后，仍需接住在途数据','从触发 XOFF 到最后一批数据抵达，要给接收端留多少空间？',580)
d.text(185,120,'发送端 A',21,BLUE,'middle',600);d.text(610,120,'接收端 B',21,TEAL,'middle',600)
d.arrow(185,140,185,390,SUB);d.arrow(610,140,610,390,SUB)
d.text(65,175,'时间',18,SUB)
d.circle(610,166,5,RED);d.text(633,172,'XOFF 触发',19,RED)
d.arrow(602,172,193,240,AMBER,'7 5');d.text(405,153,'暂停请求向上游传递',19,AMBER,'middle')
d.lines(45,250,['接收请求','响应暂停'],18,SUB,gap=26)
for y in [155,190,225]: d.arrow(193,y,602,y+125,BLUE)
d.text(375,365,'先前发出的数据仍在抵达',18,BLUE,'middle')
d.circle(610,352,5,RED);d.text(633,359,'最后一批抵达',19,RED)
d.line(790,166,790,352,RED,2); d.line(780,166,800,166,RED);d.line(780,352,800,352,RED)
d.text(806,264,'Tstop',19,RED)
d.text(30,439,'缓冲占用',20,INK,weight=600)
d.rect(160,418,630,54,rx=5)
d.rect(160,418,400,54,fill=BLUE,stroke=BLUE,rx=4,opacity=.14)
d.rect(560,418,230,54,fill=AMBER,stroke=AMBER,rx=4,opacity=.15)
d.text(295,452,'已占用 / 常规缓冲',19,BLUE,'middle');d.text(675,452,'headroom',20,AMBER,'middle')
d.line(430,409,430,481,TEAL);d.line(560,409,560,481,RED);d.text(430,510,'XON',18,TEAL,'middle');d.text(560,510,'XOFF',18,RED,'middle');d.text(790,510,'容量边界',18,SUB,'middle')
d.text(450,550,'缓冲分区示意。占用量降到较低的 XON 阈值时，通知上游恢复发送。',17,SUB,'middle')
d.save()

# 4. Theoretical headroom curves and CSV.
head=[]
for rate in [100,200,400,800]:
    for k in range(81):
        t=k*.05; b=rate*1e9/8*t*1e-6
        head.append({'rate_gbps':rate,'stop_delay_us':round(t,2),'headroom_bytes':round(b,6),'headroom_kib':round(b/1024,8)})
with (HERE/'headroom_theory.csv').open('w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=list(head[0]));w.writeheader();w.writerows(head)
d=Diagram('fig04_headroom_theory','反馈越慢，预留空间越大','理论计算：H = R × T；不排空，不含额外裕量。',565)
x0,y0,pw,ph=90,455,620,330
X=lambda t:x0+t/4*pw
Y=lambda h:y0-h/400*ph
for v in [0,100,200,300,400]:
    d.line(x0,Y(v),x0+pw,Y(v),DIV,1);d.text(73,Y(v)+6,str(v),18,SUB,'end')
for t in [0,1,2,3,4]:
    d.line(X(t),448,X(t),455,SUB,1.4);d.text(X(t),483,str(t),18,SUB,'middle')
d.line(x0,125,x0,455,SUB);d.line(x0,455,710,455,SUB)
d.text(90,110,'所需缓冲 / KiB',19,SUB);d.text(400,522,'停止生效时间 T / μs',20,SUB,'middle')
for r,c,dash in [(100,TEAL,'2 5'),(200,AMBER,'8 5'),(400,BLUE,''),(800,RED,'12 4 2 4')]:
    d.path(f'M{X(0)} {Y(0)}L{X(4)} {Y(r*4*125/1024)}',c,3,dash)
    d.text(735,Y(r*4*125/1024)+6,f'{r} Gb/s',19,c)
h = next(row['headroom_kib'] for row in head if row['rate_gbps'] == 400 and row['stop_delay_us'] == 2)
d.line(X(2), Y(h), X(2), y0, SUB, 1.5, '4 4')
d.circle(X(2), Y(h), 8, BLUE)
d.path(f'M{X(2)+4} {Y(h)-10}L443 314', BLUE, 1.5)
d.text(454, 315, f'2 μs → {h:.1f} KiB', 19, BLUE, weight=600)
d.save()

# 5. Victim flow and backpressure propagation.
d=Diagram('fig05_hol','同一优先级的业务，可能一起被按下暂停','A 的目的方向拥塞；B 的目的方向空闲，但共享上游暂停边界。',570)
d.box(30,143,170,155,'上游发送者',['流 A → 目的 A','流 B → 目的 B','两者均用 P3'])
d.box(345,163,190,115,'交换机',['按目的地转发'])
d.box(680,115,185,90,'目的 A',['输出拥塞'],RED)
d.box(680,270,185,90,'目的 B',['输出空闲'],TEAL)
d.arrow(205,201,338,201,BLUE);d.text(270,187,'共享 P3',18,SUB,'middle')
d.arrow(338,252,205,252,AMBER,'7 5');d.text(270,283,'PFC：停 P3',18,AMBER,'middle')
d.path('M535 192H605V160H673',RED,2.4,arrow=True)
d.path('M535 249H605V315H673',TEAL,2.4,arrow=True)
d.text(575,145,'流 A',18,RED);d.text(575,348,'流 B 也被上游暂停',18,TEAL,'middle')
d.line(30,398,870,398,DIV)
d.text(30,434,'拥塞可能继续向上游传播',21,INK,weight=600)
for x,t in [(65,'更上游'),(355,'上游队列'),(645,'拥塞处')]:d.rect(x,460,170,62,stroke=AMBER);d.text(x+85,498,t,20,AMBER,'middle')
d.arrow(640,490,530,490,AMBER,'7 5');d.arrow(350,490,240,490,AMBER,'7 5')
d.text(450,552,'队列各自积压，各自生成新的暂停请求；并非原帧被逐跳转发。',17,SUB,'middle')
d.save()

# 6. DCQCN sequence.
d=Diagram('fig06_dcqcn','ECN → CNP → 源端调速','拥塞标记、反馈消息、控制算法，是三个不同环节。',570)
for x,t,sub,c in [(140,'发送端 RP','Reaction Point',BLUE),(450,'交换机 CP','Congestion Point',AMBER),(760,'接收端 NP','Notification Point',TEAL)]:
    d.text(x,122,t,22,c,'middle',600);d.text(x,149,sub,17,SUB,'middle');d.line(x,167,x,495,DIV,2,'6 6')
d.arrow(148,207,442,238,BLUE);d.text(290,199,'① 发送 RoCEv2 数据',18,BLUE,'middle')
d.rect(362,248,176,54,stroke=AMBER);d.text(450,281,'② 拥塞时标 CE',18,AMBER,'middle')
d.arrow(458,315,752,345,TEAL);d.text(650,303,'③ 转发带 CE 标记的包',18,TEAL,'middle')
d.arrow(752,385,148,430,RED,'7 5');d.text(445,384,'④ 接收端返回 CNP（可限制反馈频率）',19,RED,'middle')
d.rect(42,449,196,57,stroke=BLUE);d.text(140,484,'⑤ 更新发送速率',19,BLUE,'middle')
d.text(450,547,'PFC 不在这条端到端反馈链里；它可以作为独立的逐跳保护机制同时运行。',17,SUB,'middle')
d.save()

# 7. Signals comparison.
d=Diagram('fig07_signals','拥塞控制可以观察不同信号','一条流遇到了拥塞，源端从哪里得知？',520)
d.line(30, 102, 870, 102, INK, 1.8)
for x, t in zip([38, 178, 468, 683], ['机制','主要信号','反馈到源端','需要处理的条件']):
    d.text(x, 139, t, 19, INK, weight=600)
d.line(30, 159, 870, 159, SUB, 1.3)
rows = [('DCQCN', 'ECN / CE 标记', '接收端 CNP', '标记与反馈时延'),
        ('QCN', '二层拥塞通知', '拥塞点通知源端', '域内端点支持'),
        ('TIMELY', 'RTT 及其变化', '时延测量反馈', '测时精度与噪声'),
        ('HPCC', '带内遥测 INT', '更细的负载信息', '设备与报文支持')]
for i, (name, signal, feedback, cost) in enumerate(rows):
    y = 206 + i * 68
    d.text(38, y, name, 20, INK, weight=600)
    d.text(178, y, signal, 19)
    d.text(468, y, feedback, 19)
    d.text(683, y, cost, 18, SUB)
d.line(30, 445, 870, 445, INK, 1.8)
d.text(30, 487, '从采集信号到发送端调速，队列长度可能又变了。', 18, SUB)
d.save()

# 8. Credit ledger.
d=Diagram('fig08_credit_ledger','Credit：先承诺空间，再允许数据前进','教学模型：8 个等大槽位，5 个占用；初始无在途数据，账本已同步。',520)
d.text(32, 124, '事件', 19, SUB)
d.text(227, 124, '接收端槽位', 19, SUB)
d.text(680, 124, '空槽', 19, SUB, 'middle')
d.text(797, 124, '可用 credit', 19, SUB, 'middle')
d.line(30, 141, 870, 141, DIV)
# Read from the synchronized ledger to one released slot and its delayed return.
for j, (event, used, available) in enumerate([('初始同步', 5, 3), ('释放槽 5', 4, 3), ('更新到达', 4, 4)]):
    y = 159 + 86*j
    d.text(32, y+32, event, 20, INK, weight=600)
    for i in range(8):
        x = 226 + i*49
        changed = i == 4 and j > 0
        c = TEAL if changed else BLUE if i < used else SUB
        d.rect(x, y, 43, 48, stroke=c, fill=c, opacity=.13 if i < used or changed else 0, sw=2.5 if changed else 1.2)
        d.text(x+21.5, y+31, '占' if i < used else '空', 18, INK, 'middle')
    d.text(680, y+32, str(8-used), 24, INK, 'middle', 600)
    d.text(797, y+32, str(available), 24, AMBER if j==1 else INK, 'middle', 600)
d.path('M226 392H612', DIV, 1.5)
d.text(30, 438, '槽位从左到右编号 1–8。第二行与第三行的接收端状态相同。', 19, SUB)
d.text(30, 480, '更新到达前，发送端仍然只能发 3 份。已发出而尚未抵达的数据也要占用额度。', 19, AMBER)
d.save()

# 9. Credit window and round trip delay.
credits=[]
for i in range(1,161):
    t=i*.05; raw=128*1024*8/(t*1e-6)/1e9
    credits.append({'credit_bytes':131072,'return_delay_us':round(t,2),'link_gbps':400,'credit_limit_gbps':round(raw,9),'upper_bound_gbps':round(min(400,raw),9)})
with (HERE/'credit_window_theory.csv').open('w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=list(credits[0]));w.writeheader();w.writerows(credits)
d=Diagram('fig09_credit_window','额度充足，才可能覆盖反馈往返','理论上界：R ≤ min(C, Bcredit / Treturn)；Bcredit = 128 KiB。',550)
x0,y0,pw,ph=90,445,700,310
X=lambda t:x0+t/8*pw
Y=lambda r:y0-r/450*ph
for r in [0,100,200,300,400]:
    d.line(90,Y(r),790,Y(r),DIV,1);d.text(72,Y(r)+6,str(r),18,SUB,'end')
for t in [0,2,4,6,8]:
    d.line(X(t),438,X(t),445,SUB,1.4);d.text(X(t),473,str(t),18,SUB,'middle')
d.line(90,135,90,445,SUB);d.line(90,445,790,445,SUB)
d.text(90,112,'发送速率上界 / Gb/s',19,SUB);d.text(440,516,'额度循环时间 Treturn / μs',20,SUB,'middle')
d.line(90,Y(400),790,Y(400),AMBER,2,'9 5');d.text(794,Y(400)+6,'400G',17,AMBER)
# Add the analytical crossing to the rendering. It is not an extra CSV observation.
knee = credits[0]['credit_bytes'] * 8 / (credits[0]['link_gbps'] * 1e3)
points = [(row['return_delay_us'], row['upper_bound_gbps']) for row in credits]
pts = ' '.join(('M' if i == 0 else 'L') + f'{X(t):.3f} {Y(r):.3f}'
               for i, (t, r) in enumerate(sorted(points + [(knee, 400)])))
d.path(pts, BLUE, 3.4)
d.line(X(knee), Y(400), X(knee), y0, SUB, 1.5, '5 5')
d.circle(X(knee), Y(400), 6, BLUE)
d.text(X(knee)+72, Y(400)+30, f'{knee:.2f} μs 后受额度限制', 19, INK, weight=600)
d.text(106, 226, '链路线速', 19, SUB)
for t in [2, 4]:
    rate = next(row['upper_bound_gbps'] for row in credits if row['return_delay_us'] == t)
    d.circle(X(t), Y(rate), 5, BLUE)
    if t == 4:
        d.line(X(t), Y(rate), X(t), y0, SUB, 1.4, '4 5')
        d.text(X(t)+21, Y(rate)-40, f'4 μs · {rate:.1f} Gb/s', 19, BLUE)
d.save()

# 10. Values sampled at the rising edge; do not infer sub-cycle timing.
d=Diagram('fig10_ready_valid','B 在第 4 个上升沿才被接收','每列记录一个上升沿的采样值。TVALID 和 TREADY 同为 1 时才传输。',500)
samples = [(1,1,'A'), (1,0,'B'), (1,0,'B'), (1,1,'B'), (1,1,'C')]
left, step = 200, 132
d.rect(left+step, 102, 2*step, 302, fill=AMBER, stroke='none', opacity=.085)
for j, label in enumerate(['TVALID','TREADY','TDATA','实际传输']):
    d.text(30, 175+j*69, label, 20, INK, weight=600)
for i, (valid, ready, data) in enumerate(samples):
    x = left + (i+.5)*step
    d.line(x, 138, x, 403, DIV, 1.4, '4 5')
    d.text(x, 124, f'沿 {i+1}', 19, SUB, 'middle')
    for j, value in enumerate([valid, ready]):
        y = 180 + j*69
        d.text(x, y, value, 18, INK, 'middle')
    d.text(x, 383, data if valid and ready else '—', 24, TEAL if ready else SUB, 'middle', 650)
for j, color in enumerate([BLUE, TEAL]):
    parts = []
    for i, sample in enumerate(samples):
        y = 198 + j*69 - sample[j]*43
        parts.append((f'M{left} {y}' if i == 0 else f'V{y}') + f'H{left+(i+1)*step}')
    d.path(''.join(parts), color, 3)
for i, stop in [(0,1), (1,4), (4,5)]:
    a, b = left+i*step, left+stop*step
    d.path(f'M{a} 307l10 -20H{b-10}l10 20-10 20H{a+10}Z', AMBER if i==1 else SUB, 1.8)
    d.text((a+b)/2, 315, samples[i][2], 22, INK, 'middle', 600)
d.path('M398 401V418H662V401', AMBER, 2)
d.text(530, 462, '沿 2、3 未握手，发送端一直保持 B', 20, AMBER, 'middle')
d.save()

# 11. TCP vs receive WQE.
d=Diagram('fig11_receiver_resources','接收端资源不足，也有不同的含义','左边数窗口里还剩多少字节，右边看接收队列里还有没有 WQE。',540)
d.rect(30,116,400,378,stroke=BLUE);d.rect(470,116,400,378,stroke=TEAL)
d.text(230,152,'TCP：两道窗口约束',22,BLUE,'middle',600)
for y,name,val,w,c in [(197,'rwnd',64,75,BLUE),(272,'cwnd',256,300,TEAL)]:
    d.text(55,y,name,20,INK);d.rect(75,y+15,300,25,rx=3);d.rect(75,y+15,w,25,rx=3,fill=c,stroke=c,opacity=.25);d.text(385,y+35,f'{val}',17,c)
d.lines(230,365,['单位：KiB','有效窗口 = min(64, 256) = 64','已在途 48，新增余量 16'],18,SUB,'middle',32)
d.text(670,152,'RC RDMA：接收 WQE',22,TEAL,'middle',600)
d.box(510,180,320,82,'SEND / WRITE_WITH_IMM',[],TEAL)
d.arrow(670,270,670,305,TEAL)
d.rect(535,311,270,62,stroke=AMBER);d.text(670,349,'没有可用 Receive WQE',18,AMBER,'middle')
d.arrow(670,381,670,410,AMBER)
d.text(670,444,'RNR NAK → 等待 / 重试',20,TEAL,'middle')
d.text(670,477,'先查接收端补充 WQE 的速度',18,SUB,'middle')
d.save()

# 12. Tokens vs receiver credits + scheduling.
d=Diagram('fig12_tokens','同样是额度，增加的原因不同','看计数器的更新规则，比看寄存器名字更有用。',545)
d.box(30,122,390,150,'Token Bucket',['随时间按速率 r 补充','发送消耗预算；桶容量 B 允许突发','不需要接收方先释放空间'],BLUE)
d.box(480,122,390,150,'接收 Buffer Credit',['接收方拥有并承诺空间','发送消耗许可；释放后更新额度','不能只靠本地定时器创造空间'],TEAL)
d.text(450,324,'发送还要同时满足多种条件',22,INK,'middle',600)
for x,w,title,body in [(30,185,'队列调度',['当前选谁？']),(285,250,'速率 / 额度资格',['现在允许发多少？']),(605,265,'链路发送条件',['是否被 PFC 暂停？'])]: d.box(x,356,w,105,title,body)
d.arrow(222,408,277,408);d.arrow(542,408,598,408)
d.text(450,511,'这些是逻辑条件；具体实现可以合并、重排或使用联合仲裁。',18,SUB,'middle')
d.save()

# 13. Composed NIC control scopes.
d=Diagram('fig13_composition','一张网卡，同时跨过多层控制边界','数据向前走；不同反馈在自己的作用范围内返回。',650)
for x,w,title,lines,color in [(30,245,'发送端 NIC',['主机互连 / DMA','发送队列与调度','shaper / 速率控制','MAC / PHY'],BLUE),(345,210,'交换网络',['分类与排队','调度 / 缓冲监测','ECN 标记','链路级暂停'],AMBER),(625,245,'接收端 NIC',['MAC / PHY','接收缓冲与传输','DMA / 主机互连','Receive WQE 状态'],TEAL)]:
    d.rect(x,125,w,238,stroke=color);d.text(x+w/2,161,title,22,color,'middle',600);d.lines(x+w/2,207,lines,19,SUB,'middle',36)
d.arrow(282,231,338,231,BLUE);d.arrow(562,231,618,231,BLUE)
d.path('M345 322H290V390H175V370',AMBER,2.4,'7 5',True)
d.path('M625 322H580V390H450V370',AMBER,2.4,'7 5',True)
d.text(315,416,'PFC：相邻设备之间，按优先级暂停',19,AMBER,'middle')
d.arrow(748,471,153,471,RED,'8 5');d.text(450,458,'CNP：端到端拥塞反馈 → 更新发送速率',19,RED,'middle')
d.rect(30,512,395,95,stroke=BLUE);d.lines(227,545,['NIC 内部：ready/valid / credit','主机互连：PCIe credit'],19,BLUE,'middle',32)
d.rect(475,512,395,95,stroke=TEAL);d.lines(672,545,['接收资源：Receive WQE / 应用额度','反馈不等同于交换机拥塞'],19,TEAL,'middle',32)
d.save()

(HERE/'figure_manifest.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Generated {len(metadata)} SVGs in {OUT}')
print('Generated headroom_theory.csv and credit_window_theory.csv')
