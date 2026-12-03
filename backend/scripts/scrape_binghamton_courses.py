#!/usr/bin/env python3
"""Collect Binghamton courses from catalog URLs or saved HTML and optionally import them."""

import argparse
import csv
import json
import re
import subprocess
import sys
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser


USER_AGENT = "CourseStackCourseCatalog"
CATALOG_HOST = "catalog.binghamton.edu"
PAGE_PARAMETER = "filter[cpage]"
CATALOG_URL = f"https://{CATALOG_HOST}/content.php?" + urlencode({
    "filter[27]": "-1",
    "filter[29]": "",
    "filter[course_type]": "-1",
    "filter[keyword]": "",
    "filter[32]": "1",
    PAGE_PARAMETER: "1",
    "cur_cat_oid": "2",
    "expand": "",
    "navoid": "82",
    "search_database": "Filter",
})
UNIVERSITY_HOSTS = {
    "www.binghamton.edu",
    "catalog.binghamton.edu",
    "ssb.cc.binghamton.edu",
}
COURSE_CODE = r"(?P<subject>[A-Z]{2,8})[\s-]+(?P<number>\d{3}[A-Z0-9]*)"
COURSE_LABEL = re.compile(rf"{COURSE_CODE}\s*(?:[-–—]\s*|\s+)(?P<name>.+)")
BANNER_LABEL = re.compile(rf"(?P<name>.+?)\s+-\s+\d+\s+-\s+{COURSE_CODE}\s+-\s+\S+")


def page_query(url):
    return dict(parse_qsl(urlsplit(url).query, keep_blank_values=True))


class CoursePage(HTMLParser):
    def __init__(self, catalog_query=None):
        super().__init__()
        self.catalog_query = catalog_query or {}
        self.courses = {}
        self.fields = []
        self.page_numbers = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get("class") or "").split()
        href = attrs.get("href") or ""
        link = urlsplit(href)
        path = link.path.rsplit("/", 1)[-1]

        if tag == "a" and path in {"", "content.php"} and link.netloc in {"", CATALOG_HOST}:
            query = page_query(href)
            page = query.get(PAGE_PARAMETER, "")
            same_catalog = all(
                key not in query or query[key] == expected
                for key, expected in self.catalog_query.items()
                if key in {"cur_cat_oid", "navoid"}
            )
            if same_catalog and re.fullmatch(r"[1-9][0-9]*", page):
                self.page_numbers.add(int(page))

        if tag in {"br", "li", "p"}:
            for field_tag, text in self.fields:
                if field_tag == "article":
                    text.append("\0")

        if (
            (tag == "a" and ("accordion-title" in classes or path in {
                "preview_course_nopop.php", "preview_course.php",
            }))
            or (tag == "article" and "accordion-content" in classes)
            or (tag == "th" and "ddtitle" in classes)
        ):
            self.fields.append((tag, []))

    def handle_data(self, data):
        for _, text in self.fields:
            text.append(data)

    def handle_endtag(self, tag):
        if tag in {"li", "p"}:
            for field_tag, text in self.fields:
                if field_tag == "article":
                    text.append("\0")

        if not self.fields or self.fields[-1][0] != tag:
            return

        _, text = self.fields.pop()
        pattern = BANNER_LABEL if tag == "th" else COURSE_LABEL
        for line in "".join(text).split("\0"):
            match = pattern.fullmatch(" ".join(line.split()))
            if match:
                code = f"{match['subject']} {match['number']}"
                self.courses.setdefault(code, match["name"])


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class UniversityPages:
    def __init__(self):
        self.opener = build_opener(NoRedirects())
        self.rules = {}
        self.last_request = {}

    def get(self, url):
        request = Request(url, headers={"User-Agent": USER_AGENT})
        with self.opener.open(request, timeout=20) as response:
            if response.headers.get("X-Amzn-Waf-Action") == "challenge":
                raise ValueError("The catalog returned a browser challenge. Supply saved catalog HTML instead.")
            if response.status != 200:
                raise ValueError(f"{url} returned HTTP {response.status}")
            return response.read().decode(response.headers.get_content_charset() or "utf-8")

    def read(self, source):
        if "://" not in source:
            return Path(source).read_text(encoding="utf-8-sig")

        url = urlsplit(source)
        if url.scheme != "https" or url.netloc not in UNIVERSITY_HOSTS:
            raise ValueError(f"Expected an official HTTPS Binghamton URL: {source}")

        origin = f"https://{url.netloc}"
        if origin not in self.rules:
            robots = RobotFileParser(f"{origin}/robots.txt")
            robots.parse(self.get(robots.url).splitlines())
            self.rules[origin] = robots

        robots = self.rules[origin]
        if not robots.can_fetch(USER_AGENT, source):
            raise ValueError(f"{source} disallows automated access in robots.txt. Supply saved HTML instead.")

        delay = max(5, robots.crawl_delay(USER_AGENT) or 0)
        if origin in self.last_request:
            time.sleep(max(0, self.last_request[origin] + delay - time.monotonic()))
        self.last_request[origin] = time.monotonic()
        return self.get(source)


