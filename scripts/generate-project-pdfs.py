"""Generate the branded PDFs linked from the project catalog."""
from argparse import ArgumentParser
from html import escape
from io import BytesIO
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import quote

from PIL import Image, ImageOps
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "proposals"
WIDTH, HEIGHT = letter
MARGIN = 44
CONTENT = WIDTH - 2 * MARGIN
FOOTER_TOP = HEIGHT - 66
INK = HexColor("#153c2c")
BODY = HexColor("#273d32")
MUTED = HexColor("#52675b")
LINE = HexColor("#d9e8de")
PALE = HexColor("#f1f8f3")
LIME = HexColor("#dcf9ac")

TITLE = ParagraphStyle("Proposal title", fontName="Helvetica-Bold", fontSize=30, leading=34, textColor=INK)
PITCH = ParagraphStyle("Pitch", fontName="Helvetica", fontSize=12, leading=16, textColor=BODY)
HEADING = ParagraphStyle("Heading", fontName="Helvetica-Bold", fontSize=19, leading=23, textColor=INK)
BODY_TEXT = ParagraphStyle("Body", fontName="Helvetica", fontSize=10.5, leading=14, textColor=BODY)
SYSTEM_TITLE = ParagraphStyle("System title", fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=INK)
CTA_TITLE = ParagraphStyle("Consultation", fontName="Helvetica-Bold", fontSize=17, leading=21, textColor=LIME)
CTA_COPY = ParagraphStyle("Consultation copy", fontName="Helvetica", fontSize=10.5, leading=14, textColor=white)

CATALOG_SOURCE = """
import { createServer } from 'vite';
import { projects } from './shared/projects.mjs';
import { projectContact, projectPlans } from './shared/project-plans.mjs';
const vite = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false }, appType: 'custom',
});
try {
  const { projectPhotos } = await vite.ssrLoadModule('/src/projectVisuals.ts');
  console.log(JSON.stringify({ projects, projectContact, projectPlans, projectPhotos }));
} finally {
  await vite.close();
}
"""


def block(pdf, text, style, top, width=CONTENT, x=MARGIN):
    paragraph = Paragraph(escape(text), style)
    _, height = paragraph.wrap(width, HEIGHT)
    paragraph.drawOn(pdf, x, HEIGHT - top - height)
    return top + height


def label(pdf, text, x, top, *, size=9, color=MUTED, bold=False):
    pdf.setFillColor(color)
    pdf.setFont("Helvetica-Bold" if bold else "Helvetica", size)
    pdf.drawString(x, HEIGHT - top - size, text)


def image_reader(path, *, crop=None):
    with Image.open(path) as source:
        image = source.convert("RGB")
        if crop:
            image = ImageOps.fit(image, crop, Image.Resampling.LANCZOS, centering=(0.5, 0.46))
            buffer = BytesIO()
            image.save(buffer, format="JPEG", quality=88, optimize=True)
            buffer.seek(0)
            return ImageReader(buffer)
        return ImageReader(image)


def draw_image(pdf, source, x, top, width, height, radius=0):
    y = HEIGHT - top - height
    pdf.saveState()
    if radius:
        path = pdf.beginPath()
        path.roundRect(x, y, width, height, radius)
        pdf.clipPath(path, stroke=0)
    pdf.drawImage(source, x, y, width=width, height=height, mask="auto")
    pdf.restoreState()


def link(pdf, text, url, x, top, *, color=white, size=10, bold=False):
    label(pdf, text, x, top, size=size, color=color, bold=bold)
    width = pdf.stringWidth(text, "Helvetica-Bold" if bold else "Helvetica", size)
    pdf.linkURL(url, (x, HEIGHT - top - size - 3, x + width, HEIGHT - top + 2), relative=0)


def page_frame(pdf, logo, contact, page):
    pdf.setFillColor(PALE)
    pdf.rect(0, HEIGHT - 76, WIDTH, 76, fill=1, stroke=0)
    logo_width, logo_height = logo.getSize()
    height = 112 * logo_height / logo_width
    draw_image(pdf, logo, MARGIN, (76 - height) / 2, 112, height)
    caption = "PROJECT PROPOSAL"
    caption_width = pdf.stringWidth(caption, "Helvetica-Bold", 9)
    label(pdf, caption, WIDTH - MARGIN - caption_width, 32, size=9, bold=True, color=INK)

    pdf.setFillColor(INK)
    pdf.rect(0, 0, WIDTH, 57, fill=1, stroke=0)
    label(pdf, "EVOLVELABX", MARGIN, HEIGHT - 37, size=9, color=LIME, bold=True)
    link(pdf, contact["email"], "mailto:" + contact["email"], MARGIN + 92, HEIGHT - 37)
    link(pdf, contact["phone"], "tel:" + contact["phone"], MARGIN + 244, HEIGHT - 37)
    label(pdf, f"{page} / 2", WIDTH - MARGIN - 19, HEIGHT - 37, size=9, color=LIME)


