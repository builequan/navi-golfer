import { MediaBlock } from '@/blocks/MediaBlock/Component'
import {
  DefaultNodeTypes,
  SerializedBlockNode,
  SerializedLinkNode,
  SerializedParagraphNode,
  type DefaultTypedEditorState,
} from '@payloadcms/richtext-lexical'
import {
  JSXConvertersFunction,
  LinkJSXConverter,
  RichText as ConvertRichText,
} from '@payloadcms/richtext-lexical/react'

import { CodeBlock, CodeBlockProps } from '@/blocks/Code/Component'

import type {
  BannerBlock as BannerBlockProps,
  CallToActionBlock as CTABlockProps,
  MediaBlock as MediaBlockProps,
  MermaidDiagramBlock as MermaidDiagramBlockProps,
} from '@/payload-types'
import { BannerBlock } from '@/blocks/Banner/Component'
import { CallToActionBlock } from '@/blocks/CallToAction/Component'
import { MermaidDiagramBlock } from '@/blocks/MermaidDiagram/Component'
import MermaidParagraph from './MermaidParagraph'
import { cn } from '@/utilities/ui'

type NodeTypes =
  | DefaultNodeTypes
  | SerializedBlockNode<CTABlockProps | MediaBlockProps | BannerBlockProps | CodeBlockProps | MermaidDiagramBlockProps>

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
  const { value, relationTo } = linkNode.fields.doc!
  if (typeof value !== 'object') {
    throw new Error('Expected value to be an object')
  }
  const slug = value.slug
  return relationTo === 'posts' ? `/posts/${slug}` : `/${slug}`
}

const jsxConverters: JSXConvertersFunction<NodeTypes> = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref }),
  // Custom code converter to handle Mermaid
  code: ({ node }) => {
    // Check if this is a Mermaid code block
    if (node.language === 'mermaid' && node.children && node.children.length > 0) {
      const codeText = node.children.map((child: any) => 
        child.type === 'code-highlight' ? child.text : ''
      ).join('')
      
      if (codeText) {
        return <MermaidParagraph text={codeText} />
      }
    }
    // Use default code converter for non-Mermaid code
    return defaultConverters.code ? defaultConverters.code({ node }) : null
  },
  // Custom paragraph converter to handle Mermaid code
  paragraph: ({ node, nodesToJSX }) => {
    // Check if this paragraph contains Mermaid code
    if (node.children && node.children.length > 0) {
      const firstChild = node.children[0]
      
      // Check for text that starts with ```mermaid
      if (firstChild.type === 'text') {
        const text = firstChild.text
        
        // Check if it's a Mermaid code block
        if (text.startsWith('```mermaid\n') && text.endsWith('```')) {
          // Extract the Mermaid code without the backticks
          const mermaidCode = text.replace(/^```mermaid\n/, '').replace(/\n?```$/, '')
          return <MermaidParagraph text={mermaidCode} />
        }
        
        // Also check for code-formatted Mermaid
        if (firstChild.format === 16) { // 16 is code format
          const mermaidKeywords = ['flowchart', 'graph', 'sequenceDiagram', 'gantt', 'pie', 'erDiagram', 'classDiagram', 'stateDiagram', 'journey', 'gitGraph']
          
          if (mermaidKeywords.some(keyword => text.trim().startsWith(keyword))) {
            return <MermaidParagraph text={text} />
          }
        }
      }
    }
    // Use default paragraph converter
    return defaultConverters.paragraph({ node, nodesToJSX })
  },
  blocks: {
    banner: ({ node }) => <BannerBlock className="col-start-2 mb-4" {...node.fields} />,
    mediaBlock: ({ node }) => (
      <MediaBlock
        className="col-start-1 col-span-3"
        imgClassName="m-0"
        {...node.fields}
        captionClassName="mx-auto max-w-[48rem]"
        enableGutter={false}
        disableInnerContainer={true}
      />
    ),
    code: ({ node }) => <CodeBlock className="col-start-2" {...node.fields} />,
    cta: ({ node }) => <CallToActionBlock {...node.fields} />,
    mermaidDiagram: ({ node }) => (
      <MermaidDiagramBlock className="col-start-2 mb-4" {...node.fields} />
    ),
  },
})

type Props = {
  data: DefaultTypedEditorState
  enableGutter?: boolean
  enableProse?: boolean
} & React.HTMLAttributes<HTMLDivElement>

export default function RichText(props: Props) {
  const { className, enableProse = true, enableGutter = true, ...rest } = props
  return (
    <ConvertRichText
      converters={jsxConverters}
      className={cn(
        'payload-richtext',
        {
          container: enableGutter,
          'max-w-none': !enableGutter,
          'mx-auto prose md:prose-md dark:prose-invert': enableProse,
        },
        className,
      )}
      {...rest}
    />
  )
}
