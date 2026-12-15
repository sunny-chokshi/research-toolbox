"""Apply a single, current SPDX license identifier policy before tagging."""
import argparse
import pathlib
import sys

import yaml
from packaging.licenses import LICENSES


def check(raw):
    if len(raw) > 1024 * 1024:
        raise ValueError("File exceeds 1 MiB.")
    doc = yaml.compose(raw, Loader=yaml.SafeLoader)
    if not isinstance(doc, yaml.MappingNode):
        raise ValueError("Expected one CFF mapping.")
    seen = set()
    license_node = None
    for key, value in doc.value:
        if key.tag != "tag:yaml.org,2002:str" or key.value in seen:
            raise ValueError("Duplicate or non-string root key. Avoid YAML merges.")
        seen.add(key.value)
        if key.value == "license":
            license_node = value
    if license_node is None:
        raise ValueError("Missing top-level license.")
    if license_node.tag != "tag:yaml.org,2002:str":
        raise ValueError("Expected a single string in license. Lists are unsupported.")
    name = license_node.value
    entry = LICENSES.get(name.lower())
    if not entry or entry['id'] != name or entry['deprecated']:
        raise ValueError("Expected one current SPDX identifier with canonical spelling.")
    return name


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", nargs="?", default="CITATION.cff", type=pathlib.Path)
    args = parser.parse_args()
    try:
        with args.file.open('rb') as source:
            print("PASS single SPDX policy:", check(source.read(1048577)))
    except (yaml.YAMLError, OSError, ValueError, RecursionError) as error:
        print("FAIL:", error if isinstance(error, ValueError) else type(error).__name__, file=sys.stderr)
        sys.exit(1)
