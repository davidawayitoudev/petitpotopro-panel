import { queryClient } from '@/lib/queryClient';
import { resetAllStores, runSessionCleanups } from './storeResetRegistry';

export const SESSION_CLEARED_EVENT = 'petitpoto:session-cleared';
export const SESSION_STARTED_EVENT = 'petitpoto:session-started';

let sessionGeneration = 0;
let pendingCleanup: Promise<void> = Promise.resolve();

export const getSessionGeneration = (): number => sessionGeneration;

export const isCurrentSession = (generation: number): boolean =>
  generation === sessionGeneration;

export const startSession = (): void => {
  window.dispatchEvent(new Event(SESSION_STARTED_EVENT));
};

export const clearSession = (): Promise<void> => {
  sessionGeneration += 1;
  resetAllStores();

  void queryClient.cancelQueries();
  queryClient.clear();

  [
    'accessToken',
    'refreshToken',
    'admin',
    'adminId',
    'admin_active_tournoi_id',
    'admin_active_org_id',
    'auth_token',
    'token',
    'refresh_token',
    'test_token',
    'zemoz_user',
    'user_favorites',
    'combo_bet_selections',
    'combo_bets_history',
    'admin_matches',
    'admin_teams',
    'admin_players',
    'app_users',
    'admin_wallets',
    'admin_transactions',
    'admin_combo_bets',
    'app_informations',
    'admin_logs',
    'admin_contact_settings',
  ].forEach((key) => localStorage.removeItem(key));
  sessionStorage.removeItem('scan_authorized_date');

  window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));

  const previousCleanup = pendingCleanup.catch(() => undefined);
  pendingCleanup = Promise.all([previousCleanup, runSessionCleanups()]).then(() => undefined);
  return pendingCleanup;
};
