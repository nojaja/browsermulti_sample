export default {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: '循環依存を禁止します。',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'no-orphan-dependencies-to-app',
      severity: 'error',
      comment: '下位レイヤー（engine, game, input, map, net, ui）から app レイヤーへの逆依存を禁止します。',
      from: {
        path: '^src/(engine|game|input|map|net|ui)/',
      },
      to: {
        path: '^src/app/',
      },
    },
    {
      name: 'no-net-to-ui-or-engine',
      severity: 'error',
      comment: '通信レイヤー（net）から UI・描画エンジンレイヤーへの依存を禁止します。',
      from: {
        path: '^src/net/',
      },
      to: {
        path: '^src/(ui|engine)/',
      },
    },
    {
      name: 'no-map-to-game-or-engine-or-ui',
      severity: 'error',
      comment: 'マップレイヤー（map）からゲームロジック・描画・UIへの依存を禁止します。',
      from: {
        path: '^src/map/',
      },
      to: {
        path: '^src/(game|engine|ui)/',
      },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
