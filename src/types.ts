export type Role = 'student' | 'teacher' | 'admin'

export interface SessionUser {
  id: number
  role: Role
  username?: string
  email?: string
  displayName: string
  avatar?: string
  xp: number
  level: number
  streak: number
  dailyGoal: number
  dailyXp: number
}
