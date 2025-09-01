'use client'

import React from 'react'
import dynamic from 'next/dynamic'

// Dynamically import RichText with error boundary
const RichText = dynamic(() => import('./index'), {
  ssr: false,
  loading: () => <div className="animate-pulse bg-gray-200 h-96 rounded"></div>,
})

type Props = {
  data: any
  enableGutter?: boolean
  enableProse?: boolean
} & React.HTMLAttributes<HTMLDivElement>

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('RichText rendering error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}

export default function SafeRichText({ data, ...props }: Props) {
  // Check if data exists and has the expected structure
  if (!data || typeof data !== 'object') {
    return (
      <div className="prose max-w-none mx-auto p-4">
        <p className="text-gray-500">Content is being processed...</p>
      </div>
    )
  }

  // If data has a simple text structure (from our import), render it simply
  if (data.root && data.root.children && data.root.children.length > 0) {
    const firstChild = data.root.children[0]
    if (firstChild.children && firstChild.children[0] && firstChild.children[0].text) {
      const text = firstChild.children[0].text
      
      // Simple markdown-like rendering
      const paragraphs = text.split('\n\n')
      
      return (
        <div className="prose max-w-none mx-auto">
          {paragraphs.map((paragraph: string, index: number) => {
            // Handle headers
            if (paragraph.startsWith('# ')) {
              return <h1 key={index}>{paragraph.slice(2)}</h1>
            }
            if (paragraph.startsWith('## ')) {
              return <h2 key={index}>{paragraph.slice(3)}</h2>
            }
            if (paragraph.startsWith('### ')) {
              return <h3 key={index}>{paragraph.slice(4)}</h3>
            }
            
            // Handle bold text
            const formattedText = paragraph.replace(
              /\*\*(.*?)\*\*/g,
              '<strong>$1</strong>'
            )
            
            return (
              <p 
                key={index} 
                dangerouslySetInnerHTML={{ __html: formattedText }}
              />
            )
          })}
        </div>
      )
    }
  }

  // Try to render with the actual RichText component
  return (
    <ErrorBoundary
      fallback={
        <div className="prose max-w-none mx-auto p-4">
          <p className="text-gray-500">
            Unable to display content. Please check the content format.
          </p>
        </div>
      }
    >
      <RichText data={data} {...props} />
    </ErrorBoundary>
  )
}