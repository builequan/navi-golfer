import matter from 'gray-matter'
import { marked } from 'marked'

interface MarkdownMeta {
  title?: string
  slug?: string
  author?: string
  date?: string
  modified?: string
  status?: string
  type?: string
  categories?: string[]
  tags?: string[]
  featured_image?: string
  featured_image_alt?: string
  excerpt?: string
  meta_description?: string
  meta_keywords?: string
  focus_keyphrase?: string
  enable_comments?: boolean
  enable_toc?: boolean
}

interface ConvertedContent {
  metadata: MarkdownMeta
  lexicalContent: any
  plainContent: string
  images: string[]
  mermaidDiagrams: Array<{
    code: string
    title?: string
  }>
  codeBlocks: Array<{
    code: string
    language: string
  }>
}

export async function convertMarkdownToLexical(markdownContent: string): Promise<ConvertedContent> {
  // Parse front matter
  const { data: metadata, content } = matter(markdownContent)
  
  // Extract all images
  const images: string[] = []
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g
  let match
  while ((match = imageRegex.exec(content)) !== null) {
    images.push(match[2])
  }
  
  // Extract mermaid diagrams as code blocks
  const mermaidDiagrams: Array<{ code: string; title?: string }> = []
  const mermaidRegex = /```(?:mermaid|Mermaid|MERMAID)\n([\s\S]*?)```/g
  let contentWithPlaceholders = content
  let mermaidIndex = 0
  
  while ((match = mermaidRegex.exec(content)) !== null) {
    const code = match[1].trim()
    mermaidDiagrams.push({ code, title: `Diagram ${mermaidIndex + 1}` })
    mermaidIndex++
  }
  
  // Replace mermaid blocks with placeholders
  contentWithPlaceholders = content.replace(
    /```(?:mermaid|Mermaid|MERMAID)\n[\s\S]*?```/g,
    '___MERMAID_PLACEHOLDER___'
  )
  
  // Extract other code blocks
  const codeBlocks: Array<{ code: string; language: string }> = []
  const codeRegex = /```(\w*)\n([\s\S]*?)```/g
  let codeIndex = 0
  
  while ((match = codeRegex.exec(contentWithPlaceholders)) !== null) {
    const language = match[1] || 'plaintext'
    const code = match[2].trim()
    if (language.toLowerCase() !== 'mermaid') {
      codeBlocks.push({ code, language })
      codeIndex++
    }
  }
  
  // Replace code blocks with placeholders
  contentWithPlaceholders = contentWithPlaceholders.replace(
    /```\w*\n[\s\S]*?```/g,
    '___CODE_PLACEHOLDER___'
  )
  
  // Parse the markdown content into structured nodes
  const lexicalContent = await parseMarkdownToLexical(
    contentWithPlaceholders,
    images,
    mermaidDiagrams,
    codeBlocks
  )
  
  // Get plain text content
  const plainContent = content
    .replace(/```[\s\S]*?```/g, '') // Remove code blocks
    .replace(/[#*`\[\]()!]/g, '') // Remove markdown syntax
    .trim()
  
  return {
    metadata: metadata as MarkdownMeta,
    lexicalContent,
    plainContent,
    images,
    mermaidDiagrams,
    codeBlocks,
  }
}

async function parseMarkdownToLexical(
  content: string,
  images: string[],
  mermaidDiagrams: Array<{ code: string; title?: string }>,
  codeBlocks: Array<{ code: string; language: string }>
): Promise<any> {
  const nodes: any[] = []
  let mermaidIndex = 0
  let codeIndex = 0
  const imageIndex = 0
  
  // Split content into lines for processing
  const lines = content.split('\n')
  let currentParagraph: string[] = []
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    // Handle headers
    if (line.match(/^#{1,6}\s+/)) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      const level = (line.match(/^#+/) || [''])[0].length
      const text = line.replace(/^#+\s+/, '').trim()
      nodes.push(createHeadingNode(text, level))
    }
    // Handle Mermaid placeholders
    else if (line.includes('___MERMAID_PLACEHOLDER___')) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      if (mermaidIndex < mermaidDiagrams.length) {
        const diagram = mermaidDiagrams[mermaidIndex]
        // Add the code block
        nodes.push(createCodeBlockNode(diagram.code, 'mermaid'))
        mermaidIndex++
      }
    }
    // Handle Code placeholders
    else if (line.includes('___CODE_PLACEHOLDER___')) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      if (codeIndex < codeBlocks.length) {
        const block = codeBlocks[codeIndex]
        nodes.push(createCodeBlockNode(block.code, block.language))
        codeIndex++
      }
    }
    // Handle lists - Convert to paragraphs with bullet/number prefix for now
    else if (line.match(/^[\-\*]\s+/)) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      // Create paragraph with bullet prefix
      const itemText = line.replace(/^[\-\*]\s+/, '').trim()
      nodes.push(createParagraphNode(`• ${itemText}`))
    }
    // Handle numbered lists
    else if (line.match(/^\d+\.\s+/)) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      // Create paragraph with number prefix
      const match = line.match(/^(\d+)\.\s+(.*)/)
      if (match) {
        const number = match[1]
        const itemText = match[2].trim()
        nodes.push(createParagraphNode(`${number}. ${itemText}`))
      }
    }
    // Handle blockquotes
    else if (line.match(/^>\s+/)) {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
      
      const quoteText = line.replace(/^>\s+/, '').trim()
      nodes.push(createQuoteNode(quoteText))
    }
    // Handle empty lines
    else if (line.trim() === '') {
      // Flush current paragraph
      if (currentParagraph.length > 0) {
        nodes.push(createParagraphNode(currentParagraph.join('\n')))
        currentParagraph = []
      }
    }
    // Regular content
    else {
      currentParagraph.push(line)
    }
  }
  
  // Flush any remaining paragraph
  if (currentParagraph.length > 0) {
    nodes.push(createParagraphNode(currentParagraph.join('\n')))
  }
  
  // If no nodes were created, add a default paragraph
  if (nodes.length === 0) {
    nodes.push(createParagraphNode('Content imported from markdown'))
  }
  
  return {
    root: {
      children: nodes,
      direction: 'ltr',
      format: '',
      indent: 0,
      type: 'root',
      version: 1,
    },
  }
}