def read_course_page(reader, source, catalog_query=None):
    page = CoursePage(catalog_query)
    page.feed(reader.read(source))
    page.close()
    if not page.courses:
        raise ValueError(f"No course listings found in {source}. Supply a page that shows course results.")
    return page


def crawl_catalog(reader, source):
    url = urlsplit(source)
    query = page_query(source)
    pending = {1}
    visited = set()
    listings = set()
    courses = {}

    while pending:
        number = min(pending)
        pending.remove(number)
        query[PAGE_PARAMETER] = str(number)
        page_url = url._replace(query=urlencode(query), fragment="").geturl()
        print(f"Reading catalog page {number}", file=sys.stderr, flush=True)
        page = read_course_page(reader, page_url, query)
        listing = frozenset(page.courses)
        if listing in listings:
            raise ValueError(f"Catalog page {number} repeated an earlier page.")
        listings.add(listing)
        visited.add(number)
        pending.update(page.page_numbers - visited)
        for code, name in page.courses.items():
            courses.setdefault(code, name)

    if len(visited) != max(visited):
        raise ValueError("Catalog pagination skipped one or more pages.")
    return courses


def collect_courses(reader, sources):
    courses = {}
    for source in sources:
        url = urlsplit(source)
        if (url.netloc == CATALOG_HOST and url.path == "/content.php"
                and PAGE_PARAMETER in page_query(source)):
            entries = crawl_catalog(reader, source)
        else:
            entries = read_course_page(reader, source).courses
        for code, name in entries.items():
            courses.setdefault(code, name)
    return courses


def import_courses(courses):
    backend = Path(__file__).resolve().parents[1]
    rows = [{"code": code, "name": name} for code, name in courses.items()]
    subprocess.run(
        ["node", "--import", "tsx", "scripts/import_courses.ts"],
        cwd=backend,
        input=json.dumps(rows),
        text=True,
        check=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", nargs="*", default=[CATALOG_URL], metavar="HTML_OR_URL",
                        help="saved university HTML pages or public Binghamton URLs (default: Binghamton course catalog)")
    parser.add_argument("-o", "--output", type=Path, default=Path("binghamton_courses.csv"))
    parser.add_argument("--import-db", action="store_true",
                        help="upsert the collected courses into the configured PostgreSQL database")
    args = parser.parse_args()

    reader = UniversityPages()
    try:
        courses = collect_courses(reader, args.sources)

        with args.output.open("w", encoding="utf-8", newline="") as output:
            writer = csv.writer(output)
            writer.writerow(["code", "name"])
            writer.writerows(sorted(courses.items()))
        print(f"Exported {len(courses)} unique courses to {args.output}", flush=True)
        if args.import_db:
            import_courses(courses)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Course collection failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
