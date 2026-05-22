# CodeEditor

A reusable code editor component built on **CodeMirror 6**. Supports multiple built-in languages, custom DSL grammars, autocomplete, linting, dark mode, and an imperative handle for programmatic control.

**Location:** `src/components/ui/CodeEditor/`

---

## Quick Start

```tsx
import { CodeEditor } from '@/components/ui'

function MyPage() {
    const [code, setCode] = useState('console.log("hello");')

    return (
        <CodeEditor
            language="javascript"
            value={code}
            onChange={setCode}
            placeholder="Write some code..."
        />
    )
}
```

---

## Props

| Prop             | Type                                                   | Default      | Description                                                         |
| ---------------- | ------------------------------------------------------ | ------------ | ------------------------------------------------------------------- |
| `value`          | `string`                                               | **required** | Editor content (controlled)                                         |
| `onChange`       | `(value: string) => void`                              | **required** | Called on every edit                                                |
| `onBlur`         | `() => void`                                           | —            | Called when editor loses focus                                      |
| `language`       | `SupportedLanguage \| SupportedLanguage[] \| 'custom'` | —            | Language mode(s) for syntax highlighting                            |
| `customLanguage` | `Extension`                                            | —            | Custom CodeMirror language extension (use with `language="custom"`) |
| `extensions`     | `Extension[]`                                          | —            | Additional CodeMirror extensions                                    |
| `completions`    | `CompletionSource`                                     | —            | Custom autocomplete source                                          |
| `diagnostics`    | `(view: EditorView) => Diagnostic[]`                   | —            | Custom linting/diagnostics                                          |
| `placeholder`    | `string`                                               | —            | Placeholder text when editor is empty                               |
| `readOnly`       | `boolean`                                              | `false`      | Make editor read-only                                               |
| `lineNumbers`    | `boolean`                                              | `true`       | Show line numbers gutter                                            |
| `lineWrapping`   | `boolean`                                              | `false`      | Wrap long lines                                                     |
| `minHeight`      | `string`                                               | `'120px'`    | Minimum / initial height (CSS value)                                |
| `maxHeight`      | `string`                                               | —            | Maximum height (CSS value)                                          |
| `error`          | `string`                                               | —            | Error message — adds red border + shows error text below            |
| `className`      | `string`                                               | —            | Extra CSS class on wrapper                                          |
| `theme`          | `'light' \| 'dark' \| 'auto'`                          | `'auto'`     | Theme mode. `'auto'` reads the `dark` class on `<html>`             |

### Supported Languages

`'javascript'` · `'typescript'` · `'csharp'` · `'cpp'` · `'html'` · `'css'` · `'json'` · `'sql'` · `'xml'` · `'markdown'` · `'python'`

---

## Imperative Handle (ref)

Use a ref to programmatically control the editor.

```tsx
import { useRef } from 'react'
import { CodeEditor, type ICodeEditorHandle } from '@/components/ui'

function MyEditor() {
    const editorRef = useRef<ICodeEditorHandle>(null)

    return (
        <>
            <button
                onClick={() => editorRef.current?.insertText('// inserted\n')}
            >
                Insert Comment
            </button>
            <button onClick={() => editorRef.current?.focus()}>
                Focus Editor
            </button>
            <button onClick={() => editorRef.current?.clear()}>Clear</button>

            <CodeEditor
                ref={editorRef}
                language="javascript"
                value={code}
                onChange={setCode}
            />
        </>
    )
}
```

### Handle Methods

| Method              | Signature                  | Description                                                 |
| ------------------- | -------------------------- | ----------------------------------------------------------- |
| `insertText`        | `(text: string) => void`   | Insert text at cursor position (also triggers autocomplete) |
| `replaceAll`        | `(text: string) => void`   | Replace entire editor content                               |
| `getCursorPosition` | `() => number`             | Get current cursor offset                                   |
| `focus`             | `() => void`               | Focus the editor                                            |
| `clear`             | `() => void`               | Clear all content and focus                                 |
| `getView`           | `() => EditorView \| null` | Access the raw CodeMirror EditorView for advanced use       |

---

## Examples

### 1. Basic — Single Language

```tsx
<CodeEditor
    language="javascript"
    value={code}
    onChange={setCode}
    placeholder="Write JavaScript..."
/>
```

### 2. TypeScript with Line Numbers Off

```tsx
<CodeEditor
    language="typescript"
    value={code}
    onChange={setCode}
    lineNumbers={false}
    lineWrapping
    minHeight="200px"
/>
```

### 3. JSON Viewer (Read-Only)

```tsx
<CodeEditor
    language="json"
    value={JSON.stringify(data, null, 2)}
    onChange={() => {}}
    readOnly
    minHeight="100px"
    maxHeight="400px"
/>
```

### 4. SQL with Custom Height

```tsx
<CodeEditor
    language="sql"
    value={query}
    onChange={setQuery}
    placeholder="SELECT * FROM ..."
    minHeight="160px"
/>
```

