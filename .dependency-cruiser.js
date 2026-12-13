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
      name: 'no-domain-to-upper',
      severity: 'error',
      comment: 'ドメイン層（domain）から上位レイヤーへの依存を禁止します。',
      from: {
        path: '^src/domain/',
      },
      to: {
        path: '^src/(map|shared|editor|game-app)/',
      },
    },
    {
      name: 'no-map-to-upper',
      severity: 'error',
      comment: 'マップ層（map）から共有基盤・エディタ・ゲーム本体への依存を禁止します。',
      from: {
        path: '^src/map/',
      },
      to: {
        path: '^src/(shared|editor|game-app)/',
      },
    },
    {
      name: 'no-shared-to-apps',
      severity: 'error',
      comment: '共有基盤（shared）からエディタ・ゲーム本体への依存を禁止します。',
      from: {
        path: '^src/shared/',
      },
      to: {
        path: '^src/(editor|game-app)/',
      },
    },
    {
      name: 'no-editor-to-game-app',
      severity: 'error',
      comment: 'エディタ（editor）からゲーム本体（game-app）への依存を禁止します。',
      from: {
        path: '^src/editor/',
      },
      to: {
        path: '^src/game-app/',
      },
    },
    {
      name: 'no-game-app-to-editor',
      severity: 'error',
      comment: 'ゲーム本体（game-app）からエディタ（editor）への依存を禁止します。',
      from: {
        path: '^src/game-app/',
      },
      to: {
        path: '^src/editor/',
      },
    },
    {
      name: 'no-orphan-dependencies-to-app',
      severity: 'error',
      comment: '下位レイヤー（engine, game, input, net, ui）から app レイヤーへの逆依存を禁止します。',
      from: {
        path: '^src/game-app/(engine|game|input|net|ui)/',
      },
      to: {
        path: '^src/game-app/app/',
      },
    },
    {
      name: 'no-net-to-ui-or-engine',
      severity: 'error',
      comment: '通信レイヤー（net）から UI・描画エンジンレイヤーへの依存を禁止します。',
      from: {
        path: '^src/game-app/net/',
      },
      to: {
        path: '^src/game-app/(ui|engine)/',
      },
    },
    {
      name: 'no-engine-audio-to-others',
      severity: 'error',
      comment: 'engine/audio から他の engine サブモジュールへの依存を禁止します。',
      from: {
        path: '^src/game-app/engine/audio/',
      },
      to: {
        path: '^src/game-app/engine/(camera|world|lighting|vfx|sprite)/',
      },
    },
    {
      name: 'no-engine-camera-to-others',
      severity: 'error',
      comment: 'engine/camera から他の engine サブモジュールへの依存を禁止します。',
      from: {
        path: '^src/game-app/engine/camera/',
      },
      to: {
        path: '^src/game-app/engine/(audio|world|lighting|vfx|sprite)/',
      },
    },
    {
      name: 'no-engine-world-to-others',
      severity: 'error',
      comment: 'engine/world から他の engine サブモジュールへの依存を禁止します。',
      from: {
        path: '^src/game-app/engine/world/',
      },
      to: {
        path: '^src/game-app/engine/(audio|camera|lighting|vfx|sprite)/',
      },
    },
    {
      name: 'no-engine-lighting-to-upper',
      severity: 'error',
      comment: 'engine/lighting から上位・他 engine サブモジュールへの依存を禁止します。',
      from: {
        path: '^src/game-app/engine/lighting/',
      },
      to: {
        path: '^src/game-app/engine/(vfx|sprite|audio|camera|world)/',
      },
    },
    {
      name: 'no-engine-vfx-to-upper',
      severity: 'error',
      comment: 'engine/vfx から sprite・他 engine サブモジュールへの依存を禁止します。',
      from: {
        path: '^src/game-app/engine/vfx/',
      },
      to: {
        path: '^src/game-app/engine/(sprite|audio|camera|world)/',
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
