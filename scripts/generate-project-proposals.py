"""Generate the public Word proposals from the shared project catalog."""
from argparse import ArgumentParser
from io import BytesIO
import json
import subprocess
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "proposals"
PREVIEWS = ROOT / "public" / "media" / "project-previews"


def add_section(document, heading, text):
    document.add_heading(heading, level=1)
    document.add_paragraph(text)


def add_school_scope(document, previews, project):
    document.add_heading("School workflows", level=1)
    for preview in previews:
        item = document.add_paragraph(style="List Bullet")
        item.add_run(f"{preview['title']}. ").bold = True
        item.add_run(preview["description"])
    add_section(document, "Website and student records", project["website"])
    add_section(document, "Delivery and handover",
                "We agree who can upload and publish results and which children each parent can see. "
                "We test with sample records before moving school data and train staff on the agreed workflows.")
    add_section(document, "What to share with us",
                "Send a blank report card template, your fee schedule, and a list of the records you want to bring over. "
                "We will confirm the scope, schedule and price after reviewing your needs.")


def add_school_examples(document, previews):
    from PIL import Image

    document.add_page_break()
    document.add_paragraph("Sample school screens", style="Title")
    for preview in previews[:2]:
        document.add_heading(preview["title"], level=1)
        path = PREVIEWS / "school" / f"{preview['id']}.webp"
        with Image.open(path) as image, BytesIO() as png:
            image.save(png, format="PNG")
            png.seek(0)
            shape = document.add_picture(png, width=Inches(5.9))
            shape._inline.docPr.set("descr", preview["description"])


def write_proposal(project, school_previews, organization_priorities):
    document = Document()
    properties = document.core_properties
    properties.title = f"{project['title']} website and software proposal"
    properties.author = "Evolvelabx"
    properties.subject = "Planning proposal"
    page = document.sections[0]
    page.page_width = Inches(8.5)
    page.page_height = Inches(11)
    page.top_margin = page.bottom_margin = page.left_margin = page.right_margin = Inches(1)

    for name, size in (("Normal", 12), ("Title", 19), ("Heading 1", 15), ("List Bullet", 12)):
        style = document.styles[name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor.from_string("000000")
        format = style.paragraph_format
        format.line_spacing = 1.1
        format.space_before = Pt(10 if name == "Heading 1" else 0)
        format.space_after = Pt(6)
        if name in ("Title", "Heading 1"):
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

    if project["id"] == "school":
        add_school_scope(document, school_previews, project)
        add_school_examples(document, school_previews)
    elif project["id"] == "organization":
        for priority in organization_priorities:
            add_section(document, priority["title"], priority["description"])
            for feature in priority["features"]:
                document.add_paragraph(feature, style="List Bullet")
        add_section(document, "Delivery and handover",
                    "We review your website and tools, then agree what to build first, the schedule, and the price. "
                    "Before launch, we test the agreed workflows with your team and show staff how to use them.")
    else:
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
    catalog = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import { projects, schoolProjectPreviews, organizationPriorities } from './shared/projects.mjs'; "
         "console.log(JSON.stringify({ projects, schoolProjectPreviews, organizationPriorities }));"],
        cwd=ROOT,
        text=True,
    ))
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--project", choices=[project["id"] for project in catalog["projects"]])
    selected = parser.parse_args().project
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for project in catalog["projects"]:
        if selected is None or project["id"] == selected:
            write_proposal(project, catalog["schoolProjectPreviews"], catalog["organizationPriorities"])


if __name__ == "__main__":
    main()
