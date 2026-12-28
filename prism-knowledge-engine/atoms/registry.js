/**
 * PRISM Verified Knowledge Vault Registry
 * Maintained automatically by scripts/register-atom.ps1 or manual addition.
 */
(function () {
  window.PRISM = window.PRISM || {};
  window.PRISM.VaultManifest = [
    {
      id: 'math-svd-eigen',
      file: 'atoms/math-svd-eigen.js',
      archetype: 'space-transform',
      tags: ['线性代数', '矩阵变换', '特征向量', 'SVD', '奇异值', 'PCA', '空间坍缩']
    },
    {
      id: 'physics-advection-diffusion',
      file: 'atoms/physics-advection-diffusion.js',
      archetype: 'fields-pde',
      tags: ['偏微分方程', 'Navier-Stokes', '对流扩散', '热传导', '拉普拉斯算子', '佩克莱数', '流体力学']
    },
    {
      id: 'control-poles-dynamics',
      file: 'atoms/control-poles-dynamics.js',
      archetype: 'dynamics-control',
      tags: ['自动控制', '复平面', '极点配置', '二阶系统', '阻尼比', '相空间', '稳定性', 'PID']
    },
    {
      id: 'prob-bayes-entropy',
      file: 'atoms/prob-bayes-entropy.js',
      archetype: 'prob-information',
      tags: ['贝叶斯定理', '条件概率', '信息熵', 'KL散度', '假阳性悖论', '认识论', '卡尔曼滤波']
    },
    {
      id: 'opt-lagrange-equilibrium',
      file: 'atoms/opt-lagrange-equilibrium.js',
      archetype: 'landscape-equilibrium',
      tags: ['最优化', '拉格朗日乘子', '等高线相切', '影子价格', '微观经济学', '博弈均衡', '变分法']
    },
    {
      id: 'system-feedback-emergence',
      file: 'atoms/system-feedback-emergence.js',
      archetype: 'systems-emergence',
      tags: ['复杂系统', '系统动力学', '正负反馈', '时间延迟', '宏观经济周期', '牛鞭效应', '生理稳态']
    }
  ];
})();
