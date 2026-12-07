type StoreReset = () => void;
type SessionCleanup = () => void | Promise<void>;

const storeResets = new Set<StoreReset>();
const sessionCleanups = new Set<SessionCleanup>();

export const registerStoreReset = (reset: StoreReset): void => {
  storeResets.add(reset);
};

export const resetAllStores = (): void => {
  storeResets.forEach((reset) => reset());
};

export const registerSessionCleanup = (cleanup: SessionCleanup): void => {
  sessionCleanups.add(cleanup);
};

export const runSessionCleanups = async (): Promise<void> => {
  const results = await Promise.allSettled(
    [...sessionCleanups].map((cleanup) => Promise.resolve().then(cleanup)),
  );
  const failures = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');

  if (failures.length) {
    failures.forEach((failure) => console.error('Erreur lors du nettoyage de session:', failure.reason));
    throw new Error(`${failures.length} nettoyage(s) de session ont échoué.`);
  }
};
