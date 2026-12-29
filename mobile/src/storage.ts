import type {Attempt, Mode} from './quiz.ts'
import {modes} from './quiz.ts'
import {letters, parse} from '../../src/renderer/renderer.ts'

export type Session = {date:number, attempts:Attempt[]}

const format = 'conlang.phone.records.v1'

function validAttempt(value:unknown):value is Attempt {
  if (!value || typeof value !== 'object') return false
  const {mode,prompt,answer,choice,ms} = value as Partial<Attempt>
  if (!modes.includes(mode as Mode) || typeof prompt !== 'string' || prompt.length > 64 ||
    typeof answer !== 'string' || !answer.trim() || typeof choice !== 'string' ||
    typeof ms !== 'number' || !Number.isSafeInteger(ms) || ms < 0) return false
  const {tokens} = parse(prompt)
  if (!tokens.length || !tokens.every(t => letters.has(t))) return false
  if (mode === 'Recognition') return prompt === answer && letters.has(answer) && letters.has(choice)
  if (mode === 'Vowel marks') {
    const [carrier,vowel] = tokens
    const selected = parse(choice).tokens
    return prompt === answer && tokens.length === 2 && !letters.get(carrier)?.vowel &&
      !!letters.get(vowel)?.vowel && selected.length === 2 && selected[0] === carrier && !!letters.get(selected[1])?.vowel
  }
  return !!choice.trim()
}

function checked(value:unknown):Session[] {
  if (!Array.isArray(value) || !value.every(s => s && Number.isSafeInteger(s.date) &&
    s.date >= 0 && s.date <= 8640000000000000 && Array.isArray(s.attempts) &&
    s.attempts.length > 0 && s.attempts.every(validAttempt))) {
    throw new Error('Invalid phone records')
  }
  return value.map(({date,attempts}:Session) => ({date, attempts:attempts.map(
    ({mode,prompt,answer,choice,ms}) => ({mode,prompt,answer,choice,ms})
  )})).sort((a,b) => b.date - a.date)
}

export function parseBackup(json:string):Session[] {
  const data = JSON.parse(json)
  if (data?.format !== format || !data.sessions?.length) throw new Error('Not a phone backup')
  return checked(data.sessions)
}

export function serializeBackup(sessions:Session[]):string {
  return JSON.stringify({format, sessions:checked(sessions)})
}

export function loadSessions():Session[] {
  try {
    const json = localStorage.getItem(format)
    return json === null ? [] : parseBackup(json)
  } catch {
    return []
  }
}

export function saveSessions(sessions:Session[]):boolean {
  try {
    if (sessions.length) localStorage.setItem(format, serializeBackup(sessions))
    else localStorage.removeItem(format)
    return true
  } catch {
    return false
  }
}