def scope_page(pdf, project, plan, photo, logo, contact):
    page_frame(pdf, logo, contact, 1)
    y = block(pdf, project["title"], TITLE, 94)
    y = block(pdf, plan["pitch"], PITCH, y + 7) + 14
    image = image_reader(ROOT / photo["src"].lstrip("/"), crop=(1050, 300))
    draw_image(pdf, image, MARGIN, y, CONTENT, 150, radius=11)
    y += 150
    if photo.get("credit"):
        credit = photo["credit"]
        attribution = "Photo from Unsplash" if credit["by"] == "Unsplash" else f"Photo by {credit['by']} on Unsplash"
        link(pdf, attribution, credit["url"], MARGIN, y + 4, color=MUTED, size=7.5)
    else:
        label(pdf, "Illustrative project setting", MARGIN, y + 4, size=7.5)
    y += 13
    y = block(pdf, plan["heading"], HEADING, y + 15)
    y = block(pdf, plan["pain"], BODY_TEXT, y + 6)
    y = block(pdf, "What we can build", HEADING, y + 14) + 6
    for name, description in plan["systems"]:
        pdf.setStrokeColor(LINE)
        pdf.line(MARGIN, HEIGHT - y, WIDTH - MARGIN, HEIGHT - y)
        y = block(pdf, name, SYSTEM_TITLE, y + 6)
        y = block(pdf, description, BODY_TEXT, y + 2) + 7
    if y > FOOTER_TOP:
        raise ValueError(f"Scope content overflows for {project['id']}")
    pdf.showPage()


def workflow_page(pdf, project, plan, logo, contact):
    page_frame(pdf, logo, contact, 2)
    y = block(pdf, plan["screen"]["title"], HEADING, 96)
    y = block(pdf, "Design concept with sample data", BODY_TEXT, y + 4) + 10
    filename = ROOT / "public" / "media" / "project-previews" / project["id"] / "workflow.webp"
    height = CONTENT * 560 / 960
    draw_image(pdf, image_reader(filename), MARGIN, y, CONTENT, height, radius=11)
    y += height + 12
    y = block(pdf, "What we’d test first", HEADING, y)
    y = block(pdf, plan["pilot"], BODY_TEXT, y + 4)
    y = block(pdf, "What we’d measure", HEADING, y + 10)
    y = block(pdf, plan["measure"], BODY_TEXT, y + 4) + 13

    panel_padding = 13
    copy = Paragraph(escape(plan["prepare"]), CTA_COPY)
    _, copy_height = copy.wrap(CONTENT - 2 * panel_padding, HEIGHT)
    panel_height = 2 * panel_padding + 21 + 4 + copy_height + 17
    if y + panel_height > FOOTER_TOP:
        raise ValueError(f"Workflow content overflows for {project['id']}")
    pdf.setFillColor(INK)
    pdf.roundRect(MARGIN, HEIGHT - y - panel_height, CONTENT, panel_height, 10, fill=1, stroke=0)
    left = MARGIN + panel_padding
    title_top = y + panel_padding - 2
    block(pdf, "Request a consultation", CTA_TITLE, title_top, CONTENT - 2 * panel_padding, left)
    copy.drawOn(pdf, left, HEIGHT - title_top - 25 - copy_height)
    subject = quote("Consultation for " + project["title"])
    link(pdf, "Email us about this project", f"mailto:{contact['email']}?subject={subject}",
         left, title_top + 29 + copy_height, color=LIME, bold=True)
    pdf.showPage()


def main():
    catalog = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", CATALOG_SOURCE], cwd=ROOT, text=True,
    ))
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--project", choices=[project["id"] for project in catalog["projects"]])
    project_id = parser.parse_args().project
    logo = ImageReader(str(ROOT / "public" / "brand" / "evolve-on-light.webp"))
    contact = catalog["projectContact"]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    written = 0
    with TemporaryDirectory(dir=OUTPUT) as temporary:
        staged = Path(temporary)
        for project in catalog["projects"]:
            if project_id and project_id != project["id"]:
                continue
            plan = catalog["projectPlans"][project["id"]]
            photo = catalog["projectPhotos"][project["id"]]
            path = staged / f"{project['id']}-proposal.pdf"
            pdf = Canvas(str(path), pagesize=letter, pageCompression=1, invariant=1)
            pdf.setTitle(f"{project['title']} proposal | Evolvelabx")
            pdf.setAuthor("Evolvelabx")
            pdf.setSubject(plan["pitch"])
            scope_page(pdf, project, plan, photo, logo, contact)
            workflow_page(pdf, project, plan, logo, contact)
            pdf.save()
            written += 1
        for path in staged.glob("*.pdf"):
            path.replace(OUTPUT / path.name)
    print(f"Generated {written} branded PDF proposals.")


if __name__ == "__main__":
    main()
