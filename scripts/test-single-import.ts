import { importWordPressContent } from '../src/utilities/wordpress-import'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

async function testSingleImport() {
  console.log('=== Testing Single File Import ===\n')
  
  const payload = await getPayload({ config: configPromise })
  
  // Find and check a specific markdown file
  const fs = await import('fs')
  const path = await import('path')
  
  // Check both folders for Golf Terminology file
  const folders = [
    '/Users/builequan/Desktop/web/rewriteapp_try7/export/wordpress',
    '/Users/builequan/Desktop/web/rewriteapp_try7/export/japanese',
  ]
  
  let targetFile = null
  let targetFolder = null
  
  for (const folder of folders) {
    if (fs.existsSync(folder)) {
      const files = fs.readdirSync(folder)
      const termFile = files.find(f => f.toLowerCase().includes('terminology'))
      if (termFile) {
        targetFile = termFile
        targetFolder = folder
        console.log(`Found file: ${termFile} in ${folder}`)
        break
      }
    }
  }
  
  if (!targetFile) {
    console.log('No Golf Terminology file found')
    process.exit(1)
  }
  
  // Read the file to check its categories
  const content = fs.readFileSync(path.join(targetFolder, targetFile), 'utf-8')
  const lines = content.split('\n')
  
  console.log('\nFile frontmatter (first 30 lines):')
  lines.slice(0, 30).forEach(line => {
    if (line.includes('title:') || line.includes('categories:') || line.startsWith('  - ') || line.includes('```mermaid')) {
      console.log(line)
    }
  })
  
  // Check for mermaid diagrams
  const mermaidMatches = content.match(/```mermaid\n([\s\S]*?)```/g)
  if (mermaidMatches) {
    console.log(`\nFound ${mermaidMatches.length} mermaid diagram(s)`)
  }
  
  // Create temp folder with just this file
  const tempFolder = '/tmp/test-single-import'
  if (!fs.existsSync(tempFolder)) {
    fs.mkdirSync(tempFolder, { recursive: true })
  }
  fs.copyFileSync(path.join(targetFolder, targetFile), path.join(tempFolder, targetFile))
  
  // Clear existing post if it exists
  const slug = targetFile.replace('.md', '')
  const existing = await payload.find({
    collection: 'posts',
    where: {
      slug: { equals: slug }
    }
  })
  
  if (existing.docs.length > 0) {
    console.log(`\nDeleting existing post with slug: ${slug}`)
    for (const post of existing.docs) {
      try {
        await payload.delete({
          collection: 'posts',
          id: post.id
        })
      } catch (error) {
        console.log('Note: Could not delete post (revalidation error)')
      }
    }
  }
  
  // Import the file
  console.log('\n=== Importing File ===')
  const result = await importWordPressContent({
    folderPath: tempFolder,
    imagesFolder: '/Users/builequan/Desktop/web/rewriteapp_try7/export/images',
    dryRun: false,
    overwrite: true,
  })
  
  console.log('\nImport Results:')
  console.log(`- Success: ${result.success}`)
  console.log(`- Imported: ${result.imported}`)
  console.log(`- Failed: ${result.failed}`)
  
  if (result.errors.length > 0) {
    console.log('\nErrors:')
    result.errors.forEach(err => {
      console.log(`  - ${err.file}: ${err.error}`)
    })
  }
  
  // Check the imported post
  const posts = await payload.find({
    collection: 'posts',
    where: {
      slug: { equals: slug }
    },
    depth: 2
  })
  
  if (posts.docs.length > 0) {
    const post = posts.docs[0]
    console.log('\n=== Imported Post Details ===')
    console.log(`Title: ${post.title}`)
    console.log(`Slug: ${post.slug}`)
    console.log(`Language: ${post.language}`)
    
    if (post.categories && post.categories.length > 0) {
      console.log('\nCategories:')
      post.categories.forEach((cat: any) => {
        if (typeof cat === 'object') {
          const parentInfo = cat.parent ? ` (child of ${cat.parent.title || cat.parent})` : ' (parent category)'
          console.log(`  - ${cat.title} (${cat.slug})${parentInfo}`)
        } else {
          console.log(`  - Category ID: ${cat}`)
        }
      })
    } else {
      console.log('\nNo categories assigned')
    }
    
    // Check if content has mermaid blocks
    if (post.content && post.content.root && post.content.root.children) {
      const mermaidBlocks = post.content.root.children.filter((child: any) => 
        child.type === 'block' && child.fields && child.fields.blockType === 'mermaidDiagram'
      )
      console.log(`\nMermaid diagram blocks in content: ${mermaidBlocks.length}`)
      
      if (mermaidBlocks.length > 0) {
        console.log('Mermaid block sample:')
        const firstBlock = mermaidBlocks[0]
        console.log(`  - Title: ${firstBlock.fields.title}`)
        console.log(`  - Code preview: ${firstBlock.fields.diagramCode.substring(0, 50)}...`)
      }
    }
  } else {
    console.log('\nPost not found after import')
  }
  
  process.exit(0)
}

testSingleImport().catch(error => {
  console.error('Error:', error)
  process.exit(1)
})