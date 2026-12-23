#!/usr/bin/env python3
"""Scrape the Binghamton University Acalog course catalog into JSON."""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlparse, urlunparse

from bs4 import BeautifulSoup, Tag
from selenium import webdriver


CATALOG_URL = (
    "https://catalog.binghamton.edu/content.php?"
    "filter%5B27%5D=-1&filter%5B29%5D=&filter%5Bcourse_type%5D=-1&"
    "filter%5Bkeyword%5D=&filter%5B32%5D=1&filter%5Bcpage%5D=1&"
    "cur_cat_oid=2&expand=&navoid=82&search_database=Filter"
)
DEFAULT_OUTPUT = Path(__file__).with_name("courses.json")
COURSE_CODE = re.compile(r"\b([A-Z]{2,8}(?:\s*[-&/]\s*[A-Z]{2,8})?)\s*([0-9]{3,4}[A-Z]?)\b")
COURSE_ID = re.compile(r"(?:^|&)coid=(\d+)(?:&|$)", re.IGNORECASE)
def course_id_from_href(href: str) -> str | None:
    match = COURSE_ID.search(urlparse(href).query)
    return match.group(1) if match else None


def extract_course(anchor: Tag, base_url: str) -> dict[str, object] | None:
    href = urljoin(base_url, anchor.attrs.get("href", ""))
    course_id = course_id_from_href(href)
    if not course_id:
        return None

    card = anchor.parent
    while isinstance(card, Tag) and card.parent:
        classes = [str(value).lower() for value in card.get("class", [])]
        if any(token.startswith("course") or token in {"acalog-course", "result"} for token in classes):
            break
        card = card.parent
    if not isinstance(card, Tag):
        card = anchor

    title = anchor.get_text(" ", strip=True) or card.get_text(" ", strip=True)
    if card is not anchor and COURSE_CODE.fullmatch(title):
        title = card.get_text(" ", strip=True)
    title = re.sub(r"\s+", " ", title).strip(" -:\t\n")
    code_match = COURSE_CODE.search(title)
    code = f"{code_match.group(1).replace(' ', '')} {code_match.group(2)}" if code_match else None

    return {
        "id": int(course_id),
        "code": code,
        "name": title or None,
    }


def page_url(base_url: str, page: int) -> str:
    parsed = urlparse(base_url)
    query = parse_qs(parsed.query, keep_blank_values=True)
    query["filter[cpage]"] = [str(page)]
    return urlunparse(parsed._replace(query=urlencode(query, doseq=True)))


def fetch_courses(driver: webdriver.Chrome, url: str) -> list[dict[str, object]]:
    driver.get(url)
    soup = BeautifulSoup(driver.page_source, "html.parser")
    courses: dict[int, dict[str, object]] = {}
    for element in soup.find_all("a", href=True):
        if not course_id_from_href(str(element.get("href", ""))):
            continue
        course = extract_course(element, url)
        if course:
            courses[int(course["id"])] = course
    return list(courses.values())


def scrape(driver: webdriver.Chrome, start_url: str, max_pages: int, delay: float) -> list[dict[str, object]]:
    courses: dict[int, dict[str, object]] = {}
    for page in range(1, max_pages + 1):
        url = page_url(start_url, page)
        page_courses = fetch_courses(driver, url)

        added = 0
        for course in page_courses:
            course_id = int(course["id"])
            if course_id not in courses:
                added += 1
            courses[course_id] = course

        print(f"Page {page}: {len(page_courses)} courses ({len(courses)} unique total)", file=sys.stderr)
        if not page_courses or added == 0:
            break
        if page < max_pages:
            time.sleep(delay)
    return list(courses.values())


def main() -> int:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--url", default=CATALOG_URL, help="Acalog course-filter URL")
    cli.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="JSON output path (default: scripts/courses.json)")
    cli.add_argument("--max-pages", type=int, default=500, help="Safety cap on catalog pages")
    cli.add_argument("--delay", type=float, default=0.4, help="Seconds to wait between requests")
    cli.add_argument("--timeout", type=float, default=30, help="Request timeout in seconds")
    cli.add_argument("--no-pause", action="store_true", help="Do not wait for a manual browser challenge check")
    args = cli.parse_args()

    options = webdriver.ChromeOptions()
    driver = webdriver.Chrome(options=options)
    driver.set_page_load_timeout(args.timeout)
    try:
        driver.get(args.url)
        if not args.no_pause:
            input("Chrome is open on the catalog. Solve any WAF challenge there, then press Enter here to scrape. ")
        courses = scrape(driver, args.url, args.max_pages, args.delay)
    finally:
        driver.quit()

    if not courses:
        cli.exit(1, "error: no courses were found; no output file was written\n")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(courses, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved {len(courses)} courses to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
