export type CodeToken = { type: string; text: string }

const KEYWORDS = new Set([
  'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function', 'return',
  'if', 'else', 'for', 'while', 'class', 'extends', 'new', 'typeof', 'await', 'async',
  'true', 'false', 'null', 'undefined', 'type', 'interface', 'as', 'of', 'in'
])

function push(tokens: CodeToken[], type: string, text: string) {
  if (!text) return
  const last = tokens[tokens.length - 1]
  if (last && last.type === type && type !== 'punct') last.text += text
  else tokens.push({ type, text })
}

function tokenizeShell(code: string): CodeToken[] {
  const tokens: CodeToken[] = []
  const re = /(\s+)|(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\S+)/gm
  let match: RegExpExecArray | null
  let first = true
  while ((match = re.exec(code))) {
    if (match[1]) push(tokens, 'plain', match[1])
    else if (match[2]) push(tokens, 'comment', match[2])
    else if (match[3]) push(tokens, 'string', match[3])
    else if (match[4]) {
      push(tokens, first ? 'command' : /^-/.test(match[4]) ? 'flag' : 'plain', match[4])
      first = false
    }
  }
  return tokens
}

function tokenizeJs(code: string): CodeToken[] {
  const tokens: CodeToken[] = []
  const re =
    /(\s+)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}()[\].,;:=<>/*+\-!?|&%^~]+)|(.)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(code))) {
    if (match[1]) push(tokens, 'plain', match[1])
    else if (match[2]) push(tokens, 'comment', match[2])
    else if (match[3]) push(tokens, 'string', match[3])
    else if (match[4]) push(tokens, 'number', match[4])
    else if (match[5]) push(tokens, KEYWORDS.has(match[5]) ? 'keyword' : 'ident', match[5])
    else if (match[6]) push(tokens, 'punct', match[6])
    else if (match[7]) push(tokens, 'plain', match[7])
  }
  return tokens
}

/** Index just past the bracket that closes the one at `start`, skipping strings and nested braces. */
function closing(code: string, start: number, close: '>' | '}') {
  let depth = 0
  for (let i = start + 1; i < code.length; i++) {
    const c = code[i]
    if (c === '"' || c === "'" || c === '`') {
      while (++i < code.length && code[i] !== c) if (code[i] === '\\') i++
    } else if (c === close && depth === 0) return i + 1
    else if (c === '{') depth++
    else if (c === '}') depth--
  }
  return code.length
}

function tokenizeTsx(code: string): CodeToken[] {
  const tokens: CodeToken[] = []
  // A tag opens after an operator or bracket, so generics and comparisons stay plain JS.
  const opening = /(?<=^|[^\w$)\]\s]\s*|\breturn\s+)<(?=[A-Za-z>])/g
  let i = 0
  let depth = 0
  while (i < code.length) {
    if (!depth) {
      opening.lastIndex = i
      const next = opening.exec(code)?.index ?? code.length
      tokens.push(...tokenizeJs(code.slice(i, next)))
      if (next === code.length) break
      i = next
    }
    if (code[i] === '<') {
      const close = closing(code, i, '>')
      const [, open, name, inner, end] = code.slice(i, close).match(/^(<\/?)([\w.:-]*)([\s\S]*?)(\/?>|$)$/)!
      push(tokens, 'punct', open)
      push(tokens, /^[A-Z]/.test(name) ? 'component' : 'tag', name)
      tokens.push(...tokenizeAttrs(inner))
      push(tokens, 'punct', end)
      if (open === '</') depth--
      else if (end !== '/>') depth++
      i = close
    } else if (code[i] === '{') {
      const close = closing(code, i, '}')
      push(tokens, 'punct', '{')
      tokens.push(...tokenizeTsx(code.slice(i + 1, close - 1)))
      push(tokens, 'punct', '}')
      i = close
    } else {
      const next = code.slice(i).search(/[<{]/)
      const end = next < 0 ? code.length : i + next
      push(tokens, 'plain', code.slice(i, end))
      i = end
    }
  }
  return tokens
}

function tokenizeAttrs(source: string): CodeToken[] {
  const tokens: CodeToken[] = []
  const re = /(\s+)|([A-Za-z_:][\w:.-]*)(?:(=)(\{(?:[^{}]|\{[^{}]*\})*\}|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'))?|(\S+)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(source))) {
    if (match[1]) push(tokens, 'plain', match[1])
    else if (match[2]) {
      push(tokens, 'attr', match[2])
      if (match[3]) {
        push(tokens, 'punct', match[3])
        const value = match[4]
        if (value.startsWith('{')) {
          push(tokens, 'punct', '{')
          for (const piece of tokenizeJs(value.slice(1, -1))) tokens.push(piece)
          push(tokens, 'punct', '}')
        } else push(tokens, 'string', value)
      }
    } else if (match[5]) push(tokens, 'punct', match[5])
  }
  return tokens
}

/** Lightweight demo-only highlighter mapped to TOTEMui theme faces. */
export function highlight(code: string, lang = ''): CodeToken[] {
  const kind = lang.toLowerCase()
  if (kind === 'sh' || kind === 'bash' || kind === 'shell' || kind === 'zsh') return tokenizeShell(code)
  if (kind === 'tsx' || kind === 'jsx') return tokenizeTsx(code)
  if (kind === 'js' || kind === 'ts' || kind === 'javascript' || kind === 'typescript' || kind === 'mjs') {
    return tokenizeJs(code)
  }
  return tokenizeJs(code)
}
