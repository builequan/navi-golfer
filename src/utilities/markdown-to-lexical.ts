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
  mermaidDiagrams: string[]
}

export async function convertMarkdownToLexical(markdownContent: string): Promise<ConvertedContent> {
  // Parse front matter
  const { data: metadata, content } = matter(markdownContent)
  
  // Extract images
  const images: string[] = []
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g
  let match
  while ((match = imageRegex.exec(content)) !== null) {
    images.push(match[2])
  }
  
  // Extract mermaid diagrams and remove them from content
  const mermaidDiagrams: string[] = []
  const mermaidRegex = /```mermaid\n([\s\S]*?)```/g
  let contentWithoutMermaid = content
  while ((match = mermaidRegex.exec(content)) !== null) {
    mermaidDiagrams.push(match[1].trim())
  }
  // Remove mermaid blocks from content for text processing
  contentWithoutMermaid = content.replace(/```mermaid\n[\s\S]*?```/g, '')
  
  // Convert markdown to HTML first
  const html = await marked.parse(contentWithoutMermaid)
  
  // Create a more proper Lexical structure from HTML
  const tempDiv = typeof document !== 'undefined' ? document.createElement('div') : null
  let textContent = contentWithoutMermaid
  
  if (tempDiv) {
    tempDiv.innerHTML = html
    textContent = tempDiv.textContent || tempDiv.innerText || contentWithoutMermaid
  } else {
    // Server-side: strip HTML tags
    textContent = html.replace(/<[^>]*>/g, '')
  }
  
  // Split content into paragraphs
  const paragraphs = textContent.split('\n\n').filter(p => p.trim())
  
  const lexicalContent = {
    root: {
      children: paragraphs.length > 0 ? paragraphs.map(paragraph => ({
        children: [
          {
            detail: 0,
            format: 0,
            mode: 'normal',
            style: '',
            text: paragraph.trim(),
            type: 'text',
            version: 1,
          },
        ],
        direction: 'ltr',
        format: '',
        indent: 0,
        type: 'paragraph',
        version: 1,
      })) : [
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text: 'Content imported from markdown',
              type: 'text',
              version: 1,
            },
          ],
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
      type: 'root',
      version: 1,
    },
  }
  
  // Get plain text content
  const plainContent = content.replace(/[#*`\[\]()!]/g, '').trim()
  
  return {
    metadata: metadata as MarkdownMeta,
    lexicalContent,
    plainContent,
    images,
    mermaidDiagrams,
  }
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