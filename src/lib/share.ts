import { createPlan } from './storage'
import type { Activity, WorkoutPlan } from './types'

/**
 * A shared plan travels inside the link itself, after `#share=`. The hash never
 * reaches a server (or the service worker), so a link works on a static host,
 * offline, and without anyone else ever seeing the plan.
 *
 * Payload: base64url(UTF-8(JSON)) of
 *   [version, name, startCountdownSeconds, [[name, mode, sets, target, setRest, nextRest], ...]]
 * with mode as 'r' (reps) or 't' (time). Positional arrays keep the link short.
 */

const SHARE_HASH_PREFIX = '#share='
const FORMAT_VERSION = 1

/** Same limits the editors enforce, so a link can't carry what the app couldn't have made. */
const MAX_NAME_LENGTH = 24
const MAX_ACTIVITIES = 100

type SharedActivity = [string, 'r' | 't', number, number, number, number]
type SharedPlan = [typeof FORMAT_VERSION, string, number, SharedActivity[]]

function toBase64Url(text: string) {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(payload: string) {
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

export function encodePlan(plan: WorkoutPlan) {
  const shared: SharedPlan = [
    FORMAT_VERSION,
    plan.name,
    plan.startCountdownSeconds,
    plan.routine.map((activity) => [
      activity.name,
      activity.mode === 'time' ? 't' : 'r',
      activity.sets,
      activity.target,
      activity.setRestSeconds,
      activity.nextRestSeconds,
    ]),
  ]
  return toBase64Url(JSON.stringify(shared))
}

export function buildShareUrl(plan: WorkoutPlan) {
  return `${window.location.origin}${window.location.pathname}${SHARE_HASH_PREFIX}${encodePlan(plan)}`
}

/** The payload of a share link's hash, or null when the hash isn't one. */
export function readSharePayload(hash: string) {
  return hash.startsWith(SHARE_HASH_PREFIX) ? hash.slice(SHARE_HASH_PREFIX.length) : null
}

function cleanName(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, MAX_NAME_LENGTH) : ''
}

/**
 * A fresh plan (new ids) built from a share payload, or null when the payload
 * is damaged, truncated or from a format this version doesn't know.
 */
export function decodePlan(payload: string): WorkoutPlan | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(fromBase64Url(payload))
  } catch {
    return null
  }

  if (!Array.isArray(parsed) || parsed[0] !== FORMAT_VERSION) return null
  const [, name, startCountdownSeconds, routine] = parsed as unknown[]
  if (!Array.isArray(routine) || routine.length === 0 || routine.length > MAX_ACTIVITIES) {
    return null
  }
  if (!routine.every((entry) => Array.isArray(entry))) return null

  // createPlan clamps every number into range and fills in fresh ids.
  const activities = (routine as unknown[][]).map(
    ([activityName, mode, sets, target, setRestSeconds, nextRestSeconds]): Partial<Activity> => ({
      name: cleanName(activityName),
      mode: mode === 't' ? 'time' : 'reps',
      sets: sets as number,
      target: target as number,
      setRestSeconds: setRestSeconds as number,
      nextRestSeconds: nextRestSeconds as number,
    }),
  )

  return createPlan(
    cleanName(name) || '未命名计划',
    activities as Activity[],
    startCountdownSeconds as number,
  )
}

/** Whether two plans would produce the same share link: same name, countdown and routine. */
export function isSamePlan(a: WorkoutPlan, b: WorkoutPlan) {
  return encodePlan(a) === encodePlan(b)
}
