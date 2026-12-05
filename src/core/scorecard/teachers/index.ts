import type { TeacherConfig } from '../types'
import { buffettConfig } from './buffett'
import { fisherConfig } from './fisher'
import { grahamConfig } from './graham'

export const TEACHERS: readonly TeacherConfig[] = [grahamConfig, buffettConfig, fisherConfig]

export const TEACHER_BY_ID: ReadonlyMap<string, TeacherConfig> = new Map(
  TEACHERS.map((teacher) => [teacher.masterId, teacher]),
)

export { grahamConfig, buffettConfig, fisherConfig }
