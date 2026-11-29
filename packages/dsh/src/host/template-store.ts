import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  TemplateRegistry,
  type TemplateStorageAdapter,
  type TemplateStoreData,
} from '@docx-polisher/core'

export type { TemplateStoreData }

function createNodeFsTemplateAdapter(homeDir?: string): TemplateStorageAdapter {
  const base = homeDir && homeDir.trim() !== '' ? homeDir : join(homedir(), '.dsh')
  const filePath = join(base, 'docx-polisher-templates.json')
  const legacyFilePath = join(base, 'govdoc-templates.json')

  return {
    async load(): Promise<Partial<TemplateStoreData> | null> {
      for (const candidate of [filePath, legacyFilePath]) {
        try {
          const text = await readFile(candidate, 'utf8')
          return JSON.parse(text) as Partial<TemplateStoreData>
        } catch {
          // try next candidate
        }
      }
      return null
    },
    async save(data: TemplateStoreData): Promise<void> {
      await mkdir(dirname(filePath), { recursive: true })
      await writeFile(filePath, JSON.stringify(data, null, 2), 'utf8')
    },
  }
}

export class TemplateStore extends TemplateRegistry {
  constructor(homeDir?: string) {
    super(createNodeFsTemplateAdapter(homeDir))
  }
}
