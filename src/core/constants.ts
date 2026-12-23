import type { HazardKind } from './types'

export const HAZARDS: ReadonlyArray<{ kind: HazardKind; name: string }> = [
  { kind: 'jelly', name: '水母' },
  { kind: 'shark', name: '鯊魚' },
  { kind: 'swirl', name: '暗流' },
  { kind: 'air', name: '缺氧' },
  { kind: 'wreck', name: '坍塌' },
]

export const hazardName = (k: HazardKind): string => HAZARDS.find((h) => h.kind === k)!.name

/** 寶藏卡面額 */
export const TREASURE_VALUES = [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17]

/** 每種危險卡初始張數 */
export const HAZARD_COPIES = 3

export const BOTS: ReadonlyArray<{ name: string; color: string }> = [
  { name: '阿海', color: '#7fd1ff' },
  { name: '小鯨', color: '#b7a6ff' },
  { name: '珊瑚', color: '#ff9e8a' },
  { name: '老錨', color: '#c9d36b' },
  { name: '浪花', color: '#79e0c9' },
  { name: '小蝦', color: '#ffb86b' },
  { name: '阿貝', color: '#f5a3d6' },
]

export const ME = { name: '我', color: '#ffd166' }

export const DEFAULT_ROUNDS = 5
export const DEFAULT_DECIDE_SECONDS = 10
export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 8
