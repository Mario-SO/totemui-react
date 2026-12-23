import { highlight } from './highlight.js'
import './Code.css'

export default function Code({ code, lang = '' }: { code: string; lang?: string }) {
  return (
    <pre className="demo-Code" tabIndex={0} data-lang={lang || undefined}><code className="demo-Code">{
      highlight(code, lang).map((token, i) =>
        <span key={i} className={`demo-Code ${token.type}`}>{token.text}</span>)
    }</code></pre>
  )
}
