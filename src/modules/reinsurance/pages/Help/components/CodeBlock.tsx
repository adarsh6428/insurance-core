/**
 * CodeBlock Component for displaying code examples
 */
import { Check, Copy } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'

interface ICodeBlockProps {
  code: string
  language?: string
  title?: string
}

export const CodeBlock: React.FC<ICodeBlockProps> = ({ code, language = 'typescript', title }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="my-4 rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden">
      {title && (
        <div className="bg-gray-100 dark:bg-gray-800 px-4 py-2 border-b border-gray-300 dark:border-gray-700 flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{language}</span>
        </div>
      )}
      <div className="relative">
        <pre className="bg-gray-900 dark:bg-gray-950 text-gray-100 p-4 overflow-x-auto text-sm">
          <code>{code}</code>
        </pre>
        <button
          type="button"
          onClick={handleCopy}
          className="absolute top-2 right-2 p-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors"
          title="Copy code"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-400" />}
        </button>
      </div>
    </div>
  )
}
