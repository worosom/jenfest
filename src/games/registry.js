import { lazy } from 'react';
import { BankStill, FlappyStill, SweeperStill, WalletStill } from './stills';

// The games that run inside RemQuest. Each opens only when played, so the feed stays light.

export const GAMES = {
  remsweeper: { title: 'RemSweeper', Component: lazy(() => import('./remsweeper/RemSweeper')), Still: SweeperStill },
  flappyrem: { title: 'FlappyRem', Component: lazy(() => import('./flappyrem/FlappyRem')), Still: FlappyStill },
  robbedbank: { title: 'The Robbed Bank', Component: lazy(() => import('./bank/RobbedBank')), Still: BankStill },
  hunterswallet: { title: "Where Is Hunter's Wallet?", Component: lazy(() => import('./wallet/HuntersWallet')), Still: WalletStill },
};
