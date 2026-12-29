// 사용자별 순서 보장 (같은 사람의 미션 보상 수령·진행도 갱신이 겹치지 않게)
const chains = new Map<string, Promise<unknown>>();

export function withUserLock<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const prev = chains.get(userId) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  chains.set(userId, next);
  next.finally(() => {
    if (chains.get(userId) === next) chains.delete(userId);
  }).catch(() => {});
  return next;
}
