'use client'

import React, { useEffect, useRef } from 'react'
import mermaid from 'mermaid'

type Props = {
  diagramCode: string
  title?: string
  caption?: string
}

export const MermaidDiagram: React.FC<Props> = ({ diagramCode, title, caption }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isError, setIsError] = React.useState(false)

  useEffect(() => {
    if (containerRef.current && diagramCode) {
      mermaid.initialize({ 
        startOnLoad: true,
        theme: 'default',
        securityLevel: 'loose',
        flowchart: {
          htmlLabels: true,
          curve: 'basis',
        },
      })

      const renderDiagram = async () => {
        try {
          setIsError(false)
          containerRef.current!.innerHTML = ''
          const id = `mermaid-${Date.now()}`
          
          // Clean up the diagram code - remove any potential issues
          const cleanCode = diagramCode
            .trim()
            .replace(/^\`\`\`mermaid\s*/i, '')
            .replace(/\`\`\`\s*$/, '')
            .trim()
          
          const { svg } = await mermaid.render(id, cleanCode)
          containerRef.current!.innerHTML = svg
        } catch (error) {
          console.error('Error rendering Mermaid diagram:', error)
          console.error('Diagram code:', diagramCode)
          setIsError(true)
        }
      }

      renderDiagram()
    }
  }, [diagramCode])

  return (
    <div className="my-8">
      {title && (
        <h3 className="text-lg font-semibold mb-4 text-center">{title}</h3>
      )}
      <div className="flex justify-center">
        {isError ? (
          <div className="p-4 bg-red-50 border border-red-200 rounded">
            <p className="text-red-600">Error rendering diagram. Please check the Mermaid syntax.</p>
            <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-x-auto">
              <code>{diagramCode}</code>
            </pre>
          </div>
        ) : (
          <div 
            ref={containerRef} 
            className="mermaid-diagram max-w-full overflow-x-auto"
          />
        )}
      </div>
      {caption && (
        <p className="text-sm text-gray-600 text-center mt-4 italic">{caption}</p>
      )}
    </div>
  )
}