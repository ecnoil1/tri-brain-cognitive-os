(function () {
  window.PRISM = window.PRISM || {};

  window.PRISM.Ontology = {
    archetypes: [
      {
        id: 'space-transform',
        code: 'A1',
        name: '空间·变换与不变量',
        color: '#38bdf8',
        icon: '◈',
        coreQuestion: '空间如何被映射变形？什么方向、体积或结构在变换中保持不变？',
        visualPrimitives: ['变形网格对比', '可拖拽基向量', '单位圆→椭圆映射', '特征不变轴高亮'],
        disciplines: ['线性代数 (SVD/特征值)', '微分几何与流形', '狭义/广义相对论', '群论与对称性', 'AI 嵌入与注意力投影'],
        seedAtomId: 'math-svd-eigen'
      },
      {
        id: 'fields-pde',
        code: 'A2',
        name: '场·微元通量与控制方程',
        color: '#a78bfa',
        icon: '≋',
        coreQuestion: '局地微元的流入流出、梯度抹平与源汇生灭，如何编织出宏观连续场的演化？',
        visualPrimitives: ['连续场剖面与热力图', '随流平流粒子', '微元控制体通量放大镜', '方程混音台 (对流/扩散/源)'],
        disciplines: ['流体力学 (Navier-Stokes)', '麦克斯韦电磁场', '热传导与传质', '量子波包演化', 'Black-Scholes 期权 PDE'],
        seedAtomId: 'physics-advection-diffusion'
      },
      {
        id: 'dynamics-control',
        code: 'A3',
        name: '动力系统·相空间与控制',
        color: '#34d399',
        icon: '◎',
        coreQuestion: '系统状态将流向何方？收敛、震荡还是发散失稳由什么几何位置决定？',
        visualPrimitives: ['复平面极点拖拽', '相空间流线与轨线', '时域阶跃响应联动', '能量李雅普诺夫等值线'],
        disciplines: ['自动控制 (PID/极点配置)', '经典力学与非线性振动', 'RLC 谐振电路', '混沌与分岔理论', '神经元放电动力学'],
        seedAtomId: 'control-poles-dynamics'
      },
      {
        id: 'prob-information',
        code: 'A4',
        name: '概率·不确定性与信息更新',
        color: '#fbbf24',
        icon: '◰',
        coreQuestion: '当新证据降临时，理性信念应当如何按面积比例重分配？消除了多少比特的不确定性？',
        visualPrimitives: ['二维概率面积切割器', '先验→似然→后验连续演化', '香农熵与 KL 散度计', '假阳性直觉压力测试'],
        disciplines: ['贝叶斯统计推断', '香农信息论', '医疗诊断与法庭证据学', '卡尔曼滤波状态估计', '统计热力学熵'],
        seedAtomId: 'prob-bayes-entropy'
      },
      {
        id: 'landscape-equilibrium',
        code: 'A5',
        name: '地形·约束权衡与博弈均衡',
        color: '#fb7185',
        icon: '⛰',
        coreQuestion: '在戴着镣铐（约束条件）的地形上，为什么最优解与均衡点必然出现在梯度共线的相切处？',
        visualPrimitives: ['二维等高线地形', '约束流形路径拖拽', '目标梯度与约束法向分解', '沿弧长一维收益剖面'],
        disciplines: ['拉格朗日乘子与凸优化', '变分法与最小作用量', '微观经济效用-预算均衡', '博弈论纳什均衡', '演化适应度地形'],
        seedAtomId: 'opt-lagrange-equilibrium'
      },
      {
        id: 'systems-emergence',
        code: 'A6',
        name: '存量流量·因果回路与延迟涌现',
        color: '#f97316',
        icon: '↻',
        coreQuestion: '为什么每个局部都在理性纠偏，加上“时间延迟”后整个系统却陷入剧烈周期震荡甚至崩溃？',
        visualPrimitives: ['动态存量水箱与因果环', '延迟队列管道可视化', '冲击响应双轨对比', '正负反馈回路混音台'],
        disciplines: ['宏观经济周期与央行调控', '供应链牛鞭效应', '生理稳态 (血糖/激素)', '生态捕食与流行病传播', '历史王朝兴衰与组织治理'],
        seedAtomId: 'system-feedback-emergence'
      },
      {
        id: 'discrete-protocol',
        code: 'A7',
        name: '离散状态·协议时序与计算',
        color: '#2dd4bf',
        icon: '☍',
        coreQuestion: '在局部视野、并发乱序与不可靠通信下，离散规则如何涌现出全局确定性秩序？',
        visualPrimitives: ['时空消息泳道图', '状态机跃迁徽章', '丢包/分区故障注入器', '局部视角 vs 全局一致性对照'],
        disciplines: ['分布式共识 (Raft/Paxos)', '网络协议 (TCP) 与操作系统', '算法状态转移 (DP/图)', '分子信号级联通路', '法律程序与契约自动机'],
        seedAtomId: 'system-feedback-emergence'
      },
      {
        id: 'conceptual-topology',
        code: 'A8',
        name: '概念拓扑·公理依赖与辩证张力',
        color: '#c084fc',
        icon: '⬡',
        coreQuestion: '一套深奥理论大厦究竟建立在哪几块底层公理基石之上？抽掉一块会发生怎样的范式坍塌与重构？',
        visualPrimitives: ['可开关公理依赖树 (DAG)', '辩证张力二维裁决边界', '语义缩放概念地图', '极端思想实验探针'],
        disciplines: ['哲学与认识论体系', '法理学权利冲突权衡', '科学史范式革命', '语言学与形式逻辑', '跨文化制度比较'],
        seedAtomId: 'prob-bayes-entropy'
      }
    ],

    crossDomainBridges: [
      {
        invariant: '二阶线性阻尼算子：ẍ + 2ζωₙẋ + ωₙ²x = u',
        essence: '惯性储能与耗散阻力的博弈决定系统是平滑归位还是反复震荡',
        manifestations: ['机械弹簧-质量-阻尼器', 'RLC 串联谐振电路', '无人机姿态控制回路', '央行带滞后的通胀利率调节'],
        linkedAtoms: ['control-poles-dynamics', 'system-feedback-emergence']
      },
      {
        invariant: '连续守恒与输运扩散：∂u/∂t + ∇·(cu − ν∇u) = S',
        essence: '宏观场的变化 = 定向搬运 + 曲率抹平 + 局地生灭',
        manifestations: ['河流污染物扩散与流体动量', '芯片半导体载流子漂移扩散', 'Black-Scholes 期权价值演化', '动物皮毛图灵斑图生成'],
        linkedAtoms: ['physics-advection-diffusion']
      },
      {
        invariant: '谱分解与主轴解耦：A = U Σ Vᵀ / A v = λ v',
        essence: '任何复杂的耦合线性纠缠，换一套正交/特征坐标系后都只是各自独立的一维伸缩',
        manifestations: ['刚体转动惯量主轴', '高维数据 PCA 降维与图像压缩', '多自由度建筑抗震模态解耦', '大模型 LoRA 低秩微调'],
        linkedAtoms: ['math-svd-eigen', 'control-poles-dynamics']
      },
      {
        invariant: '约束流形切点均衡：∇f(x*) = λ ∇g(x*)',
        essence: '只要沿着约束轨道还能爬升就未达最优；最优处目标梯度必然垂直于约束轨道',
        manifestations: ['消费者预算线与无差异曲线相切', '最大熵原理推导玻尔兹曼分布', '支持向量机 (SVM) 最大间隔超平面', '光学费马最短时间折射定律'],
        linkedAtoms: ['opt-lagrange-equilibrium', 'prob-bayes-entropy']
      }
    ]
  };
})();