function createHeadingNode(text: string, level: number): any {
  const tagMap: Record<number, string> = {
    1: 'h1',
    2: 'h2',
    3: 'h3',
    4: 'h4',
    5: 'h5',
    6: 'h6',
  }
  
  return {
    children: [createTextNode(text)],
    direction: 'ltr',
    format: '',
    indent: 0,
    type: 'heading',
    version: 1,
    tag: tagMap[level] || 'h2',
  }
}

function createParagraphNode(text: string): any {
  // Process inline formatting
  const children = processInlineFormatting(text)
  
  return {
    children,
    direction: 'ltr',
    format: '',
    indent: 0,
    type: 'paragraph',
    version: 1,
  }
}

function createListNode(items: string[], type: 'bullet' | 'number'): any {
  return {
    children: items.map((item, index) => ({
      children: [
        {
          children: [createTextNode(item)],
          direction: 'ltr',
          format: '',
          indent: 0,
          type: 'paragraph',
          version: 1,
        }
      ],
      direction: 'ltr',
      format: '',
      indent: 0,
      type: 'listitem',
      version: 1,
      value: index + 1,
    })),
    direction: 'ltr',
    format: '',
    indent: 0,
    type: 'list',
    version: 1,
    listType: type,
    start: 1,
    tag: type === 'bullet' ? 'ul' : 'ol',
  }
}

function createQuoteNode(text: string): any {
  return {
    children: [createTextNode(text)],
    direction: 'ltr',
    format: '',
    indent: 0,
    type: 'quote',
    version: 1,
  }
}

function createCodeBlockNode(code: string, language: string): any {
  // Create a proper Payload block node for Code
  return {
    type: 'block',
    fields: {
      blockName: '',
      blockType: 'code',
      code: code,
      language: language || 'plaintext',
    },
    format: '',
    version: 2,
  }
}

function createTextNode(text: string, format: number = 0): any {
  return {
    detail: 0,
    format,
    mode: 'normal',
    style: '',
    text,
    type: 'text',
    version: 1,
  }
}

function processInlineFormatting(text: string): any[] {
  const nodes: any[] = []
  
  // Simple processing - just handle bold and italic for now
  const processedText = text
  
  // Handle bold text
  const boldRegex = /\*\*(.*?)\*\*/g
  const parts = text.split(boldRegex)
  
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      // Regular text
      if (parts[i]) {
        // Check for italic
        const italicParts = parts[i].split(/\*(.*?)\*/g)
        for (let j = 0; j < italicParts.length; j++) {
          if (j % 2 === 0) {
            // Regular text
            if (italicParts[j]) {
              nodes.push(createTextNode(italicParts[j], 0))
            }
          } else {
            // Italic text
            if (italicParts[j]) {
              nodes.push(createTextNode(italicParts[j], 2)) // 2 = italic
            }
          }
        }
      }
    } else {
      // Bold text
      if (parts[i]) {
        nodes.push(createTextNode(parts[i], 1)) // 1 = bold
      }
    }
  }
  
  // If no nodes were created, just return the plain text
  if (nodes.length === 0) {
    nodes.push(createTextNode(text))
  }
  
  return nodes
}

// Helper function to extract excerpt from markdown
export function extractExcerpt(content: string, maxLength: number = 200): string {
  // Remove markdown syntax
  const plainText = content
    .replace(/^#+\s+/gm, '') // Remove headers
    .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
    .replace(/\*(.*?)\*/g, '$1') // Remove italic
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links
    .replace(/```[\s\S]*?```/g, '') // Remove code blocks
    .replace(/`([^`]+)`/g, '$1') // Remove inline code
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '') // Remove images
    .trim()
  
  // Truncate to max length
  if (plainText.length <= maxLength) {
    return plainText
  }
  
  // Find the last complete sentence within maxLength
  const truncated = plainText.substring(0, maxLength)
  const lastPeriod = truncated.lastIndexOf('.')
  const lastQuestion = truncated.lastIndexOf('?')
  const lastExclamation = truncated.lastIndexOf('!')
  
  const lastSentenceEnd = Math.max(lastPeriod, lastQuestion, lastExclamation)
  
  if (lastSentenceEnd > 0) {
    return plainText.substring(0, lastSentenceEnd + 1)
  }
  
  // If no sentence end found, truncate at last space
  const lastSpace = truncated.lastIndexOf(' ')
  if (lastSpace > 0) {
    return truncated.substring(0, lastSpace) + '...'
  }
  
  return truncated + '...'
}