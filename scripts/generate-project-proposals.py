"""Generate the public Word proposals from the shared project catalog."""
import json
import subprocess
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "proposals"


def add_section(document, heading, text):
    document.add_heading(heading, level=1)
    document.add_paragraph(text)


def write_proposal(project):
    document = Document()
    properties = document.core_properties
    properties.title = f"{project['title']} website and software proposal"
    properties.author = "Evolvelabx"
    properties.subject = "Planning proposal"
    page = document.sections[0]
    page.page_width = Inches(8.5)
    page.page_height = Inches(11)
    page.top_margin = page.bottom_margin = page.left_margin = page.right_margin = Inches(1)

    for name, size in (("Normal", 12), ("Title", 19), ("Heading 1", 15)):
        style = document.styles[name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor.from_string("000000")
        format = style.paragraph_format
        format.line_spacing = 1.1
        format.space_before = Pt(10 if name == "Heading 1" else 0)
        format.space_after = Pt(6)
        if name != "Normal":
            format.keep_with_next = True
        fonts = style.element.xpath("./w:rPr/w:rFonts")
        for font in fonts:
            for attribute in ("asciiTheme", "hAnsiTheme", "eastAsiaTheme", "cstheme"):
                font.attrib.pop(qn(f"w:{attribute}"), None)
    for border in document.styles["Title"].element.xpath("./w:pPr/w:pBdr/w:bottom"):
        border.set(qn("w:val"), "nil")

    brand = document.add_paragraph()
    brand.add_run("EVOLVELABX").bold = True
    document.add_paragraph(f"{project['title']} build proposal", style="Title")
    document.add_paragraph(project["summary"])

    add_section(document, "Website or portal", project["website"])
    add_section(document, "Tools for your staff", project["workspace"])
    add_section(document, "System connections", project["connections"])
    add_section(document, "Delivery and handover",
                "We review the current setup, agree what to build first, and test the main tasks with your team. "
                "The proposal can include hosting, access setup and handover.")
    add_section(document, "What to share with us",
                "Send your main goals, the tools you already use, and any deadline you have in mind. "
                "We will confirm the scope, schedule and price once we review your needs.")

    document.save(OUTPUT / f"{project['id']}-proposal.docx")


def main():
    catalog = subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import { projects } from './shared/projects.mjs'; console.log(JSON.stringify(projects));"],
        cwd=ROOT,
        text=True,
    )
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for project in json.loads(catalog):
        write_proposal(project)


if __name__ == "__main__":
    main()
