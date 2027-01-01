const END_SIGNATURE = 0x06054b50
const ENTRY_SIGNATURE = 0x02014b50
const END_SIZE = 22
const STORED = 0
const DEFLATED = 8

export interface ZipEntry {
  path: string
  text: () => Promise<string>
}

export const isZip = (data: ArrayBuffer) =>
  data.byteLength >= END_SIZE && new DataView(data).getUint16(0, false) === 0x504b

// The files of an archive, each read only when asked. The browser already knows how to inflate:
// only the table of contents, at the end of the archive, is read here.
export function readZip(data: ArrayBuffer): ZipEntry[] {
  const view = new DataView(data)
  const decoder = new TextDecoder()

  let end = data.byteLength - END_SIZE
  while (end >= 0 && view.getUint32(end, true) !== END_SIGNATURE) end--
  if (end < 0) throw new Error('Not a complete archive')

  const entries: ZipEntry[] = []
  const count = view.getUint16(end + 10, true)
  let offset = view.getUint32(end + 16, true)
  for (let i = 0; i < count; i++) {
    if (view.getUint32(offset, true) !== ENTRY_SIGNATURE) throw new Error('Damaged archive')
    const method = view.getUint16(offset + 10, true)
    const size = view.getUint32(offset + 20, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    const start = view.getUint32(offset + 42, true)
    const path = decoder.decode(new Uint8Array(data, offset + 46, nameLength))
    offset += 46 + nameLength + extraLength + commentLength

    entries.push({
      path,
      text: async () => {
        // The name and the extra field are repeated before the content, with their own lengths
        const content =
          start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true)
        const bytes = new Uint8Array(data, content, size)
        if (method === STORED) return decoder.decode(bytes)
        if (method !== DEFLATED) throw new Error('Unknown compression')
        const inflated = new Response(bytes).body!.pipeThrough(
          new DecompressionStream('deflate-raw'),
        )
        return new Response(inflated).text()
      },
    })
  }
  return entries
}
