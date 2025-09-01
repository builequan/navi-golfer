'use client'

import React, { useEffect, useRef } from 'react'
import { marked } from 'marked'
import mermaid from 'mermaid'

interface ImportedPostContentProps {
  content: any
  className?: string
}

export default function ImportedPostContent({ content, className = '' }: ImportedPostContentProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    // Initialize mermaid
    mermaid.initialize({ 
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
    })
    
    // Render mermaid diagrams after content is loaded
    if (contentRef.current) {
      const mermaidElements = contentRef.current.querySelectorAll('.mermaid')
      mermaidElements.forEach(async (element, index) => {
        const graphDefinition = element.textContent || ''
        try {
          const id = `mermaid-${Date.now()}-${index}`
          const { svg } = await mermaid.render(id, graphDefinition)
          element.innerHTML = svg
        } catch (error) {
          console.error('Mermaid rendering error:', error)
          element.innerHTML = `<pre class="text-red-500">Error rendering diagram</pre>`
        }
      })
    }
  }, [content])
  
  // Extract text from Lexical content structure
  const extractContent = (data: any): string => {
    if (!data) return ''
    
    // If it's a simple text structure from our import
    if (data.root && data.root.children && data.root.children.length > 0) {
      const firstChild = data.root.children[0]
      if (firstChild.children && firstChild.children[0] && firstChild.children[0].text) {
        return firstChild.children[0].text
      }
    }
    
    // If it's already a string
    if (typeof data === 'string') {
      return data
    }
    
    return JSON.stringify(data)
  }
  
  const renderContent = () => {
    const rawContent = extractContent(content)
    
    if (!rawContent) {
      return <p className="text-gray-500">No content available</p>
    }
    
    // Process the content to handle mermaid blocks
    let processedContent = rawContent
    
    // Convert mermaid code blocks to div elements
    processedContent = processedContent.replace(
      /```mermaid\n([\s\S]*?)```/g,
      (match, diagram) => {
        return `<div class="mermaid my-8">${diagram.trim()}</div>`
      }
    )
    
    // Configure marked options
    marked.setOptions({
      breaks: true,
      gfm: true,
    })
    
    // Convert markdown to HTML
    const htmlContent = marked.parse(processedContent)
    
    return (
      <div 
        ref={contentRef}
        className="prose prose-lg max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    )
  }
  
  return (
    <div className={className}>
      {renderContent()}
    </div>
  )
}