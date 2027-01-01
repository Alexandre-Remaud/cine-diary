import { getLetterboxdFile, parseLetterboxd } from '@/utils/import/letterboxd'
import type { ImportTitle } from '@/utils/import/titles'
import { parseTrakt } from '@/utils/import/trakt'
import { isZip, readZip, type ZipEntry } from '@/utils/import/zip'

// An archive, or its files: Safari unpacks the archives it downloads
async function listFiles(files: File[]): Promise<ZipEntry[]> {
  const lists = await Promise.all(
    files.map(async (file) => {
      const data = await new Response(file).arrayBuffer()
      if (isZip(data)) return readZip(data)
      return [{ path: file.name, text: async () => new TextDecoder().decode(data) }]
    }),
  )
  return lists.flat()
}

// The titles of an export of Letterboxd or Trakt. Empty when none of the files is one.
export async function readExport(files: File[]): Promise<ImportTitle[]> {
  const letterboxd: Parameters<typeof parseLetterboxd>[0] = {}
  const trakt: Parameters<typeof parseTrakt>[0] = []
  for (const { path, text } of await listFiles(files)) {
    const name = getLetterboxdFile(path)
    if (name) letterboxd[name] = await text()
    else if (path.endsWith('.json')) trakt.push({ path, text: await text() })
  }
  return [...parseLetterboxd(letterboxd), ...parseTrakt(trakt)]
}
