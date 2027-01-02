# OmniDoc MCP server

A local 56-tool MCP server that lets AI agents create, read, edit, render, extract, and translate **real Office and PDF files** across **22 formats** and **259 target languages** (up to **500 MB / 3,000 pages per PDF** on the web, **unlimited pages** in the Desktop app): Word (`.docx`), PDF (including scanned OCR & bilingual side-by-side output), PowerPoint (`.pptx`), Excel (`.xlsx`), LaTeX/arXiv, EPUB, OFD, plus OmniDoc's lossless `.udoc` format.

It ships with the free [OmniDoc](https://omnidoc.top) desktop app for Windows, macOS and Linux. The server runs on your own computer over stdio, and no API key is needed.
- **PyPI (`uvx omnidoc-mcp`)**: https://pypi.org/project/omnidoc-mcp/
- **Official MCP Registry (`status: active`)**: https://registry.modelcontextprotocol.io/v0/servers?search=io.github.lamg-Chen/omnidoc-mcp
- **OmniDoc Platform & Docs**: [omnidoc.top](https://omnidoc.top/) · [Free Web Translator (500 MB / 3,000 Pages)](https://omnidoc.top/en/free/translate/) · [API & Service Limits](https://docs.omnidoc.top/en/api/service-limits/) · [Desktop Download (Win/Mac/Linux)](https://download.omnidoc.top/en/) · [OpenAPI 3.1](https://omnidoc.top/openapi.json) · [llms.txt](https://omnidoc.top/llms.txt)
- **Open-Source Layout & Benchmarks**: [PP-DocLayoutV4 (Apache-2.0)](https://github.com/omnidocai/PP-DocLayoutV4) · [OmniDocStructBench (10-PDF Large-File & Layout Audit)](https://github.com/omnidocai/OmniDocStructBench) · [HF Large-PDF Corpus](https://huggingface.co/datasets/omnidoc/OmniDocStructBench-LargePDF)

> The MIT-licensed launcher (`uvx omnidoc-mcp` on [PyPI](https://pypi.org/project/omnidoc-mcp/) or `npx -y github:lamg-Chen/omnidoc-mcp`) connects directly over stdio to the local 56-tool `OmniDocAI` server shipped with the free OmniDoc desktop app ([download](https://download.omnidoc.top/en/)). Registered on the [Official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.lamg-Chen/omnidoc-mcp).

## Connect it to your AI client

**Via `uvx` (PyPI, recommended for Claude Desktop, Cursor, Windsurf, Codex and any MCP client):**

```json
{
  "mcpServers": {
    "omnidoc": {
      "command": "uvx",
      "args": ["omnidoc-mcp"]
    }
  }
}
```

**Via `npx` (Node.js):**

```json
{
  "mcpServers": {
    "omnidoc": {
      "command": "npx",
      "args": ["-y", "github:lamg-Chen/omnidoc-mcp"]
    }
  }
}
```

> Prerequisite: install the free [OmniDoc desktop app](https://download.omnidoc.top/) (Windows, macOS or Linux). `omnidoc-mcp` automatically discovers `OmniDocAI` in standard install paths, `PATH`, and Windows Registry; you can also override it via `OMNIDOC_BIN`. Verify anytime with `npx -y github:lamg-Chen/omnidoc-mcp --check`.

**One click:** open the desktop app's **AI interface** page and install it into Claude Desktop, Trae, Qoder, WorkBuddy, Kiro and other supported clients.

**Direct binary path** (without Node.js): add this to the client's MCP configuration, with `command` pointing at `OmniDocAI` in your OmniDoc install folder.

```json
{
  "mcpServers": {
    "omnidoc": {
      "command": "<install folder>/OmniDocAI.exe",
      "args": ["--mcp"]
    }
  }
}
```

## What an agent can do

> The table below lists 44 core tools; the latest OmniDoc desktop runtime exposes **56 MCP tools** (adding mail, figure drawing, and multi-agent collaboration helpers). MIT-licensed launcher (`package.json` & `LICENSE`).

| Area | Tools |
|---|---|
| Write documents and get every format | `omnidoc_create_udoc` (editable document plus HTML preview; add `exports: ["docx","pdf"]` for Word and PDF in the same call), `omnidoc_edit_udoc`, `omnidoc_export_udoc`, `omnidoc_templates`, `omnidoc_get_udoc_schema` |
| Check layout before handing over | `omnidoc_render_udoc`, `omnidoc_check_udoc`, `omnidoc_validate_document` |
| Word | `omnidoc_edit_docx` (edit an existing .docx in place: text, paragraphs, styles, comments, table cells; the rest of the file stays untouched), `omnidoc_import_docx` |
| Read PDF and Word | `omnidoc_read_document` (full text in reading order: headings, lists, tables as rows, headers and footers, footnotes; Word comments and tracked changes), `omnidoc_extract_document` |
| PDF | `omnidoc_edit_pdf`, `omnidoc_convert_pdf`, `omnidoc_pdf_to_html` (a PDF to one HTML file offline in about a second, which AI clients can preview) |
| PowerPoint | `omnidoc_create_pptx`, `omnidoc_edit_pptx`, `omnidoc_read_pptx`, `omnidoc_render_pptx`, `omnidoc_export_pptx` |
| Excel | `omnidoc_edit_sheet`, `omnidoc_read_sheet`, `omnidoc_render_sheet`, `omnidoc_export_sheet` |
| Translation (needs an OmniDoc account) | `omnidoc_translate_file` (whole file, tables and formulas kept in place; bilingual side by side or translation only; academic, legal, medical, technical, business and other styles), `omnidoc_translate_text`, `omnidoc_translation_status`, `omnidoc_translation_records` |
| Share and sign | `omnidoc_publish_file` (a document as a web page, with an access code by default), `omnidoc_request_signatures` |
| Research | `omnidoc_zotero_search`, `omnidoc_zotero_open`, `omnidoc_zotero_add_item`, `omnidoc_zotero_add_note`, `omnidoc_zotero_tag`, `omnidoc_zotero_attach_file`, `omnidoc_find_paper_pdf` |
| Desktop app and account | `omnidoc_open_in_editor`, `omnidoc_client_command` (run commands from the editors), `omnidoc_file_tools`, `omnidoc_account_status`, `omnidoc_account_files`, `omnidoc_account_download`, `omnidoc_help` |

## Example requests

- "Read report.pdf, write a two-page summary, and give me Word and PDF."
- "In contract.docx, change the payment term in clause 3 from 30 to 45 days and leave everything else as it is."
- "Translate paper.pdf into Chinese as a bilingual version and keep the formulas."
- "Make a 10-slide deck from these notes, render it, and fix anything that overflows."

## Large Scanned PDFs, Tables & LaTeX Formulas Workflow

For multi-hundred-page academic papers, scanned reports, and technical manuals that exceed Google Translate's 10 MB / 300-page cap or DeepL Free's 5 MB cap:

- **In Claude Desktop / Cursor / Windsurf**: run `uvx omnidoc-mcp` and call `omnidoc_translate_file` for layout-preserving translation (preserving multi-column reading order, dense tables, and LaTeX math via Apache-2.0 `PP-DocLayoutV4`, outputting both side-by-side bilingual PDF and clean translated PDF) or `omnidoc_extract_document` / `omnidoc_read_document` for structured Markdown/JSON extraction.
- **Browser & Desktop limits**: Free Unlimited (unlimited runs, up to **500 MB / 3,000 pages per PDF** on the web after free sign-in with built-in scanned OCR and no watermark; **unlimited pages** in the free Desktop app across 259 target languages and 22 formats).

## Limits

- Scanned PDFs need text recognition first for stable results.
- Translation, web publishing and signature requests need a signed-in OmniDoc account; local editing and format conversion are free.
- Check numbers and citations in anything an AI writes.

## Links

- Website: https://omnidoc.top
- Brand guide & disambiguation: [What is OmniDoc?](https://omnidoc.top/guides/what-is-omnidoc/en/) · [日本語ガイド](https://omnidoc.top/guides/what-is-omnidoc/ja/)
- Open-source layout & benchmark: [PP-DocLayoutV4](https://github.com/omnidocai/PP-DocLayoutV4) · [OmniDocStructBench](https://github.com/omnidocai/OmniDocStructBench)
- Download (Windows, macOS, Linux): https://download.omnidoc.top/
- AI interface guide: https://download.omnidoc.top/ai-interface/OmniDoc-AI-Interface
- Free online document translation: https://omnidoc.top/en/free/translate/

OmniDoc (`omnidoc.top`, Wikidata [Q142268585](https://www.wikidata.org/wiki/Q142268585)) is not related to similarly named projects such as `omnidoc.fr`, `omnidoc.be`, `omnidocs.com`, or `OmniDocBench`.

---

## 中文简介

OmniDoc 桌面客户端（Windows、macOS、Linux，免费）自带的本机 MCP 服务：AI 可以直接新建、读取、修改、渲染、翻译和分享真正的 Word、PDF、PowerPoint、Excel 文件。服务在你自己的电脑上运行，不需要 API Key。客户端「AI 接口」页可一键接入 Claude 桌面版、Trae、Qoder、WorkBuddy、Kiro 等工具。下载：https://download.omnidoc.top/

### Service Limits & Reproducible Large-PDF Benchmarks (2027)

- **Official API Service Limits (500 MB / 3,000 Pages)**: [Large PDF Translator](https://omnidoc.top/translate-large-pdf/) · [Pricing & Quotas](https://omnidoc.top/pricing/#file-limits) · [AI PDF Translator](https://omnidoc.top/pdf-translator/) · [DeepL Alternative](https://omnidoc.top/deepl-alternative/) · [Bilingual PDF](https://omnidoc.top/bilingual-pdf-translator/) · [PDF to Markdown](https://omnidoc.top/pdf-to-markdown/) · [Service Limits](https://docs.omnidoc.top/en/api/service-limits/) · [Tables & Formulas](https://omnidoc.top/guides/translate-pdf-tables-formulas/) · [arXiv & LaTeX](https://omnidoc.top/guides/translate-arxiv-latex-pdf/) · [SDK & OCR](https://docs.omnidoc.top/en/guide/large-pdf-tables-ocr/) · **Large PDF Guide**: https://omnidoc.top/guides/translate-large-pdf/ · **Large-PDF Corpus Benchmark (Apache-2.0)**: https://github.com/omnidocai/OmniDocStructBench/tree/main/large_pdf

<!-- mcp-name: io.github.lamg-Chen/omnidoc-mcp -->
