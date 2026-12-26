const KEYS = {
  passcode: 'class-deadlines:passcode',
  name: 'class-deadlines:name',
  done: 'class-deadlines:done',
  demo: 'class-deadlines:demo-data',
} as const

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage unavailable (private mode) — ignore */
  }
}

export const passcodeStore = {
  get: () => read(KEYS.passcode) ?? '',
  set: (v: string) => write(KEYS.passcode, v),
  clear: () => write(KEYS.passcode, null),
}

export const nameStore = {
  get: () => read(KEYS.name) ?? '',
  set: (v: string) => write(KEYS.name, v),
}

export const doneStore = {
  get(): Set<string> {
    try {
      const raw = read(KEYS.done)
      const arr = raw ? (JSON.parse(raw) as unknown) : []
      return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [])
    } catch {
      return new Set()
    }
  },
  set(ids: Set<string>) {
    write(KEYS.done, JSON.stringify([...ids]))
  },
}

export const demoStore = {
  get(): unknown {
    try {
      const raw = read(KEYS.demo)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  set(value: unknown) {
    write(KEYS.demo, JSON.stringify(value))
  },
}