### 5. Multiple Languages in One Editor

When multiple languages are passed, all their grammars load together so keywords from each language are highlighted simultaneously.

```tsx
<CodeEditor
    language={['javascript', 'csharp', 'css']}
    value={code}
    onChange={setCode}
/>
```

### 6. Custom Language (DSL)

Use `language="custom"` with a `customLanguage` extension for your own grammar.

```tsx
import { StreamLanguage } from '@codemirror/language'

const myDslParser = StreamLanguage.define({
    name: 'my-dsl',
    startState: () => ({}),
    token(stream) {
        if (stream.match(/@\w+/)) return 'keyword'
        if (stream.match(/\d+/)) return 'number'
        stream.next()
        return null
    },
})

;<CodeEditor
    language="custom"
    customLanguage={myDslParser}
    value={dslCode}
    onChange={setDslCode}
/>
```

### 7. Custom Autocomplete

Provide a CodeMirror `CompletionSource` to add your own autocomplete.

```tsx
import type {
    CompletionContext,
    CompletionResult,
} from '@codemirror/autocomplete'

function myCompletions(ctx: CompletionContext): CompletionResult | null {
    const word = ctx.matchBefore(/\w*/)
    if (!word || (word.from === word.to && !ctx.explicit)) return null

    return {
        from: word.from,
        options: [
            { label: 'myFunction', type: 'function', info: 'Does something' },
            { label: 'myVariable', type: 'variable', detail: 'string' },
        ],
    }
}

;<CodeEditor
    language="javascript"
    value={code}
    onChange={setCode}
    completions={myCompletions}
/>
```

### 8. Custom Diagnostics (Linting)

Provide a function that returns `Diagnostic[]` to show inline errors/warnings.

```tsx
import type { EditorView } from '@codemirror/view'
import type { Diagnostic } from '@codemirror/lint'

function myLinter(view: EditorView): Diagnostic[] {
    const diagnostics: Diagnostic[] = []
    const doc = view.state.doc.toString()

    // Flag any line containing "TODO"
    const regex = /TODO/g
    let match
    while ((match = regex.exec(doc)) !== null) {
        diagnostics.push({
            from: match.index,
            to: match.index + match[0].length,
            severity: 'warning',
            message: 'Unresolved TODO found',
        })
    }

    return diagnostics
}

;<CodeEditor
    language="javascript"
    value={code}
    onChange={setCode}
    diagnostics={myLinter}
/>
```

### 9. With Error State

```tsx
<CodeEditor
    language="json"
    value={jsonText}
    onChange={setJsonText}
    error={isValidJson ? undefined : 'Invalid JSON syntax'}
/>
```

### 10. Dark Mode

Theme is `'auto'` by default — it reads the `dark` class on `<html>` (standard Tailwind dark mode). You can force a theme:

```tsx
<CodeEditor language="python" value={code} onChange={setCode} theme="dark" />
```

---

## Built-in Features

These work automatically — no configuration needed:

- **Syntax highlighting** — per-language via CodeMirror grammar
- **Bracket matching** — matching brackets highlighted
- **Auto-close brackets** — `(`, `[`, `{`, `"`, `'` auto-close
- **Undo / Redo** — `Ctrl+Z` / `Ctrl+Shift+Z`
- **Search & Replace** — `Ctrl+F` (when line numbers enabled)
- **Code folding** — fold arrows in gutter (when line numbers enabled)
- **Indent with Tab** — `Tab` / `Shift+Tab`
- **Selection highlighting** — other occurrences of selected text are highlighted
- **Dark mode** — auto-detects from Tailwind `dark` class
- **Resizable** — user can drag the bottom-right corner to resize vertically

---

## File Structure

```
src/components/ui/CodeEditor/
├── index.ts              — Barrel exports
├── CodeEditor.tsx        — Main component (forwardRef + imperative handle)
├── useCodeEditor.ts      — Core hook (EditorView lifecycle, compartments, sync)
├── editorTheme.ts        — Light + dark themes matching project Tailwind styling
├── languageMap.ts        — Language name → CodeMirror extension registry
└── README.md             — This file
```

---

## Advanced: Raw EditorView Access

For anything not covered by the props/handle, you can access the CodeMirror `EditorView` directly:

```tsx
const editorRef = useRef<ICodeEditorHandle>(null)

function doAdvancedThing() {
    const view = editorRef.current?.getView()
    if (!view) return

    // Use any CodeMirror 6 API directly
    const cursor = view.state.selection.main.head
    const line = view.state.doc.lineAt(cursor)
    console.log('Current line:', line.text)
}
```

---

## Import Paths

```tsx
// From shared UI barrel (recommended)
import { CodeEditor } from '@/components/ui'
import type {
    ICodeEditorProps,
    ICodeEditorHandle,
    SupportedLanguage,
} from '@/components/ui'

// Direct import
import { CodeEditor } from '@/components/ui/CodeEditor'
import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'
```
