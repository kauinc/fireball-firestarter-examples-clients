import { useEffect, useRef } from 'react'
import {
  RoundState,
  shouldShowWinners,
} from '../../../domain/round/index.js'
import {
  getCfGameSnapshot,
  subscribeCfGame,
} from '../../../shared/fireball/cfGameStore.js'
import { WalletPhase } from '../../../shared/fireball/messages.js'
import { getBalance, setBalance } from '../state/balanceStore.js'
import {
  balanceFromRgs,
  getDoofFireball,
} from '../../../shared/fireball/client.js'
import { usesCfWallet } from '../../../shared/fireball/gameMode.js'
import {
  localCancelRound,
  localLockBets,
  localSettleRound,
} from '../local/localWallet.js'

function hasPendingOrLocked(snapshot) {
  return (
    (snapshot.bets?.length ?? 0) > 0 ||
    (snapshot.lockedBets?.length ?? 0) > 0
  )
}

/**
 * Drive the local Fun wallet. The server drives Coins and Money.
 * @param {{
 *   round: Record<string, unknown> | null,
 *   status: string | null,
 *   fireballReady: boolean,
 * }} args
 */
export function useRoundWallet({ round, status, fireballReady }) {
  const lockSentFor = useRef(/** @type {string | null} */ (null))
  const settleDoneFor = useRef(/** @type {string | null} */ (null))
  const settleInFlight = useRef(/** @type {string | null} */ (null))
  const cancelSentFor = useRef(/** @type {string | null} */ (null))
  const roundRef = useRef(round)
  const statusRef = useRef(status)
  const remote = usesCfWallet()

  useEffect(() => {
    roundRef.current = round
    statusRef.current = status
  }, [round, status])

  function trySettle(roundId, liveRound) {
    const snapshot = getCfGameSnapshot()
    if (
      snapshot.walletPhase === WalletPhase.Settled ||
      snapshot.walletPhase === WalletPhase.Refunded
    ) {
      settleDoneFor.current = roundId
      return
    }
    if (snapshot.walletPhase === WalletPhase.Rejected) {
      settleDoneFor.current = roundId
      return
    }
    if (settleDoneFor.current === roundId) return
    if (settleInFlight.current === roundId) return

    if (
      (snapshot.lockedBets?.length ?? 0) === 0 &&
      (snapshot.bets?.length ?? 0) === 0 &&
      (snapshot.walletPhase === WalletPhase.Idle ||
        snapshot.walletPhase === WalletPhase.Pending)
    ) {
      settleDoneFor.current = roundId
      return
    }

    settleInFlight.current = roundId

    const finish = () => {
      if (settleInFlight.current === roundId) {
        settleInFlight.current = null
      }
      const after = getCfGameSnapshot()
      if (
        after.walletPhase === WalletPhase.Settled ||
        after.walletPhase === WalletPhase.Refunded ||
        after.walletPhase === WalletPhase.Rejected
      ) {
        settleDoneFor.current = roundId
      }
    }

    localSettleRound(roundId, liveRound)
    finish()
  }

  useEffect(() => {
    if (remote || !fireballReady || !round?.id || !status) return
    const roundId = String(round.id)
    const snapshot = getCfGameSnapshot()

    if (
      status === RoundState.BETTING_CLOSED ||
      status === RoundState.COUNTDOWN
    ) {
      if (lockSentFor.current === roundId) return
      if (
        snapshot.walletPhase === WalletPhase.Locked ||
        snapshot.walletPhase === WalletPhase.Locking ||
        snapshot.walletPhase === WalletPhase.Settled ||
        snapshot.walletPhase === WalletPhase.Refunded ||
        snapshot.walletPhase === WalletPhase.Rejected
      ) {
        lockSentFor.current = roundId
        return
      }
      if ((snapshot.bets?.length ?? 0) === 0) {
        lockSentFor.current = roundId
        return
      }
      lockSentFor.current = roundId
      localLockBets(roundId)
      return
    }

    if (shouldShowWinners(round)) {
      trySettle(roundId, round)
      return
    }

    if (status === RoundState.CANCELLED) {
      if (cancelSentFor.current === roundId) return
      if (
        !hasPendingOrLocked(snapshot) &&
        snapshot.walletPhase !== WalletPhase.Locked &&
        snapshot.walletPhase !== WalletPhase.Locking &&
        snapshot.walletPhase !== WalletPhase.Pending
      ) {
        cancelSentFor.current = roundId
        return
      }
      cancelSentFor.current = roundId
      localCancelRound(roundId)
    }
  }, [fireballReady, round, status, remote])

  // bets-locked during podium → settle; bets-locked during cancel → cancel.
  useEffect(() => {
    if (remote || !fireballReady) return undefined
    return subscribeCfGame(() => {
      const liveRound = roundRef.current
      const liveStatus = statusRef.current
      if (!liveRound?.id) return
      const snap = getCfGameSnapshot()
      const roundId = String(liveRound.id)

      if (liveStatus === RoundState.CANCELLED) {
        if (cancelSentFor.current === roundId) return
        if (
          snap.walletPhase === WalletPhase.Locked ||
          snap.walletPhase === WalletPhase.Rejected ||
          snap.walletPhase === WalletPhase.Pending
        ) {
          cancelSentFor.current = roundId
          localCancelRound(roundId)
        }
        return
      }

      if (!shouldShowWinners(liveRound)) return

      if (
        snap.walletPhase === WalletPhase.Settled ||
        snap.walletPhase === WalletPhase.Refunded
      ) {
        settleDoneFor.current = roundId
        return
      }

      if (snap.walletPhase === WalletPhase.Locked) {
        trySettle(roundId, liveRound)
      }
    })
  }, [fireballReady, remote])
}

/** @deprecated Use useRoundWallet */
export const useCfRoundWallet = useRoundWallet

/**
 * Soft balance refresh after reconnect errors (CF modes only).
 */
export async function refreshBalanceFromRgs() {
  if (!usesCfWallet()) return getBalance()
  try {
    const fireball = getDoofFireball()
    if (!fireball.isAuth) return getBalance()
    const res = await fireball.getBalance()
    if (res?.Balance != null) {
      setBalance(balanceFromRgs(res.Balance))
    }
  } catch {
    // ignore — HUD keeps last known
  }
  return getBalance()
}
