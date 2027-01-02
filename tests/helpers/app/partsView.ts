/**
 * 合成した部品群のメンバーを、所有する部品を意識せずに読み書きするための窓口を作る。
 * 差し替えたメソッドは所有する部品へ入るため、部品をまたぐ呼び出しにも反映される。
 * @param root 部品を束ねるオブジェクト
 * @param partNames 部品を保持するプロパティ名
 * @returns root と各部品のメンバーを持つ窓口
 */
export function createPartsView<T>(root: object, partNames: readonly string[]): T {
  const record = root as Record<string, unknown>;
  const owners = [root, ...partNames.map((name) => record[name] as object)];
  /**
   * メンバーを所有する部品を探す。
   * @param key メンバー名
   * @returns 所有する部品（無ければ root）
   */
  const ownerOf = (key: PropertyKey): object => owners.find((part) => key in part) ?? root;
  return new Proxy(root, {
    /**
     * 所有する部品から値を読む。クラスのメソッドは部品に束ねて返す。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @returns 値
     */
    get: (_, key) => {
      const owner = ownerOf(key);
      const value: unknown = Reflect.get(owner, key);
      return typeof value === 'function' && !Object.hasOwn(owner, key) ? value.bind(owner) : value;
    },
    /**
     * 所有する部品へ値を書く。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @param value 値
     * @returns 書き込めたか
     */
    set: (_, key, value) => Reflect.set(ownerOf(key), key, value),
    /**
     * いずれかの部品がメンバーを持つか。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @returns 持つ場合 true
     */
    has: (_, key) => owners.some((part) => key in part),
    /**
     * 所有する部品の宣言を読む。クラスのメソッドは vi.spyOn が元へ戻せるよう、書き換え可能な宣言として返す。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @returns メンバーの宣言（無ければ undefined）
     */
    getOwnPropertyDescriptor: (_, key) => {
      const owner = ownerOf(key);
      const own = Reflect.getOwnPropertyDescriptor(owner, key);
      if (own || !(key in owner)) return own;
      return { configurable: true, enumerable: false, writable: true, value: Reflect.get(owner, key) as unknown };
    },
    /**
     * 所有する部品へメンバーを宣言する（vi.spyOn による差し替え）。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @param descriptor 宣言
     * @returns 宣言できたか
     */
    defineProperty: (_, key, descriptor) => Reflect.defineProperty(ownerOf(key), key, descriptor),
    /**
     * 所有する部品からメンバーを取り除く。
     * @param _ 対象（未使用）
     * @param key メンバー名
     * @returns 取り除けたか
     */
    deleteProperty: (_, key) => Reflect.deleteProperty(ownerOf(key), key),
  }) as T;
}

/**
 * 指定したメソッドを所有する部品を返す（vi.spyOn の対象にする）。
 * @param root 部品を束ねるオブジェクト
 * @param partNames 部品を保持するプロパティ名
 * @param key メソッド名
 * @returns 所有する部品
 */
export function findPartOwner<T>(root: object, partNames: readonly string[], key: keyof T & string): T {
  const record = root as Record<string, unknown>;
  const owner = [root, ...partNames.map((name) => record[name] as object)].find((part) => key in part);
  if (!owner) throw new Error(`${key} を持つ部品がありません`);
  return owner as T;
}
