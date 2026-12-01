import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { BettingOverlay } from '../../betting/index.js'
import { uiAssets } from '../../betting/assets/uiAssets.js'
import { setBalance } from '../../betting/state/balanceStore.js'
import { RaceOverlay } from '../../race/index.js'
import {
  isReplayLaunch,
  openReplayById,
  ReplayOverlay,
  SettlementOverlay,
} from '../../settlement/index.js'
import { LoadingScreen, LoadingStatus } from '../../loading/index.js'
import {
  HudViewportProvider,
  ErrorDialogOverlay,
  FullscreenHomeScreenHint,
  HowToPlayOverlay,
  PauseOverlay,
  useHudViewportContext,
} from '../../hud/index.js'
import { useCurrentRound } from '../../betting/hooks/useCurrentRound.js'
import { RoundState } from '../../../domain/round/index.js'
import { useViewerSession } from '../hooks/useViewerSession.js'
import {
  balanceFromRgs,
  hydrateFromGameState,
  useCfServerMessages,
  useFireballSession,
  useGciBridge,
  usesCfWallet,
} from '../../../shared/fireball/index.js'
import { useT } from '../../../shared/i18n/index.js'
import { useRoundWallet } from '../../betting/hooks/useRoundWallet.js'
import '../styles/stream.css'

const StreamRoom = lazy(() => import('./StreamRoom.jsx'))

function isCancelledStatus(status) {
  return status === RoundState.CANCELLED
}

/**
 * Applies portrait/landscape shell attrs from shared HUD viewport metrics.
 * Always paints Background_Portrait under the HUD on mobile portrait —
 * independent of which round overlay is mounted.
 */
function StreamShell({ children }) {
  const { orientation, mobilePortrait, portraitVideoPx, portraitVideoFraction } =
    useHudViewportContext()

  return (
    <div
      className={`stream-shell${mobilePortrait ? ' is-mobile-portrait' : ''}`}
      data-orientation={orientation}
      style={{
        '--portrait-video-h':
          portraitVideoPx > 0
            ? `${portraitVideoPx}px`
            : `${portraitVideoFraction * 100}%`,
      }}
    >
      {orientation === 'portrait' ? (
        <div
          className="stream-shell__portrait-bg"
          style={{ backgroundImage: `url(${uiAssets.backgroundPortrait})` }}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </div>
  )
}

/**
 * Full-viewport LiveKit viewer for the Doof Troop WHIP ingress room.
 * Loading/CONNECTING are local boot UI. Overlays follow Supabase `rounds.status` (Realtime).
 * Admin `?replay=` launches a stream-free settlement snapshot instead.
 */
export function StreamPage() {
  const t = useT()
  const replayMode = useMemo(() => isReplayLaunch(), [])
  const {
    ready: fireballReady,
    error: fireballError,
    isLoading: fireballLoading,
    auth: fireballAuth,
    reload: reloadFireball,
  } = useFireballSession()
  const { session, error: sessionError, isLoading, reload } = useViewerSession({
    enabled: !replayMode,
  })
  const {
    error: roundsError,
    realtimeStatus,
    status: roundStatus,
    ready: roundsReady,
    round: currentRound,
  } = useCurrentRound()
  const [roomError, setRoomError] = useState(null)
  const [hasVideo, setHasVideo] = useState(false)
  const error = fireballError || (!replayMode && (roomError || sessionError))

  useCfServerMessages(fireballReady && usesCfWallet() && !replayMode)
  useGciBridge(fireballReady)
  useRoundWallet({
    round: replayMode ? null : currentRound,
    status: replayMode ? null : roundStatus,
    fireballReady: fireballReady && !replayMode,
  })

  useEffect(() => {
    if (!fireballAuth || replayMode) return
    hydrateFromGameState(fireballAuth.GameState, fireballAuth.Balance)
    if (fireballAuth.Balance != null && fireballAuth.GameState == null) {
      setBalance(balanceFromRgs(fireballAuth.Balance))
    }
  }, [fireballAuth, replayMode])

  useEffect(() => {
    if (!replayMode || !fireballReady) return
    openReplayById().catch(() => {})
  }, [replayMode, fireballReady])

  const handleVideoAvailableChange = useCallback((available) => {
    setHasVideo(available)
  }, [])

  const handleRoomError = useCallback((msg) => {
    setHasVideo(false)
    setRoomError(msg)
  }, [])

  const handleDisconnected = useCallback(() => {
    setHasVideo(false)
  }, [])

  const roundsIssue =
    !replayMode &&
    (roundsError ||
      (roundsReady &&
        (realtimeStatus === 'CHANNEL_ERROR' ||
          realtimeStatus === 'TIMED_OUT' ||
          realtimeStatus === 'CLOSED')
        ? `Realtime ${realtimeStatus}`
        : null))

  if (error) {
    return (
      <HudViewportProvider>
        <StreamShell>
          <LoadingScreen
            status={LoadingStatus.LOADING}
            label={fireballError ? String(fireballError) : t('label_tap_to_retry')}
          />
          <button
            type="button"
            className="stream-shell__retry"
            aria-label={t('label_retry_connection')}
            title={error}
            onClick={() => {
              setRoomError(null)
              setHasVideo(false)
              if (fireballError) reloadFireball()
              else reload()
            }}
          />
        </StreamShell>
      </HudViewportProvider>
    )
  }

  if (
    fireballLoading ||
    !fireballReady ||
    (!replayMode && (isLoading || !session))
  ) {
    return (
      <HudViewportProvider>
        <StreamShell>
          <LoadingScreen
            status={LoadingStatus.LOADING}
            label={
              fireballLoading || !fireballReady
                ? t('label_connecting_rgs')
                : undefined
            }
          />
        </StreamShell>
      </HudViewportProvider>
    )
  }

  if (replayMode) {
    return (
      <HudViewportProvider>
        <StreamShell>
          <ReplayOverlay />
        </StreamShell>
      </HudViewportProvider>
    )
  }

  return (
    <HudViewportProvider>
      <StreamShell>
        {!hasVideo && <LoadingScreen status={LoadingStatus.CONNECTING} />}

        {roundsIssue ? (
          <div className="stream-shell__banner" role="status">
            {t('label_round_feed_unavailable')}
          </div>
        ) : null}

        {isCancelledStatus(roundStatus) ? (
          <div className="stream-shell__banner stream-shell__banner--warn" role="status">
            {t('label_round_cancelled')}
          </div>
        ) : null}

        <Suspense fallback={<LoadingScreen status={LoadingStatus.CONNECTING} />}>
          <StreamRoom
            session={session}
            onVideoAvailableChange={handleVideoAvailableChange}
            onRoomError={handleRoomError}
            onDisconnected={handleDisconnected}
          />
        </Suspense>

        <BettingOverlay key="betting-round" />
        <RaceOverlay key="race-round" />
        <SettlementOverlay key="settlement-round" />
        <FullscreenHomeScreenHint />
        <HowToPlayOverlay />
        <PauseOverlay />
        <ErrorDialogOverlay />
      </StreamShell>
    </HudViewportProvider>
  )
}
