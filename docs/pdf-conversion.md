# Convert source PDFs to Markdown on Windows

The `pdf_conversion` agent uses [Docling](https://docling-project.github.io/docling/getting_started/installation/) in the local `.venv-docling` Python environment. Use Python 3.12 to reproduce the setup. The environment is Git-ignored.

From the repository root in PowerShell, create the environment if needed. Run the equivalent command with the full path to Python 3.12 if the Python launcher is unavailable.

```powershell
py -3.12 -m venv .venv-docling
.\.venv-docling\Scripts\python.exe -m pip install docling
.\.venv-docling\Scripts\docling.exe --version
```

Run [Docling's Markdown export](https://docling-project.github.io/docling/reference/cli/) from the repository root. This example writes a draft to a temporary folder. The first run may download model files. The source PDF is processed locally.

```powershell
$inputPdf = '.\raw\D20 Modern - Charsheet (Standard).pdf'
$draftDir = Join-Path ([System.IO.Path]::GetTempPath()) ('d20-pdf-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $draftDir | Out-Null
.\.venv-docling\Scripts\docling.exe --to md --device cpu --image-export-mode placeholder --output $draftDir $inputPdf
```

- Inspect the PDF before choosing OCR settings. Use the default OCR behavior for mixed text and image pages, `--no-ocr` for a clean text layer, or `--ocr-mode full_page` when the text layer is unusable. Check `docling --help` for engine and language options.
- Use Poppler or a PDF viewer to compare the draft with source pages. Verify reading order, tables and row labels, footnotes, signs, fractions, dice notation, and numerical progressions.
- Keep the source filename and PDF page numbers with the Markdown. Record printed page numbers when they differ. Put unresolved readings in the handoff with their page and section.
- Save the reviewed Markdown at the assigned destination. Share the source, pages covered, Docling version, OCR settings, and known gaps with the coordinator. The rules specialist uses the source pages to verify extracts that feed implementation.

## Other Windows tools

| Tool | Use it for |
| --- | --- |
| [NAPS2](https://www.naps2.com/doc/ocr) | Scan paper or add a searchable text layer to an existing PDF from a desktop interface. |
| [Tesseract](https://tesseract-ocr.github.io/tessdoc/Installation.html) | Run scriptable OCR on page images. Its Windows installer is linked from the project documentation. |
| [QPDF](https://qpdf.readthedocs.io/en/stable/cli.html) | Check PDF structure and split, merge, or select pages from the command line. |
| [PDFsam Basic](https://pdfsam.org/pdfsam-basic/) | Split, merge, rotate, or extract pages in a desktop interface. |
| [pypdf](https://pypdf.readthedocs.io/en/stable/user/forms.html) | Inspect and fill interactive PDF form fields from Python. |
