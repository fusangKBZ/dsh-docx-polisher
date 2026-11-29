import JSZip from 'jszip'

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * Create a realistic minimal .docx buffer with typical GB/T 9704 defects for testing:
 * - Wrong margins (25.4mm instead of 37/35/28/26mm)
 * - No footer page number
 * - Title in Calibri 14pt left-aligned with trailing period
 * - Salutation with half-width colon
 * - Level 2 heading using half-width "(一)", level 3 using "1、"
 * - Body with manual leading spaces, wrong font, half-width punctuation
 * - Chinese character date ("二〇二六年十一月二十九日")
 * - Consecutive blank lines
 */
export async function createDefectiveGovdocBuffer(): Promise<Uint8Array> {
  const zip = new JSZip()

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  )

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  )

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`,
  )

  const paragraphs = [
    '关于进一步推进数字化政务服务提质增效的通知。',
    '各有关单位:',
    '一、总体要求。',
    '    为深入贯彻数字政府建设部署,要抓紧把各部门的数据都打通,让大家办事少跑腿。',
    '',
    '',
    '(一)加快数据共享开放',
    '1、统筹推进跨部门数据互联互通。',
    '信息化建设领导小组办公室',
    '二〇二六年十一月二十九日',
  ]

  const pXml = paragraphs
    .map(
      text => `    <w:p>
      <w:pPr><w:jc w:val="left"/></w:pPr>
      <w:r>
        <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="宋体"/><w:sz w:val="24"/></w:rPr>
        <w:t xml:space="preserve">${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`,
    )
    .join('\n')

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
${pXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`,
  )

  return zip.generateAsync({ type: 'uint8array' })
}
